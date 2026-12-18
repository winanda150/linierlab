# UX-RESEARCH.md — Riset Pengalaman Pengguna, Persona & Evaluasi Heuristik LinierLab

> **Metodologi:** Dokumen ini disusun melalui *Contextual Domain Analysis* (berdasarkan silabus materi kuliah pada `docs/materi-aljabar/` Pertemuan 1–11, `Basis dan dimensi (1).pptx`, dan `vektor.ppt`), *Cognitive Walkthrough*, serta *Heuristic Evaluation* terhadap antarmuka dan alur kode aktual LinierLab v2.0.

---

## 1. Konteks Domain & Kebutuhan Kurikulum

Berdasarkan cakupan materi Aljabar Linier (Pertemuan 1–7 & Vektor), proses belajar pengguna berpusat pada lima kebutuhan kognitif:
1. **Verifikasi Aritmatika Pecahan Tanpa Pembulatan:** Kesalahan kecil dalam operasi pecahan pada baris kedua SPL akan merusak seluruh solusi di baris berikutnya.
2. **Pemahaman Prosedural Tanpa Pecahan Membingungkan:** Mahasiswa lebih mudah mengikuti langkah OBE yang menghindari pecahan di tengah jalan (memakai langkah selisih bulat / KPK) sebelum menormalisasi di akhir, serta berhenti di segitiga atas pada Eliminasi Gauss (Opsi A).
3. **Jembatan Representasi Vektor:** Soal kuliah sering berpindah antara vektor kolom, pasangan terurut `(x, y, z)`, dan kombinasi basis `xi + yj + zk`, termasuk penyederhanaan bentuk akar `|v|`.
4. **Penerjemahan Soal Cerita ke Model Matriks:** Pengguna pemula paling sering tersangkut saat menentukan variabel keputusan `x₁..xₙ` dan menyusun matriks augmented `[ A | k ]` dari paragraf cerita atau foto soal di kelas.
5. **Konteks Perangkat Ganda:** Mahasiswa mengerjakan tugas di laptop (desktop) sekaligus memotret soal di papan tulis atau modul cetak melalui ponsel (`320px–480px`).

---

## 2. Proto-Persona Pengguna

### Persona A — "Raka", Mahasiswa Semester Awal (Teknik / Informatika)
- **Konteks Penggunaan:** Mengerjakan latihan soal SPL `3×3` dan vektor `R²/R³` di kos dengan laptop, terkadang membuka lewat HP saat di kelas.
- **Tujuan:** Memeriksa apakah langkah OBE yang ia tulis di kertas sudah benar, terutama saat muncul pecahan negatif.
- **Frustrasi (*Pain Points*):**
  - Aplikasi kalkulator biasa membulatkan `1/3` menjadi `0.333`.
  - Bingung menyusun persamaan dari soal cerita produksi barang (seperti kasus campuran yogurt atau produksi kue).
- **Fitur Kunci yang Membantu:** Pecahan vertikal bertumpuk di langkah OBE, Tahap Substitusi Balik, dan AI Matrix Modeler dengan input foto/teks.

### Persona B — "Nadia", Pelajar / Mahasiswa yang Visual-Oriented
- **Konteks Penggunaan:** Mempelajari topik vektor `R²` (penjumlahan, panjang vektor, dan soal arah mata angin Kurir/Drone/Robot).
- **Tujuan:** Memahami arti geometris dari `3u − 4v` atau perpindahan `8T, 6U, 3B, 2S`.
- **Frustrasi (*Pain Points*):**
  - Sulit membayangkan arah resultan vektor hanya dari angka.
  - Mengetik komponen satu per satu terasa lambat bila soal berbentuk `3i - 2j + 7k`.
- **Fitur Kunci yang Membantu:** Grafik Bidang Koordinat SVG otomatis pada `R²`, 7 tombol **Contoh Cepat (Preset)**, dan **Input Notasi Cepat** (`Terapkan`).

### Persona C — "Pak Budi", Dosen / Asisten Laboratorium
- **Konteks Penggunaan:** Mendemonstrasikan contoh soal di proyektor kelas menggunakan browser desktop.
- **Tujuan:** Berpindah cepat antar topik (Matriks → SPL → Vektor) dengan tampilan yang bersih dan kontras tinggi.
- **Frustrasi (*Pain Points*):**
  - Tampilan kalkulator online penuh iklan atau memerlukan login berulang kali.
- **Fitur Kunci yang Membantu:** App Shell bebas distraksi, *zero-login*, tombol `Tukar A ↔ B` untuk menunjukkan sifat non-komutatif perkalian matriks (`A × B ≠ B × A`), dan lightbox pratinjau soal.

---

## 3. Keputusan UX yang Sudah Diimplementasikan di Kodebase

| Aspek UX | Implementasi Aktual | Dampak Positif bagi Pengguna |
| :--- | :--- | :--- |
| **Progressive Disclosure** | `<details class="guide-disclosure">` pada Matriks, Vektor, dan SPL | Menjaga antarmuka tetap ringkas namun panduan format pecahan/notasi selalu 1 klik jauhnya |
| **Forgiving Input & Sanitasi** | Koma `,` otomatis dinormalisasi ke `.` di sel matriks, vektor, dan kalkulator; fokus sel otomatis `select()`; *blur* sel kosong kembali ke `0` | Mengurangi error format pada pengguna Indonesia yang terbiasa memakai koma desimal |
| **Toleransi Mengetik Real-time** | Kalkulator Cepat menahan kotak error saat ekspresi masih diketik dan otomatis menutup kurung sementara | Pengguna tidak terganggu kedipan pesan merah sebelum selesai mengetik rumus |
| **Perlindungan Scroll Tak Sengaja** | `inp.addEventListener("wheel", () => inp.blur())` pada sel SPL | Mencegah nilai koefisien berubah tanpa sengaja saat pengguna menggulir halaman |
| **Graceful Degradation (Kuota 429)** | Panel `#story-quota-card` menawarkan tunggu 60 detik atau langsung beralih ke input manual 100% offline | Pengguna tidak pernah mengalami jalan buntu (*dead end*) meski kuota gratis Gemini AI habis |
| **Aksesibilitas Gerak & Keyboard** | `prefers-reduced-motion`, `:focus-visible`, `Esc` di kalkulator, `aria-live="polite"` | Ramah pembaca layar dan pengguna keyboard/sensitif animasi |

---

## 4. Evaluasi Heuristik (10 Heuristik Jakob Nielsen)

| No | Heuristik | Penilaian Kondisi Saat Ini | Catatan & Peluang Peningkatan |
| :-: | :--- | :--- | :--- |
| 1 | **Visibility of System Status** | **Baik** | Topbar breadcrumb, badge status `Gemini AI Terhubung` / `Antrean Kuota AI Penuh`, progress bar + persentase upload GSAP, serta badge `Tersalin!` di kalkulator. |
| 2 | **Match Between System & Real World** | **Sangat Baik** | Menggunakan istilah akademik Bahasa Indonesia (`Ordo`, `Operasi Baris Elementer`, `Substitusi Balik`, `Timur/Barat/Utara/Selatan`), pecahan vertikal bertumpuk, dan kurung matriks standar. |
| 3 | **User Control & Freedom** | **Baik** | Tombol `Ganti`/`Hapus` berkas, pembatalan `AbortController` saat mengganti file/mode, tombol `Tukar` matriks, dan `AC`/`Esc` di kalkulator. |
| 4 | **Consistency & Standards** | **Baik** | Pill group seragam di semua modul; namun ada perbedaan kecil: di Matriks/Vektor tombol hitung bertipe `button`, di SPL bertipe `submit`, dan navigasi antar-sel matriks belum mendukung tombol panah (`ArrowUp`/`Down`). |
| 5 | **Error Prevention** | **Baik** | Sanitasi karakter real-time pada input sel, validasi format berkas sebelum membaca base64, serta penolakan matriks nol seluruhnya. |
| 6 | **Recognition Rather Than Recall** | **Sangat Baik** | Placeholder indeks matriks (`a11`, `b11`), header `x₁..xₙ | k`, panduan sintaks di samping kalkulator, dan 7 preset contoh cepat vektor. |
| 7 | **Flexibility & Efficiency of Use** | **Baik** | Input notasi cepat vektor (`3i - 2j`), salin hasil kalkulator 1 klik, Smart Cache 0-token untuk soal berulang, dan *drag-and-drop* gambar. |
| 8 | **Aesthetic & Minimalist Design** | **Sangat Baik** | Palet *Light Slate* bersih dengan kepadatan informasi seimbang; hasil vektor `R²` ditempatkan berdampingan (*split layout*) dengan grafik SVG *sticky*. |
| 9 | **Help Users Recognize, Diagnose, & Recover from Errors** | **Sangat Baik** | Pesan error terstruktur (`error-title` + `error-desc`) dengan bahasa non-teknis, termasuk penjelasan kontradiksi `0 = k` pada SPL inkonsisten dan opsi pemulihan 429. |
| 10 | **Help & Documentation** | **Baik** | Tersedia akordeon panduan di tiap modul dan kartu panduan sintaks khusus pada Kalkulator Cepat. |

---

## 5. Temuan Friksi & Rekomendasi Prioritas Iterasi Berikutnya

Berdasarkan penelaahan alur dan kode sumber, berikut poin gesekan (*friction points*) yang paling bernilai untuk ditingkatkan pada iterasi mendatang:

1. **Prioritas Tinggi — Navigasi Keyboard Grid Matriks (`Arrow Keys` / `Enter`):**
   - *Temuan:* Saat mengisi matriks `4×4` atau `5×5` (hingga 25 sel per matriks), pengguna harus memakai `Tab` berulang kali atau mengklik mouse untuk berpindah antar baris/kolom.
   - *Rekomendasi:* Tambahkan navigasi `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight` (saat kursor berada di ujung teks) pada grid `matrix-operations.js` dan `spl-solver.js`.
2. **Prioritas Tinggi — Persistensi Ringan Input Saat Berpindah Tab atau Refresh:**
   - *Temuan:* State input matriks/vektor tersimpan di DOM selama tab tidak direfresh, namun berpindah ukuran ordo pada Operasi Matriks (`refreshGridA()`, `refreshGridB()`) langsung mereset seluruh sel kembali ke `0`.
   - *Rekomendasi:* Pertahankan nilai sel yang tumpang tindih saat ordo diperbesar/diperkecil (mis. `3×3` ke `4×4`), dan sediakan tombol eksplisit **"Reset ke 0"** / **"Matriks Identitas"** agar pengguna tidak kehilangan input tanpa sengaja.
3. **Prioritas Sedang — Matriks Non-Persegi (`m × n`) di UI Operasi Matriks:**
   - *Temuan:* Fungsi logika `addMatrices`, `subMatrices`, dan `multiplyMatrices` di `matrix-operations.js` sebenarnya sudah mendukung dimensi `rows × cols` bebas, tetapi UI saat ini hanya menyediakan *pill* persegi `2×2` hingga `5×5`.
   - *Rekomendasi:* Tambahkan pemilih baris dan kolom terpisah untuk Matriks A dan B (misal mode lanjutan `m × n`) guna mendukung kasus perkalian `(2×3) × (3×2)`.
4. **Prioritas Sedang — Tombol Salin Hasil pada Modul SPL, Matriks, dan Vektor:**
   - *Temuan:* Fitur salin 1 klik baru tersedia pada Kalkulator Cepat (`#quick-calc-primary-val`).
   - *Rekomendasi:* Tambahkan tombol **"Salin Hasil / Langkah"** (format teks atau LaTeX) pada kartu hasil SPL, Matriks, dan Vektor untuk memudahkan mahasiswa menyalin ke laporan.
5. **Prioritas Rendah — Indikator Cache Hit AI:**
   - *Temuan:* Saat Smart Cache `localStorage` terpakai di AI Matrix Modeler, hasil langsung tampil sangat cepat tetapi tidak ada label kecil yang memberi tahu pengguna bahwa hasil berasal dari cache lokal (0 token). *(Catatan: Visualisasi vektor `R³` sudah diimplementasikan pada mode Gambar Vektor 3D dan Ruang Euclides.)*
   - *Rekomendasi:* Tambahkan badge subtil seperti `Cache Lokal • 0 Token` pada kartu hasil AI.
