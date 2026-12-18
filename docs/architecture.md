# ARCHITECTURE.md — Arsitektur Teknis & Desain Sistem LinierLab

## 1. Ikhtisar Arsitektur

**LinierLab** dibangun dengan pendekatan **Client-Side Modular SPA** berbasis **Vite + Hybrid TypeScript (`src/core/*.ts`) + ES Modules JavaScript (`src/modules/*.js`) + CSS3 Modular**. Seluruh aplikasi dikembangkan lokal lewat `npm run dev` (port `5501` di `vite.config.js`), diverifikasi dengan **Vitest + ESLint + TypeScript**, dan di-build ke `dist/` untuk di-hosting melalui **Vercel** (terhubung ke GitHub).

### Prinsip Arsitektur Utama
1. **ES Modules (`import`/`export`) Tanpa Global Namespace:** Seluruh kode menggunakan modul resmi ES2022 yang ter-bundle otomatis oleh Vite (menggantikan pola lama IIFE / `<script defer>` berurutan).
2. **Typed Core + Pragmatic Feature Modules:** Lapisan inti (`src/core/*.ts`) ditulis dengan **TypeScript strict** (`Frac`, `ObeStep`, `runObeReduction`) guna mengunci kontrak data matematika, sementara modul UI di `src/modules/` memakai ES Modules `.js` (`allowJs: true`) agar ringan dan tetap mendapat *autocomplete* tipe inti.
3. **1 Mesin OBE Terpusat (`src/core/obe-engine.ts`):** Eliminasi Gauss (Opsi A), Gauss-Jordan/RREF, RREF simbolik (`symBlock`), dan Determinan OBE seluruhnya mengalir lewat satu fungsi `runObeReduction`.
4. **Offline-First Core, Optional Cloud AI:** Seluruh modul komputasi matematika bekerja 100% lokal di browser; koneksi internet hanya dibutuhkan untuk Google Fonts/GSAP CDN (dengan *fallback*) dan fitur ekstraksi soal cerita Gemini AI.

---

## 2. Diagram Arsitektur & Dependensi Modul

```mermaid
flowchart TB
    HTML["index.html (App Shell & 6 Section Views)"]
    CSS["src/styles/* (Tokens, Layout, Components & 6 Module CSS)"]

    subgraph Core["Lapisan Inti TypeScript (src/core/*.ts)"]
        FRAC["fraction.ts (Frac, getGCD, floatToFrac, toFracSafe)"]
        DOM["dom-utils.ts (escapeHtml, clearElement, renderAcademicStructureHtml, render3DCartesianSvg)"]
        HELP["math-helpers.ts (factorSquareFreeInt, simplifySqrtFrac, parseVectorNotation, parseLinearVarExpr)"]
        OBE["obe-engine.ts (runObeReduction: Gauss Opsi A, RREF, Simbolik, Determinan OBE)"]
    end

    subgraph Modules["Lapisan Modul ES Modules (src/modules/)"]
        CALC["quick-calculator.js"]
        MAT["matrix-operations.js"]
        VEC["vector-operations.js (R²/R³ + Plot 2D & 3D SVG)"]
        VSP["vector-space/* (shared, euclidean, lincomb-span, basis-dimensi, subspace-rank, index)"]
        SPL["spl-solver.js (Back-Substitution & Renderer SPL)"]
        ANIM["upload-animator.js (GSAP 3 + Fallback)"]
        AI["ai-story-modeler.js (Gemini REST Client & Smart Cache)"]
    end

    MAIN["src/main.js (Router Tab, Mobile Drawer & Coordinator)"]

    EXT_GSAP["CDN: GSAP 3.12.7"]
    EXT_GEMINI["REST API: Google Gemini v1beta"]
    CACHE["Browser localStorage (spl_cache_v4_*)"]

    HTML --> CSS
    HTML --> MAIN
    MAIN --> CALC & MAT & VEC & VSP & SPL & AI
    CALC & MAT & VEC & VSP & SPL & AI --> Core
    SPL & VSP --> OBE
    AI --> ANIM
    ANIM -.->|"Opsional (Fallback jika offline)"| EXT_GSAP
    AI -->|"HTTP POST JSON"| EXT_GEMINI
    AI <-->|"Read / Write Cache"| CACHE
```

---

## 3. Struktur Direktori & Tanggung Jawab Berkas

| Lapisan | Berkas | Tanggung Jawab Utama |
| :--- | :--- | :--- |
| **Entry & Tooling** | `index.html`, `package.json`, `vite.config.js`, `tsconfig.json` | App shell Vite, skrip `dev`/`build`/`test`/`lint`/`typecheck`, dan `.github/workflows/ci.yml` |
| **Styling (`src/styles/`)** | `tokens.css`, `base.css`, `layout.css`, `components.css`, `responsive.css` | Design tokens, reset, grid `.app-shell`, komponen bersama & breakpoint `<=360px`..`>=1280px` |
| | `src/styles/modules/*.css` | Gaya spesifik per modul (`calculator`, `matrix-operations`, `vector-operations`, `vector-space`, `spl-obe`, `ai-modeler`) |
| **Core TS (`src/core/`)** | `dom-utils.ts` | Sanitasi HTML (`escapeHtml`), pembersihan DOM aman, kartu langkah & grafik 3D SVG bersama |
| | `fraction.ts` | Kelas `Frac`, GCD Euclid, `floatToFrac` (*Continued Fractions*), parser angka & pemisah ribuan |
| | `math-helpers.ts` | Faktorisasi akar bebas kuadrat, pecahan campuran, parser notasi vektor & persamaan linear |
| | `obe-engine.ts` | Mesin OBE terpusat (`runObeReduction`) untuk Gauss (Opsi A), Gauss-Jordan/RREF, RREF simbolik & Determinan OBE |
| **Feature JS (`src/modules/`)** | `quick-calculator.js` | Tokenizer & *recursive descent parser* (tanpa `eval()`), clipboard copy, keyboard filter |
| | `matrix-operations.js` | `addMatrices`, `subMatrices`, `combineMatrices`, `multiplyMatrices`, `scalarMultiply`, `transposeMatrix` |
| | `vector-operations.js` | 6 sub-mode vektor (`ops`, `magnitude`, `two_points`, `equality`, `story`, `plot3d`), preset & SVG `R²`/`R³` |
| | `vector-space/{shared,euclidean,lincomb-span,basis-dimensi,subspace-rank,index}.js` | Modul Ruang Vektor terpecah rapi per domain (Euclides, Kombinasi Linear/Span, Basis & Dimensi, Subruang/Rank/Nulitas) |
| | `spl-solver.js` | Solver SPL (delegasi ke `obe-engine.ts`), klasifikasi unik/tak hingga/inkonsisten, back-substitution & UI |
| | `upload-animator.js` & `ai-story-modeler.js` | Animasi GSAP 3 + fallback offline, `localStorage` Smart Cache, Gemini REST Client |
| **Tests & Coordinator** | `src/main.js`, `tests/*.test.js` | Manajemen rute tab (`ROUTE_META`), inisialisasi modul, dan suite pengujian Vitest |

---

## 4. Mesin Komputasi & Algoritma Inti

### 4.1 Aritmatika Pecahan Eksak (`fraction.js`)
- Setiap nilai disimpan sebagai pasangan bilangan bulat tereduksi `(n, d)` dengan `d > 0` dan `gcd(|n|, d) = 1`.
- Operasi `add`, `sub`, `mul`, `div` menjaga representasi rasional eksak sehingga eliminasi Gauss tidak mengalami *drift* presisi `0.3333333...`.
- Konversi desimal ke pecahan (`floatToFrac`) menggunakan skala desimal langsung untuk `<= 6` digit desimal dan beralih ke **algoritma pecahan berlanjut (*Continued Fractions*)** hingga 25 iterasi (batas penyebut default `maxDen = 1_000_000`) untuk menangkap desimal berulang.

### 4.2 Penyederhana Bentuk Akar (`math-helpers.js`)
- `simplifySqrtFrac(frac)` menghitung `√(n/d) = √(n·d) / d`, memfaktorkan kuadrat sempurna dengan `factorSquareFreeInt(n * d)` menjadi `out√rad`, lalu menyederhanakan `out / d` menggunakan GCD.
- Menjaga batas komputasi cepat (`combined <= 1e12` dan `Number.isSafeInteger`); jika melebihi batas, otomatis *fallback* ke pembulatan 6 desimal.

### 4.3 Parser Ekspresi Tanpa `eval()` (`quick-calculator.js`)
- Pipeline dua tahap: `tokenizeMathExpression()` → `evaluateMathTokens()` (*recursive descent*).
- Prioritas operator yang ditangani:
  1. Tanda kurung & angka (`parsePrimaryWithEnd`)
  2. Persen postfix `%` (`parsePostfixWithEnd`)
  3. Pangkat `^` (`parsePowerWithEnd`)
  4. Unary `+`/`-` (`parseUnaryWithEnd`)
  5. Perkalian/pembagian eksplisit (`*`, `/`) dan **perkalian implisit** seperti `2(3+4)` atau `(2)(3)` (`parseTerm`)
  6. Penjumlahan/pengurangan (`parseExpression`)

### 4.4 Mesin OBE Terpusat (`obe-engine.ts`) & Solver SPL (`spl-solver.js`)
- Seluruh proses OBE di SPL, RREF/Basis/Dimensi/Subruang, dan Determinan OBE dijalankan oleh `runObeReduction()` di `src/core/obe-engine.ts`:
  - **Pembersihan Pecahan Awal:** Baris input berbentuk pecahan dikalikan KPK penyebut terlebih dahulu (kecuali mode `determinant`).
  - **Pemilihan Pivot Cerdas & Trik Selisih Bulat:** Memprioritaskan `1`, `-1`, atau pembagi bulat; jika tidak ada, menyisipkan 1 langkah `B_target ± q·B_source` untuk memunculkan `±1` atau pembagi bulat sebelum menggunakan kombinasi KPK `k·B_r ± m·B_p`.
  - **Mode `gauss` (Opsi A — Gaya Strang / Lay):** Berhenti di bentuk eselon baris (segitiga atas) tanpa memaksakan diagonal menjadi `1` jika tidak diperlukan/memunculkan pecahan, lalu menuntaskannya di fase substitusi balik (`backSubSteps`).
  - **Mode `gauss-jordan` / `rref`:** Eliminasi atas-bawah dilakukan memakai bilangan bulat, sedangkan normalisasi pivot tersisa menjadi `1` yang menghasilkan pecahan ditunda di langkah paling akhir.
  - **Mode `determinant`:** Melacak pertukaran baris (`sign × -1`) tanpa penskalaan baris agar nilai determinan tetap eksak.
- Mendeteksi sistem **inkonsisten** (`[0 ... 0 | k]`, `k ≠ 0`) dan **solusi tak hingga** (`pivotCols.size < n`), dengan pemisalan parameter bebas `= 0` untuk solusi partikular.

---

## 5. Integrasi Eksternal & Ketahanan Jaringan

### 5.1 Google Gemini API (`ai-story-modeler.js`)
- **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={activeKey}`
- **Payload:** `contents[0].parts` berisi `inlineData` (Base64 + MIME type untuk gambar/PDF) dan `text` berisi *system prompt* terstruktur. Meminta output JSON murni melalui `generationConfig.responseMimeType = "application/json"` dan `temperature: 0.1`.
- **Strategi Fallback Berantai:** Mencoba berurutan `["gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite"]`.
- **Timeout & Abort:** Setiap permintaan memiliki *timeout* `45.000 ms` melalui `AbortController`, dan dapat dibatalkan kapan saja oleh pengguna (`externalSignal`).
- **Penanganan Kuota (`429`):** Jika respons HTTP `429` atau pesan error mengandung `quota` / `limit` / `resource_exhausted`, loop model langsung berhenti (tidak menghabiskan kuota pada model cadangan) dan menampilkan `#story-quota-card`.

### 5.2 Dependensi CDN
- **Google Fonts:** `Plus Jakarta Sans` & `JetBrains Mono` (memiliki *fallback* `system-ui` dan `ui-monospace`).
- **GSAP 3.12.7:** Dimuat via jsDelivr (`defer`). Jika gagal dimuat/offline, `upload-animator.js` mengembalikan `createFallbackAnimator()` sehingga fitur unggah tetap bekerja normal tanpa animasi.

---

## 6. Manajemen State & Skema Cache Lokal (Pengganti Database)

> **Catatan Arsitektur Basis Data:** LinierLab **tidak menggunakan backend server maupun database** (SQL/NoSQL/Firestore). Seluruh data perhitungan bersifat *ephemeral* (hidup di memori JS/DOM selama sesi tab aktif). Oleh karena itu, dokumen `DATABASE.md` terpisah tidak diperlukan.

Satu-satunya mekanisme persistensi sisi klien adalah **Smart Cache di `localStorage`** pada `src/js/modules/ai-story-modeler.js`:

### Skema Kunci `localStorage`
- **Soal Cerita Teks:**
  `spl_cache_v4_txt_<hash36>_<length>`
  (`cleanText` dinormalisasi ke *lowercase* dan spasi tunggal, di-hash dengan algoritma FNV-1a 32-bit `hashCacheStr`).
- **Unggahan Berkas (atau Berkas + Teks):**
  `spl_cache_v4_img_<encodeURIComponent(fileName_size_lastModified[_t_hash_len])>`

### Struktur Payload JSON Tersimpan
```json
{
  "title": "Campuran Yogurt",
  "variables": ["x1 = jumlah galon campuran ..."],
  "equations": ["2x1 + 3x2 + 0x3 = 800"],
  "matrix": [[2, 3, 0, 800]],
  "method": "gauss_jordan",
  "explanation": "Tentukan berapa banyak ...?"
}
```

---

## 7. Pertimbangan Keamanan & Batasan Teknis Saat Ini

1. **Perlindungan XSS & Injeksi:** Nilai input pengguna dan output teks AI dibersihkan melalui `escapeHtml()` atau dirender dengan `textContent` dan `replaceChildren()`. Tidak ada `eval()` atau `new Function()`.
2. **Keamanan API Key Gemini (Trade-off Static Hosting):** Saat ini `DEFAULT_GEMINI_KEY` mendukung placeholder `__GEMINI_API_KEY__` (untuk injeksi saat deploy via GitHub Actions) dengan fallback *obfuscated string* Base64 (`atob(...)`) untuk eksekusi lokal tanpa server. Karena berjalan 100% di klien tanpa backend, kunci API tetap terlihat di inspeksi jaringan browser. **Rekomendasi skala produksi:** jika trafik publik meningkat, arahkan permintaan `fetch` ke *serverless proxy* (mis. Cloudflare Worker / Vercel Function / Firebase Cloud Function) agar API key tidak terekspos di sisi klien dan pembatasan kuota per pengguna dapat dikontrol.
3. **Batas Kuota `localStorage`:** Cache `spl_cache_v4_*` saat ini tidak memiliki mekanisme *TTL/LRU eviction*; jika pengguna menganalisis sangat banyak soal unik dalam satu browser yang sama, perlu dipertimbangkan pembersihan entri terlama bila terjadi `QuotaExceededError` (saat ini ditangani aman dengan `try/catch` + `console.warn`).
