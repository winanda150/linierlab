/**
 * DOM-UTILS.JS - Utilitas DOM, Keamanan HTML & Helper Tampilan Bersama
 */
(function (global) {
    "use strict";

    const App = (global.AljabarApp = global.AljabarApp || {});
    const Core = (App.Core = App.Core || {});

    /**
     * Escape karakter HTML berbahaya untuk mencegah XSS saat merender teks pengguna.
     */
    function escapeHtml(str) {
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
    function clearElement(el) {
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
    function renderDivisionStackedHtml(topNum, bottomNum) {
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
    function renderStepCardHtml({
        badge,
        title,
        desc = "",
        opsBoxHtml = "",
        bodyLines = [],
        rawBodyHtml = "",
        matrixCaption = "",
        matrixHtml = "",
        typeBadge = ""
    }) {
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
    function formatVectorOverbarsHtml(html) {
        if (!html) return "";
        return String(html)
            .split(/(<[^>]*>)/g)
            .map((part) => {
                if (!part || part.startsWith("<") || !/[āū\u0304]/.test(part)) return part;
                return part.replace(/([A-Za-z0])\u0304|ū|ā/g, (match, baseCh) => {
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
    function renderAlignedSplHtml(coeffRows, varLabels, rhsHtmlList) {
        const numVars = varLabels.length;
        const rowsHtml = coeffRows
            .map((rowCoeffs, rIdx) => {
                const allZero = rowCoeffs.every((c) => c.isZero());
                const cells = [];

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
                        const absCoeff = isNeg ? new coeff.constructor(Math.abs(coeff.n), coeff.d) : coeff;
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
    function renderSubphaseGroupHtml(tag, title, innerHtml) {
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
    function renderAcademicStructureHtml({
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
    }) {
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

    Core.escapeHtml = escapeHtml;
    Core.clearElement = clearElement;
    Core.renderDivisionStackedHtml = renderDivisionStackedHtml;
    Core.formatVectorOverbarsHtml = formatVectorOverbarsHtml;
    Core.renderAlignedSplHtml = renderAlignedSplHtml;
    Core.renderStepCardHtml = renderStepCardHtml;
    Core.renderSubphaseGroupHtml = renderSubphaseGroupHtml;
    Core.renderAcademicStructureHtml = renderAcademicStructureHtml;
})(typeof window !== "undefined" ? window : globalThis);
