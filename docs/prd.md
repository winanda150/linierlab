# PRD — LinierLab (Studio Komputasi Aljabar Linier)

> **Status Dokumen:** v2.0 (diselaraskan dengan arsitektur Vite + `src/core/*.ts` + mesin OBE terpusat)  
> **Bahasa Produk:** Bahasa Indonesia (`lang="id"`)  
> **Target Platform:** Web Desktop & Mobile (Vite Static SPA, di-hosting di Vercel)

---

## 1. Ringkasan Eksekutif & Visi Produk

**LinierLab** adalah aplikasi web komputasi Aljabar Linier interaktif bergaya *workspace dashboard* yang dirancang untuk membantu mahasiswa, pelajar, dan pengajar memahami sekaligus menyelesaikan persoalan Aljabar Linier secara **eksak (tanpa galat pembulatan *floating-point*)** dan **transparan (langkah demi langkah)**.

Berbeda dengan kalkulator matriks umum yang hanya menampilkan hasil akhir desimal, LinierLab memfokuskan nilai tambah pada:
1. **Aritmatika Pecahan Eksak (`Frac`) & Bentuk Akar Sederhana (`a√b`)** di seluruh modul.
2. **Alur Penyelesaian Berurutan (*Step-by-Step*)** yang mengikuti konvensi akademik perkuliahan Aljabar Linier (Operasi Baris Elementer, Substitusi Balik, perkalian elemen matriks, serta konversi notasi vektor).
3. **AI Matrix Modeler (Gemini AI)** untuk mengubah soal cerita (teks maupun unggahan foto/tangkapan layar/PDF) menjadi model SPL dan matriks augmented `[ A | k ]` secara otomatis, lengkap dengan *Smart Cache* lokal untuk menghemat kuota API.

---

## 2. Latar Belakang Masalah

1. **Error Pembulatan pada Kalkulator Umum:** Penggunaan bilangan desimal saat eliminasi Gauss/Gauss-Jordan sering mengaburkan pola pecahan asli (misal `1/3` menjadi `0.3333`) sehingga menyulitkan proses belajar dan verifikasi tugas.
2. **Kurangnya Transparansi Langkah Kerja:** Mahasiswa membutuhkan rincian *mengapa* dan *bagaimana* suatu baris ditukar, dinormalisasi, atau dieliminasi, bukan sekadar jawaban akhir.
3. **Hambatan Pemodelan Soal Cerita:** Mengubah soal cerita kontekstual menjadi variabel keputusan, persamaan linear standar, dan matriks augmented `[ A | k ]` adalah salah satu titik kesulitan utama bagi pelajar.
4. **Fragmentasi Alat Hitung:** Pelajar sering berpindah antar aplikasi terpisah untuk kalkulator pecahan, operasi matriks, vektor `R²/R³`, dan solver SPL.

---

## 3. Target Pengguna & Segmen

| Segmen | Deskripsi Singkat | Kebutuhan Utama |
| :--- | :--- | :--- |
| **Mahasiswa Teknik / MIPA / Informatika** | Sedang menempuh mata kuliah Aljabar Linier (lihat materi di `docs/materi-aljabar/`) | Verifikasi tugas, memahami langkah OBE & substitusi balik, menyederhanakan panjang vektor akar |
| **Pelajar SMA / Persiapan Ujian** | Mempelajari matriks dasar, SPL 2–3 variabel, dan vektor `R²/R³` | Contoh cepat (*preset*), input notasi basis `i, j, k`, serta visualisasi koordinat 2D |
| **Dosen / Asisten Praktikum** | Mendemonstrasikan langkah eliminasi atau soal cerita di kelas | Tampilan *dashboard* bersih, pecahan bertumpuk vertikal yang mudah dibaca proyektor |

---

## 4. Tujuan Produk & Metrik Keberhasilan

### Tujuan Produk
- Menyediakan **5 modul komputasi aktif** + Beranda dalam satu *dashboard* terpadu.
- Menjamin 100% komputasi inti (Kalkulator, Matriks, Vektor, Ruang Vektor, SPL OBE) berjalan **offline / client-side** tanpa ketergantungan jaringan.
- Menyediakan pemodelan soal cerita berbasis AI yang tangguh terhadap batas kuota (HTTP 429) dengan *fallback* mulus ke input manual.

### Indikator Keberhasilan (KPI Teknis & Produk)
- **Akurasi Eksak:** 0 selisih pembulatan untuk operasi rasional pada seluruh modul yang memakai `App.Core.Frac`.
- **Efisiensi Token AI:** Pengulangan soal teks/berkas yang identik dilayani dari `localStorage` (`spl_cache_v4_*`) dengan konsumsi **0 token API**.
- **Aksesibilitas & Responsivitas:** Mendukung lebar layar `320px` hingga `1440px+` dengan target sentuh minimal `36px–48px` dan dukungan penuh *keyboard* serta `prefers-reduced-motion`.

---

## 5. Cakupan Fitur (Functional Requirements)

### F1. Dashboard Shell & Navigasi (`section-overview`, `src/main.js`)
- **Sidebar Desktop** (`268px`) dan **Mobile Drawer** (`<dialog id="mobile-nav-dialog">`) untuk berpindah antar-tampilan: Beranda, Kalkulator Cepat, Operasi Matriks, Vektor `R² & R³`, **Ruang Vektor, Basis, Rank & Nulitas**, serta **SPL & Eliminasi OBE**.
- **Topbar Sticky** menampilkan *breadcrumb* kontekstual dan judul modul aktif sesuai `ROUTE_META`.
- **Halaman Beranda** menampilkan ringkasan kapabilitas studio dan kartu akses cepat ke seluruh modul aktif.

### F2. Kalkulator Cepat Pecahan Eksak (`section-calc`, `quick-calculator.js`)
- **FR-2.1:** Evaluasi ekspresi aritmatika *real-time* saat mengetik maupun melalui keypad virtual (`0–9`, `+`, `−`, `×`, `÷`, `(`, `)`, `%`, `,`, `AC`, `⌫`).
- **FR-2.2:** Mendukung perkalian implisit (`2(3 + 4)`), pangkat (`^`), persen (`%`), koma desimal (`,`) maupun titik (`.`), simbol unicode (`×`, `÷`, `−`), serta *auto-close* kurung saat masih mengetik.
- **FR-2.3:** Menampilkan hasil utama berformat pemisah ribuan koma sekaligus konversi pecahan eksak paling sederhana (`d > 1`) dalam tampilan bertumpuk vertikal.
- **FR-2.4:** Salin hasil sekali klik ke *clipboard* dengan umpan balik status `"Tersalin!"` dan dukungan pintasan keyboard (`Enter`/`=` untuk validasi error eksplisit, `Esc` untuk bersihkan layar).

### F3. Operasi Matriks Dasar (`section-matrix`, `matrix-operations.js`)
- **FR-3.1:** Mendukung pemilihan ordo persegi `2×2`, `3×3` (default), `4×4`, dan `5×5`.
- **FR-3.2:** Mendukung operasi **Penjumlahan (`A + B`)**, **Pengurangan (`A − B`)**, **Kombinasi Pengali Skalar (`k₁A ± k₂B`)** (melalui *checkbox* pengali skalar), serta **Perkalian Matriks (`A × B` dan `B × A`)**.
- **FR-3.3:** Menerima input bilangan bulat, negatif, desimal, dan pecahan (`a/b`) dengan sanitasi karakter otomatis dan seleksi teks saat fokus sel.
- **FR-3.4:** Tombol **Tukar (`A ↔ B`)** menukar isi matriks beserta label dan nilai skalar `k₁ ↔ k₂`.
- **FR-3.5:** Menampilkan persamaan matriks visual berkurung siku beserta langkah perhitungan rinci elemen per elemen (untuk perkalian matriks).
- **FR-3.6:** Validasi kompatibilitas ordo dan peringatan jika seluruh elemen bernilai nol (atau skalar kombinasi bernilai nol).

### F4. Analisis & Operasi Vektor `R² & R³` (`section-vector`, `src/modules/vector-operations.js`)
- **FR-4.1:** **6 sub-mode** topik vektor:
  1. **Operasi Vektor** (`u + v`, `u − v`, dan kombinasi skalar `k₁u ± k₂v`) pada `R²` atau `R³`.
  2. **Besar Vektor `|v|`** dengan penyederhanaan bentuk akar kuadrat eksak `(numOut * √rad) / denOut` via `simplifySqrtFrac`.
  3. **Vektor Dua Titik** (`P₁P₂ = OP₂ − OP₁`).
  4. **Kesamaan Dua Vektor (`p = q`)** menggunakan parser ekspresi linear 1 variabel (`parseLinearVarExpr`) dan evaluasi ekspresi target opsional.
  5. **Soal Perpindahan** pada `R²` berbasis arah mata angin atau vektor perpindahan kustom berskala.
  6. **Gambar Vektor 3D (`plot3d`)** untuk memvisualisasikan vektor `R³` pada sistem koordinat Kartesius 3D SVG lengkap dengan garis bantu proyeksi sumbu `x, y, z`.
- **FR-4.2:** Setiap vektor hasil disajikan dalam **3 notasi setara**: Vektor Kolom, Vektor Baris `(x, y, z)`, dan Notasi Basis Satuan `xi + yj + zk`.
- **FR-4.3:** Input cepat notasi teks (misal `3i - 2j + 7k` atau `(1, -3)`) dengan tombol **Terapkan**.
- **FR-4.4:** **Preset Contoh Cepat** (termasuk `3u − 4v`, `|7i + 24j|`, `Kesamaan p = q`, `Kurir`, `Motor`, `Drone`, `Robot`, serta preset Plot 3D `i, j, k`, soal B, dan soal C).
- **FR-4.5:** Visualisasi **Bidang Koordinat `R²` (SVG)** pada mode 2D dan **Koordinat Kartesius 3D (`R³` SVG)** pada mode Plot 3D.

### F5. Ruang Vektor, Basis, Dimensi, Rank & Nulitas (`section-vector-space`, `src/modules/vector-space/`)
- **FR-5.1 (Ruang Euclides `R²`–`R⁵`):** Panjang vektor, jarak `d(ū, v̄)`, penjumlahan, perkalian skalar, dan hasil kali titik.
- **FR-5.2 (Kombinasi Linear, Membangun & Bebas Linear):** Pengujian konsistensi SPL dengan RREF simbolik (`ū`), relasi ketergantungan linear, serta pengecekan determinan eksak.
- **FR-5.3 (Basis & Dimensi Terpisah):** Tab **Basis** (verifikasi membangun + bebas linear via OBE atau determinan kofaktor) dan tab **Dimensi** (dimensi ruang solusi SPL homogen `Ax = 0`).
- **FR-5.4 (Subruang, Rank & Nulitas):** Basis ruang kolom, ruang baris (`Aᵀ`), ruang nol (*null space*), verifikasi Teorema Rank–Nulitas, Uji 4 Syarat Subruang, dan referensi 10 Aksioma Ruang Vektor.

### F6. SPL, Mesin OBE Anti-Pecahan & AI Soal Cerita (`section-gauss`, `src/core/obe-engine.ts`, `src/modules/spl-solver.js`, `src/modules/ai-story-modeler.js`)
- **FR-6.1:** Penyelesaian SPL ukuran **2×2**, **3×3 (default)**, dan **4×4**.
- **FR-6.2:** Pemilihan metode **Eliminasi Gauss (Opsi A)** (eselon baris / segitiga atas + Substitusi Balik tanpa memaksakan pecahan pada pivot akhir) atau **Eliminasi Gauss-Jordan** (RREF dengan normalisasi pecahan ditunda ke akhir).
- **FR-6.3:** Klasifikasi hasil SPL: **Solusi Unik**, **Solusi Tak Hingga (Variabel Bebas)**, dan **Inkonsisten (`0 = k`)**.
- **FR-6.4:** Mesin OBE anti-pecahan membersihkan pecahan awal, menyisipkan langkah selisih bulat bila perlu, memakai kombinasi KPK bulat, dan menjelaskan asal-usul pengali secara transparan.
- **FR-6.5:** Mode **Soal Cerita (AI Matrix Modeler)** untuk teks maupun gambar/PDF melalui Gemini API, dilengkapi *Smart Cache* `localStorage` dan fallback kuota (`HTTP 429`).

---

## 6. Non-Functional Requirements (NFR)

- **Keamanan:** Semua teks dinamis pengguna dan respons AI di-*escape* melalui `App.Core.escapeHtml()` atau disisipkan lewat `.textContent` / `.replaceChildren()`. Tidak ada evaluasi `eval()` pada Kalkulator Cepat (menggunakan tokenizer + *recursive descent parser*).
- **Ketahanan Jaringan:** Fitur inti matematika 100% berfungsi offline. Pemanggilan Gemini API memiliki *timeout* `45 detik` per model, pembatalan melalui `AbortController`, dan *fallback* berantai lintas 3 model (`gemini-flash-lite-latest`, `gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`).
- **Aksesibilitas:** *Skip link*, atribut ARIA (`aria-live="polite"`, `aria-pressed`, `aria-checked`, `aria-current`, `role="alert"`), label `sr-only` untuk setiap sel matriks, serta penghormatan `prefers-reduced-motion`.
- **Modular & Teruji Otomatis:** Dibangun dengan **Vite**, **TypeScript (`src/core/*.ts`)**, **ES Modules (`src/modules/*.js`)**, dan suite pengujian **Vitest (`tests/*.test.js`)** dengan CI GitHub Actions.

---

## 7. Di Luar Cakupan Saat Ini (Out of Scope / Roadmap Berikutnya)

- Invers Matriks berbasis Adjoin / OBE, nilai eigen & vektor eigen, serta transformasi linear lanjutan.
- Serverless proxy khusus untuk mengamankan Gemini API key saat trafik publik skala besar.
- Penyimpanan riwayat perhitungan lintas sesi atau sinkronisasi akun cloud/database.
