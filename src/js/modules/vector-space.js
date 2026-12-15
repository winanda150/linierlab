/**
 * VECTOR-SPACE.JS - Modul Ruang Vektor, Subruang, Kombinasi Linear,
 * Membangun & Bebas Linear, Basis, Rank, Nulitas, dan Proyeksi 3D
 * (Materi Pertemuan 10 & 11 Aljabar Linier)
 */
(function (global) {
    "use strict";

    const App = (global.AljabarApp = global.AljabarApp || {});

    /* =========================================================
       1. HELPER ARITMATIKA & FORMAT MATEMATIKA EKSAK
       ========================================================= */

    function cloneFracMatrix(mat) {
        const { Frac } = App.Core;
        return mat.map((row) => row.map((cell) => new Frac(cell.n, cell.d)));
    }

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

    function formatObeFormulaHtml(str) {
        if (!str) return "";
        const { formatNumberWithCommas } = App.Core;
        return str.replace(
            /\(\s*([+-]?\d+)\s*\/\s*(\d+)\s*\)|(?<![bB]\d*)(?<=[+\-·*÷\s]|(?:\/\s*))([+-]?\d+)\/(\d+)(?![0-9/])/g,
            (match, n1, d1, n2, d2) => {
                const hadParens = n1 !== undefined;
                const rawN = hadParens ? n1 : n2;
                const d = hadParens ? d1 : d2;
                const isNeg = rawN.startsWith("-");
                const absN = isNeg || rawN.startsWith("+") ? rawN.slice(1) : rawN;
                const fmtN = formatNumberWithCommas ? formatNumberWithCommas(Number(absN)) : absN;
                const fmtD = formatNumberWithCommas ? formatNumberWithCommas(Number(d)) : d;
                const fracHtml = `${isNeg ? "−" : ""}<span class="formula-frac"><span class="formula-frac-num">${fmtN}</span><span class="formula-frac-bar" aria-hidden="true"></span><span class="formula-frac-den">${fmtD}</span></span>`;
                return hadParens && isNeg ? `(${fracHtml})` : fracHtml;
            }
        );
    }

    function formatLinearExprFromCoeffs(coeffs, varLabels) {
        const { Frac } = App.Core;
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

    function formatRowElimOp(targetRowIdx, pivotRowIdx, factor) {
        const { Frac } = App.Core;
        let opPart = "";
        if (factor.isOne()) opPart = `- B${pivotRowIdx + 1}`;
        else if (factor.mul(new Frac(-1, 1)).isOne()) opPart = `+ B${pivotRowIdx + 1}`;
        else if (factor.isNegative()) opPart = `+ ${factor.mul(new Frac(-1, 1)).toString()}·B${pivotRowIdx + 1}`;
        else opPart = `- ${factor.toString()}·B${pivotRowIdx + 1}`;
        return `B${targetRowIdx + 1} ${opPart}`;
    }

    function renderStepCardHtml(opts) {
        return App.Core.renderStepCardHtml(opts);
    }

    function renderSubphaseGroupHtml(tag, title, innerHtml) {
        return App.Core.renderSubphaseGroupHtml(tag, title, innerHtml);
    }

    function renderAcademicStructureHtml(opts) {
        return App.Core.renderAcademicStructureHtml({ idPrefix: "vs", ...opts });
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
                return `${conn}<div class="obe-op-row"><span class="${fClass}">${formatObeFormulaHtml(op.formula)}</span><span class="obe-op-explanation">${op.desc}</span></div>`;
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
        const { Frac } = App.Core;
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
        const { Frac } = App.Core;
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

    /* =========================================================
       2. MESIN KOMPUTASI INTI (PURE LOGIC - PECAHAN EKSAK)
       ========================================================= */

    /**
     * Menghitung Bentuk Eselon Baris Tereduksi (RREF) dengan pencatatan langkah OBE lengkap.
     * Jika trackSymbolic=true, ikut melacak matriks identitas di sisi kanan untuk menghasilkan
     * ekspresi simbolik sembarang vektor u = (u1, u2, ..., um)^T.
     */
    function computeRREF(rawMat, pivotColLimit = null, options = {}) {
        const { Frac, toFracSafe } = App.Core;
        const { trackSymbolic = false, initialTitle = "Matriks Awal", initialDesc = "" } = options;

        const m = rawMat.length;
        const totalCols = rawMat[0].length;
        const colLimit = pivotColLimit === null ? totalCols : Math.min(pivotColLimit, totalCols);

        const mat = rawMat.map((row) => row.map((v) => toFracSafe(v)));
        const sym = trackSymbolic
            ? Array.from({ length: m }, (_, r) => Array.from({ length: m }, (_, c) => new Frac(r === c ? 1 : 0, 1)))
            : null;

        const steps = [
            {
                type: "initial",
                title: initialTitle,
                operations: [],
                desc: initialDesc,
                mat: cloneFracMatrix(mat),
                symBlock: sym ? cloneFracMatrix(sym) : null
            }
        ];

        const { rowDividesCleanly, selectSmartPivotRow, formatPivotNormalizeOp, emitAdaptiveElimSteps } = App.Core;
        const pivotCols = [];
        const pivotPositions = [];
        let row = 0;

        const normalizePivotRow = (targetRow, targetCol) => {
            const pivotVal = mat[targetRow][targetCol];
            if (pivotVal.isOne()) return;
            for (let c = 0; c < totalCols; c++) {
                mat[targetRow][c] = mat[targetRow][c].div(pivotVal);
            }
            if (sym) {
                for (let c = 0; c < m; c++) {
                    sym[targetRow][c] = sym[targetRow][c].div(pivotVal);
                }
            }
            const { formula: opStr, desc: opDesc } = formatPivotNormalizeOp(targetRow, pivotVal);
            steps.push({
                type: "pivot_norm",
                title: `Normalisasi Pivot Baris ${targetRow + 1}`,
                operations: [{ formula: opStr, desc: opDesc }],
                desc: `Jadikan elemen pivot baris ${targetRow + 1} kolom ${targetCol + 1} bernilai 1:`,
                mat: cloneFracMatrix(mat),
                symBlock: sym ? cloneFracMatrix(sym) : null
            });
        };

        const eliminateRowRange = (targetRow, targetCol, rowStart, rowEnd, reverseOrder = false) => {
            const stepDir = reverseOrder ? -1 : 1;
            const startIdx = reverseOrder ? rowEnd - 1 : rowStart;
            const endCond = (r) => (reverseOrder ? r >= rowStart : r < rowEnd);
            const pivotVal = mat[targetRow][targetCol];
            const pending = [];
            for (let r = startIdx; endCond(r); r += stepDir) {
                if (r === targetRow || mat[r][targetCol].isZero()) continue;
                const factor = mat[r][targetCol].div(pivotVal);
                for (let c = 0; c < totalCols; c++) {
                    mat[r][c] = mat[r][c].sub(factor.mul(mat[targetRow][c]));
                }
                if (sym) {
                    for (let c = 0; c < m; c++) {
                        sym[r][c] = sym[r][c].sub(factor.mul(sym[targetRow][c]));
                    }
                }
                pending.push({
                    r,
                    factor,
                    op: {
                        formula: formatRowElimOp(r, targetRow, factor),
                        desc: `Nolkan elemen baris ${r + 1} kolom ${targetCol + 1} menggunakan Baris ${targetRow + 1}`
                    },
                    mat: cloneFracMatrix(mat),
                    symBlock: sym ? cloneFracMatrix(sym) : null
                });
            }
            emitAdaptiveElimSteps(steps, pending, {
                targetRow,
                targetCol,
                pivotVal,
                totalCols
            });
        };

        // Fase 1: Eliminasi maju ala ChatGPT (1 rumus per langkah; sederhanakan baris jika habis dibagi bulat, hindari pecahan)
        for (let col = 0; col < colLimit && row < m; col++) {
            const curVal = mat[row][col];
            const curCleanRow = !curVal.isZero() && !curVal.isOne() && ((curVal.n === -1 && curVal.d === 1) || (!sym && rowDividesCleanly(mat[row], curVal)));
            let pivotRow = row;
            if (!curCleanRow) {
                pivotRow = selectSmartPivotRow(mat, row, col);
                if (pivotRow === -1) continue;
            }

            if (pivotRow !== row) {
                const wasZeroPivot = mat[row][col].isZero();
                const tmp = mat[row];
                mat[row] = mat[pivotRow];
                mat[pivotRow] = tmp;
                if (sym) {
                    const tmpS = sym[row];
                    sym[row] = sym[pivotRow];
                    sym[pivotRow] = tmpS;
                }
                steps.push({
                    type: "pivot_swap",
                    title: `Pertukaran Baris (Pivot Kolom ${col + 1})`,
                    operations: [
                        {
                            formula: `B${row + 1} ↔ B${pivotRow + 1}`,
                            desc: wasZeroPivot
                                ? `Tukar Baris ${row + 1} dan Baris ${pivotRow + 1} karena elemen pivot bernilai 0`
                                : `Tukar Baris ${row + 1} dan Baris ${pivotRow + 1} agar pivot lebih sederhana (menghindari pecahan)`
                        }
                    ],
                    desc: wasZeroPivot
                        ? `Pindahkan baris non-nol ke baris ${row + 1}:`
                        : `Tukar baris agar eliminasi kolom ${col + 1} dapat memakai bilangan bulat:`,
                    mat: cloneFracMatrix(mat),
                    symBlock: sym ? cloneFracMatrix(sym) : null
                });
            }

            const pVal = mat[row][col];
            if (!pVal.isOne() && ((pVal.n === -1 && pVal.d === 1) || (!sym && rowDividesCleanly(mat[row], pVal)))) {
                normalizePivotRow(row, col);
            }

            eliminateRowRange(row, col, row + 1, m);

            pivotCols.push(col);
            pivotPositions.push([row, col]);
            row++;
        }

        // Fase 2: Normalkan seluruh pivot yang bukan 1 lalu eliminasi ke atas menjadi RREF
        for (let i = 0; i < pivotPositions.length; i++) {
            const [pRow, pCol] = pivotPositions[i];
            if (!mat[pRow][pCol].isOne()) {
                normalizePivotRow(pRow, pCol);
            }
        }
        for (let i = pivotPositions.length - 1; i >= 0; i--) {
            const [pRow, pCol] = pivotPositions[i];
            eliminateRowRange(pRow, pCol, 0, pRow, true);
        }

        return {
            rref: mat,
            symBlock: sym,
            pivotCols,
            pivotPositions,
            rank: pivotCols.length,
            steps
        };
    }

    /**
     * Menghitung determinan eksak matriks persegi n x n menggunakan reduksi baris (OBE) beserta langkah rinci.
     */
    function computeDeterminantWithSteps(rawSquareMat) {
        const { Frac, toFracSafe, selectSmartPivotRow, emitAdaptiveElimSteps } = App.Core;
        const n = rawSquareMat.length;
        const mat = rawSquareMat.map((row) => row.map((v) => toFracSafe(v)));
        let sign = 1;
        let det = new Frac(1, 1);
        const steps = [
            {
                type: "initial",
                title: "Matriks Koefisien Persegi (MK)",
                desc: "Reduksi matriks menjadi bentuk segitiga atas. Pertukaran baris membalik tanda determinan (× −1), sedangkan operasi Bᵢ ± c·Bⱼ tidak mengubah nilai determinan.",
                operations: [],
                mat: cloneFracMatrix(mat)
            }
        ];

        for (let col = 0; col < n; col++) {
            const pivotRow = selectSmartPivotRow(mat, col, col);
            if (pivotRow === -1) {
                steps.push({
                    type: "det_zero",
                    title: `Kolom ${col + 1} Tidak Memiliki Pivot Tak Nol`,
                    desc: `Semua elemen pada kolom ${col + 1} dari baris ${col + 1} ke bawah bernilai 0, sehingga terdapat elemen diagonal utama bernilai 0 dan det(MK) = 0.`,
                    operations: [],
                    mat: cloneFracMatrix(mat)
                });
                return { det: new Frac(0, 1), steps, diagEntries: [] };
            }
            if (pivotRow !== col) {
                const tmp = mat[col];
                mat[col] = mat[pivotRow];
                mat[pivotRow] = tmp;
                sign = -sign;
                steps.push({
                    type: "pivot_swap",
                    title: `Pertukaran Baris (Tanda × −1)`,
                    desc: `Tukar Baris ${col + 1} dengan Baris ${pivotRow + 1} agar pivot tak nol; tanda determinan saat ini = ${sign < 0 ? "−1" : "+1"}.`,
                    operations: [
                        {
                            formula: `B${col + 1} ↔ B${pivotRow + 1}`,
                            desc: `Kalikan faktor tanda dengan −1 (tanda kini ${sign < 0 ? "−" : "+"})`
                        }
                    ],
                    mat: cloneFracMatrix(mat)
                });
            }
            const pivot = mat[col][col];
            det = det.mul(pivot);

            const pending = [];
            for (let r = col + 1; r < n; r++) {
                const factor = mat[r][col].div(pivot);
                if (!factor.isZero()) {
                    for (let c = col; c < n; c++) {
                        mat[r][c] = mat[r][c].sub(factor.mul(mat[col][c]));
                    }
                    pending.push({
                        r,
                        factor,
                        op: {
                            formula: formatRowElimOp(r, col, factor),
                            desc: `Nolkan elemen (${r + 1}, ${col + 1}) menggunakan Baris ${col + 1} (determinan tetap)`
                        },
                        mat: cloneFracMatrix(mat)
                    });
                }
            }
            emitAdaptiveElimSteps(steps, pending, {
                targetRow: col,
                targetCol: col,
                pivotVal: pivot,
                totalCols: n,
                isDet: true
            });
        }

        const diagEntries = Array.from({ length: n }, (_, i) => mat[i][i]);
        const finalDet = sign < 0 ? det.mul(new Frac(-1, 1)) : det;
        return { det: finalDet, sign, diagEntries, steps };
    }

    function computeDeterminant(rawSquareMat) {
        return computeDeterminantWithSteps(rawSquareMat).det;
    }

    /**
     * Mengekstrak basis ruang nol (null space) dari hasil RREF matriks m x n.
     */
    function extractNullSpaceBasis(rref, pivotCols, numVars) {
        const { Frac } = App.Core;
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

    /**
     * Mode 1: Komputasi Ruang Euclides Orde n (R^n)
     */
    function computeEuclideanSpace(rawU, rawV, rawK) {
        const { Frac, toFracSafe, simplifySqrtFrac } = App.Core;
        const n = rawU.length;
        const u = rawU.map(toFracSafe);
        const v = rawV.map(toFracSafe);
        const k = toFracSafe(rawK);

        const sumVec = u.map((val, i) => val.add(v[i]));
        const diffVec = u.map((val, i) => val.sub(v[i]));
        const scaledU = u.map((val) => k.mul(val));

        let dotUV = new Frac(0, 1);
        let normU2 = new Frac(0, 1);
        let normV2 = new Frac(0, 1);
        let dist2 = new Frac(0, 1);

        for (let i = 0; i < n; i++) {
            dotUV = dotUV.add(u[i].mul(v[i]));
            normU2 = normU2.add(u[i].mul(u[i]));
            normV2 = normV2.add(v[i].mul(v[i]));
            dist2 = dist2.add(diffVec[i].mul(diffVec[i]));
        }

        return {
            dim: n,
            u,
            v,
            k,
            sumVec,
            diffVec,
            scaledU,
            dotUV,
            normU2,
            normV2,
            dist2,
            normU: simplifySqrtFrac(normU2),
            normV: simplifySqrtFrac(normV2),
            distance: simplifySqrtFrac(dist2)
        };
    }

    /**
     * Mode 2: Uji Kombinasi Linear w = k1*v1 + k2*v2 + ... + km*vm
     */
    function analyzeLinearCombination(rawVectors, rawTarget) {
        const { Frac, toFracSafe } = App.Core;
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
        const { Frac, toFracSafe } = App.Core;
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
        const { toFracSafe } = App.Core;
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

    /**
     * Mode 4: Basis Subruang
     * - task = "col_row_rank" (Hal. 33-35): Basis Ruang Kolom, Basis Ruang Baris (OBE A^T), & Rank
     * - task = "null_space" (Hal. 36-37): Basis Ruang Solusi & Nulitas dari SPL homogen Ax = 0
     */
    function analyzeMatrixSubspaces(rawMatrix, task = "all") {
        const { Frac, toFracSafe } = App.Core;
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
        const { Frac, toFracSafe } = App.Core;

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

    /* =========================================================
       3. VISUALISASI VEKTOR 3D KARTESIUS (SVG ISOMETRIK)
       ========================================================= */

    function render3DCartesianSvg(vectors, title = "Visualisasi Vektor Dimensi Tiga (R³)") {
        const { escapeHtml } = App.Core;
        const W = 460;
        const H = 370;
        const cx = 225;
        const cy = 205;

        // Tentukan skala otomatis berdasarkan nilai maksimum komponen
        let maxAbs = 2;
        vectors.forEach((item) => {
            item.coords.forEach((v) => {
                const a = Math.abs(v);
                if (a > maxAbs) maxAbs = a;
            });
        });
        const axisRange = Math.max(2, Math.ceil(maxAbs + 0.5));
        const unit = 122 / axisRange;

        // Proyeksi standar buku ajar 3D: +x kiri-bawah (-0.64, +0.46), +y kanan (+1, 0), +z atas (0, -1)
        const proj = (x, y, z) => ({
            px: cx + (-0.64 * x + 1.0 * y) * unit,
            py: cy + (0.46 * x - 1.0 * z) * unit
        });

        const palette = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#dc2626"];

        // Sumbu positif & negatif
        const xPos = proj(axisRange, 0, 0);
        const xNeg = proj(-axisRange * 0.72, 0, 0);
        const yPos = proj(0, axisRange, 0);
        const yNeg = proj(0, -axisRange * 0.72, 0);
        const zPos = proj(0, 0, axisRange);
        const zNeg = proj(0, 0, -axisRange * 0.65);

        let gridLines = "";
        const step = axisRange <= 4 ? 1 : Math.ceil(axisRange / 4);
        for (let t = -Math.floor(axisRange * 0.6); t <= axisRange; t += step) {
            if (t === 0) continue;
            const a1 = proj(t, -axisRange * 0.55, 0);
            const a2 = proj(t, axisRange, 0);
            gridLines += `<line x1="${a1.px.toFixed(1)}" y1="${a1.py.toFixed(1)}" x2="${a2.px.toFixed(1)}" y2="${a2.py.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`;
            const b1 = proj(-axisRange * 0.55, t, 0);
            const b2 = proj(axisRange, t, 0);
            gridLines += `<line x1="${b1.px.toFixed(1)}" y1="${b1.py.toFixed(1)}" x2="${b2.px.toFixed(1)}" y2="${b2.py.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`;
        }

        let markerDefs = "";
        let vecSvg = "";
        let legendHtml = "";

        vectors.forEach((item, idx) => {
            const color = item.color || palette[idx % palette.length];
            const [x, y, z] = item.coords;
            const p0 = proj(0, 0, 0);
            const pTip = proj(x, y, z);
            const pXY = proj(x, y, 0);
            const pX = proj(x, 0, 0);
            const pY = proj(0, y, 0);

            const mId = `vs-arrow-${idx}`;
            markerDefs += `
        <marker id="${mId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${color}" />
        </marker>
      `;

            // Garis bantu proyeksi putus-putus
            vecSvg += `
        <line x1="${pX.px.toFixed(1)}" y1="${pX.py.toFixed(1)}" x2="${pXY.px.toFixed(1)}" y2="${pXY.py.toFixed(1)}" stroke="${color}" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="3 3"/>
        <line x1="${pY.px.toFixed(1)}" y1="${pY.py.toFixed(1)}" x2="${pXY.px.toFixed(1)}" y2="${pXY.py.toFixed(1)}" stroke="${color}" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="3 3"/>
        <line x1="${pXY.px.toFixed(1)}" y1="${pXY.py.toFixed(1)}" x2="${pTip.px.toFixed(1)}" y2="${pTip.py.toFixed(1)}" stroke="${color}" stroke-opacity="0.45" stroke-width="1.3" stroke-dasharray="3 3"/>
        <circle cx="${pXY.px.toFixed(1)}" cy="${pXY.py.toFixed(1)}" r="2.3" fill="${color}" fill-opacity="0.5"/>
      `;

            // Panah vektor + penempatan label radial menjauh dari batang panah agar tidak bertumpuk
            const dx = pTip.px - p0.px;
            const dy = pTip.py - p0.py;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            // Dorong label 16px melewati ujung panah (sedikit geser vertikal jika sejajar sumbu)
            let lblX = pTip.px + ux * 16;
            let lblY = pTip.py + uy * 16 + 4;
            if (ux < -0.35 && uy > 0.2) {
                lblX -= 6;
                lblY += 4;
            }
            const anchor = ux < -0.25 ? "end" : ux > 0.25 ? "start" : "middle";

            vecSvg += `
        <line x1="${p0.px.toFixed(1)}" y1="${p0.py.toFixed(1)}" x2="${pTip.px.toFixed(1)}" y2="${pTip.py.toFixed(1)}" stroke="${color}" stroke-width="2.8" stroke-linecap="round" marker-end="url(#${mId})"/>
        <circle cx="${pTip.px.toFixed(1)}" cy="${pTip.py.toFixed(1)}" r="3.4" fill="${color}"/>
        <text x="${lblX.toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="${anchor}" fill="${color}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="800">${escapeHtml(item.label)}</text>
      `;

            legendHtml += `
        <span class="vec-legend-item">
          <span class="vec-legend-dot" style="background:${color}"></span>
          <span>${escapeHtml(item.label)} = (${x}, ${y}, ${z})</span>
        </span>
      `;
        });

        const ariaDesc = vectors.map((v) => `${v.label} = (${v.coords.join(", ")})`).join("; ");

        return `
      <figure class="vs-plot3d-card">
        <div class="vec-plot-header">
          <figcaption class="vec-plot-title">${escapeHtml(title)}</figcaption>
          <div class="vec-plot-legend">${legendHtml}</div>
        </div>
        <svg class="vs-plot3d-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik koordinat 3D untuk vektor: ${escapeHtml(ariaDesc)}">
          <title>${escapeHtml(title)}</title>
          <defs>
            <marker id="vs-axis-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#64748b" />
            </marker>
            ${markerDefs}
          </defs>
          <rect width="${W}" height="${H}" fill="#ffffff"/>
          ${gridLines}
          <!-- Sumbu Kartesius 3D -->
          <line x1="${xNeg.px.toFixed(1)}" y1="${xNeg.py.toFixed(1)}" x2="${xPos.px.toFixed(1)}" y2="${xPos.py.toFixed(1)}" stroke="#64748b" stroke-width="1.6" marker-end="url(#vs-axis-arrow)"/>
          <line x1="${yNeg.px.toFixed(1)}" y1="${yNeg.py.toFixed(1)}" x2="${yPos.px.toFixed(1)}" y2="${yPos.py.toFixed(1)}" stroke="#64748b" stroke-width="1.6" marker-end="url(#vs-axis-arrow)"/>
          <line x1="${zNeg.px.toFixed(1)}" y1="${zNeg.py.toFixed(1)}" x2="${zPos.px.toFixed(1)}" y2="${zPos.py.toFixed(1)}" stroke="#64748b" stroke-width="1.6" marker-end="url(#vs-axis-arrow)"/>
          <text x="${(xPos.px - 14).toFixed(1)}" y="${(xPos.py + 14).toFixed(1)}" fill="#334155" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="800">+x</text>
          <text x="${(yPos.px + 6).toFixed(1)}" y="${(yPos.py + 4).toFixed(1)}" fill="#334155" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="800">+y</text>
          <text x="${(zPos.px + 6).toFixed(1)}" y="${(zPos.py + 4).toFixed(1)}" fill="#334155" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="800">+z</text>
          <circle cx="${cx}" cy="${cy}" r="3" fill="#0f172a"/>
          <text x="${cx + 6}" y="${cy + 14}" fill="#64748b" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">O(0,0,0)</text>
          ${vecSvg}
        </svg>
      </figure>
    `;
    }

    /* =========================================================
       4. DATA REFERENSI 10 AKSIOMA RUANG VEKTOR
       ========================================================= */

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

    /* =========================================================
       5. INISIALISASI UI & PENGIKATAN EVENT DOM
       ========================================================= */

    function init() {
        const section = document.getElementById("section-vector-space");
        if (!section) return;

        const {
            clearElement,
            escapeHtml,
            formatVectorOverbarsHtml,
            parseNumericInput,
            renderAcademicStructureHtml,
            renderAlignedSplHtml,
            renderStepCardHtml,
            renderSubphaseGroupHtml
        } = App.Core;

        const state = {
            mode: "euclidean", // euclidean | lincomb | span | indep | basis | subspace_basis | subspace_test
            eucTask: "length_distance", // length_distance | add | scalar | dot
            eucDim: 4,
            lcTask: "target", // target | relation
            lcDim: 3,
            lcCount: 2,
            siSpace: "rn", // rn | m22
            siSetName: "S", // S | M | H
            siDim: 3,
            siCount: 3,
            sbTask: "col_row_rank", // col_row_rank | null_space
            sbRows: 3,
            sbCols: 4,
            subCase: "mat_zero_diag"
        };

        const modePills = Array.from(section.querySelectorAll(".vs-mode-pill"));
        const presetBtns = Array.from(section.querySelectorAll(".vs-preset-btn"));

        const panels = {
            euclidean: document.getElementById("vs-panel-euclidean"),
            lincomb: document.getElementById("vs-panel-lincomb"),
            span_indep: document.getElementById("vs-panel-span-indep"),
            subspace_basis: document.getElementById("vs-panel-subspace-basis"),
            subspace_test: document.getElementById("vs-panel-subspace-test")
        };

        const computeBtn = document.getElementById("vs-btn-compute");
        const errorBox = document.getElementById("vs-error-box");
        const resultArea = document.getElementById("vs-result-area");
        const resultOutput = document.getElementById("vs-result-output");

        // Sub-kontrol dinamis
        const eucTaskPills = Array.from(section.querySelectorAll(".vs-euc-task-pill"));
        const eucDimPills = Array.from(section.querySelectorAll(".vs-euc-dim-pill"));
        const lcTaskPills = Array.from(section.querySelectorAll(".vs-lc-task-pill"));
        const lcDimPills = Array.from(section.querySelectorAll(".vs-lc-dim-pill"));
        const lcCountPills = Array.from(section.querySelectorAll(".vs-lc-count-pill"));
        const siSpacePills = Array.from(section.querySelectorAll(".vs-si-space-pill"));
        const siSetPills = Array.from(section.querySelectorAll(".vs-si-set-pill"));
        const siDimPills = Array.from(section.querySelectorAll(".vs-si-dim-pill"));
        const siCountPills = Array.from(section.querySelectorAll(".vs-si-count-pill"));
        const sbTaskPills = Array.from(section.querySelectorAll(".vs-sb-task-pill"));
        const sbRowPills = Array.from(section.querySelectorAll(".vs-sb-row-pill"));
        const sbColPills = Array.from(section.querySelectorAll(".vs-sb-col-pill"));
        const subCasePills = Array.from(section.querySelectorAll(".vs-sub-case-pill"));

        function showError(title, desc) {
            if (!errorBox) return;
            errorBox.innerHTML = `<div class="error-title">${escapeHtml(title)}</div><div class="error-desc">${escapeHtml(desc)}</div>`;
            errorBox.classList.remove("hidden");
            if (resultArea) resultArea.classList.add("hidden");
        }

        function hideError() {
            if (errorBox) errorBox.classList.add("hidden");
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

        /* ---------------- RENDER INPUT GRIDS ---------------- */

        const EUC_PANEL_SUB = {
            length_distance: "Menentukan panjang vektor ‖ū‖ &amp; ‖v̄‖ serta jarak antara kedua vektor d(ū, v̄) = ‖ū − v̄‖ dalam bentuk akar eksak (hal. 5–6).",
            add: "Menentukan hasil penjumlahan dua vektor pada ruang Euclides: ū + v̄ = (u₁ + v₁, …, uₙ + vₙ) (hal. 5).",
            scalar: "Menentukan hasil perkalian vektor dengan skalar riil sebarang: kū = (ku₁, …, kuₙ) (hal. 5).",
            dot: "Menentukan hasil perkalian titik (Euclidean inner product): ū • v̄ = u₁v₁ + u₂v₂ + … + uₙvₙ (hal. 5)."
        };

        function updateEuclideanUiMeta() {
            const subEl = document.getElementById("vs-euc-panel-sub");
            const scalarBar = document.getElementById("vs-euc-scalar-bar");
            if (subEl && EUC_PANEL_SUB[state.eucTask]) {
                subEl.innerHTML = formatVectorOverbarsHtml(EUC_PANEL_SUB[state.eucTask]);
            }
            if (scalarBar) {
                scalarBar.classList.toggle("hidden", state.eucTask !== "scalar");
            }
        }

        function renderEuclideanInputs(uVals = null, vVals = null, kVal = null) {
            updateEuclideanUiMeta();
            const host = document.getElementById("vs-euc-inputs-host");
            const kInput = document.getElementById("vs-euc-scalar-k");
            if (!host) return;
            if (kInput && kVal !== null) kInput.value = String(kVal);

            const n = state.eucDim;
            const defaultU = n === 4 ? [1, 1, 2, 3] : n === 3 ? [2, 4, 6] : Array.from({ length: n }, (_, i) => i + 1);
            const defaultV = n === 4 ? [2, 2, 1, 1] : n === 3 ? [3, -1, 2] : Array.from({ length: n }, (_, i) => n - i);

            const uArr = uVals && uVals.length === n ? uVals : defaultU;
            const vArr = vVals && vVals.length === n ? vVals : defaultV;
            const axes = n <= 3 ? ["x", "y", "z"] : Array.from({ length: n }, (_, i) => `x${i + 1}`);

            const buildBox = (idPrefix, title, badge, arr) => `
        <div class="vs-vector-box">
          <div class="vs-vector-box-title">
            <span>${title}</span>
            <span class="vs-vector-badge">${badge}</span>
          </div>
          <div class="vs-comp-grid">
            ${arr
                .map(
                    (val, idx) => `
              <div class="vs-comp-field">
                <label class="vs-comp-label" for="${idPrefix}-${idx}">${axes[idx]}</label>
                <input type="text" id="${idPrefix}-${idx}" class="vs-num-input" value="${escapeHtml(val)}" autocomplete="off" spellcheck="false">
              </div>
            `
                )
                .join("")}
          </div>
        </div>
      `;

            const boxesHtml =
                state.eucTask === "scalar"
                    ? buildBox("vs-euc-u", "Vektor ū", `R${n}`, uArr)
                    : buildBox("vs-euc-u", "Vektor ū", `R${n}`, uArr) + buildBox("vs-euc-v", "Vektor v̄", `R${n}`, vArr);

            host.innerHTML = formatVectorOverbarsHtml(boxesHtml);
        }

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

        /* ---------------- EKSEKUSI & RENDER HASIL ---------------- */

        function runEuclidean() {
            const host = document.getElementById("vs-euc-inputs-host");
            const kInput = document.getElementById("vs-euc-scalar-k");
            const task = state.eucTask || "length_distance";
            const check = readValidatedInputs(host);
            const parsedK = task === "scalar" ? parseNumericInput(kInput ? kInput.value : "2") : { valid: true, value: 1 };
            if (!check.ok || !parsedK.valid) {
                if (kInput && !parsedK.valid) kInput.setAttribute("aria-invalid", "true");
                showError(
                    "Input Komponen Tidak Valid",
                    task === "scalar"
                        ? "Pastikan seluruh komponen vektor dan skalar k berisi bilangan bulat, desimal, atau pecahan (misal 1/2)."
                        : "Pastikan seluruh komponen vektor berisi bilangan bulat, desimal, atau pecahan (misal 1/2)."
                );
                return;
            }
            if (kInput) kInput.removeAttribute("aria-invalid");

            const n = state.eucDim;
            const uRaw = check.values.slice(0, n);
            const vRaw = task === "scalar" ? Array(n).fill(0) : check.values.slice(n, 2 * n);
            const res = computeEuclideanSpace(uRaw, vRaw, parsedK.value);

            const sqExprList = (vec) => vec.map((c) => `${formatMathAtom(c)}²`).join(" + ");
            const sqValList = (vec) => vec.map((c) => c.mul(c).toMathDisplayHtml()).join(" + ");
            const decHint = (sqrtObj) =>
                sqrtObj.isExactRational ? "" : ` <span class="vec-dec-hint">(≈ ${sqrtObj.decimal.toFixed(4)})</span>`;

            if (task === "add") {
                const sumExprComps = res.u.map((c, i) => `${c.toMathDisplayHtml()} + ${formatMathAtom(res.v[i])}`);
                const plot3DHtml =
                    n === 3
                        ? render3DCartesianSvg(
                              [
                                  { label: "u", coords: res.u.map((c) => c.n / c.d), color: "#2563eb" },
                                  { label: "v", coords: res.v.map((c) => c.n / c.d), color: "#059669" },
                                  { label: "u+v", coords: res.sumVec.map((c) => c.n / c.d), color: "#d97706" }
                              ],
                              "Visualisasi Penjumlahan Vektor ū + v̄ di R³"
                          )
                        : "";
                const stepHtml = renderStepCardHtml({
                    badge: "Langkah 1",
                    title: "Penjumlahan Vektor ū + v̄",
                    desc: "Jumlahkan setiap komponen yang bersesuaian (u₁ + v₁, u₂ + v₂, …, uₙ + vₙ):",
                    bodyLines: [
                        `ū + v̄ = ${renderRowVectorHtml(res.u)} + ${renderRowVectorHtml(res.v)}`,
                        `= ${renderRowVectorHtml(sumExprComps)} = <span class="vec-formula-highlight">${renderRowVectorHtml(res.sumVec)}</span>`
                    ]
                });
                const verdictHtml = `
          <div class="vs-verdict-card vs-verdict-card--primary">
            <span class="vs-verdict-kicker">Hasil Penjumlahan Ruang Euclides R<sup>${n}</sup></span>
            <div class="vs-verdict-main">ū + v̄ = ${renderRowVectorHtml(res.sumVec)}</div>
          </div>
        `;
                resultOutput.innerHTML = renderAcademicStructureHtml({
                    diketahuiTitle: `Vektor pada Ruang Euclides R<sup>${n}</sup>`,
                    diketahuiLines: [
                        `Ruang vektor: <strong>R<sup>${n}</sup></strong>`,
                        `Vektor ū = <strong>${renderRowVectorHtml(res.u)}</strong>`,
                        `Vektor v̄ = <strong>${renderRowVectorHtml(res.v)}</strong>`
                    ],
                    ditanyaTitle: "Operasi yang Dicari",
                    ditanyaLines: [`Tentukan hasil penjumlahan <strong>ū + v̄</strong>.`],
                    penyelesaianHtml: `<div class="obe-steps-container">${stepHtml}</div>${plot3DHtml}`,
                    kesimpulanTitle: `Kesimpulan Penjumlahan di R<sup>${n}</sup>`,
                    kesimpulanLines: [`Jadi, hasil penjumlahan kedua vektor adalah <span class="vec-formula-highlight">ū + v̄ = ${renderRowVectorHtml(res.sumVec)}</span>.`],
                    verdictHtml
                });
                return;
            }

            if (task === "scalar") {
                const scaleExprComps = res.u.map((c) => `${formatMathAtom(res.k)}·${formatMathAtom(c)}`);
                const plot3DHtml =
                    n === 3
                        ? render3DCartesianSvg(
                              [
                                  { label: "u", coords: res.u.map((c) => c.n / c.d), color: "#2563eb" },
                                  { label: "ku", coords: res.scaledU.map((c) => c.n / c.d), color: "#d97706" }
                              ],
                              "Visualisasi Perkalian Skalar kū di R³"
                          )
                        : "";
                const stepHtml = renderStepCardHtml({
                    badge: "Langkah 1",
                    title: "Perkalian dengan Skalar Riil (kū)",
                    desc: "Kalikan skalar k dengan setiap komponen vektor ū: kū = (ku₁, ku₂, …, kuₙ):",
                    bodyLines: [
                        `${res.k.toMathDisplayHtml()}·ū = ${res.k.toMathDisplayHtml()}·${renderRowVectorHtml(res.u)}`,
                        `= ${renderRowVectorHtml(scaleExprComps)} = <span class="vec-formula-highlight">${renderRowVectorHtml(res.scaledU)}</span>`
                    ]
                });
                const verdictHtml = `
          <div class="vs-verdict-card vs-verdict-card--primary">
            <span class="vs-verdict-kicker">Hasil Perkalian Skalar Ruang Euclides R<sup>${n}</sup></span>
            <div class="vs-verdict-main">${res.k.toMathDisplayHtml()}·ū = ${renderRowVectorHtml(res.scaledU)}</div>
          </div>
        `;
                resultOutput.innerHTML = renderAcademicStructureHtml({
                    diketahuiTitle: `Vektor & Skalar pada Ruang Euclides R<sup>${n}</sup>`,
                    diketahuiLines: [
                        `Ruang vektor: <strong>R<sup>${n}</sup></strong>`,
                        `Vektor ū = <strong>${renderRowVectorHtml(res.u)}</strong>`,
                        `Skalar riil k = <strong>${res.k.toMathDisplayHtml()}</strong>`
                    ],
                    ditanyaTitle: "Operasi yang Dicari",
                    ditanyaLines: [`Tentukan hasil perkalian skalar <strong>k·ū</strong>.`],
                    penyelesaianHtml: `<div class="obe-steps-container">${stepHtml}</div>${plot3DHtml}`,
                    kesimpulanTitle: `Kesimpulan Perkalian Skalar di R<sup>${n}</sup>`,
                    kesimpulanLines: [`Jadi, hasil perkalian skalar adalah <span class="vec-formula-highlight">${res.k.toMathDisplayHtml()}·ū = ${renderRowVectorHtml(res.scaledU)}</span>.`],
                    verdictHtml
                });
                return;
            }

            if (task === "dot") {
                const dotTerms = res.u.map((c, i) => `${formatMathAtom(c)}·${formatMathAtom(res.v[i])}`).join(" + ");
                const dotProducts = res.u.map((c, i) => formatMathAtom(c.mul(res.v[i]))).join(" + ");
                const stepHtml = renderStepCardHtml({
                    badge: "Langkah 1",
                    title: "Perkalian Titik (Euclidean Inner Product)",
                    desc: "Kalikan setiap komponen bersesuaian lalu jumlahkan: ū • v̄ = u₁v₁ + u₂v₂ + … + uₙvₙ:",
                    bodyLines: [
                        `ū • v̄ = ${dotTerms}`,
                        `= ${dotProducts} = <span class="vec-formula-highlight">${res.dotUV.toMathDisplayHtml()}</span>`
                    ]
                });
                const verdictHtml = `
          <div class="vs-verdict-card vs-verdict-card--primary">
            <span class="vs-verdict-kicker">Hasil Perkalian Titik di R<sup>${n}</sup></span>
            <div class="vs-verdict-main">ū • v̄ = ${res.dotUV.toMathDisplayHtml()}</div>
          </div>
        `;
                resultOutput.innerHTML = renderAcademicStructureHtml({
                    diketahuiTitle: `Vektor pada Ruang Euclides R<sup>${n}</sup>`,
                    diketahuiLines: [
                        `Ruang vektor: <strong>R<sup>${n}</sup></strong>`,
                        `Vektor ū = <strong>${renderRowVectorHtml(res.u)}</strong>`,
                        `Vektor v̄ = <strong>${renderRowVectorHtml(res.v)}</strong>`
                    ],
                    ditanyaTitle: "Operasi yang Dicari",
                    ditanyaLines: [`Tentukan hasil perkalian titik (<em>Euclidean inner product</em>) <strong>ū • v̄</strong>.`],
                    penyelesaianHtml: `<div class="obe-steps-container">${stepHtml}</div>`,
                    kesimpulanTitle: `Kesimpulan Perkalian Titik di R<sup>${n}</sup>`,
                    kesimpulanLines: [`Jadi, hasil perkalian titik adalah <span class="vec-formula-highlight">ū • v̄ = ${res.dotUV.toMathDisplayHtml()}</span>.`],
                    verdictHtml
                });
                return;
            }

            // Default: Panjang Vektor & Jarak Dua Vektor (Slide 5–6)
            const sumTermsDist = res.u.map((c, i) => `(${c.toMathDisplayHtml()} − ${formatMathAtom(res.v[i])})²`).join(" + ");
            const diffSqTerms = sqExprList(res.diffVec);
            const diffSqValues = sqValList(res.diffVec);
            const plot3DHtml =
                n === 3
                    ? render3DCartesianSvg(
                          [
                              { label: "u", coords: res.u.map((c) => c.n / c.d), color: "#2563eb" },
                              { label: "v", coords: res.v.map((c) => c.n / c.d), color: "#059669" }
                          ],
                          "Visualisasi Vektor ū dan v̄ pada Koordinat Kartesius 3D (R³)"
                      )
                    : "";

            const eucStepsHtml = [
                renderStepCardHtml({
                    badge: "Langkah 1",
                    title: "Panjang Vektor ‖ū‖ dan ‖v̄‖",
                    desc: "Hitung panjang masing-masing vektor dengan rumus ‖ū‖ = (ū • ū)¹/² = √(u₁² + u₂² + … + uₙ²):",
                    bodyLines: [
                        `‖ū‖ = (ū • ū)<sup>1/2</sup> = √(${sqExprList(res.u)}) = √(${sqValList(res.u)}) = √(${res.normU2.toMathDisplayHtml()}) = <span class="vec-formula-highlight">${res.normU.html}${decHint(res.normU)}</span>`,
                        `‖v̄‖ = (v̄ • v̄)<sup>1/2</sup> = √(${sqExprList(res.v)}) = √(${sqValList(res.v)}) = √(${res.normV2.toMathDisplayHtml()}) = <span class="vec-formula-highlight">${res.normV.html}${decHint(res.normV)}</span>`
                    ]
                }),
                renderStepCardHtml({
                    badge: "Langkah 2",
                    title: "Jarak Kedua Vektor d(ū, v̄)",
                    desc: "Hitung jarak antara kedua vektor dengan rumus d(ū, v̄) = ‖ū − v̄‖ = √((u₁ − v₁)² + … + (uₙ − vₙ)²):",
                    bodyLines: [
                        `d(ū, v̄) = ‖ū − v̄‖ = √(${sumTermsDist})`,
                        `= √(${diffSqTerms}) = √(${diffSqValues}) = √(${res.dist2.toMathDisplayHtml()}) = <span class="vec-formula-highlight">${res.distance.html}${decHint(res.distance)}</span>`
                    ]
                })
            ].join("");

            const eucVerdictHtml = `
        <div class="vs-verdict-card vs-verdict-card--primary">
          <span class="vs-verdict-kicker">Hasil Panjang &amp; Jarak Vektor di R<sup>${n}</sup></span>
          <div class="vs-verdict-main">Panjang Vektor &amp; Jarak Kedua Vektor di R<sup>${n}</sup></div>
          <div class="vs-verdict-pills">
            <span class="vs-verdict-pill">‖ū‖ = ${res.normU.html}</span>
            <span class="vs-verdict-pill">‖v̄‖ = ${res.normV.html}</span>
            <span class="vs-verdict-pill">d(ū, v̄) = ${res.distance.html}</span>
          </div>
        </div>
      `;

            resultOutput.innerHTML = renderAcademicStructureHtml({
                diketahuiTitle: `Vektor pada Ruang Euclides R<sup>${n}</sup>`,
                diketahuiLines: [
                    `Ruang vektor: <strong>R<sup>${n}</sup></strong>`,
                    `Vektor ū = <strong>${renderRowVectorHtml(res.u)}</strong>`,
                    `Vektor v̄ = <strong>${renderRowVectorHtml(res.v)}</strong>`
                ],
                ditanyaTitle: "Besaran yang Dicari",
                ditanyaLines: [
                    `a. Panjang vektor <strong>‖ū‖</strong> dan <strong>‖v̄‖</strong>`,
                    `b. Jarak antara kedua vektor <strong>d(ū, v̄) = ‖ū − v̄‖</strong>`
                ],
                penyelesaianHtml: `<div class="obe-steps-container">${eucStepsHtml}</div>${plot3DHtml}`,
                kesimpulanTitle: `Kesimpulan Panjang &amp; Jarak di R<sup>${n}</sup>`,
                kesimpulanLines: [
                    `Dari perhitungan di atas diperoleh:`,
                    `1. Panjang vektor: <strong>‖ū‖ = ${res.normU.html}</strong>${decHint(res.normU)} dan <strong>‖v̄‖ = ${res.normV.html}</strong>${decHint(res.normV)}.`,
                    `2. Jarak kedua vektor: <span class="vec-formula-highlight">d(ū, v̄) = ${res.distance.html}${decHint(res.distance)}</span>.`
                ],
                verdictHtml: eucVerdictHtml
            });
        }

        function runLinCombRelation(vecs, n, k) {
            const { Frac } = App.Core;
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

        function runSpanIndep(taskMode = "basis") {
            const { Frac, toFracSafe } = App.Core;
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

            // Helper menyusun Tahap 1 untuk kombinasi linear terhadap vektor/matriks sembarang (Membangun & Basis)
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
            if (taskMode === "indep") {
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
                return;
            }

            // ---------------- MODE C: UJI BASIS — HAL. 29–32, 38–39 ----------------
            const setupStepsHtml = buildArbitrarySetupHtml();
            let stage2Html = "";

            if (res.detRes) {
                const detCards = res.detRes.steps
                    .map((st, idx) =>
                        renderStepCardHtml({
                            badge: idx === 0 ? "Awal" : `Langkah ${idx}`,
                            title: st.title,
                            desc: st.desc,
                            opsBoxHtml: renderOpsBoxHtml(st.operations, st.type),
                            matrixCaption: idx === 0 ? "Matriks Koefisien (MK) Awal" : "Matriks Hasil Reduksi",
                            matrixHtml: renderMatrixTableHtml(st.mat)
                        })
                    )
                    .join("");

                let detSummaryCard = "";
                if (res.detRes.diagEntries.length > 0) {
                    const signPrefix = res.detRes.sign < 0 ? "(−1) · " : "";
                    const diagProd = res.detRes.diagEntries.map((d) => formatMathAtom(d)).join(" · ");
                    detSummaryCard = renderStepCardHtml({
                        badge: "Hasil det",
                        title: "Hitung Determinan Matriks Koefisien det(MK)",
                        desc: "Kalikan faktor tanda pertukaran baris dengan diagonal utama matriks segitiga atas:",
                        bodyLines: [
                            `det(MK) = ${signPrefix}${diagProd} = <span class="vec-formula-highlight">${res.detVal.toMathDisplayHtml()}</span>`
                        ]
                    });
                } else {
                    detSummaryCard = renderStepCardHtml({
                        badge: "Hasil det",
                        title: "Hitung Determinan Matriks Koefisien det(MK)",
                        desc: "Karena terdapat kolom tanpa pivot tak nol sehingga terbentuk baris nol pada matriks segitiga atas:",
                        bodyLines: [
                            `det(MK) = <span class="vec-formula-highlight">0</span>`
                        ]
                    });
                }

                stage2Html = renderSubphaseGroupHtml(
                    "Tahap 2",
                    "Perhitungan Determinan Matriks Koefisien det(MK)",
                    `<div class="obe-steps-container">${detCards}${detSummaryCard}</div>`
                );
            } else {
                stage2Html = renderSubphaseGroupHtml(
                    "Tahap 2",
                    "Operasi Baris Elementer (OBE)",
                    `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefRes.steps, {
                        symbolicVarLabels: res.varLabels,
                        highlightFinalPivots: res.rrefRes.pivotPositions
                    })}</div>`
                );
            }

            const plot3DHtml =
                !isM22 && n === 3
                    ? render3DCartesianSvg(
                          res.vectors.map((vec, idx) => ({
                              label: `v${idx + 1}`,
                              coords: vec.map((c) => c.n / c.d)
                          })),
                          `Visualisasi Himpunan Vektor di R³ (${res.isBasis ? "Basis R³" : "Bukan Basis R³"})`
                      )
                    : "";

            const zeroVarAssigns = res.varLabels.map((v) => `${v} = 0`).join(", ");
            const kesimpulanLines =
                res.detVal !== null
                    ? !res.detVal.isZero()
                        ? [
                              `Karena diperoleh <strong>det(MK) = ${res.detVal.toMathDisplayHtml()} ≠ 0</strong>, maka:`,
                              `1. SPL mempunyai solusi untuk setiap nilai ${res.varLabels.join(", ")}, sehingga <strong>${setLabel} membangun ${spaceLabel}</strong>.`,
                              `2. Ketika ${zeroVarAssigns}, SPL homogen hanya mempunyai solusi tunggal (nol), sehingga <strong>${setLabel} bebas linear</strong>.`,
                              `Jadi, karena ${setLabel} membangun dan bebas linear, <span class="vec-formula-highlight">himpunan ${setLabel} merupakan basis bagi ${spaceLabel}</span>.`
                          ]
                        : [
                              `Karena diperoleh <strong>det(MK) = 0</strong>, maka:`,
                              `1. SPL tidak selalu mempunyai solusi untuk setiap nilai ${res.varLabels.join(", ")}, sehingga <strong>${setLabel} tidak membangun ${spaceLabel}</strong>.`,
                              `2. Ketika ${zeroVarAssigns}, SPL homogen mempunyai banyak solusi (tidak tunggal), sehingga <strong>${setLabel} tidak bebas linear (bergantung linear)</strong>.`,
                              `Jadi, karena ${setLabel} tidak membangun dan tidak bebas linear, <span class="vec-formula-highlight vec-formula-highlight--danger">himpunan ${setLabel} bukan merupakan basis bagi ${spaceLabel}</span>.`
                          ]
                    : [
                          `Dari hasil OBE diperoleh <strong>rank = ${res.rrefRes.rank}</strong>:`,
                          `1. ${res.spansSpace ? `Rank = ${res.rrefRes.rank} sama dengan dimensi ruang (${n}), sehingga <strong>${setLabel} membangun ${spaceLabel}</strong>.` : `Rank = ${res.rrefRes.rank} lebih kecil dari dimensi ruang (${n}), sehingga <strong>${setLabel} tidak membangun ${spaceLabel}</strong>.`}`,
                          `2. ${res.isIndependent ? `Rank = ${res.rrefRes.rank} sama dengan jumlah vektor (${k}), sehingga <strong>${setLabel} bebas linear</strong>.` : `Rank = ${res.rrefRes.rank} lebih kecil dari jumlah vektor (${k}), sehingga <strong>${setLabel} tidak bebas linear (bergantung linear)</strong>.`}`,
                          `Jadi, <span class="vec-formula-highlight${res.isBasis ? "" : " vec-formula-highlight--danger"}">himpunan ${setLabel} ${res.isBasis ? "merupakan basis" : "bukan merupakan basis"} bagi ${spaceLabel}</span>.`
                      ];

            const verdictHtml = `
        <div class="vs-verdict-card ${res.isBasis ? "vs-verdict-card--success" : "vs-verdict-card--danger"}">
          <span class="vs-verdict-kicker">Hasil Uji Basis (${spaceLabel})</span>
          <div class="vs-verdict-main">Himpunan ${setLabel} ${res.isBasis ? "Merupakan Basis" : "Bukan Basis"} bagi ${spaceLabel}</div>
          <div class="vs-verdict-pills">
            <span class="vs-verdict-pill">${res.spansSpace ? `✓ Membangun ${spaceLabel}` : `✕ Tidak Membangun ${spaceLabel}`}</span>
            <span class="vs-verdict-pill">${res.isIndependent ? "✓ Bebas Linear" : "✕ Bergantung Linear"}</span>
            ${res.detVal !== null ? `<span class="vs-verdict-pill">det(MK) = ${res.detVal.toMathDisplayHtml()}</span>` : `<span class="vs-verdict-pill">${res.rrefRes.rank} Satu Utama (${n} Baris, ${k} Vektor)</span>`}
          </div>
        </div>
      `;

            resultOutput.innerHTML = renderAcademicStructureHtml({
                diketahuiTitle: `Himpunan ${setLabel} di ${spaceLabel}`,
                diketahuiLines: diketahuiItems,
                ditanyaTitle: "Pemeriksaan Basis Ruang Vektor",
                ditanyaLines: [`Apakah himpunan <strong>${setLabel}</strong> merupakan <strong>basis</strong> bagi ${spaceLabel}?`],
                penyelesaianHtml: [
                    renderSubphaseGroupHtml(
                        "Tahap 1",
                        "Penyusunan Kombinasi Linear & SPL",
                        `<div class="obe-steps-container">${setupStepsHtml}</div>`
                    ),
                    stage2Html,
                    plot3DHtml
                ]
                    .filter(Boolean)
                    .join(""),
                kesimpulanTitle: `Kesimpulan Uji Basis (${spaceLabel})`,
                kesimpulanLines,
                verdictHtml
            });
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

            if (state.subCase === "plane_offset" && App.Core.toFracSafe(params.d).isZero()) {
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

        function computeActiveMode() {
            hideError();
            clearElement(resultOutput);
            try {
                if (state.mode === "euclidean") runEuclidean();
                else if (state.mode === "lincomb") runLinComb();
                else if (state.mode === "span" || state.mode === "indep" || state.mode === "basis") runSpanIndep(state.mode);
                else if (state.mode === "subspace_basis") runSubspaceBasis();
                else if (state.mode === "subspace_test") runSubspaceTest();

                if (resultOutput.childElementCount > 0 && resultArea) {
                    resultArea.classList.remove("hidden");
                }
            } catch (err) {
                showError("Gagal Memproses Perhitungan", err.message || "Terjadi kesalahan komputasi.");
            }
        }

        /* ---------------- PERGANTIAN MODE & PRESET SLIDE ---------------- */

        const SI_PANEL_META = {
            span: {
                title: "Uji Membangun (Span)",
                sub: "Menguji apakah himpunan S = { v̄₁, v̄₂, … } membangun ruang vektor menggunakan vektor sembarang <strong>ū</strong> dan OBE simbolik (hal. 20–22)."
            },
            indep: {
                title: "Uji Bebas Linear &amp; Bergantung Linear",
                sub: "Menguji apakah himpunan vektor saling bebas linear atau bergantung linear melalui SPL homogen k₁v̄₁ + … = 0̄ dan OBE (hal. 23–28)."
            },
            basis: {
                title: "Uji Basis Ruang Vektor",
                sub: "Menguji apakah himpunan merupakan basis ruang vektor (syarat membangun &amp; bebas linear) melalui <code>det(MK)</code> atau OBE simbolik (hal. 29–32, 38–39)."
            }
        };

        function setMode(newMode) {
            state.mode = newMode;
            updateActivePills(modePills, "mode", newMode);
            const activePanelKey = newMode === "span" || newMode === "indep" || newMode === "basis" ? "span_indep" : newMode;
            Object.keys(panels).forEach((key) => {
                if (panels[key]) panels[key].classList.toggle("hidden", key !== activePanelKey);
            });
            if (SI_PANEL_META[newMode]) {
                const titleEl = document.getElementById("vs-si-panel-title");
                const subEl = document.getElementById("vs-si-panel-sub");
                if (titleEl) titleEl.innerHTML = formatVectorOverbarsHtml(SI_PANEL_META[newMode].title);
                if (subEl) subEl.innerHTML = formatVectorOverbarsHtml(SI_PANEL_META[newMode].sub);
            }
            hideError();
            if (resultArea) resultArea.classList.add("hidden");
        }

        function applyPreset(presetId) {
            if (presetId === "euc_r4") {
                setMode("euclidean");
                state.eucTask = "length_distance";
                state.eucDim = 4;
                updateActivePills(eucTaskPills, "euctask", "length_distance");
                updateActivePills(eucDimPills, "dim", 4);
                renderEuclideanInputs([1, 1, 2, 3], [2, 2, 1, 1], 2);
                computeActiveMode();
            } else if (presetId === "lc_yes") {
                setMode("lincomb");
                state.lcTask = "target";
                state.lcDim = 3;
                state.lcCount = 2;
                updateActivePills(lcTaskPills, "lctask", "target");
                updateActivePills(lcDimPills, "dim", 3);
                updateActivePills(lcCountPills, "count", 2);
                renderLinCombInputs(
                    [
                        [2, 4, 0],
                        [1, -1, 3]
                    ],
                    [4, 2, 6]
                );
                computeActiveMode();
            } else if (presetId === "lc_no") {
                setMode("lincomb");
                state.lcTask = "target";
                state.lcDim = 3;
                state.lcCount = 2;
                updateActivePills(lcTaskPills, "lctask", "target");
                updateActivePills(lcDimPills, "dim", 3);
                updateActivePills(lcCountPills, "count", 2);
                renderLinCombInputs(
                    [
                        [2, 4, 0],
                        [1, -1, 3]
                    ],
                    [1, 5, 6]
                );
                computeActiveMode();
            } else if (presetId === "lc_rel") {
                setMode("lincomb");
                state.lcTask = "relation";
                state.lcDim = 3;
                state.lcCount = 3;
                updateActivePills(lcTaskPills, "lctask", "relation");
                updateActivePills(lcDimPills, "dim", 3);
                updateActivePills(lcCountPills, "count", 3);
                renderLinCombInputs([
                    [2, 8, -1],
                    [2, 0, 1],
                    [2, 4, 0]
                ]);
                computeActiveMode();
            } else if (presetId === "span_fail") {
                setMode("span");
                state.siSpace = "rn";
                state.siSetName = "S";
                state.siDim = 3;
                state.siCount = 3;
                updateActivePills(siSpacePills, "space", "rn");
                updateActivePills(siSetPills, "setname", "S");
                updateActivePills(siDimPills, "dim", 3);
                updateActivePills(siCountPills, "count", 3);
                renderSpanIndepInputs([
                    [1, 1, 2],
                    [1, 0, 1],
                    [2, 1, 3]
                ]);
                computeActiveMode();
            } else if (presetId === "dep_r3") {
                setMode("indep");
                state.siSpace = "rn";
                state.siSetName = "S";
                state.siDim = 3;
                state.siCount = 3;
                updateActivePills(siSpacePills, "space", "rn");
                updateActivePills(siSetPills, "setname", "S");
                updateActivePills(siDimPills, "dim", 3);
                updateActivePills(siCountPills, "count", 3);
                renderSpanIndepInputs([
                    [-1, 3, 2],
                    [1, 1, -1],
                    [2, -6, -4]
                ]);
                computeActiveMode();
            } else if (presetId === "basis_m22") {
                setMode("basis");
                state.siSpace = "m22";
                state.siSetName = "M";
                updateActivePills(siSpacePills, "space", "m22");
                updateActivePills(siSetPills, "setname", "M");
                renderSpanIndepInputs([
                    [3, 6, 3, -6],
                    [0, -1, -1, 0],
                    [0, -8, -12, -4],
                    [1, 0, -1, 2]
                ]);
                computeActiveMode();
            } else if (presetId === "quiz_m22") {
                setMode("basis");
                state.siSpace = "m22";
                state.siSetName = "H";
                updateActivePills(siSpacePills, "space", "m22");
                updateActivePills(siSetPills, "setname", "H");
                renderSpanIndepInputs([
                    [1, 2, 1, 1],
                    [1, 0, 0, 1],
                    [0, 0, 0, 1],
                    [0, 2, 1, 3]
                ]);
                computeActiveMode();
            } else if (presetId === "basis_ijk") {
                setMode("basis");
                state.siSpace = "rn";
                state.siSetName = "S";
                state.siDim = 3;
                state.siCount = 3;
                updateActivePills(siSpacePills, "space", "rn");
                updateActivePills(siSetPills, "setname", "S");
                updateActivePills(siDimPills, "dim", 3);
                updateActivePills(siCountPills, "count", 3);
                renderSpanIndepInputs([
                    [1, 0, 0],
                    [0, 1, 0],
                    [0, 0, 1]
                ]);
                computeActiveMode();
            } else if (presetId === "rank_3x4") {
                setMode("subspace_basis");
                state.sbTask = "col_row_rank";
                state.sbRows = 3;
                state.sbCols = 4;
                updateActivePills(sbTaskPills, "sbtask", "col_row_rank");
                updateActivePills(sbRowPills, "rows", 3);
                updateActivePills(sbColPills, "cols", 4);
                renderSubspaceBasisInputs([
                    [-1, -2, -1, 1],
                    [1, 2, 3, -1],
                    [1, 2, 2, -1]
                ]);
                computeActiveMode();
            } else if (presetId === "nullity_4x4") {
                setMode("subspace_basis");
                state.sbTask = "null_space";
                state.sbRows = 4;
                state.sbCols = 4;
                updateActivePills(sbTaskPills, "sbtask", "null_space");
                updateActivePills(sbRowPills, "rows", 4);
                updateActivePills(sbColPills, "cols", 4);
                renderSubspaceBasisInputs([
                    [2, 1, -2, -2],
                    [1, -1, 2, -1],
                    [-1, 2, -4, 1],
                    [3, 0, 0, -3]
                ]);
                computeActiveMode();
            } else if (presetId === "sub_det0") {
                setMode("subspace_test");
                state.subCase = "mat_det_zero";
                updateActivePills(subCasePills, "case", "mat_det_zero");
                renderSubspaceTestInputs();
                computeActiveMode();
            }
        }

        /* ---------------- EVENT LISTENERS ---------------- */

        modePills.forEach((btn) => {
            btn.addEventListener("click", () => setMode(btn.dataset.mode));
        });

        presetBtns.forEach((btn) => {
            btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
        });

        eucTaskPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.eucTask = btn.dataset.euctask || "length_distance";
                updateActivePills(eucTaskPills, "euctask", state.eucTask);
                hideError();
                if (resultArea) resultArea.classList.add("hidden");
                renderEuclideanInputs();
            });
        });

        eucDimPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.eucDim = Number(btn.dataset.dim);
                updateActivePills(eucDimPills, "dim", state.eucDim);
                renderEuclideanInputs();
            });
        });

        lcTaskPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.lcTask = btn.dataset.lctask || "target";
                updateActivePills(lcTaskPills, "lctask", state.lcTask);
                if (state.lcTask === "relation" && state.lcCount < 3) {
                    state.lcCount = 3;
                    updateActivePills(lcCountPills, "count", 3);
                } else if (state.lcTask === "target" && state.lcCount === 3) {
                    state.lcCount = 2;
                    updateActivePills(lcCountPills, "count", 2);
                }
                hideError();
                if (resultArea) resultArea.classList.add("hidden");
                renderLinCombInputs();
            });
        });

        lcDimPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.lcDim = Number(btn.dataset.dim);
                updateActivePills(lcDimPills, "dim", state.lcDim);
                renderLinCombInputs();
            });
        });

        lcCountPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.lcCount = Number(btn.dataset.count);
                updateActivePills(lcCountPills, "count", state.lcCount);
                renderLinCombInputs();
            });
        });

        siSpacePills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.siSpace = btn.dataset.space;
                updateActivePills(siSpacePills, "space", state.siSpace);
                if (state.siSpace === "m22" && state.siSetName === "S") {
                    state.siSetName = "M";
                } else if (state.siSpace === "rn" && state.siSetName !== "S") {
                    state.siSetName = "S";
                }
                updateActivePills(siSetPills, "setname", state.siSetName);
                renderSpanIndepInputs();
                if (resultArea) resultArea.classList.add("hidden");
            });
        });

        siSetPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                const prevSet = state.siSetName;
                state.siSetName = btn.dataset.setname || "S";
                updateActivePills(siSetPills, "setname", state.siSetName);

                const host = document.getElementById("vs-si-inputs-host");
                let preserved = null;
                if (host) {
                    const inputs = Array.from(host.querySelectorAll("input.vs-num-input"));
                    const expectedLen = state.siSpace === "m22" ? 16 : state.siDim * state.siCount;
                    if (inputs.length === expectedLen) {
                        const chunkSize = state.siSpace === "m22" ? 4 : state.siDim;
                        const currentVals = inputs.map((inp) => inp.value.trim());
                        const defaultM = ["3", "6", "3", "-6", "0", "-1", "-1", "0", "0", "-8", "-12", "-4", "1", "0", "-1", "2"];
                        const defaultH = ["1", "2", "1", "1", "1", "0", "0", "1", "0", "0", "0", "1", "0", "2", "1", "3"];
                        const isStillPrevDefault =
                            state.siSpace === "m22" &&
                            ((prevSet === "M" && state.siSetName === "H" && currentVals.every((v, idx) => v === defaultM[idx])) ||
                                (prevSet === "H" && state.siSetName === "M" && currentVals.every((v, idx) => v === defaultH[idx])));
                        if (!isStillPrevDefault) {
                            preserved = [];
                            for (let i = 0; i < inputs.length; i += chunkSize) {
                                preserved.push(inputs.slice(i, i + chunkSize).map((inp) => inp.value));
                            }
                        }
                    }
                }
                renderSpanIndepInputs(preserved);
                if (resultArea && !resultArea.classList.contains("hidden")) {
                    computeActiveMode();
                }
            });
        });

        siDimPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.siDim = Number(btn.dataset.dim);
                updateActivePills(siDimPills, "dim", state.siDim);
                renderSpanIndepInputs();
            });
        });

        siCountPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.siCount = Number(btn.dataset.count);
                updateActivePills(siCountPills, "count", state.siCount);
                renderSpanIndepInputs();
            });
        });

        sbTaskPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.sbTask = btn.dataset.sbtask === "null_space" ? "null_space" : "col_row_rank";
                updateActivePills(sbTaskPills, "sbtask", state.sbTask);
                if (state.sbTask === "null_space" && state.sbRows === 3 && state.sbCols === 4) {
                    state.sbRows = 4;
                    updateActivePills(sbRowPills, "rows", 4);
                } else if (state.sbTask === "col_row_rank" && state.sbRows === 4 && state.sbCols === 4) {
                    state.sbRows = 3;
                    updateActivePills(sbRowPills, "rows", 3);
                }
                hideError();
                if (resultArea) resultArea.classList.add("hidden");
                renderSubspaceBasisInputs();
            });
        });

        sbRowPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.sbRows = Number(btn.dataset.rows);
                updateActivePills(sbRowPills, "rows", state.sbRows);
                renderSubspaceBasisInputs();
            });
        });

        sbColPills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.sbCols = Number(btn.dataset.cols);
                updateActivePills(sbColPills, "cols", state.sbCols);
                renderSubspaceBasisInputs();
            });
        });

        subCasePills.forEach((btn) => {
            btn.addEventListener("click", () => {
                state.subCase = btn.dataset.case;
                updateActivePills(subCasePills, "case", state.subCase);
                renderSubspaceTestInputs();
            });
        });

        if (computeBtn) {
            computeBtn.addEventListener("click", computeActiveMode);
        }

        section.querySelectorAll(".vs-panel-title, .vs-panel-sub, .vs-roadmap-card span").forEach((el) => {
            if (/[āū\u0304]/.test(el.innerHTML)) {
                el.innerHTML = formatVectorOverbarsHtml(el.innerHTML);
            }
        });

        // Render awal seluruh panel
        renderEuclideanInputs();
        renderLinCombInputs();
        renderSpanIndepInputs();
        renderSubspaceBasisInputs();
        renderSubspaceTestInputs();
        renderAxiomsReference();
        setMode("euclidean");
    }

    App.VectorSpace = {
        init,
        computeRREF,
        computeDeterminant,
        computeEuclideanSpace,
        analyzeLinearCombination,
        analyzeLinearCombinationRelation,
        analyzeSpanAndIndependence,
        analyzeMatrixSubspaces,
        evaluateSubspaceCase
    };
})(typeof window !== "undefined" ? window : globalThis);
