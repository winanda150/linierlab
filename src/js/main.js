/**
 * MAIN.JS - Pengontrol Shell Dashboard LinierLab, Navigasi Modul & Penghubung State
 */
(function (global) {
    "use strict";

    document.addEventListener("DOMContentLoaded", () => {
        const App = global.AljabarApp || {};

        const ROUTE_META = {
            "section-overview": {
                breadcrumb: "LinierLab • Beranda",
                title: "Ringkasan & Modul Aljabar Linier"
            },
            "section-calc": {
                breadcrumb: "Dasar & Utilitas",
                title: "Kalkulator Cepat Pecahan Eksak"
            },
            "section-matrix": {
                breadcrumb: "Aljabar Matriks",
                title: "Operasi Matriks Dasar"
            },
            "section-vector": {
                breadcrumb: "Aljabar Vektor",
                title: "Analisis & Operasi Vektor (R² & R³)"
            },
            "section-vector-space": {
                breadcrumb: "Ruang Vektor & Subruang",
                title: "Ruang Vektor, Basis, Rank & Nulitas"
            },
            "section-gauss": {
                breadcrumb: "Sistem Persamaan Linear",
                title: "Eliminasi Gauss, Gauss-Jordan & AI Soal Cerita"
            }
        };

        const sectionIds = Object.keys(ROUTE_META);
        const sections = sectionIds
            .map((id) => document.getElementById(id))
            .filter(Boolean);

        const navButtons = Array.from(document.querySelectorAll("[data-nav-target]"));
        const appWorkspace = document.querySelector(".app-workspace");
        const topbarBreadcrumb = document.getElementById("topbar-breadcrumb");
        const topbarTitle = document.getElementById("topbar-title");

        // Mobile Drawer (<dialog>)
        const mobileDialog = document.getElementById("mobile-nav-dialog");
        const mobileOpenBtn = document.getElementById("mobile-menu-open-btn");
        const mobileCloseBtn = document.getElementById("mobile-menu-close-btn");

        function openMobileDrawer() {
            if (!mobileDialog || typeof mobileDialog.showModal !== "function") return;
            mobileDialog.showModal();
            if (mobileOpenBtn) mobileOpenBtn.setAttribute("aria-expanded", "true");
        }

        function closeMobileDrawer() {
            if (!mobileDialog || !mobileDialog.open) return;
            mobileDialog.close();
            if (mobileOpenBtn) mobileOpenBtn.setAttribute("aria-expanded", "false");
        }

        if (mobileOpenBtn) {
            mobileOpenBtn.addEventListener("click", openMobileDrawer);
        }
        if (mobileCloseBtn) {
            mobileCloseBtn.addEventListener("click", closeMobileDrawer);
        }
        if (mobileDialog) {
            mobileDialog.addEventListener("click", (e) => {
                if (e.target === mobileDialog) closeMobileDrawer();
            });
            mobileDialog.addEventListener("close", () => {
                if (mobileOpenBtn) mobileOpenBtn.setAttribute("aria-expanded", "false");
            });
        }

        function setActiveModule(targetId) {
            if (!ROUTE_META[targetId]) return;

            sections.forEach((sec) => {
                sec.classList.toggle("hidden", sec.id !== targetId);
            });

            navButtons.forEach((btn) => {
                if (!btn.classList.contains("sidebar-nav-btn")) return;
                const isActive = btn.dataset.navTarget === targetId;
                btn.classList.toggle("active", isActive);
                btn.setAttribute("aria-current", isActive ? "page" : "false");
            });

            const meta = ROUTE_META[targetId];
            if (topbarBreadcrumb) topbarBreadcrumb.textContent = meta.breadcrumb;
            if (topbarTitle) topbarTitle.textContent = meta.title;

            if (targetId === "section-gauss") {
                const splContainer = document.querySelector("#section-gauss .augmented-input-container");
                if (splContainer) splContainer.scrollLeft = 0;
            }

            closeMobileDrawer();
            if (appWorkspace && typeof appWorkspace.scrollTo === "function") {
                appWorkspace.scrollTo({ top: 0, behavior: "smooth" });
            }
            global.scrollTo({ top: 0, behavior: "smooth" });
        }

        navButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                const targetId = btn.dataset.navTarget;
                if (targetId) setActiveModule(targetId);
            });
        });

        // 1. Inisialisasi Modul Kalkulator Cepat
        if (App.QuickCalc && typeof App.QuickCalc.init === "function") {
            App.QuickCalc.init();
        }

        // 2. Inisialisasi Modul Operasi Matriks Dasar
        if (App.MatrixOperations && typeof App.MatrixOperations.init === "function") {
            App.MatrixOperations.init();
        }

        // 3. Inisialisasi Modul Vektor (R² & R³)
        if (App.VectorOperations && typeof App.VectorOperations.init === "function") {
            App.VectorOperations.init();
        }

        // 4. Inisialisasi Modul Ruang Vektor, Subruang, Basis, Rank & Nulitas
        if (App.VectorSpace && typeof App.VectorSpace.init === "function") {
            App.VectorSpace.init();
        }

        // 5. Inisialisasi Modul Soal Cerita Gemini AI & Solver SPL / OBE
        const aiApi = App.AiStoryModeler && typeof App.AiStoryModeler.init === "function" ? App.AiStoryModeler.init() : null;

        const splApi =
            App.SplSolver && typeof App.SplSolver.init === "function"
                ? App.SplSolver.init({
                      onManualModeSelected: () => {
                          if (aiApi) aiApi.hideStoryUi();
                      }
                  })
                : null;

        if (aiApi && splApi) {
            aiApi.bindSplApi(splApi);
        }

        // Default landing: Beranda Dashboard
        setActiveModule("section-overview");
    });
})(typeof window !== "undefined" ? window : globalThis);
