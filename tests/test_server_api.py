"""Pengujian unit untuk bridge server HTTP/JSON Python (server.py)."""

from __future__ import annotations

import ast
import json
import threading
import urllib.request
from pathlib import Path

from server import create_server

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def _extract_imports(path: Path) -> set[str]:
    tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    mods: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                mods.add(alias.name.split(".")[0])
        elif isinstance(node, ast.ImportFrom) and node.module:
            mods.add(node.module.split(".")[0])
    return mods


def test_zero_pygame_imports_in_server_and_launcher() -> None:
    """server.py dan play.py wajib murni Python tanpa ketergantungan Pygame."""
    for fname in ("server.py", "play.py"):
        assert "pygame" not in _extract_imports(PROJECT_ROOT / fname)


def test_server_end_to_end_map_combat_hint_and_lab() -> None:
    """Memvalidasi alur penuh GET /api/state -> select node -> play card -> hint -> lab -> end turn."""
    httpd = create_server("127.0.0.1", 0, seed=42)
    port = httpd.server_address[1]
    base = f"http://127.0.0.1:{port}"
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    def _req(method: str, path: str, body: dict | None = None) -> dict:
        data = json.dumps(body).encode("utf-8") if body is not None else None
        req = urllib.request.Request(
            f"{base}{path}",
            data=data,
            method=method,
            headers={"Content-Type": "application/json"} if data is not None else {},
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            return json.loads(resp.read().decode("utf-8"))

    try:
        # 1. State awal berisi peta 5 tahap dan 13 preset percobaan
        snap = _req("GET", "/api/state")
        assert snap["map"]["total_stages"] == 5
        assert len(snap["map"]["nodes"]) == 11
        assert snap["combat"] is None
        assert len(snap["presets"]) >= 13

        # 2. Pilih node Tahap 1 -> mulai pertarungan dengan kurva fungsi tersampel
        s_combat = _req("POST", "/api/map/select", {"node_id": "s1_quad"})
        combat = s_combat["combat"]
        assert combat is not None
        assert combat["enemy"]["enemy_id"] == "quad_sentinel"
        assert len(combat["enemy"]["curve_segments"]) >= 1
        assert len(combat["hand"]) == 5

        # 3. Petunjuk taktis [I]
        hint = _req("GET", "/api/combat/hint")
        assert len(hint["recommended_cards"]) >= 1

        # 4. Mainkan kartu pertama yang boleh dimainkan -> eksekusi solver asli!
        playable_idx = next(c["index"] for c in combat["hand"] if c["can_play"])
        s_play = _req("POST", "/api/combat/play-card", {"hand_index": playable_idx})
        assert s_play["event"]["ok"] is True
        assert s_play["combat"]["last_result"] is not None
        assert len(s_play["combat"]["history_results"]) == 1

        # 5. Terapkan preset Lab Parameter M5-B (Partisi n=8)
        s_lab = _req("POST", "/api/lab/apply", {"preset_id": "m5_part_b"})
        assert s_lab["config"]["initial_partition_n"] == 8
        assert s_lab["combat"]["partition_n"] == 8

        # 6. Akhiri giliran -> musuh menyerang berdasarkan integral luas kurva
        s_end = _req("POST", "/api/combat/end-turn", {})
        assert s_end["event"]["type"] == "enemy_attack"
        assert s_end["combat"]["turn_number"] == 2

        # 7. Root "/" melayani bundle web/dist/index.html yang telah dibangun
        with urllib.request.urlopen(f"{base}/", timeout=5) as html_resp:
            html_body = html_resp.read().decode("utf-8")
            assert html_resp.status == 200
            assert "Dedot: Derail the Error" in html_body
            assert "<script" in html_body
    finally:
        httpd.shutdown()
        httpd.server_close()
