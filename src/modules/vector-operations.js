/**
 * VECTOR-OPERATIONS.JS - Modul Vektor (R² & R³) dengan Penyelesaian Berurutan
 * Cakupan fitur:
 * - Penulisan Kolom, Baris, & Basis (i, j, k)
 * - Operasi Dasar & Kombinasi Linear (u + v, u - v, k₁u ± k₂v)
 * - Besar / Panjang Vektor |v| dengan Bentuk Akar Eksak
 * - Vektor Antar Dua Titik (P₁P₂ = OP₂ - OP₁)
 * - Kesamaan Dua Vektor (p = q)
 * - Pemodelan Perpindahan, Grafik Koordinat R² & Visualisasi 3D (SVG)
 */

import { Frac, toFracSafe, parseNumericInput, formatNumberWithCommas } from "../core/fraction.ts";
import { simplifySqrtFrac, formatMixedFracHtml, parseVectorNotation, parseLinearVarExpr } from "../core/math-helpers.ts";
import {
    escapeHtml,
    clearElement,
    renderStepCardHtml,
    renderSubphaseGroupHtml,
    renderAcademicStructureHtml,
    render3DCartesianSvg
} from "../core/dom-utils.ts";

const AXES_NAMES = ["x", "y", "z"];
const BASIS_NAMES = ["i", "j", "k"];
const STRICT_FRAC_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:\/[+-]?(?:\d+\.?\d*|\.\d+))?$/;

const Core = {
    Frac,
    toFracSafe,
    parseNumericInput,
    formatNumberWithCommas,
    simplifySqrtFrac,
    formatMixedFracHtml,
    parseVectorNotation,
    parseLinearVarExpr,
    escapeHtml,
    clearElement,
    renderStepCardHtml,
    renderSubphaseGroupHtml,
    renderAcademicStructureHtml,
    render3DCartesianSvg
};

function getCore() {
    return Core;
}

function parseStrictFrac(raw) {
    const { Frac, toFracSafe } = getCore();
    if (raw instanceof Frac) return new Frac(raw.n, raw.d);
    const s = String(raw ?? "")
        .trim()
        .replace(/,/g, ".")
        .replace(/[−–—]/g, "-");
    if (!s) return new Frac(0, 1);
    if (!STRICT_FRAC_RE.test(s)) return null;
    if (s.includes("/")) {
        const parts = s.split("/");
        if (parts.length !== 2 || Number(parts[1]) === 0) return null;
    }
    return toFracSafe(s);
}

function toFracVector(rawVec) {
    return rawVec.map((v) => parseStrictFrac(v));
}

function fracToNumber(f) {
    return f.n / f.d;
}

function formatSignedTerm(f, symbolHtml, isFirst) {
    if (f.isZero()) return "";
    const isNeg = f.isNegative();
    const absF = isNeg ? new (getCore().Frac)(-f.n, f.d) : f;
    const magHtml = absF.isOne() ? "" : absF.toMathDisplayHtml();
    if (isFirst) {
        return `${isNeg ? "−" : ""}${magHtml}${symbolHtml}`;
    }
    return `${isNeg ? " − " : " + "}${magHtml}${symbolHtml}`;
}

/**
 * Format vektor sebagai Basis Satuan (3i − 2j + 7k)
 */
function renderBasisHtml(vec) {
    const parts = [];
    vec.forEach((comp, idx) => {
        if (!comp.isZero()) {
            const term = formatSignedTerm(comp, `<strong>${BASIS_NAMES[idx]}</strong>`, parts.length === 0);
            parts.push(term);
        }
    });
    if (parts.length === 0) return "<span>0</span>";
    return `<span class="vec-basis-expr">${parts.join("")}</span>`;
}

/**
 * Format vektor sebagai Vektor Baris: (3, −2, 7)
 */
function renderRowVectorHtml(vec) {
    const items = vec.map((c) => c.toMathDisplayHtml()).join('<span class="vec-comma">, </span>');
    return `<span class="vec-row-expr">(${items})</span>`;
}

/**
 * Format vektor sebagai Vektor Kolom dengan tanda kurung lengkung vertikal
 */
function renderColumnVectorHtml(vec, label = "", rowsExprHtml = null) {
    const rowsHtml = (rowsExprHtml || vec.map((c) => c.toMathDisplayHtml()))
        .map((cellHtml) => `<tr><td class="vec-col-cell">${cellHtml}</td></tr>`)
        .join("");
    const labelHtml = label ? `<span class="vec-label">${label} = </span>` : "";
    return `
  <div class="vec-col-wrapper">
    ${labelHtml}
    <div class="vec-paren-box">
      <table class="vec-col-table">
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>
`;
}

/**
 * Kartu ringkasan 3 notasi penulisan vektor (Kolom, Baris, i/j/k)
 */
function renderThreeNotationsHtml(vec, symbolName = "r") {
    const { escapeHtml } = getCore();
    const safeName = escapeHtml(symbolName);
    return `
  <div class="vec-notations-grid">
    <div class="vec-notation-item">
      <span class="vec-notation-tag">1. Vektor Kolom</span>
      <div class="vec-notation-val">${renderColumnVectorHtml(vec, safeName)}</div>
    </div>
    <div class="vec-notation-item">
      <span class="vec-notation-tag">2. Vektor Baris</span>
      <div class="vec-notation-val">${safeName} = ${renderRowVectorHtml(vec)}</div>
    </div>
    <div class="vec-notation-item">
      <span class="vec-notation-tag">3. Notasi Basis (i, j${vec.length === 3 ? ", k" : ""})</span>
      <div class="vec-notation-val">${safeName} = ${renderBasisHtml(vec)}</div>
    </div>
  </div>
`;
}

/**
 * Menghitung magnitudo eksak dari Frac[]
 */
function computeMagnitude(vec) {
    const { Frac, simplifySqrtFrac } = getCore();
    let sumSq = new Frac(0, 1);
    const sqTerms = [];
    const sqVals = [];

    vec.forEach((c) => {
        const sq = c.mul(c);
        sumSq = sumSq.add(sq);
        const cHtml = c.isNegative() || c.d > 1 ? `(${c.toMathDisplayHtml()})` : c.toMathDisplayHtml();
        sqTerms.push(`${cHtml}²`);
        sqVals.push(sq.toMathDisplayHtml());
    });

    const simplified = simplifySqrtFrac(sumSq);
    return {
        vec,
        sumSq,
        sqTerms,
        sqVals,
        simplified
    };
}

/**
 * Operasi Vektor Dasar / Kombinasi Linear: k1*u ± k2*v
 */
function computeVectorLinearOp(rawU, rawV, scalarU = "1", scalarV = "1", op = "add") {
    const u = toFracVector(rawU);
    const v = toFracVector(rawV);
    const k1 = parseStrictFrac(scalarU);
    const k2 = parseStrictFrac(scalarV);

    if (u.some((c) => c === null) || v.some((c) => c === null) || k1 === null || k2 === null) {
        return {
            success: false,
            error: "Pastikan seluruh komponen vektor dan pengali skalar berupa angka atau pecahan valid (contoh: 3, -2, 0.5, 1/2)."
        };
    }

    const isSub = op === "sub";
    const opSign = isSub ? "−" : "+";
    const scaledU = u.map((c) => k1.mul(c));
    const scaledV = v.map((c) => k2.mul(c));
    const result = scaledU.map((c, idx) => (isSub ? c.sub(scaledV[idx]) : c.add(scaledV[idx])));

    const hasCustomScalar = !(k1.isOne() && k2.isOne());
    const termU = k1.isOne() ? "u" : `${k1.toString()}u`;
    const termV = k2.isOne() ? "v" : `${k2.toString()}v`;
    const exprTitle = `${termU} ${opSign} ${termV}`;

    const combinedRowHtml = scaledU.map((su, idx) => {
        const sv = scaledV[idx];
        const svDisplay = sv.isNegative() ? `(${sv.toMathDisplayHtml()})` : sv.toMathDisplayHtml();
        return `${su.toMathDisplayHtml()} ${opSign} ${svDisplay}`;
    });

    const spaceTag = u.length === 2 ? "R²" : "R³";
    const steps = [];

    if (hasCustomScalar) {
        steps.push({
            badge: "Perkalian Skalar",
            title: "Kalikan Masing-Masing Vektor dengan Skalar",
            desc: "Kalikan skalar pengali dengan setiap komponen pada sumbu x, y" + (u.length === 3 ? ", dan z:" : ":"),
            bodyHtml: `
      <div class="vec-step-stack">
        <div class="vec-step-math-row">
          <span class="vec-op-chip">${k1.toMathDisplayHtml()}·u = ${k1.toMathDisplayHtml()}</span>
          ${renderColumnVectorHtml(u)}
          <span class="vec-eq-sign">=</span>
          ${renderColumnVectorHtml(scaledU)}
        </div>
        <div class="vec-step-math-row">
          <span class="vec-op-chip">${k2.toMathDisplayHtml()}·v = ${k2.toMathDisplayHtml()}</span>
          ${renderColumnVectorHtml(v)}
          <span class="vec-eq-sign">=</span>
          ${renderColumnVectorHtml(scaledV)}
        </div>
      </div>
    `
        });
    }

    steps.push({
        badge: isSub ? "Selisih Komponen" : "Jumlah Komponen",
        title: `Operasikan Komponen Seletak (${exprTitle})`,
        desc: isSub
            ? "Kurangkan setiap komponen yang bersesuaian (a − b = a + (−b)):"
            : "Jumlahkan setiap komponen yang bersesuaian per sumbu koordinat:",
        bodyHtml: `
    <div class="vec-step-math-row">
      ${renderColumnVectorHtml(scaledU, termU)}
      <span class="vec-op-sign">${opSign}</span>
      ${renderColumnVectorHtml(scaledV, termV)}
      <span class="vec-eq-sign">=</span>
      ${renderColumnVectorHtml(result, "", combinedRowHtml)}
      <span class="vec-eq-sign">=</span>
      ${renderColumnVectorHtml(result)}
    </div>
  `
    });

    steps.push({
        badge: "Notasi Vektor",
        title: "Representasi 3 Notasi Vektor Hasil",
        desc: `Vektor hasil r = ${exprTitle} dapat ditulis dalam 3 notasi penulisan yang setara:`,
        bodyHtml: renderThreeNotationsHtml(result, "r")
    });

    const plotData =
        u.length === 2
            ? {
                  mode: "ops",
                  vectors: [
                      { label: k1.isOne() ? "u" : termU, x: fracToNumber(scaledU[0]), y: fracToNumber(scaledU[1]), color: "#2563eb" },
                      {
                          label: k2.isOne() ? (isSub ? "-v" : "v") : `${isSub ? "-" : ""}${termV}`,
                          x: (isSub ? -1 : 1) * fracToNumber(scaledV[0]),
                          y: (isSub ? -1 : 1) * fracToNumber(scaledV[1]),
                          color: "#d97706",
                          from: { x: fracToNumber(scaledU[0]), y: fracToNumber(scaledU[1]) }
                      },
                      { label: "r", x: fracToNumber(result[0]), y: fracToNumber(result[1]), color: "#059669", isResult: true }
                  ]
              }
            : null;

    return {
        success: true,
        diketahuiRawHtml: `
    <div class="vec-step-math-row">
      ${renderColumnVectorHtml(u, "u")}
      <span class="vec-step-sep">dan</span>
      ${renderColumnVectorHtml(v, "v")}
      <span class="vec-step-sep">di <strong>${spaceTag}</strong></span>
    </div>
    ${hasCustomScalar ? `<div class="vec-formula-line">Skalar pengali: <strong>k₁ = ${k1.toMathDisplayHtml()}</strong> dan <strong>k₂ = ${k2.toMathDisplayHtml()}</strong>.</div>` : ""}
  `,
        ditanyaLines: [
            `Tentukan vektor hasil <strong>r = ${exprTitle}</strong> dalam bentuk vektor kolom, baris, dan basis satuan.`
        ],
        kesimpulanLines: [
            `Jadi, hasil dari <strong>${exprTitle}</strong> adalah <span class="vec-formula-highlight">${renderRowVectorHtml(result)}</span> atau <strong>${renderBasisHtml(result)}</strong>.`
        ],
        summaryTitle: `Hasil ${exprTitle}`,
        summaryValueHtml: `${renderRowVectorHtml(result)} <span class="vec-summary-sub">atau ${renderBasisHtml(result)}</span>`,
        steps,
        plotData
    };
}

/**
 * Besar / Panjang Vektor |v|
 */
function computeVectorMagnitudeMode(rawV) {
    const v = toFracVector(rawV);
    if (v.some((c) => c === null)) {
        return { success: false, error: "Pastikan seluruh komponen vektor berupa angka atau pecahan valid." };
    }

    const mag = computeMagnitude(v);
    const formulaVars = v.length === 2 ? "v<sub>x</sub>² + v<sub>y</sub>²" : "v<sub>x</sub>² + v<sub>y</sub>² + v<sub>z</sub>²";
    const { simplified } = mag;
    const decBadge = !simplified.isExactRational ? ` <span class="vec-dec-hint">(≈ ${simplified.decimal.toFixed(4)})</span>` : "";

    const steps = [
        {
            badge: "Rumus",
            title: "Gunakan Rumus Panjang Vektor (Teorema Pythagoras)",
            desc: "Panjang vektor dihitung dari akar kuadrat jumlah kuadrat semua komponennya:",
            bodyHtml: `<div class="vec-formula-line">|v| = √(${formulaVars})</div>`
        },
        {
            badge: "Substitusi",
            title: "Masukkan Nilai Komponen & Kuadratkan",
            desc: "Substitusi nilai komponen ke dalam akar lalu hitung kuadrat tiap suku:",
            bodyHtml: `
      <div class="vec-step-stack">
        <div class="vec-formula-line">|v| = √(${mag.sqTerms.join(" + ")})</div>
        <div class="vec-formula-line">|v| = √(${mag.sqVals.join(" + ")})</div>
        <div class="vec-formula-line">|v| = √(${mag.sumSq.toMathDisplayHtml()})</div>
      </div>
    `
        },
        {
            badge: "Sederhanakan",
            title: "Penyederhanaan Bentuk Akar",
            desc: simplified.isExactRational
                ? "Nilai di dalam akar merupakan kuadrat sempurna:"
                : "Sederhanakan bentuk akar dan tampilkan pendekatan desimalnya:",
            bodyHtml: `
      <div class="vec-formula-line vec-formula-highlight">
        |v| = <strong>${simplified.html}</strong>${decBadge}
      </div>
    `
        }
    ];

    const plotData =
        v.length === 2
            ? {
                  mode: "single",
                  vectors: [{ label: "v", x: fracToNumber(v[0]), y: fracToNumber(v[1]), color: "#2563eb", isResult: true }]
              }
            : null;

    return {
        success: true,
        diketahuiRawHtml: `
    <div class="vec-step-math-row">
      ${renderColumnVectorHtml(v, "v")}
      <span class="vec-eq-sign">⇔</span>
      <span>v = ${renderRowVectorHtml(v)} = ${renderBasisHtml(v)} (${v.length === 2 ? "R²" : "R³"})</span>
    </div>
  `,
        ditanyaLines: [`Tentukan besar / panjang vektor <strong>|v|</strong> dalam bentuk akar eksak paling sederhana.`],
        kesimpulanLines: [
            `Jadi, panjang vektor v = ${renderRowVectorHtml(v)} adalah <span class="vec-formula-highlight">|v| = ${simplified.html}</span>${decBadge}.`
        ],
        summaryTitle: "Besar / Panjang Vektor |v|",
        summaryValueHtml: `<strong>|v| = ${simplified.html}</strong>${!simplified.isExactRational ? ` <span class="vec-summary-sub">(≈ ${simplified.decimal.toFixed(4)})</span>` : ""}`,
        steps,
        plotData
    };
}

/**
 * Vektor Antar Dua Titik P1 -> P2
 */
function computeTwoPointsVector(rawP1, rawP2) {
    const p1 = toFracVector(rawP1);
    const p2 = toFracVector(rawP2);
    if (p1.some((c) => c === null) || p2.some((c) => c === null)) {
        return { success: false, error: "Pastikan seluruh koordinat titik P₁ dan P₂ valid." };
    }

    const result = p2.map((c, idx) => c.sub(p1[idx]));
    const diffRowsHtml = p2.map((c2, idx) => {
        const c1 = p1[idx];
        const c1Display = c1.isNegative() ? `(${c1.toMathDisplayHtml()})` : c1.toMathDisplayHtml();
        return `${c2.toMathDisplayHtml()} − ${c1Display}`;
    });

    const steps = [
        {
            badge: "Rumus",
            title: "Rumus Vektor Posisi P₁P₂",
            desc: "Vektor yang berarah dari titik P₁ menuju titik P₂ dihitung dengan selisih koordinat akhir dikurangi koordinat awal:",
            bodyHtml: `<div class="vec-formula-line">P₁P₂ = OP₂ − OP₁</div>`
        },
        {
            badge: "Perhitungan",
            title: "Kurangkan Komponen P₂ dengan P₁",
            desc: "Substitusi setiap komponen koordinat:",
            bodyHtml: `
      <div class="vec-step-math-row">
        ${renderColumnVectorHtml(p2, "P₁P₂")}
        <span class="vec-op-sign">−</span>
        ${renderColumnVectorHtml(p1)}
        <span class="vec-eq-sign">=</span>
        ${renderColumnVectorHtml(result, "", diffRowsHtml)}
        <span class="vec-eq-sign">=</span>
        ${renderColumnVectorHtml(result)}
      </div>
    `
        },
        {
            badge: "Notasi Vektor",
            title: "Representasi 3 Notasi Vektor P₁P₂",
            desc: "Hasil vektor yang berarah dari titik P₁ menuju titik P₂:",
            bodyHtml: renderThreeNotationsHtml(result, "P₁P₂")
        }
    ];

    const plotData =
        p1.length === 2
            ? {
                  mode: "two_points",
                  points: [
                      { label: "P₁", x: fracToNumber(p1[0]), y: fracToNumber(p1[1]), color: "#64748b" },
                      { label: "P₂", x: fracToNumber(p2[0]), y: fracToNumber(p2[1]), color: "#059669" }
                  ],
                  vectors: [
                      {
                          label: "P₁P₂",
                          from: { x: fracToNumber(p1[0]), y: fracToNumber(p1[1]) },
                          x: fracToNumber(result[0]),
                          y: fracToNumber(result[1]),
                          color: "#2563eb",
                          isResult: true
                      }
                  ]
              }
            : null;

    return {
        success: true,
        diketahuiRawHtml: `
    <div class="vec-step-math-row">
      ${renderColumnVectorHtml(p1, "OP₁")}
      <span class="vec-step-sep">dan</span>
      ${renderColumnVectorHtml(p2, "OP₂")}
      <span class="vec-step-sep">(${p1.length === 2 ? "R²" : "R³"})</span>
    </div>
  `,
        ditanyaLines: [
            `Tentukan vektor berarah <strong>P₁P₂</strong> dari titik pangkal P₁ menuju titik ujung P₂.`
        ],
        kesimpulanLines: [
            `Jadi, vektor dari P₁ ke P₂ adalah <span class="vec-formula-highlight">P₁P₂ = ${renderRowVectorHtml(result)}</span> atau <strong>${renderBasisHtml(result)}</strong>.`
        ],
        summaryTitle: "Vektor P₁P₂",
        summaryValueHtml: `${renderRowVectorHtml(result)} <span class="vec-summary-sub">atau ${renderBasisHtml(result)}</span>`,
        steps,
        plotData
    };
}

/**
 * Kesamaan Dua Vektor (p = q), misal: p = (11 - a, 5 - b), q = (a + 5, b - 8)
 */
function computeVectorEquality(rawLeftExprs, rawRightExprs, targetExprRaw = "") {
    const { Frac, parseLinearVarExpr, formatMixedFracHtml, escapeHtml } = getCore();
    const dim = rawLeftExprs.length;

    const leftParsed = rawLeftExprs.map((s) => parseLinearVarExpr(s));
    const rightParsed = rawRightExprs.map((s) => parseLinearVarExpr(s));

    if (leftParsed.some((p) => p === null) || rightParsed.some((p) => p === null)) {
        return {
            success: false,
            error: "Format komponen kesamaan vektor belum valid. Gunakan ekspresi seperti '11 - a', 'a + 5', '2b - 3', atau angka."
        };
    }

    const solvedVars = {};
    const stepLines = [];

    for (let i = 0; i < dim; i++) {
        const L = leftParsed[i];
        const R = rightParsed[i];
        const varName = L.varName || R.varName;

        if (L.varName && R.varName && L.varName !== R.varName) {
            return {
                success: false,
                error: `Baris ke-${i + 1} memiliki dua variabel berbeda (${L.varName} dan ${R.varName}). Gunakan satu variabel yang sama pada setiap baris yang bersesuaian.`
            };
        }

        if (!varName) {
            if (L.constant.n !== R.constant.n || L.constant.d !== R.constant.d) {
                return {
                    success: false,
                    error: `Kontradiksi pada baris ke-${i + 1}: ${L.constant.toString()} ≠ ${R.constant.toString()}, sehingga p = q tidak terpenuhi.`
                };
            }
            stepLines.push({
                row: i + 1,
                leftRaw: rawLeftExprs[i],
                rightRaw: rawRightExprs[i],
                varName: null,
                isIdentity: true
            });
            continue;
        }

        // (L.coef - R.coef) * var = R.constant - L.constant
        const netCoef = L.coef.sub(R.coef);
        const netConst = R.constant.sub(L.constant);

        if (netCoef.isZero()) {
            return {
                success: false,
                error: `Variabel '${varName}' saling menghilangkan pada baris ke-${i + 1} sehingga tidak memiliki solusi tunggal.`
            };
        }

        const solFrac = netConst.div(netCoef);
        if (solvedVars[varName] && (solvedVars[varName].n !== solFrac.n || solvedVars[varName].d !== solFrac.d)) {
            return {
                success: false,
                error: `Nilai variabel '${varName}' tidak konsisten antar baris.`
            };
        }
        solvedVars[varName] = solFrac;

        stepLines.push({
            row: i + 1,
            leftRaw: rawLeftExprs[i].trim(),
            rightRaw: rawRightExprs[i].trim(),
            varName,
            netCoef,
            netConst,
            solFrac,
            mixedHtml: formatMixedFracHtml(solFrac)
        });
    }

    // Evaluasi ekspresi target (misal "a + b") bila diisi
    let targetResult = null;
    const trimmedTarget = (targetExprRaw || "").trim();
    if (trimmedTarget) {
        const compact = trimmedTarget.replace(/[−–—]/g, "-").replace(/,/g, ".").replace(/\s+/g, "");
        const tokens = compact.match(/[+-]?[^+-]+/g);
        if (tokens && tokens.length > 0) {
            let total = new Frac(0, 1);
            let ok = true;
            const substParts = [];
            for (const tok of tokens) {
                const m = tok.match(/^([+-]?(?:\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)?)([a-zA-Z])?$/);
                if (!m) {
                    ok = false;
                    break;
                }
                const rawNum = m[1];
                const vName = m[2] || null;
                if (vName) {
                    if (!solvedVars[vName]) {
                        ok = false;
                        break;
                    }
                    const cFrac =
                        rawNum === "" || rawNum === "+" ? new Frac(1, 1) : rawNum === "-" ? new Frac(-1, 1) : parseStrictFrac(rawNum);
                    if (!cFrac) {
                        ok = false;
                        break;
                    }
                    const termVal = cFrac.mul(solvedVars[vName]);
                    total = total.add(termVal);
                    const signPrefix = substParts.length === 0 ? (cFrac.isNegative() ? "−" : "") : cFrac.isNegative() ? " − " : " + ";
                    const absC = cFrac.isNegative() ? new Frac(-cFrac.n, cFrac.d) : cFrac;
                    const cPrefix = absC.isOne() ? "" : `${absC.toMathDisplayHtml()}·`;
                    substParts.push(`${signPrefix}${cPrefix}(${solvedVars[vName].toMathDisplayHtml()})`);
                } else {
                    const cFrac = parseStrictFrac(rawNum);
                    if (!cFrac) {
                        ok = false;
                        break;
                    }
                    total = total.add(cFrac);
                    const signPrefix = substParts.length === 0 ? (cFrac.isNegative() ? "−" : "") : cFrac.isNegative() ? " − " : " + ";
                    const absC = cFrac.isNegative() ? new Frac(-cFrac.n, cFrac.d) : cFrac;
                    substParts.push(`${signPrefix}${absC.toMathDisplayHtml()}`);
                }
            }
            if (ok) {
                targetResult = {
                    expr: trimmedTarget,
                    substHtml: substParts.join(""),
                    value: total,
                    mixedHtml: formatMixedFracHtml(total)
                };
            }
        }
    }

    const pColRows = rawLeftExprs.map((s) => `<span>${escapeHtml(s.trim())}</span>`);
    const qColRows = rawRightExprs.map((s) => `<span>${escapeHtml(s.trim())}</span>`);

    const steps = [
        {
            badge: "Selesaikan Baris",
            title: "Samakan & Isolasi Variabel Tiap Komponen",
            desc: "Selesaikan persamaan linear satu variabel untuk masing-masing baris secara berurutan:",
            bodyHtml: `
      <div class="vec-step-stack">
        ${stepLines
            .map((st) => {
                if (st.isIdentity) {
                    return `<div class="vec-eq-step-card"><span class="vec-eq-row-tag">Baris ${st.row}:</span> ${escapeHtml(st.leftRaw)} = ${escapeHtml(st.rightRaw)} (Identitas terpenuhi)</div>`;
                }
                const coefDisplay = st.netCoef.isOne()
                    ? ""
                    : st.netCoef.n === -1 && st.netCoef.d === 1
                      ? "−"
                      : st.netCoef.toMathDisplayHtml();
                const mixedSuffix = st.mixedHtml ? ` <span class="vec-eq-sign">=</span> ${st.mixedHtml}` : "";
                return `
            <div class="vec-eq-step-card">
              <div class="vec-eq-row-tag">Baris ${st.row} (Mencari ${escapeHtml(st.varName)}):</div>
              <div class="vec-eq-flow">
                <span>${escapeHtml(st.leftRaw)} = ${escapeHtml(st.rightRaw)}</span>
                <span class="vec-arrow-txt">⇒</span>
                <span>${coefDisplay}${escapeHtml(st.varName)} = ${st.netConst.toMathDisplayHtml()}</span>
                <span class="vec-arrow-txt">⇒</span>
                <strong>${escapeHtml(st.varName)} = ${st.solFrac.toMathDisplayHtml()}</strong>${mixedSuffix}
              </div>
            </div>
          `;
            })
            .join("")}
      </div>
    `
        }
    ];

    if (targetResult) {
        const mixedPart = targetResult.mixedHtml ? ` = <strong>${targetResult.mixedHtml}</strong>` : "";
        steps.push({
            badge: "Substitusi Target",
            title: `Hitung Nilai ${targetResult.expr}`,
            desc: "Substitusi nilai variabel yang telah diperoleh ke dalam pertanyaan soal:",
            bodyHtml: `
      <div class="vec-formula-line vec-formula-highlight">
        ${escapeHtml(targetResult.expr)} = ${targetResult.substHtml} = <strong>${targetResult.value.toMathDisplayHtml()}</strong>${mixedPart}
      </div>
    `
        });
    }

    const varSummaryHtml = Object.entries(solvedVars)
        .map(([k, val]) => {
            const mixed = formatMixedFracHtml(val);
            return `<span class="vec-var-pill">${escapeHtml(k)} = ${val.toMathDisplayHtml()}${mixed ? ` (${mixed})` : ""}</span>`;
        })
        .join(" ");

    const varPlainSummary = Object.entries(solvedVars)
        .map(([k, val]) => `${escapeHtml(k)} = <strong>${val.toMathDisplayHtml()}</strong>`)
        .join(", ");

    const summaryHtml = targetResult
        ? `${varSummaryHtml} <span class="vec-summary-arrow">⇒</span> <strong>${escapeHtml(targetResult.expr)} = ${targetResult.mixedHtml || targetResult.value.toMathDisplayHtml()}</strong>`
        : varSummaryHtml;

    return {
        success: true,
        diketahuiRawHtml: `
    <div class="vec-step-math-row">
      ${renderColumnVectorHtml([], "p", pColRows)}
      <span class="vec-eq-sign">=</span>
      ${renderColumnVectorHtml([], "q", qColRows)}
    </div>
  `,
        ditanyaLines: [
            `Tentukan nilai variabel yang memenuhi kesamaan vektor <strong>p = q</strong>${targetResult ? `, lalu hitung nilai <strong>${escapeHtml(targetResult.expr)}</strong>` : ""}.`
        ],
        kesimpulanLines: targetResult
            ? [
                  `Dari kesamaan vektor p = q, diperoleh ${varPlainSummary}.`,
                  `Jadi, nilai <span class="vec-formula-highlight">${escapeHtml(targetResult.expr)} = ${targetResult.mixedHtml || targetResult.value.toMathDisplayHtml()}</span>.`
              ]
            : [`Jadi, dari kesamaan vektor p = q diperoleh <span class="vec-formula-highlight">${varPlainSummary}</span>.`],
        summaryTitle: "Solusi Kesamaan Vektor",
        summaryValueHtml: summaryHtml,
        steps,
        plotData: null
    };
}

/**
 * Soal Cerita Perpindahan Berantai (Kurir, Pengendara Motor, Drone, Robot)
 */
function computeDisplacementStory(rawStart, rawStepsList, options = {}) {
    const includeMag = options.includeMag !== false;
    const { Frac, escapeHtml } = getCore();
    const startVec = toFracVector(rawStart);
    if (startVec.some((c) => c === null)) {
        return { success: false, error: "Koordinat posisi awal tidak valid." };
    }
    if (!Array.isArray(rawStepsList) || rawStepsList.length === 0) {
        return { success: false, error: "Tambahkan minimal 1 langkah perpindahan terlebih dahulu." };
    }

    const parsedSteps = [];
    let totalDisp = [new Frac(0, 1), new Frac(0, 1)];
    let curPos = [new Frac(startVec[0].n, startVec[0].d), new Frac(startVec[1].n, startVec[1].d)];
    const plotVectors = [];

    for (let i = 0; i < rawStepsList.length; i++) {
        const item = rawStepsList[i];
        const k = parseStrictFrac(item.scale ?? "1");
        if (k === null) {
            return { success: false, error: `Pengali/jarak pada langkah ${i + 1} tidak valid.` };
        }

        let baseVec = null;
        let descText = "";
        if (item.kind === "custom") {
            const dx = parseStrictFrac(item.dx);
            const dy = parseStrictFrac(item.dy);
            if (dx === null || dy === null) {
                return { success: false, error: `Komponen vektor pada langkah ${i + 1} tidak valid.` };
            }
            baseVec = [dx, dy];
            descText = k.isOne()
                ? `Perpindahan vektor (${dx.toString()}, ${dy.toString()})`
                : `${k.toString()} × vektor (${dx.toString()}, ${dy.toString()})`;
        } else {
            const dirMap = {
                east: { vec: [new Frac(1, 1), new Frac(0, 1)], label: "ke Timur (+x)" },
                west: { vec: [new Frac(-1, 1), new Frac(0, 1)], label: "ke Barat (−x)" },
                north: { vec: [new Frac(0, 1), new Frac(1, 1)], label: "ke Utara (+y)" },
                south: { vec: [new Frac(0, 1), new Frac(-1, 1)], label: "ke Selatan (−y)" }
            };
            const info = dirMap[item.dir] || dirMap.east;
            baseVec = info.vec;
            descText = `Bergerak ${k.toString()} satuan ${info.label}`;
        }

        const stepVec = [k.mul(baseVec[0]), k.mul(baseVec[1])];
        totalDisp = [totalDisp[0].add(stepVec[0]), totalDisp[1].add(stepVec[1])];

        const prevPos = { x: fracToNumber(curPos[0]), y: fracToNumber(curPos[1]) };
        curPos = [curPos[0].add(stepVec[0]), curPos[1].add(stepVec[1])];

        plotVectors.push({
            label: `v${i + 1}`,
            from: prevPos,
            x: fracToNumber(stepVec[0]),
            y: fracToNumber(stepVec[1]),
            color: i % 2 === 0 ? "#2563eb" : "#d97706"
        });

        parsedSteps.push({
            idx: i + 1,
            descText,
            k,
            baseVec,
            stepVec
        });
    }

    const finalPos = [startVec[0].add(totalDisp[0]), startVec[1].add(totalDisp[1])];
    const hasNonZeroStart = !startVec[0].isZero() || !startVec[1].isZero();
    const magDisp = computeMagnitude(totalDisp);

    if (hasNonZeroStart) {
        plotVectors.push({
            label: "Akhir",
            from: { x: 0, y: 0 },
            x: fracToNumber(finalPos[0]),
            y: fracToNumber(finalPos[1]),
            color: "#059669",
            isResult: true
        });
    } else {
        plotVectors.push({
            label: "Total",
            from: { x: 0, y: 0 },
            x: fracToNumber(totalDisp[0]),
            y: fracToNumber(totalDisp[1]),
            color: "#059669",
            isResult: true
        });
    }

    const sumRowHtml = [
        parsedSteps
            .map((s) => (s.stepVec[0].isNegative() ? `(${s.stepVec[0].toMathDisplayHtml()})` : s.stepVec[0].toMathDisplayHtml()))
            .join(" + "),
        parsedSteps
            .map((s) => (s.stepVec[1].isNegative() ? `(${s.stepVec[1].toMathDisplayHtml()})` : s.stepVec[1].toMathDisplayHtml()))
            .join(" + ")
    ];

    const activeVec = hasNonZeroStart ? finalPos : totalDisp;
    const finalStepTitle = hasNonZeroStart
        ? includeMag
            ? "Posisi Akhir & Besar Perpindahan"
            : "Posisi Akhir"
        : includeMag
          ? "Vektor Perpindahan Total & Besarnya"
          : "Vektor Perpindahan Total";
    const finalStepDesc = includeMag
        ? "Ringkasan vektor hasil dalam 3 notasi serta jarak tempuh lurus (magnitudo perpindahan):"
        : "Ringkasan vektor hasil dalam 3 notasi penulisan (kolom, baris, dan basis satuan):";
    const magBlockHtml = includeMag
        ? `
      <div class="vec-mag-inline-box">
        <span>Besar Perpindahan Total |Δr|:</span>
        <strong>|Δr| = ${magDisp.simplified.html}</strong>
        ${!magDisp.simplified.isExactRational ? `<span class="vec-dec-hint">(≈ ${magDisp.simplified.decimal.toFixed(4)})</span>` : ""}
      </div>`
        : "";

    const steps = [
        {
            badge: "Model Vektor",
            title: "Terjemahkan Cerita ke Vektor Kolom",
            desc: "Konversi arah mata angin (Timur = +x, Barat = −x, Utara = +y, Selatan = −y) atau vektor perpindahan menjadi vektor kolom:",
            bodyHtml: `
      <div class="vec-step-stack">
        ${hasNonZeroStart ? `<div class="vec-step-math-row"><span class="vec-op-chip">Posisi Awal</span>${renderColumnVectorHtml(startVec, "P₀")}</div>` : ""}
        ${parsedSteps
            .map(
                (s) => `
          <div class="vec-step-math-row">
            <span class="vec-op-chip">Langkah ${s.idx}</span>
            <span>${escapeHtml(s.descText)}</span>
            <span class="vec-arrow-txt">⇒</span>
            ${renderColumnVectorHtml(s.stepVec, `v${s.idx}`)}
          </div>
        `
            )
            .join("")}
      </div>
    `
        },
        {
            badge: "Operasi Matriks",
            title: hasNonZeroStart ? "Hitung Posisi Akhir (P₀ + Total Perpindahan)" : "Jumlahkan Seluruh Vektor Perpindahan",
            desc: "Operasikan komponen horizontal (x) dan vertikal (y) secara berurutan:",
            bodyHtml: `
      <div class="vec-step-math-row">
        ${hasNonZeroStart ? `${renderColumnVectorHtml(startVec, "P₀")}<span class="vec-op-sign">+</span>` : ""}
        ${parsedSteps.map((s) => renderColumnVectorHtml(s.stepVec, `v${s.idx}`)).join('<span class="vec-op-sign">+</span>')}
        <span class="vec-eq-sign">=</span>
        ${hasNonZeroStart ? "" : `${renderColumnVectorHtml(totalDisp, "", sumRowHtml)}<span class="vec-eq-sign">=</span>`}
        ${renderColumnVectorHtml(activeVec)}
      </div>
    `
        },
        {
            badge: "Hasil Akhir",
            title: finalStepTitle,
            desc: finalStepDesc,
            bodyHtml: `
      ${renderThreeNotationsHtml(activeVec, hasNonZeroStart ? "P_akhir" : "R")}
      ${magBlockHtml}
    `
        }
    ];

    return {
        success: true,
        diketahuiLines: [
            `Posisi awal: <strong>P₀ = ${renderRowVectorHtml(startVec)}</strong>`,
            ...parsedSteps.map((s) => `Langkah perpindahan ${s.idx}: <strong>${escapeHtml(s.descText)}</strong>`)
        ],
        ditanyaLines: [
            hasNonZeroStart
                ? includeMag
                    ? `Tentukan <strong>posisi akhir</strong> beserta <strong>besar perpindahan total |Δr|</strong> setelah seluruh langkah perpindahan.`
                    : `Tentukan <strong>posisi akhir</strong> setelah seluruh langkah perpindahan.`
                : includeMag
                  ? `Tentukan <strong>vektor perpindahan total</strong> beserta <strong>jarak tempuh lurus |Δr|</strong>.`
                  : `Tentukan <strong>vektor perpindahan total</strong> menggunakan operasi vektor / matriks.`
        ],
        kesimpulanLines: [
            includeMag
                ? `Jadi, ${hasNonZeroStart ? "posisi akhir" : "vektor perpindahan total"} adalah <strong>${renderRowVectorHtml(activeVec)}</strong> (${renderBasisHtml(activeVec)}) dengan besar perpindahan <span class="vec-formula-highlight">|Δr| = ${magDisp.simplified.html}</span>.`
                : `Jadi, ${hasNonZeroStart ? "posisi akhir" : "vektor perpindahan total"} adalah <span class="vec-formula-highlight">${renderRowVectorHtml(activeVec)}</span> atau <strong>${renderBasisHtml(activeVec)}</strong>.`
        ],
        summaryTitle: hasNonZeroStart ? "Posisi Akhir" : "Vektor Perpindahan Total",
        summaryValueHtml: includeMag
            ? `${renderRowVectorHtml(activeVec)} <span class="vec-summary-sub">|Δr| = ${magDisp.simplified.text}</span>`
            : `${renderRowVectorHtml(activeVec)} <span class="vec-summary-sub">atau ${renderBasisHtml(activeVec)}</span>`,
        steps,
        plotData: {
            mode: "story",
            startPoint: hasNonZeroStart ? { x: fracToNumber(startVec[0]), y: fracToNumber(startVec[1]) } : null,
            vectors: plotVectors
        }
    };
}

/**
 * Mode 6: Gambar Vektor Dimensi Tiga (R³) pada Sistem Koordinat Kartesius 3D
 */
function computeVector3DPlotMode(rawVectors, customLabels = null) {
    const core = getCore();
    if (!Array.isArray(rawVectors) || rawVectors.length === 0) {
        return { success: false, error: "Masukkan minimal satu vektor di R³." };
    }

    const vectors = rawVectors.map(toFracVector);
    for (let i = 0; i < vectors.length; i++) {
        if (vectors[i].length !== 3 || vectors[i].some((c) => c === null)) {
            return {
                success: false,
                error: `Komponen vektor ke-${i + 1} harus berupa bilangan bulat, desimal, atau pecahan yang valid.`
            };
        }
    }

    const isStdBasis =
        vectors.length === 3 &&
        vectors[0][0].isOne() && vectors[0][1].isZero() && vectors[0][2].isZero() &&
        vectors[1][0].isZero() && vectors[1][1].isOne() && vectors[1][2].isZero() &&
        vectors[2][0].isZero() && vectors[2][1].isZero() && vectors[2][2].isOne();

    const labels =
        customLabels && customLabels.length === vectors.length
            ? customLabels
            : isStdBasis
              ? ["i", "j", "k"]
              : vectors.map((_, idx) => `v${idx + 1}`);

    const palette = ["#2563eb", "#059669", "#d97706"];
    const describeAxisMove = (val, posLabel, negLabel) => {
        if (val.isZero()) return `0 pada sumbu tersebut`;
        const absStr = val.isNegative() ? val.mul(new core.Frac(-1, 1)).toString() : val.toString();
        return `${absStr} satuan ke arah ${val.isNegative() ? negLabel : posLabel}`;
    };

    const steps = vectors.map((vec, idx) => {
        const lbl = labels[idx];
        const [vx, vy, vz] = vec;
        const projXY = `(${vx.toMathDisplayHtml()}, ${vy.toMathDisplayHtml()}, 0)`;
        return {
            badge: "Plot 3D",
            title: `Gambarkan Vektor ${lbl} = (${vec.map((c) => c.toString()).join(", ")})`,
            desc: `Tentukan titik proyeksi di bidang xy terlebih dahulu, lalu naik/turun sejajar sumbu z:`,
            bodyHtml: `
              <div class="vec-formula-line">1. Tentukan komponen: <strong>x = ${vx.toMathDisplayHtml()}</strong> (${describeAxisMove(vx, "+x (depan-kiri)", "−x (belakang-kanan)")}), <strong>y = ${vy.toMathDisplayHtml()}</strong> (${describeAxisMove(vy, "+y (kanan)", "−y (kiri)")}), <strong>z = ${vz.toMathDisplayHtml()}</strong> (${describeAxisMove(vz, "+z (atas)", "−z (bawah)")}).</div>
              <div class="vec-formula-line">2. Tandai proyeksi pada bidang <em>xy</em> di titik <strong>${projXY}</strong>, lalu tarik garis sejajar sumbu <em>z</em> menuju ujung <strong>${renderRowVectorHtml(vec)}</strong>.</div>
              <div class="vec-formula-line">3. Tarik anak panah dari titik asal <strong>O(0, 0, 0)</strong> ke titik <strong>${renderRowVectorHtml(vec)}</strong>.</div>
            `
        };
    });

    const plotItems = vectors.map((vec, idx) => ({
        label: labels[idx],
        coords: vec.map(fracToNumber),
        coordText: `(${vec.map((c) => c.toString()).join(", ")})`,
        color: palette[idx % palette.length]
    }));

    const customPlotHtml =
        typeof core.render3DCartesianSvg === "function"
            ? core.render3DCartesianSvg(plotItems, "Visualisasi Vektor Dimensi Tiga (R³)")
            : "";

    return {
        success: true,
        diketahuiLines: vectors.map((vec, idx) => `Vektor <strong>${labels[idx]}</strong> = <strong>${renderRowVectorHtml(vec)}</strong>`),
        ditanyaLines: [`Gambarkan vektor-vektor dimensi tiga tersebut pada sistem koordinat Kartesius 3D (<strong>R³</strong>).`],
        kesimpulanLines: [
            `Ketiga sumbu (+x, +y, +z) berpotongan di O(0, 0, 0), dan masing-masing vektor digambar dari titik asal menuju koordinat ujungnya sesuai grafik di samping.`
        ],
        summaryTitle: `Grafik Koordinat Kartesius 3D (${vectors.length} Vektor)`,
        summaryValueHtml: vectors.map((vec, idx) => `${labels[idx]} = ${renderRowVectorHtml(vec)}`).join(" &nbsp;|&nbsp; "),
        steps,
        customPlotHtml
    };
}

/**
 * Render Grafik Bidang Koordinat Kartesius 2D (SVG) untuk R²
 */
function renderVector2DPlotSvg(plotData) {
    if (!plotData || !Array.isArray(plotData.vectors) || plotData.vectors.length === 0) return "";
    const { escapeHtml } = getCore();

    const coordsX = [0];
    const coordsY = [0];

    if (plotData.startPoint) {
        coordsX.push(plotData.startPoint.x);
        coordsY.push(plotData.startPoint.y);
    }
    if (Array.isArray(plotData.points)) {
        plotData.points.forEach((pt) => {
            coordsX.push(pt.x);
            coordsY.push(pt.y);
        });
    }
    plotData.vectors.forEach((v) => {
        const fx = v.from ? v.from.x : 0;
        const fy = v.from ? v.from.y : 0;
        coordsX.push(fx, fx + v.x);
        coordsY.push(fy, fy + v.y);
    });

    const minX = Math.min(...coordsX);
    const maxX = Math.max(...coordsX);
    const minY = Math.min(...coordsY);
    const maxY = Math.max(...coordsY);
    const span = Math.max(maxX - minX, maxY - minY, 6);
    const pad = Math.max(1.5, span * 0.22);

    const viewMinX = minX - pad;
    const viewMaxX = maxX + pad;
    const viewMinY = minY - pad;
    const viewMaxY = maxY + pad;

    const W = 440;
    const H = 300;
    const worldW = viewMaxX - viewMinX || 10;
    const worldH = viewMaxY - viewMinY || 10;
    const scale = Math.min((W - 44) / worldW, (H - 44) / worldH);
    const cxWorld = (viewMinX + viewMaxX) / 2;
    const cyWorld = (viewMinY + viewMaxY) / 2;

    const mapX = (x) => W / 2 + (x - cxWorld) * scale;
    const mapY = (y) => H / 2 - (y - cyWorld) * scale;

    const rawStep = Math.max(worldW, worldH) / 7;
    const magPow = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const stepCandidates = [1, 2, 5, 10].map((m) => m * magPow);
    const gridStep = stepCandidates.find((s) => s >= rawStep) || Math.ceil(rawStep);

    let gridLines = "";
    const startGridX = Math.floor((cxWorld - W / (2 * scale)) / gridStep) * gridStep;
    const endGridX = Math.ceil((cxWorld + W / (2 * scale)) / gridStep) * gridStep;
    for (let gx = startGridX; gx <= endGridX + 1e-9; gx += gridStep) {
        const px = mapX(gx);
        if (px >= 10 && px <= W - 10) {
            gridLines += `<line x1="${px.toFixed(1)}" y1="10" x2="${px.toFixed(1)}" y2="${H - 10}" stroke="#e2e8f0" stroke-width="1" />`;
            if (Math.abs(gx) > 1e-6) {
                const labelY = Math.min(Math.max(mapY(0) + 13, 20), H - 12);
                gridLines += `<text x="${px.toFixed(1)}" y="${labelY.toFixed(1)}" font-size="9.5" fill="#64748b" text-anchor="middle">${Number(gx.toFixed(2))}</text>`;
            }
        }
    }

    const startGridY = Math.floor((cyWorld - H / (2 * scale)) / gridStep) * gridStep;
    const endGridY = Math.ceil((cyWorld + H / (2 * scale)) / gridStep) * gridStep;
    for (let gy = startGridY; gy <= endGridY + 1e-9; gy += gridStep) {
        const py = mapY(gy);
        if (py >= 10 && py <= H - 10) {
            gridLines += `<line x1="10" y1="${py.toFixed(1)}" x2="${W - 10}" y2="${py.toFixed(1)}" stroke="#e2e8f0" stroke-width="1" />`;
            if (Math.abs(gy) > 1e-6) {
                const labelX = Math.min(Math.max(mapX(0) - 6, 20), W - 16);
                gridLines += `<text x="${labelX.toFixed(1)}" y="${(py + 3).toFixed(1)}" font-size="9.5" fill="#64748b" text-anchor="end">${Number(gy.toFixed(2))}</text>`;
            }
        }
    }

    const originX = mapX(0);
    const originY = mapY(0);
    const axisHtml = `
  ${originY >= 8 && originY <= H - 8 ? `<line x1="10" y1="${originY.toFixed(1)}" x2="${W - 10}" y2="${originY.toFixed(1)}" stroke="#94a3b8" stroke-width="1.5" />` : ""}
  ${originX >= 8 && originX <= W - 8 ? `<line x1="${originX.toFixed(1)}" y1="10" x2="${originX.toFixed(1)}" y2="${H - 10}" stroke="#94a3b8" stroke-width="1.5" />` : ""}
  <text x="${W - 14}" y="${Math.min(Math.max(originY - 6, 18), H - 14).toFixed(1)}" font-size="11" font-weight="700" fill="#475569" text-anchor="end">X</text>
  <text x="${Math.min(Math.max(originX + 8, 16), W - 20).toFixed(1)}" y="20" font-size="11" font-weight="700" fill="#475569">Y</text>
`;

    const defsHtml = plotData.vectors
        .map(
            (v, i) => `
  <marker id="vec-arrow-${i}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
    <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${v.color}" />
  </marker>
`
        )
        .join("");

    const arrowsHtml = plotData.vectors
        .map((v, i) => {
            const fx = v.from ? v.from.x : 0;
            const fy = v.from ? v.from.y : 0;
            const x1 = mapX(fx);
            const y1 = mapY(fy);
            const x2 = mapX(fx + v.x);
            const y2 = mapY(fy + v.y);
            const isZeroLen = Math.hypot(x2 - x1, y2 - y1) < 2;
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;
            const strokeW = v.isResult ? 2.8 : 2.2;
            const dashAttr = v.from && !v.isResult ? 'stroke-dasharray="5 3"' : "";
            const arrowLine = isZeroLen
                ? `<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4.5" fill="${v.color}" />`
                : `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${v.color}" stroke-width="${strokeW}" ${dashAttr} marker-end="url(#vec-arrow-${i})" />`;

            return `
    ${arrowLine}
    <text x="${(midX + 6).toFixed(1)}" y="${(midY - 6).toFixed(1)}" font-size="11.5" font-weight="800" fill="${v.color}">${escapeHtml(v.label)}</text>
  `;
        })
        .join("");

    const ptsHtml = (plotData.points || [])
        .map(
            (pt) => `
  <circle cx="${mapX(pt.x).toFixed(1)}" cy="${mapY(pt.y).toFixed(1)}" r="4" fill="${pt.color}" />
  <text x="${(mapX(pt.x) + 7).toFixed(1)}" y="${(mapY(pt.y) - 6).toFixed(1)}" font-size="11" font-weight="800" fill="${pt.color}">${escapeHtml(pt.label)} (${pt.x}, ${pt.y})</text>
`
        )
        .join("");

    const legendHtml = plotData.vectors
        .map(
            (v) => `
  <span class="vec-legend-item">
    <span class="vec-legend-dot" style="background:${v.color}"></span>
    <span>${escapeHtml(v.label)} = (${Number(v.x.toFixed(2))}, ${Number(v.y.toFixed(2))})</span>
  </span>
`
        )
        .join("");

    return `
  <div class="vec-plot-card">
    <div class="vec-plot-header">
      <h3 class="vec-plot-title">Visualisasi Bidang Koordinat R²</h3>
      <div class="vec-plot-legend">${legendHtml}</div>
    </div>
    <svg class="vec-plot-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik vektor pada bidang koordinat R2">
      <defs>${defsHtml}</defs>
      <rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="#ffffff" />
      ${gridLines}
      ${axisHtml}
      ${arrowsHtml}
      ${ptsHtml}
    </svg>
  </div>
`;
}

/**
 * Inisialisasi UI Tab Vektor
 */
function init() {
    const root = document.getElementById("section-vector");
    if (!root) return;

    const { escapeHtml } = getCore();

    let currentMode = "ops"; // 'ops' | 'magnitude' | 'two_points' | 'equality' | 'story' | 'plot3d'
    let currentDim = 2; // 2 | 3
    let currentBasicOp = "add"; // 'add' | 'sub'
    let plot3DCount = 3; // 1 | 2 | 3

    const modePills = root.querySelectorAll(".vec-mode-pill");
    const dimPills = root.querySelectorAll(".vec-dim-pill");
    const dimControlRow = document.getElementById("vec-dim-control-row");
    const basicOpRow = document.getElementById("vec-basic-op-row");
    const basicOpPills = root.querySelectorAll(".vec-basic-op-pill");
    const plot3DCountPills = root.querySelectorAll(".vec-3d-count-pill");

    const panelOps = document.getElementById("vec-panel-ops");
    const panelMag = document.getElementById("vec-panel-magnitude");
    const panelPoints = document.getElementById("vec-panel-two-points");
    const panelEquality = document.getElementById("vec-panel-equality");
    const panelStory = document.getElementById("vec-panel-story");
    const panelPlot3D = document.getElementById("vec-panel-plot3d");

    const scalarCheckbox = document.getElementById("vec-use-scalar-checkbox");
    const comboRow = document.getElementById("vec-combo-row");
    const comboKuInput = document.getElementById("vec-combo-ku");
    const comboKvInput = document.getElementById("vec-combo-kv");
    const comboSignDisplay = document.getElementById("vec-combo-sign-display");

    const computeBtn = document.getElementById("vec-btn-compute");
    const errorBox = document.getElementById("vec-error-box");
    const resultArea = document.getElementById("vec-result-area");
    const resultOutput = document.getElementById("vec-result-output");

    // Story builder state
    let storyStepsState = [
        { kind: "dir", dir: "east", scale: "8" },
        { kind: "dir", dir: "north", scale: "6" },
        { kind: "dir", dir: "west", scale: "3" },
        { kind: "dir", dir: "south", scale: "2" }
    ];

    function hideResults() {
        if (errorBox) errorBox.classList.add("hidden");
        if (resultArea) resultArea.classList.add("hidden");
    }

    function showError(msg, title = "Periksa Masukan Vektor") {
        if (resultArea) resultArea.classList.add("hidden");
        if (!errorBox) return;
        const tEl = document.createElement("div");
        tEl.className = "error-title";
        tEl.textContent = title;
        const dEl = document.createElement("div");
        dEl.className = "error-desc";
        dEl.textContent = msg;
        errorBox.replaceChildren(tEl, dEl);
        errorBox.classList.remove("hidden");
        errorBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function createAxisInputs(containerId, prefix, dim, defaults = null) {
        const container = document.getElementById(containerId);
        if (!container) return;
        const nodes = [];
        for (let i = 0; i < dim; i++) {
            const wrap = document.createElement("div");
            wrap.className = "vec-axis-field";

            const inputId = `${containerId}_${i}`;
            const lbl = document.createElement("label");
            lbl.className = "vec-axis-label";
            lbl.htmlFor = inputId;
            lbl.textContent = `${AXES_NAMES[i]} (${BASIS_NAMES[i]})`;

            const inp = document.createElement("input");
            inp.type = "text";
            inp.id = inputId;
            inp.className = "augmented-cell-input vec-comp-input";
            inp.value = defaults && defaults[i] !== undefined ? String(defaults[i]) : "0";
            inp.placeholder = `${prefix}${AXES_NAMES[i]}`;
            inp.autocomplete = "off";
            inp.spellcheck = false;
            inp.setAttribute("aria-label", `Komponen ${AXES_NAMES[i]} untuk ${prefix}`);
            inp.addEventListener("focus", () => inp.select());

            wrap.appendChild(lbl);
            wrap.appendChild(inp);
            nodes.push(wrap);
        }
        container.replaceChildren(...nodes);
    }

    function readAxisInputs(containerId, dim) {
        const vals = [];
        for (let i = 0; i < dim; i++) {
            const inp = document.getElementById(`${containerId}_${i}`);
            vals.push(inp ? inp.value.trim() || "0" : "0");
        }
        return vals;
    }

    function renderEqualityInputs(dim, leftDefaults = null, rightDefaults = null) {
        const container = document.getElementById("vec-equality-rows");
        if (!container) return;
        const rows = [];
        const defL = leftDefaults || (dim === 2 ? ["11 - a", "5 - b"] : ["11 - a", "5 - b", "2c"]);
        const defR = rightDefaults || (dim === 2 ? ["a + 5", "b - 8"] : ["a + 5", "b - 8", "c + 4"]);

        for (let i = 0; i < dim; i++) {
            const row = document.createElement("div");
            row.className = "vec-eq-input-row";

            const badge = document.createElement("span");
            badge.className = "vec-eq-axis-badge";
            badge.textContent = `Baris ${i + 1} (${AXES_NAMES[i]})`;

            const inpL = document.createElement("input");
            inpL.type = "text";
            inpL.id = `vec-eq-left-${i}`;
            inpL.className = "vec-eq-expr-input";
            inpL.value = defL[i] ?? "0";
            inpL.setAttribute("aria-label", `Komponen kiri baris ${i + 1}`);

            const eqSpan = document.createElement("span");
            eqSpan.className = "vec-eq-mid-sign";
            eqSpan.textContent = "=";

            const inpR = document.createElement("input");
            inpR.type = "text";
            inpR.id = `vec-eq-right-${i}`;
            inpR.className = "vec-eq-expr-input";
            inpR.value = defR[i] ?? "0";
            inpR.setAttribute("aria-label", `Komponen kanan baris ${i + 1}`);

            row.appendChild(badge);
            row.appendChild(inpL);
            row.appendChild(eqSpan);
            row.appendChild(inpR);
            rows.push(row);
        }
        container.replaceChildren(...rows);
    }

    function renderStoryStepsUi() {
        const listEl = document.getElementById("vec-story-steps-list");
        if (!listEl) return;

        const nodes = storyStepsState.map((st, idx) => {
            const row = document.createElement("div");
            row.className = "vec-story-step-row";

            const num = document.createElement("span");
            num.className = "vec-story-step-num";
            num.textContent = `#${idx + 1}`;

            const kindSel = document.createElement("select");
            kindSel.id = `vec-story-kind-${idx}`;
            kindSel.name = `vec_story_kind_${idx}`;
            kindSel.className = "vec-story-select";
            kindSel.setAttribute("aria-label", `Jenis langkah ${idx + 1}`);
            kindSel.innerHTML = `
      <option value="east" ${st.kind === "dir" && st.dir === "east" ? "selected" : ""}>Timur (+x)</option>
      <option value="west" ${st.kind === "dir" && st.dir === "west" ? "selected" : ""}>Barat (−x)</option>
      <option value="north" ${st.kind === "dir" && st.dir === "north" ? "selected" : ""}>Utara (+y)</option>
      <option value="south" ${st.kind === "dir" && st.dir === "south" ? "selected" : ""}>Selatan (−y)</option>
      <option value="custom" ${st.kind === "custom" ? "selected" : ""}>Vektor (dx, dy)</option>
    `;

            kindSel.addEventListener("change", () => {
                if (kindSel.value === "custom") {
                    storyStepsState[idx] = { kind: "custom", dx: st.dx ?? "3", dy: st.dy ?? "4", scale: st.scale ?? "1" };
                } else {
                    storyStepsState[idx] = { kind: "dir", dir: kindSel.value, scale: st.scale ?? "1" };
                }
                renderStoryStepsUi();
            });

            row.appendChild(num);
            row.appendChild(kindSel);

            if (st.kind === "custom") {
                const inpDx = document.createElement("input");
                inpDx.type = "text";
                inpDx.id = `vec-story-dx-${idx}`;
                inpDx.name = `vec_story_dx_${idx}`;
                inpDx.className = "vec-story-num-input";
                inpDx.value = st.dx ?? "0";
                inpDx.placeholder = "dx";
                inpDx.setAttribute("aria-label", `Komponen dx langkah ${idx + 1}`);
                inpDx.addEventListener("input", () => {
                    storyStepsState[idx].dx = inpDx.value;
                });

                const inpDy = document.createElement("input");
                inpDy.type = "text";
                inpDy.id = `vec-story-dy-${idx}`;
                inpDy.name = `vec_story_dy_${idx}`;
                inpDy.className = "vec-story-num-input";
                inpDy.value = st.dy ?? "0";
                inpDy.placeholder = "dy";
                inpDy.setAttribute("aria-label", `Komponen dy langkah ${idx + 1}`);
                inpDy.addEventListener("input", () => {
                    storyStepsState[idx].dy = inpDy.value;
                });

                const inpScale = document.createElement("input");
                inpScale.type = "text";
                inpScale.id = `vec-story-scale-${idx}`;
                inpScale.name = `vec_story_scale_${idx}`;
                inpScale.className = "vec-story-num-input";
                inpScale.value = st.scale ?? "1";
                inpScale.placeholder = "kali";
                inpScale.title = "Pengali skalar (misal 3 untuk 3 kali perpindahan)";
                inpScale.setAttribute("aria-label", `Pengali skalar langkah ${idx + 1}`);
                inpScale.addEventListener("input", () => {
                    storyStepsState[idx].scale = inpScale.value;
                });

                const xLbl = document.createElement("span");
                xLbl.className = "vec-story-inline-lbl";
                xLbl.textContent = "×";

                row.appendChild(inpScale);
                row.appendChild(xLbl);
                row.appendChild(inpDx);
                row.appendChild(inpDy);
            } else {
                const inpDist = document.createElement("input");
                inpDist.type = "text";
                inpDist.id = `vec-story-dist-${idx}`;
                inpDist.name = `vec_story_dist_${idx}`;
                inpDist.className = "vec-story-num-input";
                inpDist.value = st.scale ?? "1";
                inpDist.placeholder = "Jarak";
                inpDist.setAttribute("aria-label", `Jarak langkah ${idx + 1}`);
                inpDist.addEventListener("input", () => {
                    storyStepsState[idx].scale = inpDist.value;
                });
                const unitLbl = document.createElement("span");
                unitLbl.className = "vec-story-inline-lbl";
                unitLbl.textContent = "satuan";

                row.appendChild(inpDist);
                row.appendChild(unitLbl);
            }

            const rmBtn = document.createElement("button");
            rmBtn.type = "button";
            rmBtn.className = "vec-story-rm-btn";
            rmBtn.textContent = "Hapus";
            rmBtn.disabled = storyStepsState.length <= 1;
            rmBtn.addEventListener("click", () => {
                if (storyStepsState.length > 1) {
                    storyStepsState.splice(idx, 1);
                    renderStoryStepsUi();
                }
            });
            row.appendChild(rmBtn);
            return row;
        });

        listEl.replaceChildren(...nodes);
    }

    function refreshAllInputs(preserve = false) {
        const uDef = preserve ? readAxisInputs("vec-u-inputs", currentDim) : currentDim === 2 ? ["1", "-3"] : ["3", "-2", "7"];
        const vDef = preserve ? readAxisInputs("vec-v-inputs", currentDim) : currentDim === 2 ? ["1", "1"] : ["-2", "3", "0"];
        const mDef = preserve ? readAxisInputs("vec-mag-inputs", currentDim) : currentDim === 2 ? ["7", "24"] : ["2", "-3", "6"];
        const p1Def = preserve ? readAxisInputs("vec-p1-inputs", currentDim) : currentDim === 2 ? ["1", "2"] : ["1", "-2", "3"];
        const p2Def = preserve ? readAxisInputs("vec-p2-inputs", currentDim) : currentDim === 2 ? ["4", "6"] : ["4", "1", "7"];

        createAxisInputs("vec-u-inputs", "u", currentDim, uDef);
        createAxisInputs("vec-v-inputs", "v", currentDim, vDef);
        createAxisInputs("vec-mag-inputs", "v", currentDim, mDef);
        createAxisInputs("vec-p1-inputs", "P₁", currentDim, p1Def);
        createAxisInputs("vec-p2-inputs", "P₂", currentDim, p2Def);
        renderEqualityInputs(currentDim);
    }

    function renderPlot3DInputs(customVecs = null) {
        const host = document.getElementById("vec-3d-inputs-host");
        if (!host) return;
        const defaults = [
            ["1", "0", "0"],
            ["0", "1", "0"],
            ["0", "0", "1"]
        ];

        const boxes = [];
        for (let vi = 0; vi < plot3DCount; vi++) {
            const vals = customVecs && customVecs[vi] && customVecs[vi].length === 3 ? customVecs[vi] : defaults[vi];
            const box = document.createElement("div");
            box.className = "vs-vector-box";

            const titleRow = document.createElement("div");
            titleRow.className = "vs-vector-box-title";
            const nameSpan = document.createElement("span");
            nameSpan.textContent = `Vektor v${vi + 1}`;
            const badgeSpan = document.createElement("span");
            badgeSpan.className = "vs-vector-badge";
            badgeSpan.textContent = "R³";
            titleRow.appendChild(nameSpan);
            titleRow.appendChild(badgeSpan);

            const grid = document.createElement("div");
            grid.className = "vs-comp-grid";

            AXES_NAMES.forEach((ax, ai) => {
                const field = document.createElement("div");
                field.className = "vs-comp-field";

                const lbl = document.createElement("label");
                lbl.className = "vs-comp-label";
                lbl.htmlFor = `vec-3d-v-${vi}-${ai}`;
                lbl.textContent = `${ax} (${BASIS_NAMES[ai]})`;

                const inp = document.createElement("input");
                inp.type = "text";
                inp.id = `vec-3d-v-${vi}-${ai}`;
                inp.className = "vs-num-input";
                inp.value = String(vals[ai]);
                inp.autocomplete = "off";
                inp.spellcheck = false;
                inp.setAttribute("aria-label", `Komponen ${ax} vektor ${vi + 1}`);
                inp.addEventListener("focus", () => inp.select());

                field.appendChild(lbl);
                field.appendChild(inp);
                grid.appendChild(field);
            });

            box.appendChild(titleRow);
            box.appendChild(grid);
            boxes.push(box);
        }
        host.replaceChildren(...boxes);
    }

    function switchMode(mode) {
        currentMode = mode;
        modePills.forEach((p) => {
            const active = p.dataset.mode === mode;
            p.classList.toggle("active", active);
            p.setAttribute("aria-pressed", active ? "true" : "false");
        });

        if (panelOps) panelOps.classList.toggle("hidden", mode !== "ops");
        if (panelMag) panelMag.classList.toggle("hidden", mode !== "magnitude");
        if (panelPoints) panelPoints.classList.toggle("hidden", mode !== "two_points");
        if (panelEquality) panelEquality.classList.toggle("hidden", mode !== "equality");
        if (panelStory) panelStory.classList.toggle("hidden", mode !== "story");
        if (panelPlot3D) panelPlot3D.classList.toggle("hidden", mode !== "plot3d");

        if (basicOpRow) basicOpRow.classList.toggle("hidden", mode !== "ops");
        if (dimControlRow) dimControlRow.classList.toggle("hidden", mode === "story" || mode === "plot3d");

        hideResults();
    }

    modePills.forEach((pill) => {
        pill.addEventListener("click", () => switchMode(pill.dataset.mode || "ops"));
    });

    dimPills.forEach((pill) => {
        pill.addEventListener("click", () => {
            const nextDim = parseInt(pill.dataset.dim, 10) === 3 ? 3 : 2;
            dimPills.forEach((p) => {
                const active = parseInt(p.dataset.dim, 10) === nextDim;
                p.classList.toggle("active", active);
                p.setAttribute("aria-pressed", active ? "true" : "false");
            });
            currentDim = nextDim;
            refreshAllInputs(false);
            hideResults();
        });
    });

    basicOpPills.forEach((pill) => {
        pill.addEventListener("click", () => {
            currentBasicOp = pill.dataset.op || "add";
            basicOpPills.forEach((p) => {
                const active = p === pill;
                p.classList.toggle("active", active);
                p.setAttribute("aria-pressed", active ? "true" : "false");
            });
            if (comboSignDisplay) comboSignDisplay.textContent = currentBasicOp === "sub" ? "−" : "+";
            hideResults();
        });
    });

    if (scalarCheckbox && comboRow) {
        scalarCheckbox.addEventListener("change", () => {
            comboRow.classList.toggle("hidden", !scalarCheckbox.checked);
            hideResults();
        });
    }

    const storyIncludeMagCheckbox = document.getElementById("vec-story-include-mag");
    if (storyIncludeMagCheckbox) {
        storyIncludeMagCheckbox.addEventListener("change", hideResults);
    }

    plot3DCountPills.forEach((pill) => {
        pill.addEventListener("click", () => {
            plot3DCount = Math.max(1, Math.min(3, parseInt(pill.dataset.count, 10) || 3));
            plot3DCountPills.forEach((p) => {
                const active = parseInt(p.dataset.count, 10) === plot3DCount;
                p.classList.toggle("active", active);
                p.setAttribute("aria-pressed", active ? "true" : "false");
            });
            renderPlot3DInputs();
            hideResults();
        });
    });

    // Tombol preset contoh cepat perhitungan vektor
    root.querySelectorAll(".vec-preset-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const preset = btn.dataset.preset;
            hideResults();
            if (preset === "combo") {
                // Contoh kombinasi linear: u = (-8, 6), v = (12, 10), 3u - 4v
                currentDim = 2;
                dimPills.forEach((p) => p.classList.toggle("active", p.dataset.dim === "2"));
                switchMode("ops");
                currentBasicOp = "sub";
                basicOpPills.forEach((p) => p.classList.toggle("active", p.dataset.op === "sub"));
                if (scalarCheckbox) scalarCheckbox.checked = true;
                if (comboRow) comboRow.classList.remove("hidden");
                if (comboKuInput) comboKuInput.value = "3";
                if (comboKvInput) comboKvInput.value = "4";
                if (comboSignDisplay) comboSignDisplay.textContent = "−";
                createAxisInputs("vec-u-inputs", "u", 2, ["-8", "6"]);
                createAxisInputs("vec-v-inputs", "v", 2, ["12", "10"]);
            } else if (preset === "mag") {
                // Contoh besar vektor: |7i + 24j|
                currentDim = 2;
                dimPills.forEach((p) => p.classList.toggle("active", p.dataset.dim === "2"));
                switchMode("magnitude");
                createAxisInputs("vec-mag-inputs", "v", 2, ["7", "24"]);
            } else if (preset === "eq") {
                // Contoh kesamaan vektor: p = (11-a, 5-b), q = (a+5, b-8), cari a+b
                currentDim = 2;
                dimPills.forEach((p) => p.classList.toggle("active", p.dataset.dim === "2"));
                switchMode("equality");
                renderEqualityInputs(2, ["11 - a", "5 - b"], ["a + 5", "b - 8"]);
                const tInp = document.getElementById("vec-eq-target");
                if (tInp) tInp.value = "a + b";
            } else if (preset === "kurir") {
                // Contoh perpindahan: 5 satuan timur, 3 satuan utara (vektor kolom + besar perpindahan)
                switchMode("story");
                if (storyIncludeMagCheckbox) storyIncludeMagCheckbox.checked = true;
                document.getElementById("vec-story-start-x").value = "0";
                document.getElementById("vec-story-start-y").value = "0";
                storyStepsState = [
                    { kind: "dir", dir: "east", scale: "5" },
                    { kind: "dir", dir: "north", scale: "3" }
                ];
                renderStoryStepsUi();
            } else if (preset === "motor") {
                // Contoh perpindahan multi-arah: 8 timur, 6 utara, 3 barat, 2 selatan (hanya vektor perpindahan total)
                switchMode("story");
                if (storyIncludeMagCheckbox) storyIncludeMagCheckbox.checked = false;
                document.getElementById("vec-story-start-x").value = "0";
                document.getElementById("vec-story-start-y").value = "0";
                storyStepsState = [
                    { kind: "dir", dir: "east", scale: "8" },
                    { kind: "dir", dir: "north", scale: "6" },
                    { kind: "dir", dir: "west", scale: "3" },
                    { kind: "dir", dir: "south", scale: "2" }
                ];
                renderStoryStepsUi();
            } else if (preset === "drone") {
                // Contoh posisi awal (2, 3), bergerak A = (5, 4)
                switchMode("story");
                if (storyIncludeMagCheckbox) storyIncludeMagCheckbox.checked = true;
                document.getElementById("vec-story-start-x").value = "2";
                document.getElementById("vec-story-start-y").value = "3";
                storyStepsState = [{ kind: "custom", dx: "5", dy: "4", scale: "1" }];
                renderStoryStepsUi();
            } else if (preset === "robot") {
                // Contoh kelipatan perpindahan: A = (3, 4), bergerak 3 kali
                switchMode("story");
                if (storyIncludeMagCheckbox) storyIncludeMagCheckbox.checked = true;
                document.getElementById("vec-story-start-x").value = "0";
                document.getElementById("vec-story-start-y").value = "0";
                storyStepsState = [{ kind: "custom", dx: "3", dy: "4", scale: "3" }];
                renderStoryStepsUi();
            } else if (preset === "plot3d_ijk" || preset === "plot3d_b" || preset === "plot3d_c") {
                const presetMap = {
                    plot3d_ijk: [
                        ["1", "0", "0"],
                        ["0", "1", "0"],
                        ["0", "0", "1"]
                    ],
                    plot3d_b: [
                        ["2", "4", "6"],
                        ["3", "-1", "2"],
                        ["-1", "-2", "5"]
                    ],
                    plot3d_c: [
                        ["-3", "-2", "4"],
                        ["4", "6", "-2"],
                        ["3", "2", "-1"]
                    ]
                };
                plot3DCount = 3;
                plot3DCountPills.forEach((p) => {
                    const active = p.dataset.count === "3";
                    p.classList.toggle("active", active);
                    p.setAttribute("aria-pressed", active ? "true" : "false");
                });
                switchMode("plot3d");
                renderPlot3DInputs(presetMap[preset]);
                if (computeBtn) computeBtn.click();
            }
        });
    });

    const addStoryStepBtn = document.getElementById("vec-story-add-step");
    if (addStoryStepBtn) {
        addStoryStepBtn.addEventListener("click", () => {
            storyStepsState.push({ kind: "dir", dir: "east", scale: "1" });
            renderStoryStepsUi();
        });
    }

    function renderComputationOutput(res) {
        if (!res || !res.success) {
            showError((res && res.error) || "Gagal menghitung operasi vektor.");
            return;
        }
        if (errorBox) errorBox.classList.add("hidden");

        const { renderStepCardHtml, renderAcademicStructureHtml } = getCore();
        const stepsHtml = res.steps
            .map((st, idx) =>
                renderStepCardHtml({
                    badge: `Langkah ${idx + 1}`,
                    title: escapeHtml(st.title),
                    desc: escapeHtml(st.desc),
                    typeBadge: escapeHtml(st.badge),
                    rawBodyHtml: st.bodyHtml
                })
            )
            .join("");

        const plotHtml = res.customPlotHtml
            ? `<div class="vec-plot-sticky">${res.customPlotHtml}</div>`
            : res.plotData
              ? `<div class="vec-plot-sticky">${renderVector2DPlotSvg(res.plotData)}</div>`
              : "";
        const penyelesaianHtml = res.customPlotHtml
            ? `<div class="vec-result-split vec-result-split--plot3d">${plotHtml}<div class="obe-steps-container">${stepsHtml}</div></div>`
            : plotHtml
              ? `<div class="vec-result-split"><div class="obe-steps-container">${stepsHtml}</div>${plotHtml}</div>`
              : `<div class="obe-steps-container">${stepsHtml}</div>`;

        const summaryCardHtml = `
    <div class="spl-solution-card">
      <span class="spl-solution-title">${escapeHtml(res.summaryTitle)}</span>
      <div class="spl-solution-values vec-summary-values">${res.summaryValueHtml}</div>
    </div>
  `;

        if (resultOutput) {
            resultOutput.innerHTML = renderAcademicStructureHtml({
                idPrefix: "vec",
                diketahuiTitle: "Data Vektor / Titik / Persamaan yang Diketahui",
                diketahuiLines: res.diketahuiLines || [],
                diketahuiRawHtml: res.diketahuiRawHtml || "",
                ditanyaTitle: "Hal yang Ditanyakan",
                ditanyaLines: res.ditanyaLines || [],
                penyelesaianHtml,
                kesimpulanTitle: "Kesimpulan Hasil Vektor",
                kesimpulanLines: res.kesimpulanLines || [],
                verdictHtml: summaryCardHtml
            });
        }

        if (resultArea) {
            resultArea.classList.remove("hidden");
            resultArea.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }

    if (computeBtn) {
        computeBtn.addEventListener("click", () => {
            let res;
            if (currentMode === "ops") {
                const u = readAxisInputs("vec-u-inputs", currentDim);
                const v = readAxisInputs("vec-v-inputs", currentDim);
                const useScalar = Boolean(scalarCheckbox && scalarCheckbox.checked);
                const ku = useScalar && comboKuInput ? comboKuInput.value.trim() || "1" : "1";
                const kv = useScalar && comboKvInput ? comboKvInput.value.trim() || "1" : "1";
                res = computeVectorLinearOp(u, v, ku, kv, currentBasicOp);
            } else if (currentMode === "magnitude") {
                const v = readAxisInputs("vec-mag-inputs", currentDim);
                res = computeVectorMagnitudeMode(v);
            } else if (currentMode === "two_points") {
                const p1 = readAxisInputs("vec-p1-inputs", currentDim);
                const p2 = readAxisInputs("vec-p2-inputs", currentDim);
                res = computeTwoPointsVector(p1, p2);
            } else if (currentMode === "equality") {
                const leftExprs = [];
                const rightExprs = [];
                for (let i = 0; i < currentDim; i++) {
                    const lEl = document.getElementById(`vec-eq-left-${i}`);
                    const rEl = document.getElementById(`vec-eq-right-${i}`);
                    leftExprs.push(lEl ? lEl.value : "0");
                    rightExprs.push(rEl ? rEl.value : "0");
                }
                const targetEl = document.getElementById("vec-eq-target");
                res = computeVectorEquality(leftExprs, rightExprs, targetEl ? targetEl.value : "");
            } else if (currentMode === "story") {
                const sx = document.getElementById("vec-story-start-x")?.value || "0";
                const sy = document.getElementById("vec-story-start-y")?.value || "0";
                const includeMag = storyIncludeMagCheckbox ? storyIncludeMagCheckbox.checked : true;
                res = computeDisplacementStory([sx, sy], storyStepsState, { includeMag });
            } else if (currentMode === "plot3d") {
                const vecs = [];
                for (let vi = 0; vi < plot3DCount; vi++) {
                    vecs.push([0, 1, 2].map((ai) => document.getElementById(`vec-3d-v-${vi}-${ai}`)?.value.trim() || "0"));
                }
                res = computeVector3DPlotMode(vecs);
            }
            renderComputationOutput(res);
        });
    }

    refreshAllInputs(false);
    renderStoryStepsUi();
    renderPlot3DInputs();
    switchMode("ops");
}

export {
    computeVectorLinearOp,
    computeVectorMagnitudeMode,
    computeTwoPointsVector,
    computeVectorEquality,
    computeDisplacementStory,
    computeVector3DPlotMode,
    init
};
