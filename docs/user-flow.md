# USER-FLOW.md — Alur Pengguna & State Interaksi LinierLab

Dokumen ini memetakan alur interaksi utama (*happy path*), jalur alternatif (*preset* & *quick input*), serta penanganan galat (*error & fallback path*) pada seluruh modul LinierLab.

---

## 1. Alur Navigasi Global (App Shell)

Saat halaman `index.html` dimuat (`DOMContentLoaded` di `src/main.js`), seluruh modul diinisialisasi dan pengguna diarahkan ke **Beranda (`section-overview`)**.

```mermaid
flowchart TD
    Start(["Buka index.html"]) --> Overview["Beranda: section-overview"]
    Overview -->|"Klik Sidebar / Mobile Drawer / Kartu Modul"| Switch{"Target Modul"}
    Switch -->|"section-calc"| Calc["Kalkulator Cepat Pecahan"]
    Switch -->|"section-matrix"| Matrix["Operasi Matriks Dasar"]
    Switch -->|"section-vector"| Vector["Analisis & Operasi Vektor R² & R³"]
    Switch -->|"section-vector-space"| VectorSpace["Ruang Vektor, Basis, Dimensi, Rank & Nulitas"]
    Switch -->|"section-gauss"| SPL["SPL: Gauss, Gauss-Jordan & AI Soal Cerita"]
    Calc & Matrix & Vector & VectorSpace & SPL -->|"Klik Menu Sidebar / Mobile Drawer"| Switch
```

**Detail Interaksi Shell:**
- Pada viewport `<= 960px`, klik tombol hamburger `#mobile-menu-open-btn` membuka `<dialog id="mobile-nav-dialog">` dengan `showModal()`. Memilih item menu atau mengklik *backdrop* menutup drawer dan me-reset scroll `.app-workspace` ke atas (`scrollTo({ top: 0, behavior: "smooth" })`).
- Topbar `#topbar-breadcrumb` dan `#topbar-title` otomatis diperbarui dari objek `ROUTE_META`.

---

## 2. Alur Modul Kalkulator Cepat (`section-calc`)

```mermaid
flowchart TD
    C1["Fokus / Klik Layar Kalkulator"] --> C2["Ketik via Keyboard atau Klik Keypad Virtual"]
    C2 --> C3["Sanitasi karakter & Auto-close kurung sementara"]
    C3 --> C4{"Evaluasi Real-time"}
    C4 -->|"Valid"| C5["Tampilkan Angka Desimal (Pemisah Koma)"]
    C5 --> C6{"Penyebut Pecahan > 1?"}
    C6 -->|"Ya"| C7["Tampilkan Pecahan Eksak Bertumpuk"]
    C6 -->|"Tidak (Bulat)"| C8["Sembunyikan Baris Pecahan"]
    C4 -->|"Ekspresi Belum Lengkap saat Ketik"| C9["Tahan Error Box (Tetap Hening)"]
    C2 -->|"Tekan Enter atau ="| C10{"Evaluasi Eksplisit"}
    C10 -->|"Error / Bagi 0 / Kurung Tak Seimbang"| C11["Tampilkan #quick-calc-error"]
    C5 -->|"Klik Angka Hasil"| C12["Salin ke Clipboard & Muncul Badge 'Tersalin!' (1.8 dtk)"]
    C2 -->|"Tekan Esc atau Klik AC"| C13["Reset Input ke Kosong & Hasil '0'"]
```

---

## 3. Alur Modul Operasi Matriks Dasar (`section-matrix`)

```mermaid
flowchart TD
    M1["Masuk Tab Operasi Matriks (Default: Penjumlahan, 3×3)"] --> M2["Pilih Operasi: + / − / A×B / B×A"]
    M2 --> M3["Pilih Ukuran Ordo: 2×2, 3×3, 4×4, 5×5"]
    M3 --> M4{"Operasi + atau −?"}
    M4 -->|"Ya"| M5["Opsional: Centang 'Pengali Skalar' & Isi k₁, k₂"]
    M4 -->|"Tidak (Perkalian)"| M6["Bar Pengali Skalar Disembunyikan"]
    M5 & M6 --> M7["Isi Elemen Matriks A & B (Bulat / Desimal / a/b)"]
    M7 --> M8["Opsional: Klik 'Tukar' untuk A ↔ B & k₁ ↔ k₂"]
    M8 --> M9["Klik 'Hitung Operasi Matriks'"]
    M9 --> M10{"Validasi Input & Ordo"}
    M10 -->|"Semua Elemen 0 / Skalar k₁=k₂=0"| M11["Tampilkan #mat-ops-error"]
    M10 -->|"Ordo Tidak Sesuai"| M11
    M10 -->|"Valid"| M12["Tampilkan Persamaan Visual Matriks Eksak"]
    M12 --> M13{"Operasi Perkalian?"}
    M13 -->|"Ya"| M14["Tampilkan Rincian Dot-Product Elemen per Elemen"]
    M13 -->|"Tidak"| M15["Selesai: Hasil Pecahan Eksak Tertampil"]
```

---

## 4. Alur Modul Vektor `R² & R³` (`section-vector`)

Pengguna dapat memilih **6 Topik Vektor** (termasuk **Gambar Vektor 3D**) atau menekan tombol **Preset Contoh Cepat** (`3u − 4v`, `|7i + 24j|`, `Kesamaan p = q`, `Kurir`, `Motor`, `Drone`, `Robot`, serta preset Plot 3D).

```mermaid
flowchart TD
    V1["Masuk Tab Vektor (Default: Operasi Vektor, R², u + v)"] --> V2{"Pilih Jalur Input"}
    V2 -->|"Klik Contoh Cepat"| V3["Otomatis Pindah Mode, Isi Form & Siap Hitung"]
    V2 -->|"Pilih Topik Vektor Manual"| V4{"Topik Terpilih"}
    V4 -->|"Operasi Vektor"| V5["Pilih R²/R³, +/- & Opsional Skalar k₁u ± k₂v; Input atau Parse '3i - 2j'"]
    V4 -->|"Besar Vektor |v|"| V6["Pilih R²/R³; Input Komponen atau Parse Notasi Cepat"]
    V4 -->|"Vektor Dua Titik"| V7["Pilih R²/R³; Isi Titik Pangkal P₁ & Ujung P₂"]
    V4 -->|"Kesamaan (p = q)"| V8["Pilih R²/R³; Isi Ekspresi Linear Kiri-Kanan & Target (misal a + b)"]
    V4 -->|"Soal Perpindahan (R²)"| V9["Isi Posisi Awal P₀(x₀, y₀) & Tambah/Edit Langkah Arah/Kustom"]
    V4 -->|"Gambar Vektor 3D (R³)"| V9B["Pilih 1–3 Vektor R³ atau Preset 1A/1B/1C"]
    V3 & V5 & V6 & V7 & V8 & V9 & V9B --> V10["Klik 'Hitung & Tampilkan Langkah Vektor'"]
    V10 --> V11{"Validasi Input"}
    V11 -->|"Format Tak Valid / Tak Ada Solusi"| V12["Tampilkan #vec-error-box"]
    V11 -->|"Valid"| V13["Render Ringkasan Hasil (3 Notasi / Bentuk Akar / Ringkasan 3D)"]
    V13 --> V14["Render Kartu Langkah Berurutan (#vec-steps-list)"]
    V14 --> V15{"Tipe Visualisasi"}
    V15 -->|"Mode 2D (R²)"| V16["Render Grafik Bidang Koordinat 2D SVG"]
    V15 -->|"Mode Gambar 3D (R³)"| V16B["Render Grafik Kartesius 3D SVG (x, y, z)"]
    V15 -->|"Mode R³ Non-Plot"| V17["Sembunyikan Panel Grafik"]
```

---

## 5. Alur Modul Ruang Vektor, Basis, Dimensi, Rank & Nulitas (`section-vector-space`)

1. Pengguna memilih salah satu tab sub-modul: **Ruang Euclides**, **Kombinasi Linear**, **Membangun (Span)**, **Bebas Linear**, **Basis**, **Dimensi**, **Basis Subruang, Rank & Nulitas**, atau **Uji 4 Syarat Subruang** (atau memilih 11+ preset kuliah).
2. Mengisi vektor/matriks dan menekan **"Hitung & Tampilkan Pembuktian"**.
3. Sistem merender kerangka akademis 4 pilar (**1. Diketahui → 2. Ditanya → 3. Penyelesaian → 4. Kesimpulan**) berbasis `runObeReduction()` atau determinan kofaktor.

---

## 6. Alur Modul SPL, OBE & AI Soal Cerita (`section-gauss`)

Modul ini memiliki **dua mode utama**: Mode Manual (`Eliminasi Gauss` / `Eliminasi Gauss-Jordan`) dan Mode `Soal Cerita` (AI Matrix Modeler).

### 5.1 Alur Mode Manual (Input Matriks Augmented)

1. Pengguna memilih metode (**Eliminasi Gauss** atau **Eliminasi Gauss-Jordan**) dan ukuran sistem (**2, 3, atau 4 Variabel**).
2. Mengisi sel koefisien `x₁..xₙ` dan konstanta `k` (mendukung bulat, negatif, desimal, pecahan `a/b`; *blur* pada sel kosong otomatis kembali ke `0`).
3. Menekan **"Selesaikan Operasi Baris Elementer (OBE)"**.
4. Sistem memvalidasi format angka, memastikan matriks & koefisien tidak seluruhnya nol, lalu menjalankan `solveSPL()`:
   - **Inkonsisten (`0 = k`):** Tampilkan `#spl-error-box` dengan penjelasan kontradiksi baris.
   - **Solusi Tak Hingga:** Tampilkan banner variabel bebas + solusi contoh (`parameter = 0`) + langkah OBE (+ substitusi balik jika Gauss).
   - **Solusi Unik:** Tampilkan nilai eksak `x₁..xₙ`, urutan kartu langkah OBE berpanah, dan **Tahap Substitusi Balik** (khusus metode Gauss).

### 5.2 Alur Mode AI Soal Cerita (Teks / Gambar / PDF + Smart Cache + Quota Fallback)

```mermaid
flowchart TD
    A1["Klik Pill 'Soal Cerita'"] --> A2["Panel AI Muncul, Input Manual Disembunyikan"]
    A2 --> A3["Isi Teks Soal dan/atau Unggah Gambar/PDF (Klik atau Drag & Drop)"]
    A3 -->|"Jika Unggah File"| A4{"Validasi Format & Ukuran > 0"}
    A4 -->|"Tidak Valid"| A5["Tampilkan Error Format & Reset Dropzone"]
    A4 -->|"Valid"| A6["FileReader + Image.decode() + Animasi Progress GSAP 0–100%"]
    A6 --> A7["Siap Dianalisis (Bisa Klik Thumbnail untuk Lightbox Pratinjau)"]
    A3 & A7 --> A8["Klik 'Ekstraksi Matriks & Selesaikan OBE'"]
    A8 --> A9{"Cek localStorage Smart Cache (spl_cache_v4_*)"}
    A9 -->|"Cache Hit (0 Token)"| A10["Langsung Render Analisis AI, Grid Matriks & Solusi OBE"]
    A9 -->|"Cache Miss"| A11["Deteksi Metode Lokal (Jika Teks) + Mulai Laser Scan GSAP"]
    A11 --> A12["Panggil Gemini API (Fallback 3 Model, Timeout 45 dtk/model)"]
    A12 -->|"Sukses JSON Valid"| A13["Normalisasi Matriks (2x3..4x5) & Simpan ke localStorage"]
    A13 --> A10
    A12 -->|"HTTP 429 / Quota Limit"| A14["Tampilkan #story-quota-card + Badge 'Antrean Kuota AI Penuh'"]
    A14 -->|"Klik 'Coba Analisis Ulang'"| A8
    A14 -->|"Klik Pill Metode Gauss / Gauss-Jordan"| A15["Pindah ke Input Matriks Manual (100% Offline)"]
    A12 -->|"Error Lain / Matriks Kosong"| A16["Hentikan Laser Scan & Tampilkan #spl-error-box"]
```

**Catatan Pembatalan & Race-Condition Guard:**
- Jika pengguna mengganti file, menghapus file, atau berpindah ke mode manual saat unggahan atau pemanggilan Gemini API masih berjalan, `cancelOngoingUpload()` dan `cancelOngoingAnalysis()` membatalkan `FileReader`, menghentikan timeline GSAP, menaikkan `analysisSessionToken`, serta memicu `AbortController.abort()` pada `fetch` yang aktif.
