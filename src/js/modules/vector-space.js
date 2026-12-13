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
        const rows = comps.map((c) => `<tr><td class="vec-col-cell">${typeof c === "string" ? c : c.toHtml()}</td></tr>`).join("");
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
        return `(${comps.map((c) => (typeof c === "string" ? c : c.toMathDisplayHtml())).join(", ")})`;
    }

    function renderSmallMatrix2x2Html(vals, labelHtml = "") {
        const cell = (v) => (typeof v === "string" ? v : v.toHtml());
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

        const pivotCols = [];
        const pivotPositions = [];
        let row = 0;

        for (let col = 0; col < colLimit && row < m; col++) {
            let pivotRow = row;
            while (pivotRow < m && mat[pivotRow][col].isZero()) {
                pivotRow++;
            }
            if (pivotRow === m) continue;

            if (pivotRow !== row) {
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
                            desc: `Tukar Baris ${row + 1} dan Baris ${pivotRow + 1} agar elemen pivot ≠ 0`
                        }
                    ],
                    desc: `Pindahkan baris berpivot non-nol ke baris ${row + 1}:`,
                    mat: cloneFracMatrix(mat),
                    symBlock: sym ? cloneFracMatrix(sym) : null
                });
            }

            const pivotVal = mat[row][col];
            if (!pivotVal.isOne()) {
                for (let c = 0; c < totalCols; c++) {
                    mat[row][c] = mat[row][c].div(pivotVal);
                }
                if (sym) {
                    for (let c = 0; c < m; c++) {
                        sym[row][c] = sym[row][c].div(pivotVal);
                    }
                }
                const opStr = pivotVal.isNegative() ? `B${row + 1} / (${pivotVal.toString()})` : `B${row + 1} / ${pivotVal.toString()}`;
                steps.push({
                    type: "pivot_norm",
                    title: `Normalisasi Pivot Baris ${row + 1}`,
                    operations: [
                        {
                            formula: opStr,
                            desc: `Bagi Baris ${row + 1} dengan ${pivotVal.toString()} agar menjadi 1 utama`
                        }
                    ],
                    desc: `Jadikan elemen pivot baris ${row + 1} kolom ${col + 1} bernilai 1:`,
                    mat: cloneFracMatrix(mat),
                    symBlock: sym ? cloneFracMatrix(sym) : null
                });
            }

            const colOps = [];
            for (let r = 0; r < m; r++) {
                if (r === row) continue;
                const factor = mat[r][col];
                if (!factor.isZero()) {
                    for (let c = 0; c < totalCols; c++) {
                        mat[r][c] = mat[r][c].sub(factor.mul(mat[row][c]));
                    }
                    if (sym) {
                        for (let c = 0; c < m; c++) {
                            sym[r][c] = sym[r][c].sub(factor.mul(sym[row][c]));
                        }
                    }
                    colOps.push({
                        formula: formatRowElimOp(r, row, factor),
                        desc: `Nolkan elemen baris ${r + 1} kolom ${col + 1} menggunakan Baris ${row + 1}`
                    });
                }
            }

            if (colOps.length > 0) {
                steps.push({
                    type: "eliminate_col",
                    title: `Eliminasi Kolom ${col + 1}`,
                    operations: colOps,
                    desc: `Lakukan OBE untuk mengenolkan elemen lain pada kolom ${col + 1}:`,
                    mat: cloneFracMatrix(mat),
                    symBlock: sym ? cloneFracMatrix(sym) : null
                });
            }

            pivotCols.push(col);
            pivotPositions.push([row, col]);
            row++;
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
        const { Frac, toFracSafe } = App.Core;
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
            let pivotRow = col;
            while (pivotRow < n && mat[pivotRow][col].isZero()) {
                pivotRow++;
            }
            if (pivotRow === n) {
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

            const elimOps = [];
            for (let r = col + 1; r < n; r++) {
                const factor = mat[r][col].div(pivot);
                if (!factor.isZero()) {
                    for (let c = col; c < n; c++) {
                        mat[r][c] = mat[r][c].sub(factor.mul(mat[col][c]));
                    }
                    elimOps.push({
                        formula: formatRowElimOp(r, col, factor),
                        desc: `Nolkan elemen (${r + 1}, ${col + 1}) menggunakan Baris ${col + 1} (determinan tetap)`
                    });
                }
            }
            if (elimOps.length > 0) {
                steps.push({
                    type: "eliminate_col",
                    title: `Eliminasi di Bawah Pivot Kolom ${col + 1}`,
                    desc: `Nolkan seluruh entri di bawah diagonal utama kolom ${col + 1} tanpa mengubah nilai determinan:`,
                    operations: elimOps,
                    mat: cloneFracMatrix(mat)
                });
            }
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
     * Mode 4: Basis Ruang Kolom, Basis Ruang Baris, Rank, Basis Ruang Solusi & Nulitas
     */
    function analyzeMatrixSubspaces(rawMatrix) {
        const { toFracSafe } = App.Core;
        const m = rawMatrix.length;
        const n = rawMatrix[0].length;
        const matA = rawMatrix.map((row) => row.map(toFracSafe));

        // 1. OBE pada A untuk Ruang Kolom, Rank, & Ruang Solusi (Null Space)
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

        // 3. Basis Ruang Solusi (Null Space) & Nulitas
        const nullRes = extractNullSpaceBasis(rrefA.rref, rrefA.pivotCols, n);
        const rank = rrefA.rank;
        const nullity = n - rank;

        return {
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
                    `Keempat syarat subruang (W ≠ ∅, W ⊆ M<sub>2×2</sub>, tertutup terhadap penjumlahan A + B ∈ W, dan tertutup terhadap perkalian skalar kA ∈ W) semuanya <strong>terpenuhi</strong>.`,
                    `Jadi, <span class="vec-formula-highlight">W merupakan Subruang dari M₂ₓ₂</span>.`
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
            const k = toFracSafe(params.k);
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
                    `Parameter contoh penyangkal: <strong>a = ${a.toMathDisplayHtml()}</strong>, <strong>b = ${b.toMathDisplayHtml()}</strong>, dan skalar <strong>k = ${k.toMathDisplayHtml()}</strong>, dengan ${renderSmallMatrix2x2Html(matA, "A")} dan ${renderSmallMatrix2x2Html(matB, "B")}.`
                ],
                ditanyaLines: [`Periksa apakah himpunan D merupakan <strong>subruang</strong> dari ruang vektor M<sub>2×2</sub>.`],
                kesimpulanLines: [
                    sumFails
                        ? `Walaupun Syarat 1, 2, dan 4 terpenuhi, pada Syarat 3 didapat <strong>det(A + B) = ${detSum.toMathDisplayHtml()} ≠ 0</strong> sehingga <strong>A + B ∉ D</strong>.`
                        : `Secara umum untuk a ≠ ±b, didapat det(A + B) = a² − b² ≠ 0 sehingga <strong>A + B ∉ D</strong> (Syarat 3 gagal).`,
                    `Jadi, <span class="vec-formula-highlight">D BUKAN merupakan subruang dari M₂ₓ₂</span> karena tidak tertutup terhadap operasi penjumlahan.`
                ],
                note: sumFails
                    ? null
                    : "Catatan: Anda memilih |a| = |b| sehingga kebetulan det(A+B) = 0. Untuk membuktikan bukan subruang cukup ada 1 contoh penyangkal dengan a ≠ ±b (misal a = 2, b = 1 ⇒ det(A+B) = 3 ≠ 0).",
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
                    },
                    {
                        num: "Syarat 4",
                        name: "Tertutup Perkalian Skalar (kA ∈ D)",
                        passed: true,
                        mathHtml: `det(${k.toMathDisplayHtml()}A) = k²·det(A) = ${k.mul(k).toMathDisplayHtml()}·0 = 0`,
                        steps: [
                            `Kalikan A dengan skalar k = ${k.toMathDisplayHtml()}: kA = ${renderSmallMatrix2x2Html([k.mul(a), k.mul(b), zero, zero])}.`,
                            `det(kA) = (${k.mul(a).toMathDisplayHtml()})(0) − (${k.mul(b).toMathDisplayHtml()})(0) = <strong>0</strong> (atau k²·det(A) = 0).`,
                            `Perkalian skalar tertutup, namun karena <strong>Syarat 3 gagal</strong>, himpunan D tetap <strong>bukan subruang</strong>.`
                        ],
                        desc: "Perkalian skalar tetap menghasilkan determinan 0, tetapi karena Syarat 3 gagal, D tetap bukan subruang."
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
                    `Seluruh ke-4 syarat subruang (memuat 0̄, subhimpunan R³, tertutup penjumlahan ū + v̄ ∈ W, dan tertutup perkalian skalar kū ∈ W) <strong>terpenuhi</strong>.`,
                    `Jadi, <span class="vec-formula-highlight">W merupakan Subruang dari R³</span>.`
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
        const k = toFracSafe(params.k);
        const eqLabel = formatLinearExprFromCoeffs([p, q, r], ["x", "y", "z"]);
        const isAllZeroCoef = p.isZero() && q.isZero() && r.isZero();
        const zero = new Frac(0, 1);

        let sampleU = null;
        if (!isAllZeroCoef) {
            if (!p.isZero()) sampleU = [d.div(p), zero, zero];
            else if (!q.isZero()) sampleU = [zero, d.div(q), zero];
            else sampleU = [zero, zero, d.div(r)];
        }
        const sampleSum = sampleU ? sampleU.map((val) => val.add(val)) : null;
        const sampleKU = sampleU ? sampleU.map((val) => k.mul(val)) : null;
        const d2 = d.add(d);
        const kd = k.mul(d);

        return {
            isSubspace: false,
            title: "W BUKAN Subruang dari R³",
            subtitle: isAllZeroCoef
                ? `Persamaan 0 = ${d.toString()} tidak memiliki solusi (himpunan kosong W = ∅)`
                : `Bidang tidak melalui titik asal: ${eqLabel} = ${d.toString()}`,
            diketahuiLines: [
                `Ruang vektor induk: <strong>V = R³</strong>.`,
                `Subhimpunan uji: <strong>W = { (x, y, z) ∈ R³ | ${eqLabel} = ${d.toMathDisplayHtml()} }</strong> dengan ruas kanan <strong>d = ${d.toMathDisplayHtml()} ≠ 0</strong>.`,
                `Skalar uji: <strong>k = ${k.toMathDisplayHtml()}</strong>${sampleU ? `, vektor uji ū = ${renderRowVectorHtml(sampleU)}` : ""}.`
            ],
            ditanyaLines: [`Periksa apakah himpunan W merupakan <strong>subruang</strong> dari R³.`],
            kesimpulanLines: [
                isAllZeroCoef
                    ? `Persamaan 0 = ${d.toMathDisplayHtml()} tidak memiliki solusi sehingga W = ∅ (gagal sejak Syarat 1).`
                    : `Vektor nol 0̄ = (0, 0, 0) tidak berada di W (0 ≠ ${d.toMathDisplayHtml()}), serta himpunan tidak tertutup terhadap penjumlahan maupun perkalian skalar.`,
                `Jadi, <span class="vec-formula-highlight">W BUKAN merupakan subruang dari R³</span>.`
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
                },
                {
                    num: "Syarat 2",
                    name: "Subhimpunan (W ⊆ R³)",
                    passed: true,
                    mathHtml: `W ⊆ R³`,
                    steps: [`Setiap anggota W (jika ada) merupakan vektor 3 komponen riil, sehingga <strong>W ⊆ R³</strong>.`],
                    desc: "W merupakan himpunan bagian dari R³."
                },
                {
                    num: "Syarat 3",
                    name: "Tertutup Penjumlahan (ū + v̄ ∈ W)",
                    passed: false,
                    mathHtml: isAllZeroCoef
                        ? "W = ∅ (tidak ada unsur untuk dijumlahkan)"
                        : `ū + v̄ = ${renderRowVectorHtml(sampleSum)} ⇒ hasil substitusi = ${d2.toMathDisplayHtml()} ≠ ${d.toMathDisplayHtml()}`,
                    steps: isAllZeroCoef
                        ? [`Karena W = ∅, operasi penjumlahan tidak dapat dipenuhi.`]
                        : [
                              `Ambil ū = v̄ = ${renderRowVectorHtml(sampleU)} ∈ W (karena hasil substitusinya = ${d.toMathDisplayHtml()}).`,
                              `Jumlahkan: ū + v̄ = <strong>${renderRowVectorHtml(sampleSum)}</strong>.`,
                              `Substitusi ke ruas kiri bidang menghasilkan ${d.toMathDisplayHtml()} + ${formatMathAtom(d)} = <strong>${d2.toMathDisplayHtml()} ≠ ${d.toMathDisplayHtml()}</strong> ⇒ <strong>ū + v̄ ∉ W</strong>.`
                          ],
                    desc: isAllZeroCoef
                        ? "Himpunan kosong tidak dapat menjadi subruang."
                        : "Penjumlahan dua vektor di bidang menghasilkan konstanta 2d ≠ d, sehingga tidak tertutup."
                },
                {
                    num: "Syarat 4",
                    name: "Tertutup Perkalian Skalar (kū ∈ W)",
                    passed: false,
                    mathHtml: isAllZeroCoef
                        ? "W = ∅ (tidak ada unsur untuk dikalikan skalar)"
                        : `${k.toMathDisplayHtml()}ū = ${renderRowVectorHtml(sampleKU)} ⇒ hasil substitusi = ${kd.toMathDisplayHtml()}${k.isOne() ? " (gagal untuk k ≠ 1, misal k = 0)" : ` ≠ ${d.toMathDisplayHtml()}`}`,
                    steps: isAllZeroCoef
                        ? [`Karena W = ∅, operasi perkalian skalar tidak dapat dipenuhi.`]
                        : [
                              `Hitung ${k.toMathDisplayHtml()}·ū = ${k.toMathDisplayHtml()}·${renderRowVectorHtml(sampleU)} = <strong>${renderRowVectorHtml(sampleKU)}</strong>.`,
                              `Substitusi ke ruas kiri bidang menghasilkan ${k.toMathDisplayHtml()}·(${d.toMathDisplayHtml()}) = <strong>${kd.toMathDisplayHtml()}</strong>${k.isOne() ? ` (jika k ≠ 1, misalnya k = 0, didapat 0 ≠ ${d.toMathDisplayHtml()})` : ` ≠ ${d.toMathDisplayHtml()}`}.`,
                              `Maka W <strong>tidak tertutup terhadap perkalian skalar</strong>.`
                          ],
                    desc: isAllZeroCoef
                        ? "Himpunan kosong tidak memenuhi syarat subruang."
                        : "Perkalian dengan skalar k ≠ 1 menghasilkan kd ≠ d, sehingga tidak tertutup terhadap perkalian skalar."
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
            mode: "euclidean", // euclidean | lincomb | span_indep | subspace_basis | subspace_test
            eucDim: 4,
            lcTask: "target", // target | relation
            lcDim: 3,
            lcCount: 2,
            siSpace: "rn", // rn | m22
            siDim: 3,
            siCount: 3,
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
        const eucDimPills = Array.from(section.querySelectorAll(".vs-euc-dim-pill"));
        const lcTaskPills = Array.from(section.querySelectorAll(".vs-lc-task-pill"));
        const lcDimPills = Array.from(section.querySelectorAll(".vs-lc-dim-pill"));
        const lcCountPills = Array.from(section.querySelectorAll(".vs-lc-count-pill"));
        const siSpacePills = Array.from(section.querySelectorAll(".vs-si-space-pill"));
        const siDimPills = Array.from(section.querySelectorAll(".vs-si-dim-pill"));
        const siCountPills = Array.from(section.querySelectorAll(".vs-si-count-pill"));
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

        function renderEuclideanInputs(uVals = null, vVals = null, kVal = null) {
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

            host.innerHTML = formatVectorOverbarsHtml(
                buildBox("vs-euc-u", "Vektor ū", `R${n}`, uArr) + buildBox("vs-euc-v", "Vektor v̄", `R${n}`, vArr)
            );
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
                const mats = customData || [
                    [3, 6, 3, -6],
                    [0, -1, -1, 0],
                    [0, -8, -12, -4],
                    [1, 0, -1, 2]
                ];
                host.className = "vs-mat2-grid-wrap";
                host.innerHTML = mats
                    .map(
                        (mVals, mi) => `
          <div class="vs-vector-box">
            <div class="vs-vector-box-title">
              <span>Matriks M<sub>${mi + 1}</sub></span>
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

        function renderSubspaceBasisInputs(customMat = null) {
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
                html += `<div class="vs-matrix-row"><span class="vs-matrix-row-lbl">B${r + 1}</span>`;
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
          <div class="vs-panel-sub">Contoh Hal. 10–11: Himpunan D berisi matriks 2×2 dengan <code>det = 0</code>. Ambil <code>A = [[a, b], [0, 0]]</code> dan <code>B = [[0, 0], [b, a]]</code> dengan <strong>a ≠ ±b</strong>:</div>
          <div class="vs-vectors-grid">
            <div class="vs-vector-box">
              <div class="vs-vector-box-title"><span>Parameter Penyusun A &amp; B</span><span class="vs-vector-badge">Pilih a ≠ ±b</span></div>
              <div class="vs-comp-grid">
                <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-a">a</label><input id="vs-st-a" class="vs-num-input" value="3"></div>
                <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-b">b</label><input id="vs-st-b" class="vs-num-input" value="1"></div>
                <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-k">skalar k</label><input id="vs-st-k" class="vs-num-input" value="2"></div>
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
                <div class="vs-comp-field"><label class="vs-comp-label" for="vs-st-k">skalar k</label><input id="vs-st-k" class="vs-num-input" value="3"></div>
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
            const check = readValidatedInputs(host);
            const parsedK = parseNumericInput(kInput ? kInput.value : "2");
            if (!check.ok || !parsedK.valid) {
                if (kInput && !parsedK.valid) kInput.setAttribute("aria-invalid", "true");
                showError(
                    "Input Komponen Tidak Valid",
                    "Pastikan seluruh komponen vektor dan skalar k berisi bilangan bulat, desimal, atau pecahan (misal 1/2)."
                );
                return;
            }
            if (kInput) kInput.removeAttribute("aria-invalid");

            const n = state.eucDim;
            const uRaw = check.values.slice(0, n);
            const vRaw = check.values.slice(n, 2 * n);
            const res = computeEuclideanSpace(uRaw, vRaw, parsedK.value);

            const sumExprComps = res.u.map((c, i) => `${c.toMathDisplayHtml()} + ${formatMathAtom(res.v[i])}`);
            const scaleExprComps = res.u.map((c) => `${formatMathAtom(res.k)}·${formatMathAtom(c)}`);
            const dotTerms = res.u.map((c, i) => `${formatMathAtom(c)}·${formatMathAtom(res.v[i])}`).join(" + ");
            const dotProducts = res.u.map((c, i) => formatMathAtom(c.mul(res.v[i]))).join(" + ");

            const sqExprList = (vec) => vec.map((c) => `${formatMathAtom(c)}²`).join(" + ");
            const sqValList = (vec) => vec.map((c) => c.mul(c).toMathDisplayHtml()).join(" + ");

            const diffExprComps = res.u.map((c, i) => `${c.toMathDisplayHtml()} − ${formatMathAtom(res.v[i])}`);
            const sumTermsDist = res.u.map((c, i) => `(${c.toMathDisplayHtml()} − ${formatMathAtom(res.v[i])})²`).join(" + ");
            const diffSqTerms = sqExprList(res.diffVec);
            const diffSqValues = sqValList(res.diffVec);

            const decHint = (sqrtObj) =>
                sqrtObj.isExactRational ? "" : ` <span class="vec-dec-hint">(≈ ${sqrtObj.decimal.toFixed(4)})</span>`;

            let plot3DHtml = "";
            if (n === 3) {
                plot3DHtml = render3DCartesianSvg(
                    [
                        { label: "u", coords: res.u.map((c) => c.n / c.d), color: "#2563eb" },
                        { label: "v", coords: res.v.map((c) => c.n / c.d), color: "#059669" },
                        { label: "u+v", coords: res.sumVec.map((c) => c.n / c.d), color: "#d97706" }
                    ],
                    "Visualisasi Vektor ū, v̄, dan ū + v̄ pada Koordinat Kartesius 3D (R³)"
                );
            }

            const eucStepsHtml = [
                renderStepCardHtml({
                    badge: "Langkah 1",
                    title: "Penjumlahan & Perkalian Skalar",
                    desc: "Jumlahkan setiap komponen bersesuaian untuk ū + v̄, dan kalikan setiap komponen ū dengan skalar k:",
                    bodyLines: [
                        `ū + v̄ = ${renderRowVectorHtml(res.u)} + ${renderRowVectorHtml(res.v)}`,
                        `= ${renderRowVectorHtml(sumExprComps)} = <strong>${renderRowVectorHtml(res.sumVec)}</strong>`,
                        `${res.k.toMathDisplayHtml()}·ū = ${res.k.toMathDisplayHtml()}·${renderRowVectorHtml(res.u)}`,
                        `= ${renderRowVectorHtml(scaleExprComps)} = <strong>${renderRowVectorHtml(res.scaledU)}</strong>`
                    ]
                }),
                renderStepCardHtml({
                    badge: "Langkah 2",
                    title: "Perkalian Titik (Euclidean Inner Product)",
                    desc: "Kalikan pasangan komponen bersesuaian lalu jumlahkan seluruh hasilnya:",
                    bodyLines: [`ū • v̄ = ${dotTerms}`, `= ${dotProducts} = <strong>${res.dotUV.toMathDisplayHtml()}</strong>`]
                }),
                renderStepCardHtml({
                    badge: "Langkah 3",
                    title: "Panjang Vektor ‖ū‖ dan ‖v̄‖",
                    desc: "Kuadratkan tiap komponen vektor, jumlahkan, lalu tarik akar kuadratnya:",
                    bodyLines: [
                        `‖ū‖ = (ū • ū)<sup>1/2</sup> = √(${sqExprList(res.u)}) = √(${sqValList(res.u)}) = √(${res.normU2.toMathDisplayHtml()}) = <span class="vec-formula-highlight">${res.normU.html}${decHint(res.normU)}</span>`,
                        `‖v̄‖ = (v̄ • v̄)<sup>1/2</sup> = √(${sqExprList(res.v)}) = √(${sqValList(res.v)}) = √(${res.normV2.toMathDisplayHtml()}) = <span class="vec-formula-highlight">${res.normV.html}${decHint(res.normV)}</span>`
                    ]
                }),
                renderStepCardHtml({
                    badge: "Langkah 4",
                    title: "Selisih Vektor & Jarak d(ū, v̄)",
                    desc: "Hitung terlebih dahulu vektor selisih ū − v̄, kemudian hitung panjangnya:",
                    bodyLines: [
                        `ū − v̄ = ${renderRowVectorHtml(diffExprComps)} = <strong>${renderRowVectorHtml(res.diffVec)}</strong>`,
                        `d(ū, v̄) = ‖ū − v̄‖ = √(${sumTermsDist})`,
                        `= √(${diffSqTerms}) = √(${diffSqValues}) = √(${res.dist2.toMathDisplayHtml()}) = <span class="vec-formula-highlight">${res.distance.html}${decHint(res.distance)}</span>`
                    ]
                })
            ].join("");

            const eucVerdictHtml = `
        <div class="vs-verdict-card vs-verdict-card--primary">
          <span class="vs-verdict-kicker">Ringkasan Hasil Ruang Euclides R<sup>${n}</sup></span>
          <div class="vs-verdict-main">Panjang &amp; Jarak Dua Vektor di R<sup>${n}</sup></div>
          <div class="vs-verdict-pills">
            <span class="vs-verdict-pill">‖ū‖ = ${res.normU.html}</span>
            <span class="vs-verdict-pill">‖v̄‖ = ${res.normV.html}</span>
            <span class="vs-verdict-pill">d(ū, v̄) = ${res.distance.html}</span>
            <span class="vs-verdict-pill">ū • v̄ = ${res.dotUV.toMathDisplayHtml()}</span>
          </div>
        </div>
      `;

            const eucMetricsHtml = `
        <div class="vs-metrics-grid">
          <div class="vs-metric-card">
            <span class="vs-metric-label">Penjumlahan (ū + v̄)</span>
            <div class="vs-metric-val">${renderRowVectorHtml(res.sumVec)}</div>
          </div>
          <div class="vs-metric-card">
            <span class="vs-metric-label">Perkalian Skalar (${res.k.toString()}·ū)</span>
            <div class="vs-metric-val">${renderRowVectorHtml(res.scaledU)}</div>
          </div>
          <div class="vs-metric-card vs-metric-card--highlight">
            <span class="vs-metric-label">Hasil Kali Titik (ū • v̄)</span>
            <div class="vs-metric-val">${res.dotUV.toMathDisplayHtml()}</div>
            <span class="vs-metric-sub">${res.dotUV.isZero() ? "Kedua vektor saling tegak lurus (ortogonal)" : "Euclidean inner product"}</span>
          </div>
          <div class="vs-metric-card vs-metric-card--emerald">
            <span class="vs-metric-label">Jarak d(ū, v̄) = ‖ū − v̄‖</span>
            <div class="vs-metric-val">${res.distance.html}${decHint(res.distance)}</div>
          </div>
        </div>
      `;

            resultOutput.innerHTML = renderAcademicStructureHtml({
                diketahuiTitle: `Vektor & Skalar pada Ruang Euclides R<sup>${n}</sup>`,
                diketahuiLines: [
                    `Ruang vektor: <strong>R<sup>${n}</sup></strong>`,
                    `Vektor ū = <strong>${renderRowVectorHtml(res.u)}</strong>`,
                    `Vektor v̄ = <strong>${renderRowVectorHtml(res.v)}</strong>`,
                    `Skalar riil k = <strong>${res.k.toMathDisplayHtml()}</strong>`
                ],
                ditanyaTitle: "Besaran & Operasi yang Harus Ditentukan",
                ditanyaLines: [
                    `a. Hasil penjumlahan <strong>ū + v̄</strong> dan perkalian skalar <strong>k·ū</strong>`,
                    `b. Hasil perkalian titik (<em>Euclidean inner product</em>) <strong>ū • v̄</strong>`,
                    `c. Panjang vektor <strong>‖ū‖</strong> dan <strong>‖v̄‖</strong>`,
                    `d. Jarak antara kedua vektor <strong>d(ū, v̄) = ‖ū − v̄‖</strong>`
                ],
                penyelesaianHtml: `
          <div class="obe-steps-container">${eucStepsHtml}</div>
          ${plot3DHtml}
        `,
                kesimpulanTitle: `Kesimpulan Perhitungan di R<sup>${n}</sup>`,
                kesimpulanLines: [
                    `Jadi, berdasarkan langkah-langkah penyelesaian di atas diperoleh:`,
                    `• Hasil operasi: <strong>ū + v̄ = ${renderRowVectorHtml(res.sumVec)}</strong> dan <strong>${res.k.toMathDisplayHtml()}·ū = ${renderRowVectorHtml(res.scaledU)}</strong>`,
                    `• Perkalian titik: <strong>ū • v̄ = ${res.dotUV.toMathDisplayHtml()}</strong>${res.dotUV.isZero() ? " (kedua vektor ortogonal)" : ""}`,
                    `• Panjang vektor: <strong>‖ū‖ = ${res.normU.html}</strong>${decHint(res.normU)} dan <strong>‖v̄‖ = ${res.normV.html}</strong>${decHint(res.normV)}`,
                    `• Jarak kedua vektor: <span class="vec-formula-highlight">d(ū, v̄) = ${res.distance.html}${decHint(res.distance)}</span>`
                ],
                verdictHtml: eucVerdictHtml,
                extraSummaryHtml: eucMetricsHtml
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

            const rrefEqLines = extractRrefEquationLines(res.rrefRes.rref, k, kLabels, null, false);
            let finalCardHtml = "";
            let verdictHtml = "";
            let kesimpulanLines = [];

            if (res.hasRelation && res.isolatedIdx >= 0) {
                const homRelExpr = formatLinearExprFromCoeffs(res.intScalars, vLabels);
                const isolatedVecLabel = vLabels[res.isolatedIdx];
                const isolatedExpr = formatLinearExprFromCoeffs(res.isolatedCoeffs, vLabels);
                const intAssignments = res.intScalars.map((s, i) => `k<sub>${i + 1}</sub> = <strong>${s.toMathDisplayHtml()}</strong>`);
                const scalarPills = res.intScalars
                    .map((s, i) => `<span class="vs-verdict-pill">k<sub>${i + 1}</sub> = ${s.toMathDisplayHtml()}</span>`)
                    .join("");
                const substSym = res.intScalars.map((s, i) => `(${s.toMathDisplayHtml()})${vLabels[i]}`).join(" + ");

                const obeReadLines =
                    res.rrefRes.pivotCols.length > 0
                        ? res.rrefRes.pivotCols.map((pCol, pRow) => {
                              const relCoeffs = res.nullRes.freeCols.map((fc) => res.rrefRes.rref[pRow][fc].mul(new Frac(-1, 1)));
                              const relExpr = formatLinearExprFromCoeffs(
                                  relCoeffs,
                                  res.nullRes.freeCols.map((fc) => kLabels[fc])
                              );
                              const eqText = rrefEqLines[pRow] || `${kLabels[pCol]} = 0`;
                              const arrowPart = relExpr === "0" ? "" : ` &nbsp;⇒&nbsp; <strong>${kLabels[pCol]} = ${relExpr}</strong>`;
                              return `Baris ${pRow + 1}: <strong>${eqText}</strong>${arrowPart}`;
                          })
                        : ["Seluruh baris bernilai 0 = 0 (semua skalar bebas)."];

                const chosenFreeAssigns = res.nullRes.freeCols.map(
                    (fc) => `${kLabels[fc]} = <strong>${res.intScalars[fc].toMathDisplayHtml()}</strong>`
                );

                const step3aCard = renderStepCardHtml({
                    badge: "Tahap 3A",
                    title: "Cari Nilai Skalar dari Hasil OBE",
                    desc: "Ubah matriks hasil OBE menjadi persamaan, lalu pilih bilangan bulat sederhana untuk variabel bebasnya:",
                    bodyLines: [
                        ...obeReadLines,
                        `Pilih ${chosenFreeAssigns.join(", ")} &nbsp;⇒&nbsp; diperoleh ${intAssignments.join(", ")}.`
                    ]
                });

                const step3bCard = renderStepCardHtml({
                    badge: "Tahap 3B",
                    title: "Masukkan Nilai Skalar ke Persamaan Awal",
                    desc: `Substitusikan ${intAssignments.join(", ")} ke ${sumVecExpr} = 0̄ lalu nyatakan ${isolatedVecLabel}:`,
                    rawBodyHtml: `
                      <div class="vec-formula-line">Substitusi:</div>
                      <div class="spl-aligned-wrap">
                        <table class="spl-aligned-table" role="presentation">
                          <tbody>
                            <tr>
                              <td class="spl-term-cell spl-term-cell--left">${sumVecExpr}</td>
                              <td class="spl-eq-cell">=</td>
                              <td class="spl-rhs-cell">0̄</td>
                            </tr>
                            <tr>
                              <td class="spl-term-cell">${substSym}</td>
                              <td class="spl-eq-cell">=</td>
                              <td class="spl-rhs-cell">0̄</td>
                            </tr>
                            <tr>
                              <td class="spl-term-cell">${homRelExpr}</td>
                              <td class="spl-eq-cell">=</td>
                              <td class="spl-rhs-cell">0̄</td>
                            </tr>
                            <tr>
                              <td class="spl-term-cell"><strong>${isolatedVecLabel}</strong></td>
                              <td class="spl-eq-cell">=</td>
                              <td class="spl-rhs-cell"><strong>${isolatedExpr}</strong></td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    `
                });

                finalCardHtml = `${step3aCard}${step3bCard}`;

                kesimpulanLines = [
                    `Diperoleh skalar tak nol (${intAssignments.join(", ")}), sehingga vektor ${isolatedVecLabel} dapat dinyatakan sebagai kombinasi linear dari vektor lainnya.`,
                    `Jadi, bentuk kombinasi linearnya adalah: <span class="vec-formula-highlight">${isolatedVecLabel} = ${isolatedExpr}</span>.`
                ];

                verdictHtml = `
          <div class="vs-verdict-card vs-verdict-card--success">
            <span class="vs-verdict-kicker">Bentuk Kombinasi Linear (R<sup>${n}</sup>)</span>
            <div class="vs-verdict-main">${isolatedVecLabel} = ${isolatedExpr}</div>
            <div class="vs-verdict-pills">
              ${scalarPills}
            </div>
          </div>
        `;
            } else {
                const trivialZeroExpr = Array.from({ length: k }, (_, i) => `0·${vLabels[i]}`).join(" + ");
                finalCardHtml = renderStepCardHtml({
                    badge: "Tahap 3",
                    title: "Pembacaan Hasil OBE & Nilai Skalar",
                    desc: "Baca baris tak nol hasil OBE terakhir untuk menentukan nilai skalar:",
                    bodyLines: [
                        ...(rrefEqLines.length ? rrefEqLines.map((eq, idx) => `Baris ${idx + 1} hasil OBE: <strong>${eq}</strong>`) : []),
                        `Satu-satunya nilai yang memenuhi ${sumVecExpr} = 0̄ adalah solusi trivial: <strong>${kLabels.map((kl) => `${kl} = 0`).join(", ")}</strong> (${trivialZeroExpr} = 0̄).`,
                        `Artinya himpunan vektor <strong>saling bebas linear</strong> dan tidak ada vektor yang dapat dibentuk dari kombinasi vektor lainnya.`
                    ]
                });

                kesimpulanLines = [
                    `Karena hanya terdapat solusi trivial (${kLabels.map((kl) => `${kl} = 0`).join(", ")}), tidak terdapat bentuk kombinasi linear nontrivial di antara ${vLabels.join(", ")}.`,
                    `Secara umum hanya berlaku <span class="vec-formula-highlight">${sumVecExpr}</span> dengan sifat saling bebas linear.`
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
                    ),
                    renderSubphaseGroupHtml(
                        "Tahap 3",
                        "Pembacaan Hasil OBE & Substitusi",
                        `<div class="obe-steps-container">${finalCardHtml}</div>`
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

            const rrefEqLines = extractRrefEquationLines(res.rrefRes.rref, k, kLabels, null, false);
            let conclusionCardHtml = "";
            let verdictHtml = "";
            let kesimpulanLines = [];

            if (res.isLinearComb) {
                const combExpr = formatLinearExprFromCoeffs(res.scalars, vLabels);
                const scalarPills = res.scalars
                    .map((s, i) => `<span class="vs-verdict-pill">k<sub>${i + 1}</sub> = ${s.toMathDisplayHtml()}</span>`)
                    .join("");
                const scalarAssignments = res.scalars.map((s, i) => `k<sub>${i + 1}</sub> = <strong>${s.toMathDisplayHtml()}</strong>`);
                const verifySum = Array.from({ length: n }, (_, r) =>
                    res.vectors.map((v, vi) => `${formatMathAtom(res.scalars[vi])}·${formatMathAtom(v[r])}`).join(" + ")
                );

                const substExpr = res.scalars.map((s, i) => `(${s.toMathDisplayHtml()})${vLabels[i]}`).join(" + ");

                const obeReadLines = rrefEqLines.length
                    ? rrefEqLines.map((eq, idx) => `<div class="vec-formula-line">Baris ${idx + 1} hasil OBE: <strong>${eq}</strong></div>`)
                    : [`<div class="vec-formula-line">Seluruh baris bernilai 0 = 0 (setiap nilai skalar memenuhi).</div>`];
                const solLineHtml = `<div class="vec-formula-line">${
                    res.hasUniqueSolution
                        ? `Diperoleh solusi tunggal: ${scalarAssignments.join(", ")}.`
                        : `Terdapat variabel bebas (solusi tak hingga); pilih variabel bebas = 0 sehingga didapat ${scalarAssignments.join(", ")}.`
                }</div>`;
                const substChainHtml = `
                  <div class="spl-aligned-wrap">
                    <table class="spl-aligned-table" role="presentation">
                      <tbody>
                        <tr>
                          <td class="spl-term-cell">Substitusi ke c̄</td>
                          <td class="spl-eq-cell">=</td>
                          <td class="spl-rhs-cell">${sumVecExpr}</td>
                        </tr>
                        <tr>
                          <td class="spl-term-cell">c̄</td>
                          <td class="spl-eq-cell">=</td>
                          <td class="spl-rhs-cell">${substExpr}</td>
                        </tr>
                        <tr>
                          <td class="spl-term-cell"></td>
                          <td class="spl-eq-cell">=</td>
                          <td class="spl-rhs-cell"><strong>${combExpr}</strong></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                `;
                const verifyCompHtml = `<div class="vec-formula-line">Verifikasi komponen: ${res.scalars
                    .map((s, i) => `${formatMathAtom(s)}${renderColumnVectorHtml(res.vectors[i])}`)
                    .join(" + ")} = ${renderColumnVectorHtml(verifySum)} = <strong>${targetColHtml}</strong></div>`;

                conclusionCardHtml = renderStepCardHtml({
                    badge: "Tahap 3",
                    title: "Pembacaan Hasil OBE, Nilai Skalar & Substitusi",
                    desc: "Baca baris tak nol hasil OBE terakhir untuk memperoleh nilai skalar, lalu substitusikan kembali ke persamaan kombinasi linear:",
                    rawBodyHtml: `
                      ${obeReadLines.join("")}
                      ${solLineHtml}
                      ${substChainHtml}
                      ${verifyCompHtml}
                    `
                });

                kesimpulanLines = [
                    `Karena SPL konsisten dan memiliki solusi (${scalarAssignments.join(", ")}), maka vektor <strong>c̄ merupakan kombinasi linear</strong> dari ${vLabels.join(", ")}.`,
                    `Jadi, dapat dituliskan: <span class="vec-formula-highlight">c̄ = ${combExpr}</span>.`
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
                conclusionCardHtml = renderStepCardHtml({
                    badge: "Tahap 3",
                    title: "Pemeriksaan Konsistensi SPL dari Hasil OBE",
                    desc: `Perhatikan baris ke-${res.inconsistentRow + 1} pada matriks hasil OBE terakhir:`,
                    bodyLines: [
                        `Baris ${res.inconsistentRow + 1} menghasilkan persamaan: <strong>0 = ${badRhs}</strong> (kontradiksi, karena 0 ≠ ${badRhs}).`,
                        `Artinya SPL <strong>tidak konsisten</strong> (tidak mempunyai solusi skalar ${kLabels.join(", ")} yang memenuhi).`
                    ]
                });

                kesimpulanLines = [
                    `Karena SPL tidak konsisten (terdapat kontradiksi <strong>0 = ${badRhs}</strong> pada baris ${res.inconsistentRow + 1}), tidak ada skalar ${kLabels.join(", ")} yang memenuhi.`,
                    `Jadi, <span class="vec-formula-highlight">c̄ BUKAN merupakan kombinasi linear dari ${vLabels.join(", ")}</span>.`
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
                    ),
                    renderSubphaseGroupHtml(
                        "Tahap 3",
                        "Pembacaan Hasil OBE & Verifikasi",
                        `<div class="obe-steps-container">${conclusionCardHtml}</div>`
                    )
                ].join(""),
                kesimpulanTitle: "Kesimpulan Uji Kombinasi Linear",
                kesimpulanLines,
                verdictHtml,
                extraSummaryHtml: zeroHint
            });
        }

        function runSpanIndep() {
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

            const res = analyzeSpanAndIndependence(vecs, { isMatrix2x2: isM22 });
            const spaceLabel = isM22 ? "M₂ₓ₂" : `R<sup>${n}</sup>`;
            const kLabels = Array.from({ length: k }, (_, i) => `k<sub>${i + 1}</sub>`);

            // Tahap 1: Penyusunan Persamaan Kombinasi Linear Umum -> SPL
            const coeffMat = Array.from({ length: n }, (_, r) => res.vectors.map((v) => v[r]));
            const alignedSplHtml = renderAlignedSplHtml(coeffMat, kLabels, res.varLabels);

            let setupStepsHtml = "";
            if (isM22) {
                const matComboExpr = res.vectors.map((v, i) => `k<sub>${i + 1}</sub>${renderSmallMatrix2x2Html(v)}`).join(" + ");
                const combinedCells = Array.from({ length: 4 }, (_, r) =>
                    formatLinearExprFromCoeffs(
                        res.vectors.map((v) => v[r]),
                        kLabels
                    )
                );
                setupStepsHtml = [
                    renderStepCardHtml({
                        badge: "Tahap 1A",
                        title: "Susun Kombinasi Linear Matriks Sembarang di M₂ₓ₂",
                        desc: "Ambil matriks sembarang berukuran 2×2 lalu nyatakan sebagai kombinasi linear dari M₁, M₂, M₃, M₄:",
                        bodyLines: [
                            `${matComboExpr} = ${renderSmallMatrix2x2Html(["a", "b", "c", "d"])}`,
                            `${renderSmallMatrix2x2Html(combinedCells)} = ${renderSmallMatrix2x2Html(["a", "b", "c", "d"])}`
                        ]
                    }),
                    renderStepCardHtml({
                        badge: "Tahap 1B",
                        title: "Samakan Elemen Bersesuaian Menjadi SPL",
                        desc: "Samakan masing-masing dari 4 posisi matriks (1,1), (1,2), (2,1), dan (2,2):",
                        rawBodyHtml: `
                          ${alignedSplHtml}
                          <div class="vec-formula-line">Bentuk matriks MK·k̄ = (a, b, c, d)ᵀ siap direduksi dengan OBE.</div>
                        `
                    })
                ].join("");
            } else {
                const vecComboExpr = res.vectors.map((v, i) => `k<sub>${i + 1}</sub>${renderColumnVectorHtml(v)}`).join(" + ");
                setupStepsHtml = [
                    renderStepCardHtml({
                        badge: "Tahap 1A",
                        title: `Ambil Vektor Sembarang di R${n === 2 ? "²" : n === 3 ? "³" : "⁴"} & Susun Kombinasi Linear`,
                        desc: `Misalkan ū = (${res.varLabels.join(", ")})ᵀ adalah vektor sembarang, tuliskan ū = k₁v̄₁ + … + k${k}v̄${k}:`,
                        bodyLines: [`${vecComboExpr} = ${renderColumnVectorHtml(res.varLabels)}`]
                    }),
                    renderStepCardHtml({
                        badge: "Tahap 1B",
                        title: "Ubah ke Sistem Persamaan Linear (SPL)",
                        desc: `Samakan komponen baris ke-1 sampai baris ke-${n}:`,
                        rawBodyHtml: alignedSplHtml
                    })
                ].join("");
            }

            // Tahap 3: Langkah Determinan (jika matriks persegi)
            let detStepsSectionHtml = "";
            if (res.detRes) {
                const detCards = res.detRes.steps
                    .map((st, idx) =>
                        renderStepCardHtml({
                            badge: idx === 0 ? "Awal" : `Langkah ${idx}`,
                            title: st.title,
                            desc: st.desc,
                            opsBoxHtml: renderOpsBoxHtml(st.operations, st.type),
                            matrixCaption: idx === 0 ? "Matriks Koefisien Awal" : "Matriks Hasil Reduksi",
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
                        title: "Hitung Nilai Determinan dari Diagonal Utama Segitiga Atas",
                        desc: "Kalikan faktor tanda pertukaran baris dengan seluruh entri diagonal utama matriks segitiga atas:",
                        bodyLines: [
                            `det(MK) = ${signPrefix}${diagProd} = <span class="vec-formula-highlight">${res.detVal.toMathDisplayHtml()}</span>`,
                            !res.detVal.isZero()
                                ? `Karena <strong>det(MK) ≠ 0</strong>, SPL konsisten untuk setiap ruas kanan (membangun ${spaceLabel}) dan SPL homogen hanya punya solusi tunggal (bebas linear).`
                                : `Karena <strong>det(MK) = 0</strong>, terdapat baris nol / variabel bebas sehingga himpunan <strong>bukan basis</strong>.`
                        ]
                    });
                }

                detStepsSectionHtml = renderSubphaseGroupHtml(
                    "Tahap 3",
                    "Perhitungan Determinan Matriks Koefisien (Reduksi Baris)",
                    `<div class="obe-steps-container">${detCards}${detSummaryCard}</div>`
                );
            }

            // Tahap 4: Penafsiran Hasil OBE untuk Membangun & Bebas Linear
            const symRhsStrings = res.rrefRes.symBlock.map((rowCoeffs) => formatLinearExprFromCoeffs(rowCoeffs, res.varLabels));
            const spanEqLines = extractRrefEquationLines(res.rrefRes.rref, k, kLabels, symRhsStrings, true);
            const spanStepCard = renderStepCardHtml({
                badge: "Uji 1 (Span)",
                title: `Penafsiran Uji Membangun ${spaceLabel} dari RREF Simbolik`,
                desc: "Baca baris-baris matriks hasil OBE dengan ruas kanan simbolik:",
                bodyLines: [
                    ...spanEqLines.map((eq, idx) => `Baris ${idx + 1}: <strong>${eq}</strong>`),
                    res.spansSpace
                        ? `Tidak ada baris berbentuk 0 = ekspresi(${res.varLabels.join(", ")}). SPL selalu konsisten untuk sembarang (${res.varLabels.join(", ")}) → <span class="vec-formula-highlight">S membangun ${spaceLabel}</span>.`
                        : `Agar SPL konsisten, baris nol menuntut syarat: <strong>${res.spanConstraints.join(" dan ")}</strong>. Ini kontradiksi dengan pengambilan vektor sembarang (unsur-unsurnya bebas, tak bersyarat) → <span class="vec-formula-highlight">S TIDAK membangun ${spaceLabel}</span>.`
                ]
            });

            const nullDeriv = buildNullSpaceDerivationSteps(res.rrefRes.rref, res.rrefRes.pivotCols, k, kLabels, "t", 1);
            const labelsForDep = Array.from({ length: k }, (_, i) => (isM22 ? `M<sub>${i + 1}</sub>` : `v̄<sub>${i + 1}</sub>`));
            let indepSummaryLine = "";
            if (res.isIndependent) {
                indepSummaryLine = `Semua skalar bernilai nol (solusi tunggal/trivial) → <span class="vec-formula-highlight">S saling bebas linear</span>.`;
            } else {
                const exVec = res.nullRes.basis[0].vector;
                const exScalars = exVec.map((val, i) => `k<sub>${i + 1}</sub>=${val.toMathDisplayHtml()}`).join(", ");
                const depExpr = `${formatLinearExprFromCoeffs(exVec, labelsForDep)} = 0̄`;
                indepSummaryLine = `Karena ada variabel bebas (misal pilih t₁ = 1 ⇒ ${exScalars}), diperoleh solusi tak hingga banyak (non-trivial) seperti <strong>${depExpr}</strong> → <span class="vec-formula-highlight">S bergantung linear</span>.`;
            }
            const indepConclusionCard = renderStepCardHtml({
                badge: `Langkah ${nullDeriv.nextStepNum}`,
                title: "Hasil Uji Bebas Linear & Basis",
                desc: "Tetapkan ū = 0̄ (SPL homogen) lalu simpulkan sifat bebas linear:",
                bodyLines: [indepSummaryLine]
            });

            const verdictClass = res.isBasis
                ? "vs-verdict-card--success"
                : res.isIndependent || res.spansSpace
                  ? "vs-verdict-card--warning"
                  : "vs-verdict-card--danger";

            const verdictMain = res.isBasis ? `Himpunan S MERUPAKAN BASIS bagi ${spaceLabel}` : `Himpunan S BUKAN Basis bagi ${spaceLabel}`;

            const detPill = res.detVal !== null ? `<span class="vs-verdict-pill">det(MK) = ${res.detVal.toMathDisplayHtml()}</span>` : "";

            const verdictHtml = `
        <div class="vs-verdict-card ${verdictClass}">
          <span class="vs-verdict-kicker">Analisis Membangun, Bebas Linear &amp; Basis (${spaceLabel})</span>
          <div class="vs-verdict-main">${verdictMain}</div>
          <div class="vs-verdict-pills">
            <span class="vs-verdict-pill">${res.isIndependent ? "✓ Bebas Linear" : "✕ Bergantung Linear"}</span>
            <span class="vs-verdict-pill">${res.spansSpace ? `✓ Membangun ${spaceLabel}` : `✕ Tidak Membangun ${spaceLabel}`}</span>
            <span class="vs-verdict-pill">Rank = ${res.rrefRes.rank}</span>
            ${detPill}
          </div>
        </div>
      `;

            // Relasi ketergantungan linear jika bergantung linear
            let depRelationHtml = "";
            if (!res.isIndependent && res.nullRes.basis.length > 0) {
                const relLines = res.nullRes.basis
                    .map((item) => `${formatLinearExprFromCoeffs(item.vector, labelsForDep)} = 0̄`)
                    .join("<br>");
                depRelationHtml = `
          <div class="vs-metric-card">
            <span class="vs-metric-label">Relasi Ketergantungan Linear (Solusi Non-Trivial)</span>
            <div class="vs-metric-val">${relLines}</div>
            <span class="vs-metric-sub">SPL homogen memiliki solusi tak hingga banyak karena terdapat variabel bebas (rank = ${res.rrefRes.rank} &lt; ${k}).</span>
          </div>
        `;
            }

            // Syarat konsistensi jika tidak membangun
            let spanConstraintHtml = "";
            if (!res.spansSpace && res.spanConstraints.length > 0) {
                spanConstraintHtml = `
          <div class="vs-metric-card">
            <span class="vs-metric-label">Syarat Konsistensi yang Membatasi (Kontradiksi Vektor Sembarang)</span>
            <div class="vs-metric-val">${res.spanConstraints.join(" ; ")}</div>
            <span class="vs-metric-sub">Agar SPL konsisten, komponen vektor sembarang harus memenuhi syarat di atas. Karena unsur vektor sembarang seharusnya bebas (tak bersyarat), himpunan ini <strong>tidak membangun</strong> ${spaceLabel}.</span>
          </div>
        `;
            }

            const checkGridHtml = `
        <div class="vs-check-grid">
          <div class="vs-check-item ${res.isIndependent ? "vs-check-item--pass" : "vs-check-item--fail"}">
            <div class="vs-check-head">
              <span class="vs-check-title">1. Uji Bebas Linear (SPL Homogen = 0̄)</span>
              <span class="vs-status-chip ${res.isIndependent ? "vs-status-chip--pass" : "vs-status-chip--fail"}">${res.isIndependent ? "Bebas Linear" : "Bergantung Linear"}</span>
            </div>
            <div class="vs-check-desc">
              ${
                  res.isIndependent
                      ? `Setiap kolom (${k} variabel k<sub>i</sub>) memiliki 1 utama (rank = ${res.rrefRes.rank} = ${k}), sehingga SPL homogen hanya punya solusi tunggal (trivial) k<sub>1</sub> = … = k<sub>${k}</sub> = 0.`
                      : `Jumlah 1 utama (rank = ${res.rrefRes.rank}) lebih kecil dari jumlah vektor (${k}), sehingga SPL homogen punya solusi tak hingga banyak (non-trivial).`
              }
            </div>
          </div>

          <div class="vs-check-item ${res.spansSpace ? "vs-check-item--pass" : "vs-check-item--fail"}">
            <div class="vs-check-head">
              <span class="vs-check-title">2. Uji Membangun (${spaceLabel})</span>
              <span class="vs-status-chip ${res.spansSpace ? "vs-status-chip--pass" : "vs-status-chip--fail"}">${res.spansSpace ? "Membangun" : "Tidak Membangun"}</span>
            </div>
            <div class="vs-check-desc">
              ${
                  res.spansSpace
                      ? `Setiap baris memiliki 1 utama (rank = ${res.rrefRes.rank} = dimensi ${n}), sehingga SPL selalu konsisten untuk setiap unsur sembarang di ${spaceLabel}.`
                      : `Terdapat baris nol di blok koefisien (rank = ${res.rrefRes.rank} &lt; dimensi ${n}), sehingga tidak semua vektor di ${spaceLabel} dapat dibentuk.`
              }
            </div>
          </div>
        </div>
        ${depRelationHtml}
        ${spanConstraintHtml}
      `;

            // Visualisasi 3D jika R^3
            let plot3DHtml = "";
            if (!isM22 && n === 3) {
                plot3DHtml = render3DCartesianSvg(
                    res.vectors.map((vec, idx) => ({
                        label: `v${idx + 1}`,
                        coords: vec.map((c) => c.n / c.d)
                    })),
                    `Visualisasi Himpunan Vektor di R³ (${res.isBasis ? "Basis R³" : res.isIndependent ? "Bebas Linear" : "Bergantung Linear"})`
                );
            }

            const diketahuiItems = isM22
                ? [
                      `Ruang vektor: <strong>M<sub>2×2</sub></strong> (matriks berordo 2×2).`,
                      `Himpunan matriks: S = { ${res.vectors.map((v, i) => renderSmallMatrix2x2Html(v, `M<sub>${i + 1}</sub>`)).join(" , ")} }`
                  ]
                : [
                      `Ruang vektor: <strong>R<sup>${n}</sup></strong>`,
                      ...res.vectors.map((v, i) => `Vektor v̄<sub>${i + 1}</sub> = <strong>${renderRowVectorHtml(v)}</strong>`)
                  ];

            resultOutput.innerHTML = renderAcademicStructureHtml({
                diketahuiTitle: `Himpunan Uji S pada ${spaceLabel}`,
                diketahuiLines: diketahuiItems,
                ditanyaTitle: "Pengujian Membangun, Bebas Linear & Basis",
                ditanyaLines: [
                    `1. Apakah himpunan S <strong>membangun (span)</strong> ruang vektor ${spaceLabel}?`,
                    `2. Apakah anggota S <strong>saling bebas linear</strong> atau <strong>bergantung linear</strong>?`,
                    `3. Apakah himpunan S merupakan <strong>basis</strong> bagi ${spaceLabel}?`
                ],
                penyelesaianHtml: [
                    renderSubphaseGroupHtml(
                        "Tahap 1",
                        "Penyusunan Persamaan Kombinasi Linear & SPL",
                        `<div class="obe-steps-container">${setupStepsHtml}</div>`
                    ),
                    renderSubphaseGroupHtml(
                        "Tahap 2",
                        "Langkah OBE Lengkap (dengan Pelacakan Vektor Sembarang)",
                        `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefRes.steps, {
                            symbolicVarLabels: res.varLabels,
                            highlightFinalPivots: res.rrefRes.pivotPositions
                        })}</div>`
                    ),
                    detStepsSectionHtml,
                    renderSubphaseGroupHtml(
                        `Tahap ${res.detRes ? "4" : "3"}`,
                        "Penarikan Syarat Membangun & Solusi Homogen",
                        `<div class="obe-steps-container">${spanStepCard}${nullDeriv.cards.join("")}${indepConclusionCard}</div>`
                    ),
                    plot3DHtml
                ]
                    .filter(Boolean)
                    .join(""),
                kesimpulanTitle: `Kesimpulan Akhir untuk Himpunan S di ${spaceLabel}`,
                kesimpulanLines: [
                    `Berdasarkan hasil OBE${res.detVal !== null ? ` dan det(MK) = ${res.detVal.toMathDisplayHtml()}` : ""}:`,
                    `• <strong>Sifat Membangun:</strong> ${
                        res.spansSpace
                            ? `S <strong>membangun ${spaceLabel}</strong> karena setiap baris memiliki 1 utama (rank = ${res.rrefRes.rank} = dimensi ${n}).`
                            : `S <strong>TIDAK membangun ${spaceLabel}</strong> karena muncul syarat pembatas (${res.spanConstraints.join(" ; ")}).`
                    }`,
                    `• <strong>Sifat Bebas Linear:</strong> ${
                        res.isIndependent
                            ? `S <strong>saling bebas linear</strong> karena SPL homogen hanya memiliki solusi tunggal trivial.`
                            : `S <strong>bergantung linear</strong> karena SPL homogen memiliki solusi tak hingga banyak (rank = ${res.rrefRes.rank} < ${k}).`
                    }`,
                    `Jadi, <span class="vec-formula-highlight">${
                        res.isBasis
                            ? `himpunan S MERUPAKAN BASIS bagi ${spaceLabel}`
                            : `himpunan S BUKAN merupakan basis bagi ${spaceLabel}`
                    }</span>.`
                ],
                verdictHtml,
                extraSummaryHtml: checkGridHtml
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

            const res = analyzeMatrixSubspaces(rawMat);

            const renderBasisCollection = (vecList, emptyMsg) => {
                if (!vecList || vecList.length === 0) {
                    return `<span class="vs-metric-sub">${emptyMsg}</span>`;
                }
                const items = vecList
                    .map((v, i) => `${i > 0 ? '<span class="vs-comma">,</span>' : ""}${renderColumnVectorHtml(v)}`)
                    .join("");
                return `<div class="vs-basis-set"><span class="vs-brace">{</span>${items}<span class="vs-brace">}</span></div>`;
            };

            const colBasisHtml = renderBasisCollection(
                res.colSpaceBasis.map((b) => b.vector),
                "Hanya vektor nol {0̄} (dimensi 0)."
            );
            const rowBasisOrigHtml = renderBasisCollection(
                res.rowSpaceBasisFromOriginal.map((b) => b.vector),
                "Hanya vektor nol {0̄} (dimensi 0)."
            );
            const nullBasisHtml = renderBasisCollection(
                res.nullSpaceBasis.map((b) => b.vector),
                "Hanya solusi trivial x̄ = 0̄ (nulitas = 0)."
            );

            // Persamaan parametrik ruang solusi (gunakan t1, t2, ... agar tidak bentrok dengan nama variabel)
            const varNames = n <= 4 ? ["p", "q", "r", "s"].slice(0, n) : Array.from({ length: n }, (_, i) => `x<sub>${i + 1}</sub>`);
            const varPlainNames = n <= 4 ? ["p", "q", "r", "s"].slice(0, n) : Array.from({ length: n }, (_, i) => `x${i + 1}`);
            let parametricHtml = "";
            if (res.nullity === 0) {
                parametricHtml = `(${varPlainNames.join(", ")})ᵀ = 0̄ (solusi tunggal trivial)`;
            } else {
                const terms = res.nullSpaceBasis
                    .map((item, idx) => `t<sub>${idx + 1}</sub>·${renderRowVectorHtml(item.vector)}ᵀ`)
                    .join(" + ");
                parametricHtml = `(${varPlainNames.join(", ")})ᵀ = ${terms}`;
            }

            const pivotColLabels = res.rrefA.pivotCols.map((c) => `Kolom ${c + 1}`).join(", ") || "Tidak ada";
            const pivotRowLabels = res.rrefAT.pivotCols.map((c) => `Baris ${c + 1}`).join(", ") || "Tidak ada";

            // Langkah penentuan basis ruang kolom & rank secara bertahap
            const colBasisDerivationCard = renderStepCardHtml({
                badge: "Penarikan Basis Kolom",
                title: "Ambil Kolom Asal A yang Bersesuaian dengan Kolom Pivot RREF(A)",
                desc: "Perhatikan posisi 1 utama (disorot hijau) pada matriks RREF(A) di atas, lalu ambil kolom pada matriks asal A di posisi yang sama:",
                bodyLines: [
                    `Kolom yang memiliki 1 utama pada RREF(A): <strong>${pivotColLabels}</strong> (total ${res.rank} kolom).`,
                    res.colSpaceBasis.length > 0
                        ? `Ambil kolom tersebut dari matriks asal A → ${res.colSpaceBasis
                              .map((b) => `Kolom ${b.colIndex + 1} = ${renderColumnVectorHtml(b.vector)}`)
                              .join(" , ")}`
                        : `Karena tidak ada pivot, basis ruang kolom hanya {0̄}.`,
                    `Dimensi ruang kolom = jumlah vektor basis = <span class="vec-formula-highlight">Rank(A) = ${res.rank}</span>.`
                ]
            });

            // Langkah penentuan basis ruang baris secara bertahap
            const rowBasisDerivationCard = renderStepCardHtml({
                badge: "Penarikan Basis Baris",
                title: "Ambil Baris Asal A yang Bersesuaian dengan Kolom Pivot RREF(Aᵀ)",
                desc: "Kolom ber-1 utama pada hasil OBE matriks Aᵀ menunjukkan indeks baris pada matriks asal A yang saling bebas linear:",
                bodyLines: [
                    `Kolom yang memiliki 1 utama pada RREF(Aᵀ): <strong>${res.rrefAT.pivotCols.map((c) => `Kolom ${c + 1}`).join(", ") || "Tidak ada"}</strong>.`,
                    res.rowSpaceBasisFromOriginal.length > 0
                        ? `Bersesuaian dengan baris matriks asal A → ${res.rowSpaceBasisFromOriginal
                              .map((b) => `Baris ${b.rowIndex + 1} = ${renderColumnVectorHtml(b.vector)}`)
                              .join(" , ")}`
                        : `Basis ruang baris hanya {0̄}.`,
                    `Dimensi ruang baris = dimensi ruang kolom = <span class="vec-formula-highlight">Rank(A) = ${res.rank}</span>.`
                ]
            });

            // Langkah penentuan basis ruang solusi (null space) & nulitas secara bertahap
            const nullDeriv = buildNullSpaceDerivationSteps(res.rrefA.rref, res.rrefA.pivotCols, n, varNames, "t", 1);
            const nullConclusionCard = renderStepCardHtml({
                badge: `Langkah ${nullDeriv.nextStepNum}`,
                title: "Tarik Basis Ruang Solusi, Nulitas & Verifikasi Teorema Rank–Nulitas",
                desc: "Ambil vektor-vektor pengali parameter sebagai basis ruang solusi SPL homogen Ax = 0:",
                bodyLines: [
                    `Basis Ruang Solusi = ${nullBasisHtml}`,
                    `Banyaknya vektor basis (= jumlah variabel bebas) adalah <span class="vec-formula-highlight">Nulitas(A) = ${res.nullity}</span>.`,
                    `Verifikasi Teorema Rank–Nulitas: Rank(A) + Nulitas(A) = ${res.rank} + ${res.nullity} = <strong>${n}</strong> (sama dengan jumlah kolom/variabel).`
                ]
            });

            const homSplHtml = renderAlignedSplHtml(res.matA, varNames, Array(m).fill("0"));

            const sbVerdictHtml = `
        <div class="vs-verdict-card vs-verdict-card--success">
          <span class="vs-verdict-kicker">Analisis Basis Subruang Fundamental Matriks A (${m}×${n})</span>
          <div class="vs-verdict-main">Rank(A) = ${res.rank} &nbsp;•&nbsp; Nulitas(A) = ${res.nullity}</div>
          <div class="vs-verdict-pills">
            <span class="vs-verdict-pill">Kolom Pivot A: ${pivotColLabels}</span>
            <span class="vs-verdict-pill">Baris Basis A: ${pivotRowLabels}</span>
            <span class="vs-verdict-pill">Rank + Nulitas = ${res.rank} + ${res.nullity} = ${n}</span>
          </div>
        </div>
      `;

            const sbMetricsHtml = `
        <div class="vs-rank-theorem-bar">
          Teorema Rank–Nulitas: dim(Ruang Baris) = dim(Ruang Kolom) = Rank(A) = ${res.rank} &nbsp;|&nbsp; Rank(A) + Nulitas(A) = ${res.rank} + ${res.nullity} = ${n} (jumlah kolom)
        </div>

        <div class="vs-metrics-grid">
          <div class="vs-metric-card vs-metric-card--highlight">
            <span class="vs-metric-label">Basis Ruang Kolom (dim = ${res.rank})</span>
            <div class="vs-metric-val">${colBasisHtml}</div>
            <span class="vs-metric-sub">Diambil dari kolom asal matriks A yang bersesuaian dengan kolom ber-1 utama pada hasil OBE (${pivotColLabels}).</span>
          </div>

          <div class="vs-metric-card vs-metric-card--highlight">
            <span class="vs-metric-label">Basis Ruang Baris (dim = ${res.rank})</span>
            <div class="vs-metric-val">${rowBasisOrigHtml}</div>
            <span class="vs-metric-sub">Diperoleh dari OBE pada Aᵀ lalu mengambil baris asal A yang bersesuaian (${pivotRowLabels}).</span>
          </div>

          <div class="vs-metric-card vs-metric-card--emerald">
            <span class="vs-metric-label">Basis Ruang Solusi / Null Space (Nulitas = ${res.nullity})</span>
            <div class="vs-metric-val">${nullBasisHtml}</div>
            <span class="vs-metric-sub">Bentuk parametrik SPL homogen Ax = 0: <code>${parametricHtml}</code></span>
          </div>
        </div>
      `;

            resultOutput.innerHTML = renderAcademicStructureHtml({
                diketahuiTitle: `Matriks A (${m}×${n}) & SPL Homogen Terkait`,
                diketahuiRawHtml: `
                  <div class="vec-formula-line">Diberikan matriks A berukuran <strong>${m} × ${n}</strong>:${renderMatrixTableHtml(res.matA)}</div>
                  <div class="vec-formula-line">SPL homogen Ax = 0 dengan variabel (${varNames.join(", ")}) adalah:</div>
                  ${homSplHtml}
                `,
                ditanyaTitle: "Basis Subruang, Rank & Nulitas yang Dicari",
                ditanyaLines: [
                    `a. Tentukan <strong>Basis Ruang Kolom</strong> dan nilai <strong>Rank(A)</strong>.`,
                    `b. Tentukan <strong>Basis Ruang Baris</strong> matriks A (melalui OBE pada Aᵀ).`,
                    `c. Tentukan <strong>Basis Ruang Solusi (Null Space)</strong> dan nilai <strong>Nulitas(A)</strong>.`,
                    `d. Verifikasi <strong>Teorema Rank–Nulitas</strong> (Rank + Nulitas = ${n}).`
                ],
                penyelesaianHtml: [
                    renderSubphaseGroupHtml(
                        "Bagian A",
                        "Langkah OBE pada Matriks A & Penentuan Basis Ruang Kolom (Rank)",
                        `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefA.steps, {
                            highlightFinalPivots: res.rrefA.pivotPositions
                        })}${colBasisDerivationCard}</div>`
                    ),
                    renderSubphaseGroupHtml(
                        "Bagian B",
                        "Langkah OBE pada Transpose Aᵀ & Penentuan Basis Ruang Baris",
                        `<div class="obe-steps-container">${renderObeStepsHtml(res.rrefAT.steps, {
                            highlightFinalPivots: res.rrefAT.pivotPositions
                        })}${rowBasisDerivationCard}</div>`
                    ),
                    renderSubphaseGroupHtml(
                        "Bagian C",
                        "Langkah Penentuan Basis Ruang Solusi (Null Space) & Nulitas",
                        `<div class="obe-steps-container">${nullDeriv.cards.join("")}${nullConclusionCard}</div>`
                    )
                ].join(""),
                kesimpulanTitle: `Kesimpulan Basis Subruang Matriks A (${m}×${n})`,
                kesimpulanLines: [
                    `Jadi, untuk matriks A berukuran ${m} × ${n} tersebut diperoleh:`,
                    `• <strong>Rank(A) = ${res.rank}</strong> (dimensi ruang kolom = dimensi ruang baris = ${res.rank}).`,
                    `• <strong>Nulitas(A) = ${res.nullity}</strong> (dimensi ruang solusi Ax = 0).`,
                    `• <strong>Teorema Rank–Nulitas:</strong> Rank(A) + Nulitas(A) = ${res.rank} + ${res.nullity} = <span class="vec-formula-highlight">${n}</span> (terbukti sama dengan jumlah kolom/variabel).`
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

            const res = evaluateSubspaceCase(state.subCase, params);

            const cardsHtml = res.checks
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

            const orderedStepsHtml = res.checks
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
                else if (state.mode === "span_indep") runSpanIndep();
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

        function setMode(newMode) {
            state.mode = newMode;
            updateActivePills(modePills, "mode", newMode);
            Object.keys(panels).forEach((key) => {
                if (panels[key]) panels[key].classList.toggle("hidden", key !== newMode);
            });
            hideError();
            if (resultArea) resultArea.classList.add("hidden");
        }

        function applyPreset(presetId) {
            if (presetId === "euc_r4") {
                setMode("euclidean");
                state.eucDim = 4;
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
                setMode("span_indep");
                state.siSpace = "rn";
                state.siDim = 3;
                state.siCount = 3;
                updateActivePills(siSpacePills, "space", "rn");
                updateActivePills(siDimPills, "dim", 3);
                updateActivePills(siCountPills, "count", 3);
                renderSpanIndepInputs([
                    [1, 1, 2],
                    [1, 0, 1],
                    [2, 1, 3]
                ]);
                computeActiveMode();
            } else if (presetId === "dep_r3") {
                setMode("span_indep");
                state.siSpace = "rn";
                state.siDim = 3;
                state.siCount = 3;
                updateActivePills(siSpacePills, "space", "rn");
                updateActivePills(siDimPills, "dim", 3);
                updateActivePills(siCountPills, "count", 3);
                renderSpanIndepInputs([
                    [-1, 3, 2],
                    [1, 1, -1],
                    [2, -6, -4]
                ]);
                computeActiveMode();
            } else if (presetId === "basis_m22") {
                setMode("span_indep");
                state.siSpace = "m22";
                updateActivePills(siSpacePills, "space", "m22");
                renderSpanIndepInputs([
                    [3, 6, 3, -6],
                    [0, -1, -1, 0],
                    [0, -8, -12, -4],
                    [1, 0, -1, 2]
                ]);
                computeActiveMode();
            } else if (presetId === "quiz_m22") {
                setMode("span_indep");
                state.siSpace = "m22";
                updateActivePills(siSpacePills, "space", "m22");
                renderSpanIndepInputs([
                    [1, 2, 1, 1],
                    [1, 0, 0, 1],
                    [0, 0, 0, 1],
                    [0, 2, 1, 3]
                ]);
                computeActiveMode();
            } else if (presetId === "basis_ijk") {
                setMode("span_indep");
                state.siSpace = "rn";
                state.siDim = 3;
                state.siCount = 3;
                updateActivePills(siSpacePills, "space", "rn");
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
                state.sbRows = 3;
                state.sbCols = 4;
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
                state.sbRows = 4;
                state.sbCols = 4;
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
                renderSpanIndepInputs();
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
