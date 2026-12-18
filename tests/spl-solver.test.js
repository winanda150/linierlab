import { describe, expect, it } from "vitest";
import { Frac, toFracSafe } from "../src/core/fraction.ts";
import { solveSPL } from "../src/modules/spl-solver.js";

function expectSplSatisfied(rawMat, res) {
    const m = rawMat.length;
    const n = rawMat[0].length - 1;
    for (let r = 0; r < m; r++) {
        let lhs = new Frac(0, 1);
        for (let c = 0; c < n; c++) {
            lhs = lhs.add(toFracSafe(rawMat[r][c]).mul(res.solutions[c]));
        }
        expect(lhs.toString()).toBe(toFracSafe(rawMat[r][n]).toString());
    }
}

describe("SPL Solver (spl-solver.js)", () => {
    it("menyelesaikan SPL dengan Eliminasi Gauss Opsi A tanpa pecahan tengah & substitusi balik", () => {
        const mat = [
            [2, 1, 4],
            [1, 3, 5]
        ];
        const res = solveSPL(mat, "gauss");
        expect(res.status).toBe("unique");
        expectSplSatisfied(mat, res);
        expect(res.backSubSteps.length).toBeGreaterThan(0);
        res.steps.forEach((step) => {
            step.mat.forEach((row) => row.forEach((cell) => expect(cell.d).toBe(1)));
        });
    });

    it("membersihkan input pecahan awal lalu menyelesaikannya secara eksak", () => {
        const mat = [
            ["1/2", "1/3", 2],
            ["1/4", "-1/2", -1]
        ];
        const res = solveSPL(mat, "gauss-jordan");
        expect(res.status).toBe("unique");
        expectSplSatisfied(mat, res);
        expect(res.steps.some((s) => s.type === "row_scale")).toBe(true);
    });

    it("mengelompokkan maks 3 operasi hanya pada matriks padat >= 4 kolom dengan pivot 1", () => {
        const dense = [
            [1, 1, 1, 1, 10],
            [2, 3, 1, 2, 17],
            [3, 1, 2, 1, 14],
            [4, 2, 1, 3, 22]
        ];
        const res = solveSPL(dense, "gauss");
        expectSplSatisfied(dense, res);
        expect(res.steps.some((s) => s.operations.length === 3)).toBe(true);
    });

    it("mendeteksi SPL inkonsisten dan SPL solusi tak hingga", () => {
        const inc = solveSPL(
            [
                [1, 2, 3],
                [2, 4, 8]
            ],
            "gauss"
        );
        expect(inc.status).toBe("inconsistent");

        const infMat = [
            [1, 2, 1, 4],
            [2, 4, 2, 8]
        ];
        const inf = solveSPL(infMat, "gauss-jordan");
        expect(inf.status).toBe("infinite");
        expectSplSatisfied(infMat, inf);
    });
});
