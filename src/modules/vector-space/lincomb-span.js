/**
 * VECTOR-SPACE/LINCOMB-SPAN.JS - Sub-modul Kombinasi Linear, Membangun (Span) & Bebas Linear
 */

import {
    Frac,
    toFracSafe,
    escapeHtml,
    formatVectorOverbarsHtml,
    formatLinearExprFromCoeffs,
    renderAlignedSplHtml,
    renderStepCardHtml,
    renderSubphaseGroupHtml,
    renderAcademicStructureHtml,
    renderColumnVectorHtml,
    renderRowVectorHtml,
    renderSmallMatrix2x2Html,
    renderMatrixTableHtml,
    renderObeStepsHtml,
    getLinCombVectorLabels,
    normalizeIntScalars,
    computeRREF,
    computeDeterminantWithSteps,
    extractNullSpaceBasis,
    readValidatedInputs
} from "./shared.js";

function analyzeLinearCombination(rawVectors, rawTarget) {
    const numVecs = rawVectors.length;
    const dim = rawTarget.length;
    const vectors = rawVectors.map((vec) => vec.map(toFracSafe));
    const target = rawTarget.map(toFracSafe);

    // Matriks augmented [ v1 v2 ... vk | w ]
    const aug = [];
    for (let r = 0; r < dim; r++) {
        const row = [];
        for (let c = 0; c < numVecs; c++) {
            row.push(vectors[c][r]);
        }
        row.push(target[r]);
        aug.push(row);
    }

    const augColsLabel = numVecs === 2 ? "ū  v̄" : `v̄<sub>1</sub> … v̄<sub>${numVecs}</sub>`;
    const rrefRes = computeRREF(aug, numVecs, {
        initialTitle: `Matriks Augmented [ ${augColsLabel} | c̄ ]`,
        initialDesc:
            numVecs === 2
                ? "Susun vektor ū dan v̄ sebagai kolom matriks koefisien dan vektor target c̄ di sisi kanan:"
                : "Susun vektor-vektor pembentuk v̄₁, …, v̄ₖ sebagai kolom matriks koefisien dan vektor target c̄ di sisi kanan:"
    });

    let inconsistentRow = -1;
    for (let r = 0; r < dim; r++) {
        let allZeroLeft = true;
        for (let c = 0; c < numVecs; c++) {
            if (!rrefRes.rref[r][c].isZero()) {
                allZeroLeft = false;
                break;
            }
        }
        if (allZeroLeft && !rrefRes.rref[r][numVecs].isZero()) {
            inconsistentRow = r;
            break;
        }
    }

    const isLinearComb = inconsistentRow === -1;
    const isZeroTarget = target.every((val) => val.isZero());
    const hasUniqueSolution = isLinearComb && rrefRes.pivotCols.length === numVecs;
    let scalars = null;

    if (isLinearComb) {
        scalars = Array.from({ length: numVecs }, () => new Frac(0, 1));
        rrefRes.pivotCols.forEach((pCol, pRow) => {
            scalars[pCol] = rrefRes.rref[pRow][numVecs];
        });
    }

    return {
        dim,
        numVecs,
        vectors,
        target,
        isZeroTarget,
        isLinearComb,
        hasUniqueSolution,
        inconsistentRow,
        scalars,
        rrefRes
    };
}

/**
 * Mode 2B (Hal. 19): Cari bentuk/relasi kombinasi linear dari himpunan vektor (k₁ā + k₂b̄ + k₃c̄ = 0̄)
 */
function analyzeLinearCombinationRelation(rawVectors) {
    const numVecs = rawVectors.length;
    const dim = rawVectors[0].length;
    const vectors = rawVectors.map((vec) => vec.map(toFracSafe));

    const aug = [];
    for (let r = 0; r < dim; r++) {
        const row = [];
        for (let c = 0; c < numVecs; c++) {
            row.push(vectors[c][r]);
        }
        row.push(new Frac(0, 1));
        aug.push(row);
    }

    const augColsLabel = numVecs === 2 ? "ū  v̄" : numVecs === 3 ? "ā  b̄  c̄" : `v̄<sub>1</sub> … v̄<sub>${numVecs}</sub>`;
    const rrefRes = computeRREF(aug, numVecs, {
        initialTitle: `Matriks Augmented [ ${augColsLabel} | 0̄ ]`,
        initialDesc: "Susun himpunan vektor sebagai kolom matriks koefisien SPL homogen dengan ruas kanan 0̄:"
    });

    const nullRes = extractNullSpaceBasis(rrefRes.rref, rrefRes.pivotCols, numVecs);
    const hasRelation = nullRes.basis.length > 0;
    let intScalars = null;
    let isolatedIdx = -1;
    let isolatedCoeffs = null;

    if (hasRelation) {
        intScalars = normalizeIntScalars(nullRes.basis[0].vector);
        for (let i = numVecs - 1; i >= 0; i--) {
            if (!intScalars[i].isZero()) {
                isolatedIdx = i;
                break;
            }
        }
        if (isolatedIdx >= 0) {
            const denom = intScalars[isolatedIdx];
            isolatedCoeffs = intScalars.map((sc, idx) => (idx === isolatedIdx ? new Frac(0, 1) : sc.mul(new Frac(-1, 1)).div(denom)));
        }
    }

    return {
        dim,
        numVecs,
        vectors,
        hasRelation,
        nullRes,
        intScalars,
        isolatedIdx,
        isolatedCoeffs,
        rrefRes
    };
}

/**
 * Mode 3: Uji Membangun (Span), Bebas Linear, dan Basis (untuk R^n maupun M2x2)
 */
function analyzeSpanAndIndependence(rawVectors, options = {}) {
    const { isMatrix2x2 = false } = options;
    const numVecs = rawVectors.length;
    const dim = rawVectors[0].length;
    const vectors = rawVectors.map((vec) => vec.map(toFracSafe));

    // Matriks koefisien A berukuran dim x numVecs (kolom = vektor)
    const matA = [];
    for (let r = 0; r < dim; r++) {
        const row = [];
        for (let c = 0; c < numVecs; c++) {
            row.push(vectors[c][r]);
        }
        matA.push(row);
    }

    const varLabels = isMatrix2x2 ? ["a", "b", "c", "d"] : Array.from({ length: dim }, (_, i) => `u<sub>${i + 1}</sub>`);

    const rrefRes = computeRREF(matA, numVecs, {
        trackSymbolic: true,
        initialTitle: isMatrix2x2
            ? "Matriks Koefisien SPL dari Himpunan Matriks M₂ₓ₂"
            : `Matriks Koefisien SPL [ v̄<sub>1</sub> … v̄<sub>${numVecs}</sub> | ū ]`,
        initialDesc: isMatrix2x2
            ? "Menyamakan setiap unsur matriks kombinasi linear dengan matriks sembarang [a, b; c, d]:"
            : `Ambil vektor sembarang ū = (${varLabels.join(", ")})ᵀ di R${dim === 2 ? "²" : dim === 3 ? "³" : "⁴"} dan susun ke dalam bentuk matriks:`
    });

    const isIndependent = rrefRes.rank === numVecs;
    const spansSpace = rrefRes.rank === dim;
    const isBasis = isIndependent && spansSpace;
    const detRes = dim === numVecs ? computeDeterminantWithSteps(matA) : null;
    const detVal = detRes ? detRes.det : null;

    // Kumpulkan syarat konsistensi jika tidak membangun
    const spanConstraints = [];
    if (!spansSpace && rrefRes.symBlock) {
        for (let r = 0; r < dim; r++) {
            let allZeroLeft = true;
            for (let c = 0; c < numVecs; c++) {
                if (!rrefRes.rref[r][c].isZero()) {
                    allZeroLeft = false;
                    break;
                }
            }
            if (allZeroLeft) {
                const expr = formatLinearExprFromCoeffs(rrefRes.symBlock[r], varLabels);
                if (expr !== "0") {
                    spanConstraints.push(`${expr} = 0`);
                }
            }
        }
    }

    // Kumpulkan relasi ketergantungan linear jika bergantung linear
    const nullRes = extractNullSpaceBasis(rrefRes.rref, rrefRes.pivotCols, numVecs);

    return {
        dim,
        numVecs,
        isMatrix2x2,
        vectors,
        matA,
        varLabels,
        rrefRes,
        isIndependent,
        spansSpace,
        isBasis,
        detVal,
        detRes,
        spanConstraints,
        nullRes
    };
}

const SI_PANEL_META = {
    span: {
        title: "Uji Membangun (Span)",
        sub: "Menguji apakah himpunan S = { v̄₁, v̄₂, … } membangun ruang vektor menggunakan vektor sembarang <strong>ū</strong> dan OBE simbolik (hal. 20–22)."
    },
    indep: {
        title: "Uji Bebas Linear &amp; Bergantung Linear",
        sub: "Menguji apakah himpunan vektor saling bebas linear atau bergantung linear melalui SPL homogen k₁v̄₁ + … = 0̄ dan OBE (hal. 23–28)."
    }
};

function createLinCombSpanController(ctx) {
    const { state, showError, resultOutput } = ctx;

function renderLinCombInputs(vecs = null, target = null) {
    const host = document.getElementById("vs-lc-inputs-host");
    if (!host) return;
    const n = state.lcDim;
    const k = state.lcCount;
    const isRelation = state.lcTask === "relation";

    const defVecs =
        isRelation && n === 3
            ? [
                  [2, 8, -1],
                  [2, 0, 1],
                  [2, 4, 0],
                  [1, 0, 0]
              ]
            : [
                  n === 3 ? [2, 4, 0] : Array.from({ length: n }, (_, i) => i + 1),
                  n === 3 ? [1, -1, 3] : Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 1 : -1)),
                  n === 3 ? [2, 4, 0] : Array.from({ length: n }, (_, i) => i + 2),
                  Array.from({ length: n }, (_, i) => (i === 0 ? 1 : 0))
              ];
    const defTarget = n === 3 ? [4, 2, 6] : Array.from({ length: n }, (_, i) => 2 * (i + 1));

    const vLabels = getLinCombVectorLabels(k, state.lcTask);
    let html = "";
    for (let vi = 0; vi < k; vi++) {
        const arr = vecs && vecs[vi] && vecs[vi].length === n ? vecs[vi] : defVecs[vi];
        const compSymbol = k === 2 ? (vi === 0 ? "u" : "v") : isRelation && k === 3 ? ["a", "b", "c"][vi] : null;
        html += `
  <div class="vs-vector-box">
    <div class="vs-vector-box-title">
      <span>Vektor ${vLabels[vi]}</span>
      <span class="vs-vector-badge">${isRelation ? "Himpunan" : "Pembentuk"}</span>
    </div>
    <div class="vs-comp-grid">
      ${arr
          .map(
              (val, idx) => `
        <div class="vs-comp-field">
          <label class="vs-comp-label" for="vs-lc-v-${vi}-${idx}">${compSymbol ? `${compSymbol}<sub>${idx + 1}</sub>` : `komp ${idx + 1}`}</label>
          <input type="text" id="vs-lc-v-${vi}-${idx}" data-vec="${vi}" class="vs-num-input" value="${escapeHtml(val)}" autocomplete="off" spellcheck="false">
        </div>
      `
          )
          .join("")}
    </div>
  </div>
`;
    }

    if (!isRelation) {
        const tArr = target && target.length === n ? target : defTarget;
        html += `
<div class="vs-vector-box vs-vector-box--target">
  <div class="vs-vector-box-title">
    <span>Vektor Target c̄</span>
    <span class="vs-vector-badge">Diperiksa</span>
  </div>
  <div class="vs-comp-grid">
    ${tArr
        .map(
            (val, idx) => `
      <div class="vs-comp-field">
        <label class="vs-comp-label" for="vs-lc-t-${idx}">c<sub>${idx + 1}</sub></label>
        <input type="text" id="vs-lc-t-${idx}" data-target="1" class="vs-num-input" value="${escapeHtml(val)}" autocomplete="off" spellcheck="false">
      </div>
    `
        )
        .join("")}
  </div>
</div>
      `;
    }

    host.innerHTML = formatVectorOverbarsHtml(html);
}

function renderSpanIndepInputs(customData = null) {
    const host = document.getElementById("vs-si-inputs-host");
    const rnControls = document.getElementById("vs-si-rn-controls");
    if (!host) return;

    if (state.siSpace === "m22") {
        if (rnControls) rnControls.classList.add("hidden");
        const itemPrefix = state.siSetName === "H" ? "H" : "M";
        const defaultMats =
            state.siSetName === "H"
                ? [
                      [1, 2, 1, 1],
                      [1, 0, 0, 1],
                      [0, 0, 0, 1],
                      [0, 2, 1, 3]
                  ]
                : [
                      [3, 6, 3, -6],
                      [0, -1, -1, 0],
                      [0, -8, -12, -4],
                      [1, 0, -1, 2]
                  ];
        const mats = customData || defaultMats;
        host.className = "vs-mat2-grid-wrap";
        host.innerHTML = mats
            .map(
                (mVals, mi) => `
  <div class="vs-vector-box">
    <div class="vs-vector-box-title">
      <span>Matriks ${itemPrefix}<sub>${mi + 1}</sub></span>
      <span class="vs-vector-badge">2×2</span>
    </div>
    <div class="vs-mat2-cells">
      ${["(1,1)", "(1,2)", "(2,1)", "(2,2)"]
          .map(
              (lbl, ci) => `
        <div class="vs-comp-field">
          <label class="vs-comp-label" for="vs-si-m-${mi}-${ci}">a${lbl}</label>
          <input type="text" id="vs-si-m-${mi}-${ci}" data-vec="${mi}" class="vs-num-input" value="${escapeHtml(mVals[ci])}" autocomplete="off" spellcheck="false">
        </div>
      `
          )
          .join("")}
    </div>
  </div>
`
            )
            .join("");
        return;
    }

    if (rnControls) rnControls.classList.remove("hidden");
    host.className = "vs-vectors-grid";
    const n = state.siDim;
    const k = state.siCount;

    const defaults = [
        n === 3 ? [1, 1, 2] : n === 4 ? [2, 3, -1, 3] : [1, 2],
        n === 3 ? [1, 0, 1] : n === 4 ? [4, 6, -2, 6] : [3, 1],
        n === 3 ? [2, 1, 3] : n === 4 ? [1, 0, 1, 0] : [2, -1],
        Array.from({ length: n }, (_, i) => (i === n - 1 ? 1 : 0))
    ];

    let html = "";
    for (let vi = 0; vi < k; vi++) {
        const arr = customData && customData[vi] && customData[vi].length === n ? customData[vi] : defaults[vi];
        html += `
  <div class="vs-vector-box">
    <div class="vs-vector-box-title">
      <span>Vektor v̄<sub>${vi + 1}</sub></span>
      <span class="vs-vector-badge">R${n}</span>
    </div>
    <div class="vs-comp-grid">
      ${arr
          .map(
              (val, idx) => `
        <div class="vs-comp-field">
          <label class="vs-comp-label" for="vs-si-v-${vi}-${idx}">x<sub>${idx + 1}</sub></label>
          <input type="text" id="vs-si-v-${vi}-${idx}" data-vec="${vi}" class="vs-num-input" value="${escapeHtml(val)}" autocomplete="off" spellcheck="false">
        </div>
      `
          )
          .join("")}
    </div>
  </div>
`;
    }
    host.innerHTML = formatVectorOverbarsHtml(html);
}

function runLinCombRelation(vecs, n, k) {
    const res = analyzeLinearCombinationRelation(vecs);
    const kLabels = Array.from({ length: k }, (_, i) => `k<sub>${i + 1}</sub>`);
    const vLabels = getLinCombVectorLabels(k, "relation");
    const sumVecExpr = Array.from({ length: k }, (_, i) => `k<sub>${i + 1}</sub>${vLabels[i]}`).join(" + ");
    const colSumExpr = res.vectors.map((vec, i) => `k<sub>${i + 1}</sub>${renderColumnVectorHtml(vec)}`).join(" + ");
    const zeroColHtml = renderColumnVectorHtml(Array.from({ length: n }, () => new Frac(0, 1)));
    const coeffMat = Array.from({ length: n }, (_, r) => res.vectors.map((v) => v[r]));
    const augHeaderLabel = k === 2 ? "ū  v̄" : k === 3 ? "ā  b̄  c̄" : `v̄<sub>1</sub> … v̄<sub>${k}</sub>`;

    const setupStepsHtml = [
        renderStepCardHtml({
            badge: "Tahap 1A",
            title: "Susun Persamaan Kombinasi Linear",
            desc: `Nyatakan hubungan kombinasi linear dari ${vLabels.join(", ")} dengan skalar k₁, …, k<sub>${k}</sub> sama dengan vektor nol (0̄):`,
            bodyLines: [`${sumVecExpr} = 0̄`, `${colSumExpr} = ${zeroColHtml}`]
        }),
        renderStepCardHtml({
            badge: "Tahap 1B",
            title: "Ubah ke Sistem Persamaan Linear (SPL) & Bentuk Matriks",
            desc: `Samakan setiap komponen baris ke-1 hingga ke-${n} untuk memperoleh SPL homogen:`,
            rawBodyHtml: `
              ${renderAlignedSplHtml(coeffMat, kLabels, Array(n).fill("0"))}
              <div class="vec-formula-line">Bentuk matriks A·k̄ = 0̄:</div>
              <div class="vec-matrix-eq-row">
                ${renderMatrixTableHtml(coeffMat, { inline: true })}
                <span class="vec-eq-op" aria-hidden="true">·</span>
                ${renderColumnVectorHtml(kLabels)}
                <span class="vec-eq-op">=</span>
                ${zeroColHtml}
              </div>
            `
        })
    ].join("");

    let verdictHtml = "";
    let kesimpulanLines = [];

    if (res.hasRelation && res.isolatedIdx >= 0) {
        const homRelExpr = formatLinearExprFromCoeffs(res.intScalars, vLabels);
        const isolatedVecLabel = vLabels[res.isolatedIdx];
        const isolatedExpr = formatLinearExprFromCoeffs(res.isolatedCoeffs, vLabels);

        kesimpulanLines = [
            `Dari hasil OBE terdapat variabel bebas sehingga diperoleh hubungan ${homRelExpr} = 0̄.`,
            `Jadi, bentuk kombinasi linearnya adalah <span class="vec-formula-highlight">${isolatedVecLabel} = ${isolatedExpr}</span>.`
        ];

        verdictHtml = `
  <div class="vs-verdict-card vs-verdict-card--success">
    <span class="vs-verdict-kicker">Bentuk Kombinasi Linear (R<sup>${n}</sup>)</span>
    <div class="vs-verdict-main">${isolatedVecLabel} = ${isolatedExpr}</div>
    <div class="vs-verdict-pills">
      <span class="vs-verdict-pill">${homRelExpr} = 0̄</span>
      <span class="vs-verdict-pill">Solusi Non-Trivial (Terdapat Variabel Bebas)</span>
    </div>
  </div>
`;
    } else {
        kesimpulanLines = [
            `Dari hasil OBE diperoleh solusi tunggal, yaitu ${kLabels.map((kl) => `${kl} = 0`).join(", ")}, sehingga vektor-vektor tersebut saling bebas linear.`,
            `Jadi, <span class="vec-formula-highlight vec-formula-highlight--danger">tidak ada bentuk kombinasi linear</span> di antara ${vLabels.join(", ")}.`
        ];

        verdictHtml = `
  <div class="vs-verdict-card vs-verdict-card--warning">
    <span class="vs-verdict-kicker">Bentuk Kombinasi Linear (R<sup>${n}</sup>)</span>
    <div class="vs-verdict-main">Hanya Solusi Trivial (k₁ = … = 0) — Saling Bebas Linear</div>
    <div class="vs-verdict-pills">
      <span class="vs-verdict-pill">Tidak Ada Relasi Nontrivial</span>
    </div>
  </div>
`;
    }

    const diketahuiVecLines = res.vectors.map((vec, i) => `Vektor ${vLabels[i]} = <strong>${renderRowVectorHtml(vec)}</strong>`);

    resultOutput.innerHTML = renderAcademicStructureHtml({
        diketahuiTitle: `Himpunan ${k} Vektor di R<sup>${n}</sup>`,
        diketahuiLines: [`Ruang vektor: <strong>R<sup>${n}</sup></strong>`, ...diketahuiVecLines],
        ditanyaTitle: "Bentuk Kombinasi Linear",
        ditanyaLines: [`Tentukan bentuk kombinasi linear dari vektor <strong>${vLabels.join(", ")}</strong>.`],
        penyelesaianHtml: [
            renderSubphaseGroupHtml(
                "Tahap 1",
                "Penyusunan Persamaan Kombinasi Linear & SPL Homogen",
                `<div class="obe-steps-container">${setupStepsHtml}</div>`
            ),
            renderSubphaseGroupHtml(
                "Tahap 2",
                `Operasi Baris Elementer (OBE) pada Matriks Augmented [ ${augHeaderLabel} | 0̄ ]`,
                `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefRes.steps, {
                    dividerAfterCol: k - 1,
                    highlightFinalPivots: res.rrefRes.pivotPositions
                })}</div>`
            )
        ].join(""),
        kesimpulanTitle: "Kesimpulan Bentuk Kombinasi Linear",
        kesimpulanLines,
        verdictHtml
    });
}

function runLinComb() {
    const host = document.getElementById("vs-lc-inputs-host");
    const check = readValidatedInputs(host);
    if (!check.ok) {
        showError("Input Vektor Tidak Valid", "Pastikan seluruh elemen vektor terisi dengan angka atau pecahan yang valid.");
        return;
    }

    const n = state.lcDim;
    const k = state.lcCount;
    const vecs = [];
    for (let vi = 0; vi < k; vi++) {
        vecs.push(check.values.slice(vi * n, (vi + 1) * n));
    }
    if (state.lcTask === "relation") {
        runLinCombRelation(vecs, n, k);
        return;
    }
    const target = check.values.slice(k * n, (k + 1) * n);
    const res = analyzeLinearCombination(vecs, target);

    const kLabels = Array.from({ length: k }, (_, i) => `k<sub>${i + 1}</sub>`);
    const vLabels = getLinCombVectorLabels(k);
    const sumVecExpr = Array.from({ length: k }, (_, i) => `k<sub>${i + 1}</sub>${vLabels[i]}`).join(" + ");
    const colSumExpr = res.vectors.map((vec, i) => `k<sub>${i + 1}</sub>${renderColumnVectorHtml(vec)}`).join(" + ");
    const targetColHtml = renderColumnVectorHtml(res.target);
    const splRhsList = res.target.map((t) => t.toMathDisplayHtml());
    const coeffMat = Array.from({ length: n }, (_, r) => res.vectors.map((v) => v[r]));

    const setupStepsHtml = [
        renderStepCardHtml({
            badge: "Tahap 1A",
            title: "Susun Persamaan Kombinasi Linear",
            desc: `Nyatakan vektor target c̄ sebagai kombinasi linear dari ${k === 2 ? "vektor ū dan v̄" : `${k} vektor pembentuk v̄<sub>1</sub>, …, v̄<sub>${k}</sub>`} dengan skalar k₁, …, k<sub>${k}</sub>:`,
            bodyLines: [`${sumVecExpr} = c̄`, `${colSumExpr} = ${targetColHtml}`]
        }),
        renderStepCardHtml({
            badge: "Tahap 1B",
            title: "Ubah ke Sistem Persamaan Linear (SPL) & Bentuk Matriks",
            desc: "Samakan setiap komponen baris ke-1 hingga ke-" + n + " untuk memperoleh SPL:",
            rawBodyHtml: `
              ${renderAlignedSplHtml(coeffMat, kLabels, splRhsList)}
              <div class="vec-formula-line">Bentuk matriks A·k̄ = c̄:</div>
              <div class="vec-matrix-eq-row">
                ${renderMatrixTableHtml(coeffMat, { inline: true })}
                <span class="vec-eq-op" aria-hidden="true">·</span>
                ${renderColumnVectorHtml(kLabels)}
                <span class="vec-eq-op">=</span>
                ${targetColHtml}
              </div>
            `
        })
    ].join("");

    let verdictHtml = "";
    let kesimpulanLines = [];

    if (res.isLinearComb) {
        const combExpr = formatLinearExprFromCoeffs(res.scalars, vLabels);
        const scalarPills = res.scalars
            .map((s, i) => `<span class="vs-verdict-pill">k<sub>${i + 1}</sub> = ${s.toMathDisplayHtml()}</span>`)
            .join("");
        const scalarAssignments = res.scalars.map((s, i) => `k<sub>${i + 1}</sub> = <strong>${s.toMathDisplayHtml()}</strong>`);

        kesimpulanLines = [
            `Dari hasil OBE diperoleh ${scalarAssignments.join(", ")}, sehingga SPL konsisten.`,
            `Jadi, <strong>c̄ merupakan kombinasi linear</strong> dari ${vLabels.join(", ")} dengan bentuk <span class="vec-formula-highlight">c̄ = ${combExpr}</span>.`
        ];

        verdictHtml = `
  <div class="vs-verdict-card vs-verdict-card--success">
    <span class="vs-verdict-kicker">Hasil Uji Kombinasi Linear (R<sup>${n}</sup>)</span>
    <div class="vs-verdict-main">c̄ Merupakan Kombinasi Linear → c̄ = ${combExpr}</div>
    <div class="vs-verdict-pills">
      ${scalarPills}
      <span class="vs-verdict-pill">${res.hasUniqueSolution ? "Solusi Tunggal" : "Solusi Tak Hingga (Contoh Khusus)"}</span>
    </div>
  </div>
`;
    } else {
        const badRhs = res.rrefRes.rref[res.inconsistentRow][k].toMathDisplayHtml();

        kesimpulanLines = [
            `Pada baris ke-${res.inconsistentRow + 1} hasil OBE didapat <strong>0 = ${badRhs}</strong> (kontradiksi, tidak ada nilai ${kLabels.join(", ")} yang memenuhi).`,
            `Jadi, <span class="vec-formula-highlight vec-formula-highlight--danger">c̄ bukan merupakan kombinasi linear dari ${vLabels.join(", ")}</span>.`
        ];

        verdictHtml = `
  <div class="vs-verdict-card vs-verdict-card--danger">
    <span class="vs-verdict-kicker">Hasil Uji Kombinasi Linear (R<sup>${n}</sup>)</span>
    <div class="vs-verdict-main">c̄ Bukan Kombinasi Linear dari ${vLabels.join(", ")}</div>
    <div class="vs-verdict-pills">
      <span class="vs-verdict-pill">SPL Tidak Konsisten</span>
      <span class="vs-verdict-pill">Kontradiksi di Baris ${res.inconsistentRow + 1} (0 = ${res.rrefRes.rref[res.inconsistentRow][k].toString()})</span>
    </div>
  </div>
`;
    }

    const zeroHint = res.isZeroTarget
        ? `<div class="vs-rank-theorem-bar">Catatan: Memilih semua skalar k<sub>1</sub> = … = k<sub>${k}</sub> = 0 selalu memenuhi, sehingga vektor nol (0̄) merupakan kombinasi linear dari vektor apa pun.</div>`
        : "";

    const diketahuiVecLines = res.vectors.map((vec, i) => `Vektor ${vLabels[i]} = <strong>${renderRowVectorHtml(vec)}</strong>`);
    const augHeaderLabel = k === 2 ? "ū  v̄" : `v̄<sub>1</sub> … v̄<sub>${k}</sub>`;

    resultOutput.innerHTML = renderAcademicStructureHtml({
        diketahuiTitle: `Vektor Pembentuk & Vektor Target di R<sup>${n}</sup>`,
        diketahuiLines: [
            `Ruang vektor: <strong>R<sup>${n}</sup></strong>`,
            ...diketahuiVecLines,
            `Vektor c̄ = <strong>${renderRowVectorHtml(res.target)}</strong>`
        ],
        ditanyaTitle: "Pemeriksaan Kombinasi Linear",
        ditanyaLines: [
            `Apakah vektor <strong>c̄ = ${renderRowVectorHtml(res.target)}</strong> merupakan kombinasi linear dari ${vLabels.join(", ")}?`
        ],
        penyelesaianHtml: [
            renderSubphaseGroupHtml(
                "Tahap 1",
                "Penyusunan Persamaan Kombinasi Linear & SPL",
                `<div class="obe-steps-container">${setupStepsHtml}</div>`
            ),
            renderSubphaseGroupHtml(
                "Tahap 2",
                `Operasi Baris Elementer (OBE) pada Matriks Augmented [ ${augHeaderLabel} | c̄ ]`,
                `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefRes.steps, {
                    dividerAfterCol: k - 1,
                    highlightFinalPivots: res.rrefRes.pivotPositions
                })}</div>`
            )
        ].join(""),
        kesimpulanTitle: "Kesimpulan Uji Kombinasi Linear",
        kesimpulanLines,
        verdictHtml,
        extraSummaryHtml: zeroHint
    });
}

function runSpanIndep(taskMode = "span") {
    const host = document.getElementById("vs-si-inputs-host");
    const check = readValidatedInputs(host);
    if (!check.ok) {
        showError("Input Tidak Valid", "Pastikan seluruh elemen vektor/matriks berisi angka atau pecahan valid.");
        return;
    }

    const isM22 = state.siSpace === "m22";
    const n = isM22 ? 4 : state.siDim;
    const k = isM22 ? 4 : state.siCount;
    const vecs = [];
    for (let vi = 0; vi < k; vi++) {
        vecs.push(check.values.slice(vi * n, (vi + 1) * n));
    }

    const res = taskMode === "indep" ? null : analyzeSpanAndIndependence(vecs, { isMatrix2x2: isM22 });
    const vectors = res ? res.vectors : vecs.map((vec) => vec.map(toFracSafe));
    const setLabel = state.siSetName || (isM22 ? "M" : "S");
    const itemPrefix = setLabel === "H" ? "H" : "M";
    const spaceLabel = isM22 ? (setLabel === "H" ? "M₂₂" : "M₂ₓ₂") : `R<sup>${n}</sup>`;
    const spaceHtmlLabel = setLabel === "H" ? "M<sub>22</sub>" : "M<sub>2×2</sub>";
    const kLabels = Array.from({ length: k }, (_, i) => `k<sub>${i + 1}</sub>`);
    const coeffMat = Array.from({ length: n }, (_, r) => vectors.map((v) => v[r]));

    const diketahuiItems = isM22
        ? [
              `Ruang vektor: <strong>${spaceHtmlLabel}</strong> (matriks berordo 2×2).`,
              `Himpunan matriks: ${setLabel} = { ${vectors.map((v, i) => renderSmallMatrix2x2Html(v, `${itemPrefix}<sub>${i + 1}</sub>`)).join(" , ")} }`
          ]
        : [
              `Ruang vektor: <strong>R<sup>${n}</sup></strong>`,
              ...vectors.map((v, i) => `Vektor v̄<sub>${i + 1}</sub> = <strong>${renderRowVectorHtml(v)}</strong>`)
          ];

    // Helper menyusun Tahap 1 untuk kombinasi linear terhadap vektor/matriks sembarang (Membangun)
    const buildArbitrarySetupHtml = () => {
        const alignedSplHtml = renderAlignedSplHtml(coeffMat, kLabels, res.varLabels);
        if (isM22) {
            const matComboExpr = res.vectors.map((v, i) => `k<sub>${i + 1}</sub>${renderSmallMatrix2x2Html(v)}`).join(" + ");
            const combinedCells = Array.from({ length: 4 }, (_, r) =>
                formatLinearExprFromCoeffs(
                    res.vectors.map((v) => v[r]),
                    kLabels
                )
            );
            return [
                renderStepCardHtml({
                    badge: "Tahap 1A",
                    title: `Tulis Kombinasi Linear Matriks Sembarang di ${spaceLabel}`,
                    desc: `Ambil matriks sembarang berukuran 2×2 lalu nyatakan sebagai kombinasi linear dari ${itemPrefix}₁, ${itemPrefix}₂, ${itemPrefix}₃, ${itemPrefix}₄:`,
                    bodyLines: [
                        `${matComboExpr} = ${renderSmallMatrix2x2Html(["a", "b", "c", "d"])}`,
                        `${renderSmallMatrix2x2Html(combinedCells)} = ${renderSmallMatrix2x2Html(["a", "b", "c", "d"])}`
                    ]
                }),
                renderStepCardHtml({
                    badge: "Tahap 1B",
                    title: "Samakan Unsur Bersesuaian Menjadi SPL & Matriks",
                    desc: "Samakan setiap posisi matriks (1,1), (1,2), (2,1), dan (2,2):",
                    rawBodyHtml: `
                      ${alignedSplHtml}
                      <div class="vec-formula-line">Bentuk matriks MK·k̄ = (a, b, c, d)ᵀ:</div>
                      <div class="vec-matrix-eq-row">
                        ${renderMatrixTableHtml(coeffMat, { inline: true })}
                        <span class="vec-eq-op" aria-hidden="true">·</span>
                        ${renderColumnVectorHtml(kLabels)}
                        <span class="vec-eq-op">=</span>
                        ${renderColumnVectorHtml(["a", "b", "c", "d"])}
                      </div>
                    `
                })
            ].join("");
        }
        const vecComboExpr = res.vectors.map((v, i) => `k<sub>${i + 1}</sub>${renderColumnVectorHtml(v)}`).join(" + ");
        return [
            renderStepCardHtml({
                badge: "Tahap 1A",
                title: `Ambil Vektor Sembarang di R${n === 2 ? "²" : n === 3 ? "³" : "⁴"} & Tulis Kombinasi Linear`,
                desc: `Misalkan ū = (${res.varLabels.join(", ")})ᵀ adalah vektor sembarang, tulis ū = k₁v̄₁ + … + k<sub>${k}</sub>v̄<sub>${k}</sub>:`,
                bodyLines: [`${vecComboExpr} = ${renderColumnVectorHtml(res.varLabels)}`]
            }),
            renderStepCardHtml({
                badge: "Tahap 1B",
                title: "Ubah ke SPL & Bentuk Matriks",
                desc: `Samakan komponen baris ke-1 sampai baris ke-${n}:`,
                rawBodyHtml: `
                  ${alignedSplHtml}
                  <div class="vec-formula-line">Bentuk matriks A·k̄ = ū:</div>
                  <div class="vec-matrix-eq-row">
                    ${renderMatrixTableHtml(coeffMat, { inline: true })}
                    <span class="vec-eq-op" aria-hidden="true">·</span>
                    ${renderColumnVectorHtml(kLabels)}
                    <span class="vec-eq-op">=</span>
                    ${renderColumnVectorHtml(res.varLabels)}
                  </div>
                `
            })
        ].join("");
    };

    // ---------------- MODE A: UJI MEMBANGUN (SPAN) — HAL. 20–22 ----------------
    if (taskMode === "span") {
        const setupStepsHtml = buildArbitrarySetupHtml();
        const kesimpulanLines = res.spansSpace
            ? [
                  `Dari hasil OBE, SPL selalu mempunyai solusi (konsisten) untuk setiap nilai ${res.varLabels.join(", ")}.`,
                  `Jadi, <span class="vec-formula-highlight">himpunan ${setLabel} membangun ${spaceLabel}</span>.`
              ]
            : [
                  `Agar SPL konsisten, haruslah <strong>${res.spanConstraints.join(" dan ")}</strong>.`,
                  `Hal ini bertentangan dengan pengambilan ${isM22 ? "matriks" : "vektor"} sembarang yang unsur-unsurnya bebas (tak bersyarat).`,
                  `Jadi, <span class="vec-formula-highlight vec-formula-highlight--danger">himpunan ${setLabel} tidak membangun ${spaceLabel}</span>.`
              ];

        const verdictHtml = `
  <div class="vs-verdict-card ${res.spansSpace ? "vs-verdict-card--success" : "vs-verdict-card--danger"}">
    <span class="vs-verdict-kicker">Hasil Uji Membangun / Span (${spaceLabel})</span>
    <div class="vs-verdict-main">Himpunan ${setLabel} ${res.spansSpace ? "Membangun" : "Tidak Membangun"} ${spaceLabel}</div>
    <div class="vs-verdict-pills">
      <span class="vs-verdict-pill">${res.spansSpace ? "SPL Selalu Konsisten" : "SPL Bersyarat (Kontradiksi)"}</span>
      ${!res.spansSpace && res.spanConstraints.length ? `<span class="vs-verdict-pill">Syarat pembatas: ${res.spanConstraints.join(" ; ")}</span>` : ""}
    </div>
  </div>
`;

        resultOutput.innerHTML = renderAcademicStructureHtml({
            diketahuiTitle: `Himpunan ${setLabel} di ${spaceLabel}`,
            diketahuiLines: diketahuiItems,
            ditanyaTitle: "Pemeriksaan Sifat Membangun (Span)",
            ditanyaLines: [`Apakah himpunan <strong>${setLabel}</strong> membangun ruang vektor <strong>${spaceLabel}</strong>?`],
            penyelesaianHtml: [
                renderSubphaseGroupHtml(
                    "Tahap 1",
                    "Penyusunan Kombinasi Linear & SPL",
                    `<div class="obe-steps-container">${setupStepsHtml}</div>`
                ),
                renderSubphaseGroupHtml(
                    "Tahap 2",
                    "Operasi Baris Elementer (OBE)",
                    `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefRes.steps, {
                        symbolicVarLabels: res.varLabels,
                        highlightFinalPivots: res.rrefRes.pivotPositions
                    })}</div>`
                )
            ].join(""),
            kesimpulanTitle: `Kesimpulan Uji Membangun (${spaceLabel})`,
            kesimpulanLines,
            verdictHtml
        });
        return;
    }

    // ---------------- MODE B: UJI BEBAS LINEAR — HAL. 23–28 ----------------
    const zeroCol = Array.from({ length: n }, () => new Frac(0, 1));
    const zeroColHtml = renderColumnVectorHtml(zeroCol);
    const alignedHomSplHtml = renderAlignedSplHtml(coeffMat, kLabels, Array(n).fill("0"));

    const augZero = coeffMat.map((row) => [...row, new Frac(0, 1)]);
    const homRref = computeRREF(augZero, k, {
        initialTitle: isM22 ? "Matriks Augmented SPL Homogen [ MK | 0̄ ]" : `Matriks Augmented [ v̄<sub>1</sub> … v̄<sub>${k}</sub> | 0̄ ]`,
        initialDesc: "Susun matriks koefisien SPL homogen dengan ruas kanan nol:"
    });

    const isIndependent = homRref.rank === k;
    const setupStepsHtml = isM22
        ? [
              renderStepCardHtml({
                  badge: "Tahap 1A",
                  title: `Tulis Persamaan Homogen di ${spaceLabel}`,
                  desc: "Susun kombinasi linear matriks sama dengan matriks nol O:",
                  bodyLines: [
                      `${vectors.map((v, i) => `k<sub>${i + 1}</sub>${renderSmallMatrix2x2Html(v)}`).join(" + ")} = ${renderSmallMatrix2x2Html([0, 0, 0, 0])}`
                  ]
              }),
              renderStepCardHtml({
                  badge: "Tahap 1B",
                  title: "Ubah ke SPL Homogen & Bentuk Matriks",
                  desc: "Samakan setiap elemen matriks dengan nol:",
                  rawBodyHtml: `
                    ${alignedHomSplHtml}
                    <div class="vec-formula-line">Bentuk matriks MK·k̄ = 0̄:</div>
                    <div class="vec-matrix-eq-row">
                      ${renderMatrixTableHtml(coeffMat, { inline: true })}
                      <span class="vec-eq-op" aria-hidden="true">·</span>
                      ${renderColumnVectorHtml(kLabels)}
                      <span class="vec-eq-op">=</span>
                      ${zeroColHtml}
                    </div>
                  `
              })
          ].join("")
        : [
              renderStepCardHtml({
                  badge: "Tahap 1A",
                  title: "Tulis Persamaan Homogen",
                  desc: `Tulis k₁v̄₁ + … + k<sub>${k}</sub>v̄<sub>${k}</sub> = 0̄:`,
                  bodyLines: [
                      `${vectors.map((v, i) => `k<sub>${i + 1}</sub>${renderColumnVectorHtml(v)}`).join(" + ")} = ${zeroColHtml}`
                  ]
              }),
              renderStepCardHtml({
                  badge: "Tahap 1B",
                  title: "Ubah ke SPL Homogen & Bentuk Matriks",
                  desc: `Samakan komponen baris ke-1 sampai baris ke-${n} dengan nol:`,
                  rawBodyHtml: `
                    ${alignedHomSplHtml}
                    <div class="vec-formula-line">Bentuk matriks A·k̄ = 0̄:</div>
                    <div class="vec-matrix-eq-row">
                      ${renderMatrixTableHtml(coeffMat, { inline: true })}
                      <span class="vec-eq-op" aria-hidden="true">·</span>
                      ${renderColumnVectorHtml(kLabels)}
                      <span class="vec-eq-op">=</span>
                      ${zeroColHtml}
                    </div>
                  `
              })
          ].join("");

    const trivialAssignText = kLabels.map((kl) => `${kl} = 0`).join(", ");
    const kesimpulanLines = isIndependent
        ? [
              `Dari hasil OBE diperoleh solusi tunggal, yaitu <strong>${trivialAssignText}</strong>.`,
              `Jadi, <span class="vec-formula-highlight">himpunan ${setLabel} saling bebas linear di ${spaceLabel}</span>.`
          ]
        : [
              `Dari hasil OBE terdapat variabel bebas, sehingga ${kLabels.join(", ")} mempunyai <strong>banyak solusi (tidak tunggal)</strong>.`,
              `Jadi, <span class="vec-formula-highlight vec-formula-highlight--danger">himpunan ${setLabel} bergantung linear (tidak bebas linear) di ${spaceLabel}</span>.`
          ];

    const verdictHtml = `
  <div class="vs-verdict-card ${isIndependent ? "vs-verdict-card--success" : "vs-verdict-card--danger"}">
    <span class="vs-verdict-kicker">Hasil Uji Bebas Linear (${spaceLabel})</span>
    <div class="vs-verdict-main">Himpunan ${setLabel} ${isIndependent ? "Saling Bebas Linear" : "Bergantung Linear"}</div>
    <div class="vs-verdict-pills">
      <span class="vs-verdict-pill">${isIndependent ? "Solusi Tunggal (Trivial)" : "Solusi Tak Hingga Banyak"}</span>
      <span class="vs-verdict-pill">${isIndependent ? `${k} Variabel Utama` : "Terdapat Variabel Bebas"}</span>
    </div>
  </div>
`;

    resultOutput.innerHTML = renderAcademicStructureHtml({
        diketahuiTitle: `Himpunan ${setLabel} di ${spaceLabel}`,
        diketahuiLines: diketahuiItems,
        ditanyaTitle: "Pemeriksaan Bebas Linear / Bergantung Linear",
        ditanyaLines: [`Apakah himpunan <strong>${setLabel}</strong> saling <strong>bebas linear</strong> atau <strong>bergantung linear</strong> di ${spaceLabel}?`],
        penyelesaianHtml: [
            renderSubphaseGroupHtml(
                "Tahap 1",
                "Penyusunan SPL Homogen & Bentuk Matriks",
                `<div class="obe-steps-container">${setupStepsHtml}</div>`
            ),
            renderSubphaseGroupHtml(
                "Tahap 2",
                "Operasi Baris Elementer (OBE)",
                `<div class="obe-steps-container">${renderObeStepsHtml(homRref.steps, {
                    dividerAfterCol: k - 1,
                    highlightFinalPivots: homRref.pivotPositions
                })}</div>`
            )
        ].join(""),
        kesimpulanTitle: `Kesimpulan Uji Bebas Linear (${spaceLabel})`,
        kesimpulanLines,
        verdictHtml
    });
}

    return { renderLinCombInputs, renderSpanIndepInputs, runLinComb, runSpanIndep };
}

export {
    analyzeLinearCombination,
    analyzeLinearCombinationRelation,
    analyzeSpanAndIndependence,
    SI_PANEL_META,
    createLinCombSpanController
};
