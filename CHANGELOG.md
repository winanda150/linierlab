# Changelog

Seluruh perubahan penting pada **LinierLab** didokumentasikan pada berkas ini.

## [2.0.0] - 2026-12-18

### Ditambahkan
- **Mesin OBE Terpusat (`src/core/obe-engine.ts`):** Menyatukan seluruh alur Eliminasi Gauss (Opsi A), Gauss-Jordan/RREF, RREF Simbolik, dan Determinan OBE ke dalam satu mesin anti-pecahan (pembersihan pecahan awal, trik selisih bulat 1 langkah, kombinasi KPK bulat, penundaan normalisasi pecahan akhir, serta penjelasan asal pengali yang jelas).
- **Mode Basis & Dimensi Terpisah (`src/modules/vector-space/basis-dimensi.js`):** Memisahkan uji Basis (Cara OBE & Determinan Kofaktor) dan Dimensi Ruang Solusi SPL Homogen sesuai materi kuliah.
- **Mode Gambar Vektor 3D (`src/modules/vector-operations.js` & `src/core/dom-utils.ts`):** Visualisasi koordinat Kartesius 3D (`R³`) interaktif dalam SVG beserta proyeksi sumbu `x, y, z`.
- **Tooling & Testing Modern:** Konfigurasi Vite, TypeScript (`src/core/*.ts`), Vitest (`tests/*.test.js`), ESLint, Prettier, serta workflow GitHub Actions CI (`.github/workflows/ci.yml`).

### Diubah
- Memecah `vector-space.js` (sebelumnya > 4.100 baris) menjadi sub-modul terstruktur di `src/modules/vector-space/` (`shared.js`, `euclidean.js`, `lincomb-span.js`, `basis-dimensi.js`, `subspace-rank.js`, `index.js`).
- Memigrasikan seluruh JavaScript dari IIFE global (`window.AljabarApp`) ke ES Modules (`import`/`export`) dengan entry `src/main.js`.
- Menata ulang stylesheet ke `src/styles/` (`tokens.css`, `layout.css`, `src/styles/modules/*.css`).
- Memperbarui `.gitignore` agar hanya mengabaikan `docs/materi-aljabar/` sehingga seluruh dokumen arsitektur `.md` ikut ter-track di Git.

## [1.0.0] - Baseline Awal
- Rilis awal Dashboard Zero-Build Vanilla JS (Kalkulator Cepat, Operasi Matriks Dasar, Vektor `R²/R³`, Ruang Vektor, SPL Gauss/Gauss-Jordan, dan AI Matrix Modeler).
