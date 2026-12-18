/**
 * VECTOR-SPACE/INDEX.JS - Titik Masuk & Koordinator Modul Ruang Vektor, Basis, Rank & Nulitas
 */

import {
    clearElement,
    escapeHtml,
    formatVectorOverbarsHtml,
    computeRREF,
    computeDeterminant,
    computeDeterminantWithSteps,
    updateActivePills
} from "./shared.js";
import { computeEuclideanSpace, createEuclideanController } from "./euclidean.js";
import {
    analyzeLinearCombination,
    analyzeLinearCombinationRelation,
    analyzeSpanAndIndependence,
    SI_PANEL_META,
    createLinCombSpanController
} from "./lincomb-span.js";
import { createBasisDimensiController } from "./basis-dimensi.js";
import { analyzeMatrixSubspaces, evaluateSubspaceCase, createSubspaceRankController } from "./subspace-rank.js";

function init() {
    const section = document.getElementById("section-vector-space");
    if (!section) return;

    const state = {
        mode: "euclidean", // euclidean | lincomb | span | indep | basis | dimensi | subspace_basis | subspace_test
        eucTask: "length_distance", // length_distance | add | scalar | dot
        eucDim: 4,
        lcTask: "target", // target | relation
        lcDim: 3,
        lcCount: 2,
        siSpace: "rn", // rn | m22
        siSetName: "S", // S | M | H
        siDim: 3,
        siCount: 3,
        basisMethod: "obe", // obe | det
        basisDim: 3,
        basisCount: 3,
        dimSplRows: 3,
        dimSplCols: 3,
        sbTask: "col_row_rank", // col_row_rank | null_space
        sbRows: 3,
        sbCols: 4,
        subCase: "mat_zero_diag"
    };

    const modePills = Array.from(section.querySelectorAll(".vs-mode-pill"));
    const presetBtns = Array.from(section.querySelectorAll(".vs-preset-btn"));

    const panels = {
        euclidean: document.getElementById("vs-panel-euclidean"),
        lincomb: document.getElementById("vs-panel-lincomb"),
        span_indep: document.getElementById("vs-panel-span-indep"),
        basis: document.getElementById("vs-panel-basis"),
        dimensi: document.getElementById("vs-panel-dimensi"),
        subspace_basis: document.getElementById("vs-panel-subspace-basis"),
        subspace_test: document.getElementById("vs-panel-subspace-test")
    };

    const computeBtn = document.getElementById("vs-btn-compute");
    const errorBox = document.getElementById("vs-error-box");
    const resultArea = document.getElementById("vs-result-area");
    const resultOutput = document.getElementById("vs-result-output");

    const eucTaskPills = Array.from(section.querySelectorAll(".vs-euc-task-pill"));
    const eucDimPills = Array.from(section.querySelectorAll(".vs-euc-dim-pill"));
    const lcTaskPills = Array.from(section.querySelectorAll(".vs-lc-task-pill"));
    const lcDimPills = Array.from(section.querySelectorAll(".vs-lc-dim-pill"));
    const lcCountPills = Array.from(section.querySelectorAll(".vs-lc-count-pill"));
    const siSpacePills = Array.from(section.querySelectorAll(".vs-si-space-pill"));
    const siSetPills = Array.from(section.querySelectorAll(".vs-si-set-pill"));
    const siDimPills = Array.from(section.querySelectorAll(".vs-si-dim-pill"));
    const siCountPills = Array.from(section.querySelectorAll(".vs-si-count-pill"));
    const basisMethodPills = Array.from(section.querySelectorAll(".vs-basis-method-pill"));
    const basisDimPills = Array.from(section.querySelectorAll(".vs-basis-dim-pill"));
    const basisCountPills = Array.from(section.querySelectorAll(".vs-basis-count-pill"));
    const dimSplRowPills = Array.from(section.querySelectorAll(".vs-dim-spl-row-pill"));
    const dimSplColPills = Array.from(section.querySelectorAll(".vs-dim-spl-col-pill"));
    const sbTaskPills = Array.from(section.querySelectorAll(".vs-sb-task-pill"));
    const sbRowPills = Array.from(section.querySelectorAll(".vs-sb-row-pill"));
    const sbColPills = Array.from(section.querySelectorAll(".vs-sb-col-pill"));
    const subCasePills = Array.from(section.querySelectorAll(".vs-sub-case-pill"));

    function showError(title, desc) {
        if (!errorBox) return;
        errorBox.innerHTML = `<div class="error-title">${escapeHtml(title)}</div><div class="error-desc">${escapeHtml(desc)}</div>`;
        errorBox.classList.remove("hidden");
        if (resultArea) resultArea.classList.add("hidden");
    }

    function hideError() {
        if (errorBox) errorBox.classList.add("hidden");
    }

    const ctx = {
        state,
        showError,
        hideError,
        resultArea,
        resultOutput,
        basisMethodPills
    };

    const { renderEuclideanInputs, runEuclidean } = createEuclideanController(ctx);
    const { renderLinCombInputs, renderSpanIndepInputs, runLinComb, runSpanIndep } = createLinCombSpanController(ctx);
    const { updateBasisUiMeta, renderBasisInputs, renderDimensiSplInputs, runBasisCheck, runDimensiSpl } =
        createBasisDimensiController(ctx);
    const { renderSubspaceBasisInputs, renderSubspaceTestInputs, renderAxiomsReference, runSubspaceBasis, runSubspaceTest } =
        createSubspaceRankController(ctx);

    function computeActiveMode() {
        hideError();
        clearElement(resultOutput);
        try {
            if (state.mode === "euclidean") runEuclidean();
            else if (state.mode === "lincomb") runLinComb();
            else if (state.mode === "span" || state.mode === "indep") runSpanIndep(state.mode);
            else if (state.mode === "basis") runBasisCheck();
            else if (state.mode === "dimensi") runDimensiSpl();
            else if (state.mode === "subspace_basis") runSubspaceBasis();
            else if (state.mode === "subspace_test") runSubspaceTest();

            if (resultOutput.childElementCount > 0 && resultArea) {
                resultArea.classList.remove("hidden");
            }
        } catch (err) {
            showError("Gagal Memproses Perhitungan", err.message || "Terjadi kesalahan komputasi.");
        }
    }

function setMode(newMode) {
    state.mode = newMode;
    updateActivePills(modePills, "mode", newMode);
    const activePanelKey = newMode === "span" || newMode === "indep" ? "span_indep" : newMode;
    Object.keys(panels).forEach((key) => {
        if (panels[key]) panels[key].classList.toggle("hidden", key !== activePanelKey);
    });
    if (SI_PANEL_META[newMode]) {
        const titleEl = document.getElementById("vs-si-panel-title");
        const subEl = document.getElementById("vs-si-panel-sub");
        if (titleEl) titleEl.innerHTML = formatVectorOverbarsHtml(SI_PANEL_META[newMode].title);
        if (subEl) subEl.innerHTML = formatVectorOverbarsHtml(SI_PANEL_META[newMode].sub);
    }
    if (newMode === "basis") {
        updateBasisUiMeta();
    }
    hideError();
    if (resultArea) resultArea.classList.add("hidden");
}

function applyPreset(presetId) {
    if (presetId === "euc_r4") {
        setMode("euclidean");
        state.eucTask = "length_distance";
        state.eucDim = 4;
        updateActivePills(eucTaskPills, "euctask", "length_distance");
        updateActivePills(eucDimPills, "dim", 4);
        renderEuclideanInputs([1, 1, 2, 3], [2, 2, 1, 1], 2);
        computeActiveMode();
    } else if (presetId === "lc_yes") {
        setMode("lincomb");
        state.lcTask = "target";
        state.lcDim = 3;
        state.lcCount = 2;
        updateActivePills(lcTaskPills, "lctask", "target");
        updateActivePills(lcDimPills, "dim", 3);
        updateActivePills(lcCountPills, "count", 2);
        renderLinCombInputs(
            [
                [2, 4, 0],
                [1, -1, 3]
            ],
            [4, 2, 6]
        );
        computeActiveMode();
    } else if (presetId === "lc_no") {
        setMode("lincomb");
        state.lcTask = "target";
        state.lcDim = 3;
        state.lcCount = 2;
        updateActivePills(lcTaskPills, "lctask", "target");
        updateActivePills(lcDimPills, "dim", 3);
        updateActivePills(lcCountPills, "count", 2);
        renderLinCombInputs(
            [
                [2, 4, 0],
                [1, -1, 3]
            ],
            [1, 5, 6]
        );
        computeActiveMode();
    } else if (presetId === "lc_rel") {
        setMode("lincomb");
        state.lcTask = "relation";
        state.lcDim = 3;
        state.lcCount = 3;
        updateActivePills(lcTaskPills, "lctask", "relation");
        updateActivePills(lcDimPills, "dim", 3);
        updateActivePills(lcCountPills, "count", 3);
        renderLinCombInputs([
            [2, 8, -1],
            [2, 0, 1],
            [2, 4, 0]
        ]);
        computeActiveMode();
    } else if (presetId === "span_fail") {
        setMode("span");
        state.siSpace = "rn";
        state.siSetName = "S";
        state.siDim = 3;
        state.siCount = 3;
        updateActivePills(siSpacePills, "space", "rn");
        updateActivePills(siSetPills, "setname", "S");
        updateActivePills(siDimPills, "dim", 3);
        updateActivePills(siCountPills, "count", 3);
        renderSpanIndepInputs([
            [1, 1, 2],
            [1, 0, 1],
            [2, 1, 3]
        ]);
        computeActiveMode();
    } else if (presetId === "dep_r3") {
        setMode("indep");
        state.siSpace = "rn";
        state.siSetName = "S";
        state.siDim = 3;
        state.siCount = 3;
        updateActivePills(siSpacePills, "space", "rn");
        updateActivePills(siSetPills, "setname", "S");
        updateActivePills(siDimPills, "dim", 3);
        updateActivePills(siCountPills, "count", 3);
        renderSpanIndepInputs([
            [-1, 3, 2],
            [1, 1, -1],
            [2, -6, -4]
        ]);
        computeActiveMode();
    } else if (presetId === "basis_ex1") {
        setMode("basis");
        state.basisMethod = "obe";
        state.basisDim = 3;
        state.basisCount = 3;
        updateActivePills(basisMethodPills, "basismethod", "obe");
        updateActivePills(basisDimPills, "dim", 3);
        updateActivePills(basisCountPills, "count", 3);
        renderBasisInputs([
            [1, 0, 0],
            [2, 2, 0],
            [3, 3, 3]
        ]);
        computeActiveMode();
    } else if (presetId === "basis_ex2") {
        setMode("basis");
        state.basisMethod = "det";
        state.basisDim = 3;
        state.basisCount = 3;
        updateActivePills(basisMethodPills, "basismethod", "det");
        updateActivePills(basisDimPills, "dim", 3);
        updateActivePills(basisCountPills, "count", 3);
        renderBasisInputs([
            [1, 1, 1],
            [1, 0, 1],
            [0, 1, 1]
        ]);
        computeActiveMode();
    } else if (presetId === "basis_ex_r2") {
        setMode("basis");
        state.basisMethod = "obe";
        state.basisDim = 2;
        state.basisCount = 3;
        updateActivePills(basisMethodPills, "basismethod", "obe");
        updateActivePills(basisDimPills, "dim", 2);
        updateActivePills(basisCountPills, "count", 3);
        renderBasisInputs([
            [1, 2],
            [2, 2],
            [1, 3]
        ]);
        computeActiveMode();
    } else if (presetId === "basis_spl") {
        setMode("dimensi");
        state.dimSplRows = 3;
        state.dimSplCols = 3;
        updateActivePills(dimSplRowPills, "rows", 3);
        updateActivePills(dimSplColPills, "cols", 3);
        renderDimensiSplInputs([
            [1, 1, -1],
            [-2, -1, 2],
            [-1, 0, 1]
        ]);
        computeActiveMode();
    } else if (presetId === "rank_3x4") {
        setMode("subspace_basis");
        state.sbTask = "col_row_rank";
        state.sbRows = 3;
        state.sbCols = 4;
        updateActivePills(sbTaskPills, "sbtask", "col_row_rank");
        updateActivePills(sbRowPills, "rows", 3);
        updateActivePills(sbColPills, "cols", 4);
        renderSubspaceBasisInputs([
            [-1, -2, -1, 1],
            [1, 2, 3, -1],
            [1, 2, 2, -1]
        ]);
        computeActiveMode();
    } else if (presetId === "nullity_4x4") {
        setMode("subspace_basis");
        state.sbTask = "null_space";
        state.sbRows = 4;
        state.sbCols = 4;
        updateActivePills(sbTaskPills, "sbtask", "null_space");
        updateActivePills(sbRowPills, "rows", 4);
        updateActivePills(sbColPills, "cols", 4);
        renderSubspaceBasisInputs([
            [2, 1, -2, -2],
            [1, -1, 2, -1],
            [-1, 2, -4, 1],
            [3, 0, 0, -3]
        ]);
        computeActiveMode();
    } else if (presetId === "sub_det0") {
        setMode("subspace_test");
        state.subCase = "mat_det_zero";
        updateActivePills(subCasePills, "case", "mat_det_zero");
        renderSubspaceTestInputs();
        computeActiveMode();
    }
}

/* ---------------- EVENT LISTENERS ---------------- */

modePills.forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
});

eucTaskPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.eucTask = btn.dataset.euctask || "length_distance";
        updateActivePills(eucTaskPills, "euctask", state.eucTask);
        hideError();
        if (resultArea) resultArea.classList.add("hidden");
        renderEuclideanInputs();
    });
});

eucDimPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.eucDim = Number(btn.dataset.dim);
        updateActivePills(eucDimPills, "dim", state.eucDim);
        renderEuclideanInputs();
    });
});

lcTaskPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.lcTask = btn.dataset.lctask || "target";
        updateActivePills(lcTaskPills, "lctask", state.lcTask);
        if (state.lcTask === "relation" && state.lcCount < 3) {
            state.lcCount = 3;
            updateActivePills(lcCountPills, "count", 3);
        } else if (state.lcTask === "target" && state.lcCount === 3) {
            state.lcCount = 2;
            updateActivePills(lcCountPills, "count", 2);
        }
        hideError();
        if (resultArea) resultArea.classList.add("hidden");
        renderLinCombInputs();
    });
});

lcDimPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.lcDim = Number(btn.dataset.dim);
        updateActivePills(lcDimPills, "dim", state.lcDim);
        renderLinCombInputs();
    });
});

lcCountPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.lcCount = Number(btn.dataset.count);
        updateActivePills(lcCountPills, "count", state.lcCount);
        renderLinCombInputs();
    });
});

siSpacePills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.siSpace = btn.dataset.space;
        updateActivePills(siSpacePills, "space", state.siSpace);
        if (state.siSpace === "m22" && state.siSetName === "S") {
            state.siSetName = "M";
        } else if (state.siSpace === "rn" && state.siSetName !== "S") {
            state.siSetName = "S";
        }
        updateActivePills(siSetPills, "setname", state.siSetName);
        renderSpanIndepInputs();
        if (resultArea) resultArea.classList.add("hidden");
    });
});

siSetPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        const prevSet = state.siSetName;
        state.siSetName = btn.dataset.setname || "S";
        updateActivePills(siSetPills, "setname", state.siSetName);

        const host = document.getElementById("vs-si-inputs-host");
        let preserved = null;
        if (host) {
            const inputs = Array.from(host.querySelectorAll("input.vs-num-input"));
            const expectedLen = state.siSpace === "m22" ? 16 : state.siDim * state.siCount;
            if (inputs.length === expectedLen) {
                const chunkSize = state.siSpace === "m22" ? 4 : state.siDim;
                const currentVals = inputs.map((inp) => inp.value.trim());
                const defaultM = ["3", "6", "3", "-6", "0", "-1", "-1", "0", "0", "-8", "-12", "-4", "1", "0", "-1", "2"];
                const defaultH = ["1", "2", "1", "1", "1", "0", "0", "1", "0", "0", "0", "1", "0", "2", "1", "3"];
                const isStillPrevDefault =
                    state.siSpace === "m22" &&
                    ((prevSet === "M" && state.siSetName === "H" && currentVals.every((v, idx) => v === defaultM[idx])) ||
                        (prevSet === "H" && state.siSetName === "M" && currentVals.every((v, idx) => v === defaultH[idx])));
                if (!isStillPrevDefault) {
                    preserved = [];
                    for (let i = 0; i < inputs.length; i += chunkSize) {
                        preserved.push(inputs.slice(i, i + chunkSize).map((inp) => inp.value));
                    }
                }
            }
        }
        renderSpanIndepInputs(preserved);
        if (resultArea && !resultArea.classList.contains("hidden")) {
            computeActiveMode();
        }
    });
});

siDimPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.siDim = Number(btn.dataset.dim);
        updateActivePills(siDimPills, "dim", state.siDim);
        renderSpanIndepInputs();
    });
});

siCountPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.siCount = Number(btn.dataset.count);
        updateActivePills(siCountPills, "count", state.siCount);
        renderSpanIndepInputs();
    });
});

basisMethodPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        if (btn.disabled) return;
        state.basisMethod = btn.dataset.basismethod === "det" ? "det" : "obe";
        updateActivePills(basisMethodPills, "basismethod", state.basisMethod);
        hideError();
        if (resultArea) resultArea.classList.add("hidden");
    });
});

basisDimPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.basisDim = Number(btn.dataset.dim);
        updateActivePills(basisDimPills, "dim", state.basisDim);
        renderBasisInputs();
        hideError();
        if (resultArea) resultArea.classList.add("hidden");
    });
});

basisCountPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.basisCount = Number(btn.dataset.count);
        updateActivePills(basisCountPills, "count", state.basisCount);
        renderBasisInputs();
        hideError();
        if (resultArea) resultArea.classList.add("hidden");
    });
});

dimSplRowPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.dimSplRows = Number(btn.dataset.rows);
        updateActivePills(dimSplRowPills, "rows", state.dimSplRows);
        renderDimensiSplInputs();
        hideError();
        if (resultArea) resultArea.classList.add("hidden");
    });
});

dimSplColPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.dimSplCols = Number(btn.dataset.cols);
        updateActivePills(dimSplColPills, "cols", state.dimSplCols);
        renderDimensiSplInputs();
        hideError();
        if (resultArea) resultArea.classList.add("hidden");
    });
});

sbTaskPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.sbTask = btn.dataset.sbtask === "null_space" ? "null_space" : "col_row_rank";
        updateActivePills(sbTaskPills, "sbtask", state.sbTask);
        if (state.sbTask === "null_space" && state.sbRows === 3 && state.sbCols === 4) {
            state.sbRows = 4;
            updateActivePills(sbRowPills, "rows", 4);
        } else if (state.sbTask === "col_row_rank" && state.sbRows === 4 && state.sbCols === 4) {
            state.sbRows = 3;
            updateActivePills(sbRowPills, "rows", 3);
        }
        hideError();
        if (resultArea) resultArea.classList.add("hidden");
        renderSubspaceBasisInputs();
    });
});

sbRowPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.sbRows = Number(btn.dataset.rows);
        updateActivePills(sbRowPills, "rows", state.sbRows);
        renderSubspaceBasisInputs();
    });
});

sbColPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.sbCols = Number(btn.dataset.cols);
        updateActivePills(sbColPills, "cols", state.sbCols);
        renderSubspaceBasisInputs();
    });
});

subCasePills.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.subCase = btn.dataset.case;
        updateActivePills(subCasePills, "case", state.subCase);
        renderSubspaceTestInputs();
    });
});

if (computeBtn) {
    computeBtn.addEventListener("click", computeActiveMode);
}

section.querySelectorAll(".vs-panel-title, .vs-panel-sub, .vs-roadmap-card span").forEach((el) => {
    if (/(?:ā|ū|\u0304)/.test(el.innerHTML)) {
        el.innerHTML = formatVectorOverbarsHtml(el.innerHTML);
    }
});

// Render awal seluruh panel
renderEuclideanInputs();
renderLinCombInputs();
renderSpanIndepInputs();
renderBasisInputs();
renderDimensiSplInputs();
renderSubspaceBasisInputs();
renderSubspaceTestInputs();
renderAxiomsReference();
setMode("euclidean");
}

export {
    init,
    computeRREF,
    computeDeterminant,
    computeDeterminantWithSteps,
    computeEuclideanSpace,
    analyzeLinearCombination,
    analyzeLinearCombinationRelation,
    analyzeSpanAndIndependence,
    analyzeMatrixSubspaces,
    evaluateSubspaceCase
};
