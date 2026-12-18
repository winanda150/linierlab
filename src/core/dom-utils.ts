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
 * Gaya sumbu R/G/B (x merah, y hijau, z biru), grid bidang xy putus-putus,
 * skala angka pada tiap sumbu, serta notasi panah vektor.
 */
export function render3DCartesianSvg(
    vectors: Plot3DVectorItem[],
    title = "Visualisasi Vektor Dimensi Tiga (R³)"
): string {
    const W = 880;
    const H = 520;
    const uid = ++plot3DCounter;

    let minX = 0;
    let maxX = 0;
    let minY = 0;
    let maxY = 0;
    let minZ = 0;
    let maxZ = 0;

    vectors.forEach((item) => {
        const [vx, vy, vz] = item.coords;
        if (vx < minX) minX = vx;
        if (vx > maxX) maxX = vx;
        if (vy < minY) minY = vy;
        if (vy > maxY) maxY = vy;
        if (vz < minZ) minZ = vz;
        if (vz > maxZ) maxZ = vz;
    });

    const xPosMax = Math.max(2, Math.ceil(maxX));
    const xNegMin = Math.min(-1, Math.floor(minX));
    const yPosMax = Math.max(2, Math.ceil(maxY));
    const yNegMin = Math.min(-1, Math.floor(minY));
    const zPosMax = Math.max(2, Math.ceil(maxZ));
    const zNegMin = minZ < 0 ? Math.floor(minZ) : 0;

    const xAxisPos = xPosMax + 0.44;
    const xAxisNeg = xNegMin - 0.36;
    const yAxisPos = yPosMax + 0.44;
    const yAxisNeg = yNegMin - 0.36;
    const zAxisPos = zPosMax + 0.44;
    const zAxisNeg = zNegMin < 0 ? zNegMin - 0.36 : -0.46;

    // Proyeksi perspektif 3D ala GeoGebra / buku ajar:
    // +x kiri-bawah (-0.88, +0.32), +y kanan-bawah (+0.92, +0.25), +z atas (0, -1)
    const rawProj = (x: number, y: number, z: number) => ({
        rx: -0.88 * x + 0.92 * y,
        ry: 0.32 * x + 0.25 * y - z
    });

    const samplePoints = [
        rawProj(xAxisPos, 0, 0),
        rawProj(xAxisNeg, 0, 0),
        rawProj(0, yAxisPos, 0),
        rawProj(0, yAxisNeg, 0),
        rawProj(0, 0, zAxisPos),
        rawProj(0, 0, zAxisNeg),
        rawProj(xNegMin - 0.2, yNegMin - 0.2, 0),
        rawProj(xPosMax + 0.2, yNegMin - 0.2, 0),
        rawProj(xNegMin - 0.2, yPosMax + 0.2, 0),
        rawProj(xPosMax + 0.2, yPosMax + 0.2, 0),
        ...vectors.map((v) => rawProj(v.coords[0], v.coords[1], v.coords[2]))
    ];

    let minRx = Infinity;
    let maxRx = -Infinity;
    let minRy = Infinity;
    let maxRy = -Infinity;
    samplePoints.forEach(({ rx, ry }) => {
        if (rx < minRx) minRx = rx;
        if (rx > maxRx) maxRx = rx;
        if (ry < minRy) minRy = ry;
        if (ry > maxRy) maxRy = ry;
    });

    const padX = 64;
    const padY = 50;
    const availW = W - 2 * padX;
    const availH = H - 2 * padY;
    const spanRx = Math.max(1, maxRx - minRx);
    const spanRy = Math.max(1, maxRy - minRy);
    const unit = Math.min(availW / spanRx, availH / spanRy);
    const cx = padX + (availW - spanRx * unit) / 2 - minRx * unit;
    const cy = padY + (availH - spanRy * unit) / 2 - minRy * unit;

    const proj = (x: number, y: number, z: number) => {
        const { rx, ry } = rawProj(x, y, z);
        return {
            px: cx + rx * unit,
            py: cy + ry * unit
        };
    };

    const palette = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#dc2626"];

    const xPos = proj(xAxisPos, 0, 0);
    const xNeg = proj(xAxisNeg, 0, 0);
    const yPos = proj(0, yAxisPos, 0);
    const yNeg = proj(0, yAxisNeg, 0);
    const zPos = proj(0, 0, zAxisPos);
    const zNeg = proj(0, 0, zAxisNeg);

    // Grid bidang xy (z = 0) dengan garis putus-putus
    const gridPad = 0.25;
    let gridLines = "";
    for (let gx = xNegMin; gx <= xPosMax; gx++) {
        if (gx === 0) continue;
        const a1 = proj(gx, yNegMin - gridPad, 0);
        const a2 = proj(gx, yPosMax + gridPad, 0);
        gridLines += `<line x1="${a1.px.toFixed(1)}" y1="${a1.py.toFixed(1)}" x2="${a2.px.toFixed(1)}" y2="${a2.py.toFixed(1)}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="3 3"/>`;
    }
    for (let gy = yNegMin; gy <= yPosMax; gy++) {
        if (gy === 0) continue;
        const b1 = proj(xNegMin - gridPad, gy, 0);
        const b2 = proj(xPosMax + gridPad, gy, 0);
        gridLines += `<line x1="${b1.px.toFixed(1)}" y1="${b1.py.toFixed(1)}" x2="${b2.px.toFixed(1)}" y2="${b2.py.toFixed(1)}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="3 3"/>`;
    }

    // Skala titik dan angka netral pada masing-masing sumbu (x, y, z)
    const maxTickExtent = Math.max(
        xPosMax,
        Math.abs(xNegMin),
        yPosMax,
        Math.abs(yNegMin),
        zPosMax,
        Math.abs(zNegMin)
    );
    const tickStep = maxTickExtent <= 6 ? 1 : Math.ceil(maxTickExtent / 5);
    let ticksSvg = "";

    for (let tx = xNegMin; tx <= xPosMax; tx++) {
        if (tx === 0 || tx % tickStep !== 0) continue;
        const p = proj(tx, 0, 0);
        ticksSvg += `<circle cx="${p.px.toFixed(1)}" cy="${p.py.toFixed(1)}" r="2.4" fill="#64748b"/>`;
        ticksSvg += `<text x="${(p.px - 4).toFixed(1)}" y="${(p.py - 8).toFixed(1)}" text-anchor="end" fill="#475569" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="600">${tx}</text>`;
    }
    for (let ty = yNegMin; ty <= yPosMax; ty++) {
        if (ty === 0 || ty % tickStep !== 0) continue;
        const p = proj(0, ty, 0);
        ticksSvg += `<circle cx="${p.px.toFixed(1)}" cy="${p.py.toFixed(1)}" r="2.4" fill="#64748b"/>`;
        ticksSvg += `<text x="${(p.px + 4).toFixed(1)}" y="${(p.py - 8).toFixed(1)}" text-anchor="start" fill="#475569" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="600">${ty}</text>`;
    }
    for (let tz = zNegMin; tz <= zPosMax; tz++) {
        if (tz === 0 || tz % tickStep !== 0) continue;
        const p = proj(0, 0, tz);
        ticksSvg += `<circle cx="${p.px.toFixed(1)}" cy="${p.py.toFixed(1)}" r="2.4" fill="#64748b"/>`;
        ticksSvg += `<text x="${(p.px - 10).toFixed(1)}" y="${(p.py + 4).toFixed(1)}" text-anchor="end" fill="#475569" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="600">${tz}</text>`;
    }

    let markerDefs = "";
    let vecSvg = "";
    let legendHtml = "";

    const renderVectorArrowLabel = (
        lx: number,
        ly: number,
        text: string,
        coordSub: string | null,
        color: string,
        anchor: "start" | "middle" | "end",
        placeAboveTip: boolean
    ) => {
        const nameY = placeAboveTip && coordSub ? ly - 15 : ly;
        const subY = placeAboveTip ? ly : ly + 15;
        const wApprox = Math.max(10, text.length * 8.5);
        const cxArrow =
            anchor === "start" ? lx + wApprox / 2 : anchor === "end" ? lx - wApprox / 2 : lx;
        const ax1 = cxArrow - 6;
        const ax2 = cxArrow + 6;
        const ay = nameY - 15;
        const subSvg = coordSub
            ? `<text x="${lx.toFixed(1)}" y="${subY.toFixed(1)}" text-anchor="${anchor}" fill="${color}" fill-opacity="0.92" paint-order="stroke" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">${escapeHtml(coordSub)}</text>`
            : "";
        return `
        <text x="${lx.toFixed(1)}" y="${nameY.toFixed(1)}" text-anchor="${anchor}" fill="${color}" paint-order="stroke" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round" font-family="Plus Jakarta Sans, sans-serif" font-style="italic" font-size="15" font-weight="800">${escapeHtml(text)}</text>
        <line x1="${ax1.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${ax2.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>
        <polyline points="${(ax2 - 3.2).toFixed(1)},${(ay - 2.3).toFixed(1)} ${ax2.toFixed(1)},${ay.toFixed(1)} ${(ax2 - 3.2).toFixed(1)},${(ay + 2.3).toFixed(1)}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
        ${subSvg}
      `;
    };

    vectors.forEach((item, idx) => {
        const color = item.color || palette[idx % palette.length];
        const [x, y, z] = item.coords;
        const p0 = proj(0, 0, 0);
        const pTip = proj(x, y, z);
        const pXY = proj(x, y, 0);
        const pXZ = proj(x, 0, z);
        const pYZ = proj(0, y, z);
        const pX = proj(x, 0, 0);
        const pY = proj(0, y, 0);
        const pZ = proj(0, 0, z);

        const mId = `vs-arrow-${uid}-${idx}`;
        markerDefs += `
        <marker id="${mId}" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto-start-reverse">
          <path d="M 0 1.3 L 10 5 L 0 8.7 z" fill="${color}" />
        </marker>
      `;

        const drawDash = (
            a: { px: number; py: number },
            b: { px: number; py: number },
            opacity: number,
            width = 1.25
        ) =>
            `<line x1="${a.px.toFixed(1)}" y1="${a.py.toFixed(1)}" x2="${b.px.toFixed(1)}" y2="${b.py.toFixed(1)}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-dasharray="3.5 3.5"/>`;

        // Balok proyeksi 3D penuh (lantai xy, rusuk tegak, dan tutup atas pada tinggi z)
        if (x !== 0 && y !== 0) {
            vecSvg += drawDash(pX, pXY, 0.45, 1.3);
            vecSvg += drawDash(pY, pXY, 0.45, 1.3);
        }
        if (z !== 0 && (x !== 0 || y !== 0)) {
            vecSvg += drawDash(pXY, pTip, 0.55, 1.4);
            vecSvg += `<circle cx="${pXY.px.toFixed(1)}" cy="${pXY.py.toFixed(1)}" r="2.7" fill="${color}" fill-opacity="0.6"/>`;

            if (x !== 0 && y !== 0) {
                // Rusuk tegak samping & tutup atas balok 3D menuju (0, 0, z)
                vecSvg += drawDash(pX, pXZ, 0.28, 1.15);
                vecSvg += drawDash(pY, pYZ, 0.28, 1.15);
                vecSvg += drawDash(pZ, pXZ, 0.28, 1.15);
                vecSvg += drawDash(pZ, pYZ, 0.28, 1.15);
                vecSvg += drawDash(pXZ, pTip, 0.34, 1.2);
                vecSvg += drawDash(pYZ, pTip, 0.34, 1.2);
            } else if (x !== 0) {
                // Bidang xz (y = 0)
                vecSvg += drawDash(pZ, pTip, 0.45, 1.3);
            } else if (y !== 0) {
                // Bidang yz (x = 0)
                vecSvg += drawDash(pZ, pTip, 0.45, 1.3);
            }
        }

        const dx = pTip.px - p0.px;
        const dy = pTip.py - p0.py;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;

        const coordStr = item.coordText || `(${x}, ${y}, ${z})`;

        // Penempatan label & koordinat rapi tanpa menabrak sumbu atau ujung vektor
        const onZAxis = x === 0 && y === 0 && z !== 0;
        const onXAxis = y === 0 && z === 0 && x !== 0;
        const onYAxis = x === 0 && z === 0 && y !== 0;
        let lblX = pTip.px + ux * 16;
        let lblY = pTip.py + uy * 16 + 4;
        let anchor: "start" | "middle" | "end" = ux < -0.25 ? "end" : ux > 0.25 ? "start" : "middle";
        let placeAboveTip = uy < -0.25;

        if (onZAxis) {
            lblX = p0.px + 14;
            lblY = (p0.py + pTip.py) / 2 + 2;
            anchor = "start";
            placeAboveTip = false;
        } else if (onXAxis) {
            lblX = (p0.px + pTip.px) / 2 + (x > 0 ? 4 : -4);
            lblY = (p0.py + pTip.py) / 2 + 24;
            anchor = "middle";
            placeAboveTip = false;
        } else if (onYAxis) {
            lblX = (p0.px + pTip.px) / 2 - (y > 0 ? 4 : -4);
            lblY = (p0.py + pTip.py) / 2 + 24;
            anchor = "middle";
            placeAboveTip = false;
        }

        vecSvg += `
        <line x1="${p0.px.toFixed(1)}" y1="${p0.py.toFixed(1)}" x2="${pTip.px.toFixed(1)}" y2="${pTip.py.toFixed(1)}" stroke="${color}" stroke-width="3.4" stroke-linecap="round" marker-end="url(#${mId})"/>
        <circle cx="${pTip.px.toFixed(1)}" cy="${pTip.py.toFixed(1)}" r="3.6" fill="${color}"/>
        ${renderVectorArrowLabel(lblX, lblY, item.label, coordStr, color, anchor, placeAboveTip)}
      `;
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
            ${markerDefs}
          </defs>
          <rect width="${W}" height="${H}" fill="#ffffff"/>
          ${gridLines}
          <line x1="${xNeg.px.toFixed(1)}" y1="${xNeg.py.toFixed(1)}" x2="${xPos.px.toFixed(1)}" y2="${xPos.py.toFixed(1)}" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>
          <line x1="${yNeg.px.toFixed(1)}" y1="${yNeg.py.toFixed(1)}" x2="${yPos.px.toFixed(1)}" y2="${yPos.py.toFixed(1)}" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>
          <line x1="${zNeg.px.toFixed(1)}" y1="${zNeg.py.toFixed(1)}" x2="${zPos.px.toFixed(1)}" y2="${zPos.py.toFixed(1)}" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>
          ${ticksSvg}
          <text x="${(xPos.px + 2).toFixed(1)}" y="${(xPos.py + 18).toFixed(1)}" fill="#334155" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="800">x</text>
          <text x="${(yPos.px - 2).toFixed(1)}" y="${(yPos.py + 18).toFixed(1)}" fill="#334155" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="800">y</text>
          <text x="${(zPos.px + 10).toFixed(1)}" y="${(zPos.py + 12).toFixed(1)}" fill="#334155" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="800">z</text>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.2" fill="#334155"/>
          <text x="${(cx - 10).toFixed(1)}" y="${(cy - 8).toFixed(1)}" text-anchor="end" fill="#475569" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700">0</text>
          ${vecSvg}
        </svg>
      </figure>
    `;
}
