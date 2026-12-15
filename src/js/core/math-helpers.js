/**
 * MATH-HELPERS.JS - Utilitas Bentuk Akar Eksak, Pecahan Campuran & Parser Notasi Vektor
 */
(function (global) {
    "use strict";

    const App = (global.AljabarApp = global.AljabarApp || {});
    const Core = (App.Core = App.Core || {});

    /**
     * Memfaktorkan bilangan bulat positif n menjadi out * sqrt(rad) dengan rad bebas kuadrat.
     */
    function factorSquareFreeInt(n) {
        const absN = Math.abs(Math.trunc(n));
        if (absN === 0) return { out: 0, rad: 1 };
        let out = 1;
        let rad = absN;
        for (let p = 2; p * p <= rad; p++) {
            while (rad % (p * p) === 0) {
                out *= p;
                rad /= p * p;
            }
        }
        return { out, rad };
    }

    /**
     * Menyederhanakan akar kuadrat dari objek Frac (>= 0) menjadi bentuk eksak:
     * sqrt(n/d) = (numOut * sqrt(rad)) / denOut
     */
    function simplifySqrtFrac(frac) {
        const { Frac, getGCD } = Core;
        if (!frac || frac.n < 0) {
            return null;
        }
        if (frac.n === 0) {
            return {
                numOut: 0,
                denOut: 1,
                rad: 1,
                isExactRational: true,
                decimal: 0,
                text: "0",
                html: "<span>0</span>"
            };
        }

        // sqrt(n / d) = sqrt(n * d) / d
        const combined = frac.n * frac.d;
        const decimal = Math.sqrt(frac.n / frac.d);

        // Bila terlalu besar untuk faktorisasi integer cepat, fallback ke desimal eksak/pendekatan
        if (!Number.isSafeInteger(combined) || combined > 1e12) {
            const rounded = Number(decimal.toFixed(6));
            return {
                numOut: rounded,
                denOut: 1,
                rad: 1,
                isExactRational: Number.isInteger(decimal),
                decimal,
                text: String(rounded),
                html: `<span>${rounded}</span>`
            };
        }

        const { out, rad } = factorSquareFreeInt(combined);
        const g = getGCD(out, frac.d);
        const numOut = out / g;
        const denOut = frac.d / g;
        const isExactRational = rad === 1;

        let text = "";
        if (isExactRational) {
            text = denOut === 1 ? `${numOut}` : `${numOut}/${denOut}`;
        } else {
            const coefPart = numOut === 1 ? "" : `${numOut}`;
            const topText = `${coefPart}√${rad}`;
            text = denOut === 1 ? topText : `(${topText})/${denOut}`;
        }

        let html = "";
        if (isExactRational) {
            html = new Frac(numOut, denOut).toMathDisplayHtml();
        } else {
            const coefPart = numOut === 1 ? "" : `${numOut}`;
            const radHtml = `<span class="vec-sqrt"><span class="vec-sqrt-sign">√</span><span class="vec-sqrt-body">${rad}</span></span>`;
            const topHtml = `${coefPart}${radHtml}`;
            if (denOut === 1) {
                html = `<span class="vec-radical-expr">${topHtml}</span>`;
            } else {
                html = `
          <span class="inline-stacked-frac">
            <span class="inline-frac-stack">
              <span class="inline-frac-num">${topHtml}</span>
              <span class="inline-frac-bar" aria-hidden="true"></span>
              <span class="inline-frac-den">${denOut}</span>
            </span>
          </span>
        `;
            }
        }

        return {
            numOut,
            denOut,
            rad,
            isExactRational,
            decimal,
            text,
            html
        };
    }

    /**
     * Format Frac sebagai pecahan campuran jika |n| > d dan d > 1 (misal 19/2 -> 9 1/2).
     */
    function formatMixedFracHtml(frac) {
        if (!frac || frac.d === 1 || Math.abs(frac.n) <= frac.d) return null;
        const sign = frac.n < 0 ? "−" : "";
        const absN = Math.abs(frac.n);
        const whole = Math.floor(absN / frac.d);
        const rem = absN % frac.d;
        if (rem === 0) return null;
        return `
      <span class="vec-mixed-frac">
        <span>${sign}${whole}</span>
        <span class="inline-stacked-frac">
          <span class="inline-frac-stack">
            <span class="inline-frac-num">${rem}</span>
            <span class="inline-frac-bar" aria-hidden="true"></span>
            <span class="inline-frac-den">${frac.d}</span>
          </span>
        </span>
      </span>
    `;
    }

    /**
     * Mem-parsing input notasi vektor teks seperti "3i - 2j + 7k", "(1, -3)", atau "[2, 5, -1]"
     * menjadi array string angka [vx, vy] atau [vx, vy, vz]. Mengembalikan null jika tidak valid.
     */
    function parseVectorNotation(rawText, targetDim = null) {
        if (typeof rawText !== "string") return null;
        const cleaned = rawText.trim().replace(/[−–—]/g, "-").replace(/\s+/g, " ");
        if (!cleaned) return null;

        // 1. Format basis i, j, k (misal: "3i - 2j + 7k", "i - 6j", "-2i + 6j")
        if (/[ijk]/i.test(cleaned)) {
            const compact = cleaned.replace(/\s+/g, "");
            if (
                !/^[+-]?(?:(?:\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?)?[ijk])(?:[+-](?:\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?)?[ijk])*$/i.test(
                    compact
                )
            ) {
                return null;
            }
            const coeffs = { i: "0", j: "0", k: "0" };
            let hasK = false;
            const termRe = /([+-]?(?:\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?)?)([ijk])/gi;
            let match;
            while ((match = termRe.exec(compact)) !== null) {
                let rawCoef = match[1];
                const axis = match[2].toLowerCase();
                if (axis === "k") hasK = true;
                if (rawCoef === "" || rawCoef === "+") rawCoef = "1";
                else if (rawCoef === "-") rawCoef = "-1";
                else rawCoef = rawCoef.replace(/^\+/, "").replace(/,/g, ".");
                coeffs[axis] = rawCoef;
            }
            const dim = targetDim || (hasK ? 3 : 2);
            return dim === 3 ? [coeffs.i, coeffs.j, coeffs.k] : [coeffs.i, coeffs.j];
        }

        // 2. Format tuple/baris/kolom: "(1, -3)", "[2; 4; -1]", "1, -3"
        const unwrapped = cleaned.replace(/^[\(\[\{]|[\)\]\}]$/g, "").trim();
        const sep = unwrapped.includes(";") ? ";" : ",";
        const parts = unwrapped.split(sep).map((p) => p.trim().replace(/,/g, "."));
        const numOrFracRe = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:\/[+-]?(?:\d+\.?\d*|\.\d+))?$/;

        if ((parts.length === 2 || parts.length === 3) && parts.every((p) => numOrFracRe.test(p))) {
            const dim = targetDim || parts.length;
            if (dim === 2) return [parts[0] || "0", parts[1] || "0"];
            return [parts[0] || "0", parts[1] || "0", parts[2] || "0"];
        }

        return null;
    }

    /**
     * Mem-parsing ekspresi linear 1 variabel (misal "11 - a", "a + 5", "-2b + 3/2", "7")
     * Mengembalikan { varName: string|null, coef: Frac, constant: Frac } atau null bila tidak valid.
     */
    function parseLinearVarExpr(rawExpr) {
        const { Frac, toFracSafe } = Core;
        if (typeof rawExpr !== "string") return null;
        const compact = rawExpr.trim().replace(/[−–—]/g, "-").replace(/,/g, ".").replace(/\s+/g, "");
        if (!compact) return null;

        // Pastikan hanya angka, tanda +-*/., dan huruf variabel tunggal
        if (
            !/^[+-]?(?:(?:\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)?[a-zA-Z]?)(?:[+-](?:\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)?[a-zA-Z]?)*$/.test(
                compact
            )
        ) {
            return null;
        }

        const tokens = compact.match(/[+-]?[^+-]+/g);
        if (!tokens || tokens.length === 0) return null;

        let detectedVar = null;
        let coef = new Frac(0, 1);
        let constant = new Frac(0, 1);

        for (const tok of tokens) {
            const m = tok.match(/^([+-]?(?:\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)?)([a-zA-Z])?$/);
            if (!m) return null;
            const rawNum = m[1];
            const vName = m[2] || null;

            if (vName) {
                if (detectedVar && detectedVar !== vName) {
                    return null; // Lebih dari 1 variabel dalam satu komponen tidak didukung di mode kesamaan sederhana
                }
                detectedVar = vName;
                let cFrac;
                if (rawNum === "" || rawNum === "+") cFrac = new Frac(1, 1);
                else if (rawNum === "-") cFrac = new Frac(-1, 1);
                else cFrac = toFracSafe(rawNum);
                coef = coef.add(cFrac);
            } else {
                if (!rawNum || rawNum === "+" || rawNum === "-") return null;
                constant = constant.add(toFracSafe(rawNum));
            }
        }

        return { varName: detectedVar, coef, constant };
    }

    /**
     * Mengecek apakah seluruh elemen baris habis dibagi divisor menghasilkan bilangan bulat.
     */
    function rowDividesCleanly(rowArr, divisor) {
        if (!divisor || divisor.isZero()) return false;
        return rowArr.every((cell) => cell.div(divisor).d === 1);
    }

    /**
     * Memilih indeks baris pivot ala ChatGPT (hindari pecahan jika bisa diselesaikan bulat):
     * 1. Pertahankan baris saat ini jika sudah ±1 atau mampu mengeliminasi semua baris di bawahnya secara bulat.
     * 2. Jika akan muncul pecahan (atau pivot 0), cari baris di bawah bernilai 1, lalu -1,
     *    lalu bilangan bulat yang membagi habis seluruh entri lain pada kolom aktif.
     * 3. Jika pivot saat ini 0 dan belum ada baris pembagi bulat, ambil baris tak nol pertama.
     */
    function selectSmartPivotRow(mat, startRow, col) {
        const m = mat.length;
        if (startRow >= m) return -1;

        const cur = mat[startRow][col];
        const isUnit = (v) => v.isOne() || (v.n === -1 && v.d === 1);
        const dividesOthersCleanly = (pivotIdx) => {
            const pVal = mat[pivotIdx][col];
            if (pVal.isZero() || pVal.d !== 1) return false;
            for (let r = startRow; r < m; r++) {
                if (r === pivotIdx || mat[r][col].isZero()) continue;
                if (mat[r][col].div(pVal).d !== 1) return false;
            }
            return true;
        };

        if (!cur.isZero() && (isUnit(cur) || dividesOthersCleanly(startRow))) {
            return startRow;
        }

        let negOneRow = -1;
        let cleanDivisorRow = -1;
        let cleanDivisorAbs = Infinity;
        let firstNonZero = -1;

        for (let r = startRow + 1; r < m; r++) {
            const val = mat[r][col];
            if (val.isZero()) continue;
            if (firstNonZero === -1) firstNonZero = r;
            if (val.isOne()) return r;
            if (val.n === -1 && val.d === 1 && negOneRow === -1) {
                negOneRow = r;
                continue;
            }
            if (dividesOthersCleanly(r)) {
                const absVal = Math.abs(val.n);
                if (absVal < cleanDivisorAbs) {
                    cleanDivisorAbs = absVal;
                    cleanDivisorRow = r;
                }
            }
        }

        if (negOneRow !== -1) return negOneRow;
        if (cleanDivisorRow !== -1) return cleanDivisorRow;
        return cur.isZero() ? firstNonZero : startRow;
    }

    /**
     * Memformat rumus dan deskripsi normalisasi baris pivot agar bernilai 1 utama.
     */
    function formatPivotNormalizeOp(targetRow, pivotVal) {
        const rowNum = targetRow + 1;
        const recip = new Core.Frac(1, 1).div(pivotVal);
        const recipStr = recip.toString();
        const formula = recip.isNegative() ? `B${rowNum} · (${recipStr})` : `B${rowNum} · ${recipStr}`;
        return {
            formula,
            desc: `Kalikan Baris ${rowNum} dengan ${recipStr} agar pivot menjadi 1 utama`
        };
    }

    /**
     * Memancarkan langkah eliminasi OBE secara adaptif (Rencana 1):
     * - Standar (1 rumus/langkah): untuk matriks kecil/menengah, ada pecahan, atau pivot ≠ 1.
     * - Gabung maks. 3 rumus/langkah: hanya pada matriks padat (>= 4 kolom), pivot sudah 1,
     *   terdapat >= 3 baris target pada kolom yang sama, dan seluruh pengali bilangan bulat kecil (|k| <= 5).
     */
    function emitAdaptiveElimSteps(steps, pending, ctx) {
        if (!Array.isArray(pending) || pending.length === 0) return;
        const { targetRow, targetCol, pivotVal, totalCols, isDet = false, method = "gauss", includeFormulaField = false } = ctx;

        const canGroupDense =
            Boolean(pivotVal && pivotVal.isOne()) &&
            totalCols >= 4 &&
            pending.length >= 3 &&
            pending.every((item) => item.factor && item.factor.d === 1 && Math.abs(item.factor.n) <= 5);

        const pushSingle = (p) => {
            const desc = isDet
                ? `Nolkan entri baris ${p.r + 1} kolom ${targetCol + 1} tanpa mengubah nilai determinan:`
                : method === "gauss"
                  ? `Lakukan 1 operasi baris untuk mengenolkan entri baris ${p.r + 1} kolom ${targetCol + 1}:`
                  : `Lakukan 1 operasi baris untuk mengenolkan entri Baris ${p.r + 1} kolom ${targetCol + 1}:`;
            const stepObj = {
                type: "eliminate_col",
                title: `Eliminasi Baris ${p.r + 1} (Kolom ${targetCol + 1})`,
                operations: [p.op],
                desc,
                mat: p.mat
            };
            if (p.symBlock !== undefined) stepObj.symBlock = p.symBlock;
            if (includeFormulaField) stepObj.formula = p.op.formula;
            steps.push(stepObj);
        };

        if (!canGroupDense) {
            pending.forEach(pushSingle);
            return;
        }

        for (let start = 0; start < pending.length; start += 3) {
            const chunk = pending.slice(start, start + 3);
            if (chunk.length === 1) {
                pushSingle(chunk[0]);
                continue;
            }
            const last = chunk[chunk.length - 1];
            const desc = isDet
                ? `Nolkan entri di bawah diagonal utama kolom ${targetCol + 1} tanpa mengubah nilai determinan:`
                : `Lakukan OBE berurutan untuk mengenolkan kolom ${targetCol + 1} menggunakan Baris ${targetRow + 1}:`;
            const stepObj = {
                type: "eliminate_col",
                title: isDet ? `Eliminasi di Bawah Pivot Kolom ${targetCol + 1}` : `Eliminasi Kolom ${targetCol + 1}`,
                operations: chunk.map((p) => p.op),
                desc,
                mat: last.mat
            };
            if (last.symBlock !== undefined) stepObj.symBlock = last.symBlock;
            if (includeFormulaField) stepObj.formula = chunk.map((p) => p.op.formula).join(" & ");
            steps.push(stepObj);
        }
    }

    Core.factorSquareFreeInt = factorSquareFreeInt;
    Core.simplifySqrtFrac = simplifySqrtFrac;
    Core.formatMixedFracHtml = formatMixedFracHtml;
    Core.parseVectorNotation = parseVectorNotation;
    Core.parseLinearVarExpr = parseLinearVarExpr;
    Core.rowDividesCleanly = rowDividesCleanly;
    Core.selectSmartPivotRow = selectSmartPivotRow;
    Core.formatPivotNormalizeOp = formatPivotNormalizeOp;
    Core.emitAdaptiveElimSteps = emitAdaptiveElimSteps;
})(typeof window !== "undefined" ? window : globalThis);
