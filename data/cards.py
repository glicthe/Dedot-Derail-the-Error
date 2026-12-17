"""Katalog definisi seluruh kartu komputasi numerik (murni Python, tanpa Pygame).

Seluruh label nama dan deskripsi kartu menggunakan Bahasa Indonesia untuk
keperluan gameplay dan demonstrasi akademik.
"""

from __future__ import annotations

from dataclasses import replace

from engine.combat.models import Card, CardType, EnemyType, NumericalModule

CARD_CATALOG: dict[str, Card] = {
    # --- Modul 2: Deret Taylor & Fourier ---
    "taylor_series": Card(
        card_id="taylor_series",
        name="Deret Taylor",
        card_type=CardType.ATTACK,
        module=NumericalModule.MOD2_TAYLOR_FOURIER,
        flops_cost=1,
        description="Hitung P_n(x) dan naikkan orde n tiap kombo untuk perkecil sisa R_n(x).",
        method_key="taylor_series",
        params={},
    ),
    "fourier_decompose": Card(
        card_id="fourier_decompose",
        name="Dekomposisi Fourier",
        card_type=CardType.SKILL,
        module=NumericalModule.MOD2_TAYLOR_FOURIER,
        flops_cost=2,
        description="Urai perisai gelombang periodik menjadi 4 harmonik sinus/cosinus.",
        method_key="fourier_decompose",
        params={"num_harmonics": 4},
    ),
    # --- Modul 3: Persamaan Non-Linier ---
    "bisection": Card(
        card_id="bisection",
        name="Metode Bisection",
        card_type=CardType.ATTACK,
        module=NumericalModule.MOD3_NONLINEAR,
        flops_cost=1,
        description="Metode tertutup [a, b] (syarat f(a)*f(b)<0): pangkas galat interval 50%.",
        method_key="bisection",
        params={},
    ),
    "newton_raphson": Card(
        card_id="newton_raphson",
        name="Newton-Raphson",
        card_type=CardType.ATTACK,
        module=NumericalModule.MOD3_NONLINEAR,
        flops_cost=2,
        description="Serangan konvergensi kuadratik! Awas: |f'(x)| < 0.05 memicu Divergensi.",
        method_key="newton_raphson",
        params={},
    ),
    # --- Modul 5: Integrasi Numerik ---
    "rectangle_block": Card(
        card_id="rectangle_block",
        name="Integrasi Persegi",
        card_type=CardType.SKILL,
        module=NumericalModule.MOD5_INTEGRATION,
        flops_cost=1,
        description="Block cepat dari luas Riemann, namun menyisipkan 1 Truncation Error.",
        method_key="rectangle_integration",
        params={"mode": "left"},
    ),
    "trapezoid_block": Card(
        card_id="trapezoid_block",
        name="Integrasi Trapesium",
        card_type=CardType.SKILL,
        module=NumericalModule.MOD5_INTEGRATION,
        flops_cost=2,
        description="Hitung Block menengah dari luas trapesium pada interval serangan musuh.",
        method_key="trapezoid_integration",
        params={},
    ),
    "simpson_block": Card(
        card_id="simpson_block",
        name="Simpson 1/3",
        card_type=CardType.SKILL,
        module=NumericalModule.MOD5_INTEGRATION,
        flops_cost=2,
        description="Block presisi tinggi tanpa penalti. Hanya aktif jika partisi n GENAP!",
        method_key="simpson_integration",
        params={},
    ),
    "adjust_partition": Card(
        card_id="adjust_partition",
        name="Atur Partisi n",
        card_type=CardType.MODIFIER,
        module=NumericalModule.MOD5_INTEGRATION,
        flops_cost=0,
        description="Ubah jumlah partisi integrasi n (+1) agar memenuhi syarat genap Simpson.",
        method_key="adjust_partition",
        params={"delta": 1},
    ),
    # --- Modul 6: Turunan Numerik ---
    "forward_diff": Card(
        card_id="forward_diff",
        name="Beda Maju",
        card_type=CardType.MODIFIER,
        module=NumericalModule.MOD6_DERIVATIVE,
        flops_cost=1,
        description="Forward Difference O(h): intip kartu teratas Draw Pile & intent berikutnya.",
        method_key="forward_diff",
        params={"h": 0.2},
    ),
    "backward_diff": Card(
        card_id="backward_diff",
        name="Beda Mundur",
        card_type=CardType.MODIFIER,
        module=NumericalModule.MOD6_DERIVATIVE,
        flops_cost=1,
        description="Backward Difference O(h): picu ulang efek kartu terakhir di Discard Pile.",
        method_key="backward_diff",
        params={"h": 0.2},
    ),
    "central_diff": Card(
        card_id="central_diff",
        name="Beda Terpusat",
        card_type=CardType.MODIFIER,
        module=NumericalModule.MOD6_DERIVATIVE,
        flops_cost=1,
        description="Central Difference O(h^2): gandakan (2x) efek kartu Attack berikutnya.",
        method_key="central_diff",
        params={"h": 0.2},
    ),
    # --- Modul 7: Persamaan Diferensial Biasa ---
    "euler_step": Card(
        card_id="euler_step",
        name="Langkah Euler",
        card_type=CardType.ATTACK,
        module=NumericalModule.MOD7_ODE,
        flops_cost=1,
        description="Simulasi PDB orde-1 cepat; menambah Round-off Error jika galat lokal tinggi.",
        method_key="euler_ode",
        params={"h": 0.25},
    ),
    "rk4_step": Card(
        card_id="rk4_step",
        name="Runge-Kutta RK4",
        card_type=CardType.ATTACK,
        module=NumericalModule.MOD7_ODE,
        flops_cost=3,
        description="Simulasi PDB orde-4 (k1..k4) untuk meredam ancaman dengan presisi tinggi.",
        method_key="rk4_ode",
        params={"h": 0.35, "steps": 3},
    ),
    # --- Modul 10: Optimasi ---
    "gradient_descent": Card(
        card_id="gradient_descent",
        name="Gradient Descent",
        card_type=CardType.ATTACK,
        module=NumericalModule.MOD10_OPTIMIZATION,
        flops_cost=1,
        description="Turuni gradien menggunakan laju alpha saat ini; hati-hati overshoot/jebakan!",
        method_key="gradient_descent",
        params={},
    ),
    "simulated_annealing": Card(
        card_id="simulated_annealing",
        name="Simulated Annealing",
        card_type=CardType.SKILL,
        module=NumericalModule.MOD10_OPTIMIZATION,
        flops_cost=2,
        description="Lompatan probabilistik P = exp(-dE/T) untuk keluar dari jebakan Min Lokal.",
        method_key="simulated_annealing",
        params={"step_size": 2.6, "cooling_rate": 0.85},
    ),
    "tune_alpha_up": Card(
        card_id="tune_alpha_up",
        name="Naikkan Alpha",
        card_type=CardType.MODIFIER,
        module=NumericalModule.MOD10_OPTIMIZATION,
        flops_cost=0,
        description="Kalikan learning rate alpha dengan 1.5x untuk langkah optimasi lebih besar.",
        method_key="tune_alpha",
        params={"factor": 1.5},
    ),
    "tune_alpha_down": Card(
        card_id="tune_alpha_down",
        name="Turunkan Alpha",
        card_type=CardType.MODIFIER,
        module=NumericalModule.MOD10_OPTIMIZATION,
        flops_cost=0,
        description="Perkecil learning rate alpha (0.5x) untuk cegah overshoot & poles lembah.",
        method_key="tune_alpha",
        params={"factor": 0.5},
    ),
    # --- Kartu Status (Penalti Galat) ---
    "truncation_error": Card(
        card_id="truncation_error",
        name="Truncation Error",
        card_type=CardType.STATUS,
        module=NumericalModule.STATUS_PENALTY,
        flops_cost=0,
        description="Galat pemotongan dari metode kasar. Memenuhi tangan & tidak bisa dimainkan.",
        method_key="status_truncation",
        params={},
        unplayable=True,
    ),
    "roundoff_error": Card(
        card_id="roundoff_error",
        name="Round-off Error",
        card_type=CardType.STATUS,
        module=NumericalModule.STATUS_PENALTY,
        flops_cost=0,
        description="Akumulasi galat pembulatan numerik. Mengganggu ritme penarikan kartu.",
        method_key="status_roundoff",
        params={},
        unplayable=True,
    ),
}


def create_card(card_id: str) -> Card:
    """Membuat salinan independen objek Card berdasarkan ID di katalog."""
    if card_id not in CARD_CATALOG:
        raise KeyError(f"Kartu dengan ID '{card_id}' tidak ditemukan di CARD_CATALOG.")
    template = CARD_CATALOG[card_id]
    return replace(template, params=dict(template.params))


def build_starter_deck() -> list[Card]:
    """Membangun dek awal seimbang berisi 13 kartu inti kombo dan pertahanan."""
    ids = [
        "bisection",
        "bisection",
        "newton_raphson",
        "newton_raphson",
        "taylor_series",
        "taylor_series",
        "rectangle_block",
        "trapezoid_block",
        "simpson_block",
        "forward_diff",
        "backward_diff",
        "central_diff",
        "adjust_partition",
    ]
    return [create_card(cid) for cid in ids]


def build_deck_for_enemy(enemy_type: EnemyType) -> list[Card]:
    """Membangun dek yang diseimbangkan (12-13 kartu) sesuai modul utama tiap tipe musuh."""
    if enemy_type == EnemyType.WAVE_SHIELD:
        ids = [
            "fourier_decompose",
            "fourier_decompose",
            "taylor_series",
            "taylor_series",
            "taylor_series",
            "bisection",
            "newton_raphson",
            "rectangle_block",
            "trapezoid_block",
            "simpson_block",
            "forward_diff",
            "backward_diff",
            "central_diff",
        ]
        return [create_card(cid) for cid in ids]

    if enemy_type == EnemyType.ODE_GROWTH:
        ids = [
            "euler_step",
            "euler_step",
            "euler_step",
            "rk4_step",
            "rk4_step",
            "rectangle_block",
            "trapezoid_block",
            "simpson_block",
            "adjust_partition",
            "forward_diff",
            "backward_diff",
            "central_diff",
        ]
        return [create_card(cid) for cid in ids]

    if enemy_type == EnemyType.OPTIMIZATION_BOSS:
        ids = [
            "gradient_descent",
            "gradient_descent",
            "gradient_descent",
            "simulated_annealing",
            "simulated_annealing",
            "tune_alpha_down",
            "tune_alpha_down",
            "tune_alpha_up",
            "rectangle_block",
            "trapezoid_block",
            "simpson_block",
            "central_diff",
            "backward_diff",
        ]
        return [create_card(cid) for cid in ids]

    return build_starter_deck()
