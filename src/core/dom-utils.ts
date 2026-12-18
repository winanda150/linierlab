/**
 * DOM-UTILS.TS - Utilitas DOM, Keamanan HTML & Helper Tampilan Bersama
 */

import { Frac } from "./fraction.ts";

export interface StepCardOptions {
    badge: string;
    title: string;
    desc?: string;
    opsBoxHtml?: string;
    bodyLines?: string[];
    rawBodyHtml?: string;
    matrixCaption?: string;
    matrixHtml?: string;
    typeBadge?: string;
}

export interface AcademicStructureOptions {
    idPrefix?: string;
    diketahuiTitle?: string;
    diketahuiLines?: string[];
    diketahuiRawHtml?: string;
    ditanyaTitle?: string;
    ditanyaLines?: string[];
    penyelesaianHtml?: string;
    kesimpulanTitle?: string;
    kesimpulanLines?: string[];
    verdictHtml?: string;
    extraSummaryHtml?: string;
}

export interface Plot3DVectorItem {
    label: string;
    coords: [number, number, number];
    color?: string;
    coordText?: string;
}

/**
 * Escape karakter HTML berbahaya untuk mencegah XSS saat merender teks pengguna.
 */
export function escapeHtml(str: unknown): string {
    if (str === null || str === undefined) return "";
    return String(str).replace(/[&<>"']/g, (ch) => {
        switch (ch) {
            case "&":
                return "&amp;";
            case "<":
                return "&lt;";
            case ">":
                return "&gt;";
            case '"':
                return "&quot;";
            case "'":
                return "&#39;";
            default:
                return ch;
        }
    });
}

/**
 * Membersihkan seluruh node anak elemen secara atomik tanpa memicu HTML parser.
 */
export function clearElement(el: Element | null | undefined): void {
    if (!el) return;
    if (typeof el.replaceChildren === "function") {
        el.replaceChildren();
    } else {
        while (el.firstChild) {
            el.removeChild(el.firstChild);
        }
    }
}

/**
 * Render pecahan pembagian bertingkat: angka atas, garis tengah, angka bawah.
 */
export function renderDivisionStackedHtml(topNum: unknown, bottomNum: unknown): string {
    return `
      <span class="inline-stacked-frac division-step">
        <span class="inline-frac-stack">
          <span class="inline-frac-num">${escapeHtml(topNum)}</span>
          <span class="inline-frac-bar" aria-hidden="true"></span>
          <span class="inline-frac-den">${escapeHtml(bottomNum)}</span>
        </span>
      </span>
    `;
}

/**
 * Render satu kartu langkah penyelesaian standar.
 */
export function renderStepCardHtml({
    badge,
    title,
    desc = "",
    opsBoxHtml = "",
    bodyLines = [],
    rawBodyHtml = "",
    matrixCaption = "",
    matrixHtml = "",
    typeBadge = ""
}: StepCardOptions): string {
    const bodyHtml = rawBodyHtml
        ? `<div class="vec-step-body vec-step-stack">${rawBodyHtml}</div>`
        : bodyLines.length > 0
          ? `<div class="vec-step-body vec-step-stack">${bodyLines
                .map((line) => `<div class="vec-formula-line">${line}</div>`)
                .join("")}</div>`
          : "";
    const matWrapHtml = matrixHtml
        ? `<div class="obe-matrix-wrapper-card">${
              matrixCaption ? `<div class="obe-matrix-caption">${matrixCaption}</div>` : ""
          }${matrixHtml}</div>`
        : "";
    const typeBadgeHtml = typeBadge ? `<span class="obe-type-badge">${typeBadge}</span>` : "";

    return `
          <div class="obe-step-card">
            <div class="obe-step-header">
              <div class="obe-header-left">
                <span class="step-num-badge">${badge}</span>
                <h3 class="obe-step-title">${title}</h3>
              </div>
              ${typeBadgeHtml}
            </div>
            ${desc ? `<p class="obe-step-desc">${desc}</p>` : ""}
            ${opsBoxHtml}
            ${bodyHtml}
            ${matWrapHtml}
          </div>
        `;
}

const LOW_OVERBAR_CHARS = new Set(["u", "v", "c", "w", "x", "a"]);

/**
 * Ubah notasi vektor bergaris atas (ū, ū, v̄, c̄, w̄, k̄, x̄, 0̄) di dalam teks HTML
 * menjadi span .vec-bar berbasis CSS agar garis atasnya selalu presisi di font apa pun.
 */
export function formatVectorOverbarsHtml(html: unknown): string {
    if (!html) return "";
    return String(html)
        .split(/(<[^>]*>)/g)
        .map((part) => {
            if (!part || part.startsWith("<") || !/(?:ā|ū|\u0304)/.test(part)) return part;
            return part.replace(/([A-Za-z0])\u0304|ū|ā/g, (match, baseCh: string) => {
                const ch = baseCh || (match === "ā" ? "a" : "u");
                const cls = LOW_OVERBAR_CHARS.has(ch.toLowerCase()) ? "vec-bar vec-bar--low" : "vec-bar";
                return `<span class="${cls}">${ch}</span>`;
            });
        })
        .join("");
}

/**
 * Render sistem persamaan linear (SPL) sejajar per kolom variabel.
 * Suku berkoefisien 0 dibiarkan kosong sehingga posisi kolom & tanda +/− tetap lurus.
 */
export function renderAlignedSplHtml(coeffRows: Frac[][], varLabels: string[], rhsHtmlList: string[]): string {
    const numVars = varLabels.length;
    const rowsHtml = coeffRows
        .map((rowCoeffs, rIdx) => {
            const allZero = rowCoeffs.every((c) => c.isZero());
            const cells: string[] = [];

            if (allZero) {
                for (let c = 0; c < numVars; c++) {
                    if (c > 0) cells.push(`<td class="spl-op-cell"></td>`);
                    const isLast = c === numVars - 1;
                    cells.push(`<td class="spl-term-cell">${isLast ? "0" : ""}</td>`);
                }
            } else {
                for (let c = 0; c < numVars; c++) {
                    const coeff = rowCoeffs[c];
                    if (coeff.isZero()) {
                        if (c > 0) cells.push(`<td class="spl-op-cell"></td>`);
                        cells.push(`<td class="spl-term-cell"></td>`);
                        continue;
                    }
                    const isNeg = coeff.isNegative();
                    const absCoeff = isNeg ? new Frac(Math.abs(coeff.n), coeff.d) : coeff;
                    const coeffStr = absCoeff.isOne() ? "" : absCoeff.toMathDisplayHtml();

                    if (c === 0) {
                        const signPrefix = isNeg ? "−" : "";
                        cells.push(`<td class="spl-term-cell">${signPrefix}${coeffStr}${varLabels[c]}</td>`);
                    } else {
                        const op = isNeg ? "−" : "+";
                        cells.push(`<td class="spl-op-cell">${op}</td>`);
                        cells.push(`<td class="spl-term-cell">${coeffStr}${varLabels[c]}</td>`);
                    }
                }
            }

            const rhsHtml = rhsHtmlList[rIdx] !== undefined ? rhsHtmlList[rIdx] : "0";
            cells.push(`<td class="spl-eq-cell">=</td>`);
            cells.push(`<td class="spl-rhs-cell">${rhsHtml}</td>`);
            return `<tr>${cells.join("")}</tr>`;
        })
        .join("");

    return `
          <div class="spl-aligned-wrap">
            <table class="spl-aligned-table" role="presentation">
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        `;
}

/**
 * Render sub-tahap terstruktur di dalam bagian 3. Penyelesaian.
 */
export function renderSubphaseGroupHtml(tag: string, title: string, innerHtml: string): string {
    return `
          <div class="vs-subphase-group">
            <div class="vs-subphase-header">
              <span class="vs-subphase-tag">${tag}</span>
              <h3 class="vs-subphase-title">${title}</h3>
            </div>
            ${innerHtml}
          </div>
        `;
}

/**
 * Render kerangka 4 pilar akademis bersama:
 * 1. Diketahui -> 2. Ditanya -> 3. Penyelesaian -> 4. Kesimpulan.
 */
export function renderAcademicStructureHtml({
    idPrefix = "vs",
    diketahuiTitle = "Data yang Diketahui pada Soal",
    diketahuiLines = [],
    diketahuiRawHtml = "",
    ditanyaTitle = "Hal yang Ditanyakan / Diperiksa",
    ditanyaLines = [],
    penyelesaianHtml = "",
    kesimpulanTitle = "Kesimpulan Akhir",
    kesimpulanLines = [],
    verdictHtml = "",
    extraSummaryHtml = ""
}: AcademicStructureOptions): string {
    const diketahuiCard = renderStepCardHtml({
        badge: "Diketahui",
        title: diketahuiTitle,
        bodyLines: diketahuiLines,
        rawBodyHtml: diketahuiRawHtml
    });
    const ditanyaCard = renderStepCardHtml({
        badge: "Ditanya",
        title: ditanyaTitle,
        bodyLines: ditanyaLines
    });
    const kesimpulanCard = renderStepCardHtml({
        badge: "Kesimpulan",
        title: kesimpulanTitle,
        bodyLines: kesimpulanLines
    });

    const id1 = `${idPrefix}-stage-diketahui`;
    const id2 = `${idPrefix}-stage-ditanya`;
    const id3 = `${idPrefix}-stage-penyelesaian`;
    const id4 = `${idPrefix}-stage-kesimpulan`;

    return formatVectorOverbarsHtml(`
          <div class="vs-flow-stepper" role="region" aria-label="Alur Penyelesaian">
            <span class="vs-flow-stepper-label">Alur Penyelesaian:</span>
            <span class="vs-flow-pill vs-flow-pill--1"><span class="vs-flow-pill-num">1</span>Diketahui</span>
            <span class="vs-flow-arrow" aria-hidden="true">→</span>
            <span class="vs-flow-pill vs-flow-pill--2"><span class="vs-flow-pill-num">2</span>Ditanya</span>
            <span class="vs-flow-arrow" aria-hidden="true">→</span>
            <span class="vs-flow-pill vs-flow-pill--3"><span class="vs-flow-pill-num">3</span>Penyelesaian</span>
            <span class="vs-flow-arrow" aria-hidden="true">→</span>
            <span class="vs-flow-pill vs-flow-pill--4"><span class="vs-flow-pill-num">4</span>Kesimpulan</span>
          </div>

          <section id="${id1}" class="vs-flow-section vs-flow-section--diketahui" aria-label="1. Diketahui">
            <div class="vs-flow-section-head">
              <span class="vs-flow-stage-badge">1</span>
              <div class="vs-flow-section-titles">
                <h2 class="vs-flow-section-title">1. Diketahui:</h2>
                <p class="vs-flow-section-sub">Inventarisasi seluruh data, vektor, matriks, atau persamaan awal dari soal.</p>
              </div>
            </div>
            <div class="obe-steps-container">${diketahuiCard}</div>
          </section>

          <section id="${id2}" class="vs-flow-section vs-flow-section--ditanya" aria-label="2. Ditanya">
            <div class="vs-flow-section-head">
              <span class="vs-flow-stage-badge">2</span>
              <div class="vs-flow-section-titles">
                <h2 class="vs-flow-section-title">2. Ditanya:</h2>
                <p class="vs-flow-section-sub">Daftar pertanyaan atau target matematis yang harus dicari dan dibuktikan.</p>
              </div>
            </div>
            <div class="obe-steps-container">${ditanyaCard}</div>
          </section>

          <section id="${id3}" class="vs-flow-section vs-flow-section--penyelesaian" aria-label="3. Penyelesaian">
            <div class="vs-flow-section-head">
              <span class="vs-flow-stage-badge">3</span>
              <div class="vs-flow-section-titles">
                <h2 class="vs-flow-section-title">3. Penyelesaian (Langkah demi Langkah):</h2>
                <p class="vs-flow-section-sub">Proses perhitungan terurut mulai dari pemodelan, operasi hitung/OBE, hingga verifikasi.</p>
              </div>
            </div>
            <div class="vec-step-stack">${penyelesaianHtml}</div>
          </section>

          <section id="${id4}" class="vs-flow-section vs-flow-section--kesimpulan" aria-label="4. Kesimpulan">
            <div class="vs-flow-section-head">
              <span class="vs-flow-stage-badge">4</span>
              <div class="vs-flow-section-titles">
                <h2 class="vs-flow-section-title">4. Kesimpulan:</h2>
                <p class="vs-flow-section-sub">Penarikan jawaban akhir yang menjawab seluruh poin pada bagian Ditanya.</p>
              </div>
            </div>
            <div class="obe-steps-container">${kesimpulanCard}</div>
            ${verdictHtml}
            ${extraSummaryHtml}
          </section>
        `);
}

let plot3DCounter = 0;

/**
 * Render Grafik Sistem Koordinat Kartesius 3D (R³) dalam format SVG.
 */
export function render3DCartesianSvg(
    vectors: Plot3DVectorItem[],
    title = "Visualisasi Vektor Dimensi Tiga (R³)"
): string {
    const W = 460;
    const H = 370;
    const cx = 225;
    const cy = 200;
    const uid = ++plot3DCounter;

    let maxAbs = 2;
    vectors.forEach((item) => {
        item.coords.forEach((v) => {
            const a = Math.abs(v);
            if (a > maxAbs) maxAbs = a;
        });
    });
    const axisRange = Math.max(2, Math.ceil(maxAbs + 0.5));
    const unit = 110 / axisRange;

    // Proyeksi standar buku ajar 3D: +x kiri-bawah (-0.64, +0.46), +y kanan (+1, 0), +z atas (0, -1)
    const proj = (x: number, y: number, z: number) => ({
        px: cx + (-0.64 * x + 1.0 * y) * unit,
        py: cy + (0.46 * x - 1.0 * z) * unit
    });

    const palette = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#dc2626"];

    // Sumbu positif & negatif
    const xPos = proj(axisRange, 0, 0);
    const xNeg = proj(-axisRange * 0.88, 0, 0);
    const yPos = proj(0, axisRange, 0);
    const yNeg = proj(0, -axisRange * 0.88, 0);
    const zPos = proj(0, 0, axisRange);
    const zNeg = proj(0, 0, -axisRange * 0.88);

    let gridLines = "";
    const step = axisRange <= 4 ? 1 : Math.ceil(axisRange / 4);
    for (let t = -Math.floor(axisRange * 0.8); t <= axisRange; t += step) {
        if (t === 0) continue;
        const a1 = proj(t, -axisRange * 0.8, 0);
        const a2 = proj(t, axisRange, 0);
        gridLines += `<line x1="${a1.px.toFixed(1)}" y1="${a1.py.toFixed(1)}" x2="${a2.px.toFixed(1)}" y2="${a2.py.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`;
        const b1 = proj(-axisRange * 0.8, t, 0);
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

        const mId = `vs-arrow-${uid}-${idx}`;
        markerDefs += `
        <marker id="${mId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${color}" />
        </marker>
      `;

        if (x !== 0 && y !== 0) {
            vecSvg += `
        <line x1="${pX.px.toFixed(1)}" y1="${pX.py.toFixed(1)}" x2="${pXY.px.toFixed(1)}" y2="${pXY.py.toFixed(1)}" stroke="${color}" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="3 3"/>
        <line x1="${pY.px.toFixed(1)}" y1="${pY.py.toFixed(1)}" x2="${pXY.px.toFixed(1)}" y2="${pXY.py.toFixed(1)}" stroke="${color}" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="3 3"/>
      `;
        }
        if (z !== 0 && (x !== 0 || y !== 0)) {
            vecSvg += `
        <line x1="${pXY.px.toFixed(1)}" y1="${pXY.py.toFixed(1)}" x2="${pTip.px.toFixed(1)}" y2="${pTip.py.toFixed(1)}" stroke="${color}" stroke-opacity="0.45" stroke-width="1.3" stroke-dasharray="3 3"/>
        <circle cx="${pXY.px.toFixed(1)}" cy="${pXY.py.toFixed(1)}" r="2.3" fill="${color}" fill-opacity="0.5"/>
      `;
        }

        const dx = pTip.px - p0.px;
        const dy = pTip.py - p0.py;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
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

        const coordStr = item.coordText || `(${x}, ${y}, ${z})`;
        legendHtml += `
        <span class="vec-legend-item">
          <span class="vec-legend-dot" style="background:${color}"></span>
          <span>${escapeHtml(item.label)} = ${escapeHtml(coordStr)}</span>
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
            <marker id="vs-axis-arrow-${uid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#64748b" />
            </marker>
            ${markerDefs}
          </defs>
          <rect width="${W}" height="${H}" fill="#ffffff"/>
          ${gridLines}
          <line x1="${xNeg.px.toFixed(1)}" y1="${xNeg.py.toFixed(1)}" x2="${xPos.px.toFixed(1)}" y2="${xPos.py.toFixed(1)}" stroke="#64748b" stroke-width="1.6" marker-end="url(#vs-axis-arrow-${uid})"/>
          <line x1="${yNeg.px.toFixed(1)}" y1="${yNeg.py.toFixed(1)}" x2="${yPos.px.toFixed(1)}" y2="${yPos.py.toFixed(1)}" stroke="#64748b" stroke-width="1.6" marker-end="url(#vs-axis-arrow-${uid})"/>
          <line x1="${zNeg.px.toFixed(1)}" y1="${zNeg.py.toFixed(1)}" x2="${zPos.px.toFixed(1)}" y2="${zPos.py.toFixed(1)}" stroke="#64748b" stroke-width="1.6" marker-end="url(#vs-axis-arrow-${uid})"/>
          <text x="${(xPos.px - 14).toFixed(1)}" y="${(xPos.py + 14).toFixed(1)}" fill="#334155" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="800">+x</text>
          <text x="${(yPos.px + 6).toFixed(1)}" y="${(yPos.py + 4).toFixed(1)}" fill="#334155" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="800">+y</text>
          <text x="${(zPos.px + 6).toFixed(1)}" y="${(zPos.py + 4).toFixed(1)}" fill="#334155" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="800">+z</text>
          <text x="${(xNeg.px + 4).toFixed(1)}" y="${(xNeg.py - 5).toFixed(1)}" fill="#94a3b8" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="700">−x</text>
          <text x="${(yNeg.px - 18).toFixed(1)}" y="${(yNeg.py + 4).toFixed(1)}" fill="#94a3b8" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="700">−y</text>
          <text x="${(zNeg.px + 6).toFixed(1)}" y="${(zNeg.py + 10).toFixed(1)}" fill="#94a3b8" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="700">−z</text>
          <circle cx="${cx}" cy="${cy}" r="3" fill="#0f172a"/>
          <text x="${cx + 6}" y="${cy + 14}" fill="#64748b" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">O(0,0,0)</text>
          ${vecSvg}
        </svg>
      </figure>
    `;
}
