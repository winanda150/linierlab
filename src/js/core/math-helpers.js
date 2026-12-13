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

    Core.factorSquareFreeInt = factorSquareFreeInt;
    Core.simplifySqrtFrac = simplifySqrtFrac;
    Core.formatMixedFracHtml = formatMixedFracHtml;
    Core.parseVectorNotation = parseVectorNotation;
    Core.parseLinearVarExpr = parseLinearVarExpr;
})(typeof window !== "undefined" ? window : globalThis);
