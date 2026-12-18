# DESIGN.md — Sistem Desain & Spesifikasi Visual LinierLab

> **Sumber Kebenaran CSS:** `src/styles/tokens.css`, `src/styles/base.css`, `src/styles/layout.css`, `src/styles/components.css`, `src/styles/responsive.css`, serta stylesheet per modul di `src/styles/modules/` (`calculator.css`, `matrix-operations.css`, `vector-operations.css`, `vector-space.css`, `spl-obe.css`, `ai-modeler.css`).

---

## 1. Filosofi Visual

LinierLab mengusung estetika **Clean Academic Studio / Light Slate Dashboard**:
- **Kejelasan Notasi Matematika di Atas Dekorasi:** Angka, tanda negatif (`−`), garis pecahan bertumpuk, dan simbol akar (`√`) menggunakan *monospace tabular* agar kolom matriks dan persamaan selalu sejajar vertikal.
- **Hierarki Berbasis Permukaan (*Surface Layering*):** Latar belakang kanvas abu-abu lembut (`#f1f5f9`), kartu putih bersih (`#ffffff`) dengan *border* halus (`#e2e8f0`), serta panel masukan subtil (`#f8fafc`).
- **Aksen Semantik Terkontrol:** Biru (`#2563eb`) sebagai aksi utama dan fokus; Zamrud (`#059669`) untuk hasil/sukses/vektor resultan; Indigo (`#4f46e5`) untuk modul vektor; Amber (`#d97706`) untuk kalkulator/peringatan kuota/vektor pembanding; Merah (`#dc2626`) untuk status galat dan penghapusan.

---

## 2. Design Tokens (`src/styles/tokens.css`)

### 2.1 Palet Warna Brand & Semantik

| Kategori | Token CSS | Nilai Hex / RGBA | Penggunaan Utama |
| :--- | :--- | :--- | :--- |
| **Primary** | `--primary` | `#2563eb` | Tombol utama, pill aktif, ring fokus, garis pemisah kolom konstanta `k` |
| | `--primary-hover` | `#1d4ed8` | Status hover tombol utama & akhir gradien aktif |
| | `--primary-deep` | `#1e40af` | Teks penekanan, label langkah substitusi balik, teks pill hover |
| | `--primary-soft` | `#eff6ff` | Latar item aktif sidebar, sel konstanta `k` pada SPL, tag kode |
| | `--primary-border` | `#bfdbfe` | Border status aktif sidebar & kartu pengali skalar |
| **Indigo** | `--indigo` / `--indigo-soft` | `#4f46e5` / `#eef2ff` | Aksen ikon kartu modul Vektor `R² & R³` |
| **Emerald** | `--emerald` / `--emerald-deep` | `#059669` / `#065f46` | Hasil akhir, umpan balik `"Tersalin!"`, vektor resultan `r`, ikon SPL |
| | `--emerald-soft` / `--emerald-border` | `#ecfdf5` / `#a7f3d0` | Latar kartu solusi akhir dan status siap |
| **Amber** | `--amber` / `--amber-deep` | `#d97706` / `#92400e` | Ikon Kalkulator Cepat, banner peringatan kuota, vektor kedua (`v`) |
| | `--amber-soft` / `--amber-border` | `#fffbeb` / `#fde68a` | Latar panel peringatan batas kuota AI |
| **Danger** | `--danger` / `--danger-deep` | `#dc2626` / `#991b1b` | Kotak galat validasi/inkonsistensi, tombol hapus berkas |
| | `--danger-soft` / `--danger-border` | `#fef2f2` / `#fecaca` | Latar `.error-box` (dengan aksen `border-left: 4px solid #ef4444`) |

### 2.2 Permukaan, Teks & Sidebar

| Token CSS | Nilai | Keterangan |
| :--- | :--- | :--- |
| `--bg-page` | `#f4f7fb` | Latar halaman dasar bernuansa slate lembut |
| `--bg-card` | `#ffffff` | Permukaan kartu utama dan input sel |
| `--bg-subtle` | `#f8fafc` | Latar *controls bar*, kontainer grid matriks, dan *dropzone* |
| `--bg-muted` | `#f1f5f9` | Latar elemen pembagian bertumpuk (`.division-step`) |
| `--bg-topbar` | `rgba(255, 255, 255, 0.86)` | Topbar *sticky* dengan `backdrop-filter: blur(12px)` |
| `--text-main` | `#0f172a` | Judul utama, isi sel, teks primer |
| `--text-secondary` | `#334155` | Label kontrol dan navigasi sidebar |
| `--text-muted` | `#64748b` | Subjudul, metadata berkas, label sumbu grafik |
| `--border-subtle` | `#e2e8f0` | Pembatas kartu, topbar, sidebar, dan garis grid SVG |
| `--border-color` | `#cbd5e1` | Pembatas input, tombol pill, dan kotak galat sekunder |
| `--sidebar-w` | `268px` | Lebar tetap sidebar desktop (`>= 961px`) |

### 2.3 Tipografi

- **Font Antarmuka (`--font-sans`):** `'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` (bobot `400, 500, 600, 700, 800`), dipakai untuk seluruh UI, badge/tag, label, dan tombol (dengan `font-variant-numeric: tabular-nums` pada angka/label ordo).
- **Font Matematika & Monospace (`--font-mono`):** `'JetBrains Mono', ui-monospace, 'Cascadia Code', Consolas, monospace` (bobot `500, 600, 700`), dibatasi hanya untuk `<code>`, sel matriks, persamaan linear, notasi vektor, dan layar kalkulator, dengan `font-size-adjust: from-font` (serta fallback `@supports not`) agar *x-height* seragam dengan teks sekitar.
- **Skala Tipografi & Hierarki Bobot:**
  - Layar Kalkulator (`.quick-calc-input`): `clamp(1.55rem, 4.6vw, 2.15rem)`, bobot `700`, rata kanan.
  - Hero Title (`.overview-hero-title`): `clamp(1.38rem, 3vw, 1.9rem)`, bobot `800`, `text-wrap: balance`.
  - Judul kartu & tombol aksi: bobot `700`; label kontrol & *option pill*: bobot `600`.
  - Sel Matriks (`.augmented-cell-input`): `1rem` (desktop) hingga `0.86rem` (`<= 360px`), bobot `600`.

### 2.4 Radius, Elevasi & Grid Matriks

- **Border Radius:** `--radius-xl: 18px` (kartu utama), `--radius-lg: 14px` (controls bar, layar kalkulator), `--radius-md: 10px` (tombol submit, item navigasi, kontainer grid), `--radius-sm: 8px` (pill, sel matriks, input skalar).
- **Elevasi (Shadow):**
  - `--shadow-xs`: `0 1px 2px rgba(15, 23, 42, 0.035)`
  - `--shadow-sm`: `0 2px 8px -2px rgba(15, 23, 42, 0.055), 0 1px 2px rgba(15, 23, 42, 0.03)`
  - `--shadow-card`: `0 1px 3px rgba(15, 23, 42, 0.04), 0 10px 28px -10px rgba(15, 23, 42, 0.07)`
  - `--shadow-primary`: `0 6px 16px -4px rgba(37, 99, 235, 0.32)`
- **Ukuran Sel Matriks Dinamis:**
  - Desktop default: `--matrix-cell-w: 62px`, `--matrix-cell-h: 46px`, `--matrix-gap: 0.75rem`, `--matrix-div-margin: 0.45rem`
  - Tablet (`<= 768px`): `56px × 44px`, gap `0.6rem`
  - Mobile (`<= 480px`): `46px × 40px`, gap `0.38rem`
  - Mobile kecil (`<= 360px`): `39px × 37px`, gap `0.25rem`

---

## 3. Arsitektur Tata Letak (*App Shell*)

### 3.1 Desktop (`>= 961px`)
- `.app-shell` memakai CSS Grid 2 kolom: `grid-template-columns: var(--sidebar-w) minmax(0, 1fr)` dengan tinggi penuh viewport (`height: 100%; overflow: hidden`).
- **Sidebar Kiri (`.app-sidebar`):** Tetap (*fixed-height*) dengan area scroll navigasi independen (`.sidebar-nav-scroll` dengan `scrollbar-gutter: stable`).
- **Workspace Kanan (`.app-workspace`):** *Scroll container* independen berisi `.app-topbar` (*sticky top*), `<main id="main-content" class="app-main">` (maksimal lebar `--workspace-max-w`: `1140px`, meningkat menjadi `1180px` pada `>= 1280px`), dan `.app-footer`.
- Latar `.app-workspace` memiliki dua *radial gradient* ambient sangat halus (biru `0.05` di kiri atas dan zamrud `0.045` di kanan bawah).

### 3.2 Tablet & Mobile (`<= 960px`)
- Sidebar desktop disembunyikan (`display: none`); tombol `#mobile-menu-open-btn` muncul di topbar kiri untuk membuka `<dialog id="mobile-nav-dialog">` (*native top-layer modal drawer*).
- Scroll kembali ke alur dokumen alami (`height: auto; overflow: visible`).

### 3.3 Ringkasan Breakpoint (`src/styles/responsive.css`)

| Breakpoint | Perubahan Tata Letak Utama |
| :--- | :--- |
| `>= 1280px` | `--workspace-max-w: 1180px`, `--card-padding: 1.75rem`, tombol kalkulator `56px` |
| `<= 1100px` | Kalkulator & panduan sintaks menjadi 1 kolom; `.vec-result-split` menjadi 1 kolom (plot SVG tidak lagi *sticky*) |
| `<= 960px` | Sidebar berganti menjadi Mobile `<dialog>` drawer |
| `<= 768px` | Sel matriks mengecil (`56×44px`), `.ai-story-grid` & `.quota-options-grid` menjadi 1 kolom |
| `<= 640px` | Chip topbar disembunyikan, *overview stats* & *module cards* jadi 1 kolom, `.option-pill` melebar fleksibel, header langkah OBE/substitusi balik menumpuk vertikal |
| `<= 480px` | Sel matriks `46×40px`, kartu preview upload *wrap* dengan tombol Ganti/Hapus selebar penuh |
| `<= 360px` | Sel matriks `39×37px`, padding minimal untuk layar sempit `320px` |

---

## 4. Komponen UI & Notasi Matematika Khusus

### 4.1 Kontrol Bersama (`components.css`)
- **Pill Selector (`.spl-controls-bar` & `.option-pill`):** Tinggi sentuh minimal `36px`; pill aktif memakai gradien `135deg` dari `--primary` ke `--primary-hover` dengan teks putih.
- **Tombol Aksi Utama (`.submit-btn`):** Tinggi minimal `48px` (desktop), `44px` (varian `--compact` & `<= 360px`), gradien biru, animasi angkat `-1px` saat hover.
- **Disclosure Panduan (`<details class="guide-disclosure">`):** Komponen akordeon HTML native tanpa JS tambahan untuk panduan sintaks/pengisian matriks agar antarmuka tetap ringkas.
- **Error Box (`.error-box`):** Kartu merah muda lembut dengan garis kiri `4px solid #ef4444`, `.error-title` dan `.error-desc`.

### 4.2 Komponen Notasi Matematika
1. **Pecahan Vertikal Bertumpuk (`.inline-stacked-frac`, `.matrix-frac`, `.formula-frac`):**
   - Disusun dengan `inline-flex` kolom (`num`, `bar` `1.75px`, `den`) dan tanda minus tipografis (`−`) di sisi kiri.
   - Varian `.division-step` memberi kotak berbingkai lembut untuk langkah pembagian pada Tahap Substitusi Balik.
2. **Kurung Matriks & Vektor:**
   - **Matriks Hasil Operasi (`.mat-bracket-box`):** Kurung siku CSS kiri-kanan (`[ ... ]`).
   - **Matriks Augmented SPL (`.augmented-bracket-box` & `.const-cell`):** Kurung siku dengan garis pemisah vertikal antara matriks koefisien `A` dan kolom konstanta `k`; sel input `k` diberi warna `#eff6ff` dan border `#2563eb`.
   - **Vektor Kolom (`.vec-paren-box`):** Kurung lengkung vertikal untuk menampilkan vektor kolom `R²` atau `R³`.
3. **Bentuk Akar Eksak (`.vec-sqrt`):** Merender koefisien di luar akar diikuti simbol `√` dan radikan bebas kuadrat (misal `5√2`, `(3√5)/2`).
4. **Visualisasi Bidang Koordinat `R²` (`renderVector2DPlotSvg`):**
   - Kanvas SVG `360 × 300` responsif dengan *viewBox* otomatis menyesuaikan *bounding box* seluruh vektor & titik.
   - Skala grid adaptif (`1, 2, 5, 10, 20, 50, 100`).
   - Kode warna konsisten: Vektor pertama / `u` (`#2563eb`), Vektor kedua / `v` (`#d97706`), Vektor hasil / `r` (`#059669`), Titik pangkal `P₁` (`#64748b`), Titik tujuan `P₂` (`#059669`), serta garis putus-putus (`stroke-dasharray="5 3"`) untuk rantai perpindahan *head-to-tail*.

5. **Visualisasi Kartesius 3D `R³` (`render3DCartesianSvg` di `src/core/dom-utils.ts`):**
   - Kanvas SVG `460 × 370` dengan proyeksi standar (+x kiri-bawah, +y kanan, +z atas), garis proyeksi putus-putus bidang `xy` menuju `z`, titik asal `O(0,0,0)`, serta legenda koordinat.

---

## 5. Koreografi Animasi & Aksesibilitas Gerak

### 5.1 GSAP 3 (`src/modules/upload-animator.js`)
- **Hover / Drag Magnetis:** Ikon panah `.svg-arrow` memantul lembut saat berkas diseret ke `#story-dropzone`.
- **Pipeline Unggahan 0–100%:** Menggerakkan secara sinkron `#thumb-ring-fill` (SVG circular progress), `<progress id="upload-progress-bar">`, persentase teks `#upload-percent-badge`, efek kilau `#upload-progress-sheen`, dan transisi thumbnail *blurry-to-sharp* saat `FileReader` + `Image.decode()` selesai.
- **Laser Pemindaian AI (`startScan` / `stopScan`):** Garis sinar `#preview-scan-beam` menyapu vertikal di atas thumbnail selama permintaan ke Gemini API berlangsung.
- **Lightbox Pratinjau (`<dialog id="image-preview-dialog">`):** Modal top-layer native dengan `closedby="any"` dan tombol tutup `autofocus`.

### 5.2 Aksesibilitas & Reduced Motion
- **Focus Ring Global:** `:where(a, button, input, textarea, select, summary, [tabindex]):focus-visible` menggunakan `outline: 2.5px solid var(--primary); outline-offset: 2px;`.
- **Skip Link:** `.skip-link` melompat langsung ke `#main-content`.
- **Prefers Reduced Motion:** Baik CSS (`base.css`, `components.css`) maupun `upload-animator.js` (`gsap.matchMedia()`) memeriksa `(prefers-reduced-motion: reduce)` sehingga transisi/animasi otomatis dinonaktifkan bagi pengguna yang sensitif terhadap gerak.
- **Forced Colors Mode:** `layout.css` menyertakan `@media (forced-colors: active)` dengan `Highlight` untuk item navigasi aktif.
