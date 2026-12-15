/**
 * SPL-SOLVER.JS - Algoritma Eliminasi Gauss, Gauss-Jordan, Grid Input & Renderer Langkah OBE
 */
(function (global) {
    "use strict";

    const App = (global.AljabarApp = global.AljabarApp || {});

    function renderAugmentedTableHtml(matFrac) {
        const m = matFrac.length;
        const n = matFrac[0].length - 1;

        let html = `
      <div class="augmented-table-wrapper">
        <div class="augmented-bracket-box">
          <table class="augmented-table">
            <tbody>
    `;
        for (let r = 0; r < m; r++) {
            html += "<tr>";
            for (let c = 0; c < n; c++) {
                html += `<td>${matFrac[r][c].toHtml()}</td>`;
            }
            html += `<td class="const-cell">${matFrac[r][n].toHtml()}</td>`;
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

    function cloneFracMatrix(mat) {
        const { Frac } = App.Core;
        return mat.map((row) => row.map((cell) => new Frac(cell.n, cell.d)));
    }

    // Format rumus OBE agar pecahan dirender vertikal bertumpuk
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

    function solveSPL(matrixData, method = "gauss") {
        if (!Array.isArray(matrixData) || matrixData.length === 0 || !Array.isArray(matrixData[0]) || matrixData[0].length < 2) {
            throw new Error("Format matriks augmented tidak valid.");
        }
        const { Frac, renderDivisionStackedHtml, toFracSafe, formatNumberWithCommas, rowDividesCleanly, selectSmartPivotRow, formatPivotNormalizeOp, emitAdaptiveElimSteps } = App.Core;
        const m = matrixData.length;
        const n = matrixData[0].length - 1;
        const mat = matrixData.map((row) => row.map((v) => toFracSafe(v)));
        const steps = [];

        steps.push({
            type: "initial",
            title: "Matriks Augmented Awal [ A | k ]",
            operations: [],
            formula: "Sistem Persamaan Linier Awal",
            desc: `Matriks disusun dari koefisien variabel x<sub>1</sub> sampai x<sub>${n}</sub> dan kolom konstanta k:`,
            mat: cloneFracMatrix(mat)
        });

        const normalizeSplPivotRow = (targetRow, targetCol) => {
            const pivotVal = mat[targetRow][targetCol];
            if (pivotVal.isOne()) return;
            for (let c = targetCol; c <= n; c++) {
                mat[targetRow][c] = mat[targetRow][c].div(pivotVal);
            }
            const { formula: opStr, desc: opDesc } = formatPivotNormalizeOp(targetRow, pivotVal);
            steps.push({
                type: "pivot_norm",
                title: `Normalisasi Pivot Utama Baris ${targetRow + 1}`,
                operations: [{ formula: opStr, desc: opDesc }],
                formula: opStr,
                desc: `Jadikan elemen utama (pivot) pada baris ${targetRow + 1} kolom ${targetCol + 1} menjadi 1 utama:`,
                mat: cloneFracMatrix(mat)
            });
        };

        const eliminateSplRowRange = (targetRow, targetCol, rowStart, rowEnd, reverseOrder = false) => {
            const stepDir = reverseOrder ? -1 : 1;
            const startIdx = reverseOrder ? rowEnd - 1 : rowStart;
            const endCond = (r) => (reverseOrder ? r >= rowStart : r < rowEnd);
            const pivotVal = mat[targetRow][targetCol];
            const pending = [];
            for (let r = startIdx; endCond(r); r += stepDir) {
                if (r === targetRow || mat[r][targetCol].isZero()) continue;
                const factor = mat[r][targetCol].div(pivotVal);
                for (let c = targetCol; c <= n; c++) {
                    mat[r][c] = mat[r][c].sub(factor.mul(mat[targetRow][c]));
                }
                let opStr = "";
                if (factor.isOne()) {
                    opStr = `- B${targetRow + 1}`;
                } else if (factor.mul(new Frac(-1)).isOne()) {
                    opStr = `+ B${targetRow + 1}`;
                } else if (factor.isNegative()) {
                    opStr = `+ ${factor.mul(new Frac(-1)).toString()}·B${targetRow + 1}`;
                } else {
                    opStr = `- ${factor.toString()}·B${targetRow + 1}`;
                }
                const formula = `B${r + 1} ${opStr}`;
                pending.push({
                    r,
                    factor,
                    op: {
                        formula,
                        desc: `Eliminasi elemen Baris ${r + 1} menggunakan (${factor.toString()}) × Baris ${targetRow + 1}`
                    },
                    mat: cloneFracMatrix(mat)
                });
            }
            emitAdaptiveElimSteps(steps, pending, {
                targetRow,
                targetCol,
                pivotVal,
                totalCols: n + 1,
                method,
                includeFormulaField: true
            });
        };

        const pivotPositions = [];
        let row = 0;
        for (let col = 0; col < n && row < m; col++) {
            const curVal = mat[row][col];
            const curCleanRow = !curVal.isZero() && !curVal.isOne() && ((curVal.n === -1 && curVal.d === 1) || rowDividesCleanly(mat[row], curVal));
            let pivotRow = row;
            if (!curCleanRow) {
                pivotRow = selectSmartPivotRow(mat, row, col);
                if (pivotRow === -1) continue;
            }

            if (pivotRow !== row) {
                const wasZeroPivot = mat[row][col].isZero();
                const temp = mat[row];
                mat[row] = mat[pivotRow];
                mat[pivotRow] = temp;
                steps.push({
                    type: "pivot_swap",
                    title: `Pertukaran Baris (Pivot Kolom ${col + 1})`,
                    operations: [
                        {
                            formula: `B${row + 1} ↔ B${pivotRow + 1}`,
                            desc: wasZeroPivot
                                ? `Tukar posisi Baris ${row + 1} dengan Baris ${pivotRow + 1} karena elemen pivot bernilai 0`
                                : `Tukar posisi Baris ${row + 1} dengan Baris ${pivotRow + 1} agar pivot lebih sederhana (menghindari pecahan)`
                        }
                    ],
                    formula: `B${row + 1} ↔ B${pivotRow + 1}`,
                    desc: wasZeroPivot
                        ? `Pindahkan baris non-nol ke baris ${row + 1}:`
                        : `Tukar baris agar eliminasi kolom ${col + 1} dapat memakai bilangan bulat:`,
                    mat: cloneFracMatrix(mat)
                });
            }

            const pVal = mat[row][col];
            const hasLowerNonZero = mat.slice(row + 1).some((rArr) => !rArr[col].isZero());
            if (
                !pVal.isOne() &&
                (method !== "gauss" || hasLowerNonZero) &&
                ((pVal.n === -1 && pVal.d === 1) || rowDividesCleanly(mat[row], pVal))
            ) {
                normalizeSplPivotRow(row, col);
            }

            eliminateSplRowRange(row, col, row + 1, m);

            pivotPositions.push([row, col]);
            row++;
        }

        // Pada Gauss-Jordan, pastikan seluruh pivot bernilai 1 utama lalu eliminasi ke atas menjadi RREF.
        // Pada Eliminasi Gauss, OBE cukup berhenti di bentuk eselon baris (segitiga atas) lalu langsung substitusi balik.
        if (method !== "gauss") {
            for (let i = 0; i < pivotPositions.length; i++) {
                const [pRow, pCol] = pivotPositions[i];
                if (!mat[pRow][pCol].isOne()) {
                    normalizeSplPivotRow(pRow, pCol);
                }
            }
            for (let i = pivotPositions.length - 1; i >= 0; i--) {
                const [pRow, pCol] = pivotPositions[i];
                eliminateSplRowRange(pRow, pCol, 0, pRow, true);
            }
        }

        let isInconsistent = false;
        let inconsistentRow = -1;
        let inconsistentRhs = null;

        for (let r = 0; r < m; r++) {
            let allZerosA = true;
            for (let c = 0; c < n; c++) {
                if (!mat[r][c].isZero()) {
                    allZerosA = false;
                    break;
                }
            }
            if (allZerosA && !mat[r][n].isZero()) {
                isInconsistent = true;
                if (inconsistentRow === -1) {
                    inconsistentRow = r;
                    inconsistentRhs = mat[r][n];
                }
            }
        }

        if (isInconsistent) {
            return {
                status: "inconsistent",
                inconsistentRow,
                inconsistentRhs,
                message:
                    "Ditemukan kontradiksi baris di mana seluruh koefisien bernilai 0 namun nilai konstanta bukan nol (0 = k). Sistem persamaan ini tidak memiliki solusi konsisten.",
                steps
            };
        }

        const solutions = new Array(n).fill(null);
        const backSubSteps = [];
        let backSubCounter = 1;

        const pivotCols = new Set();
        for (let r = 0; r < m; r++) {
            for (let c = 0; c < n; c++) {
                if (!mat[r][c].isZero()) {
                    pivotCols.add(c);
                    break;
                }
            }
        }

        const hasFreeVars = pivotCols.size < n;

        for (let c = n - 1; c >= 0; c--) {
            if (!pivotCols.has(c)) {
                solutions[c] = new Frac(0);
                backSubSteps.push({
                    stepNum: backSubCounter++,
                    rowName: "Variabel Bebas",
                    varIdx: c + 1,
                    isFreeVar: true,
                    initialEqHtml: `Kolom x<sub>${c + 1}</sub> tidak memiliki satu utama (variabel bebas)`,
                    freeVarLineHtml: `Dimisalkan nilai parameter bebas: x<sub>${c + 1}</sub> = 0 (atau parameter <em>t</em>)`,
                    substEqHtml: null,
                    isolateLineHtml: null,
                    resultVal: solutions[c]
                });
            }
        }

        for (let r = m - 1; r >= 0; r--) {
            let leadCol = -1;
            for (let c = 0; c < n; c++) {
                if (!mat[r][c].isZero()) {
                    leadCol = c;
                    break;
                }
            }
            if (leadCol === -1) continue;

            const leadCoef = mat[r][leadCol];
            const constVal = mat[r][n];
            const varIdx = leadCol + 1;

            const leadStr = leadCoef.isOne()
                ? `x<sub>${varIdx}</sub>`
                : leadCoef.toString() === "-1"
                  ? `−x<sub>${varIdx}</sub>`
                  : `${leadCoef.toMathDisplayHtml(false)}x<sub>${varIdx}</sub>`;
            const initTerms = [leadStr];
            const substTerms = [leadStr];
            let otherTermsCount = 0;
            let sumKnown = new Frac(0);

            for (let c = leadCol + 1; c < n; c++) {
                const coef = mat[r][c];
                if (!coef.isZero()) {
                    otherTermsCount++;
                    const isNeg = coef.isNegative();
                    const absCoef = isNeg ? coef.mul(new Frac(-1)) : coef;
                    const sign = isNeg ? "−" : "+";
                    const otherVarStr = `x<sub>${c + 1}</sub>`;
                    const coefPrefix = absCoef.isOne() ? "" : `${absCoef.toMathDisplayHtml(false)}`;

                    initTerms.push(`${sign} ${coefPrefix}${otherVarStr}`);

                    const solVal = solutions[c] || new Frac(0);
                    const solValStr = `(${solVal.toMathDisplayHtml(false)})`;
                    const substCoefStr = absCoef.isOne()
                        ? ""
                        : absCoef.d !== 1
                          ? `(${absCoef.toMathDisplayHtml(false)})`
                          : `${absCoef.toMathDisplayHtml(false)}`;
                    substTerms.push(`${sign} ${substCoefStr}${solValStr}`);

                    sumKnown = sumKnown.add(coef.mul(solVal));
                }
            }

            const initialEqHtml = `${initTerms.join(" ")} = ${constVal.toMathDisplayHtml(false)}`;
            let substEqHtml = null;
            let simpLineHtml = null;
            let isolateLineHtml = null;
            let solveLineHtml = null;

            if (otherTermsCount > 0) {
                substEqHtml = `${substTerms.join(" ")} = ${constVal.toMathDisplayHtml(false)}`;

                const sumSign = sumKnown.isNegative() ? "−" : "+";
                const absSum = sumKnown.isNegative() ? sumKnown.mul(new Frac(-1)) : sumKnown;
                simpLineHtml = `${leadStr} ${sumSign} ${absSum.toMathDisplayHtml(false)} = ${constVal.toMathDisplayHtml(false)}`;

                const moveSign = sumKnown.isNegative() ? "+" : "−";
                const remVal = constVal.sub(sumKnown);
                isolateLineHtml = `${leadStr} = ${constVal.toMathDisplayHtml(false)} ${moveSign} ${absSum.toMathDisplayHtml(false)} = ${remVal.toMathDisplayHtml(false)}`;

                if (!leadCoef.isOne()) {
                    const topVal = remVal.d === 1 ? formatNumberWithCommas(remVal.n) : remVal.toMathDisplayHtml(false);
                    const bottomVal = leadCoef.d === 1 ? formatNumberWithCommas(leadCoef.n) : leadCoef.toMathDisplayHtml(false);
                    const divFracHtml = renderDivisionStackedHtml(topVal, bottomVal);
                    const finalValHtml = remVal.div(leadCoef).toMathDisplayHtml(false);
                    solveLineHtml = `x<sub>${varIdx}</sub> = ${divFracHtml} = <strong>${finalValHtml}</strong>`;
                }

                solutions[leadCol] = remVal.div(leadCoef);
            } else {
                if (!leadCoef.isOne()) {
                    const topVal = constVal.d === 1 ? formatNumberWithCommas(constVal.n) : constVal.toMathDisplayHtml(false);
                    const bottomVal = leadCoef.d === 1 ? formatNumberWithCommas(leadCoef.n) : leadCoef.toMathDisplayHtml(false);
                    const divFracHtml = renderDivisionStackedHtml(topVal, bottomVal);
                    const finalValHtml = constVal.div(leadCoef).toMathDisplayHtml(false);
                    solveLineHtml = `x<sub>${varIdx}</sub> = ${divFracHtml} = <strong>${finalValHtml}</strong>`;
                }
                solutions[leadCol] = constVal.div(leadCoef);
            }

            backSubSteps.push({
                stepNum: backSubCounter++,
                rowName: `Baris ${r + 1}`,
                varIdx,
                initialEqHtml,
                substEqHtml,
                simpLineHtml,
                isolateLineHtml,
                solveLineHtml,
                resultVal: solutions[leadCol]
            });
        }

        return {
            status: hasFreeVars ? "infinite" : "unique",
            solutions: solutions.map((s) => (s !== null ? s : new Frac(0))),
            steps,
            backSubSteps,
            finalMat: cloneFracMatrix(mat),
            method
        };
    }

    function init(options = {}) {
        const splForm = document.getElementById("spl-form");
        const splGridContainer = document.getElementById("spl-grid-inputs");
        const splResultArea = document.getElementById("spl-result-area");
        const splErrorBox = document.getElementById("spl-error-box");
        const splManualTips = document.getElementById("spl-manual-tips");
        const splManualInputSection = document.getElementById("spl-manual-input-section");
        const splMethodPills = document.querySelectorAll(".spl-method-pill");
        const splSizePills = document.querySelectorAll(".spl-size-pill");
        const storyAppBtn = document.getElementById("btn-story-app");

        let currentSplDim = 3;
        let currentSplMethod = "gauss";

        function createMatrixCellInput(id, name, ariaLabel, row, col, initialVal, isConstant = false) {
            const lbl = document.createElement("label");
            lbl.htmlFor = id;
            lbl.className = "sr-only";
            lbl.textContent = ariaLabel;

            const inp = document.createElement("input");
            inp.type = "text";
            inp.inputMode = "decimal";
            inp.id = id;
            inp.name = name;
            inp.setAttribute("aria-label", ariaLabel);
            inp.setAttribute("aria-invalid", "false");
            inp.className = isConstant ? "augmented-cell-input augmented-const-input" : "augmented-cell-input";
            inp.dataset.row = row;
            inp.dataset.col = col;
            inp.value = initialVal;
            inp.autocomplete = "off";
            inp.spellcheck = false;

            inp.addEventListener("wheel", () => inp.blur());
            inp.addEventListener("focus", () => inp.select());
            inp.addEventListener("blur", () => {
                const val = inp.value.trim();
                if (val === "" || val === "-" || val === "." || val === "," || val === "/") {
                    inp.value = "0";
                    inp.setAttribute("aria-invalid", "false");
                    return;
                }
                const { parseNumericInput } = App.Core;
                const parsed = parseNumericInput ? parseNumericInput(val) : { valid: true };
                inp.setAttribute("aria-invalid", parsed.valid ? "false" : "true");
            });
            inp.addEventListener("input", () => {
                const orig = inp.value;
                const sanitized = orig.replace(/[−–—]/g, "-").replace(/[^0-9.,\-/\s]/g, "");
                if (orig !== sanitized) {
                    const curPos = inp.selectionStart;
                    inp.value = sanitized;
                    if (curPos !== null) {
                        const prefix = orig.slice(0, curPos);
                        const cleanedPrefix = prefix.replace(/[−–—]/g, "-").replace(/[^0-9.,\-/\s]/g, "");
                        const nextPos = Math.min(cleanedPrefix.length, sanitized.length);
                        inp.setSelectionRange(nextPos, nextPos);
                    }
                }
                inp.setAttribute("aria-invalid", "false");
            });

            return { lbl, inp };
        }

        function renderSplInputs(dim, initialData = null) {
            currentSplDim = dim;
            if (!splGridContainer) return;
            splGridContainer.replaceChildren();

            const headerRow = document.createElement("div");
            headerRow.className = "augmented-header-row";
            for (let c = 0; c < dim; c++) {
                const lbl = document.createElement("span");
                lbl.className = "augmented-header-cell";
                lbl.textContent = `x${c + 1}`;
                headerRow.appendChild(lbl);
            }
            const divHeader = document.createElement("div");
            divHeader.className = "augmented-divider-header";
            headerRow.appendChild(divHeader);

            const constHeader = document.createElement("span");
            constHeader.className = "augmented-header-cell augmented-header-const";
            constHeader.textContent = "k";
            headerRow.appendChild(constHeader);
            splGridContainer.appendChild(headerRow);

            for (let r = 0; r < dim; r++) {
                const rowDiv = document.createElement("div");
                rowDiv.className = "augmented-input-row";

                for (let c = 0; c < dim; c++) {
                    const val = initialData ? initialData[r][c] : 0;
                    const cell = createMatrixCellInput(
                        `spl-matrix-cell-${r}-${c}`,
                        `matrix_cell_${r}_${c}`,
                        `Koefisien Baris ${r + 1} Kolom x${c + 1}`,
                        r,
                        c,
                        val,
                        false
                    );
                    rowDiv.appendChild(cell.lbl);
                    rowDiv.appendChild(cell.inp);
                }

                const divBar = document.createElement("div");
                divBar.className = "augmented-divider-bar";
                rowDiv.appendChild(divBar);

                const valB = initialData ? initialData[r][dim] : 0;
                const constCell = createMatrixCellInput(
                    `spl-matrix-const-${r}`,
                    `matrix_const_${r}`,
                    `Nilai Konstanta k Baris ${r + 1}`,
                    r,
                    dim,
                    valB,
                    true
                );
                rowDiv.appendChild(constCell.lbl);
                rowDiv.appendChild(constCell.inp);

                splGridContainer.appendChild(rowDiv);
            }

            if (splGridContainer.parentElement) {
                splGridContainer.parentElement.scrollLeft = 0;
            }
        }

        function showSplError(msg) {
            if (!splErrorBox) return;
            splErrorBox.innerHTML = msg;
            splErrorBox.classList.remove("hidden");
        }

        function hideSplMessages() {
            if (splErrorBox) splErrorBox.classList.add("hidden");
            if (splResultArea) splResultArea.classList.add("hidden");
        }

        function formatSplRowEquationHtml(rowFrac, numVars) {
            const parts = [];
            for (let c = 0; c < numVars; c++) {
                const coeff = rowFrac[c];
                if (coeff.isZero()) continue;
                const isNeg = coeff.isNegative();
                const absVal = isNeg ? coeff.mul(new App.Core.Frac(-1, 1)) : coeff;
                const coefHtml = absVal.isOne() ? "" : `${absVal.toMathDisplayHtml ? absVal.toMathDisplayHtml(false) : absVal.toHtml()}`;
                const varHtml = `x<sub>${c + 1}</sub>`;
                if (parts.length === 0) {
                    parts.push(`${isNeg ? "−" : ""}${coefHtml}${varHtml}`);
                } else {
                    parts.push(`${isNeg ? " − " : " + "}${coefHtml}${varHtml}`);
                }
            }
            const lhs = parts.length > 0 ? parts.join("") : "0";
            const rhs = rowFrac[numVars].toMathDisplayHtml ? rowFrac[numVars].toMathDisplayHtml(false) : rowFrac[numVars].toHtml();
            return `${lhs} = ${rhs}`;
        }

        function executeSplResolution(matrixData, method) {
            const res = solveSPL(matrixData, method);
            const { renderAlignedSplHtml, renderStepCardHtml, renderSubphaseGroupHtml, renderAcademicStructureHtml } = App.Core;
            const initialMat = res.steps[0].mat;
            const m = initialMat.length;
            const n = initialMat[0].length - 1;
            const methodLabel = method === "gauss" ? "Eliminasi Gauss + Substitusi Balik" : "Eliminasi Gauss-Jordan (RREF)";

            const varLabels = Array.from({ length: n }, (_, i) => `x<sub>${i + 1}</sub>`);
            const varListText = varLabels.join(", ");
            const alignedInitialSplHtml = renderAlignedSplHtml(
                initialMat.map((row) => row.slice(0, n)),
                varLabels,
                initialMat.map((row) => row[n].toMathDisplayHtml())
            );

            const obeStepsHtml = res.steps
                .map((step, idx) => {
                    const isInitial = step.type === "initial";
                    let transformVisualHtml = "";
                    if (step.type === "initial") {
                        transformVisualHtml = `
              <div class="obe-step-header">
                <div class="obe-header-left">
                  <span class="step-num-badge">Langkah ${idx + 1}</span>
                  <h4 class="obe-step-title">${step.title}</h4>
                </div>
                <span class="obe-type-badge">Matriks Awal</span>
              </div>
              <p class="obe-step-desc">${formatObeFormulaHtml(step.desc)}</p>
            `;
                    } else if (step.operations && step.operations.length > 0) {
                        const isSwap = step.type === "pivot_swap";
                        const isNorm = step.type === "pivot_norm";
                        let innerContentHtml = "";
                        if (step.operations.length === 1) {
                            const op = step.operations[0];
                            innerContentHtml = `
                <div class="obe-op-row">
                  <span class="obe-op-formula ${isSwap ? "formula-swap" : isNorm ? "formula-norm" : ""}">${formatObeFormulaHtml(op.formula)}</span>
                  <span class="obe-op-explanation">${formatObeFormulaHtml(op.desc)}</span>
                </div>
              `;
                        } else {
                            innerContentHtml = step.operations
                                .map((op, opIdx) => {
                                    const rowHtml = `
                  <div class="obe-op-row">
                    <span class="obe-op-formula">${formatObeFormulaHtml(op.formula)}</span>
                    <span class="obe-op-explanation">${formatObeFormulaHtml(op.desc)}</span>
                  </div>
                `;
                                    const arrowHtml =
                                        opIdx < step.operations.length - 1
                                            ? `
                  <div class="obe-long-arrow-connector" aria-hidden="true">
                    <div class="arrow-shaft"></div>
                    <div class="arrow-head"></div>
                  </div>
                `
                                            : "";
                                    return rowHtml + arrowHtml;
                                })
                                .join("");
                        }
                        transformVisualHtml = `
              <div class="obe-step-header">
                <div class="obe-header-left">
                  <span class="step-num-badge">Langkah ${idx + 1}</span>
                  <h4 class="obe-step-title">${step.title}</h4>
                </div>
                <div class="obe-multi-badges">
                  ${step.operations.map((op) => `<span class="obe-formula-pill-sm">${formatObeFormulaHtml(op.formula)}</span>`).join("")}
                </div>
              </div>
              <p class="obe-step-desc">${formatObeFormulaHtml(step.desc)}</p>
              <div class="obe-transform-box ${isSwap ? "single-action-swap" : isNorm ? "single-action-norm" : ""}">
                ${innerContentHtml}
              </div>
            `;
                    }

                    const matrixCaption = isInitial ? "Matriks Augmented [ A | k ]:" : "Matriks Hasil Operasi Baris:";
                    return `
            <div class="obe-step-card ${isInitial ? "obe-initial-step" : ""}">
              ${transformVisualHtml}
              <div class="obe-matrix-wrapper-card">
                <div class="obe-matrix-caption">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                  <span>${matrixCaption}</span>
                </div>
                ${renderAugmentedTableHtml(step.mat)}
              </div>
            </div>
          `;
                })
                .join("");

            const stage1Html = renderSubphaseGroupHtml(
                "Tahap 1",
                `Operasi Baris Elementer (OBE — ${methodLabel})`,
                `<div class="obe-steps-container">${obeStepsHtml}</div>`
            );

            let stage2Html = "";
            let kesimpulanLines = [];
            let verdictHtml = "";

            if (res.status === "inconsistent") {
                const badRhsHtml = res.inconsistentRhs
                    ? res.inconsistentRhs.toMathDisplayHtml
                        ? res.inconsistentRhs.toMathDisplayHtml(false)
                        : res.inconsistentRhs.toString()
                    : "k";
                const badRowNum = res.inconsistentRow >= 0 ? res.inconsistentRow + 1 : m;

                stage2Html = renderSubphaseGroupHtml(
                    "Tahap 2",
                    "Pemeriksaan Konsistensi Matriks Hasil OBE",
                    `<div class="obe-steps-container">${renderStepCardHtml({
                        badge: "Kontradiksi",
                        title: `Ditemukan Kontradiksi pada Baris ke-${badRowNum}`,
                        desc: "Perhatikan baris terakhir matriks hasil reduksi di atas:",
                        bodyLines: [
                            `Baris ${badRowNum} menghasilkan persamaan <strong>0 = ${badRhsHtml}</strong> (kontradiksi, karena 0 ≠ ${badRhsHtml}).`,
                            `Artinya tidak ada nilai (${varListText}) yang dapat memenuhi semua persamaan secara bersamaan.`
                        ]
                    })}</div>`
                );

                kesimpulanLines = [
                    `Berdasarkan hasil reduksi OBE, ditemukan baris kontradiksi <strong>0 = ${badRhsHtml}</strong> pada baris ke-${badRowNum}.`,
                    `Jadi, <span class="vec-formula-highlight">Sistem Persamaan Linear TIDAK KONSISTEN dan tidak memiliki solusi</span>.`
                ];

                verdictHtml = `
          <div class="error-box" style="margin-top:0;">
            <div class="error-title">Sistem Persamaan Tidak Memiliki Solusi (Inkonsisten)</div>
            <div class="error-desc">${res.message}</div>
          </div>
        `;
            } else {
                const numVars = res.solutions.length;
                const solAssignments = res.solutions.map(
                    (solFrac, i) =>
                        `x<sub>${i + 1}</sub> = <strong>${solFrac.toMathDisplayHtml ? solFrac.toMathDisplayHtml(false) : solFrac.toHtml()}</strong>`
                );
                const solutionBadgesHtml = res.solutions
                    .map(
                        (solFrac, i) =>
                            `<div class="spl-var-item"><span>x<sub>${i + 1}</sub> =</span> <strong>${solFrac.toMathDisplayHtml ? solFrac.toMathDisplayHtml(false) : solFrac.toHtml()}</strong></div>`
                    )
                    .join("");
                const infiniteNoticeHtml =
                    res.status === "infinite"
                        ? `<div class="spl-infinite-notice"><strong>Catatan:</strong> Sistem memiliki tak hingga banyak solusi (terdapat variabel bebas). Nilai di atas adalah salah satu solusi partikular dengan parameter bebas = 0.</div>`
                        : "";

                if (method === "gauss") {
                    const backSubCardsHtml = res.backSubSteps
                        .map(
                            (s) => `
              <div class="back-sub-step-card">
                <div class="back-sub-step-header">
                  <div class="back-sub-phase-group">
                    <span class="back-sub-num-pill">Tahap ${s.stepNum}</span>
                    <span class="back-sub-source-pill">${s.rowName}</span>
                  </div>
                  <span class="back-sub-var-pill">Mencari Nilai <strong>x<sub>${s.varIdx}</sub></strong></span>
                </div>
                <div class="back-sub-calc-flow">
                  ${
                      s.isFreeVar
                          ? `
                    <div class="back-sub-line">
                      <span class="back-sub-step-label">1. Status Kolom:</span>
                      <span class="back-sub-math-expr">${s.initialEqHtml}</span>
                    </div>
                    <div class="back-sub-line">
                      <span class="back-sub-step-label">2. Parameter Bebas:</span>
                      <span class="back-sub-math-expr">${s.freeVarLineHtml}</span>
                    </div>
                  `
                          : `
                    <div class="back-sub-line">
                      <span class="back-sub-step-label">1. Persamaan Baris:</span>
                      <span class="back-sub-math-expr">${s.initialEqHtml}</span>
                    </div>
                    ${
                        s.substEqHtml
                            ? `
                      <div class="back-sub-line">
                        <span class="back-sub-step-label">2. Masukkan Nilai:</span>
                        <span class="back-sub-math-expr">${s.substEqHtml}</span>
                      </div>
                    `
                            : ""
                    }
                    ${
                        s.simpLineHtml
                            ? `
                      <div class="back-sub-line">
                        <span class="back-sub-step-label">3. Sederhanakan Ruas:</span>
                        <span class="back-sub-math-expr">${s.simpLineHtml}</span>
                      </div>
                    `
                            : ""
                    }
                    ${
                        s.isolateLineHtml
                            ? `
                      <div class="back-sub-line">
                        <span class="back-sub-step-label">4. Pindah Ruas:</span>
                        <span class="back-sub-math-expr">${s.isolateLineHtml}</span>
                      </div>
                    `
                            : ""
                    }
                    ${
                        s.solveLineHtml
                            ? `
                      <div class="back-sub-line">
                        <span class="back-sub-step-label">${s.isolateLineHtml ? "5. Bagi Koefisien:" : "2. Hitung Variabel:"}</span>
                        <span class="back-sub-math-expr highlight-math">${s.solveLineHtml}</span>
                      </div>
                    `
                            : ""
                    }
                  `
                  }
                  <div class="back-sub-line result-line">
                    <span class="back-sub-step-label">Nilai Diperoleh:</span>
                    <span class="back-sub-solution-badge">
                      x<sub>${s.varIdx}</sub> = <strong>${s.resultVal.toMathDisplayHtml ? s.resultVal.toMathDisplayHtml(false) : s.resultVal.toString()}</strong>
                    </span>
                  </div>
                </div>
              </div>
            `
                        )
                        .join("");

                    stage2Html = renderSubphaseGroupHtml(
                        "Tahap 2",
                        "Substitusi Balik (Back-Substitution)",
                        `<div class="back-sub-steps-list">${backSubCardsHtml}</div>`
                    );
                } else {
                    const lastMat = res.steps[res.steps.length - 1].mat;
                    const rrefEqLines = lastMat.map(
                        (rFrac, idx) => `Baris ${idx + 1} RREF: <strong>${formatSplRowEquationHtml(rFrac, n)}</strong>`
                    );
                    stage2Html = renderSubphaseGroupHtml(
                        "Tahap 2",
                        "Pembacaan Langsung Matriks Eselon Baris Tereduksi (RREF)",
                        `<div class="obe-steps-container">${renderStepCardHtml({
                            badge: "RREF",
                            title: "Baca Nilai Variabel dari Matriks Hasil Gauss-Jordan",
                            desc: "Setiap 1 utama sudah nol di atas dan di bawahnya sehingga nilai variabel dapat langsung dibaca:",
                            bodyLines: [
                                ...rrefEqLines,
                                res.status === "infinite"
                                    ? `Dengan menetapkan variabel bebas = 0 diperoleh: ${solAssignments.join(", ")}.`
                                    : `Diperoleh solusi tunggal: ${solAssignments.join(", ")}.`
                            ]
                        })}</div>`
                    );
                }

                kesimpulanLines =
                    res.status === "infinite"
                        ? [
                              `SPL konsisten dengan <strong>tak hingga banyak solusi</strong> karena terdapat variabel bebas.`,
                              `Jadi, dengan memilih parameter bebas = 0 diperoleh salah satu solusi: <span class="vec-formula-highlight">${solAssignments.join(", ")}</span>.`
                          ]
                        : [
                              `Dari hasil penyelesaian metode ${methodLabel}, SPL konsisten dengan solusi tunggal.`,
                              `Jadi, himpunan penyelesaiannya adalah <span class="vec-formula-highlight">${solAssignments.join(", ")}</span>.`
                          ];

                verdictHtml = `
          <div class="spl-solution-card">
            <span class="spl-solution-title">Hasil Akhir Sistem Persamaan Linier</span>
            <div class="spl-solution-values">${solutionBadgesHtml}${infiniteNoticeHtml}</div>
          </div>
        `;
            }

            const splOutputEl = document.getElementById("spl-result-output");
            if (splOutputEl) {
                splOutputEl.innerHTML = renderAcademicStructureHtml({
                    idPrefix: "spl",
                    diketahuiTitle: `Sistem Persamaan Linear (${m} Persamaan, ${n} Variabel)`,
                    diketahuiRawHtml: `
                      <div class="vec-formula-line">Metode penyelesaian: <strong>${methodLabel}</strong></div>
                      ${alignedInitialSplHtml}
                      <div class="vec-formula-line">Matriks augmented awal [ A | k ]:${renderAugmentedTableHtml(initialMat)}</div>
                    `,
                    ditanyaTitle: "Himpunan Penyelesaian SPL",
                    ditanyaLines: [
                        `Tentukan nilai variabel <strong>${varListText}</strong> yang memenuhi seluruh persamaan linear di atas.`
                    ],
                    penyelesaianHtml: `${stage1Html}${stage2Html}`,
                    kesimpulanTitle: "Kesimpulan Penyelesaian SPL",
                    kesimpulanLines,
                    verdictHtml
                });
            }

            splResultArea.classList.remove("hidden");
            splResultArea.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }

        splMethodPills.forEach((pill) => {
            pill.addEventListener("click", () => {
                if (pill.classList.contains("active")) return;
                splMethodPills.forEach((p) => {
                    const active = p === pill;
                    p.classList.toggle("active", active);
                    p.setAttribute("aria-checked", active ? "true" : "false");
                });
                if (storyAppBtn) {
                    storyAppBtn.classList.remove("active");
                    storyAppBtn.setAttribute("aria-checked", "false");
                }
                if (typeof options.onManualModeSelected === "function") {
                    options.onManualModeSelected();
                }
                if (splManualTips) splManualTips.classList.remove("hidden");
                if (splManualInputSection) splManualInputSection.classList.remove("hidden");
                currentSplMethod = pill.dataset.method;
                hideSplMessages();
            });
        });

        splSizePills.forEach((pill) => {
            pill.addEventListener("click", () => {
                const isStoryActive = Boolean(storyAppBtn && storyAppBtn.classList.contains("active"));
                if (pill.classList.contains("active") && !isStoryActive) {
                    return;
                }
                if (isStoryActive) {
                    if (storyAppBtn) {
                        storyAppBtn.classList.remove("active");
                        storyAppBtn.setAttribute("aria-checked", "false");
                    }
                    if (typeof options.onManualModeSelected === "function") {
                        options.onManualModeSelected();
                    }
                    if (splManualTips) splManualTips.classList.remove("hidden");
                    if (splManualInputSection) splManualInputSection.classList.remove("hidden");
                    const fallbackMethod = currentSplMethod === "gauss_jordan" ? "gauss_jordan" : "gauss";
                    currentSplMethod = fallbackMethod;
                    splMethodPills.forEach((p) => {
                        const active = p.dataset.method === fallbackMethod;
                        p.classList.toggle("active", active);
                        p.setAttribute("aria-checked", active ? "true" : "false");
                    });
                }
                splSizePills.forEach((p) => {
                    const active = p === pill;
                    p.classList.toggle("active", active);
                    p.setAttribute("aria-checked", active ? "true" : "false");
                });
                const dim = parseInt(pill.dataset.dim, 10);
                renderSplInputs(dim);
                hideSplMessages();
            });
        });

        if (splForm) {
            splForm.addEventListener("submit", (e) => {
                e.preventDefault();
                if (splManualInputSection && splManualInputSection.classList.contains("hidden")) {
                    return;
                }
                hideSplMessages();

                const { toFracSafe, parseNumericInput } = App.Core;
                const dim = currentSplDim;
                const matrixData = [];
                const rows = splGridContainer.querySelectorAll(".augmented-input-row");

                for (let r = 0; r < dim; r++) {
                    const rowInputs = rows[r].querySelectorAll(".augmented-cell-input");
                    const rowVals = [];
                    for (let c = 0; c <= dim; c++) {
                        const cellInput = rowInputs[c];
                        cellInput.setAttribute("aria-invalid", "false");
                        const parsed = parseNumericInput(cellInput.value);

                        if (!parsed.valid) {
                            cellInput.setAttribute("aria-invalid", "true");
                            const colLabel = c < dim ? `Kolom x<sub>${c + 1}</sub>` : "Kolom Konstanta k";
                            showSplError(`
                              <div class="error-title">Format Angka Tidak Valid</div>
                              <div class="error-desc">Nilai pada Baris ${r + 1} ${colLabel} belum valid. Gunakan angka bulat (<code>1450000</code> atau <code>1.450.000</code>), desimal (<code>0.5</code> atau <code>0,5</code>), atau pecahan (<code>1/2</code>).</div>
                            `);
                            cellInput.focus();
                            return;
                        }
                        rowVals.push(parsed.value);
                    }
                    matrixData.push(rowVals);
                }

                const isAllZero = matrixData.every((row) => row.every((val) => toFracSafe(val).isZero()));
                if (isAllZero) {
                    showSplError(`
            <div class="error-title">Matriks Belum Diisi</div>
            <div class="error-desc">Seluruh elemen matriks masih bernilai nol. Masukkan nilai koefisien variabel dan konstanta (k) terlebih dahulu sebelum menyelesaikan eliminasi.</div>
          `);
                    return;
                }

                const isAllCoeffZero = matrixData.every((row) => row.slice(0, dim).every((val) => toFracSafe(val).isZero()));
                if (isAllCoeffZero) {
                    showSplError(`
            <div class="error-title">Koefisien Variabel Tidak Valid</div>
            <div class="error-desc">Seluruh koefisien variabel bernilai nol sehingga tidak ada variabel yang dapat diselesaikan atau dieliminasi.</div>
          `);
                    return;
                }

                const methodToUse = currentSplMethod === "story" || !currentSplMethod ? "gauss_jordan" : currentSplMethod;
                executeSplResolution(matrixData, methodToUse);
            });
        }

        renderSplInputs(3);

        return {
            setCurrentMethod: (method) => {
                currentSplMethod = method;
            },
            setActiveSizePill: (dim) => {
                splSizePills.forEach((p) => {
                    const active = parseInt(p.dataset.dim, 10) === dim;
                    p.classList.toggle("active", active);
                    p.setAttribute("aria-checked", active ? "true" : "false");
                });
            },
            clearMethodPills: () => {
                splMethodPills.forEach((p) => {
                    p.classList.remove("active");
                    p.setAttribute("aria-checked", "false");
                });
            },
            hideManualSections: () => {
                if (splManualTips) splManualTips.classList.add("hidden");
                if (splManualInputSection) splManualInputSection.classList.add("hidden");
            },
            hideMessages: hideSplMessages,
            renderSplInputs,
            executeSplResolution,
            showSplError
        };
    }

    App.SplSolver = {
        renderAugmentedTableHtml,
        cloneFracMatrix,
        formatObeFormulaHtml,
        solveSPL,
        init
    };
})(typeof window !== "undefined" ? window : globalThis);
