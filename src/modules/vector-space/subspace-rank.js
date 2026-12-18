/**
 * VECTOR-SPACE/SUBSPACE-RANK.JS - Sub-modul Basis Subruang, Rank, Nulitas, Uji 4 Syarat & 10 Aksioma
 */

import {
    Frac,
    toFracSafe,
    escapeHtml,
    formatVectorOverbarsHtml,
    renderAlignedSplHtml,
    renderStepCardHtml,
    renderSubphaseGroupHtml,
    renderAcademicStructureHtml,
    renderColumnVectorHtml,
    renderRowVectorHtml,
    renderSmallMatrix2x2Html,
    renderMatrixTableHtml,
    renderObeStepsHtml,
    transposeFracMatrix,
    formatLinearExprFromCoeffs,
    formatMathAtom,
    computeRREF,
    extractNullSpaceBasis,
    buildNullSpaceDerivationSteps,
    readValidatedInputs
} from "./shared.js";

function analyzeMatrixSubspaces(rawMatrix, task = "all") {
    const m = rawMatrix.length;
    const n = rawMatrix[0].length;
    const matA = rawMatrix.map((row) => row.map(toFracSafe));

    if (task === "null_space") {
        const augZero = matA.map((row) => [...row, new Frac(0, 1)]);
        const rrefHom = computeRREF(augZero, n, {
            initialTitle: `Matriks Augmented SPL Homogen [ A | 0̄ ] (${m}×${n})`,
            initialDesc: "Susun SPL homogen ke dalam matriks augmented lalu lakukan OBE hingga bentuk eselon baris tereduksi:"
        });
        const nullRes = extractNullSpaceBasis(rrefHom.rref, rrefHom.pivotCols, n);
        const nullity = n - rrefHom.rank;

        return {
            task,
            m,
            n,
            matA,
            augZero,
            rrefA: rrefHom,
            nullSpaceBasis: nullRes.basis,
            freeCols: nullRes.freeCols,
            nullity
        };
    }

    // 1. OBE pada A untuk Ruang Kolom & Rank
    const rrefA = computeRREF(matA, n, {
        initialTitle: `Matriks Asal A (${m}×${n})`,
        initialDesc: `Lakukan OBE pada matriks A hingga bentuk eselon baris tereduksi untuk menentukan kolom satu utama (pivot):`
    });

    const colSpaceBasis = rrefA.pivotCols.map((colIdx) => ({
        colIndex: colIdx,
        vector: Array.from({ length: m }, (_, r) => matA[r][colIdx])
    }));

    // 2. Transpose A^T dan OBE pada A^T (sesuai metode slide Hal. 34-35)
    const matAT = transposeFracMatrix(matA);
    const rrefAT = computeRREF(matAT, m, {
        initialTitle: `Matriks Transpose Aᵀ (${n}×${m})`,
        initialDesc: `Transposkan matriks A menjadi Aᵀ lalu lakukan OBE untuk mencari kolom bersatu utama yang bersesuaian dengan baris asal A:`
    });

    const rowSpaceBasisFromOriginal = rrefAT.pivotCols.map((colIdx) => ({
        rowIndex: colIdx,
        vector: Array.from({ length: n }, (_, c) => matA[colIdx][c])
    }));

    const rowSpaceBasisFromRref = [];
    for (let r = 0; r < m; r++) {
        if (rrefA.rref[r].some((v) => !v.isZero())) {
            rowSpaceBasisFromRref.push(rrefA.rref[r]);
        }
    }

    const rank = rrefA.rank;
    if (task === "col_row_rank") {
        return {
            task,
            m,
            n,
            matA,
            matAT,
            rrefA,
            rrefAT,
            colSpaceBasis,
            rowSpaceBasisFromOriginal,
            rowSpaceBasisFromRref,
            rank
        };
    }

    // 3. Fallback lengkap ("all") untuk kompatibilitas API eksternal
    const nullRes = extractNullSpaceBasis(rrefA.rref, rrefA.pivotCols, n);
    const nullity = n - rank;

    return {
        task,
        m,
        n,
        matA,
        matAT,
        rrefA,
        rrefAT,
        colSpaceBasis,
        rowSpaceBasisFromOriginal,
        rowSpaceBasisFromRref,
        nullSpaceBasis: nullRes.basis,
        freeCols: nullRes.freeCols,
        rank,
        nullity
    };
}

/**
 * Mode 5: Uji 4 Syarat Subruang (Interaktif)
 */
function evaluateSubspaceCase(caseId, params) {

    if (caseId === "mat_zero_diag") {
        const a1 = toFracSafe(params.a1);
        const a2 = toFracSafe(params.a2);
        const b1 = toFracSafe(params.b1);
        const b2 = toFracSafe(params.b2);
        const k = toFracSafe(params.k);
        const zero = new Frac(0, 1);

        const matA = [zero, a1, a2, zero];
        const matB = [zero, b1, b2, zero];
        const matSum = [zero, a1.add(b1), a2.add(b2), zero];
        const matKA = [zero, k.mul(a1), k.mul(a2), zero];

        const matSumExpanded = [
            "0 + 0",
            `${a1.toMathDisplayHtml()} + ${formatMathAtom(b1)}`,
            `${a2.toMathDisplayHtml()} + ${formatMathAtom(b2)}`,
            "0 + 0"
        ];
        const matKAExpanded = [
            `${formatMathAtom(k)}·0`,
            `${formatMathAtom(k)}·${formatMathAtom(a1)}`,
            `${formatMathAtom(k)}·${formatMathAtom(a2)}`,
            `${formatMathAtom(k)}·0`
        ];

        return {
            isSubspace: true,
            title: "W merupakan Subruang dari M₂ₓ₂",
            subtitle: "Himpunan matriks 2×2 dengan seluruh elemen diagonal utama bernilai nol",
            diketahuiLines: [
                `Ruang vektor induk: <strong>V = M<sub>2×2</sub></strong> (himpunan seluruh matriks berukuran 2×2).`,
                `Subhimpunan uji: <strong>W</strong> = himpunan semua matriks 2×2 dengan seluruh unsur diagonal utamanya bernilai 0, berbentuk ${renderSmallMatrix2x2Html(["0", "a₁", "a₂", "0"])}.`,
                `Contoh unsur uji: ${renderSmallMatrix2x2Html(matA, "A")}, ${renderSmallMatrix2x2Html(matB, "B")}, dan skalar riil <strong>k = ${k.toMathDisplayHtml()}</strong>.`
            ],
            ditanyaLines: [
                `Apakah himpunan W merupakan <strong>subruang (subspace)</strong> dari ruang vektor M<sub>2×2</sub>? (Uji ke-4 syarat subruang secara berurutan).`
            ],
            kesimpulanLines: [
                `Keempat syarat subruang (tidak kosong, subhimpunan M<sub>2×2</sub>, tertutup penjumlahan, dan tertutup perkalian skalar) semuanya terpenuhi.`,
                `Jadi, <span class="vec-formula-highlight">W merupakan subruang dari M₂ₓ₂</span>.`
            ],
            checks: [
                {
                    num: "Syarat 1",
                    name: "Tidak Kosong (W ≠ ∅)",
                    passed: true,
                    mathHtml: `${renderSmallMatrix2x2Html([zero, zero, zero, zero], "O")} ∈ W`,
                    steps: [
                        `Pilih matriks nol O berukuran 2×2: ${renderSmallMatrix2x2Html([zero, zero, zero, zero], "O")}.`,
                        `Periksa diagonal utama: a₁₁ = 0 dan a₂₂ = 0 → syarat terpenuhi, sehingga <strong>O ∈ W</strong> dan <strong>W ≠ { }</strong>.`
                    ],
                    desc: "Matriks nol O memiliki diagonal utama 0, sehingga O ∈ W dan W ≠ { }."
                },
                {
                    num: "Syarat 2",
                    name: "Subhimpunan (W ⊆ V)",
                    passed: true,
                    mathHtml: `W ⊆ M<sub>2×2</sub>`,
                    steps: [
                        `Setiap anggota W berbentuk ${renderSmallMatrix2x2Html(["0", "a₁", "a₂", "0"])} yang berordo 2×2.`,
                        `Karena semua unsurnya matriks 2×2, jelas bahwa <strong>W ⊆ M₂ₓ₂</strong>.`
                    ],
                    desc: "Setiap elemen di W adalah matriks berukuran 2×2, sehingga jelas merupakan subhimpunan dari ruang vektor M₂ₓ₂."
                },
                {
                    num: "Syarat 3",
                    name: "Tertutup Penjumlahan (A + B ∈ W)",
                    passed: true,
                    mathHtml: `${renderSmallMatrix2x2Html(matA, "A")} + ${renderSmallMatrix2x2Html(matB, "B")} = ${renderSmallMatrix2x2Html(matSum)} ∈ W`,
                    steps: [
                        `Ambil dua matriks di W: ${renderSmallMatrix2x2Html(matA, "A")} dan ${renderSmallMatrix2x2Html(matB, "B")}.`,
                        `Jumlahkan tiap elemen bersesuaian: A + B = ${renderSmallMatrix2x2Html(matSumExpanded)} = ${renderSmallMatrix2x2Html(matSum)}.`,
                        `Elemen diagonal utama hasil penjumlahan tetap <strong>0 + 0 = 0</strong>, sehingga <strong>A + B ∈ W</strong>.`
                    ],
                    desc: "Unsur diagonal utama hasil penjumlahan tetap 0 + 0 = 0, sehingga A + B ∈ W."
                },
                {
                    num: "Syarat 4",
                    name: "Tertutup Perkalian Skalar (kA ∈ W)",
                    passed: true,
                    mathHtml: `${k.toMathDisplayHtml()} · ${renderSmallMatrix2x2Html(matA, "A")} = ${renderSmallMatrix2x2Html(matKA)} ∈ W`,
                    steps: [
                        `Ambil matriks ${renderSmallMatrix2x2Html(matA, "A")} ∈ W dan skalar riil k = ${k.toMathDisplayHtml()}.`,
                        `Kalikan setiap unsur dengan k: kA = ${renderSmallMatrix2x2Html(matKAExpanded)} = ${renderSmallMatrix2x2Html(matKA)}.`,
                        `Elemen diagonal utama tetap <strong>${k.toMathDisplayHtml()} · 0 = 0</strong>, sehingga <strong>kA ∈ W</strong>.`
                    ],
                    desc: `Perkalian dengan skalar k = ${k.toString()} menjaga diagonal utama tetap k·0 = 0, sehingga kA ∈ W.`
                }
            ]
        };
    }

    if (caseId === "mat_det_zero") {
        const a = toFracSafe(params.a);
        const b = toFracSafe(params.b);
        const zero = new Frac(0, 1);

        const matA = [a, b, zero, zero];
        const matB = [zero, zero, b, a];
        const matSum = [a, b, b, a];
        const matSumExpanded = [
            `${a.toMathDisplayHtml()} + 0`,
            `${b.toMathDisplayHtml()} + 0`,
            `0 + ${formatMathAtom(b)}`,
            `0 + ${formatMathAtom(a)}`
        ];
        const a2 = a.mul(a);
        const b2 = b.mul(b);
        const detSum = a2.sub(b2);
        const sumFails = !detSum.isZero();

        return {
            isSubspace: false,
            title: "D BUKAN Subruang dari M₂ₓ₂",
            subtitle: "Himpunan semua matriks 2×2 yang determinannya nol (det = 0)",
            diketahuiLines: [
                `Ruang vektor induk: <strong>V = M<sub>2×2</sub></strong>.`,
                `Subhimpunan uji: <strong>D = { A ∈ M<sub>2×2</sub> | det(A) = 0 }</strong>.`,
                `Parameter contoh penyangkal (pilih a ≠ b): <strong>a = ${a.toMathDisplayHtml()}</strong>, <strong>b = ${b.toMathDisplayHtml()}</strong>, dengan ${renderSmallMatrix2x2Html(matA, "A")} dan ${renderSmallMatrix2x2Html(matB, "B")}.`
            ],
            ditanyaLines: [`Periksa apakah himpunan D merupakan <strong>subruang</strong> dari ruang vektor M<sub>2×2</sub>.`],
            kesimpulanLines: [
                sumFails
                    ? `Syarat 1 dan 2 terpenuhi, tetapi pada Syarat 3 didapat <strong>det(A + B) = ${detSum.toMathDisplayHtml()} ≠ 0</strong> sehingga <strong>A + B ∉ D</strong> (tidak tertutup terhadap penjumlahan).`
                    : `Secara umum untuk a ≠ ±b, didapat det(A + B) = a² − b² ≠ 0 sehingga <strong>A + B ∉ D</strong> (tidak tertutup terhadap penjumlahan).`,
                `Jadi, <span class="vec-formula-highlight vec-formula-highlight--danger">D bukan merupakan subruang dari M₂ₓ₂</span>.`
            ],
            note: sumFails
                ? null
                : "Catatan: Anda memilih |a| = |b| sehingga kebetulan det(A+B) = 0. Untuk membuktikan bukan subruang cukup pilih a ≠ ±b (misal a = 3, b = 1 ⇒ det(A+B) = 8 ≠ 0).",
            checks: [
                {
                    num: "Syarat 1",
                    name: "Tidak Kosong (D ≠ ∅)",
                    passed: true,
                    mathHtml: `det(O) = 0 ⇒ O ∈ D`,
                    steps: [
                        `Periksa matriks nol ${renderSmallMatrix2x2Html([zero, zero, zero, zero], "O")}.`,
                        `det(O) = (0)(0) − (0)(0) = <strong>0</strong>, sehingga O ∈ D dan <strong>D ≠ { }</strong>.`
                    ],
                    desc: "Matriks nol O memiliki det(O) = 0, sehingga D ≠ { }."
                },
                {
                    num: "Syarat 2",
                    name: "Subhimpunan (D ⊆ V)",
                    passed: true,
                    mathHtml: `D ⊆ M<sub>2×2</sub>`,
                    steps: [
                        `Setiap anggota D adalah matriks berordo 2×2 dengan syarat determinan = 0, sehingga jelas <strong>D ⊆ M₂ₓ₂</strong>.`
                    ],
                    desc: "Setiap anggota D merupakan matriks berordo 2×2."
                },
                {
                    num: "Syarat 3",
                    name: "Tertutup Penjumlahan (A + B ∈ D)",
                    passed: false,
                    mathHtml: `${renderSmallMatrix2x2Html(matA, "A")} + ${renderSmallMatrix2x2Html(matB, "B")} = ${renderSmallMatrix2x2Html(matSum)}, det(A+B) = ${detSum.toMathDisplayHtml()}${sumFails ? " ≠ 0" : ""}`,
                    steps: [
                        `Pilih ${renderSmallMatrix2x2Html(matA, "A")} dengan det(A) = (${a.toMathDisplayHtml()})(0) − (${b.toMathDisplayHtml()})(0) = <strong>0</strong> ⇒ A ∈ D.`,
                        `Pilih ${renderSmallMatrix2x2Html(matB, "B")} dengan det(B) = (0)(${a.toMathDisplayHtml()}) − (0)(${b.toMathDisplayHtml()}) = <strong>0</strong> ⇒ B ∈ D.`,
                        `Jumlahkan kedua matriks: A + B = ${renderSmallMatrix2x2Html(matSumExpanded)} = ${renderSmallMatrix2x2Html(matSum)}.`,
                        `Hitung determinan hasil penjumlahan: det(A + B) = (${a.toMathDisplayHtml()})(${a.toMathDisplayHtml()}) − (${b.toMathDisplayHtml()})(${b.toMathDisplayHtml()}) = ${a2.toMathDisplayHtml()} − ${formatMathAtom(b2)} = <strong>${detSum.toMathDisplayHtml()}</strong>${sumFails ? " ≠ 0" : " (kebetulan 0 karena |a| = |b|; untuk a ≠ ±b nilai a² − b² ≠ 0)"}.`,
                        sumFails
                            ? `Karena det(A + B) ≠ 0, maka <strong>A + B ∉ D</strong> (tidak tertutup terhadap penjumlahan).`
                            : `Secara umum untuk a ≠ ±b, A + B ∉ D sehingga D tidak tertutup terhadap penjumlahan.`
                    ],
                    desc: sumFails
                        ? `det(A) = 0 dan det(B) = 0, namun det(A + B) = ${detSum.toString()} ≠ 0 sehingga A + B ∉ D. Tidak tertutup terhadap penjumlahan!`
                        : `Secara umum untuk a ≠ ±b, det(A + B) = a² − b² ≠ 0 sehingga A + B ∉ D. Coba ubah nilai a ≠ ±b untuk melihat contoh penyangkal langsung.`
                }
            ]
        };
    }

    if (caseId === "plane_origin") {
        const p = toFracSafe(params.p);
        const q = toFracSafe(params.q);
        const r = toFracSafe(params.r);
        const k = toFracSafe(params.k);
        // Bangun 2 vektor non-trivial yang pasti berada di bidang px + qy + rz = 0
        let u, v;
        if (p.isZero() && q.isZero()) {
            u = [new Frac(1, 1), new Frac(0, 1), new Frac(0, 1)];
            v = [new Frac(0, 1), new Frac(1, 1), new Frac(0, 1)];
        } else if (q.isZero()) {
            u = [r, new Frac(0, 1), p.mul(new Frac(-1, 1))];
            v = [new Frac(0, 1), new Frac(1, 1), new Frac(0, 1)];
        } else {
            u = [q, p.mul(new Frac(-1, 1)), new Frac(0, 1)];
            v = [new Frac(0, 1), r, q.mul(new Frac(-1, 1))];
        }
        const uv = u.map((val, i) => val.add(v[i]));
        const ku = u.map((val) => k.mul(val));
        const eqLabel = formatLinearExprFromCoeffs([p, q, r], ["x", "y", "z"]);
        const evalPlane = (vec) =>
            `${formatMathAtom(p)}(${vec[0].toMathDisplayHtml()}) + ${formatMathAtom(q)}(${vec[1].toMathDisplayHtml()}) + ${formatMathAtom(r)}(${vec[2].toMathDisplayHtml()})`;

        return {
            isSubspace: true,
            title: "W merupakan Subruang dari R³",
            subtitle: `Bidang melalui titik asal: ${eqLabel} = 0`,
            diketahuiLines: [
                `Ruang vektor induk: <strong>V = R³</strong>.`,
                `Subhimpunan uji: bidang <strong>W = { (x, y, z) ∈ R³ | ${eqLabel} = 0 }</strong> (melalui titik asal).`,
                `Vektor & skalar uji: ū = ${renderRowVectorHtml(u)}, v̄ = ${renderRowVectorHtml(v)}, dan skalar <strong>k = ${k.toMathDisplayHtml()}</strong>.`
            ],
            ditanyaLines: [`Apakah himpunan bidang W merupakan <strong>subruang</strong> dari R³?`],
            kesimpulanLines: [
                `Keempat syarat subruang (memuat 0̄, subhimpunan R³, tertutup penjumlahan, dan tertutup perkalian skalar) semuanya terpenuhi.`,
                `Jadi, <span class="vec-formula-highlight">W merupakan subruang dari R³</span>.`
            ],
            checks: [
                {
                    num: "Syarat 1",
                    name: "Tidak Kosong (W ≠ ∅)",
                    passed: true,
                    mathHtml: `0̄ = (0, 0, 0) ⇒ ${p.toMathDisplayHtml()}(0) + ${q.toMathDisplayHtml()}(0) + ${r.toMathDisplayHtml()}(0) = 0`,
                    steps: [
                        `Substitusi vektor nol 0̄ = (0, 0, 0) ke persamaan bidang ${eqLabel} = 0:`,
                        `${formatMathAtom(p)}(0) + ${formatMathAtom(q)}(0) + ${formatMathAtom(r)}(0) = 0 + 0 + 0 = <strong>0</strong> ⇒ 0̄ ∈ W (W ≠ { }).`
                    ],
                    desc: "Vektor nol (0, 0, 0) memenuhi persamaan bidang, sehingga 0̄ ∈ W."
                },
                {
                    num: "Syarat 2",
                    name: "Subhimpunan (W ⊆ R³)",
                    passed: true,
                    mathHtml: `W ⊆ R³`,
                    steps: [
                        `Setiap elemen W berbentuk pasangan terurut (x, y, z) dengan 3 komponen riil, sehingga <strong>W ⊆ R³</strong>.`
                    ],
                    desc: "Setiap vektor (x, y, z) ∈ W merupakan vektor di R³."
                },
                {
                    num: "Syarat 3",
                    name: "Tertutup Penjumlahan (ū + v̄ ∈ W)",
                    passed: true,
                    mathHtml: `ū = ${renderRowVectorHtml(u)}, v̄ = ${renderRowVectorHtml(v)} ⇒ ū + v̄ = ${renderRowVectorHtml(uv)} ∈ W`,
                    steps: [
                        `Ambil dua vektor pada bidang: ū = ${renderRowVectorHtml(u)} dan v̄ = ${renderRowVectorHtml(v)}.`,
                        `Verifikasi keduanya di W: ${evalPlane(u)} = 0 dan ${evalPlane(v)} = 0.`,
                        `Jumlahkan: ū + v̄ = (${u.map((val, i) => `${val.toMathDisplayHtml()} + ${formatMathAtom(v[i])}`).join(", ")}) = <strong>${renderRowVectorHtml(uv)}</strong>.`,
                        `Substitusi ū + v̄ ke persamaan bidang: ${evalPlane(uv)} = 0 + 0 = <strong>0</strong> ⇒ <strong>ū + v̄ ∈ W</strong>.`
                    ],
                    desc: "Substitusi ū + v̄ menghasilkan (0) + (0) = 0, sehingga ū + v̄ ∈ W."
                },
                {
                    num: "Syarat 4",
                    name: "Tertutup Perkalian Skalar (kū ∈ W)",
                    passed: true,
                    mathHtml: `${k.toMathDisplayHtml()}ū = ${renderRowVectorHtml(ku)} ∈ W`,
                    steps: [
                        `Hitung ${k.toMathDisplayHtml()}·ū = ${k.toMathDisplayHtml()}·${renderRowVectorHtml(u)} = <strong>${renderRowVectorHtml(ku)}</strong>.`,
                        `Substitusi ke persamaan bidang: ${evalPlane(ku)} = ${k.toMathDisplayHtml()}·(0) = <strong>0</strong> ⇒ <strong>kū ∈ W</strong>.`
                    ],
                    desc: `Substitusi kū menghasilkan k(0) = 0 untuk k = ${k.toString()}, sehingga kū ∈ W.`
                }
            ]
        };
    }

    // plane_offset: px + qy + rz = d
    const p = toFracSafe(params.p);
    const q = toFracSafe(params.q);
    const r = toFracSafe(params.r);
    const d = toFracSafe(params.d);
    if (d.isZero()) {
        const originRes = evaluateSubspaceCase("plane_origin", params);
        originRes.note =
            "Catatan: Anda memasukkan d = 0, sehingga bidang melewati titik asal (0, 0, 0) dan memenuhi seluruh 4 syarat subruang.";
        return originRes;
    }
    const eqLabel = formatLinearExprFromCoeffs([p, q, r], ["x", "y", "z"]);
    const isAllZeroCoef = p.isZero() && q.isZero() && r.isZero();

    return {
        isSubspace: false,
        title: "W BUKAN Subruang dari R³",
        subtitle: isAllZeroCoef
            ? `Persamaan 0 = ${d.toString()} tidak memiliki solusi (himpunan kosong W = ∅)`
            : `Bidang tidak melalui titik asal: ${eqLabel} = ${d.toString()}`,
        diketahuiLines: [
            `Ruang vektor induk: <strong>V = R³</strong>.`,
            `Subhimpunan uji: <strong>W = { (x, y, z) ∈ R³ | ${eqLabel} = ${d.toMathDisplayHtml()} }</strong> dengan ruas kanan <strong>d = ${d.toMathDisplayHtml()} ≠ 0</strong>.`
        ],
        ditanyaLines: [`Periksa apakah himpunan W merupakan <strong>subruang</strong> dari R³.`],
        kesimpulanLines: [
            isAllZeroCoef
                ? `Syarat 1 gagal karena persamaan 0 = ${d.toMathDisplayHtml()} tidak mempunyai solusi sehingga W = ∅.`
                : `Syarat 1 gagal karena vektor nol 0̄ = (0, 0, 0) tidak memenuhi persamaan bidang (0 ≠ ${d.toMathDisplayHtml()}), sehingga 0̄ ∉ W.`,
            `Jadi, <span class="vec-formula-highlight vec-formula-highlight--danger">W bukan merupakan subruang dari R³</span>.`
        ],
        checks: [
            {
                num: "Syarat 1",
                name: isAllZeroCoef ? "Tidak Kosong (W ≠ ∅)" : "Memuat Vektor Nol (0̄ ∈ W)",
                passed: false,
                mathHtml: `${p.toMathDisplayHtml()}(0) + ${q.toMathDisplayHtml()}(0) + ${r.toMathDisplayHtml()}(0) = 0 ≠ ${d.toMathDisplayHtml()}`,
                steps: isAllZeroCoef
                    ? [
                          `Persamaan menjadi 0x + 0y + 0z = ${d.toMathDisplayHtml()}, yakni <strong>0 = ${d.toMathDisplayHtml()}</strong> (tidak mungkin terpenuhi).`,
                          `Akibatnya <strong>W = ∅</strong> sehingga langsung gagal sebagai subruang.`
                      ]
                    : [
                          `Uji vektor nol 0̄ = (0, 0, 0) ke persamaan ${eqLabel} = ${d.toMathDisplayHtml()}:`,
                          `${formatMathAtom(p)}(0) + ${formatMathAtom(q)}(0) + ${formatMathAtom(r)}(0) = 0 ≠ <strong>${d.toMathDisplayHtml()}</strong>.`,
                          `Karena 0̄ ∉ W, himpunan W pasti <strong>bukan subruang</strong>.`
                      ],
                desc: isAllZeroCoef
                    ? "Tidak ada satu pun vektor (x, y, z) yang memenuhi 0 = d (dengan d ≠ 0), sehingga W = ∅."
                    : "Vektor nol (0, 0, 0) tidak memenuhi persamaan karena ruas kanan d ≠ 0. Subruang wajib memuat vektor nol!"
            }
        ]
    };
}

const TEN_AXIOMS = [
    { num: "Aksioma 1", formula: "ū + v̄ ∈ V", note: "Tertutup terhadap penjumlahan vektor" },
    { num: "Aksioma 2", formula: "ū + v̄ = v̄ + ū", note: "Sifat komutatif penjumlahan" },
    { num: "Aksioma 3", formula: "ū + (v̄ + w̄) = (ū + v̄) + w̄", note: "Sifat asosiatif penjumlahan" },
    { num: "Aksioma 4", formula: "∃ 0̄ ∈ V : ū + 0̄ = 0̄ + ū = ū", note: "Keberadaan vektor nol (identitas)" },
    { num: "Aksioma 5", formula: "∀ ū ∈ V, ∃ (−ū) : ū + (−ū) = 0̄", note: "Keberadaan invers penjumlahan" },
    { num: "Aksioma 6", formula: "k·ū ∈ V (k ∈ ℝ)", note: "Tertutup terhadap perkalian skalar" },
    { num: "Aksioma 7", formula: "k(ū + v̄) = kū + kv̄", note: "Distributif skalar atas penjumlahan vektor" },
    { num: "Aksioma 8", formula: "(k + l)ū = kū + lū", note: "Distributif vektor atas penjumlahan skalar" },
    { num: "Aksioma 9", formula: "k(lū) = l(kū) = (kl)ū", note: "Asosiatif perkalian skalar" },
    { num: "Aksioma 10", formula: "1 · ū = ū", note: "Identitas perkalian skalar" }
];

function createSubspaceRankController(ctx) {
    const { state, showError, resultOutput } = ctx;

function updateSubspaceBasisMeta() {
    const titleEl = document.getElementById("vs-sb-panel-title");
    const hintEl = document.getElementById("vs-sb-input-hint");
    if (state.sbTask === "null_space") {
        if (titleEl) titleEl.textContent = "Basis Ruang Solusi & Nulitas (SPL Homogen Ax = 0)";
        if (hintEl) hintEl.textContent = "Isi matriks koefisien SPL homogen Ax = 0 (ruas kanan otomatis = 0):";
    } else {
        if (titleEl) titleEl.textContent = "Basis Ruang Kolom, Ruang Baris & Rank";
        if (hintEl) hintEl.textContent = "Isi elemen matriks A (untuk mencari Basis Ruang Kolom, Basis Ruang Baris, dan Rank):";
    }
}

function renderSubspaceBasisInputs(customMat = null) {
    updateSubspaceBasisMeta();
    const host = document.getElementById("vs-sb-matrix-host");
    if (!host) return;
    const m = state.sbRows;
    const n = state.sbCols;

    const defaultMat =
        m === 3 && n === 4
            ? [
                  [-1, -2, -1, 1],
                  [1, 2, 3, -1],
                  [1, 2, 2, -1]
              ]
            : m === 4 && n === 4
              ? [
                    [2, 1, -2, -2],
                    [1, -1, 2, -1],
                    [-1, 2, -4, 1],
                    [3, 0, 0, -3]
                ]
              : Array.from({ length: m }, (_, r) => Array.from({ length: n }, (_, c) => (r === c ? 1 : r + c === 2 ? 2 : 0)));

    const mat = customMat && customMat.length === m && customMat[0].length === n ? customMat : defaultMat;

    let html = `<div class="vs-matrix-grid">`;
    for (let r = 0; r < m; r++) {
        html += `<div class="vs-matrix-row"><span class="vs-matrix-row-lbl">${state.sbTask === "null_space" ? `P${r + 1}` : `B${r + 1}`}</span>`;
        for (let c = 0; c < n; c++) {
            html += `<input type="text" id="vs-sb-cell-${r}-${c}" name="vs_sb_cell_${r}_${c}" class="vs-num-input vs-matrix-cell" data-r="${r}" data-c="${c}" value="${escapeHtml(mat[r][c])}" aria-label="Matriks baris ${r + 1} kolom ${c + 1}" autocomplete="off" spellcheck="false">`;
        }
        html += `</div>`;
    }
    html += `</div>`;
    host.innerHTML = html;
}

function renderSubspaceTestInputs() {
    const host = document.getElementById("vs-subtest-inputs-host");
    if (!host) return;

    if (state.subCase === "mat_zero_diag") {
        host.innerHTML = `
  <div class="vs-panel-sub">Contoh Hal. 8–9: Himpunan W berisi semua matriks 2×2 berbentuk <code>[[0, a₁], [a₂, 0]]</code>. Masukkan sembarang nilai uji:</div>
  <div class="vs-vectors-grid">
    <div class="vs-vector-box">
      <div class="vs-vector-box-title"><span>Matriks A ∈ W</span><span class="vs-vector-badge">Diagonal = 0</span></div>
      <div class="vs-comp-grid">
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-a1">a₁</label><input id="vs-st-a1" class="vs-num-input" value="3"></div>
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-a2">a₂</label><input id="vs-st-a2" class="vs-num-input" value="-2"></div>
      </div>
    </div>
    <div class="vs-vector-box">
      <div class="vs-vector-box-title"><span>Matriks B ∈ W</span><span class="vs-vector-badge">Diagonal = 0</span></div>
      <div class="vs-comp-grid">
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-b1">b₁</label><input id="vs-st-b1" class="vs-num-input" value="5"></div>
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-b2">b₂</label><input id="vs-st-b2" class="vs-num-input" value="4"></div>
      </div>
    </div>
    <div class="vs-vector-box">
      <div class="vs-vector-box-title"><span>Skalar Riil k</span><span class="vs-vector-badge">k ∈ ℝ</span></div>
      <div class="vs-comp-grid">
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-k">k</label><input id="vs-st-k" class="vs-num-input" value="2"></div>
      </div>
    </div>
  </div>
`;
    } else if (state.subCase === "mat_det_zero") {
        host.innerHTML = `
  <div class="vs-panel-sub">Contoh Hal. 10–11: Himpunan D berisi matriks 2×2 dengan <code>det = 0</code>. Ambil <code>A = [[a, b], [0, 0]]</code> dan <code>B = [[0, 0], [b, a]]</code> dengan <strong>a ≠ b</strong>:</div>
  <div class="vs-vectors-grid">
    <div class="vs-vector-box">
      <div class="vs-vector-box-title"><span>Parameter Penyusun A &amp; B</span><span class="vs-vector-badge">Pilih a ≠ b</span></div>
      <div class="vs-comp-grid">
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-a">a</label><input id="vs-st-a" class="vs-num-input" value="3"></div>
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-b">b</label><input id="vs-st-b" class="vs-num-input" value="1"></div>
      </div>
    </div>
  </div>
`;
    } else if (state.subCase === "plane_origin") {
        host.innerHTML = `
  <div class="vs-panel-sub">Himpunan bidang di R³ yang melalui titik asal: <code>px + qy + rz = 0</code>.</div>
  <div class="vs-vectors-grid">
    <div class="vs-vector-box">
      <div class="vs-vector-box-title"><span>Koefisien Bidang (px + qy + rz = 0)</span></div>
      <div class="vs-comp-grid">
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-p">p</label><input id="vs-st-p" class="vs-num-input" value="2"></div>
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-q">q</label><input id="vs-st-q" class="vs-num-input" value="-1"></div>
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-r">r</label><input id="vs-st-r" class="vs-num-input" value="3"></div>
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-k">skalar k</label><input id="vs-st-k" class="vs-num-input" value="4"></div>
      </div>
    </div>
  </div>
`;
    } else {
        host.innerHTML = `
  <div class="vs-panel-sub">Himpunan bidang di R³ yang tidak melalui titik asal: <code>px + qy + rz = d</code> (dengan <code>d ≠ 0</code>).</div>
  <div class="vs-vectors-grid">
    <div class="vs-vector-box">
      <div class="vs-vector-box-title"><span>Koefisien Bidang (px + qy + rz = d)</span></div>
      <div class="vs-comp-grid">
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-p">p</label><input id="vs-st-p" class="vs-num-input" value="1"></div>
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-q">q</label><input id="vs-st-q" class="vs-num-input" value="2"></div>
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-r">r</label><input id="vs-st-r" class="vs-num-input" value="-1"></div>
        <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-d">d (≠ 0)</label><input id="vs-st-d" class="vs-num-input" value="5"></div>
      </div>
    </div>
  </div>
`;
    }
}

function renderAxiomsReference() {
    const host = document.getElementById("vs-axioms-grid-host");
    if (!host) return;
    host.innerHTML = formatVectorOverbarsHtml(
        TEN_AXIOMS.map(
            (ax) => `
  <div class="vs-axiom-card">
    <span class="vs-axiom-num">${ax.num}</span>
    <span class="vs-axiom-formula">${ax.formula}</span>
    <span class="vs-axiom-note">${ax.note}</span>
  </div>
`
        ).join("")
    );
}

function runSubspaceBasis() {
    const host = document.getElementById("vs-sb-matrix-host");
    const check = readValidatedInputs(host);
    if (!check.ok) {
        showError(
            "Input Matriks Tidak Valid",
            "Pastikan seluruh sel matriks berisi bilangan bulat, desimal, atau pecahan yang valid."
        );
        return;
    }

    const m = state.sbRows;
    const n = state.sbCols;
    const rawMat = [];
    for (let r = 0; r < m; r++) {
        rawMat.push(check.values.slice(r * n, (r + 1) * n));
    }

    const task = state.sbTask === "null_space" ? "null_space" : "col_row_rank";
    const res = analyzeMatrixSubspaces(rawMat, task);

    const renderBasisCollection = (vecList, emptyMsg) => {
        if (!vecList || vecList.length === 0) {
            return `<span class="vs-metric-sub">${emptyMsg}</span>`;
        }
        const items = vecList
            .map((v, i) => `${i > 0 ? '<span class="vs-comma">,</span>' : ""}${renderColumnVectorHtml(v)}`)
            .join("");
        return `<div class="vs-basis-set"><span class="vs-brace">{</span>${items}<span class="vs-brace">}</span></div>`;
    };

    if (task === "null_space") {
        const varNames = n <= 4 ? ["p", "q", "r", "s"].slice(0, n) : Array.from({ length: n }, (_, i) => `x<sub>${i + 1}</sub>`);
        const varPlainNames = n <= 4 ? ["p", "q", "r", "s"].slice(0, n) : Array.from({ length: n }, (_, i) => `x${i + 1}`);
        const nullBasisHtml = renderBasisCollection(
            res.nullSpaceBasis.map((b) => b.vector),
            "Hanya solusi trivial x̄ = 0̄ (nulitas = 0)."
        );

        let parametricHtml = "";
        if (res.nullity === 0) {
            parametricHtml = `(${varPlainNames.join(", ")})ᵀ = 0̄ (solusi tunggal trivial)`;
        } else {
            const terms = res.nullSpaceBasis
                .map((item, idx) => `t<sub>${idx + 1}</sub>·${renderRowVectorHtml(item.vector)}ᵀ`)
                .join(" + ");
            parametricHtml = `(${varPlainNames.join(", ")})ᵀ = ${terms}`;
        }

        const homSplHtml = renderAlignedSplHtml(res.matA, varNames, Array(m).fill("0"));
        const nullDeriv = buildNullSpaceDerivationSteps(res.rrefA.rref, res.rrefA.pivotCols, n, varNames, "t", 1);
        const nullConclusionCard = renderStepCardHtml({
            badge: `Langkah ${nullDeriv.nextStepNum}`,
            title: "Tarik Basis Ruang Solusi & Nulitas",
            desc: "Ambil vektor-vektor pengali parameter sebagai basis ruang solusi SPL homogen Ax = 0:",
            bodyLines: [
                `Basis Ruang Solusi = ${nullBasisHtml}`,
                `Dimensi dari basis ruang solusi (= jumlah variabel bebas) dinamakan <span class="vec-formula-highlight">Nulitas = ${res.nullity}</span>.`
            ]
        });

        const sbVerdictHtml = `
  <div class="vs-verdict-card vs-verdict-card--success">
    <span class="vs-verdict-kicker">Hasil Basis Ruang Solusi SPL Homogen (${m}×${n})</span>
    <div class="vs-verdict-main">Nulitas = ${res.nullity}</div>
    <div class="vs-verdict-pills">
      <span class="vs-verdict-pill">${res.nullity === 0 ? "Solusi Tunggal Trivial" : `${res.nullity} Vektor Basis Ruang Solusi`}</span>
      <span class="vs-verdict-pill">Variabel Bebas: ${res.freeCols.length ? res.freeCols.map((c) => varNames[c]).join(", ") : "Tidak ada"}</span>
    </div>
  </div>
`;

        const sbMetricsHtml = `
  <div class="vs-metrics-grid">
    <div class="vs-metric-card vs-metric-card--emerald">
      <span class="vs-metric-label">Basis Ruang Solusi / Null Space (Nulitas = ${res.nullity})</span>
      <div class="vs-metric-val">${nullBasisHtml}</div>
      <span class="vs-metric-sub">Bentuk solusi parametrik: <code>${parametricHtml}</code></span>
    </div>
  </div>
`;

        resultOutput.innerHTML = renderAcademicStructureHtml({
            diketahuiTitle: `SPL Homogen (${m} Persamaan, ${n} Variabel)`,
            diketahuiRawHtml: `
              <div class="vec-formula-line">Diberikan SPL homogen dengan variabel (${varNames.join(", ")}):</div>
              ${homSplHtml}
              <div class="vec-formula-line">SPL ditulis dalam bentuk matriks augmented [ A | 0̄ ]:${renderMatrixTableHtml(res.augZero, { dividerAfterCol: n - 1 })}</div>
            `,
            ditanyaTitle: "Basis Ruang Solusi & Nulitas yang Dicari",
            ditanyaLines: [
                `a. Tentukan <strong>Basis Ruang Solusi</strong> dari SPL homogen di atas.`,
                `b. Tentukan nilai <strong>Nulitas</strong> (dimensi dari basis ruang solusi).`
            ],
            penyelesaianHtml: [
                renderSubphaseGroupHtml(
                    "Tahap 1",
                    "Operasi Baris Elementer (OBE) pada Matriks Augmented [ A | 0̄ ]",
                    `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefA.steps, {
                        dividerAfterCol: n - 1,
                        highlightFinalPivots: res.rrefA.pivotPositions
                    })}</div>`
                ),
                renderSubphaseGroupHtml(
                    "Tahap 2",
                    "Penarikan Basis Ruang Solusi & Nulitas",
                    `<div class="obe-steps-container">${nullDeriv.cards.join("")}${nullConclusionCard}</div>`
                )
            ].join(""),
            kesimpulanTitle: `Kesimpulan Basis Ruang Solusi & Nulitas`,
            kesimpulanLines: [
                `Dari hasil OBE pada SPL homogen tersebut diperoleh:`,
                `1. <strong>Basis Ruang Solusi</strong> = ${nullBasisHtml}`,
                `2. Jadi, <span class="vec-formula-highlight">Nulitas = ${res.nullity}</span> (terdapat ${res.nullity} vektor basis ruang solusi).`
            ],
            verdictHtml: sbVerdictHtml,
            extraSummaryHtml: sbMetricsHtml
        });
        return;
    }

    // Mode col_row_rank (Hal. 33-35): Basis Ruang Kolom, Basis Ruang Baris (OBE A^T), & Rank
    const colBasisHtml = renderBasisCollection(
        res.colSpaceBasis.map((b) => b.vector),
        "Hanya vektor nol {0̄} (dimensi 0)."
    );
    const rowBasisOrigHtml = renderBasisCollection(
        res.rowSpaceBasisFromOriginal.map((b) => b.vector),
        "Hanya vektor nol {0̄} (dimensi 0)."
    );

    const pivotColLabels = res.rrefA.pivotCols.map((c) => `Kolom ${c + 1}`).join(", ") || "Tidak ada";
    const pivotRowLabels = res.rrefAT.pivotCols.map((c) => `Baris ${c + 1}`).join(", ") || "Tidak ada";

    const colBasisDerivationCard = renderStepCardHtml({
        badge: "Penarikan Basis Kolom",
        title: "Ambil Kolom Asal A yang Bersesuaian dengan Kolom Satu Utama Hasil OBE",
        desc: "Perhatikan kolom-kolom pada matriks hasil OBE yang memiliki satu utama (disorot hijau), lalu ambil kolom yang bersesuaian pada matriks asal A:",
        bodyLines: [
            `Kolom yang memiliki satu utama pada hasil OBE: <strong>${pivotColLabels}</strong>.`,
            res.colSpaceBasis.length > 0
                ? `Basis ruang kolom matriks A → ${res.colSpaceBasis
                      .map((b) => `Kolom ${b.colIndex + 1} = ${renderColumnVectorHtml(b.vector)}`)
                      .join(" , ")}`
                : `Karena tidak ada satu utama, basis ruang kolom hanya {0̄}.`
        ]
    });

    const rowBasisDerivationCard = renderStepCardHtml({
        badge: "Penarikan Basis Baris & Rank",
        title: "Ambil Baris Asal A yang Bersesuaian dengan Kolom Satu Utama OBE(Aᵀ)",
        desc: "Kolom-kolom pada hasil OBE(Aᵀ) yang memiliki satu utama bersesuaian dengan baris matriks asal A:",
        bodyLines: [
            `Kolom yang memiliki satu utama pada hasil OBE(Aᵀ): <strong>${res.rrefAT.pivotCols.map((c) => `Kolom ${c + 1}`).join(", ") || "Tidak ada"}</strong>.`,
            res.rowSpaceBasisFromOriginal.length > 0
                ? `Basis ruang baris matriks A → ${res.rowSpaceBasisFromOriginal
                      .map((b) => `Baris ${b.rowIndex + 1} = ${renderColumnVectorHtml(b.vector)}`)
                      .join(" , ")}`
                : `Basis ruang baris hanya {0̄}.`,
            `Dimensi basis ruang baris = dimensi basis ruang kolom dinamakan <span class="vec-formula-highlight">Rank(A) = ${res.rank}</span>.`
        ]
    });

    const sbVerdictHtml = `
<div class="vs-verdict-card vs-verdict-card--success">
  <span class="vs-verdict-kicker">Hasil Basis Ruang Kolom, Ruang Baris &amp; Rank Matriks A (${m}×${n})</span>
  <div class="vs-verdict-main">Rank(A) = ${res.rank}</div>
  <div class="vs-verdict-pills">
    <span class="vs-verdict-pill">Kolom Satu Utama A: ${pivotColLabels}</span>
    <span class="vs-verdict-pill">Baris Basis A: ${pivotRowLabels}</span>
    <span class="vs-verdict-pill">dim(Ruang Baris) = dim(Ruang Kolom) = ${res.rank}</span>
  </div>
</div>
      `;

    const sbMetricsHtml = `
<div class="vs-metrics-grid">
  <div class="vs-metric-card vs-metric-card--highlight">
    <span class="vs-metric-label">Basis Ruang Kolom (dim = ${res.rank})</span>
    <div class="vs-metric-val">${colBasisHtml}</div>
    <span class="vs-metric-sub">Diambil dari kolom asal matriks A yang bersesuaian dengan kolom ber-1 utama pada hasil OBE (${pivotColLabels}).</span>
  </div>

  <div class="vs-metric-card vs-metric-card--highlight">
    <span class="vs-metric-label">Basis Ruang Baris (dim = ${res.rank})</span>
    <div class="vs-metric-val">${rowBasisOrigHtml}</div>
    <span class="vs-metric-sub">Diperoleh dengan mentransposkan A menjadi Aᵀ, melakukan OBE pada Aᵀ, lalu mengambil baris asal A yang bersesuaian (${pivotRowLabels}).</span>
  </div>
</div>
      `;

    resultOutput.innerHTML = renderAcademicStructureHtml({
        diketahuiTitle: `Matriks A (${m}×${n})`,
        diketahuiRawHtml: `
          <div class="vec-formula-line">Diberikan matriks A berukuran <strong>${m} × ${n}</strong>:${renderMatrixTableHtml(res.matA)}</div>
        `,
        ditanyaTitle: "Basis Ruang Kolom, Basis Ruang Baris & Rank",
        ditanyaLines: [
            `a. Tentukan <strong>Basis Ruang Kolom</strong> matriks A.`,
            `b. Tentukan <strong>Basis Ruang Baris</strong> matriks A (melalui OBE pada Aᵀ).`,
            `c. Tentukan nilai <strong>Rank</strong> matriks A.`
        ],
        penyelesaianHtml: [
            renderSubphaseGroupHtml(
                "Bagian A",
                "Langkah OBE pada Matriks A & Penentuan Basis Ruang Kolom",
                `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefA.steps, {
                    highlightFinalPivots: res.rrefA.pivotPositions
                })}${colBasisDerivationCard}</div>`
            ),
            renderSubphaseGroupHtml(
                "Bagian B",
                "Langkah OBE pada Transpose Aᵀ, Penentuan Basis Ruang Baris & Rank",
                `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefAT.steps, {
                    highlightFinalPivots: res.rrefAT.pivotPositions
                })}${rowBasisDerivationCard}</div>`
            )
        ].join(""),
        kesimpulanTitle: `Kesimpulan Basis Ruang Kolom, Ruang Baris & Rank (${m}×${n})`,
        kesimpulanLines: [
            `Dari hasil OBE pada matriks A dan Aᵀ berukuran ${m} × ${n} diperoleh:`,
            `1. <strong>Basis Ruang Kolom</strong> = ${colBasisHtml}`,
            `2. <strong>Basis Ruang Baris</strong> = ${rowBasisOrigHtml}`,
            `3. Jadi, <span class="vec-formula-highlight">Rank(A) = ${res.rank}</span>.`
        ],
        verdictHtml: sbVerdictHtml,
        extraSummaryHtml: sbMetricsHtml
    });
}

function runSubspaceTest() {
    const host = document.getElementById("vs-subtest-inputs-host");
    const check = readValidatedInputs(host);
    if (!check.ok) {
        showError("Parameter Uji Tidak Valid", "Pastikan seluruh nilai parameter berisi angka atau pecahan valid.");
        return;
    }

    const getVal = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : "0";
    };

    const params = {
        a1: getVal("vs-st-a1"),
        a2: getVal("vs-st-a2"),
        b1: getVal("vs-st-b1"),
        b2: getVal("vs-st-b2"),
        a: getVal("vs-st-a"),
        b: getVal("vs-st-b"),
        p: getVal("vs-st-p"),
        q: getVal("vs-st-q"),
        r: getVal("vs-st-r"),
        d: getVal("vs-st-d"),
        k: getVal("vs-st-k")
    };

    if (state.subCase === "plane_offset" && toFracSafe(params.d).isZero()) {
        showError(
            "Nilai d Harus Tidak Nol",
            "Untuk kasus bidang tidak melalui titik asal (px + qy + rz = d), masukkan nilai d ≠ 0. Untuk d = 0, pilih kasus Bidang R³ Melalui (0,0,0)."
        );
        return;
    }

    const res = evaluateSubspaceCase(state.subCase, params);

    // Uji secara berurutan 1 -> 4; berhenti di syarat pertama yang gagal
    const activeChecks = [];
    for (const chk of res.checks) {
        activeChecks.push(chk);
        if (!chk.passed) break;
    }

    const cardsHtml = activeChecks
        .map(
            (chk) => `
  <div class="vs-check-item ${chk.passed ? "vs-check-item--pass" : "vs-check-item--fail"}">
    <div class="vs-check-head">
      <span class="vs-check-title">${chk.num}: ${chk.name}</span>
      <span class="vs-status-chip ${chk.passed ? "vs-status-chip--pass" : "vs-status-chip--fail"}">${chk.passed ? "Terpenuhi" : "Gagal"}</span>
    </div>
    <div class="vs-check-math">${chk.mathHtml}</div>
    <div class="vs-check-desc">${chk.desc}</div>
  </div>
`
        )
        .join("");

    const orderedStepsHtml = activeChecks
        .map((chk, idx) =>
            renderStepCardHtml({
                badge: `Langkah ${idx + 1}`,
                title: `${chk.num}: ${chk.name} — ${chk.passed ? "✓ Terpenuhi" : "✕ Gagal"}`,
                desc: chk.desc,
                bodyLines: chk.steps || [chk.mathHtml]
            })
        )
        .join("");

    const subVerdictHtml = `
<div class="vs-verdict-card ${res.isSubspace ? "vs-verdict-card--success" : "vs-verdict-card--danger"}">
  <span class="vs-verdict-kicker">Hasil Pemeriksaan 4 Syarat Subruang</span>
  <div class="vs-verdict-main">${res.title}</div>
  <div class="vs-verdict-pills">
    <span class="vs-verdict-pill">${res.subtitle}</span>
  </div>
</div>
      `;

    const subSummaryHtml = `
${res.note ? `<div class="vs-rank-theorem-bar">${escapeHtml(res.note)}</div>` : ""}
<div class="vs-check-grid">${cardsHtml}</div>
      `;

    resultOutput.innerHTML = renderAcademicStructureHtml({
        diketahuiTitle: "Himpunan & Ruang Vektor Induk yang Diuji",
        diketahuiLines: res.diketahuiLines || [res.subtitle],
        ditanyaTitle: "Pengujian 4 Syarat Subruang (Subspace)",
        ditanyaLines: res.ditanyaLines || ["Periksa apakah himpunan tersebut merupakan subruang."],
        penyelesaianHtml: `<div class="obe-steps-container">${orderedStepsHtml}</div>`,
        kesimpulanTitle: "Kesimpulan Pembuktian Subruang",
        kesimpulanLines: res.kesimpulanLines || [res.title],
        verdictHtml: subVerdictHtml,
        extraSummaryHtml: subSummaryHtml
    });
}

    return {
        updateSubspaceBasisMeta,
        renderSubspaceBasisInputs,
        renderSubspaceTestInputs,
        renderAxiomsReference,
        runSubspaceBasis,
        runSubspaceTest
    };
}

export { analyzeMatrixSubspaces, evaluateSubspaceCase, TEN_AXIOMS, createSubspaceRankController };
