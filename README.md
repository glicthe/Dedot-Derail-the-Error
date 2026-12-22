# Dedot: Derail the Error

Game *roguelike deck-building* 2.5D untuk Tugas Besar Mata Kuliah **Komputasi Numerik (25TI3101)**. Seluruh aksi pertarungan—mulai dari pergeseran akar, penguraian perisai gelombang, perhitungan *Block* dan serangan area, utilitas turunan, simulasi peluruhan PDB, hingga optimasi Boss—dihitung langsung dari algoritma metode numerik murni Python.

## Fitur Utama

- **6 Modul Komputasi Numerik Terintegrasi** (`engine/numerical/`):
  - **Modul 2 — Deret Taylor & Fourier**: aproksimasi polinomial $P_n(x)$ dan dekomposisi harmonik untuk menghancurkan perisai gelombang musuh.
  - **Modul 3 — Persamaan Nirlanjar**: Metode Bisection (tertutup) dan Newton-Raphson (terbuka dengan deteksi divergensi saat $|f'(x)| < 0.05$).
  - **Modul 5 — Integrasi Numerik**: Aturan Persegi Panjang (menambah kartu penalti *Truncation Error*), Trapesium, dan Simpson 1/3 (aktif saat partisi $n$ genap).
  - **Modul 6 — Turunan Numerik**: Beda Maju (intip dek & *intent*), Beda Mundur (picu ulang kartu terakhir), dan Beda Terpusat (pengali 2× serangan).
  - **Modul 7 — Persamaan Diferensial Biasa (PDB)**: Metode Euler (orde-1) dan Runge-Kutta Orde-4 (RK4).
  - **Modul 10 — Optimasi**: Gradient Descent (dengan pengaturan *learning rate* $\alpha$) dan Simulated Annealing (probabilitas Boltzmann $e^{-\Delta E / T}$ untuk keluar dari *Local Minimum*).
- **Peta Ekspedisi 5 Wilayah (`W1`–`W5`) & Kabut Awan**: Wilayah yang belum terbuka tertutup kabut awan *papercraft* dan terbuka bertahap setiap kali stasiun ditaklukkan hingga Boss Optimasi di `W5`.
- **Sistem Save & Load 5 Slot (`Save 1` – `Save 5`)**: Menggunakan SQLite bawaan Python (`saves/dedot_saves.db`), mendukung *auto-save* serta tombol **Simpan** manual di layar Peta dan Pertarungan, menyimpan progres kabut awan maupun kondisi tengah pertarungan, serta menerapkan aturan *roguelike* (kalah saat *Stability* = 0 mereset progres slot kembali ke `W1`).
- **Lab Parameter (`[L]`) & Mode Akademik (`[F1]` / `[Tab]`)**: Preset perbandingan Konfigurasi A vs B (12 preset untuk 6 modul dengan *seed* deterministik) dan log rumus perhitungan langsung.

---

## Prasyarat

- **Python 3.10 atau 3.11** (direkomendasikan 3.11 agar `pygame` dan `pywebview` terpasang mulus).
- **Node.js (v18+) dan npm** untuk membangun frontend 2.5D di folder `web/`.
- **Git** untuk mengambil kode dari repositori.

---

## Panduan Setup & Instalasi (Windows PowerShell)

### 1. Clone Branch Proyek
```powershell
git clone -b dedot/derail-the-error-v1 https://github.com/glicthe/Slay_The_Error.git
cd Slay_The_Error
```

### 2. Buat & Aktifkan Virtual Environment Python
```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```
> Jika PowerShell menolak `Activate.ps1` karena *Execution Policy*, jalankan sekali `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, atau ganti perintah `python` dengan `.\.venv\Scripts\python.exe`.

### 3. Build Frontend 2.5D (`web/dist/`)
Folder hasil kompilasi `web/dist/` tidak disertakan di Git sehingga perlu di-*build* satu kali sebelum menjalankan `play.py`:
```powershell
cd web
npm install
npm run build
cd ..
```
> Setelah `web/dist/` terbentuk, Anda tidak perlu menjalankan `npm run build` lagi setiap kali ingin bermain. Jalankan ulang `npm run build` hanya apabila ada perubahan pada file di dalam folder `web/`.

---

## Cara Menjalankan Game

Pastikan virtual environment (`.venv`) aktif di root folder proyek.

### 1. Versi Utama 2.5D Storybook (`play.py`)
```powershell
python play.py
```
Opsi tambahan yang tersedia:
```powershell
# Buka di browser standar (alternatif selain jendela desktop pywebview)
python play.py --browser

# Jalankan langsung dengan preset percobaan Lab & seed deterministik
python play.py --preset m10_opt_b --seed 42

# Buka dalam mode layar penuh
python play.py --fullscreen
```

### 2. Mode Development Frontend (Hot-Reload)
Gunakan dua terminal apabila sedang mengedit tampilan di `web/src/`:
- **Terminal 1 (root proyek)**:
  ```powershell
  python play.py --port 8765 --no-browser
  ```
- **Terminal 2 (folder `web/`)**:
  ```powershell
  cd web
  npm run dev
  ```
  Lalu buka `http://localhost:5173` di browser.

### 3. Versi Klasik 2D Pygame (`main.py`)
```powershell
python main.py
```

---

## Menjalankan Pengujian Otomatis (`pytest`)

```powershell
# Jalankan seluruh suite pengujian (numerik, pertarungan, peta, API, dan persistensi)
python -m pytest -v

# Jalankan khusus pengujian 6 modul numerik
python -m pytest -v tests/test_taylor_fourier.py tests/test_nonlinear.py tests/test_integration.py tests/test_derivative.py tests/test_ode.py tests/test_optimization.py

# Jalankan khusus pengujian Save & Load dan REST API
python -m pytest -v tests/test_save_repository.py tests/test_server_api.py
```

---

## Pintasan Keyboard Utama

| Tombol | Fungsi |
| --- | --- |
| `1` – `8` | Mainkan kartu di tangan (saat pertarungan) |
| `E` | Akhiri giliran pemain |
| `F1` / `Tab` | Buka atau tutup Mode Akademik (log rumus & galat) |
| `I` | Buka Petunjuk Strategi |
| `L` | Buka Lab Parameter (uji Konfigurasi A vs B) |
| `M` | Kembali ke Peta Benua |
| `R` | Ulangi pertarungan |
| `S` | Bisukan / nyalakan audio |
| `Esc` | Tutup modal yang sedang terbuka |

---

## Struktur Proyek Singkat

```text
├── config.py                  # Konstanta global & parameter guard numerik
├── play.py                    # Launcher desktop 2.5D (pywebview / fallback browser)
├── server.py                  # Server HTTP/JSON lokal & orkestrasi sesi/save
├── main.py                    # Antarmuka klasik 2D berbasis Pygame
├── data/                      # Katalog 19 kartu dan 11 musuh (5 tahap)
├── engine/
│   ├── numerical/             # 6 solver metode numerik murni Python
│   ├── combat/                # Logika giliran, dek, peta 5 tahap, hint, dan preset Lab
│   └── persistence/           # Lapisan Save & Load berbasis SQLite (5 slot)
├── ui/                        # Komponen antarmuka Pygame 2D
├── web/                       # Frontend 2.5D (React, TypeScript, Vite, Three.js)
└── tests/                     # Suite pengujian unit dan integrasi pytest
```
