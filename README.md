<div align="center">

<img src="assets/icons/favicon.svg" alt="Logo LinierLab" width="72" height="72" />

# LinierLab

**Studio Komputasi Aljabar Linier Interaktif: Eksak, Transparan, dan Langkah demi Langkah**

`Vite 6` • `TypeScript Core` • `ES Modules` • `Vitest`

[Fitur Utama](#fitur-utama) • [Mesin OBE](#mesin-obe-anti-pecahan) • [Tech Stack](#tech-stack--arsitektur) • [Dokumentasi](#dokumentasi-proyek)

</div>

---

**LinierLab** adalah aplikasi web bertipe *workspace dashboard* untuk menyelesaikan dan mempelajari persoalan Aljabar Linier secara **eksak tanpa galat pembulatan *floating-point*** (`1/3` tetap `1/3`, bukan `0.3333`) dengan alur pengerjaan **langkah demi langkah yang mudah dipahami**.

Seluruh komputasi inti berjalan **100% lokal di browser** (instan dan *offline-first*), dilengkapi integrasi **AI Matrix Modeler (Google Gemini API)** untuk mengekstrak soal cerita teks maupun foto/PDF ke dalam model SPL siap hitung.

---

## Ringkasan Keunggulan

- **Aritmatika Pecahan & Akar Eksak:** Setiap angka dikelola oleh kelas rasional [`Frac`](src/core/fraction.ts) dan penyederhana akar kuadrat bebas kuadrat (`a√b`) di [`math-helpers.ts`](src/core/math-helpers.ts).
- **Alur Langkah Manusiawi (Anti-Bingung):** Setiap langkah menjelaskan **target baris/kolom** dan **dari mana asal angka pengalinya**, bukan sekadar lompat ke jawaban akhir.
- **Mesin OBE Anti-Pecahan Terpusat:** Satu pintu di [`obe-engine.ts`](src/core/obe-engine.ts) yang menghindari pecahan di tengah jalan agar sesuai dengan pola pengerjaan dosen, mahasiswa, dan buku teks standar.
- **Visualisasi Geometris Interaktif:** Grafik koordinat **2D (`R²`)** dan **Kartesius 3D (`R³`)** dirender tajam dalam format SVG adaptif.

---

## Fitur Utama

| Modul | Cakupan Kemampuan | File Utama |
| :--- | :--- | :--- |
| **Kalkulator Cepat** | Parser ekspresi aman (*tanpa `eval`*): perkalian implisit `2(3+4)`, pangkat, persen, konversi desimal ke pecahan bertumpuk, dan salin hasil 1 klik. | [`quick-calculator.js`](src/modules/quick-calculator.js) |
| **Operasi Matriks (`2×2`–`5×5`)** | Penjumlahan (`A + B`), pengurangan (`A − B`), kombinasi skalar (`k₁A ± k₂B`), perkalian matriks (`A × B` & `B × A`) dengan rincian per elemen, dan tukar `A ↔ B`. | [`matrix-operations.js`](src/modules/matrix-operations.js) |
| **Vektor `R²` & `R³` + Plot 3D** | Operasi dasar & kombinasi linear, panjang vektor `|v|`, vektor dua titik (`P₁P₂`), kesamaan vektor (`p = q`), soal cerita arah mata angin, **Gambar Vektor 3D**, 3 notasi setara (kolom, baris, `i, j, k`), serta grafik SVG 2D/3D. | [`vector-operations.js`](src/modules/vector-operations.js) |
| **Ruang Vektor, Basis, Rank & Nulitas** | Ruang Euclides (`R²`–`R⁵`), kombinasi linear & relasi, uji membangun (*span*) & bebas linear (RREF simbolik `ū`), **Basis** (OBE & Determinan Kofaktor), **Dimensi** ruang solusi SPL homogen, basis subruang/rank/nulitas, uji 4 syarat subruang, dan 10 aksioma. | [`vector-space/`](src/modules/vector-space/index.js) |
| **SPL (Gauss & Gauss-Jordan)** | Solver `2×2` hingga `4×4` untuk solusi unik, tak hingga (variabel bebas), maupun inkonsisten (`0 = k`), lengkap dengan Tahap Substitusi Balik terstruktur. | [`spl-solver.js`](src/modules/spl-solver.js) |
| **AI Matrix Modeler** | Ekstraksi variabel, persamaan standar, dan matriks augmented dari teks cerita maupun unggahan gambar/PDF via Gemini API + *Smart Cache* (`localStorage`) + fallback kuota `HTTP 429`. | [`ai-story-modeler.js`](src/modules/ai-story-modeler.js) |

---

## Mesin OBE Anti-Pecahan

Seluruh modul yang membutuhkan Operasi Baris Elementer (SPL, Basis, Dimensi, Span, Subruang, dan Determinan OBE) ditenagai satu mesin terpusat di [`src/core/obe-engine.ts`](src/core/obe-engine.ts):

```mermaid
flowchart LR
    A["1. Bersihkan Pecahan Input<br/>(Kali KPK Penyebut)"] --> B["2. Pilih Pivot Terbersih<br/>(1 → -1 → Pembagi Bulat)"]
    B --> C{"Ada ±1 atau<br/>Pembagi Bulat?"}
    C -->|"Belum Ada"| D["3. Sisipkan 1 Langkah Selisih Bulat<br/>(atau Eliminasi KPK k·Bᵢ ± m·Bⱼ)"]
    C -->|"Sudah Ada"| E["4. Eliminasi Kolom<br/>(Default 1 Operasi / Langkah)"]
    D --> E
    E --> F{"Metode OBE"}
    F -->|"Eliminasi Gauss (Opsi A)"| G["Berhenti di Segitiga Atas<br/>→ Substitusi Balik"]
    F -->|"Gauss-Jordan / RREF"| H["Eliminasi Atas Bulat<br/>→ Bagi Pecahan di Langkah Akhir"]
```

---

## Tech Stack & Arsitektur

- **Bundler & Dev Server:** [Vite 6](https://vite.dev/)
- **Lapisan Inti (`src/core/`):** **TypeScript** (`strict: true`) untuk menjamin kontrak tipe aritmatika pecahan, matriks, dan objek langkah OBE.
- **Lapisan Fitur (`src/modules/`):** **ES Modules (`.js`)** dengan pemisahan bersih per domain (tanpa *global namespace* IIFE).
- **Styling (`src/styles/`):** CSS3 modular berbasis *Design Tokens* (responsif `320px` hingga `1440px+`, aksesibel *keyboard*, `prefers-reduced-motion`).
- **Kualitas & Otomasi:** **Vitest** (`tests/`), **ESLint 9**, **Prettier**, **TypeScript (`tsc --noEmit`)**, dan **GitHub Actions CI**.

<details>
<summary><strong>Lihat Struktur Direktori Lengkap</strong></summary>

```text
linierlab/
├── .github/workflows/ci.yml             # CI otomatis: typecheck, lint, test & build
├── assets/icons/favicon.svg             # Ikon aplikasi SVG
├── docs/
│   ├── prd.md                           # Product Requirements Document
│   ├── architecture.md                  # Arsitektur teknis & diagram sistem
│   ├── design-system.md                 # Design tokens, tipografi & komponen UI
│   ├── user-flow.md                     # Diagram alur interaksi pengguna
│   ├── ux-research.md                   # Persona & evaluasi heuristik UX
│   └── materi-aljabar/                  # Arsip materi kuliah lokal (di-ignore Git)
├── src/
│   ├── core/                            # TypeScript (.ts), mesin inti teruji ketat
│   │   ├── dom-utils.ts                 # Sanitasi HTML, kartu langkah & SVG 3D
│   │   ├── fraction.ts                  # Aritmatika pecahan eksak (Frac)
│   │   ├── math-helpers.ts              # Bentuk akar eksak & parser notasi
│   │   └── obe-engine.ts                # Mesin OBE terpusat (Gauss Opsi A, RREF, Det)
│   ├── modules/                         # ES Modules (.js), per domain fitur
│   │   ├── quick-calculator.js
│   │   ├── matrix-operations.js
│   │   ├── vector-operations.js
│   │   ├── spl-solver.js
│   │   ├── ai-story-modeler.js
│   │   ├── upload-animator.js
│   │   └── vector-space/
│   │       ├── shared.js                # Wrapper RREF/Det, tabel matriks & renderer
│   │       ├── euclidean.js             # Ruang Euclides R²–R⁵
│   │       ├── lincomb-span.js          # Kombinasi Linear, Span & Bebas Linear
│   │       ├── basis-dimensi.js         # Basis & Dimensi
│   │       ├── subspace-rank.js         # Subruang, Rank, Nulitas & 10 Aksioma
│   │       └── index.js                 # Koordinator UI & preset Ruang Vektor
│   ├── styles/                          # CSS3 modular berbasis design tokens
│   │   ├── tokens.css
│   │   ├── base.css
│   │   ├── layout.css
│   │   ├── components.css
│   │   ├── responsive.css
│   │   └── modules/*.css
│   └── main.js                          # Entry point & router navigasi
├── tests/                               # Suite pengujian otomatis (Vitest)
│   ├── fraction-and-math.test.js
│   ├── obe-engine.test.js
│   ├── spl-solver.test.js
│   ├── vector-operations.test.js
│   └── vector-space.test.js
├── CHANGELOG.md
├── package.json
├── tsconfig.json
├── vite.config.js
├── eslint.config.js
├── .prettierrc
└── index.html
```

</details>

---

## Dokumentasi Proyek

| Dokumen | Deskripsi |
| :--- | :--- |
| [PRD (`docs/prd.md`)](docs/prd.md) | Visi produk, target pengguna, dan spesifikasi kebutuhan fungsional (F1–F6) |
| [Arsitektur (`docs/architecture.md`)](docs/architecture.md) | Diagram sistem, mekanisme `obe-engine.ts`, integrasi Gemini AI, dan cache lokal |
| [Sistem Desain (`docs/design-system.md`)](docs/design-system.md) | Design tokens warna/tipografi, komponen notasi matematika, SVG 2D/3D, dan aksesibilitas |
| [Alur Pengguna (`docs/user-flow.md`)](docs/user-flow.md) | Diagram *flowchart* navigasi dan interaksi lengkap setiap modul |
| [Riset UX (`docs/ux-research.md`)](docs/ux-research.md) | Persona pengguna, evaluasi heuristik Jakob Nielsen, dan catatan peningkatan UX |
| [Changelog (`CHANGELOG.md`)](CHANGELOG.md) | Catatan riwayat rilis dan pembaruan arsitektur |
