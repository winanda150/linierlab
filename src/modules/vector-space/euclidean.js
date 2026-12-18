/**
 * VECTOR-SPACE/EUCLIDEAN.JS - Sub-modul Ruang Euclides (R²–R⁵)
 */

import { simplifySqrtFrac } from "../../core/math-helpers.ts";
import {
    Frac,
    toFracSafe,
    parseNumericInput,
    escapeHtml,
    formatVectorOverbarsHtml,
    formatMathAtom,
    render3DCartesianSvg,
    renderStepCardHtml,
    renderAcademicStructureHtml,
    renderRowVectorHtml,
    readValidatedInputs
} from "./shared.js";

function computeEuclideanSpace(rawU, rawV, rawK) {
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

function createEuclideanController(ctx) {
    const { state, showError, resultOutput } = ctx;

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

    return { updateEuclideanUiMeta, renderEuclideanInputs, runEuclidean };
}

export { computeEuclideanSpace, createEuclideanController };
