/**
 * VECTOR-SPACE/BASIS-DIMENSI.JS - Sub-modul Basis & Dimensi Ruang Solusi SPL Homogen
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
    renderMatrixTableHtml,
    renderObeStepsHtml,
    formatLinearExprFromCoeffs,
    formatMathAtom,
    computeRREF,
    computeDeterminantWithSteps,
    extractNullSpaceBasis,
    renderDetBarsHtml,
    updateActivePills,
    readValidatedInputs
} from "./shared.js";

function createBasisDimensiController(ctx) {
    const { state, showError, resultOutput, basisMethodPills } = ctx;

function updateBasisUiMeta() {
    const methodHintEl = document.getElementById("vs-basis-method-hint");
    const isSquare = state.basisDim === state.basisCount;
    basisMethodPills.forEach((btn) => {
        if (btn.dataset.basismethod === "det") {
            btn.disabled = !isSquare;
            if (!isSquare) {
                btn.title = "Cara Determinan hanya berlaku untuk matriks persegi (jumlah vektor = dimensi ruang).";
            } else {
                btn.removeAttribute("title");
            }
        }
    });

    if (!isSquare && state.basisMethod === "det") {
        state.basisMethod = "obe";
        updateActivePills(basisMethodPills, "basismethod", "obe");
    }
    if (methodHintEl) {
        methodHintEl.classList.toggle("hidden", isSquare);
        if (!isSquare) {
            methodHintEl.textContent =
                "Catatan: Karena jumlah vektor tidak sama dengan dimensi ruang (matriks tidak persegi), penyelesaian menggunakan Cara OBE.";
        }
    }
}

function renderBasisInputs(customVecs = null) {
    updateBasisUiMeta();
    const host = document.getElementById("vs-basis-inputs-host");
    if (!host) return;
    const n = state.basisDim;
    const k = state.basisCount;

    const defaults =
        n === 3 && k === 3
            ? [
                  [1, 0, 0],
                  [2, 2, 0],
                  [3, 3, 3]
              ]
            : n === 2 && k === 3
              ? [
                    [1, 2],
                    [2, 2],
                    [1, 3]
                ]
              : Array.from({ length: k }, (_, vi) => Array.from({ length: n }, (_, ri) => (ri === vi ? 1 : 0)));

    let html = "";
    for (let vi = 0; vi < k; vi++) {
        const arr = customVecs && customVecs[vi] && customVecs[vi].length === n ? customVecs[vi] : defaults[vi];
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
          <label class="vs-comp-label" for="vs-basis-v-${vi}-${idx}">komp ${idx + 1}</label>
          <input type="text" id="vs-basis-v-${vi}-${idx}" data-vec="${vi}" class="vs-num-input" value="${escapeHtml(val)}" autocomplete="off" spellcheck="false">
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

function renderDimensiSplInputs(customMat = null) {
    const host = document.getElementById("vs-dim-spl-matrix-host");
    if (!host) return;
    const m = state.dimSplRows;
    const n = state.dimSplCols;

    const defaultMat =
        m === 3 && n === 3
            ? [
                  [1, 1, -1],
                  [-2, -1, 2],
                  [-1, 0, 1]
              ]
            : Array.from({ length: m }, (_, r) =>
                  Array.from({ length: n }, (_, c) => (r === c ? 1 : c === n - 1 ? -1 : 0))
              );

    const mat = customMat && customMat.length === m && customMat[0].length === n ? customMat : defaultMat;

    let html = `<div class="vs-matrix-grid">`;
    for (let r = 0; r < m; r++) {
        html += `<div class="vs-matrix-row"><span class="vs-matrix-row-lbl">P${r + 1}</span>`;
        for (let c = 0; c < n; c++) {
            html += `<input type="text" id="vs-dim-spl-cell-${r}-${c}" class="vs-num-input vs-matrix-cell" data-r="${r}" data-c="${c}" value="${escapeHtml(mat[r][c])}" aria-label="Koefisien persamaan ${r + 1} variabel x${c + 1}" autocomplete="off" spellcheck="false">`;
        }
        html += `</div>`;
    }
    html += `</div>`;
    host.innerHTML = html;
}

function runBasisCheck() {
    const host = document.getElementById("vs-basis-inputs-host");
    const check = readValidatedInputs(host);
    if (!check.ok) {
        showError("Input Vektor Tidak Valid", "Pastikan seluruh elemen vektor terisi dengan angka atau pecahan yang valid.");
        return;
    }

    const n = state.basisDim;
    const k = state.basisCount;
    const vectors = [];
    for (let vi = 0; vi < k; vi++) {
        vectors.push(check.values.slice(vi * n, (vi + 1) * n).map(toFracSafe));
    }

    const method = n === k && state.basisMethod === "det" ? "det" : "obe";
    const spaceLabel = `R<sup>${n}</sup>`;
    const vLabels = Array.from({ length: k }, (_, i) => `v̄<sub>${i + 1}</sub>`);
    const kLabels = Array.from({ length: k }, (_, i) => `k<sub>${i + 1}</sub>`);
    const coeffMat = Array.from({ length: n }, (_, r) => vectors.map((v) => v[r]));
    const zeroCol = Array.from({ length: n }, () => new Frac(0, 1));
    const zeroColHtml = renderColumnVectorHtml(zeroCol);

    const diketahuiLines = [
        `Ruang vektor: <strong>${spaceLabel}</strong> (ruang berdimensi ${n})`,
        ...vectors.map((v, i) => `Vektor ${vLabels[i]} = <strong>${renderRowVectorHtml(v)}</strong>`)
    ];
    const ditanyaLines = [`Periksa apakah himpunan { ${vLabels.join(", ")} } merupakan <strong>basis</strong> untuk ${spaceLabel}.`];

    // =========================================================
    // CARA DETERMINAN (Materi Basis dan Dimensi — Slide 8–11)
    // Langkah 1: Bebas Linear (det(A)) -> Langkah 2: Membangun (det(A))
    // =========================================================
    if (method === "det") {
        const homSplHtml = renderAlignedSplHtml(coeffMat, kLabels, Array(n).fill("0"));
        const homComboExpr = vectors.map((v, i) => `k<sub>${i + 1}</sub>${renderColumnVectorHtml(v)}`).join(" + ");

        const minor2x2Det = (m2) => m2[0][0].mul(m2[1][1]).sub(m2[0][1].mul(m2[1][0]));
        let detVal;
        let detCalcHtml = "";

        if (n === 2) {
            const ad = coeffMat[0][0].mul(coeffMat[1][1]);
            const bc = coeffMat[0][1].mul(coeffMat[1][0]);
            detVal = ad.sub(bc);
            detCalcHtml = `
              <div class="vs-det-cofactor-row">
                <span>Det(A) =</span>
                ${renderDetBarsHtml(coeffMat)}
                <span>= ${formatMathAtom(coeffMat[0][0])}·${formatMathAtom(coeffMat[1][1])} − ${formatMathAtom(coeffMat[0][1])}·${formatMathAtom(coeffMat[1][0])}</span>
                <span>= ${ad.toMathDisplayHtml()} − ${formatMathAtom(bc)} = <strong>${detVal.toMathDisplayHtml()}</strong></span>
              </div>
            `;
        } else if (n === 3) {
            const minors = [0, 1, 2].map((colSkip) => {
                const cols = [0, 1, 2].filter((c) => c !== colSkip);
                return [
                    [coeffMat[1][cols[0]], coeffMat[1][cols[1]]],
                    [coeffMat[2][cols[0]], coeffMat[2][cols[1]]]
                ];
            });
            const mDets = minors.map(minor2x2Det);
            const row0 = coeffMat[0];
            const signs = [1, -1, 1];
            detVal = new Frac(0, 1);
            const expTerms = [];
            const evalTerms = [];

            for (let j = 0; j < 3; j++) {
                const a1j = row0[j];
                const signedA = signs[j] === -1 ? a1j.mul(new Frac(-1, 1)) : a1j;
                const termVal = signedA.mul(mDets[j]);
                detVal = detVal.add(termVal);

                if (a1j.isZero()) {
                    expTerms.push(j === 0 ? "0" : "+ 0");
                    evalTerms.push(j === 0 ? "0" : "+ 0");
                } else {
                    const isNeg = signedA.isNegative();
                    const absA = isNeg ? signedA.mul(new Frac(-1, 1)) : signedA;
                    const opPrefix = j === 0 ? (isNeg ? "−" : "") : isNeg ? "− " : "+ ";
                    const coefPrefix = absA.isOne() ? "" : `${absA.toMathDisplayHtml()}·`;
                    expTerms.push(`${opPrefix}${coefPrefix}${renderDetBarsHtml(minors[j])}`);

                    const p1 = minors[j][0][0].mul(minors[j][1][1]);
                    const p2 = minors[j][0][1].mul(minors[j][1][0]);
                    evalTerms.push(
                        `${opPrefix}${coefPrefix}(${p1.toMathDisplayHtml()} − ${formatMathAtom(p2)})`
                    );
                }
            }

            detCalcHtml = `
              <div class="vs-det-cofactor-row">
                <span>Det(A) =</span>
                ${renderDetBarsHtml(coeffMat)}
                <span>=</span>
                ${expTerms.join(" ")}
              </div>
              <div class="vs-det-cofactor-row">
                <span>=</span>
                <span>${evalTerms.join(" ")}</span>
                <span>= <strong>${detVal.toMathDisplayHtml()}</strong></span>
              </div>
            `;
        } else {
            const detRes = computeDeterminantWithSteps(coeffMat);
            detVal = detRes.det;
            const lastStep = detRes.steps[detRes.steps.length - 1];
            const signPrefix = detRes.sign < 0 ? "(−1) · " : "";
            const diagProd =
                detRes.diagEntries.length > 0
                    ? detRes.diagEntries.map((d) => formatMathAtom(d)).join(" · ")
                    : "0";
            detCalcHtml = `
              ${renderMatrixTableHtml(lastStep.mat)}
              <div class="vec-formula-line">Det(A) = ${signPrefix}${diagProd} = <strong>${detVal.toMathDisplayHtml()}</strong></div>
            `;
        }

        const isBasis = !detVal.isZero();
        const trivialTxt = `${kLabels.join(" = ")} = 0`;
        const wVarNames = n === 2 ? ["a", "b"] : n === 3 ? ["a", "b", "c"] : ["a", "b", "c", "d"];
        const wComboExpr = vectors.map((v, i) => `k<sub>${i + 1}</sub>${vLabels[i]}`).join(" + ");

        const step1Html = [
            renderStepCardHtml({
                badge: "Langkah 1A",
                title: "Susun Persamaan Homogen & Bentuk Matriks",
                desc: `Tulis ${kLabels.map((kl, i) => `${kl}${vLabels[i]}`).join(" + ")} = 0̄:`,
                rawBodyHtml: `
                  <div class="vec-formula-line">${homComboExpr} = ${zeroColHtml}</div>
                  ${homSplHtml}
                  <div class="vec-formula-line">Bentuk matriks A·k̄ = 0̄:</div>
                  <div class="vec-matrix-eq-row">
                    ${renderMatrixTableHtml(coeffMat, { inline: true })}
                    <span class="vec-eq-op" aria-hidden="true">·</span>
                    ${renderColumnVectorHtml(kLabels)}
                    <span class="vec-eq-op">=</span>
                    ${zeroColHtml}
                  </div>
                  <p class="obe-step-desc">Karena sistem di atas berupa matriks persegi ${n}×${n}, kita dapat melihat apakah solusi SPL tersebut trivial atau non-trivial dari determinannya.</p>
                `
            }),
            renderStepCardHtml({
                badge: "Langkah 1B",
                title: `Hitung Determinan Matriks Koefisien Det(A)`,
                desc: n === 3 ? "Hitung Det(A) dengan ekspansi kofaktor baris ke-1:" : "Hitung nilai Det(A):",
                rawBodyHtml: detCalcHtml
            }),
            renderStepCardHtml({
                badge: "Hasil Langkah 1",
                title: isBasis ? "Vektor-Vektor Saling Bebas Linear" : "Vektor-Vektor Bergantung Linear",
                bodyLines: isBasis
                    ? [
                          `Karena <strong>det(A) = ${detVal.toMathDisplayHtml()} ≠ 0</strong>, maka SPL memiliki solusi tunggal ${trivialTxt}, sehingga <strong>${vLabels.join(", ")} saling bebas linear</strong>.`
                      ]
                    : [
                          `Karena <strong>det(A) = 0</strong>, maka SPL memiliki solusi non-trivial, sehingga <strong>${vLabels.join(", ")} bergantung linear (tidak bebas linear)</strong>.`
                      ]
            })
        ].join("");

        const step2Html = [
            renderStepCardHtml({
                badge: "Langkah 2A",
                title: `Nyatakan Sebarang Vektor w̄ ∈ ${spaceLabel}`,
                desc: `Untuk sebarang vektor w̄ = (${wVarNames.join(", ")})ᵀ ∈ ${spaceLabel}, dapat dinyatakan dalam w̄ = ${wComboExpr}:`,
                rawBodyHtml: `
                  <div class="vec-matrix-eq-row">
                    ${renderColumnVectorHtml(wVarNames)}
                    <span class="vec-eq-op">=</span>
                    ${renderMatrixTableHtml(coeffMat, { inline: true })}
                    <span class="vec-eq-op" aria-hidden="true">·</span>
                    ${renderColumnVectorHtml(kLabels)}
                  </div>
                  <div class="vec-formula-line">Dengan nilai determinan yang sama, diperoleh <strong>Det(A) = ${detVal.toMathDisplayHtml()}</strong>.</div>
                `
            }),
            renderStepCardHtml({
                badge: "Hasil Langkah 2",
                title: isBasis ? `Vektor-Vektor Membangun ${spaceLabel}` : `Vektor-Vektor Tidak Membangun ${spaceLabel}`,
                bodyLines: isBasis
                    ? [
                          `Karena <strong>det(A) = ${detVal.toMathDisplayHtml()} ≠ 0</strong>, maka SPL memiliki solusi tunggal, sehingga <strong>${vLabels.join(", ")} membangun ${spaceLabel}</strong>.`
                      ]
                    : [
                          `Karena <strong>det(A) = 0</strong>, maka SPL tidak selalu memiliki solusi untuk setiap vektor sebarang, sehingga <strong>${vLabels.join(", ")} tidak membangun ${spaceLabel}</strong>.`
                      ]
            })
        ].join("");

        const kesimpulanLines = isBasis
            ? [
                  `∴ Karena ${vLabels.join(", ")} <strong>bebas linear</strong> dan <strong>membangun ${spaceLabel}</strong>, maka himpunan tersebut <span class="vec-formula-highlight">merupakan basis bagi ${spaceLabel}</span>.`
              ]
            : [
                  `∴ Karena ${vLabels.join(", ")} <strong>tidak bebas linear</strong> dan <strong>tidak membangun ${spaceLabel}</strong>, maka himpunan tersebut <span class="vec-formula-highlight vec-formula-highlight--danger">bukan merupakan basis bagi ${spaceLabel}</span>.`
              ];

        const verdictHtml = `
          <div class="vs-verdict-card ${isBasis ? "vs-verdict-card--success" : "vs-verdict-card--danger"}">
            <span class="vs-verdict-kicker">Hasil Uji Basis — Cara Determinan (${spaceLabel})</span>
            <div class="vs-verdict-main">${isBasis ? `Merupakan Basis bagi ${spaceLabel}` : `Bukan Basis bagi ${spaceLabel}`}</div>
            <div class="vs-verdict-pills">
              <span class="vs-verdict-pill">Det(A) = ${detVal.toMathDisplayHtml()}</span>
              <span class="vs-verdict-pill">${isBasis ? "✓ Bebas Linear" : "✕ Bergantung Linear"}</span>
              <span class="vs-verdict-pill">${isBasis ? `✓ Membangun ${spaceLabel}` : `✕ Tidak Membangun ${spaceLabel}`}</span>
            </div>
          </div>
        `;

        resultOutput.innerHTML = renderAcademicStructureHtml({
            diketahuiTitle: `Himpunan Vektor di ${spaceLabel}`,
            diketahuiLines,
            ditanyaTitle: "Pemeriksaan Basis Ruang Vektor",
            ditanyaLines,
            penyelesaianHtml: [
                renderSubphaseGroupHtml(
                    "Langkah 1",
                    "Tentukan apakah vektor-vektor tersebut bebas linear",
                    `<div class="obe-steps-container">${step1Html}</div>`
                ),
                renderSubphaseGroupHtml(
                    "Langkah 2",
                    `Tentukan apakah vektor-vektor tersebut membangun ${spaceLabel}`,
                    `<div class="obe-steps-container">${step2Html}</div>`
                )
            ].join(""),
            kesimpulanTitle: `Kesimpulan Uji Basis (${spaceLabel})`,
            kesimpulanLines,
            verdictHtml
        });
        return;
    }

    // =========================================================
    // CARA OBE (Materi Basis dan Dimensi — Slide 4–7 & 12–16)
    // Langkah 1: Membangun R^n -> Langkah 2: Bebas Linear di R^n
    // =========================================================
    const uLabels = Array.from({ length: n }, (_, i) => `u<sub>${i + 1}</sub>`);
    const spanRref = computeRREF(coeffMat, k, {
        trackSymbolic: true,
        initialTitle: `Matriks Augmented [ A | ū ]`,
        initialDesc: `Susun vektor ke dalam matriks augmented terhadap vektor sembarang ū = (${uLabels.join(", ")})ᵀ:`
    });

    const spansSpace = spanRref.rank === n;
    const spanConstraints = [];
    if (!spansSpace && spanRref.symBlock) {
        for (let r = 0; r < n; r++) {
            const allZeroLeft = spanRref.rref[r].slice(0, k).every((c) => c.isZero());
            if (allZeroLeft) {
                const expr = formatLinearExprFromCoeffs(spanRref.symBlock[r], uLabels);
                if (expr !== "0") spanConstraints.push(`${expr} = 0`);
            }
        }
    }

    const spanComboExpr = vectors.map((v, i) => `k<sub>${i + 1}</sub>${renderColumnVectorHtml(v)}`).join(" + ");
    const spanSetupCard = renderStepCardHtml({
        badge: "Langkah 1A",
        title: `Susun Persamaan Membangun di ${spaceLabel}`,
        desc: `Tulis ${kLabels.map((kl, i) => `${kl}${vLabels[i]}`).join(" + ")} = ū untuk sebarang ū = (${uLabels.join(", ")})ᵀ:`,
        rawBodyHtml: `
          <div class="vec-formula-line">${spanComboExpr} = ${renderColumnVectorHtml(uLabels)}</div>
          <div class="vec-formula-line">Bentuk matriks A·k̄ = ū:</div>
          <div class="vec-matrix-eq-row">
            ${renderMatrixTableHtml(coeffMat, { inline: true })}
            <span class="vec-eq-op" aria-hidden="true">·</span>
            ${renderColumnVectorHtml(kLabels)}
            <span class="vec-eq-op">=</span>
            ${renderColumnVectorHtml(uLabels)}
          </div>
        `
    });

    const spanObeHtml = renderObeStepsHtml(spanRref.steps, {
        symbolicVarLabels: uLabels,
        highlightFinalPivots: spanRref.pivotPositions
    });

    let spanResultLines = [];
    if (spansSpace) {
        const spanFreeCols = [];
        const spanPivotSet = new Set(spanRref.pivotCols);
        for (let c = 0; c < k; c++) {
            if (!spanPivotSet.has(c)) spanFreeCols.push(c);
        }

        if (spanFreeCols.length > 0) {
            const tLabels = spanFreeCols.length === 1 ? ["t"] : spanFreeCols.map((_, i) => `t<sub>${i + 1}</sub>`);
            const paramAssigns = spanFreeCols.map((fc, idx) => `${kLabels[fc]} = ${tLabels[idx]}`);
            const freeVarNames = spanFreeCols.map((fc) => kLabels[fc]);
            const eqRelLines = [];
            const solvedByCol = {};

            spanRref.pivotCols.forEach((pCol, pRow) => {
                const lhsExpr = formatLinearExprFromCoeffs(
                    [new Frac(1, 1), ...spanFreeCols.map((fc) => spanRref.rref[pRow][fc])],
                    [kLabels[pCol], ...freeVarNames]
                );
                const rhsU = formatLinearExprFromCoeffs(spanRref.symBlock[pRow], uLabels);
                const negFree = spanFreeCols.map((fc) => spanRref.rref[pRow][fc].mul(new Frac(-1, 1)));
                const solvedExpr = formatLinearExprFromCoeffs(
                    [...spanRref.symBlock[pRow], ...negFree],
                    [...uLabels, ...tLabels]
                );
                solvedByCol[pCol] = solvedExpr;
                eqRelLines.push(`${lhsExpr} = ${rhsU} ⇔ <strong>${kLabels[pCol]} = ${solvedExpr}</strong>`);
            });

            const compExprs = Array.from({ length: k }, (_, idx) => {
                if (solvedByCol[idx] !== undefined) return solvedByCol[idx];
                const fIdx = spanFreeCols.indexOf(idx);
                return tLabels[fIdx];
            });

            spanResultLines = [
                `Misal <strong>${paramAssigns.join(", ")}</strong>:`,
                ...eqRelLines,
                `${renderColumnVectorHtml(kLabels)} = ${renderColumnVectorHtml(compExprs)}`,
                `∴ <strong>${vLabels.join(", ")} membangun ${spaceLabel}</strong>.`
            ];
        } else {
            spanResultLines = [
                `Dari matriks hasil OBE diperoleh SPL konsisten untuk setiap nilai (${uLabels.join(", ")})ᵀ:`,
                ...spanRref.pivotCols.map((pCol, pRow) => {
                    const rhsU = formatLinearExprFromCoeffs(spanRref.symBlock[pRow], uLabels);
                    return `${kLabels[pCol]} = ${rhsU}`;
                }),
                `∴ <strong>${vLabels.join(", ")} membangun ${spaceLabel}</strong>.`
            ];
        }
    } else {
        spanResultLines = [
            `Agar SPL konsisten, haruslah <strong>${spanConstraints.join(" dan ")}</strong>.`,
            `Hal ini kontradiksi dengan pengambilan vektor sembarang ū (unsur-unsurnya bebas, tak bersyarat).`,
            `∴ <strong>${vLabels.join(", ")} tidak membangun ${spaceLabel}</strong>.`
        ];
    }

    const spanResultCard = renderStepCardHtml({
        badge: "Hasil Langkah 1",
        title: spansSpace ? `Vektor-Vektor Membangun ${spaceLabel}` : `Vektor-Vektor Tidak Membangun ${spaceLabel}`,
        bodyLines: spanResultLines
    });

    // Langkah 2: Bebas Linear (k1*v1 + ... = 0)
    const augZero = coeffMat.map((row) => [...row, new Frac(0, 1)]);
    const homRref = computeRREF(augZero, k, {
        initialTitle: `Matriks Augmented [ A | 0̄ ]`,
        initialDesc: "Susun matriks augmented SPL homogen dengan ruas kanan nol:"
    });
    const isIndependent = homRref.rank === k;
    const isBasis = spansSpace && isIndependent;

    const indepSetupCard = renderStepCardHtml({
        badge: "Langkah 2A",
        title: `Susun Persamaan Homogen di ${spaceLabel}`,
        desc: `Tulis ${kLabels.map((kl, i) => `${kl}${vLabels[i]}`).join(" + ")} = 0̄:`,
        rawBodyHtml: `
          <div class="vec-matrix-eq-row">
            ${renderMatrixTableHtml(coeffMat, { inline: true })}
            <span class="vec-eq-op" aria-hidden="true">·</span>
            ${renderColumnVectorHtml(kLabels)}
            <span class="vec-eq-op">=</span>
            ${zeroColHtml}
          </div>
        `
    });

    const indepObeHtml = renderObeStepsHtml(homRref.steps, {
        dividerAfterCol: k - 1,
        highlightFinalPivots: homRref.pivotPositions
    });

    const indepResultCard = renderStepCardHtml({
        badge: "Hasil Langkah 2",
        title: isIndependent ? `Vektor-Vektor Bebas Linear di ${spaceLabel}` : `Vektor-Vektor Bergantung Linear di ${spaceLabel}`,
        bodyLines: isIndependent
            ? [
                  `Dari hasil OBE diperoleh solusi tunggal (trivial): ${kLabels.map((kl) => `${kl} = 0`).join(", ")}.`,
                  `∴ <strong>${vLabels.join(", ")} bebas linear di ${spaceLabel}</strong>.`
              ]
            : [
                  `Dari hasil OBE terdapat variabel bebas, sehingga SPL memiliki solusi non-trivial.`,
                  `∴ <strong>${vLabels.join(", ")} bergantung linear di ${spaceLabel}</strong>.`
              ]
    });

    let kesimpulanLines = [];
    if (isBasis) {
        kesimpulanLines = [
            `∴ Karena ${vLabels.join(", ")} <strong>membangun ${spaceLabel}</strong> dan <strong>bebas linear di ${spaceLabel}</strong>, maka himpunan tersebut <span class="vec-formula-highlight">merupakan basis untuk ${spaceLabel}</span>.`
        ];
    } else {
        const failReasons = [];
        if (!spansSpace) failReasons.push(`tidak membangun ${spaceLabel}`);
        if (!isIndependent) failReasons.push(`bergantung linear (tidak bebas linear) di ${spaceLabel}`);
        kesimpulanLines = [
            `Karena vektor-vektor tersebut ${failReasons.join(" dan ")}, maka:`,
            `∴ <span class="vec-formula-highlight vec-formula-highlight--danger">${vLabels.join(", ")} bukan merupakan basis untuk ${spaceLabel}</span>.`
        ];
    }

    const verdictHtml = `
      <div class="vs-verdict-card ${isBasis ? "vs-verdict-card--success" : "vs-verdict-card--danger"}">
        <span class="vs-verdict-kicker">Hasil Uji Basis — Cara OBE (${spaceLabel})</span>
        <div class="vs-verdict-main">${isBasis ? `Merupakan Basis bagi ${spaceLabel}` : `Bukan Basis untuk ${spaceLabel}`}</div>
        <div class="vs-verdict-pills">
          <span class="vs-verdict-pill">${spansSpace ? `✓ Membangun ${spaceLabel}` : `✕ Tidak Membangun ${spaceLabel}`}</span>
          <span class="vs-verdict-pill">${isIndependent ? "✓ Bebas Linear" : "✕ Bergantung Linear"}</span>
        </div>
      </div>
    `;

    resultOutput.innerHTML = renderAcademicStructureHtml({
        diketahuiTitle: `Himpunan Vektor di ${spaceLabel}`,
        diketahuiLines,
        ditanyaTitle: "Pemeriksaan Basis Ruang Vektor",
        ditanyaLines,
        penyelesaianHtml: [
            renderSubphaseGroupHtml(
                "Langkah 1",
                `Tentukan apakah vektor-vektor membangun di ${spaceLabel}`,
                `<div class="obe-steps-container">${spanSetupCard}${spanObeHtml}${spanResultCard}</div>`
            ),
            renderSubphaseGroupHtml(
                "Langkah 2",
                `Tentukan apakah vektor-vektor bebas linear di ${spaceLabel}`,
                `<div class="obe-steps-container">${indepSetupCard}${indepObeHtml}${indepResultCard}</div>`
            )
        ].join(""),
        kesimpulanTitle: `Kesimpulan Uji Basis (${spaceLabel})`,
        kesimpulanLines,
        verdictHtml
    });
}

function runDimensiSpl() {
    const host = document.getElementById("vs-dim-spl-matrix-host");
    const check = readValidatedInputs(host);
    if (!check.ok) {
        showError("Input Matriks Tidak Valid", "Pastikan seluruh sel koefisien SPL berisi angka atau pecahan yang valid.");
        return;
    }

    const m = state.dimSplRows;
    const n = state.dimSplCols;
    const matA = [];
    for (let r = 0; r < m; r++) {
        matA.push(check.values.slice(r * n, (r + 1) * n).map(toFracSafe));
    }

    const xLabels = Array.from({ length: n }, (_, i) => `x<sub>${i + 1}</sub>`);
    const zeroCol = Array.from({ length: m }, () => new Frac(0, 1));
    const augZero = matA.map((row) => [...row, new Frac(0, 1)]);

    const rrefHom = computeRREF(augZero, n, {
        initialTitle: `Matriks Augmented SPL Homogen [ A | 0̄ ] (${m}×${n})`,
        initialDesc: "Lakukan OBE pada matriks augmented hingga bentuk eselon baris tereduksi:"
    });

    const { freeCols, basis } = extractNullSpaceBasis(rrefHom.rref, rrefHom.pivotCols, n);
    const dim = freeCols.length;
    const paramLabels = dim === 1 ? ["s"] : freeCols.map((_, i) => `s<sub>${i + 1}</sub>`);
    const freeVarNames = freeCols.map((fc) => xLabels[fc]);

    // Baca persamaan hasil OBE seperti Slide 18 (x1 - x3 = 0 -> x1 = x3, x2 = 0)
    const eqLines = [];
    rrefHom.pivotCols.forEach((pCol, pRow) => {
        const coeffs = rrefHom.rref[pRow].slice(0, n);
        const lhs = formatLinearExprFromCoeffs(coeffs, xLabels);
        const negFree = freeCols.map((fc) => rrefHom.rref[pRow][fc].mul(new Frac(-1, 1)));
        const rhsExpr = formatLinearExprFromCoeffs(negFree, freeVarNames);
        if (rhsExpr === "0") {
            eqLines.push(`<strong>${xLabels[pCol]} = 0</strong>`);
        } else {
            eqLines.push(`${lhs} = 0 ⟶ <strong>${xLabels[pCol]} = ${rhsExpr}</strong>`);
        }
    });
    if (eqLines.length === 0) {
        eqLines.push("Seluruh baris bernilai nol (0 = 0), sehingga semua variabel merupakan variabel bebas.");
    }

    const eqStepCard = renderStepCardHtml({
        badge: "Persamaan OBE",
        title: "Persamaan dari Matriks Hasil OBE",
        desc: "Dari baris tak nol pada matriks hasil OBE diperoleh hubungan:",
        bodyLines: eqLines
    });

    const renderBasisCollection = (vecList) => {
        if (!vecList || vecList.length === 0) {
            return `<strong>{ }</strong>`;
        }
        const items = vecList
            .map((v, i) => `${i > 0 ? '<span class="vs-comma">,</span>' : ""}${renderColumnVectorHtml(v)}`)
            .join("");
        return `<div class="vs-basis-set"><span class="vs-brace">{</span>${items}<span class="vs-brace">}</span></div>`;
    };

    const basisSetHtml = renderBasisCollection(basis.map((b) => b.vector));
    let paramStepCard = "";

    if (dim > 0) {
        const paramAssigns = freeCols.map((fc, idx) => `${xLabels[fc]} = ${paramLabels[idx]}`);
        const compExprs = Array.from({ length: n }, (_, idx) => {
            const pRow = rrefHom.pivotCols.indexOf(idx);
            if (pRow !== -1) {
                const coeffs = freeCols.map((fc) => rrefHom.rref[pRow][fc].mul(new Frac(-1, 1)));
                return formatLinearExprFromCoeffs(coeffs, paramLabels);
            }
            const fIdx = freeCols.indexOf(idx);
            return paramLabels[fIdx];
        });

        const decompTerms = basis.map((item, idx) => `${renderColumnVectorHtml(item.vector)} ${paramLabels[idx]}`).join(" + ");

        paramStepCard = renderStepCardHtml({
            badge: "Basis & Dimensi",
            title: "Pemisalan Parameter, Basis & Dimensi",
            desc: `Misalkan ${paramAssigns.join(", ")}, dengan ${paramLabels.join(", ")} adalah sebarang konstanta:`,
            bodyLines: [
                `${renderColumnVectorHtml(xLabels)} = ${renderColumnVectorHtml(compExprs)} = ${decompTerms}`,
                `Basis = ${basisSetHtml}`,
                `Dimensi = <span class="vec-formula-highlight">${dim}</span>`
            ]
        });
    } else {
        paramStepCard = renderStepCardHtml({
            badge: "Basis & Dimensi",
            title: "Solusi Tunggal (Trivial), Basis & Dimensi",
            desc: "Tidak terdapat variabel bebas sehingga hanya ada solusi tunggal trivial:",
            bodyLines: [
                `${xLabels.map((x) => `${x} = 0`).join(", ")}`,
                `Basis = <strong>{ }</strong> (hanya vektor nol 0̄)`,
                `Dimensi = <span class="vec-formula-highlight">0</span>`
            ]
        });
    }

    const splAlignedHtml = renderAlignedSplHtml(matA, xLabels, Array(m).fill("0"));
    const verdictHtml = `
      <div class="vs-verdict-card vs-verdict-card--success">
        <span class="vs-verdict-kicker">Hasil Basis &amp; Dimensi Ruang Penyelesaian SPL (${m}×${n})</span>
        <div class="vs-verdict-main">Dimensi = ${dim}</div>
        <div class="vs-verdict-pills">
          <span class="vs-verdict-pill">${dim === 0 ? "Solusi Tunggal Trivial (Basis Kosong)" : `${dim} Vektor Basis Ruang Penyelesaian`}</span>
        </div>
      </div>
    `;

    resultOutput.innerHTML = renderAcademicStructureHtml({
        diketahuiTitle: `Sistem Persamaan Linear Homogen (${m} Persamaan, ${n} Variabel)`,
        diketahuiRawHtml: `
          ${splAlignedHtml}
          <div class="vec-formula-line">Bentuk matriks A·x̄ = 0̄:</div>
          <div class="vec-matrix-eq-row">
            ${renderMatrixTableHtml(matA, { inline: true })}
            <span class="vec-eq-op" aria-hidden="true">·</span>
            ${renderColumnVectorHtml(xLabels)}
            <span class="vec-eq-op">=</span>
            ${renderColumnVectorHtml(zeroCol)}
          </div>
        `,
        ditanyaTitle: "Basis & Dimensi Ruang Penyelesaian",
        ditanyaLines: ["Tentukan <strong>basis</strong> dan <strong>dimensi</strong> untuk ruang penyelesaian sistem persamaan di atas."],
        penyelesaianHtml: [
            renderSubphaseGroupHtml(
                "Langkah 1",
                "Operasi Baris Elementer (OBE) pada [ A | 0̄ ]",
                `<div class="obe-steps-container">${renderObeStepsHtml(rrefHom.steps, {
                    dividerAfterCol: n - 1,
                    highlightFinalPivots: rrefHom.pivotPositions
                })}</div>`
            ),
            renderSubphaseGroupHtml(
                "Langkah 2",
                "Penentuan Basis & Dimensi Ruang Penyelesaian",
                `<div class="obe-steps-container">${eqStepCard}${paramStepCard}</div>`
            )
        ].join(""),
        kesimpulanTitle: "Kesimpulan Basis & Dimensi Ruang Penyelesaian",
        kesimpulanLines: [
            `Basis = ${basisSetHtml}`,
            `Jadi, <span class="vec-formula-highlight">Dimensi = ${dim}</span>.`
        ],
        verdictHtml
    });
}

    return { updateBasisUiMeta, renderBasisInputs, renderDimensiSplInputs, runBasisCheck, runDimensiSpl };
}

export { createBasisDimensiController };
