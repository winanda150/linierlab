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

    Core.escapeHtml = escapeHtml;
    Core.clearElement = clearElement;
    Core.renderDivisionStackedHtml = renderDivisionStackedHtml;
})(typeof window !== "undefined" ? window : globalThis);
