"""Launcher Desktop Native untuk Dedot: Derail the Error.

Menjalankan mesin Komputasi Numerik Python murni (server.py) di latar belakang
dan membuka permainan langsung sebagai jendela aplikasi desktop native via
pywebview (tanpa tab atau address bar browser). Jika pywebview belum tersedia,
otomatis fallback ke browser lokal.
"""

from __future__ import annotations

import argparse
import multiprocessing
import os
import sys
import threading
import time
import webbrowser

from engine.combat.experiment_config import EXPERIMENT_PRESETS
from server import create_server


def _ensure_std_streams() -> None:
    """Mencegah AttributeError pada mode --windowed PyInstaller saat stdout/stderr bernilai None."""
    if sys.stdout is None:
        sys.stdout = open(os.devnull, "w", encoding="utf-8")
    if sys.stderr is None:
        sys.stderr = open(os.devnull, "w", encoding="utf-8")


def main() -> None:
    multiprocessing.freeze_support()
    _ensure_std_streams()
    parser = argparse.ArgumentParser(
        description="Dedot: Derail the Error — Storybook 2.5D Numerical RPG"
    )
    parser.add_argument("--host", type=str, default="127.0.0.1", help="Host server lokal.")
    parser.add_argument(
        "--port",
        type=int,
        default=0,
        help="Port server lokal (0 = pilih port kosong otomatis).",
    )
    parser.add_argument("--seed", type=int, default=None, help="RNG seed deterministik untuk percobaan.")
    parser.add_argument(
        "--preset",
        type=str,
        default="default",
        choices=sorted(EXPERIMENT_PRESETS.keys()),
        help="Preset konfigurasi percobaan A vs B.",
    )
    parser.add_argument("--fullscreen", action="store_true", help="Buka jendela game dalam mode layar penuh.")
    parser.add_argument("--browser", action="store_true", help="Buka di browser standar alih-alih jendela desktop native.")
    parser.add_argument("--no-browser", action="store_true", help="Mode headless server saja (tidak membuka jendela/browser).")
    args = parser.parse_args()

    httpd = create_server(args.host, args.port, seed=args.seed, preset=args.preset)
    actual_port = httpd.server_address[1]
    url = f"http://{args.host}:{actual_port}"

    if args.no_browser:
        print(f"Dedot: Derail the Error server berjalan di {url} (Ctrl+C untuk berhenti).")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            httpd.server_close()
        return

    server_thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    server_thread.start()

    if not args.browser:
        try:
            import webview  # type: ignore[import-untyped]

            print(f"Membuka jendela desktop Dedot: Derail the Error ({url})...")
            webview.create_window(
                title="Dedot: Derail the Error",
                url=url,
                width=1440,
                height=860,
                min_size=(1120, 680),
                resizable=True,
                fullscreen=args.fullscreen,
                background_color="#b8e2ff",
            )
            webview.start(debug=False)
            httpd.shutdown()
            httpd.server_close()
            return
        except Exception as exc:
            print(f"Jendela desktop pywebview tidak tersedia ({exc}); membuka fallback browser...")

    print(f"Dedot: Derail the Error berjalan di {url} (Ctrl+C untuk berhenti).")
    time.sleep(0.35)
    webbrowser.open(url)
    try:
        server_thread.join()
    except KeyboardInterrupt:
        print("\nMenutup Dedot: Derail the Error...")
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()
