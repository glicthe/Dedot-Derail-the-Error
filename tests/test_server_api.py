"""Pengujian unit untuk bridge server HTTP/JSON Python (server.py)."""

from __future__ import annotations

import ast
import gzip
import json
import threading
import urllib.error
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


def _make_api_client(base: str):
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

    return _req


def test_server_save_load_mid_combat_and_map_copy_across_restart(tmp_path: Path) -> None:
    """Memvalidasi Save 1..5 lintas restart server: mid-combat auto-save, buka kabut W2, dan simpan ke Save 2."""
    db_file = tmp_path / "api_saves.db"

    # --- Sesi 1: Buat Save 1, masuk pertarungan W1, mainkan 1 kartu, lalu tutup server ---
    httpd1 = create_server("127.0.0.1", 0, seed=42, db_path=db_file)
    t1 = threading.Thread(target=httpd1.serve_forever, daemon=True)
    t1.start()
    req1 = _make_api_client(f"http://127.0.0.1:{httpd1.server_address[1]}")

    try:
        listing = req1("GET", "/api/saves")
        assert len(listing["slots"]) == 5
        assert all(s["is_empty"] for s in listing["slots"])

        started = req1("POST", "/api/saves/new", {"slot_id": 1})
        assert started["active_save"]["slot_id"] == 1
        assert started["map"]["current_stage"] == 0

        in_combat = req1("POST", "/api/map/select", {"node_id": "s1_quad"})
        playable_idx = next(c["index"] for c in in_combat["combat"]["hand"] if c["can_play"])
        after_play = req1("POST", "/api/combat/play-card", {"hand_index": playable_idx})
        saved_x = after_play["combat"]["current_x"]
        saved_flops = after_play["combat"]["flops"]
        saved_hand = [c["card_id"] for c in after_play["combat"]["hand"]]
    finally:
        httpd1.shutdown()
        httpd1.server_close()

    # --- Sesi 2 (Restart): Muat Save 1 -> kembali tepat di tengah pertarungan W1! ---
    httpd2 = create_server("127.0.0.1", 0, seed=42, db_path=db_file)
    t2 = threading.Thread(target=httpd2.serve_forever, daemon=True)
    t2.start()
    req2 = _make_api_client(f"http://127.0.0.1:{httpd2.server_address[1]}")

    try:
        loaded = req2("POST", "/api/saves/load", {"slot_id": 1})
        assert loaded["event"]["target_screen"] == "COMBAT"
        assert loaded["combat"] is not None
        assert loaded["combat"]["current_x"] == saved_x
        assert loaded["combat"]["flops"] == saved_flops
        assert [c["card_id"] for c in loaded["combat"]["hand"]] == saved_hand

        # Simulasikan kemenangan W1 lalu simpan manual dari Peta ke Save 2
        session2 = httpd2.session  # type: ignore[attr-defined]
        session2.map_manager.complete_active_node(62)
        session2.state = None
        copied = req2("POST", "/api/saves/save", {"slot_id": 2, "cloud_fog_enabled": True})
        assert copied["active_save"]["slot_id"] == 2
        assert copied["active_save"]["unlocked_stage"] == 2
        assert copied["map"]["cleared_node_ids"] == ["s1_quad"]

        # Hapus Save 2 dan pastikan 404 saat mencoba memuat slot kosong
        deleted = req2("POST", "/api/saves/delete", {"slot_id": 2})
        assert deleted["event"]["deleted"] is True
        try:
            req2("POST", "/api/saves/load", {"slot_id": 2})
            raise AssertionError("Seharusnya mengembalikan HTTP 404 untuk slot kosong.")
        except urllib.error.HTTPError as err:
            assert err.code == 404
    finally:
        httpd2.shutdown()
        httpd2.server_close()


def test_server_roguelike_defeat_resets_slot_to_w1(tmp_path: Path) -> None:
    """Ketika Stability habis (0) saat bertarung, aturan roguelike mereset slot kembali ke W1."""
    db_file = tmp_path / "roguelike_api.db"
    httpd = create_server("127.0.0.1", 0, seed=42, db_path=db_file)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    req = _make_api_client(f"http://127.0.0.1:{httpd.server_address[1]}")

    try:
        req("POST", "/api/saves/new", {"slot_id": 3})
        # Buka W2 terlebih dahulu lalu masuk stasiun W2
        session = httpd.session  # type: ignore[attr-defined]
        session.map_manager.select_node("s1_quad")
        session.map_manager.complete_active_node(70)
        req("POST", "/api/saves/save", {"slot_id": 3})
        req("POST", "/api/map/select", {"node_id": "s2_cubic"})

        # Akhiri giliran terus-menerus tanpa Block hingga Stability mencapai 0 (kalah)
        last_snap = None
        for _ in range(15):
            last_snap = req("POST", "/api/combat/end-turn", {})
            if last_snap["combat"]["is_defeat"]:
                break

        assert last_snap is not None
        assert last_snap["combat"]["is_defeat"] is True
        assert last_snap["active_save"]["status"] == "DEFEAT"
        assert last_snap["active_save"]["unlocked_stage"] == 1
        assert last_snap["active_save"]["cleared_count"] == 0

        # Muat ulang Save 3 -> langsung bersih di Peta W1 dengan Stability penuh 80/80
        reloaded = req("POST", "/api/saves/load", {"slot_id": 3})
        assert reloaded["event"]["target_screen"] == "MAP"
        assert reloaded["combat"] is None
        assert reloaded["map"]["current_stage"] == 0
        assert reloaded["map"]["cleared_node_ids"] == []
        assert reloaded["map"]["player_stability"] == 80
    finally:
        httpd.shutdown()
        httpd.server_close()


def test_server_static_gzip_and_cache_headers() -> None:
    """Memvalidasi kompresi gzip opt-in, header Cache-Control immutable aset hash, dan fallback polos."""
    assets_dir = PROJECT_ROOT / "web" / "dist" / "assets"
    js_assets = sorted(assets_dir.glob("*.js"))
    assert js_assets, "Bundle web/dist/assets/*.js harus tersedia untuk pengujian static serving."
    sample_js = js_assets[0]

    httpd = create_server("127.0.0.1", 0, seed=42)
    port = httpd.server_address[1]
    base = f"http://127.0.0.1:{port}"
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    try:
        # 1. GET "/" tanpa Accept-Encoding -> HTML polos + Cache-Control: no-cache
        with urllib.request.urlopen(f"{base}/", timeout=5) as plain_resp:
            assert plain_resp.status == 200
            assert plain_resp.headers.get("Content-Encoding") is None
            assert plain_resp.headers.get("Cache-Control") == "no-cache"
            plain_html = plain_resp.read().decode("utf-8")
            assert "Dedot: Derail the Error" in plain_html

        # 2. GET "/" dengan Accept-Encoding: gzip -> terkompresi gzip valid
        gz_req = urllib.request.Request(f"{base}/", headers={"Accept-Encoding": "gzip"})
        with urllib.request.urlopen(gz_req, timeout=5) as gz_resp:
            assert gz_resp.status == 200
            assert gz_resp.headers.get("Content-Encoding") == "gzip"
            assert "Accept-Encoding" in (gz_resp.headers.get("Vary") or "")
            assert gz_resp.headers.get("Cache-Control") == "no-cache"
            decompressed_html = gzip.decompress(gz_resp.read()).decode("utf-8")
            assert "Dedot: Derail the Error" in decompressed_html

        # 3. GET "/assets/*.js" dengan Accept-Encoding: gzip -> immutable cache + payload lebih kecil
        asset_req = urllib.request.Request(
            f"{base}/assets/{sample_js.name}",
            headers={"Accept-Encoding": "gzip"},
        )
        with urllib.request.urlopen(asset_req, timeout=5) as asset_resp:
            assert asset_resp.status == 200
            assert asset_resp.headers.get("Content-Encoding") == "gzip"
            assert "immutable" in (asset_resp.headers.get("Cache-Control") or "")
            compressed_bytes = asset_resp.read()
            assert len(compressed_bytes) < sample_js.stat().st_size
            assert len(gzip.decompress(compressed_bytes)) == sample_js.stat().st_size
    finally:
        httpd.shutdown()
        httpd.server_close()
