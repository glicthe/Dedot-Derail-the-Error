"""Pengelola peta bercabang 5 tahap bergaya Slay the Spire (murni Python, tanpa Pygame).

Mengatur struktur DAG node pertarungan dari Tahap 1 hingga Tahap 5 (Boss Optimasi),
pembukaan jalur cabang berikutnya, penyembuhan kalibrasi pasca-menang, dan progres Stability.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from config import MAX_PLAYER_STABILITY
from data.enemies import get_enemy_by_id
from engine.combat.models import Enemy


@dataclass
class MapNode:
    """Representasi satu node musuh pada peta 5 tahap Slay the Spire."""

    node_id: str
    stage: int
    lane: int
    enemy_id: str
    title: str
    module_tag: str
    node_type: str = "combat"
    next_nodes: list[str] = field(default_factory=list)
    norm_x: float = 0.5
    norm_y: float = 0.5


def _build_default_nodes() -> dict[str, MapNode]:
    """Membangun graf node 5 tahap bercabang menuju Boss Optimasi."""
    nodes = [
        # --- Tahap 1 ---
        MapNode(
            node_id="s1_quad",
            stage=1,
            lane=0,
            enemy_id="quad_sentinel",
            title="Ironbark Vex",
            module_tag="Modul 3",
            node_type="combat",
            next_nodes=["s2_cubic", "s2_wave"],
            norm_x=0.10,
            norm_y=0.32,
        ),
        MapNode(
            node_id="s1_trans",
            stage=1,
            lane=1,
            enemy_id="exp_root",
            title="Jenderal Valen",
            module_tag="Modul 3",
            node_type="combat",
            next_nodes=["s2_wave", "s2_trig"],
            norm_x=0.10,
            norm_y=0.68,
        ),
        # --- Tahap 2 ---
        MapNode(
            node_id="s2_cubic",
            stage=2,
            lane=0,
            enemy_id="cubic_anomaly",
            title="Zephyrion IX",
            module_tag="Modul 2 & 3",
            node_type="combat",
            next_nodes=["s3_harmonic"],
            norm_x=0.30,
            norm_y=0.22,
        ),
        MapNode(
            node_id="s2_wave",
            stage=2,
            lane=1,
            enemy_id="harmonic_resonator",
            title="Mekatron Kael",
            module_tag="Modul 2",
            node_type="combat",
            next_nodes=["s3_harmonic", "s3_ode", "s3_quartic"],
            norm_x=0.30,
            norm_y=0.50,
        ),
        MapNode(
            node_id="s2_trig",
            stage=2,
            lane=2,
            enemy_id="trig_root",
            title="El Solario",
            module_tag="Modul 2 & 3",
            node_type="combat",
            next_nodes=["s3_quartic"],
            norm_x=0.30,
            norm_y=0.78,
        ),
        # --- Tahap 3 ---
        MapNode(
            node_id="s3_harmonic",
            stage=3,
            lane=0,
            enemy_id="elite_fourier",
            title="ELITE: Baron Glacius",
            module_tag="Modul 2 Elite",
            node_type="elite",
            next_nodes=["s4_ode"],
            norm_x=0.50,
            norm_y=0.22,
        ),
        MapNode(
            node_id="s3_ode",
            stage=3,
            lane=1,
            enemy_id="ode_swarm",
            title="Soraia Vosh",
            module_tag="Modul 7",
            node_type="combat",
            next_nodes=["s4_ode", "s4_cubic"],
            norm_x=0.50,
            norm_y=0.50,
        ),
        MapNode(
            node_id="s3_quartic",
            stage=3,
            lane=2,
            enemy_id="quartic_root",
            title="Polygra Hex",
            module_tag="Modul 3 & 5",
            node_type="combat",
            next_nodes=["s4_cubic"],
            norm_x=0.50,
            norm_y=0.78,
        ),
        # --- Tahap 4 ---
        MapNode(
            node_id="s4_ode",
            stage=4,
            lane=0,
            enemy_id="elite_ode",
            title="ELITE: Laksamana Koral",
            module_tag="Modul 7 Elite",
            node_type="elite",
            next_nodes=["s5_boss"],
            norm_x=0.70,
            norm_y=0.32,
        ),
        MapNode(
            node_id="s4_cubic",
            stage=4,
            lane=1,
            enemy_id="elite_cubic_steep",
            title="ELITE: Lady Nocturne",
            module_tag="Modul 3 & 6 Elite",
            node_type="elite",
            next_nodes=["s5_boss"],
            norm_x=0.70,
            norm_y=0.68,
        ),
        # --- Tahap 5 (Boss Final) ---
        MapNode(
            node_id="s5_boss",
            stage=5,
            lane=0,
            enemy_id="optimization_boss",
            title="BOSS: Konduktor Astro-Pom",
            module_tag="BOSS Modul 10",
            node_type="boss",
            next_nodes=[],
            norm_x=0.90,
            norm_y=0.50,
        ),
    ]
    return {n.node_id: n for n in nodes}


class StageMapManager:
    """Mengelola progres peta ekspedisi 5 tahap dan persistensi Stability pemain."""

    def __init__(self, max_stability: int = MAX_PLAYER_STABILITY) -> None:
        self.total_stages: int = 5
        self.max_stability: int = max_stability
        self.nodes: dict[str, MapNode] = _build_default_nodes()
        self.current_stage: int = 0
        self.last_cleared_node_id: str | None = None
        self.active_node_id: str | None = None
        self.cleared_node_ids: set[str] = set()
        self.visited_path: list[str] = []
        self.player_stability: int = max_stability
        self.is_run_victory: bool = False
        self.debug_unlock_all: bool = False

    def reset_run(self) -> None:
        """Mengulang peta ekspedisi dari Tahap 1 dengan Stability penuh."""
        self.current_stage = 0
        self.last_cleared_node_id = None
        self.active_node_id = None
        self.cleared_node_ids.clear()
        self.visited_path.clear()
        self.player_stability = self.max_stability
        self.is_run_victory = False

    def get_node(self, node_id: str) -> MapNode:
        """Mengambil objek MapNode berdasarkan ID."""
        if node_id not in self.nodes:
            raise KeyError(f"Node peta '{node_id}' tidak ditemukan.")
        return self.nodes[node_id]

    def nodes_by_stage(self, stage: int) -> list[MapNode]:
        """Mengembalikan daftar node pada tahap tertentu secara terurut per jalur."""
        return sorted(
            (n for n in self.nodes.values() if n.stage == stage),
            key=lambda item: item.lane,
        )

    def get_selectable_node_ids(self) -> list[str]:
        """Mengembalikan daftar ID node yang dapat dipilih pemain saat ini."""
        if self.debug_unlock_all:
            return [
                n.node_id
                for stage in range(1, self.total_stages + 1)
                for n in self.nodes_by_stage(stage)
            ]
        if self.is_run_victory:
            return []
        # Jika pemain sudah memilih dan memasuki sebuah node pada tahap ini,
        # node lain pada tahap yang sama dikunci sampai pertarungan selesai.
        if self.active_node_id is not None and self.active_node_id in self.nodes:
            return [self.active_node_id]
        if self.last_cleared_node_id is None:
            return [n.node_id for n in self.nodes_by_stage(1)]
        last_node = self.nodes.get(self.last_cleared_node_id)
        if last_node is None:
            return []
        return list(last_node.next_nodes)

    def is_node_selectable(self, node_id: str) -> bool:
        """Memeriksa apakah node saat ini terbuka untuk diserang."""
        return node_id in self.get_selectable_node_ids()

    def is_node_cleared(self, node_id: str) -> bool:
        """Memeriksa apakah node sudah berhasil ditaklukkan."""
        return node_id in self.cleared_node_ids

    def is_node_skipped(self, node_id: str) -> bool:
        """Memeriksa apakah node pada tahap yang sama atau terlewati dikunci oleh pilihan lain."""
        if self.debug_unlock_all:
            return False
        node = self.nodes.get(node_id)
        if node is None:
            return False
        if self.active_node_id is not None and self.active_node_id in self.nodes:
            active_node = self.nodes[self.active_node_id]
            if node.stage == active_node.stage and node_id != self.active_node_id:
                return True
        return node.stage <= self.current_stage and node_id not in self.cleared_node_ids

    def select_node(self, node_id: str) -> Enemy:
        """Memilih node yang terbuka, menetapkannya aktif, dan mengembalikan Enemy-nya."""
        if node_id not in self.nodes:
            raise ValueError(f"Node '{node_id}' tidak valid.")
        if not self.debug_unlock_all:
            if self.active_node_id is not None and self.active_node_id != node_id:
                active_node = self.nodes.get(self.active_node_id)
                target_node = self.nodes[node_id]
                if active_node is not None and target_node.stage == active_node.stage:
                    raise ValueError(
                        f"Anda sudah memilih node '{self.active_node_id}' pada tahap ini; "
                        "selesaikan pertarungan tersebut terlebih dahulu."
                    )
            if not self.is_node_selectable(node_id):
                raise ValueError(f"Node '{node_id}' masih terkunci atau sudah terlewati.")
        self.active_node_id = node_id
        node = self.nodes[node_id]
        return get_enemy_by_id(node.enemy_id)

    def complete_active_node(self, remaining_stability: int) -> dict[str, Any]:
        """Menandai node aktif selesai, menyimpan Stability + kalibrasi pemulihan."""
        if self.active_node_id is None or self.active_node_id not in self.nodes:
            return {
                "skipped": True,
                "healed": 0,
                "new_stability": self.player_stability,
                "is_run_victory": self.is_run_victory,
            }

        node = self.nodes[self.active_node_id]
        if node.node_id not in self.cleared_node_ids:
            self.cleared_node_ids.add(node.node_id)
            self.visited_path.append(node.node_id)
        self.last_cleared_node_id = node.node_id
        self.current_stage = max(self.current_stage, node.stage)

        clamped_hp = max(0, min(self.max_stability, int(remaining_stability)))
        if node.node_type == "boss" or node.stage >= self.total_stages:
            self.is_run_victory = True
            actual_healed = 0
            new_stability = clamped_hp
        else:
            heal_bonus = 24 if node.node_type == "elite" else 18
            new_stability = min(self.max_stability, clamped_hp + heal_bonus)
            actual_healed = new_stability - clamped_hp

        self.player_stability = new_stability
        self.active_node_id = None
        return {
            "skipped": False,
            "node_id": node.node_id,
            "stage": node.stage,
            "healed": actual_healed,
            "new_stability": new_stability,
            "is_run_victory": self.is_run_victory,
        }

    def get_stage_label(self, node_id: str | None = None) -> str:
        """Menghasilkan label tahap ringkas untuk HUD pertarungan."""
        target_id = node_id if node_id is not None else self.active_node_id
        if target_id is None or target_id not in self.nodes:
            return f"Tahap {max(1, self.current_stage)}/{self.total_stages}"
        node = self.nodes[target_id]
        if node.node_type == "boss":
            return f"BOSS {node.stage}/{self.total_stages}"
        if node.node_type == "elite":
            return f"ELITE {node.stage}/{self.total_stages}"
        return f"Tahap {node.stage}/{self.total_stages}"

    def to_dict(self) -> dict[str, Any]:
        """Mengekspor seluruh progres peta ke dictionary murni yang aman diserialisasi JSON."""
        return {
            "total_stages": int(self.total_stages),
            "current_stage": int(self.current_stage),
            "last_cleared_node_id": self.last_cleared_node_id,
            "active_node_id": self.active_node_id,
            "cleared_node_ids": sorted(self.cleared_node_ids),
            "visited_path": list(self.visited_path),
            "player_stability": int(self.player_stability),
            "max_stability": int(self.max_stability),
            "is_run_victory": bool(self.is_run_victory),
        }

    def load_from_dict(self, data: dict[str, Any]) -> None:
        """Memulihkan progres peta dari dictionary hasil deserialisasi secara defensif."""
        if not isinstance(data, dict):
            raise ValueError("Data state peta harus berupa dictionary.")

        max_stab = max(1, int(data.get("max_stability", MAX_PLAYER_STABILITY)))
        raw_stab = int(data.get("player_stability", max_stab))
        player_stab = max(0, min(max_stab, raw_stab))

        raw_cleared = data.get("cleared_node_ids", [])
        cleared = {
            str(nid) for nid in raw_cleared if isinstance(nid, str) and nid in self.nodes
        } if isinstance(raw_cleared, list) else set()

        raw_visited = data.get("visited_path", [])
        visited = [
            str(nid) for nid in raw_visited if isinstance(nid, str) and nid in self.nodes
        ] if isinstance(raw_visited, list) else []

        raw_last = data.get("last_cleared_node_id")
        last_cleared = raw_last if isinstance(raw_last, str) and raw_last in self.nodes else None

        raw_active = data.get("active_node_id")
        active_node = raw_active if isinstance(raw_active, str) and raw_active in self.nodes else None

        raw_stage = int(data.get("current_stage", 0))
        inferred_stage = max((self.nodes[nid].stage for nid in cleared), default=0)
        current_stage = max(0, min(self.total_stages, max(raw_stage, inferred_stage)))

        self.max_stability = max_stab
        self.player_stability = player_stab
        self.cleared_node_ids = cleared
        self.visited_path = visited
        self.last_cleared_node_id = last_cleared
        self.active_node_id = active_node
        self.current_stage = current_stage
        self.is_run_victory = bool(data.get("is_run_victory", False))
