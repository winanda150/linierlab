/**
 * VECTOR-SPACE/SHARED.JS - Utilitas Bersama, Wrapper RREF/Determinan (via OBE Engine), & Renderer HTML
 */

import { Frac, formatNumberWithCommas, parseNumericInput, toFracSafe } from "../../core/fraction.ts";
import {
    escapeHtml,
    clearElement,
    formatVectorOverbarsHtml,
    renderAlignedSplHtml,
    renderStepCardHtml as coreRenderStepCardHtml,
    renderSubphaseGroupHtml as coreRenderSubphaseGroupHtml,
    renderAcademicStructureHtml as coreRenderAcademicStructureHtml,
    render3DCartesianSvg
} from "../../core/dom-utils.ts";
import { cloneFracMatrix, formatObeFormulaHtml, runObeReduction } from "../../core/obe-engine.ts";

function transposeFracMatrix(mat) {
    const m = mat.length;
    const n = mat[0].length;
    const out = [];
    for (let c = 0; c < n; c++) {
        const row = [];
        for (let r = 0; r < m; r++) {
            row.push(mat[r][c]);
        }
        out.push(row);
    }
    return out;
}

function formatLinearExprFromCoeffs(coeffs, varLabels) {
    const parts = [];
    coeffs.forEach((c, idx) => {
        if (c.isZero()) return;
        const isNeg = c.isNegative();
        const absC = isNeg ? c.mul(new Frac(-1, 1)) : c;
        const label = varLabels[idx];
        const coefHtml = absC.isOne() ? "" : `${absC.toMathDisplayHtml()}`;
        if (parts.length === 0) {
            parts.push(`${isNeg ? "−" : ""}${coefHtml}${label}`);
        } else {
            parts.push(`${isNeg ? " − " : " + "}${coefHtml}${label}`);
        }
    });
    return parts.length > 0 ? parts.join("") : "0";
}

function formatMathAtom(fracVal) {
    const html = fracVal.toMathDisplayHtml();
    return fracVal.isNegative() ? `(${html})` : html;
}

function renderStepCardHtml(opts) {
    return coreRenderStepCardHtml(opts);
}

function renderSubphaseGroupHtml(tag, title, innerHtml) {
    return coreRenderSubphaseGroupHtml(tag, title, innerHtml);
}

function renderAcademicStructureHtml(opts) {
    return coreRenderAcademicStructureHtml({ idPrefix: "vs", ...opts });
}

function renderOpsBoxHtml(operations, stepType = "eliminate_col") {
    if (!operations || operations.length === 0) return "";
    const boxClass =
        stepType === "pivot_swap"
            ? "obe-transform-box single-action-swap"
            : stepType === "pivot_norm"
              ? "obe-transform-box single-action-norm"
              : "obe-transform-box";
    const fClass =
        stepType === "pivot_swap"
            ? "obe-op-formula formula-swap"
            : stepType === "pivot_norm"
              ? "obe-op-formula formula-norm"
              : "obe-op-formula";

    const rowsHtml = operations
        .map((op, opIdx) => {
            const conn =
                opIdx > 0
                    ? `<div class="obe-long-arrow-connector" aria-hidden="true"><span class="arrow-shaft"></span><span class="arrow-head"></span></div>`
                    : "";
            return `${conn}<div class="obe-op-row"><span class="${fClass}">${formatObeFormulaHtml(op.formula)}</span><span class="obe-op-explanation">${formatObeFormulaHtml(op.desc)}</span></div>`;
        })
        .join("");
    return `<div class="${boxClass}">${rowsHtml}</div>`;
}

function renderColumnVectorHtml(comps, labelHtml = "") {
    const rows = comps
        .map((c) => `<tr><td class="vec-col-cell">${typeof c === "string" || typeof c === "number" ? String(c) : c.toHtml()}</td></tr>`)
        .join("");
    return `
  <span class="vec-col-wrapper">
    ${labelHtml ? `<span class="vec-label">${labelHtml} =</span>` : ""}
    <span class="vec-paren-box">
      <table class="vec-col-table"><tbody>${rows}</tbody></table>
    </span>
  </span>
`;
}

function renderRowVectorHtml(comps) {
    return `(${comps.map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : c.toMathDisplayHtml())).join(", ")})`;
}

function renderSmallMatrix2x2Html(vals, labelHtml = "") {
    const cell = (v) => (typeof v === "string" || typeof v === "number" ? String(v) : v.toHtml());
    return `
  <span class="vec-col-wrapper">
    ${labelHtml ? `<span class="vec-label">${labelHtml} =</span>` : ""}
    <span class="vec-paren-box">
      <table class="vec-col-table">
        <tbody>
          <tr><td class="vec-col-cell">${cell(vals[0])}</td><td class="vec-col-cell">${cell(vals[1])}</td></tr>
          <tr><td class="vec-col-cell">${cell(vals[2])}</td><td class="vec-col-cell">${cell(vals[3])}</td></tr>
        </tbody>
      </table>
    </span>
  </span>
`;
}

function renderMatrixTableHtml(matFrac, options = {}) {
    const { dividerAfterCol = -1, highlightPivotCols = null, pivotPositions = null, symbolicRight = null, inline = false } = options;
    const m = matFrac.length;
    const totalCols = matFrac[0].length;
    const pivotColSet = highlightPivotCols ? new Set(highlightPivotCols) : null;
    const pivotPosSet = pivotPositions ? new Set(pivotPositions.map(([r, c]) => `${r},${c}`)) : null;

    let html = inline
        ? `
    <div class="augmented-bracket-box">
      <table class="augmented-table">
        <tbody>
`
        : `
  <div class="augmented-table-wrapper">
    <div class="augmented-bracket-box">
      <table class="augmented-table">
        <tbody>
`;
    for (let r = 0; r < m; r++) {
        html += "<tr>";
        for (let c = 0; c < totalCols; c++) {
            const classes = [];
            if (dividerAfterCol >= 0 && c === dividerAfterCol + 1) {
                classes.push("const-cell");
            }
            if (pivotPosSet && pivotPosSet.has(`${r},${c}`)) {
                classes.push("vs-pivot-entry");
            } else if (pivotColSet && pivotColSet.has(c)) {
                classes.push("vs-pivot-col");
            }
            const clsAttr = classes.length ? ` class="${classes.join(" ")}"` : "";
            html += `<td${clsAttr}>${matFrac[r][c].toHtml()}</td>`;
        }
        if (symbolicRight && symbolicRight[r] !== undefined) {
            html += `<td class="const-cell">${symbolicRight[r]}</td>`;
        }
        html += "</tr>";
    }
    html += inline
        ? `
        </tbody>
      </table>
    </div>
`
        : `
        </tbody>
      </table>
    </div>
  </div>
`;
    return html;
}

function renderObeStepsHtml(steps, options = {}) {
    const {
        dividerAfterCol = -1,
        symbolicVarLabels = null,
        highlightFinalPivots = null,
        stepOffset = 0,
        initialBadge = "Awal"
    } = options;
    return steps
        .map((step, idx) => {
            const isInitial = step.type === "initial";
            const isLast = idx === steps.length - 1;
            const badgeText = isInitial ? initialBadge : `Langkah ${idx + stepOffset}`;
            const opsBoxHtml = renderOpsBoxHtml(step.operations, step.type);

            let tableHtml = "";
            if (symbolicVarLabels && step.symBlock) {
                const rightStrings = step.symBlock.map((rowCoeffs) => formatLinearExprFromCoeffs(rowCoeffs, symbolicVarLabels));
                tableHtml = renderMatrixTableHtml(step.mat, {
                    symbolicRight: rightStrings,
                    pivotPositions: isLast && highlightFinalPivots ? highlightFinalPivots : null
                });
            } else {
                tableHtml = renderMatrixTableHtml(step.mat, {
                    dividerAfterCol,
                    pivotPositions: isLast && highlightFinalPivots ? highlightFinalPivots : null
                });
            }

            return renderStepCardHtml({
                badge: badgeText,
                title: step.title,
                desc: step.desc,
                opsBoxHtml,
                matrixCaption: isInitial ? "Matriks Awal" : "Matriks Hasil OBE",
                matrixHtml: tableHtml
            });
        })
        .join("");
}

function extractRrefEquationLines(rref, numVars, varLabels, rhsStrings = null, includeZeroRows = false) {
    const lines = [];
    for (let r = 0; r < rref.length; r++) {
        const coeffs = rref[r].slice(0, numVars);
        const isAllZero = coeffs.every((c) => c.isZero());
        const hasRhsCol = rref[r].length > numVars;
        const rhs = rhsStrings ? rhsStrings[r] : hasRhsCol ? rref[r][numVars].toMathDisplayHtml() : "0";
        const isZeroRhs = rhsStrings ? rhsStrings[r] === "0" : hasRhsCol ? rref[r][numVars].isZero() : true;
        if (!includeZeroRows && isAllZero && isZeroRhs) continue;
        const lhs = formatLinearExprFromCoeffs(coeffs, varLabels);
        lines.push(`${lhs} = ${rhs}`);
    }
    return lines;
}

/**
 * Penamaan vektor Kombinasi Linear sesuai slide Pertemuan 10–11:
 * - 2 vektor pembentuk: ū dan v̄
 * - Tipe cari relasi (Hal. 19) dengan 3 vektor: ā, b̄, c̄
 * - Umum / ≥ 3 vektor pembentuk uji target: v̄₁, v̄₂, …
 */
function getLinCombVectorLabels(count, lcTask = "target") {
    if (count === 2) return ["ū", "v̄"];
    if (lcTask === "relation" && count === 3) return ["ā", "b̄", "c̄"];
    return Array.from({ length: count }, (_, i) => `v̄<sub>${i + 1}</sub>`);
}

function normalizeIntScalars(vecFrac) {
    const gcd2 = (a, b) => {
        a = Math.abs(a);
        b = Math.abs(b);
        while (b > 0) {
            const t = b;
            b = a % b;
            a = t;
        }
        return a || 1;
    };
    const lcm2 = (a, b) => (a / gcd2(a, b)) * b;

    let commonDen = 1;
    vecFrac.forEach((f) => {
        commonDen = lcm2(commonDen, f.d || 1);
    });
    let ints = vecFrac.map((f) => Math.round((f.n * commonDen) / f.d));
    let commonGcd = 0;
    ints.forEach((v) => {
        if (v !== 0) commonGcd = commonGcd ? gcd2(commonGcd, Math.abs(v)) : Math.abs(v);
    });
    if (commonGcd > 1) ints = ints.map((v) => v / commonGcd);
    const firstNonZero = ints.find((v) => v !== 0) || 1;
    if (firstNonZero < 0) ints = ints.map((v) => -v);
    return ints.map((v) => new Frac(v, 1));
}

function buildNullSpaceDerivationSteps(rref, pivotCols, numVars, varLabels, paramPrefix = "t", startBadgeNum = 1) {
    const { freeCols, basis } = extractNullSpaceBasis(rref, pivotCols, numVars);
    const eqLines = extractRrefEquationLines(rref, numVars, varLabels, null, false);
    const cards = [];
    let stepNum = startBadgeNum;

    const pivotVarNames = pivotCols.map((c) => varLabels[c]);
    const freeVarNames = freeCols.map((c) => varLabels[c]);
    const paramLabels = freeCols.map((_, i) => `${paramPrefix}<sub>${i + 1}</sub>`);

    cards.push(
        renderStepCardHtml({
            badge: `Langkah ${stepNum++}`,
            title: "Tulis Ulang Sistem Persamaan Homogen dari RREF",
            desc: "Baca setiap baris tak nol pada matriks hasil OBE (RREF) menjadi persamaan linear dengan ruas kanan = 0:",
            bodyLines:
                eqLines.length > 0
                    ? eqLines.map((eq, idx) => `Persamaan ${idx + 1}: <strong>${eq}</strong>`)
                    : ["Seluruh baris bernilai nol (0 = 0), sehingga semua variabel bebas."]
        })
    );

    if (freeCols.length === 0) {
        cards.push(
            renderStepCardHtml({
                badge: `Langkah ${stepNum++}`,
                title: "Identifikasi Variabel Utama & Kesimpulan Solusi Tunggal",
                desc: `Seluruh ${numVars} variabel (${varLabels.join(", ")}) memiliki 1 utama (variabel pivot) dan tidak ada variabel bebas:`,
                bodyLines: [
                    ...varLabels.map((v) => `${v} = <strong>0</strong>`),
                    `Hanya ada solusi tunggal (trivial) <strong>(${varLabels.join(", ")})<sup>T</sup> = 0̄</strong>.`
                ]
            })
        );
        return { cards, freeCols, basis, nextStepNum: stepNum };
    }

    const paramAssigns = freeCols.map((fc, idx) => `${varLabels[fc]} = ${paramLabels[idx]}`);
    const solvedPivotLines = [];
    pivotCols.forEach((pCol, pRow) => {
        const paramCoeffs = freeCols.map((fc) => rref[pRow][fc].mul(new Frac(-1, 1)));
        const rhsExpr = formatLinearExprFromCoeffs(paramCoeffs, paramLabels);
        const rawRelCoeffs = freeCols.map((fc) => rref[pRow][fc].mul(new Frac(-1, 1)));
        const varExpr = formatLinearExprFromCoeffs(rawRelCoeffs, freeVarNames);
        solvedPivotLines.push(
            varExpr === "0"
                ? `${varLabels[pCol]} = <strong>0</strong>`
                : `${varLabels[pCol]} = ${varExpr} = <strong>${rhsExpr}</strong>`
        );
    });

    cards.push(
        renderStepCardHtml({
            badge: `Langkah ${stepNum++}`,
            title: "Pisahkan Variabel Utama (Pivot) & Variabel Bebas",
            desc: "Kolom yang memiliki 1 utama menjadi variabel utama, sedangkan kolom tanpa 1 utama dimisalkan sebagai parameter bebas:",
            bodyLines: [
                `Variabel utama (pivot): <strong>${pivotVarNames.length ? pivotVarNames.join(", ") : "Tidak ada"}</strong>`,
                `Variabel bebas (non-pivot): <strong>${freeVarNames.join(", ")}</strong> → misalkan <strong>${paramAssigns.join(", ")}</strong>`
            ]
        })
    );

    cards.push(
        renderStepCardHtml({
            badge: `Langkah ${stepNum++}`,
            title: "Nyatakan Variabel Utama ke dalam Parameter",
            desc: "Pindahkan suku variabel bebas ke ruas kanan untuk memperoleh nilai setiap variabel utama:",
            bodyLines: [...solvedPivotLines, ...paramAssigns.map((p) => `Parameter bebas: <strong>${p}</strong>`)]
        })
    );

    // Bentuk vektor solusi umum dan pemecahan kombinasi linear parameter
    const compExprs = Array.from({ length: numVars }, (_, idx) => {
        const pRow = pivotCols.indexOf(idx);
        if (pRow !== -1) {
            const coeffs = freeCols.map((fc) => rref[pRow][fc].mul(new Frac(-1, 1)));
            return formatLinearExprFromCoeffs(coeffs, paramLabels);
        }
        const fIdx = freeCols.indexOf(idx);
        return paramLabels[fIdx];
    });

    const generalVecHtml = renderColumnVectorHtml(compExprs);
    const decompTerms = basis.map((item, idx) => `${paramLabels[idx]}·${renderColumnVectorHtml(item.vector)}`).join(" + ");
    const vecVarCol = renderColumnVectorHtml(varLabels);

    cards.push(
        renderStepCardHtml({
            badge: `Langkah ${stepNum++}`,
            title: "Susun Vektor Solusi Umum & Faktorkan Parameter",
            desc: "Gabungkan seluruh variabel ke dalam vektor kolom lalu pisahkan koefisien masing-masing parameter:",
            bodyLines: [`${vecVarCol} = ${generalVecHtml}`, `= ${decompTerms}`]
        })
    );

    return { cards, freeCols, basis, paramLabels, nextStepNum: stepNum };
}

function computeRREF(rawMat, pivotColLimit = null, options = {}) {
    const { trackSymbolic = false, initialTitle = "Matriks Awal", initialDesc = "" } = options;
    const res = runObeReduction(rawMat, {
        mode: "rref",
        pivotColLimit,
        trackSymbolic,
        initialTitle,
        initialDesc
    });
    return {
        rref: res.mat,
        symBlock: res.symBlock,
        pivotCols: res.pivotCols,
        pivotPositions: res.pivotPositions,
        rank: res.rank,
        steps: res.steps
    };
}

function computeDeterminantWithSteps(rawSquareMat) {
    const res = runObeReduction(rawSquareMat, {
        mode: "determinant",
        initialTitle: "Matriks Koefisien Persegi (MK)",
        initialDesc:
            "Reduksi matriks menjadi bentuk segitiga atas. Pertukaran baris membalik tanda determinan (× −1), sedangkan operasi Bᵢ ± c·Bⱼ tidak mengubah nilai determinan."
    });
    return {
        det: res.det,
        sign: res.detSign,
        diagEntries: res.diagEntries,
        steps: res.steps
    };
}

function computeDeterminant(rawSquareMat) {
    return computeDeterminantWithSteps(rawSquareMat).det;
}

function extractNullSpaceBasis(rref, pivotCols, numVars) {
    const pivotSet = new Set(pivotCols);
    const freeCols = [];
    for (let c = 0; c < numVars; c++) {
        if (!pivotSet.has(c)) freeCols.push(c);
    }

    const basis = freeCols.map((freeCol) => {
        const vec = Array.from({ length: numVars }, () => new Frac(0, 1));
        vec[freeCol] = new Frac(1, 1);
        pivotCols.forEach((pCol, pRow) => {
            vec[pCol] = rref[pRow][freeCol].mul(new Frac(-1, 1));
        });
        return { freeCol, vector: vec };
    });

    return { freeCols, basis };
}

function renderDetBarsHtml(matFrac) {
    const rows = matFrac
        .map((row) => `<tr>${row.map((c) => `<td>${c.toHtml()}</td>`).join("")}</tr>`)
        .join("");
    return `<span class="vs-det-bars"><table><tbody>${rows}</tbody></table></span>`;
}

function updateActivePills(pills, attrName, activeValue) {
    pills.forEach((btn) => {
        const isActive = String(btn.dataset[attrName]) === String(activeValue);
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
}

function readValidatedInputs(container) {
    const inputs = Array.from(container.querySelectorAll("input.vs-num-input"));
    const values = [];
    let firstInvalid = null;

    inputs.forEach((inp) => {
        const parsed = parseNumericInput(inp.value);
        if (!parsed.valid) {
            inp.setAttribute("aria-invalid", "true");
            if (!firstInvalid) firstInvalid = inp;
        } else {
            inp.removeAttribute("aria-invalid");
            values.push(parsed.value);
        }
    });

    if (firstInvalid) {
        firstInvalid.focus();
        return { ok: false, values: [] };
    }
    return { ok: true, values };
}

export {
    Frac,
    toFracSafe,
    parseNumericInput,
    formatNumberWithCommas,
    escapeHtml,
    clearElement,
    formatVectorOverbarsHtml,
    renderAlignedSplHtml,
    render3DCartesianSvg,
    cloneFracMatrix,
    transposeFracMatrix,
    formatObeFormulaHtml,
    formatLinearExprFromCoeffs,
    formatMathAtom,
    renderStepCardHtml,
    renderSubphaseGroupHtml,
    renderAcademicStructureHtml,
    renderOpsBoxHtml,
    renderColumnVectorHtml,
    renderRowVectorHtml,
    renderSmallMatrix2x2Html,
    renderMatrixTableHtml,
    renderObeStepsHtml,
    extractRrefEquationLines,
    getLinCombVectorLabels,
    normalizeIntScalars,
    computeRREF,
    computeDeterminantWithSteps,
    computeDeterminant,
    extractNullSpaceBasis,
    buildNullSpaceDerivationSteps,
    renderDetBarsHtml,
    updateActivePills,
    readValidatedInputs
};
