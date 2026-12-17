"""Pengelola giliran dan resolusi pertarungan berbasis komputasi numerik nyata.

Setiap kartu yang dimainkan mengeksekusi solver murni di engine/numerical/ dan
memperbarui CombatState langsung dari hasil NumericalResult.
"""

from __future__ import annotations

import math
import random
from typing import Any

from config import INITIAL_HAND_SIZE
from engine.combat.deck_manager import DeckManager
from engine.combat.models import (
    Card,
    CardType,
    CombatState,
    EnemyType,
    NumericalResult,
)
from engine.numerical.derivative import (
    backward_difference,
    central_difference,
    forward_difference,
)
from engine.numerical.integration import (
    rectangle_rule,
    simpson_one_third,
    trapezoid_rule,
)
from engine.numerical.nonlinear import bisection_step, newton_raphson_step
from engine.numerical.ode import euler_step, rk4_solve
from engine.numerical.optimization import (
    gradient_descent_step,
    simulated_annealing_step,
)
from engine.numerical.taylor_fourier import fourier_decompose, taylor_approximation


class TurnManager:
    """Mengorkestrasi giliran pemain, eksekusi kartu numerik, dan serangan musuh."""

    def __init__(
        self,
        deck_manager: DeckManager | None = None,
        rng: random.Random | None = None,
    ) -> None:
        self._rng = rng if rng is not None else random.Random()
        self.deck_manager = deck_manager if deck_manager is not None else DeckManager(self._rng)

    def start_combat(self, state: CombatState) -> None:
        """Memulai pertarungan: kocok dek, reset giliran 1, tarik 5 kartu, hitung intent."""
        self.deck_manager.shuffle_draw_pile(state)
        state.turn_number = 1
        state.reset_turn_modifiers()
        self.deck_manager.draw_cards(state, INITIAL_HAND_SIZE)
        self.prepare_enemy_intent(state)
        state.academic_log.append(
            f"Pertarungan dimulai melawan {state.enemy.name} ({state.enemy.formula_str}), "
            f"target galat < {state.epsilon}."
        )

    def prepare_enemy_intent(self, state: CombatState) -> dict[str, Any]:
        """Menghitung rencana serangan musuh giliran ini dari integral luas kurva."""
        intent = self._compute_intent_for_turn(state, state.turn_number)
        state.current_intent = intent
        return intent

    def _compute_intent_for_turn(self, state: CombatState, turn_num: int) -> dict[str, Any]:
        """Menghitung niat serangan area musuh berbasis Trapezoid pada interval serangan."""
        enemy = state.enemy
        interval = enemy.attack_interval
        intent_name = "Serangan Area Integral"
        scale = 1.0

        if enemy.attack_intents:
            cfg = enemy.attack_intents[(max(1, turn_num) - 1) % len(enemy.attack_intents)]
            intent_name = str(cfg.get("name", intent_name))
            interval = tuple(cfg.get("interval", interval))  # type: ignore[assignment]
            scale = float(cfg.get("scale", 1.0))

        a, b = float(interval[0]), float(interval[1])
        if a == b:
            b = a + 1.5
        elif a > b:
            a, b = b, a

        res = trapezoid_rule(lambda x: abs(enemy.func(x)), a, b, n=20, epsilon=state.epsilon)
        raw_area = res.block_area if (not res.is_divergent and math.isfinite(res.block_area)) else 10.0
        turn_wave = 1.0 + 0.08 * ((max(1, turn_num) - 1) % 3)
        damage = max(6.0, min(22.0, round(raw_area * scale * turn_wave, 1)))

        return {
            "name": intent_name,
            "damage": damage,
            "raw_area": raw_area,
            "interval": (a, b),
            "description": f"{intent_name} ~{damage:.1f} dmg (Integral [{a:.1f}, {b:.1f}])",
        }

    @staticmethod
    def can_play_card(state: CombatState, card: Card) -> tuple[bool, str]:
        """Memvalidasi apakah kartu di tangan boleh dimainkan pada giliran saat ini."""
        if state.is_victory or state.is_defeat:
            return (False, "Pertarungan telah berakhir.")
        if not any(item is card for item in state.hand):
            return (False, "Kartu tidak berada di tangan pemain.")
        if card.unplayable or card.card_type == CardType.STATUS:
            return (False, f"Kartu Status '{card.name}' tidak dapat dimainkan.")
        if state.flops < card.flops_cost:
            return (
                False,
                f"FLOPS tidak mencukupi (butuh {card.flops_cost}, tersisa {state.flops}).",
            )
        return (True, "")

    def play_card(
        self,
        state: CombatState,
        hand_index: int,
        *,
        free_cast: bool = False,
        card_override: Card | None = None,
    ) -> tuple[bool, NumericalResult | None, str]:
        """Memainkan 1 kartu, memanggil solver numerik nyata, dan memperbarui CombatState."""
        if card_override is not None:
            card = card_override
            if state.is_victory or state.is_defeat:
                return (False, None, "Pertarungan telah berakhir.")
            if card.unplayable or card.card_type == CardType.STATUS:
                return (False, None, f"Kartu Status '{card.name}' tidak dapat dimainkan.")
        else:
            if hand_index < 0 or hand_index >= len(state.hand):
                return (False, None, "Indeks kartu tidak valid.")
            card = state.hand[hand_index]
            if not free_cast:
                allowed, reason = self.can_play_card(state, card)
                if not allowed:
                    return (False, None, reason)

        is_attack = card.card_type == CardType.ATTACK
        multiplier = state.next_attack_multiplier
        double_active = is_attack and multiplier > 1.0

        key = card.method_key
        replay_target: Card | None = None
        if key == "backward_diff":
            replay_target = self.deck_manager.get_last_playable_discard(state)

        success, res, message = self._dispatch_method(state, card, double_active)
        if not success or res is None:
            if res is not None:
                state.last_result = res
                state.academic_log.append(f"[GUARD] {card.name}: {res.guard_reason or message}")
            return (False, res, message)

        if double_active:
            state.next_attack_multiplier = 1.0

        if not free_cast:
            state.flops = max(0, state.flops - card.flops_cost)

        if card_override is None:
            self.deck_manager.discard_card(state, card)

        state.iteration_count += 1
        state.x_history.append(state.current_x)
        state.last_result = res
        state.history_results.append(res)

        if res.steps_log:
            state.academic_log.append(f"[{card.name}] {res.steps_log[-1]}")
        else:
            state.academic_log.append(f"[{card.name}] {message}")

        # Cek konvergensi ketat setelah penyelesaian efek kartu
        if (
            not res.is_divergent
            and state.active_shield <= 0.0
            and state.check_convergence(state.current_error)
        ):
            state.is_victory = True
            message = f"{message} KONVERGEN! Galat {state.current_error:.5f} < {state.epsilon}."
            state.academic_log.append(f"[MENANG] Sistem mencapai konvergensi (< {state.epsilon})!")

        # Khusus Backward Difference: picu ulang kartu terakhir di Discard Pile secara gratis
        if key == "backward_diff":
            if replay_target is not None and not state.is_victory and not state.is_defeat:
                rep_ok, rep_res, rep_msg = self.play_card(
                    state, -1, free_cast=True, card_override=replay_target
                )
                if rep_ok and rep_res is not None:
                    return (
                        True,
                        rep_res,
                        f"Beda Mundur memicu ulang '{replay_target.name}': {rep_msg}",
                    )
            else:
                message = f"{message} (Tidak ada kartu di Discard Pile untuk dipicu ulang.)"

        return (True, res, message)

    def _dispatch_method(
        self,
        state: CombatState,
        card: Card,
        double_active: bool,
    ) -> tuple[bool, NumericalResult | None, str]:
        """Menjalankan fungsi numerik yang sesuai dan menerapkan hasilnya ke state."""
        enemy = state.enemy
        key = card.method_key

        if key == "bisection":
            a = state.bracket_a if state.bracket_a is not None else (
                enemy.initial_bracket[0] if enemy.initial_bracket else enemy.x_domain[0]
            )
            b = state.bracket_b if state.bracket_b is not None else (
                enemy.initial_bracket[1] if enemy.initial_bracket else enemy.x_domain[1]
            )
            res = bisection_step(enemy.func, a, b, epsilon=state.epsilon)
            if res.guard_triggered and not res.is_divergent:
                return (False, res, res.guard_reason)

            if double_active and not res.is_divergent and not res.is_converged:
                res2 = bisection_step(
                    enemy.func,
                    float(res.metadata["a"]),
                    float(res.metadata["b"]),
                    epsilon=state.epsilon,
                )
                if not res2.guard_triggered:
                    res2.steps_log = res.steps_log + ["[2x Central Diff] Langkah kedua:"] + res2.steps_log
                    res = res2

            if not res.is_divergent:
                state.bracket_a = float(res.metadata.get("a", a))
                state.bracket_b = float(res.metadata.get("b", b))
                state.current_x = res.next_x
                if state.active_shield <= 0.0:
                    state.current_error = res.current_error
                else:
                    return (
                        True,
                        res,
                        "Perisai Gelombang masih aktif! Pecahkan perisai dengan Fourier terlebih dahulu.",
                    )
            return (True, res, f"Bisection mempersempit interval ke c={res.next_x:.4f}.")

        if key == "newton_raphson":
            res = newton_raphson_step(
                enemy.func, state.current_x, df=enemy.derivative_func, epsilon=state.epsilon
            )
            if double_active and not res.is_divergent and not res.is_converged:
                res2 = newton_raphson_step(
                    enemy.func, res.next_x, df=enemy.derivative_func, epsilon=state.epsilon
                )
                res2.steps_log = res.steps_log + ["[2x Central Diff] Langkah kedua:"] + res2.steps_log
                res2.visual_points = res.visual_points + res2.visual_points
                res = res2

            if res.is_divergent:
                lost = state.apply_stability_damage(res.stability_penalty)
                return (
                    True,
                    res,
                    f"DIVERGENSI Newton-Raphson! Stability berkurang {lost}.",
                )

            state.current_x = res.next_x
            if state.active_shield <= 0.0:
                state.current_error = res.current_error
            else:
                return (
                    True,
                    res,
                    "Perisai Gelombang menahan serangan! Gunakan Dekomposisi Fourier.",
                )
            return (True, res, f"Newton-Raphson melompat ke x={res.next_x:.4f}.")

        if key == "taylor_series":
            order = state.taylor_order
            res = taylor_approximation(
                enemy.func,
                x=state.current_x,
                a=state.taylor_anchor,
                order=order,
                epsilon=state.epsilon,
                x_domain=enemy.x_domain,
            )
            state.taylor_order = min(15, order + 1)
            if res.is_divergent:
                state.apply_stability_damage(res.stability_penalty)
                return (True, res, res.guard_reason)

            if state.active_shield > 0.0:
                return (
                    True,
                    res,
                    f"Taylor orde-{order} dihitung, namun Perisai Gelombang masih aktif.",
                )

            if enemy.enemy_type == EnemyType.WAVE_SHIELD:
                state.current_error = min(state.current_error, res.current_error)
                return (
                    True,
                    res,
                    f"Deret Taylor orde-{order} menekan sisa R_n menjadi {state.current_error:.4f}.",
                )

            # Gunakan turunan polinomial Taylor P_n'(x) untuk memandu langkah aproksimasi akar
            coeffs = list(res.metadata.get("coefficients", []))
            dx = state.current_x - state.taylor_anchor
            p_val = res.computed_value - enemy.target_value
            p_deriv = sum(k * c * (dx ** (k - 1)) for k, c in enumerate(coeffs) if k >= 1)
            d_min, d_max = enemy.x_domain
            steps = 2 if double_active else 1
            curr_x = state.current_x
            for _ in range(steps):
                dx_loop = curr_x - state.taylor_anchor
                pv = sum(c * (dx_loop**k) for k, c in enumerate(coeffs)) - enemy.target_value
                pd = sum(k * c * (dx_loop ** (k - 1)) for k, c in enumerate(coeffs) if k >= 1)
                if math.isfinite(pd) and abs(pd) >= 0.05:
                    cand_x = curr_x - 0.8 * (pv / pd)
                    curr_x = max(d_min, min(d_max, cand_x))
                elif math.isfinite(p_deriv) and abs(p_val) > 0:
                    curr_x = curr_x - 0.25 * math.copysign(1.0, p_val)
            try:
                new_err = abs(float(enemy.func(curr_x)) - enemy.target_value)
                if not math.isfinite(new_err):
                    new_err = res.current_error
            except (ZeroDivisionError, OverflowError, ValueError, TypeError):
                new_err = res.current_error

            state.current_x = curr_x
            state.current_error = new_err
            res.next_x = curr_x
            res.current_error = new_err
            res.is_converged = new_err < state.epsilon
            return (
                True,
                res,
                f"Deret Taylor orde-{order} memandu x->{curr_x:.4f} (galat={new_err:.4f}).",
            )

        if key == "fourier_decompose":
            harmonics = int(card.params.get("num_harmonics", 4))
            d0, d1 = enemy.x_domain
            period = (d1 - d0) if (d1 > d0) else (2.0 * math.pi)
            shield_in = state.active_shield if state.active_shield > 0.0 else enemy.shield_strength
            res = fourier_decompose(
                enemy.func,
                num_harmonics=harmonics,
                period=period,
                x_start=d0,
                eval_x=state.current_x,
                shield_strength=shield_in,
                epsilon=state.epsilon,
            )
            if res.is_divergent:
                state.apply_stability_damage(res.stability_penalty)
                return (True, res, res.guard_reason)
            rem = float(res.metadata.get("remaining_shield", 0.0))
            state.active_shield = 0.0 if rem <= 1e-6 else rem
            if enemy.enemy_type == EnemyType.WAVE_SHIELD and state.active_shield <= 0.0:
                state.current_error = res.current_error
            return (
                True,
                res,
                f"Dekomposisi Fourier ({harmonics} harmonik) menyisakan perisai {state.active_shield:.1f}.",
            )

        if key in ("rectangle_integration", "trapezoid_integration", "simpson_integration"):
            a, b = enemy.attack_interval
            if a == b:
                a, b = 0.0, 2.0
            integrand = lambda x: abs(enemy.func(x))
            if key == "rectangle_integration":
                mode = str(card.params.get("mode", "left"))
                res = rectangle_rule(integrand, a, b, n=state.partition_n, mode=mode, epsilon=state.epsilon)
                for status_id in res.status_cards_to_add:
                    self.deck_manager.inject_status_card(state, status_id, count=1, destination="discard")
            elif key == "trapezoid_integration":
                res = trapezoid_rule(integrand, a, b, n=state.partition_n, epsilon=state.epsilon)
            else:
                res = simpson_one_third(integrand, a, b, n=state.partition_n, epsilon=state.epsilon)
                if res.guard_triggered:
                    return (False, res, res.guard_reason)

            if res.is_divergent:
                state.apply_stability_damage(res.stability_penalty)
                return (True, res, res.guard_reason)

            state.block += res.block_area
            extra = " + 1 Truncation Error ke Discard!" if res.status_cards_to_add else ""
            return (True, res, f"Memperoleh +{res.block_area:.1f} Block.{extra}")

        if key == "forward_diff":
            h = float(card.params.get("h", 0.2))
            res = forward_difference(
                enemy.func, state.current_x, h=h, exact_derivative=enemy.derivative_func, epsilon=state.epsilon
            )
            state.peeked_draw_card = self.deck_manager.peek_top_draw(state)
            next_intent = self._compute_intent_for_turn(state, state.turn_number + 1)
            state.peeked_intent = str(next_intent["description"])
            top_name = state.peeked_draw_card.name if state.peeked_draw_card else "Kosong"
            return (
                True,
                res,
                f"Beda Maju mengintip Draw: '{top_name}' & Intent berikutnya: ~{next_intent['damage']:.1f} dmg.",
            )

        if key == "backward_diff":
            h = float(card.params.get("h", 0.2))
            res = backward_difference(
                enemy.func, state.current_x, h=h, exact_derivative=enemy.derivative_func, epsilon=state.epsilon
            )
            return (True, res, f"Beda Mundur menghitung f'(x)~{res.computed_value:.4f}.")

        if key == "central_diff":
            h = float(card.params.get("h", 0.2))
            res = central_difference(
                enemy.func, state.current_x, h=h, exact_derivative=enemy.derivative_func, epsilon=state.epsilon
            )
            state.next_attack_multiplier = float(res.metadata.get("attack_multiplier", 2.0))
            return (
                True,
                res,
                f"Beda Terpusat O(h^2): kartu Attack berikutnya aktif 2x!",
            )

        if key in ("euler_ode", "rk4_ode"):
            g_fn = enemy.ode_func if enemy.ode_func is not None else (
                lambda t, y: -abs(enemy.func(t)) * 0.4 - 0.8 * y
            )
            h = float(card.params.get("h", 0.25))
            if key == "euler_ode":
                res = euler_step(
                    g_fn, state.ode_t, state.ode_y, h=h, target_y=enemy.target_value, epsilon=state.epsilon
                )
            else:
                steps = int(card.params.get("steps", 2)) * (2 if double_active else 1)
                res = rk4_solve(
                    g_fn,
                    state.ode_t,
                    state.ode_y,
                    h=h,
                    steps=steps,
                    target_y=enemy.target_value,
                    epsilon=state.epsilon,
                )

            if res.is_divergent:
                state.apply_stability_damage(res.stability_penalty)
                return (True, res, res.guard_reason)

            state.ode_t = res.next_x
            state.ode_y = res.computed_value
            state.current_x = res.next_x
            if enemy.enemy_type == EnemyType.ODE_GROWTH and state.active_shield <= 0.0:
                state.current_error = res.current_error
            elif state.active_shield <= 0.0:
                state.current_error = min(state.current_error, res.current_error)

            if key == "euler_ode":
                lte = res.metadata.get("local_truncation_error")
                if isinstance(lte, (int, float)) and lte > 0.05:
                    self.deck_manager.inject_status_card(state, "roundoff_error", count=1, destination="discard")
                    return (
                        True,
                        res,
                        f"Euler y={state.ode_y:.4f} (galat lokal tinggi -> +1 Round-off Error).",
                    )
            return (True, res, f"{res.method_name}: t={state.ode_t:.2f}, y={state.ode_y:.4f}.")

        if key == "gradient_descent":
            g_min_x = enemy.global_minimum[0] if enemy.global_minimum else None
            g_min_val = enemy.global_minimum[1] if enemy.global_minimum else None
            res = gradient_descent_step(
                enemy.func,
                state.current_x,
                alpha=state.learning_rate,
                df=enemy.derivative_func,
                global_min_x=g_min_x,
                global_min_val=g_min_val,
                epsilon=state.epsilon,
            )
            if double_active and not res.is_divergent and not res.is_converged:
                res2 = gradient_descent_step(
                    enemy.func,
                    res.next_x,
                    alpha=state.learning_rate,
                    df=enemy.derivative_func,
                    global_min_x=g_min_x,
                    global_min_val=g_min_val,
                    epsilon=state.epsilon,
                )
                res2.steps_log = res.steps_log + ["[2x Central Diff] Langkah kedua:"] + res2.steps_log
                res2.visual_points = res.visual_points + res2.visual_points[-1:]
                res = res2

            if res.is_divergent:
                lost = state.apply_stability_damage(res.stability_penalty)
                return (True, res, f"Overshoot Gradient Descent! Stability -{lost}.")

            state.current_x = res.next_x
            if state.active_shield <= 0.0:
                state.current_error = res.current_error
            return (True, res, f"Gradient Descent (alpha={state.learning_rate:.3f}) -> x={res.next_x:.4f}.")

        if key == "simulated_annealing":
            g_min_val = enemy.global_minimum[1] if enemy.global_minimum else None
            step_size = float(card.params.get("step_size", 2.0))
            cooling_rate = float(card.params.get("cooling_rate", 0.85))
            res = simulated_annealing_step(
                enemy.func,
                state.current_x,
                temperature=state.temperature,
                step_size=step_size,
                cooling_rate=cooling_rate,
                global_min_val=g_min_val,
                epsilon=state.epsilon,
                rng=self._rng,
                x_bounds=enemy.x_domain,
            )
            state.current_x = res.next_x
            state.temperature = float(res.metadata.get("next_temperature", state.temperature))
            if state.active_shield <= 0.0:
                state.current_error = res.current_error
            if res.stability_penalty > 0:
                state.apply_stability_damage(res.stability_penalty)
                return (
                    True,
                    res,
                    f"Simulated Annealing melompat uphill (Stability -{res.stability_penalty}) ke x={res.next_x:.4f}.",
                )
            return (True, res, f"Simulated Annealing -> x={res.next_x:.4f}, T={state.temperature:.2f}.")

        if key == "tune_alpha":
            factor = float(card.params.get("factor", 1.5))
            old_alpha = state.learning_rate
            state.learning_rate = max(0.005, min(5.0, old_alpha * factor))
            res = NumericalResult(
                next_x=state.current_x,
                current_error=state.current_error,
                is_divergent=False,
                steps_log=[f"Learning rate alpha diubah: {old_alpha:.4f} -> {state.learning_rate:.4f}."],
                method_name="Pengatur Learning Rate (alpha)",
                formula_display=f"alpha_baru = alpha * {factor:.2f}",
                computed_value=state.learning_rate,
            )
            return (True, res, f"Alpha disesuaikan menjadi {state.learning_rate:.4f}.")

        if key == "adjust_partition":
            delta = int(card.params.get("delta", 1))
            old_n = state.partition_n
            new_n = old_n + delta
            if new_n > 10:
                new_n = 1
            elif new_n < 1:
                new_n = 1
            state.partition_n = new_n
            parity = "GENAP" if (new_n % 2 == 0) else "GANJIL"
            res = NumericalResult(
                next_x=state.current_x,
                current_error=state.current_error,
                is_divergent=False,
                steps_log=[f"Jumlah partisi integrasi n: {old_n} -> {new_n} ({parity})."],
                method_name="Pengatur Partisi Integrasi",
                formula_display="n_baru = n + delta",
                computed_value=float(new_n),
            )
            return (True, res, f"Partisi integrasi menjadi n={new_n} ({parity}).")

        return (False, None, f"Metode kartu '{key}' belum dikenali.")

    def end_player_turn(self, state: CombatState) -> dict[str, Any]:
        """Menutup giliran pemain, memproses serangan musuh vs Block, dan mereset giliran baru."""
        if state.is_victory or state.is_defeat:
            return {"skipped": True}

        intent = state.current_intent or self.prepare_enemy_intent(state)
        raw_damage = float(intent.get("damage", 8.0))
        blocked = min(state.block, raw_damage)
        unblocked = max(0.0, raw_damage - state.block)
        hp_damage = int(math.ceil(unblocked))
        actual_lost = state.apply_stability_damage(hp_damage)

        state.academic_log.append(
            f"[Giliran {state.turn_number}] Musuh menyerang {raw_damage:.1f} dmg "
            f"(ditahan Block {blocked:.1f}, Stability -{actual_lost})."
        )

        if not state.is_defeat:
            self.deck_manager.discard_hand(state)
            state.turn_number += 1
            state.reset_turn_modifiers()
            state.peeked_intent = None
            state.peeked_draw_card = None
            self.deck_manager.draw_cards(state, INITIAL_HAND_SIZE)
            self.prepare_enemy_intent(state)

        return {
            "skipped": False,
            "raw_damage": raw_damage,
            "blocked": blocked,
            "stability_lost": actual_lost,
            "turn_number": state.turn_number,
            "is_defeat": state.is_defeat,
        }
