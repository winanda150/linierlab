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

    function renderColumnVectorHtml(comps, labelHtml = "") {
        const rows = comps
            .map((c) => `<tr><td class="vec-col-cell">${typeof c === "string" ? c : c.toHtml()}</td></tr>`)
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
        return `(${comps.map((c) => c.toMathDisplayHtml()).join(", ")})`;
    }

    function renderSmallMatrix2x2Html(vals, labelHtml = "") {
        return `
      <span class="vec-col-wrapper">
        ${labelHtml ? `<span class="vec-label">${labelHtml} =</span>` : ""}
        <span class="vec-paren-box">
          <table class="vec-col-table">
            <tbody>
              <tr><td class="vec-col-cell">${vals[0].toHtml()}</td><td class="vec-col-cell">${vals[1].toHtml()}</td></tr>
              <tr><td class="vec-col-cell">${vals[2].toHtml()}</td><td class="vec-col-cell">${vals[3].toHtml()}</td></tr>
            </tbody>
          </table>
        </span>
      </span>
    `;
    }

    function renderMatrixTableHtml(matFrac, options = {}) {
        const { dividerAfterCol = -1, highlightPivotCols = null, pivotPositions = null, symbolicRight = null } = options;
        const m = matFrac.length;
        const totalCols = matFrac[0].length;
        const pivotColSet = highlightPivotCols ? new Set(highlightPivotCols) : null;
        const pivotPosSet = pivotPositions ? new Set(pivotPositions.map(([r, c]) => `${r},${c}`)) : null;

        let html = `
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
        html += `
            </tbody>
          </table>
        </div>
      </div>
    `;
        return html;
    }

    function renderObeStepsHtml(steps, options = {}) {
        const { dividerAfterCol = -1, symbolicVarLabels = null, highlightFinalPivots = null } = options;
        return steps
            .map((step, idx) => {
                const isInitial = step.type === "initial";
                const isLast = idx === steps.length - 1;
                const badgeText = isInitial ? "Awal" : `Langkah ${idx}`;

                let opsBoxHtml = "";
                if (step.operations && step.operations.length > 0) {
                    const boxClass =
                        step.type === "pivot_swap"
                            ? "obe-transform-box single-action-swap"
                            : step.type === "pivot_norm"
                              ? "obe-transform-box single-action-norm"
                              : "obe-transform-box";
                    const fClass =
                        step.type === "pivot_swap"
                            ? "obe-op-formula formula-swap"
                            : step.type === "pivot_norm"
                              ? "obe-op-formula formula-norm"
                              : "obe-op-formula";

                    const rowsHtml = step.operations
                        .map((op, opIdx) => {
                            const conn =
                                opIdx > 0
                                    ? `<div class="obe-long-arrow-connector" aria-hidden="true"><span class="arrow-shaft"></span><span class="arrow-head"></span></div>`
                                    : "";
                            return `${conn}<div class="obe-op-row"><span class="${fClass}">${formatObeFormulaHtml(op.formula)}</span><span class="obe-op-explanation">${op.desc}</span></div>`;
                        })
                        .join("");
                    opsBoxHtml = `<div class="${boxClass}">${rowsHtml}</div>`;
                }

                let tableHtml = "";
                if (symbolicVarLabels && step.symBlock) {
                    const rightStrings = step.symBlock.map((rowCoeffs) =>
                        formatLinearExprFromCoeffs(rowCoeffs, symbolicVarLabels)
                    );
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

                return `
          <div class="obe-step-card">
            <div class="obe-step-header">
              <div class="obe-header-left">
                <span class="step-num-badge">${badgeText}</span>
                <h3 class="obe-step-title">${step.title}</h3>
              </div>
            </div>
            ${step.desc ? `<p class="obe-step-desc">${step.desc}</p>` : ""}
            ${opsBoxHtml}
            <div class="obe-matrix-wrapper-card">
              <div class="obe-matrix-caption">${isInitial ? "Matriks Awal" : "Matriks Hasil OBE"}</div>
              ${tableHtml}
            </div>
          </div>
        `;
            })
            .join("");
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
            ? Array.from({ length: m }, (_, r) =>
                  Array.from({ length: m }, (_, c) => new Frac(r === c ? 1 : 0, 1))
              )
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
                const opStr = pivotVal.isNegative()
                    ? `B${row + 1} / (${pivotVal.toString()})`
                    : `B${row + 1} / ${pivotVal.toString()}`;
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
                    let opPart = "";
                    if (factor.isOne()) opPart = `- B${row + 1}`;
                    else if (factor.mul(new Frac(-1, 1)).isOne()) opPart = `+ B${row + 1}`;
                    else if (factor.isNegative()) opPart = `+ ${factor.mul(new Frac(-1, 1)).toString()}·B${row + 1}`;
                    else opPart = `- ${factor.toString()}·B${row + 1}`;

                    colOps.push({
                        formula: `B${r + 1} ${opPart}`,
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
     * Menghitung determinan eksak matriks persegi n x n menggunakan eliminasi Gauss (Frac).
     */
    function computeDeterminant(rawSquareMat) {
        const { Frac, toFracSafe } = App.Core;
        const n = rawSquareMat.length;
        const mat = rawSquareMat.map((row) => row.map((v) => toFracSafe(v)));
        let sign = 1;
        let det = new Frac(1, 1);

        for (let col = 0; col < n; col++) {
            let pivotRow = col;
            while (pivotRow < n && mat[pivotRow][col].isZero()) {
                pivotRow++;
            }
            if (pivotRow === n) {
                return new Frac(0, 1);
            }
            if (pivotRow !== col) {
                const tmp = mat[col];
                mat[col] = mat[pivotRow];
                mat[pivotRow] = tmp;
                sign = -sign;
            }
            const pivot = mat[col][col];
            det = det.mul(pivot);
            for (let r = col + 1; r < n; r++) {
                const factor = mat[r][col].div(pivot);
                if (!factor.isZero()) {
                    for (let c = col; c < n; c++) {
                        mat[r][c] = mat[r][c].sub(factor.mul(mat[col][c]));
                    }
                }
            }
        }
        return sign < 0 ? det.mul(new Frac(-1, 1)) : det;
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

        const rrefRes = computeRREF(aug, numVecs, {
            initialTitle: "Matriks Augmented [ V | w ]",
            initialDesc: `Susun vektor-vektor sebagai kolom matriks koefisien dan vektor target di sisi kanan:`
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

        const varLabels = isMatrix2x2
            ? ["a", "b", "c", "d"]
            : Array.from({ length: dim }, (_, i) => `u<sub>${i + 1}</sub>`);

        const rrefRes = computeRREF(matA, numVecs, {
            trackSymbolic: true,
            initialTitle: isMatrix2x2
                ? "Matriks Koefisien SPL dari Himpunan Matriks M₂ₓ₂"
                : `Matriks Koefisien SPL [ v₁ ... v${numVecs} | u ]`,
            initialDesc: isMatrix2x2
                ? "Menyamakan setiap unsur matriks kombinasi linear dengan matriks sembarang [a, b; c, d]:"
                : `Ambil vektor sembarang u = (${varLabels.join(", ")})ᵀ di R${dim === 2 ? "²" : dim === 3 ? "³" : "⁴"} dan susun ke dalam bentuk matriks:`
        });

        const isIndependent = rrefRes.rank === numVecs;
        const spansSpace = rrefRes.rank === dim;
        const isBasis = isIndependent && spansSpace;
        const detVal = dim === numVecs ? computeDeterminant(matA) : null;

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

            return {
                isSubspace: true,
                title: "W merupakan Subruang dari M₂ₓ₂",
                subtitle: "Himpunan matriks 2×2 dengan seluruh elemen diagonal utama bernilai nol",
                checks: [
                    {
                        num: "Syarat 1",
                        name: "Tidak Kosong (W ≠ ∅)",
                        passed: true,
                        mathHtml: `${renderSmallMatrix2x2Html([zero, zero, zero, zero], "O")} ∈ W`,
                        desc: "Matriks nol O memiliki diagonal utama 0, sehingga O ∈ W dan W ≠ { }."
                    },
                    {
                        num: "Syarat 2",
                        name: "Subhimpunan (W ⊆ V)",
                        passed: true,
                        mathHtml: `W ⊆ M<sub>2×2</sub>`,
                        desc: "Setiap elemen di W adalah matriks berukuran 2×2, sehingga jelas merupakan subhimpunan dari ruang vektor M₂ₓ₂."
                    },
                    {
                        num: "Syarat 3",
                        name: "Tertutup Penjumlahan (A + B ∈ W)",
                        passed: true,
                        mathHtml: `${renderSmallMatrix2x2Html(matA, "A")} + ${renderSmallMatrix2x2Html(matB, "B")} = ${renderSmallMatrix2x2Html(matSum)} ∈ W`,
                        desc: "Unsur diagonal utama hasil penjumlahan tetap 0 + 0 = 0, sehingga A + B ∈ W."
                    },
                    {
                        num: "Syarat 4",
                        name: "Tertutup Perkalian Skalar (kA ∈ W)",
                        passed: true,
                        mathHtml: `${k.toMathDisplayHtml()} · ${renderSmallMatrix2x2Html(matA, "A")} = ${renderSmallMatrix2x2Html(matKA)} ∈ W`,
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
            const detSum = a.mul(a).sub(b.mul(b));
            const sumFails = !detSum.isZero();

            return {
                isSubspace: false,
                title: "D BUKAN Subruang dari M₂ₓ₂",
                subtitle: "Himpunan semua matriks 2×2 yang determinannya nol (det = 0)",
                note: sumFails
                    ? null
                    : "Catatan: Anda memilih |a| = |b| sehingga kebetulan det(A+B) = 0. Untuk membuktikan bukan subruang cukup ada 1 contoh penyangkal dengan a ≠ ±b (misal a = 2, b = 1 ⇒ det(A+B) = 3 ≠ 0).",
                checks: [
                    {
                        num: "Syarat 1",
                        name: "Tidak Kosong (D ≠ ∅)",
                        passed: true,
                        mathHtml: `det(O) = 0 ⇒ O ∈ D`,
                        desc: "Matriks nol O memiliki det(O) = 0, sehingga D ≠ { }."
                    },
                    {
                        num: "Syarat 2",
                        name: "Subhimpunan (D ⊆ V)",
                        passed: true,
                        mathHtml: `D ⊆ M<sub>2×2</sub>`,
                        desc: "Setiap anggota D merupakan matriks berordo 2×2."
                    },
                    {
                        num: "Syarat 3",
                        name: "Tertutup Penjumlahan (A + B ∈ D)",
                        passed: false,
                        mathHtml: `${renderSmallMatrix2x2Html(matA, "A")} + ${renderSmallMatrix2x2Html(matB, "B")} = ${renderSmallMatrix2x2Html(matSum)}, det(A+B) = a² − b² = ${detSum.toMathDisplayHtml()}${sumFails ? " ≠ 0" : ""}`,
                        desc: sumFails
                            ? `det(A) = 0 dan det(B) = 0, namun det(A + B) = ${detSum.toString()} ≠ 0 sehingga A + B ∉ D. Tidak tertutup terhadap penjumlahan!`
                            : `Secara umum untuk a ≠ ±b, det(A + B) = a² − b² ≠ 0 sehingga A + B ∉ D. Coba ubah nilai a ≠ ±b untuk melihat contoh penyangkal langsung.`
                    },
                    {
                        num: "Syarat 4",
                        name: "Tertutup Perkalian Skalar (kA ∈ D)",
                        passed: true,
                        mathHtml: `det(${k.toMathDisplayHtml()}A) = k²·det(A) = ${k.mul(k).toMathDisplayHtml()}·0 = 0`,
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

            return {
                isSubspace: true,
                title: "W merupakan Subruang dari R³",
                subtitle: `Bidang melalui titik asal: ${eqLabel} = 0`,
                checks: [
                    {
                        num: "Syarat 1",
                        name: "Tidak Kosong (W ≠ ∅)",
                        passed: true,
                        mathHtml: `0̄ = (0, 0, 0) ⇒ ${p.toMathDisplayHtml()}(0) + ${q.toMathDisplayHtml()}(0) + ${r.toMathDisplayHtml()}(0) = 0`,
                        desc: "Vektor nol (0, 0, 0) memenuhi persamaan bidang, sehingga 0̄ ∈ W."
                    },
                    {
                        num: "Syarat 2",
                        name: "Subhimpunan (W ⊆ R³)",
                        passed: true,
                        mathHtml: `W ⊆ R³`,
                        desc: "Setiap vektor (x, y, z) ∈ W merupakan vektor di R³."
                    },
                    {
                        num: "Syarat 3",
                        name: "Tertutup Penjumlahan (u + v ∈ W)",
                        passed: true,
                        mathHtml: `u = ${renderRowVectorHtml(u)}, v = ${renderRowVectorHtml(v)} ⇒ u + v = ${renderRowVectorHtml(uv)} ∈ W`,
                        desc: "Substitusi u + v menghasilkan (0) + (0) = 0, sehingga u + v ∈ W."
                    },
                    {
                        num: "Syarat 4",
                        name: "Tertutup Perkalian Skalar (ku ∈ W)",
                        passed: true,
                        mathHtml: `${k.toMathDisplayHtml()}u = ${renderRowVectorHtml(ku)} ∈ W`,
                        desc: `Substitusi ku menghasilkan k(0) = 0 untuk k = ${k.toString()}, sehingga ku ∈ W.`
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
            originRes.note = "Catatan: Anda memasukkan d = 0, sehingga bidang melewati titik asal (0, 0, 0) dan memenuhi seluruh 4 syarat subruang.";
            return originRes;
        }
        const k = toFracSafe(params.k);
        const eqLabel = formatLinearExprFromCoeffs([p, q, r], ["x", "y", "z"]);
        const isAllZeroCoef = p.isZero() && q.isZero() && r.isZero();

        return {
            isSubspace: false,
            title: "W BUKAN Subruang dari R³",
            subtitle: isAllZeroCoef
                ? `Persamaan 0 = ${d.toString()} tidak memiliki solusi (himpunan kosong W = ∅)`
                : `Bidang tidak melalui titik asal: ${eqLabel} = ${d.toString()}`,
            checks: [
                {
                    num: "Syarat 1",
                    name: isAllZeroCoef ? "Tidak Kosong (W ≠ ∅)" : "Memuat Vektor Nol (0̄ ∈ W)",
                    passed: false,
                    mathHtml: `${p.toMathDisplayHtml()}(0) + ${q.toMathDisplayHtml()}(0) + ${r.toMathDisplayHtml()}(0) = 0 ≠ ${d.toMathDisplayHtml()}`,
                    desc: isAllZeroCoef
                        ? "Tidak ada satu pun vektor (x, y, z) yang memenuhi 0 = d (dengan d ≠ 0), sehingga W = ∅."
                        : "Vektor nol (0, 0, 0) tidak memenuhi persamaan karena ruas kanan d ≠ 0. Subruang wajib memuat vektor nol!"
                },
                {
                    num: "Syarat 2",
                    name: "Subhimpunan (W ⊆ R³)",
                    passed: true,
                    mathHtml: `W ⊆ R³`,
                    desc: "W merupakan himpunan bagian dari R³."
                },
                {
                    num: "Syarat 3",
                    name: "Tertutup Penjumlahan (u + v ∈ W)",
                    passed: false,
                    mathHtml: isAllZeroCoef
                        ? "W = ∅ (tidak ada unsur untuk dijumlahkan)"
                        : `Hasil substitusi (u + v) = ${d.toMathDisplayHtml()} + ${d.toMathDisplayHtml()} = ${d.add(d).toMathDisplayHtml()} ≠ ${d.toMathDisplayHtml()}`,
                    desc: isAllZeroCoef
                        ? "Himpunan kosong tidak dapat menjadi subruang."
                        : "Penjumlahan dua vektor di bidang menghasilkan konstanta 2d ≠ d, sehingga tidak tertutup."
                },
                {
                    num: "Syarat 4",
                    name: "Tertutup Perkalian Skalar (ku ∈ W)",
                    passed: false,
                    mathHtml: isAllZeroCoef
                        ? "W = ∅ (tidak ada unsur untuk dikalikan skalar)"
                        : `Hasil substitusi (${k.toMathDisplayHtml()}u) = ${k.mul(d).toMathDisplayHtml()}${k.isOne() ? " (gagal untuk k ≠ 1, misal k = 0)" : ` ≠ ${d.toMathDisplayHtml()}`}`,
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

        const { clearElement, escapeHtml, parseNumericInput } = App.Core;

        const state = {
            mode: "euclidean", // euclidean | lincomb | span_indep | subspace_basis | subspace_test
            eucDim: 4,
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

            host.innerHTML =
                buildBox("vs-euc-u", "Vektor ū", `R${n}`, uArr) +
                buildBox("vs-euc-v", "Vektor v̄", `R${n}`, vArr);
        }

        function renderLinCombInputs(vecs = null, target = null) {
            const host = document.getElementById("vs-lc-inputs-host");
            if (!host) return;
            const n = state.lcDim;
            const k = state.lcCount;

            const defVecs = [
                n === 3 ? [2, 4, 0] : Array.from({ length: n }, (_, i) => i + 1),
                n === 3 ? [1, -1, 3] : Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 1 : -1)),
                n === 3 ? [2, 4, 0] : Array.from({ length: n }, (_, i) => i + 2),
                Array.from({ length: n }, (_, i) => (i === 0 ? 1 : 0))
            ];
            const defTarget = n === 3 ? [4, 2, 6] : Array.from({ length: n }, (_, i) => 2 * (i + 1));

            let html = "";
            for (let vi = 0; vi < k; vi++) {
                const arr = vecs && vecs[vi] && vecs[vi].length === n ? vecs[vi] : defVecs[vi];
                html += `
          <div class="vs-vector-box">
            <div class="vs-vector-box-title">
              <span>Vektor v̄<sub>${vi + 1}</sub></span>
              <span class="vs-vector-badge">Basis Uji</span>
            </div>
            <div class="vs-comp-grid">
              ${arr
                  .map(
                      (val, idx) => `
                <div class="vs-comp-field">
                  <label class="vs-comp-label" for="vs-lc-v-${vi}-${idx}">komp ${idx + 1}</label>
                  <input type="text" id="vs-lc-v-${vi}-${idx}" data-vec="${vi}" class="vs-num-input" value="${escapeHtml(val)}" autocomplete="off" spellcheck="false">
                </div>
              `
                  )
                  .join("")}
            </div>
          </div>
        `;
            }

            const tArr = target && target.length === n ? target : defTarget;
            html += `
        <div class="vs-vector-box vs-vector-box--target">
          <div class="vs-vector-box-title">
            <span>Vektor Target w̄</span>
            <span class="vs-vector-badge">Diperiksa</span>
          </div>
          <div class="vs-comp-grid">
            ${tArr
                .map(
                    (val, idx) => `
              <div class="vs-comp-field">
                <label class="vs-comp-label" for="vs-lc-t-${idx}">w<sub>${idx + 1}</sub></label>
                <input type="text" id="vs-lc-t-${idx}" data-target="1" class="vs-num-input" value="${escapeHtml(val)}" autocomplete="off" spellcheck="false">
              </div>
            `
                )
                .join("")}
          </div>
        </div>
      `;

            host.innerHTML = html;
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
            host.innerHTML = html;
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
                      : Array.from({ length: m }, (_, r) =>
                            Array.from({ length: n }, (_, c) => (r === c ? 1 : r + c === 2 ? 2 : 0))
                        );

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
            host.innerHTML = TEN_AXIOMS.map(
                (ax) => `
          <div class="vs-axiom-card">
            <span class="vs-axiom-num">${ax.num}</span>
            <span class="vs-axiom-formula">${ax.formula}</span>
            <span class="vs-axiom-note">${ax.note}</span>
          </div>
        `
            ).join("");
        }

        /* ---------------- EKSEKUSI & RENDER HASIL ---------------- */

        function runEuclidean() {
            const host = document.getElementById("vs-euc-inputs-host");
            const kInput = document.getElementById("vs-euc-scalar-k");
            const check = readValidatedInputs(host);
            const parsedK = parseNumericInput(kInput ? kInput.value : "2");
            if (!check.ok || !parsedK.valid) {
                if (kInput && !parsedK.valid) kInput.setAttribute("aria-invalid", "true");
                showError("Input Komponen Tidak Valid", "Pastikan seluruh komponen vektor dan skalar k berisi bilangan bulat, desimal, atau pecahan (misal 1/2).");
                return;
            }
            if (kInput) kInput.removeAttribute("aria-invalid");

            const n = state.eucDim;
            const uRaw = check.values.slice(0, n);
            const vRaw = check.values.slice(n, 2 * n);
            const res = computeEuclideanSpace(uRaw, vRaw, parsedK.value);

            const sumTermsU = res.u.map((c) => `(${c.toMathDisplayHtml()})²`).join(" + ");
            const sumTermsV = res.v.map((c) => `(${c.toMathDisplayHtml()})²`).join(" + ");
            const sumTermsDist = res.u
                .map((c, i) => {
                    const vPart = res.v[i].isNegative()
                        ? `(${res.v[i].toMathDisplayHtml()})`
                        : res.v[i].toMathDisplayHtml();
                    return `(${c.toMathDisplayHtml()} − ${vPart})²`;
                })
                .join(" + ");
            const diffSqTerms = res.diffVec.map((c) => `(${c.toMathDisplayHtml()})²`).join(" + ");
            const dotTerms = res.u
                .map((c, i) => `(${c.toMathDisplayHtml()})(${res.v[i].toMathDisplayHtml()})`)
                .join(" + ");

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

            resultOutput.innerHTML = `
        <div class="vs-verdict-card vs-verdict-card--primary">
          <span class="vs-verdict-kicker">Hasil Komputasi Ruang Euclides R<sup>${n}</sup></span>
          <div class="vs-verdict-main">Panjang &amp; Jarak Dua Vektor di R<sup>${n}</sup></div>
          <div class="vs-verdict-pills">
            <span class="vs-verdict-pill">‖ū‖ = ${res.normU.html}</span>
            <span class="vs-verdict-pill">‖v̄‖ = ${res.normV.html}</span>
            <span class="vs-verdict-pill">d(ū, v̄) = ${res.distance.html}</span>
            <span class="vs-verdict-pill">ū • v̄ = ${res.dotUV.toMathDisplayHtml()}</span>
          </div>
        </div>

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

        ${plot3DHtml}

        <div>
          <h2 class="obe-section-heading">Langkah Penyelesaian Ruang Euclides (R<sup>${n}</sup>):</h2>
          <div class="obe-steps-container">
            <div class="obe-step-card">
              <div class="obe-step-header">
                <div class="obe-header-left">
                  <span class="step-num-badge">Langkah 1</span>
                  <h3 class="obe-step-title">Penjumlahan &amp; Perkalian Skalar</h3>
                </div>
              </div>
              <div class="vec-step-body vec-step-stack">
                <div class="vec-formula-line">ū + v̄ = ${renderRowVectorHtml(res.u)} + ${renderRowVectorHtml(res.v)} = <strong>${renderRowVectorHtml(res.sumVec)}</strong></div>
                <div class="vec-formula-line">${res.k.toMathDisplayHtml()}·ū = ${res.k.toMathDisplayHtml()}·${renderRowVectorHtml(res.u)} = <strong>${renderRowVectorHtml(res.scaledU)}</strong></div>
              </div>
            </div>

            <div class="obe-step-card">
              <div class="obe-step-header">
                <div class="obe-header-left">
                  <span class="step-num-badge">Langkah 2</span>
                  <h3 class="obe-step-title">Perkalian Titik (Euclidean Inner Product)</h3>
                </div>
              </div>
              <div class="vec-step-body vec-step-stack">
                <div class="vec-formula-line">ū • v̄ = ${dotTerms} = <strong>${res.dotUV.toMathDisplayHtml()}</strong></div>
              </div>
            </div>

            <div class="obe-step-card">
              <div class="obe-step-header">
                <div class="obe-header-left">
                  <span class="step-num-badge">Langkah 3</span>
                  <h3 class="obe-step-title">Panjang Vektor ‖ū‖ dan ‖v̄‖</h3>
                </div>
              </div>
              <div class="vec-step-body vec-step-stack">
                <div class="vec-formula-line">‖ū‖ = (ū • ū)<sup>1/2</sup> = √(${sumTermsU}) = √(${res.normU2.toMathDisplayHtml()}) = <span class="vec-formula-highlight">${res.normU.html}${decHint(res.normU)}</span></div>
                <div class="vec-formula-line">‖v̄‖ = (v̄ • v̄)<sup>1/2</sup> = √(${sumTermsV}) = √(${res.normV2.toMathDisplayHtml()}) = <span class="vec-formula-highlight">${res.normV.html}${decHint(res.normV)}</span></div>
              </div>
            </div>

            <div class="obe-step-card">
              <div class="obe-step-header">
                <div class="obe-header-left">
                  <span class="step-num-badge">Langkah 4</span>
                  <h3 class="obe-step-title">Jarak antara Dua Vektor d(ū, v̄)</h3>
                </div>
              </div>
              <div class="vec-step-body vec-step-stack">
                <div class="vec-formula-line">d(ū, v̄) = ‖ū − v̄‖ = √(${sumTermsDist})</div>
                <div class="vec-formula-line">= √(${diffSqTerms}) = √(${res.dist2.toMathDisplayHtml()}) = <span class="vec-formula-highlight">${res.distance.html}${decHint(res.distance)}</span></div>
              </div>
            </div>
          </div>
        </div>
      `;
        }

        function runLinComb() {
            const host = document.getElementById("vs-lc-inputs-host");
            const check = readValidatedInputs(host);
            if (!check.ok) {
                showError("Input Vektor Tidak Valid", "Pastikan seluruh elemen vektor dan vektor target terisi dengan angka atau pecahan yang valid.");
                return;
            }

            const n = state.lcDim;
            const k = state.lcCount;
            const vecs = [];
            for (let vi = 0; vi < k; vi++) {
                vecs.push(check.values.slice(vi * n, (vi + 1) * n));
            }
            const target = check.values.slice(k * n, (k + 1) * n);
            const res = analyzeLinearCombination(vecs, target);

            let verdictHtml = "";
            if (res.isLinearComb) {
                const vLabels = Array.from({ length: k }, (_, i) => `v̄<sub>${i + 1}</sub>`);
                const combExpr = formatLinearExprFromCoeffs(res.scalars, vLabels);
                const scalarPills = res.scalars
                    .map((s, i) => `<span class="vs-verdict-pill">k<sub>${i + 1}</sub> = ${s.toMathDisplayHtml()}</span>`)
                    .join("");
                verdictHtml = `
          <div class="vs-verdict-card vs-verdict-card--success">
            <span class="vs-verdict-kicker">Hasil Uji Kombinasi Linear (R<sup>${n}</sup>)</span>
            <div class="vs-verdict-main">w̄ MERUPAKAN Kombinasi Linear → w̄ = ${combExpr}</div>
            <div class="vs-verdict-pills">
              ${scalarPills}
              <span class="vs-verdict-pill">${res.hasUniqueSolution ? "Solusi Tunggal" : "Solusi Tak Hingga (Contoh Khusus)"}</span>
            </div>
          </div>
        `;
            } else {
                verdictHtml = `
          <div class="vs-verdict-card vs-verdict-card--danger">
            <span class="vs-verdict-kicker">Hasil Uji Kombinasi Linear (R<sup>${n}</sup>)</span>
            <div class="vs-verdict-main">w̄ BUKAN Kombinasi Linear dari Himpunan Vektor Tersebut</div>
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

            resultOutput.innerHTML = `
        ${verdictHtml}
        ${zeroHint}
        <div>
          <h2 class="obe-section-heading">Langkah OBE Pemeriksaan Kombinasi Linear:</h2>
          <div class="obe-steps-container">
            ${renderObeStepsHtml(res.rrefRes.steps, {
                dividerAfterCol: k - 1,
                highlightFinalPivots: res.rrefRes.pivotPositions
            })}
          </div>
        </div>
      `;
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

            const verdictClass = res.isBasis
                ? "vs-verdict-card--success"
                : res.isIndependent || res.spansSpace
                  ? "vs-verdict-card--warning"
                  : "vs-verdict-card--danger";

            const verdictMain = res.isBasis
                ? `Himpunan S MERUPAKAN BASIS bagi ${spaceLabel}`
                : `Himpunan S BUKAN Basis bagi ${spaceLabel}`;

            const detPill =
                res.detVal !== null
                    ? `<span class="vs-verdict-pill">det(MK) = ${res.detVal.toMathDisplayHtml()}</span>`
                    : "";

            // Relasi ketergantungan linear jika bergantung linear
            let depRelationHtml = "";
            if (!res.isIndependent && res.nullRes.basis.length > 0) {
                const labels = Array.from({ length: k }, (_, i) => (isM22 ? `M<sub>${i + 1}</sub>` : `v̄<sub>${i + 1}</sub>`));
                const relLines = res.nullRes.basis
                    .map((item) => `${formatLinearExprFromCoeffs(item.vector, labels)} = 0̄`)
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

            resultOutput.innerHTML = `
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
        ${plot3DHtml}

        <div>
          <h2 class="obe-section-heading">Langkah OBE Lengkap (dengan Pelacakan Vektor Sembarang):</h2>
          <div class="obe-steps-container">
            ${renderObeStepsHtml(res.rrefRes.steps, {
                symbolicVarLabels: res.varLabels,
                highlightFinalPivots: res.rrefRes.pivotPositions
            })}
          </div>
        </div>
      `;
        }

        function runSubspaceBasis() {
            const host = document.getElementById("vs-sb-matrix-host");
            const check = readValidatedInputs(host);
            if (!check.ok) {
                showError("Input Matriks Tidak Valid", "Pastikan seluruh sel matriks berisi bilangan bulat, desimal, atau pecahan yang valid.");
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
            const varNames = n <= 4 ? ["p", "q", "r", "s"].slice(0, n) : Array.from({ length: n }, (_, i) => `x${i + 1}`);
            let parametricHtml = "";
            if (res.nullity === 0) {
                parametricHtml = `(${varNames.join(", ")})ᵀ = 0̄ (solusi tunggal trivial)`;
            } else {
                const terms = res.nullSpaceBasis
                    .map((item, idx) => `t<sub>${idx + 1}</sub>·${renderRowVectorHtml(item.vector)}ᵀ`)
                    .join(" + ");
                parametricHtml = `(${varNames.join(", ")})ᵀ = ${terms}`;
            }

            const pivotColLabels = res.rrefA.pivotCols.map((c) => `Kolom ${c + 1}`).join(", ") || "Tidak ada";
            const pivotRowLabels = res.rrefAT.pivotCols.map((c) => `Baris ${c + 1}`).join(", ") || "Tidak ada";

            resultOutput.innerHTML = `
        <div class="vs-verdict-card vs-verdict-card--success">
          <span class="vs-verdict-kicker">Analisis Basis Subruang Fundamental Matriks A (${m}×${n})</span>
          <div class="vs-verdict-main">Rank(A) = ${res.rank} &nbsp;•&nbsp; Nulitas(A) = ${res.nullity}</div>
          <div class="vs-verdict-pills">
            <span class="vs-verdict-pill">Kolom Pivot A: ${pivotColLabels}</span>
            <span class="vs-verdict-pill">Baris Basis A: ${pivotRowLabels}</span>
            <span class="vs-verdict-pill">Rank + Nulitas = ${res.rank} + ${res.nullity} = ${n}</span>
          </div>
        </div>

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

        <div>
          <h2 class="obe-section-heading">Bagian A — Langkah OBE pada Matriks A (untuk Ruang Kolom, Rank &amp; Ruang Solusi):</h2>
          <div class="obe-steps-container">
            ${renderObeStepsHtml(res.rrefA.steps, { highlightFinalPivots: res.rrefA.pivotPositions })}
          </div>
        </div>

        <div>
          <h2 class="obe-section-heading">Bagian B — Langkah OBE pada Transpose Aᵀ (untuk Basis Ruang Baris):</h2>
          <div class="obe-steps-container">
            ${renderObeStepsHtml(res.rrefAT.steps, { highlightFinalPivots: res.rrefAT.pivotPositions })}
          </div>
        </div>
      `;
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

            resultOutput.innerHTML = `
        <div class="vs-verdict-card ${res.isSubspace ? "vs-verdict-card--success" : "vs-verdict-card--danger"}">
          <span class="vs-verdict-kicker">Hasil Pemeriksaan 4 Syarat Subruang</span>
          <div class="vs-verdict-main">${res.title}</div>
          <div class="vs-verdict-pills">
            <span class="vs-verdict-pill">${res.subtitle}</span>
          </div>
        </div>
        ${res.note ? `<div class="vs-rank-theorem-bar">${escapeHtml(res.note)}</div>` : ""}
        <div class="vs-check-grid">${cardsHtml}</div>
      `;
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
                state.lcDim = 3;
                state.lcCount = 2;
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
                state.lcDim = 3;
                state.lcCount = 2;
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
        analyzeSpanAndIndependence,
        analyzeMatrixSubspaces,
        evaluateSubspaceCase
    };
})(typeof window !== "undefined" ? window : globalThis);
