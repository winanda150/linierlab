/**
 * MATRIX-OPERATIONS.JS - Modul Operasi Matriks Dasar
 * Mencakup: Penjumlahan, Pengurangan, Perkalian Matriks, Perkalian Skalar, dan Transpose
 */
(function (global) {
    "use strict";

    const App = (global.AljabarApp = global.AljabarApp || {});
    const Core = App.Core || {};
    const Frac =
        Core.Frac ||
        class {
            constructor(n, d = 1) {
                this.n = n;
                this.d = d;
            }
        };
    const toFracSafe = Core.toFracSafe || ((v) => new Frac(Number(v) || 0, 1));
    const escapeHtml = Core.escapeHtml || ((s) => String(s));

    /**
     * Mengubah matriks array 2D mentah (string/angka) menjadi matriks 2D Frac
     */
    function toFracMatrix(rawMatrix) {
        return rawMatrix.map((row) => row.map((cell) => toFracSafe(cell)));
    }

    /**
     * Penjumlahan Dua Matriks: C = A + B
     */
    function addMatrices(matA, matB, labelA = "A", labelB = "B") {
        const rowsA = matA.length;
        const colsA = matA[0].length;
        const rowsB = matB.length;
        const colsB = matB[0].length;

        if (rowsA !== rowsB || colsA !== colsB) {
            return {
                success: false,
                op: "add",
                error: `Syarat penjumlahan tidak terpenuhi: Ordo Matriks ${labelA} (${rowsA}×${colsA}) harus sama persis dengan Ordo Matriks ${labelB} (${rowsB}×${colsB}).`
            };
        }

        const A = toFracMatrix(matA);
        const B = toFracMatrix(matB);
        const result = [];
        const detailSteps = [];

        for (let r = 0; r < rowsA; r++) {
            const resRow = [];
            const stepRow = [];
            for (let c = 0; c < colsA; c++) {
                const a = A[r][c];
                const b = B[r][c];
                const sum = a.add(b);
                resRow.push(sum);
                stepRow.push({
                    r: r + 1,
                    c: c + 1,
                    valA: a,
                    valB: b,
                    res: sum,
                    formulaStr: `${a.toString()} + (${b.toString()}) = ${sum.toString()}`,
                    formulaHtml: `${a.toMathDisplayHtml(false)} + (${b.toMathDisplayHtml(false)}) = <strong>${sum.toMathDisplayHtml(false)}</strong>`
                });
            }
            result.push(resRow);
            detailSteps.push(stepRow);
        }

        return {
            success: true,
            op: "add",
            title: `Penjumlahan Matriks (${labelA} + ${labelB})`,
            rule: `Dua matriks berordo sama (${rowsA}×${colsA}) dijumlahkan dengan menjumlahkan setiap elemen yang seletak: (${labelA} + ${labelB})ᵢⱼ = ${labelA.toLowerCase()}ᵢⱼ + ${labelB.toLowerCase()}ᵢⱼ`,
            order: `${rowsA}×${colsA}`,
            labelA,
            labelB,
            matA: A,
            matB: B,
            result,
            detailSteps
        };
    }

    /**
     * Pengurangan Dua Matriks: C = A - B
     */
    function subMatrices(matA, matB, labelA = "A", labelB = "B") {
        const rowsA = matA.length;
        const colsA = matA[0].length;
        const rowsB = matB.length;
        const colsB = matB[0].length;

        if (rowsA !== rowsB || colsA !== colsB) {
            return {
                success: false,
                op: "sub",
                error: `Syarat pengurangan tidak terpenuhi: Ordo Matriks ${labelA} (${rowsA}×${colsA}) harus sama persis dengan Ordo Matriks ${labelB} (${rowsB}×${colsB}).`
            };
        }

        const A = toFracMatrix(matA);
        const B = toFracMatrix(matB);
        const result = [];
        const detailSteps = [];

        for (let r = 0; r < rowsA; r++) {
            const resRow = [];
            const stepRow = [];
            for (let c = 0; c < colsA; c++) {
                const a = A[r][c];
                const b = B[r][c];
                const diff = a.sub(b);
                resRow.push(diff);
                stepRow.push({
                    r: r + 1,
                    c: c + 1,
                    valA: a,
                    valB: b,
                    res: diff,
                    formulaStr: `${a.toString()} - (${b.toString()}) = ${diff.toString()}`,
                    formulaHtml: `${a.toMathDisplayHtml(false)} − (${b.toMathDisplayHtml(false)}) = <strong>${diff.toMathDisplayHtml(false)}</strong>`
                });
            }
            result.push(resRow);
            detailSteps.push(stepRow);
        }

        return {
            success: true,
            op: "sub",
            title: `Pengurangan Matriks (${labelA} − ${labelB})`,
            rule: `Dua matriks berordo sama (${rowsA}×${colsA}) dikurangkan dengan mengurangkan setiap elemen yang seletak: (${labelA} − ${labelB})ᵢⱼ = ${labelA.toLowerCase()}ᵢⱼ − ${labelB.toLowerCase()}ᵢⱼ`,
            order: `${rowsA}×${colsA}`,
            labelA,
            labelB,
            matA: A,
            matB: B,
            result,
            detailSteps
        };
    }

    /**
     * Kombinasi Linear Dua Matriks: C = kA * A ± kB * B (misal 5A + 3B atau 4A − 3B)
     */
    function combineMatrices(matA, matB, scalarA = 1, scalarB = 1, sign = "+", labelA = "A", labelB = "B") {
        const rowsA = matA.length;
        const colsA = matA[0].length;
        const rowsB = matB.length;
        const colsB = matB[0].length;

        if (rowsA !== rowsB || colsA !== colsB) {
            return {
                success: false,
                op: "combo",
                error: `Syarat kombinasi matriks tidak terpenuhi: Ordo Matriks ${labelA} (${rowsA}×${colsA}) harus sama persis dengan Ordo Matriks ${labelB} (${rowsB}×${colsB}).`
            };
        }

        const kA = toFracSafe(scalarA);
        const kB = toFracSafe(scalarB);
        const A = toFracMatrix(matA);
        const B = toFracMatrix(matB);
        const isSub = sign === "-";
        const opSign = isSub ? "−" : "+";

        function formatTermLabel(k, name) {
            if (k.n === 1 && k.d === 1) return name;
            if (k.n === -1 && k.d === 1) return `−${name}`;
            return `${k.toString()}${name}`;
        }

        const termLabelA = formatTermLabel(kA, labelA);
        const termLabelB = formatTermLabel(kB, labelB);

        const scaledA = [];
        const scaledB = [];
        const result = [];
        const detailSteps = [];

        for (let r = 0; r < rowsA; r++) {
            const sRowA = [];
            const sRowB = [];
            const resRow = [];
            const stepRow = [];
            for (let c = 0; c < colsA; c++) {
                const a = A[r][c];
                const b = B[r][c];
                const termA = kA.mul(a);
                const termB = kB.mul(b);
                const val = isSub ? termA.sub(termB) : termA.add(termB);

                sRowA.push(termA);
                sRowB.push(termB);
                resRow.push(val);

                const kaHtml = kA.toMathDisplayHtml(false);
                const kbHtml = kB.toMathDisplayHtml(false);
                const aHtml = a.toMathDisplayHtml(false);
                const bHtml = b.toMathDisplayHtml(false);
                const termAHtml = termA.toMathDisplayHtml(false);
                const termBHtml = termB.toMathDisplayHtml(false);
                const valHtml = val.toMathDisplayHtml(false);

                stepRow.push({
                    r: r + 1,
                    c: c + 1,
                    valA: a,
                    valB: b,
                    res: val,
                    formulaStr: `${kA.toString()}(${a.toString()}) ${opSign} ${kB.toString()}(${b.toString()}) = ${termA.toString()} ${opSign} (${termB.toString()}) = ${val.toString()}`,
                    formulaHtml: `${kaHtml}(${aHtml}) ${opSign} ${kbHtml}(${bHtml}) = ${termAHtml} ${opSign} (${termBHtml}) = <strong>${valHtml}</strong>`
                });
            }
            scaledA.push(sRowA);
            scaledB.push(sRowB);
            result.push(resRow);
            detailSteps.push(stepRow);
        }

        return {
            success: true,
            op: "combo",
            sign: isSub ? "-" : "+",
            title: `Kombinasi Matriks (${termLabelA} ${opSign} ${termLabelB})`,
            rule: `Setiap elemen pada ${labelA} dikalikan ${kA.toString()} dan ${labelB} dikalikan ${kB.toString()}, lalu dioperasikan elemen seletak.`,
            order: `${rowsA}×${colsA}`,
            kA,
            kB,
            origA: A,
            origB: B,
            labelA: termLabelA,
            labelB: termLabelB,
            matA: scaledA,
            matB: scaledB,
            result,
            detailSteps
        };
    }

    /**
     * Perkalian Matriks dengan Matriks: C = A × B
     * Syarat: Jumlah kolom A (colsA) HARUS sama dengan jumlah baris B (rowsB).
     * Hasil berordo: rowsA × colsB.
     */
    function multiplyMatrices(matA, matB, labelA = "A", labelB = "B") {
        const rowsA = matA.length;
        const colsA = matA[0].length;
        const rowsB = matB.length;
        const colsB = matB[0].length;

        if (colsA !== rowsB) {
            return {
                success: false,
                op: "multiply",
                error: `Syarat perkalian tidak terpenuhi: Jumlah kolom matriks ${labelA} (${colsA}) TIDAK SAMA dengan jumlah baris matriks ${labelB} (${rowsB}). Syarat perkalian matriks (${rowsA}×${colsA}) dengan (${rowsB}×${colsB}) adalah ${colsA} = ${rowsB}.`
            };
        }

        const A = toFracMatrix(matA);
        const B = toFracMatrix(matB);
        const result = [];
        const detailSteps = [];

        for (let r = 0; r < rowsA; r++) {
            const resRow = [];
            const stepRow = [];
            for (let c = 0; c < colsB; c++) {
                let cellSum = new Frac(0, 1);
                const terms = [];
                const termsHtml = [];

                for (let k = 0; k < colsA; k++) {
                    const valA = A[r][k];
                    const valB = B[k][c];
                    const prod = valA.mul(valB);
                    cellSum = cellSum.add(prod);

                    terms.push(`(${valA.toString()} × ${valB.toString()})`);
                    termsHtml.push(`(${valA.toMathDisplayHtml(false)} · ${valB.toMathDisplayHtml(false)})`);
                }

                resRow.push(cellSum);
                stepRow.push({
                    r: r + 1,
                    c: c + 1,
                    terms,
                    res: cellSum,
                    formulaStr: `${terms.join(" + ")} = ${cellSum.toString()}`,
                    formulaHtml: `${termsHtml.join(" + ")} = <strong>${cellSum.toMathDisplayHtml(false)}</strong>`
                });
            }
            result.push(resRow);
            detailSteps.push(stepRow);
        }

        return {
            success: true,
            op: "multiply",
            title: `Perkalian Matriks (${labelA} × ${labelB})`,
            rule: `Perkalian matriks (${rowsA}×${colsA}) dengan (${rowsB}×${colsB}) menghasilkan matriks ordo (${rowsA}×${colsB}) dengan mengalikan baris matriks pertama dengan kolom matriks kedua.`,
            order: `${rowsA}×${colsB}`,
            matA: A,
            matB: B,
            labelA,
            labelB,
            result,
            detailSteps
        };
    }

    /**
     * Perkalian Skalar: C = k · A
     */
    function scalarMultiply(scalarVal, mat, labelMat = "A") {
        const k = toFracSafe(scalarVal);
        const rows = mat.length;
        const cols = mat[0].length;
        const M = toFracMatrix(mat);

        const result = [];
        const detailSteps = [];

        for (let r = 0; r < rows; r++) {
            const resRow = [];
            const stepRow = [];
            for (let c = 0; c < cols; c++) {
                const val = M[r][c];
                const prod = k.mul(val);
                resRow.push(prod);
                stepRow.push({
                    r: r + 1,
                    c: c + 1,
                    val,
                    res: prod,
                    formulaStr: `${k.toString()} × (${val.toString()}) = ${prod.toString()}`,
                    formulaHtml: `${k.toMathDisplayHtml(false)} · (${val.toMathDisplayHtml(false)}) = <strong>${prod.toMathDisplayHtml(false)}</strong>`
                });
            }
            result.push(resRow);
            detailSteps.push(stepRow);
        }

        return {
            success: true,
            op: "scalar",
            title: `Perkalian Skalar (${k.toString()} · ${labelMat})`,
            rule: `Setiap elemen pada matriks ${labelMat} (${rows}×${cols}) dikalikan dengan skalar k = ${k.toString()}: (k·${labelMat})ᵢⱼ = k · ${labelMat.toLowerCase()}ᵢⱼ`,
            order: `${rows}×${cols}`,
            scalar: k,
            labelMat,
            matA: M,
            result,
            detailSteps
        };
    }

    /**
     * Transpose Matriks: Aᵀ
     * Mengubah baris ke-i menjadi kolom ke-i. Ordo m × n berubah menjadi n × m.
     */
    function transposeMatrix(mat, labelMat = "A") {
        const rows = mat.length;
        const cols = mat[0].length;
        const M = toFracMatrix(mat);

        const result = [];
        for (let c = 0; c < cols; c++) {
            const resRow = [];
            for (let r = 0; r < rows; r++) {
                resRow.push(M[r][c]);
            }
            result.push(resRow);
        }

        // Cek Simetri: Aᵀ == A (hanya jika bujursangkar rows === cols)
        let isSymmetric = false;
        if (rows === cols) {
            isSymmetric = true;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (M[r][c].n !== result[r][c].n || M[r][c].d !== result[r][c].d) {
                        isSymmetric = false;
                        break;
                    }
                }
                if (!isSymmetric) break;
            }
        }

        return {
            success: true,
            op: "transpose",
            title: `Transpose Matriks (${labelMat}ᵀ)`,
            rule: `Baris ke-i dari matriks ${labelMat} (${rows}×${cols}) dituliskan sebagai kolom ke-i pada matriks transpose ${labelMat}ᵀ (${cols}×${rows}).`,
            order: `${cols}×${rows}`,
            labelMat,
            matA: M,
            result,
            isSymmetric
        };
    }

    /**
     * Render tampilan matriks bertanda kurung siku [ ... ] dalam HTML
     */
    function renderBracketMatrixHtml(fracMatrix, matrixName = "") {
        const rows = fracMatrix.length;
        const cols = fracMatrix[0].length;

        let gridRowsHtml = "";
        for (let r = 0; r < rows; r++) {
            let cellsHtml = "";
            for (let c = 0; c < cols; c++) {
                const cell = fracMatrix[r][c];
                const displayHtml = cell.toMathDisplayHtml ? cell.toMathDisplayHtml(false) : escapeHtml(cell.toString());
                cellsHtml += `<td class="mat-cell">${displayHtml}</td>`;
            }
            gridRowsHtml += `<tr>${cellsHtml}</tr>`;
        }

        const namePrefix = matrixName ? `<span class="mat-label">${escapeHtml(matrixName)} = </span>` : "";

        return `
      <div class="bracket-matrix-wrapper">
        ${namePrefix}
        <div class="bracket-matrix">
          <table class="mat-table">
            <tbody>${gridRowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
    }

    /**
     * Helper UI Generator
     */
    function createMatrixInputTable(containerId, rows, cols, defaultValues = null, placeholderPrefix = "a") {
        const container = document.getElementById(containerId);
        if (!container) return;

        const matrixLabel = placeholderPrefix.toUpperCase();
        const table = document.createElement("table");
        table.className = `matrix-input-table matrix-dim-${cols}`;
        const tbody = document.createElement("tbody");

        for (let r = 0; r < rows; r++) {
            const tr = document.createElement("tr");
            for (let c = 0; c < cols; c++) {
                let val = "0";
                if (defaultValues && defaultValues[r] && defaultValues[r][c] !== undefined) {
                    val = defaultValues[r][c];
                }
                const inputId = `${containerId}_cell_${r}_${c}`;
                const td = document.createElement("td");
                td.className = "matrix-input-cell";

                const lbl = document.createElement("label");
                lbl.className = "sr-only";
                lbl.htmlFor = inputId;
                lbl.textContent = `Matriks ${matrixLabel} baris ${r + 1} kolom ${c + 1}`;

                const inp = document.createElement("input");
                inp.type = "text";
                inp.id = inputId;
                inp.className = "augmented-cell-input";
                inp.value = String(val);
                inp.placeholder = `${placeholderPrefix}${r + 1}${c + 1}`;
                inp.autocomplete = "off";
                inp.setAttribute("autocorrect", "off");
                inp.setAttribute("autocapitalize", "none");
                inp.spellcheck = false;

                inp.addEventListener("focus", () => inp.select());
                inp.addEventListener("input", () => {
                    const orig = inp.value;
                    const normalized = orig.replace(/,/g, ".").replace(/[^0-9.\-/]/g, "");
                    if (orig !== normalized) {
                        const curPos = inp.selectionStart;
                        inp.value = normalized;
                        if (curPos !== null) {
                            const cleanedPrefix = orig
                                .slice(0, curPos)
                                .replace(/,/g, ".")
                                .replace(/[^0-9.\-/]/g, "");
                            const nextPos = Math.min(cleanedPrefix.length, normalized.length);
                            inp.setSelectionRange(nextPos, nextPos);
                        }
                    }
                });

                td.appendChild(lbl);
                td.appendChild(inp);
                tr.appendChild(td);
            }
            tbody.appendChild(tr);
        }

        table.appendChild(tbody);
        container.replaceChildren(table);
    }

    function readMatrixFromInputs(containerId, rows, cols) {
        const mat = [];
        for (let r = 0; r < rows; r++) {
            const row = [];
            for (let c = 0; c < cols; c++) {
                const input = document.getElementById(`${containerId}_cell_${r}_${c}`);
                const val = input ? input.value.trim() : "0";
                row.push(val === "" ? "0" : val);
            }
            mat.push(row);
        }
        return mat;
    }

    function readRawMatrixFromInputs(containerId, rows, cols) {
        const mat = [];
        for (let r = 0; r < rows; r++) {
            const row = [];
            for (let c = 0; c < cols; c++) {
                const input = document.getElementById(`${containerId}_cell_${r}_${c}`);
                row.push(input ? input.value : "");
            }
            mat.push(row);
        }
        return mat;
    }

    /**
     * Inisialisasi Modul UI Operasi Matriks
     */
    function initMatrixOperationsUi() {
        // State ordo default & urutan posisi matriks
        let isCustomDim = false;
        let currentDim = 3;
        let isSwapped = false;
        let rowsA = 3,
            colsA = 3;
        let rowsB = 3,
            colsB = 3;

        const resultCard = document.getElementById("mat-ops-result-card");
        const resultOutput = document.getElementById("mat-ops-result-output");
        const errorBox = document.getElementById("mat-ops-error");

        const dualPanel = document.getElementById("mat-dual-panel");
        const panelB = document.getElementById("mat-panel-b");
        const swapWrapper = document.getElementById("mat-swap-wrapper");
        const customDimRow = document.getElementById("mat-custom-dim-row");
        const customBWrap = document.getElementById("mat-custom-b-wrap");
        const customLblA = document.getElementById("mat-custom-lbl-a");
        const customLblB = document.getElementById("mat-custom-lbl-b");
        const selRowsA = document.getElementById("mat-rows-a");
        const selColsA = document.getElementById("mat-cols-a");
        const selRowsB = document.getElementById("mat-rows-b");
        const selColsB = document.getElementById("mat-cols-b");
        const singleScalarSection = document.getElementById("mat-single-scalar-section");
        const singleScalarInput = document.getElementById("mat-single-scalar-k");
        const singleScalarLabel = document.getElementById("mat-single-scalar-label");

        function showResult(html) {
            if (errorBox) errorBox.classList.add("hidden");
            if (resultCard) resultCard.classList.remove("hidden");
            if (resultOutput) resultOutput.innerHTML = html;
            if (resultCard && typeof resultCard.scrollIntoView === "function") {
                resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
        }

        function showError(msg, title = "Pemberitahuan") {
            if (resultCard) resultCard.classList.add("hidden");
            if (errorBox) {
                const titleEl = document.createElement("div");
                titleEl.className = "error-title";
                titleEl.textContent = title;

                const descEl = document.createElement("div");
                descEl.className = "error-desc";
                descEl.textContent = msg;

                errorBox.replaceChildren(titleEl, descEl);
                errorBox.classList.remove("hidden");
                errorBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
        }

        function syncDimSelects() {
            if (selRowsA) selRowsA.value = String(rowsA);
            if (selColsA) selColsA.value = String(colsA);
            if (selRowsB) selRowsB.value = String(rowsB);
            if (selColsB) selColsB.value = String(colsB);
        }

        function refreshGridA(defaultValues = null) {
            if (!isCustomDim) {
                rowsA = currentDim;
                colsA = currentDim;
            }
            const leftLabel = isSwapped ? "B" : "A";
            const titleA = document.getElementById("matrix-a-title");
            const subtitleA = document.getElementById("matrix-a-subtitle");
            const comboLblA = document.getElementById("mat-combo-label-a");
            if (titleA) titleA.textContent = `Matriks ${leftLabel} (Ordo ${rowsA}×${colsA})`;
            if (subtitleA) subtitleA.textContent = `Isi elemen-elemen matriks ${leftLabel}:`;
            if (comboLblA) comboLblA.textContent = leftLabel;
            if (customLblA) customLblA.textContent = `Ordo ${leftLabel}:`;
            if (singleScalarLabel) singleScalarLabel.textContent = `· ${leftLabel}`;
            createMatrixInputTable("matrix-a-grid", rowsA, colsA, defaultValues, leftLabel.toLowerCase());
        }

        function refreshGridB(defaultValues = null) {
            if (!isCustomDim) {
                rowsB = currentDim;
                colsB = currentDim;
            }
            const rightLabel = isSwapped ? "A" : "B";
            const titleB = document.getElementById("matrix-b-title");
            const subtitleB = document.getElementById("matrix-b-subtitle");
            const comboLblB = document.getElementById("mat-combo-label-b");
            if (titleB) titleB.textContent = `Matriks ${rightLabel} (Ordo ${rowsB}×${colsB})`;
            if (subtitleB) subtitleB.textContent = `Isi elemen-elemen matriks ${rightLabel}:`;
            if (comboLblB) comboLblB.textContent = rightLabel;
            if (customLblB) customLblB.textContent = `Ordo ${rightLabel}:`;
            createMatrixInputTable("matrix-b-grid", rowsB, colsB, defaultValues, rightLabel.toLowerCase());
        }

        let currentOp = "add";
        const scalarToggleSection = document.getElementById("mat-scalar-toggle-section");
        const useScalarCheckbox = document.getElementById("mat-use-scalar-checkbox");
        const comboRow = document.getElementById("mat-combo-row");
        const comboKaInput = document.getElementById("mat-combo-ka");
        const comboKbInput = document.getElementById("mat-combo-kb");
        const comboSignDisplay = document.getElementById("mat-combo-sign-display");

        function updateOpLayoutVisibility() {
            const isSingleMat = currentOp === "scalar" || currentOp === "transpose";
            if (scalarToggleSection) {
                scalarToggleSection.classList.toggle("hidden", currentOp !== "add" && currentOp !== "sub");
            }
            if (singleScalarSection) {
                singleScalarSection.classList.toggle("hidden", currentOp !== "scalar");
            }
            if (panelB) panelB.classList.toggle("hidden", isSingleMat);
            if (swapWrapper) swapWrapper.classList.toggle("hidden", isSingleMat);
            if (customBWrap) customBWrap.classList.toggle("hidden", isSingleMat);
            if (dualPanel) dualPanel.classList.toggle("matrices-dual-panel--single", isSingleMat);
            if (comboSignDisplay) {
                comboSignDisplay.textContent = currentOp === "sub" ? "−" : "+";
            }
        }

        // Pill Ukuran Ordo (2x2, 3x3, 4x4, 5x5, Kustom m×n)
        const sizePills = document.querySelectorAll(".mat-size-pill");
        sizePills.forEach((pill) => {
            pill.addEventListener("click", () => {
                sizePills.forEach((p) => {
                    p.classList.remove("active");
                    p.setAttribute("aria-pressed", "false");
                });
                pill.classList.add("active");
                pill.setAttribute("aria-pressed", "true");

                const rawDim = pill.getAttribute("data-dim");
                if (rawDim === "custom") {
                    isCustomDim = true;
                    rowsA = parseInt(selRowsA?.value, 10) || 2;
                    colsA = parseInt(selColsA?.value, 10) || 3;
                    rowsB = parseInt(selRowsB?.value, 10) || 3;
                    colsB = parseInt(selColsB?.value, 10) || 2;
                    if (customDimRow) customDimRow.classList.remove("hidden");
                } else {
                    isCustomDim = false;
                    currentDim = parseInt(rawDim, 10) || 3;
                    if (customDimRow) customDimRow.classList.add("hidden");
                }
                refreshGridA();
                refreshGridB();
                updateOpLayoutVisibility();

                if (resultCard) resultCard.classList.add("hidden");
                if (errorBox) errorBox.classList.add("hidden");
            });
        });

        [selRowsA, selColsA, selRowsB, selColsB].forEach((sel) => {
            if (!sel) return;
            sel.addEventListener("change", () => {
                if (!isCustomDim) return;
                rowsA = parseInt(selRowsA?.value, 10) || 2;
                colsA = parseInt(selColsA?.value, 10) || 3;
                rowsB = parseInt(selRowsB?.value, 10) || 3;
                colsB = parseInt(selColsB?.value, 10) || 2;
                refreshGridA();
                refreshGridB();
                if (resultCard) resultCard.classList.add("hidden");
                if (errorBox) errorBox.classList.add("hidden");
            });
        });

        // Handler Tombol Operasi
        function handleOperation(opType) {
            const leftMat = readMatrixFromInputs("matrix-a-grid", rowsA, colsA);
            const rightMat = readMatrixFromInputs("matrix-b-grid", rowsB, colsB);
            const leftLabel = isSwapped ? "B" : "A";
            const rightLabel = isSwapped ? "A" : "B";
            const isSingleMat = opType === "scalar" || opType === "transpose";

            // Pengecekan jika seluruh elemen matriks masih bernilai 0
            const isLeftAllZero = leftMat.every((row) => row.every((val) => toFracSafe(val).isZero()));
            const isRightAllZero = rightMat.every((row) => row.every((val) => toFracSafe(val).isZero()));
            if ((isSingleMat && isLeftAllZero) || (!isSingleMat && isLeftAllZero && isRightAllZero)) {
                showError(
                    isSingleMat
                        ? `Seluruh elemen Matriks ${leftLabel} masih bernilai nol. Masukkan nilai elemen matriks terlebih dahulu.`
                        : "Seluruh elemen Matriks A dan Matriks B masih bernilai nol. Masukkan nilai elemen matriks terlebih dahulu sebelum menghitung operasi.",
                    "Matriks Belum Diisi"
                );
                return;
            }

            let res;
            if (opType === "scalar") {
                const rawK = singleScalarInput && singleScalarInput.value.trim() !== "" ? singleScalarInput.value.trim() : "2";
                res = scalarMultiply(rawK, leftMat, leftLabel);
            } else if (opType === "transpose") {
                res = transposeMatrix(leftMat, leftLabel);
            } else if (opType === "add" || opType === "sub") {
                const useScalar = Boolean(useScalarCheckbox && useScalarCheckbox.checked);
                if (useScalar) {
                    const rawKa = comboKaInput && comboKaInput.value.trim() !== "" ? comboKaInput.value.trim() : "0";
                    const rawKb = comboKbInput && comboKbInput.value.trim() !== "" ? comboKbInput.value.trim() : "0";
                    const kA = toFracSafe(rawKa);
                    const kB = toFracSafe(rawKb);

                    if (kA.isZero() || kB.isZero()) {
                        showError(
                            "Nilai pengali skalar untuk Matriks A dan Matriks B wajib diisi dan tidak boleh bernilai nol.",
                            "Pengali Skalar Belum Diisi"
                        );
                        return;
                    }

                    res = combineMatrices(leftMat, rightMat, rawKa, rawKb, opType === "sub" ? "-" : "+", leftLabel, rightLabel);
                } else {
                    res =
                        opType === "add"
                            ? addMatrices(leftMat, rightMat, leftLabel, rightLabel)
                            : subMatrices(leftMat, rightMat, leftLabel, rightLabel);
                }
            } else if (opType === "mul_ab") {
                res = multiplyMatrices(leftMat, rightMat, leftLabel, rightLabel);
            } else if (opType === "mul_ba") {
                res = multiplyMatrices(rightMat, leftMat, rightLabel, leftLabel);
            }

            if (!res) return;

            if (!res.success) {
                showError(res.error);
                return;
            }

            const { renderStepCardHtml, renderSubphaseGroupHtml, renderAcademicStructureHtml } = App.Core;

            if (res.op === "scalar") {
                const kHtml = res.scalar.toMathDisplayHtml(false);
                const exprLabel = `${kHtml}·${escapeHtml(res.labelMat)}`;
                const diketahuiRawHtml = `
          <div class="mat-equation-plain" style="justify-content:flex-start;">
            ${renderBracketMatrixHtml(res.matA, res.labelMat)}
            <span class="mat-op-sign" style="font-size:0.9rem;color:var(--text-muted);font-weight:700;">(${res.matA.length}×${res.matA[0].length})</span>
          </div>
          <div class="vec-formula-line">Skalar pengali: <strong>k = ${kHtml}</strong>.</div>
        `;
                const ditanyaLines = [
                    `Hitung hasil <strong>${escapeHtml(res.title)}</strong> beserta langkah perkalian skalar tiap elemennya.`
                ];
                const stepGridCards = [];
                for (let r = 0; r < res.detailSteps.length; r++) {
                    for (let c = 0; c < res.detailSteps[r].length; c++) {
                        const step = res.detailSteps[r][c];
                        stepGridCards.push(`
              <div class="mat-step-item">
                <span class="mat-step-pos">Baris ${step.r}, Kolom ${step.c}</span>
                <span class="mat-step-calc">${step.formulaHtml}</span>
              </div>
            `);
                    }
                }
                const step1Card = renderStepCardHtml({
                    badge: "Langkah 1",
                    title: "Aturan Perkalian Skalar dengan Matriks",
                    desc: escapeHtml(res.rule)
                });
                const step2Card = renderStepCardHtml({
                    badge: "Langkah 2",
                    title: `Kalikan Setiap Elemen ${escapeHtml(res.labelMat)} dengan k = ${kHtml}`,
                    desc: "Hitung k · aᵢⱼ pada setiap baris dan kolom:",
                    rawBodyHtml: `
            <div class="mat-equation-plain" style="justify-content:flex-start;margin-bottom:0.65rem;">
              <span class="mat-label">${kHtml} ·</span>
              ${renderBracketMatrixHtml(res.matA, "")}
            </div>
            <div class="mat-steps-grid">${stepGridCards.join("")}</div>
          `
                });
                const penyelesaianHtml = renderSubphaseGroupHtml(
                    "Langkah Elemen",
                    `Perhitungan Perkalian Skalar (${exprLabel})`,
                    `<div class="obe-steps-container">${step1Card}${step2Card}</div>`
                );
                const verdictMatrixHtml = `
          <div class="mat-plain-section">
            <h4 class="mat-detail-title">Matriks Hasil Akhir ${escapeHtml(res.title)} (Ordo ${escapeHtml(res.order)})</h4>
            <div class="mat-equation-plain">
              ${renderBracketMatrixHtml(res.result, `${res.scalar.toString()}·${res.labelMat}`)}
            </div>
          </div>
        `;
                showResult(
                    renderAcademicStructureHtml({
                        idPrefix: "mat",
                        diketahuiTitle: "Matriks & Skalar yang Diketahui",
                        diketahuiRawHtml,
                        ditanyaTitle: "Operasi Matriks yang Dihitung",
                        ditanyaLines,
                        penyelesaianHtml,
                        kesimpulanTitle: `Kesimpulan ${escapeHtml(res.title)}`,
                        kesimpulanLines: [
                            `Jadi, hasil perkalian skalar <strong>${exprLabel}</strong> adalah matriks berordo <strong>${escapeHtml(res.order)}</strong> sebagai berikut:`
                        ],
                        verdictHtml: verdictMatrixHtml
                    })
                );
                return;
            }

            if (res.op === "transpose") {
                const origRows = res.matA.length;
                const origCols = res.matA[0].length;
                const exprLabel = `${escapeHtml(res.labelMat)}ᵀ`;
                const diketahuiRawHtml = `
          <div class="mat-equation-plain" style="justify-content:flex-start;">
            ${renderBracketMatrixHtml(res.matA, res.labelMat)}
            <span class="mat-op-sign" style="font-size:0.9rem;color:var(--text-muted);font-weight:700;">(${origRows}×${origCols})</span>
          </div>
        `;
                const rowMapCards = res.matA
                    .map((rowArr, rIdx) => {
                        const rowStr = rowArr.map((v) => v.toMathDisplayHtml(false)).join(", ");
                        return `
              <div class="mat-step-item">
                <span class="mat-step-pos">Baris ${rIdx + 1} ${escapeHtml(res.labelMat)} → Kolom ${rIdx + 1} ${exprLabel}</span>
                <span class="mat-step-calc">[ ${rowStr} ]</span>
              </div>
            `;
                    })
                    .join("");
                const step1Card = renderStepCardHtml({
                    badge: "Langkah 1",
                    title: `Tukar Baris Menjadi Kolom (${origRows}×${origCols} → ${escapeHtml(res.order)})`,
                    desc: escapeHtml(res.rule),
                    rawBodyHtml: `<div class="mat-steps-grid">${rowMapCards}</div>`
                });
                const blocks = [step1Card];
                if (origRows === origCols) {
                    blocks.push(
                        renderStepCardHtml({
                            badge: "Langkah 2",
                            title: "Pemeriksaan Matriks Simetris (Aᵀ = A)",
                            desc: "Untuk matriks bujursangkar, periksa apakah matriks transpose sama dengan matriks asalnya:",
                            bodyLines: [
                                res.isSymmetric
                                    ? `Semua elemen ${exprLabel} sama persis dengan ${escapeHtml(res.labelMat)} (${exprLabel} = ${escapeHtml(res.labelMat)}) → <strong>Matriks Simetris</strong>.`
                                    : `Terdapat elemen yang berbeda antara ${exprLabel} dan ${escapeHtml(res.labelMat)} (${exprLabel} ≠ ${escapeHtml(res.labelMat)}) → <strong>Bukan Matriks Simetris</strong>.`
                            ]
                        })
                    );
                }
                const penyelesaianHtml = renderSubphaseGroupHtml(
                    "Tahap Transpose",
                    `Penentuan Transpose Matriks (${exprLabel})`,
                    `<div class="obe-steps-container">${blocks.join("")}</div>`
                );
                const verdictMatrixHtml = `
          <div class="mat-plain-section">
            <h4 class="mat-detail-title">Matriks Hasil Akhir ${exprLabel} (Ordo ${escapeHtml(res.order)})</h4>
            <div class="mat-equation-plain">
              ${renderBracketMatrixHtml(res.result, `${res.labelMat}ᵀ`)}
            </div>
          </div>
        `;
                const kesimpulanLines = [
                    `Jadi, matriks transpose <strong>${exprLabel}</strong> berordo <strong>${escapeHtml(res.order)}</strong>${
                        origRows === origCols ? (res.isSymmetric ? " dan bersifat <strong>simetris</strong> (Aᵀ = A)" : " (tidak simetris)") : ""
                    }:`
                ];
                showResult(
                    renderAcademicStructureHtml({
                        idPrefix: "mat",
                        diketahuiTitle: "Matriks yang Diketahui",
                        diketahuiRawHtml,
                        ditanyaTitle: "Operasi Matriks yang Dihitung",
                        ditanyaLines: [`Tentukan matriks transpose <strong>${exprLabel}</strong>.`],
                        penyelesaianHtml,
                        kesimpulanTitle: `Kesimpulan Transpose Matriks (${exprLabel})`,
                        kesimpulanLines,
                        verdictHtml: verdictMatrixHtml
                    })
                );
                return;
            }

            const opSign = res.op === "add" ? "+" : res.op === "sub" ? "−" : res.op === "combo" ? (res.sign === "-" ? "−" : "+") : "×";

            const dispMatA = res.op === "combo" && res.origA ? res.origA : res.matA;
            const dispMatB = res.op === "combo" && res.origB ? res.origB : res.matB;
            const rowsLeft = dispMatA.length;
            const colsLeft = dispMatA[0].length;
            const rowsRight = dispMatB.length;
            const colsRight = dispMatB[0].length;
            const rawLblA = isSwapped ? "B" : "A";
            const rawLblB = isSwapped ? "A" : "B";
            const opExprLabel =
                res.op === "multiply"
                    ? `${escapeHtml(res.labelA || "A")} × ${escapeHtml(res.labelB || "B")}`
                    : `${escapeHtml(res.labelA || "A")} ${opSign} ${escapeHtml(res.labelB || "B")}`;

            const diketahuiRawHtml = `
        <div class="mat-equation-plain" style="justify-content:flex-start;">
          ${renderBracketMatrixHtml(dispMatA, res.op === "combo" ? rawLblA : res.labelA || "A")}
          <span class="mat-op-sign" style="font-size:0.9rem;color:var(--text-muted);font-weight:700;">(${rowsLeft}×${colsLeft})</span>
          <span class="mat-op-sign">,</span>
          ${renderBracketMatrixHtml(dispMatB, res.op === "combo" ? rawLblB : res.labelB || "B")}
          <span class="mat-op-sign" style="font-size:0.9rem;color:var(--text-muted);font-weight:700;">(${rowsRight}×${colsRight})</span>
        </div>
        ${
            res.op === "combo"
                ? `<div class="vec-formula-line">Skalar pengali: <strong>k₁ = ${res.kA.toMathDisplayHtml(false)}</strong> (untuk ${escapeHtml(rawLblA)}) dan <strong>k₂ = ${res.kB.toMathDisplayHtml(false)}</strong> (untuk ${escapeHtml(rawLblB)}).</div>`
                : ""
        }
      `;

            const ditanyaLines = [
                `Hitung hasil <strong>${escapeHtml(res.title)}</strong> (${opExprLabel}) beserta langkah perhitungan tiap elemennya.`
            ];

            const stepGridCards = [];
            if (res.detailSteps && res.detailSteps.length > 0) {
                for (let r = 0; r < res.detailSteps.length; r++) {
                    for (let c = 0; c < res.detailSteps[r].length; c++) {
                        const step = res.detailSteps[r][c];
                        stepGridCards.push(`
              <div class="mat-step-item">
                <span class="mat-step-pos">Baris ${step.r}, Kolom ${step.c}</span>
                <span class="mat-step-calc">${step.formulaHtml}</span>
              </div>
            `);
                    }
                }
            }

            const ruleCheckCard = renderStepCardHtml({
                badge: "Langkah 1",
                title: "Verifikasi Syarat Ordo Matriks",
                desc: escapeHtml(res.rule),
                bodyLines: [
                    res.op === "multiply"
                        ? `Kolom matriks ${escapeHtml(res.labelA)} (${colsLeft}) = Baris matriks ${escapeHtml(res.labelB)} (${rowsRight}) → syarat terpenuhi, matriks hasil berordo <strong>${escapeHtml(res.order)}</strong>.`
                        : `Kedua matriks berordo sama (<strong>${escapeHtml(res.order)}</strong>), sehingga operasi seletak dapat dilakukan.`
                ]
            });

            const penyelesaianBlocks = [ruleCheckCard];

            if (res.op === "combo" && res.origA && res.origB) {
                const scalarCardHtml = renderStepCardHtml({
                    badge: "Langkah 2",
                    title: `Hitung Pengalian Skalar (${escapeHtml(res.labelA)} dan ${escapeHtml(res.labelB)})`,
                    desc: "Kalikan masing-masing elemen matriks dengan skalarnya terlebih dahulu:",
                    rawBodyHtml: `
            <div class="mat-scalar-steps-stack">
              <div class="mat-equation-plain mat-scalar-eq-row">
                <div class="mat-scalar-input-group">
                  <span class="mat-label">${escapeHtml(res.labelA)} = ${res.kA.toMathDisplayHtml(false)}</span>
                  ${renderBracketMatrixHtml(res.origA, "")}
                </div>
                <span class="mat-op-sign">=</span>
                ${renderBracketMatrixHtml(res.matA, "")}
              </div>
              <div class="mat-equation-plain mat-scalar-eq-row">
                <div class="mat-scalar-input-group">
                  <span class="mat-label">${escapeHtml(res.labelB)} = ${res.kB.toMathDisplayHtml(false)}</span>
                  ${renderBracketMatrixHtml(res.origB, "")}
                </div>
                <span class="mat-op-sign">=</span>
                ${renderBracketMatrixHtml(res.matB, "")}
              </div>
            </div>
          `
                });
                penyelesaianBlocks.push(scalarCardHtml);
            }

            const elemStepNum = res.op === "combo" ? "Langkah 3" : "Langkah 2";
            const elemCalcCard = renderStepCardHtml({
                badge: elemStepNum,
                title:
                    res.op === "multiply"
                        ? `Hitung Perkalian Baris × Kolom Tiap Elemen (${opExprLabel})`
                        : `Operasikan Elemen Seletak (${opExprLabel})`,
                desc:
                    res.op === "multiply"
                        ? "Kalikan setiap elemen baris matriks kiri dengan elemen kolom matriks kanan lalu jumlahkan:"
                        : `Operasikan tiap posisi baris dan kolom yang bersesuaian:`,
                rawBodyHtml: `
          <div class="mat-equation-plain" style="justify-content:flex-start;margin-bottom:0.65rem;">
            ${renderBracketMatrixHtml(res.matA, res.labelA || "A")}
            <span class="mat-op-sign">${opSign}</span>
            ${renderBracketMatrixHtml(res.matB, res.labelB || "B")}
          </div>
          <div class="mat-steps-grid">${stepGridCards.join("")}</div>
        `
            });
            penyelesaianBlocks.push(
                renderSubphaseGroupHtml(
                    res.op === "combo" ? "Tahap Komputasi" : "Langkah Elemen",
                    `Perhitungan Matriks Hasil (${opExprLabel})`,
                    `<div class="obe-steps-container">${penyelesaianBlocks.splice(0).concat(elemCalcCard).join("")}</div>`
                )
            );

            const verdictMatrixHtml = `
        <div class="mat-plain-section">
          <h4 class="mat-detail-title">Matriks Hasil Akhir ${escapeHtml(res.title)} (Ordo ${escapeHtml(res.order)})</h4>
          <div class="mat-equation-plain">
            ${renderBracketMatrixHtml(res.result, opExprLabel)}
          </div>
        </div>
      `;

            const html = renderAcademicStructureHtml({
                idPrefix: "mat",
                diketahuiTitle: "Matriks yang Diketahui",
                diketahuiRawHtml,
                ditanyaTitle: "Operasi Matriks yang Dihitung",
                ditanyaLines,
                penyelesaianHtml: penyelesaianBlocks.join(""),
                kesimpulanTitle: `Kesimpulan ${escapeHtml(res.title)}`,
                kesimpulanLines: [
                    `Jadi, hasil <strong>${escapeHtml(res.title)}</strong> (${opExprLabel}) adalah matriks berordo <strong>${escapeHtml(res.order)}</strong> sebagai berikut:`
                ],
                verdictHtml: verdictMatrixHtml
            });

            showResult(html);
        }

        // Pilihan Operasi (Pill Group)
        const opPills = document.querySelectorAll(".mat-op-pill");
        opPills.forEach((pill) => {
            pill.addEventListener("click", () => {
                opPills.forEach((p) => {
                    p.classList.remove("active");
                    p.setAttribute("aria-pressed", "false");
                });
                pill.classList.add("active");
                pill.setAttribute("aria-pressed", "true");
                currentOp = pill.getAttribute("data-op") || "add";

                updateOpLayoutVisibility();

                // Sembunyikan hasil perhitungan lama ketika opsi operasi diubah
                if (resultCard) resultCard.classList.add("hidden");
                if (errorBox) errorBox.classList.add("hidden");
            });
        });

        // Checkbox Gunakan Pengali Skalar (5A + 3B / 4A − 3B)
        if (useScalarCheckbox) {
            useScalarCheckbox.addEventListener("change", () => {
                if (comboRow) {
                    comboRow.classList.toggle("hidden", !useScalarCheckbox.checked);
                }
                if (resultCard) resultCard.classList.add("hidden");
                if (errorBox) errorBox.classList.add("hidden");
            });
        }

        // Tombol Tukar Posisi & Isi Matriks A <-> B
        const btnSwap = document.getElementById("mat-btn-swap");
        if (btnSwap) {
            btnSwap.addEventListener("click", () => {
                const rawLeft = readRawMatrixFromInputs("matrix-a-grid", rowsA, colsA);
                const rawRight = readRawMatrixFromInputs("matrix-b-grid", rowsB, colsB);
                isSwapped = !isSwapped;
                if (isCustomDim) {
                    const tmpR = rowsA;
                    const tmpC = colsA;
                    rowsA = rowsB;
                    colsA = colsB;
                    rowsB = tmpR;
                    colsB = tmpC;
                    syncDimSelects();
                }
                if (comboKaInput && comboKbInput) {
                    const tmpK = comboKaInput.value;
                    comboKaInput.value = comboKbInput.value;
                    comboKbInput.value = tmpK;
                }
                refreshGridA(rawRight);
                refreshGridB(rawLeft);

                if (resultCard) resultCard.classList.add("hidden");
                if (errorBox) errorBox.classList.add("hidden");
            });
        }

        // Tombol Hitung Operasi Matriks Utama
        const btnCompute = document.getElementById("mat-btn-compute");
        if (btnCompute) {
            btnCompute.addEventListener("click", () => handleOperation(currentOp));
        }

        // Render awal default (Ordo 3x3, semua elemen bernilai 0)
        refreshGridA();
        refreshGridB();
        updateOpLayoutVisibility();
    }

    // Ekspor ke global App
    App.MatrixOperations = {
        addMatrices,
        subMatrices,
        combineMatrices,
        multiplyMatrices,
        scalarMultiply,
        transposeMatrix,
        renderBracketMatrixHtml,
        init: initMatrixOperationsUi
    };
})(typeof window !== "undefined" ? window : global);
