# LinierLab - Studio Komputasi Aljabar Linier

**LinierLab** adalah aplikasi web interaktif bergaya *dashboard* berbasis HTML, CSS, dan JavaScript murni (tanpa *bundler* / *zero-build*) untuk komputasi dan penyelesaian masalah Aljabar Linier, mulai dari aritmatika pecahan eksak, operasi matriks dasar, **analisis & operasi vektor (`R²` dan `R³`)**, hingga penyelesaian **Sistem Persamaan Linear (SPL)** menggunakan **Operasi Baris Elementer (OBE)** dengan **Eliminasi Gauss**, **Gauss-Jordan**, dan **AI Matrix Modeler** berbasis Google Gemini API.

## Fitur Utama

1. **Kalkulator Cepat (Aritmatika & Aljabar)**
   - Mendukung perkalian implisit kurung bertingkat, persentase, pangkat, koma desimal, serta evaluasi otomatis ke angka desimal dan pecahan eksak paling sederhana.
   - Dilengkapi tombol salin hasil sekali klik dan pintasan papan ketik (`Enter`, `Escape`).
2. **Operasi Matriks Dasar (`2×2` hingga `5×5`)**
   - Mendukung **Penjumlahan** (`A + B`), **Pengurangan** (`A − B`), **Kombinasi Pengali Skalar** (`k₁A ± k₂B`), serta **Perkalian Matriks** (`A × B` dan `B × A`) beserta langkah perhitungan rinci elemen per elemen.
   - Mendukung input bilangan bulat, negatif, desimal, pecahan (`a/b`), serta tombol tukar posisi & isi matriks (`A ↔ B`).
3. **Vektor (`R²` & `R³`) dengan Alur Penyelesaian Berurutan**
   - Mendukung **Operasi Dasar & Kombinasi Linear** (`u + v`, `u − v`, `k₁u ± k₂v`), **Besar/Panjang Vektor** (`|v|`) dengan penyederhanaan bentuk akar eksak (`a√b`), **Vektor Dua Titik** (`P₁P₂ = OP₂ − OP₁`), **Kesamaan Dua Vektor** (`p = q`), serta **Soal Cerita Perpindahan** arah mata angin.
   - Menampilkan setiap vektor hasil dalam **3 notasi setara** (kolom, baris, dan basis satuan `i, j, k`), lengkap dengan **visualisasi bidang koordinat `R²` (SVG)** dan tombol contoh cepat perhitungan vektor.
4. **Ruang Vektor, Subruang, Basis, Rank & Nulitas (Pertemuan 10 & 11)**
   - **Ruang Euclides (`R²`–`R⁵`)**: penjumlahan, perkalian skalar, hasil kali titik (*Euclidean inner product*), panjang vektor `‖u‖`, `‖v‖`, serta jarak `d(u, v)` dalam bentuk akar eksak + visualisasi koordinat Kartesius 3D (SVG).
   - **Kombinasi Linear, Membangun (*Span*), Bebas Linear & Basis (`Rⁿ` & `M₂ₓ₂`)**: uji konsistensi SPL dengan langkah OBE lengkap, pelacakan syarat simbolik vektor sembarang, relasi ketergantungan linear, serta determinan eksak matriks koefisien.
   - **Basis Subruang, Rank & Nulitas**: penentuan basis ruang kolom (kolom pivot), basis ruang baris (via OBE `Aᵀ`), basis ruang solusi/null space bentuk parametrik, serta verifikasi Teorema Rank–Nulitas.
   - **Uji 4 Syarat Subruang & Referensi 10 Aksioma Ruang Vektor** beserta 11 tombol contoh cepat dari materi kuliah.
5. **Penyelesaian Sistem Persamaan Linear (2×2, 3×3, 4×4)**
   - Mendukung input koefisien bilangan bulat, desimal, maupun pecahan (`a/b`).
   - Menampilkan langkah demi langkah **Operasi Baris Elementer (OBE)** secara berurutan (pertukaran baris, normalisasi pivot, eliminasi kolom) lengkap dengan notasi pecahan vertikal bertumpuk.
   - Menyertakan **Tahap Substitusi Balik** terstruktur untuk metode Eliminasi Gauss.
6. **AI Matrix Modeler (Soal Cerita)**
   - Ekstraksi otomatis variabel, model persamaan linear standar lengkap, dan matriks augmented `[ A | k ]` dari teks cerita maupun unggahan foto/tangkapan layar/PDF soal.
   - Dilengkapi **Smart Cache** lokal (`localStorage`) untuk menghemat penggunaan kuota API serta animasi progres unggahan berbasis GSAP 3.
7. **Desain Modern & Responsif Penuh**
   - Arsitektur CSS modular berbasis *design tokens*, mendukung navigasi keyboard penuh (`Tab`, `ArrowLeft`/`ArrowRight`), serta dioptimalkan dari layar `320px` hingga desktop `1200px+`.

## Struktur Folder Proyek

```text
web-matematika/
├── index.html                          # Halaman utama (root untuk GitHub Pages & Live Server)
├── README.md                           # Dokumentasi arsitektur dan panduan proyek
├── .gitignore                          # Daftar berkas/folder yang diabaikan Git
├── .vscode/
│   └── settings.json                   # Konfigurasi port Live Server (5501)
├── assets/
│   └── icons/
│       └── favicon.svg                 # Ikon aplikasi & tab browser (SVG)
├── src/
│   ├── css/
│   │   ├── variables.css               # Design tokens (warna, tipografi, elevasi, scrollbar, ukuran grid)
│   │   ├── base.css                    # Reset CSS, latar, aksesibilitas & scrollbar standar
│   │   ├── dashboard.css               # Shell dashboard (sidebar, topbar, beranda, mobile drawer)
│   │   ├── components.css              # Kartu, tombol, kontrol bersama, error box & pecahan
│   │   ├── calculator.css              # Layar & keypad Kalkulator Cepat
│   │   ├── matrix-operations.css       # Panel ganda matriks, pengali skalar & hasil operasi matriks
│   │   ├── vector-operations.css       # Panel vektor R²/R³, kurung kolom, bentuk akar & grafik SVG
│   │   ├── vector-space.css            # Panel ruang vektor, subruang, basis, rank, nulitas & grafik 3D
│   │   ├── spl-obe.css                 # Matriks augmented, solusi SPL, langkah OBE & substitusi balik
│   │   ├── ai-modeler.css              # Panel soal cerita AI, dropzone, banner kuota & lightbox modal
│   │   └── responsive.css              # Breakpoint responsif (320px hingga 1200px+)
│   └── js/
│       ├── core/
│       │   ├── dom-utils.js            # Utilitas DOM aman (escapeHtml, clearElement, pecahan pembagian)
│       │   ├── fraction.js             # Kelas aritmatika pecahan eksak (Frac) & pemformatan angka
│       │   └── math-helpers.js         # Penyederhana bentuk akar eksak & parser notasi/persamaan vektor
│       ├── modules/
│       │   ├── quick-calculator.js     # Parser ekspresi matematika & kontrol keypad
│       │   ├── matrix-operations.js    # Mesin operasi matriks & pengali skalar beserta UI-nya
│       │   ├── vector-operations.js    # Mesin operasi vektor R²/R³, langkah berurutan & grafik SVG
│       │   ├── vector-space.js         # Mesin ruang vektor, subruang, basis, rank, nulitas & 3D SVG
│       │   ├── spl-solver.js           # Solver Eliminasi Gauss, Gauss-Jordan & renderer langkah OBE
│       │   ├── upload-animator.js      # Animasi upload GSAP 3, laser scan & lightbox pratinjau
│       │   └── ai-story-modeler.js     # Integrasi Gemini AI, Smart Cache & normalisasi pemodelan
│       └── main.js                     # Titik masuk aplikasi, navigasi tab & penghubung modul
```

## Cara Menjalankan Secara Lokal

1. Buka folder proyek di Visual Studio Code.
2. Jalankan ekstensi **Live Server** (`index.html` akan terbuka di `http://127.0.0.1:5501`) atau buka berkas `index.html` langsung di peramban web.
