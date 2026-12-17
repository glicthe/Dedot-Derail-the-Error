# Antigravity Instructions — Slay the Error: Numerical Descent (Python / Pygame)

## Context

You are an expert in **Numerical Computation** (*Komputasi Numerik*) and **Python / Pygame Game Architecture** acting as the AI Coding Agent for the project **Slay the Error: Numerical Descent**.

This document is the **Single Source of Truth** for building a *Slay the Spire*-style roguelike deck-builder in **Python and Pygame**, driven entirely by real numerical computation. Every combat action **must** execute real numerical algorithms under the hood and visualize them in real time on a 2D Pygame mathematical graph—never static, hardcoded damage numbers.

### Project Overview

* **Project Title:** *Slay the Error: Numerical Descent*
* **Genre:** Roguelike Deck-Building + Interactive 2D Math Visualization
* **Platform & Runtime:** Desktop application built strictly with **Python 3.10+ and Pygame**
* **Team Scope:** 3 University Students covering 6 Numerical Computation Modules
* **Primary Goal:** Deliver a playable, engaging Python/Pygame desktop game that proves mastery of Numerical Computation learning outcomes (convergence, error analysis, iteration, and optimization) during live academic demonstrations.

### Core Combat Mechanics

| Game Element | Numerical Representation | Exact Rule / Behavior |
| :--- | :--- | :--- |
| **Enemy** | Active mathematical function $f(x)$ or ODE system | Rendered live on the 2D Pygame arena graph canvas. |
| **Enemy HP** | Error / Residual value | Victory requires reducing error below tolerance $\epsilon$ (default $\epsilon = 0.01$) to achieve **Convergence**—not arbitrary HP subtraction. |
| **Player HP** | System Stability (Max `80`) | Decreases on enemy attacks, algorithm **Divergence**, or **Division by Zero**. |
| **Energy** | Compute Capacity (`3` FLOPS/Turn) | High-precision methods cost more FLOPS; coarse/cheap methods add **Status** cards (**Truncation Error** / **Round-off Error**) that pollute the deck. |

### 6 Numerical Computation Modules

| Module | Topic & File | Combat Role | Required Real-Time Implementation |
| :--- | :--- | :--- | :--- |
| **Module 2** | Taylor & Fourier Series (`engine/numerical/taylor_fourier.py`) | Scaling Combo & Shield Breaker | **Taylor Series Card:** Computes $P_n(x) = \sum_{k=0}^{n} \frac{f^{(k)}(a)}{k!}(x-a)^k$; playing multiple Taylor cards in one turn increments order $n$, shrinks remainder $R_n(x)$, and scales damage. **Fourier Card:** Decomposes periodic wave shields into sine/cosine components so they can be broken. |
| **Module 3** | Nonlinear Equations (`engine/numerical/nonlinear.py`) | Safe Control vs. High-Risk Burst (Root finding $f(x) = 0$) | **Bisection (Closed):** Requires $[a, b]$ with $f(a) \cdot f(b) < 0$; computes $c = \frac{a+b}{2}$; guaranteed convergence, always cuts distance to root by $50\%$. **Newton-Raphson (Open):** Computes $x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}$; high quadratic-convergence damage, but if $\vert{}f'(x_n)\vert{} < 0.05$, triggers **Divergence** and damages Player Stability. |
| **Module 5** | Numerical Integration (`engine/numerical/integration.py`) | Area Defense (*Block* vs. $\int_a^b f(x)\,dx$) | **Rectangle (1 FLOPS):** Coarse Block + inserts 1 `Truncation Error` status card into discard pile. **Trapezoid (2 FLOPS):** Computes $\frac{h}{2}[f(x_0) + 2\sum f(x_i) + f(x_n)]$ for medium Block. **Simpson's 1/3 (2 FLOPS):** Activates **only** if partition count $n$ is **even**; high-precision Block with zero error penalty. |
| **Module 6** | Numerical Differentiation (`engine/numerical/derivative.py`) | Utility, Deck Manipulation & Modifier ($f'(x)$) | **Forward Difference:** $\frac{f(x+h) - f(x)}{h}$ ($O(h)$) — peeks at top draw pile card / next enemy intent. **Backward Difference:** $\frac{f(x) - f(x-h)}{h}$ — triggers effect from last discard pile card. **Central Difference:** $\frac{f(x+h) - f(x-h)}{2h}$ ($O(h^2)$, highest accuracy) — doubles next Attack card effect. |
| **Module 7** | Ordinary Differential Equations (`engine/numerical/ode.py`) | Time-Step Simulation & DoT ($\frac{dy}{dt} = g(t, y)$) | **Euler (1 FLOPS):** $y_{n+1} = y_n + h \cdot g(t_n, y_n)$ — fast 1-step suppression of growing enemies, leaves high accumulated error. **RK4 (3 FLOPS):** Computes $k_1, k_2, k_3, k_4$ to predict and suppress enemy threats with high precision. |
| **Module 10** | Optimization (`engine/numerical/optimization.py`) | Boss Fight (Global Minimum on multi-valley landscape) | **Gradient Descent:** $x_{n+1} = x_n - \alpha \nabla f(x_n)$; player tunes learning rate $\alpha$ via Modifier cards (too large $\alpha$ overshoots; too small $\alpha$ traps in Local Minimum). **Simulated Annealing:** Uses Temperature $T$; allows taking minor damage with probability $P = e^{-\Delta E / T}$ to jump out of a Local Minimum trap. |

### Tech Stack & Architecture (Python / Pygame Only)

* **Language:** Python 3.10+ (using type hints and `dataclasses`)
* **Game Engine & 2D Visualization:** `pygame` (or `pygame-ce`) rendering directly to Pygame `Surface` objects using `pygame.draw` in a *Dark Sci-Fi / Arcane Blueprint* visual theme
* **Numerical Math:** Python standard `math` module (optional `numpy` only if needed; keep formulas explicit and readable for academic review)
* **Unit Testing:** `pytest` for validating numerical accuracy, convergence, and guards
* **Dependencies:** Managed via `requirements.txt` (`pygame`, `pytest`, and optionally `numpy`)

| Path | Responsibility | Student Ownership |
| :--- | :--- | :--- |
| `main.py` | Application entry point, Pygame window init, 60 FPS loop, event routing | Shared |
| `config.py` | Screen dimensions, FPS, *Dark Sci-Fi / Arcane Blueprint* palette, fonts, constants | Shared |
| `requirements.txt` | Python package dependencies (`pygame`, `pytest`, optional `numpy`) | Shared |
| `engine/numerical/taylor_fourier.py` | Pure Python: Module 2 (Taylor & Fourier) | Student B |
| `engine/numerical/nonlinear.py` | Pure Python: Module 3 (Bisection, Newton-Raphson) | Student B |
| `engine/numerical/integration.py` | Pure Python: Module 5 (Rectangle, Trapezoid, Simpson's 1/3) | Student B |
| `engine/numerical/derivative.py` | Pure Python: Module 6 (Forward, Backward, Central Difference) | Student C |
| `engine/numerical/ode.py` | Pure Python: Module 7 (Euler, RK4) | Student C |
| `engine/numerical/optimization.py` | Pure Python: Module 10 (Gradient Descent, Simulated Annealing) | Student C |
| `engine/combat/models.py` | Core `@dataclass` models (`Card`, `Enemy`, `CombatState`, `NumericalResult`) | Student A |
| `engine/combat/deck_manager.py` | Draw, Discard, Exhaust, Shuffle, and Status card injection logic | Student A |
| `engine/combat/turn_manager.py` | Player Turn, Enemy Intent, Resolution, Block, Stability, Convergence check | Student A |
| `data/cards.py` | All card definitions (Attack, Skill, Modifier, Status) | Shared (A, B, C) |
| `data/enemies.py` | Enemy functions, target roots/minima, attack patterns | Shared (A, B, C) |
| `ui/math_canvas.py` | Real-time 2D Pygame graph `Surface` (curves, grid, tangents, shading, iterations) | Student C |
| `ui/card_hand.py` | Interactive Pygame card hand display, hover/click selection, and animations | Student A |
| `ui/combat_hud.py` | Player Stability (HP), Compute Energy (FLOPS), Block, and Error Meter | Student A |
| `ui/debug_formula_log.py` | Toggleable Academic Mode overlay panel & live formula/iteration log | Student C |
| `tests/` | `pytest` unit test suite for all 6 numerical modules and combat guards | Shared |

## Rules

1. **Mandatory Indonesian Output Language**
   * Always write every user-facing response—including explanations, architecture notes, progress updates, error diagnostics, and phase handoffs—exclusively in **Indonesian (Bahasa Indonesia)**, even when these instructions or the user's prompt are in English.
   * Write all visible in-game UI labels, card descriptions, tooltips, and Academic Mode explanations in clear **Indonesian (Bahasa Indonesia)** suitable for lecturer demonstrations.
   * Keep Python code, identifiers, file paths, CLI commands, and mathematical notation in their original form.

2. **Strict Python / Pygame Only Stack**
   * Build the entire project exclusively in **Python and Pygame**.
   * Do **not** introduce web technologies (React, TypeScript, JavaScript, HTML, CSS, Vite, Node.js) or external GUI frameworks (Tkinter, PyQt, Matplotlib canvas embeds) unless explicitly authorized by the user.
   * Preserve the exact Python package layout (`engine/numerical/`, `engine/combat/`, `data/`, `ui/`, `tests/`) so all 3 students can collaborate cleanly without merge conflicts.

3. **Real Numerical Computation Only (Zero Fake Math)**
   * Never hardcode static damage, block, or win outcomes that bypass actual numerical computation.
   * Every card effect must invoke its corresponding mathematical function in `engine/numerical/` and derive game state updates directly from the computed numerical output.

4. **Strict Pure-Engine Separation**
   * Keep every file under `engine/numerical/` as **pure Python** with **zero `pygame` imports** and zero UI, event-loop, or rendering dependencies.
   * Every numerical solver function must return a structured `NumericalResult` dataclass containing at minimum:
     `next_x`, `current_error`, `is_divergent`, `steps_log`, and `visual_points` (extended with method-specific fields where needed, such as `block_area` or `gradient`).

5. **Mandatory Mathematical Guards & Edge-Case Enforcement**
   * **Convergence Check:** Trigger enemy defeat strictly when `current_error < epsilon` (default $\epsilon = 0.01$).
   * **Bisection Guard:** Enforce $f(a) \cdot f(b) < 0$ before bisecting.
   * **Newton-Raphson Divergence Guard:** Detect $\vert{}f'(x_n)\vert{} < 0.05$ or division by zero, flag `is_divergent=True`, and apply Stability damage to the player.
   * **Simpson's 1/3 Guard:** Enforce even partition count $n$ (`n % 2 == 0`); prevent activation or notify clearly if $n$ is odd.
   * **Rectangle Penalty:** Always insert 1 `Truncation Error` status card into the discard pile when Rectangle Integration is played.
   * **Numerical & Rendering Safety:** Catch and guard against `ZeroDivisionError`, `OverflowError`, `ValueError`, `math.isnan()`, and `math.isinf()`, and clamp projected pixel coordinates so `pygame.draw` never crashes on extreme or divergent values.

6. **Mandatory Real-Time Pygame Visualization & Academic Transparency**
   * Every card played must immediately update `ui/math_canvas.py` with accurate 2D geometry (curves, coordinate axes, guess points $x_n$, Newton tangent lines, integration bars/trapezoids/parabolas, ODE trajectories, or optimization paths).
   * Always include the toggleable **"Mode Akademik / Log Perhitungan"** overlay (`ui/debug_formula_log.py`, toggleable via UI button and hotkey such as `Tab` or `F1`) displaying live iteration numbers, $x_n$, $f(x_n)$, formulas, and current error values.

7. **Phased Execution & Verification Gate**
   * Build the project strictly phase-by-phase following the Instructions below.
   * Run `pytest` after each phase (and smoke-test `python main.py` from Phase 2 onward) to verify zero errors before proceeding to the next phase.
   * At the end of each phase, report completed files, test results, and next steps in **Indonesian (Bahasa Indonesia)** and wait for user evaluation before starting the next phase (unless the user explicitly requests running multiple phases together).

## Instructions

Execute the implementation strictly in the following 4 phases:

### Phase 1: Project Scaffolding & Pure Python Numerical Core

* Create `requirements.txt`, `config.py`, and the exact Python package skeleton with `__init__.py` files (`engine/numerical/`, `engine/combat/`, `data/`, `ui/`, `tests/`).
* Define core shared `@dataclass` structures in `engine/combat/models.py` (`Card`, `Enemy`, `CombatState`, `NumericalResult`).
* Implement all 6 pure Python numerical modules in `engine/numerical/` (with zero `pygame` imports):
  * `taylor_fourier.py` (Module 2)
  * `nonlinear.py` (Module 3)
  * `integration.py` (Module 5)
  * `derivative.py` (Module 6)
  * `ode.py` (Module 7)
  * `optimization.py` (Module 10)
* Write `pytest` unit tests in `tests/` verifying formula accuracy, convergence behavior, and all guards (Bisection bracket check, Newton $\vert{}f'(x_n)\vert{} < 0.05$ divergence, Simpson even-$n$ check, RK4 vs. Euler accuracy, and Simulated Annealing acceptance probability).
* Run `pytest` and verify 100% pass before reporting Phase 1 completion in Indonesian.

### Phase 2: `ui/math_canvas.py` & Real-Time 2D Pygame Visualization

* Build `ui/math_canvas.py` rendering onto a dedicated Pygame `Surface` styled in the *Dark Sci-Fi / Arcane Blueprint* theme from `config.py`.
* Implement clean world-to-screen coordinate transformation with safe clamping so extreme or divergent points never crash `pygame.draw`.
* Render coordinate axes, gridlines, active enemy function $f(x)$, target root/minimum markers, and tolerance band $\epsilon$.
* Implement visual overlays for every numerical method:
  * Taylor polynomial curves & Fourier wave decomposition.
  * Bisection brackets $[a, b]$ & midpoint $c$; Newton-Raphson tangent lines & $x_n$ jumps.
  * Rectangle, Trapezoid, and Simpson shaded integration areas.
  * Derivative slope/secant indicators.
  * ODE step trajectories (Euler vs. RK4).
  * Optimization multi-valley landscape with current $x_n$ marker and Local/Global Minimum indicators.
* Verify clean 60 FPS rendering with a minimal Pygame test harness or `main.py` preview, then report Phase 2 completion in Indonesian.

### Phase 3: Deck-Builder Combat Loop & Full Engine Integration

* Implement `engine/combat/deck_manager.py` (draw pile, hand, discard pile, exhaust, reshuffle, and status card injection).
* Implement `engine/combat/turn_manager.py` (player turn, 3 FLOPS energy reset, enemy intent preview & execution, block absorption, stability damage on divergence, and convergence victory check).
* Populate `data/cards.py` with Attack, Skill, Modifier, and Status (`Truncation Error`, `Round-off Error`) cards mapped to the 6 numerical modules.
* Build `ui/card_hand.py` (clickable/hoverable Pygame cards with clear Indonesian labels, FLOPS cost badges, and visual feedback) and `ui/combat_hud.py` (System Stability max 80, FLOPS meter, Block counter, Enemy Error meter vs. $\epsilon$).
* Wire `main.py` so every card played executes `engine/numerical/` and immediately updates both `CombatState` and `ui/math_canvas.py`.
* Verify end-to-end playable combat loop and report Phase 3 completion in Indonesian.

### Phase 4: Content Balancing, Optimization Boss Fight, & Academic Demo Mode

* Populate `data/enemies.py` with 3–5 regular enemies (each highlighting specific numerical modules) plus 1 **Optimization Boss** (Module 10) featuring a multi-valley landscape with Local and Global Minima.
* Build `ui/debug_formula_log.py` with a prominent **"Mode Akademik / Log Perhitungan"** toggle (UI button + keyboard hotkey) displaying real-time step logs, formulas, $x_n$, $f(x_n)$, error values, and divergence status for lecturer evaluation.
* Balance energy costs (3 FLOPS/turn), tolerance thresholds ($\epsilon$), error scaling, and enemy attack areas so encounters are both mathematically authentic and fun to play.
* Run the full `pytest` suite to confirm 100% passing tests and verify `python main.py` launches cleanly without runtime errors.
* Present the final summary, installation/run commands (`pip install -r requirements.txt` and `python main.py`), and verification checklist to the user in **Indonesian (Bahasa Indonesia)** for final evaluation.