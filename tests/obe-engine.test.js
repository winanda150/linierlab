import { describe, expect, it } from "vitest";
import { Frac, toFracSafe } from "../src/core/fraction.ts";
import { runObeReduction } from "../src/core/obe-engine.ts";

function assertZeroFractionsExcept(steps, allowedPredicate) {
    steps.forEach((step, idx) => {
        if (allowedPredicate(step, idx, steps)) return;
        step.mat.forEach((row) =>
            row.forEach((cell) => {
                expect(cell.d, `Step ${idx} (${step.title}) got ${cell.toString()}`).toBe(1);
            })
        );
        if (step.symBlock) {
            step.symBlock.forEach((row) =>
                row.forEach((cell) => {
                    expect(cell.d, `Step ${idx} symBlock got ${cell.toString()}`).toBe(1);
                })
            );
        }
    });
}

describe("Mesin OBE Terpusat (obe-engine.ts)", () => {
    it("menghindari pecahan saat pivot tidak saling membagi (2 dan 3) dengan langkah selisih bulat", () => {
        const mat = [
            [2, 1, 5],
            [3, 2, 8]
        ];
        const gauss = runObeReduction(mat, { mode: "gauss", pivotColLimit: 2 });
        assertZeroFractionsExcept(gauss.steps, () => false);
        expect(gauss.steps.some((s) => s.operations.some((op) => op.desc.includes("tanpa pecahan")))).toBe(true);

        const gj = runObeReduction(mat, { mode: "gauss-jordan", pivotColLimit: 2 });
        assertZeroFractionsExcept(gj.steps, () => false);
        expect(gj.mat[0].map((c) => c.toString())).toEqual(["1", "0", "2"]);
        expect(gj.mat[1].map((c) => c.toString())).toEqual(["0", "1", "1"]);
    });

    it("menunda pembagian pecahan hingga langkah terakhir pada Gauss-Jordan", () => {
        const mat = [
            [2, 1, 4],
            [1, 3, 5]
        ];
        const gj = runObeReduction(mat, { mode: "gauss-jordan", pivotColLimit: 2 });
        assertZeroFractionsExcept(gj.steps, (s) => s.type === "pivot_norm");
        const firstFracIdx = gj.steps.findIndex((s) => s.mat.some((row) => row.some((c) => c.d > 1)));
        expect(firstFracIdx).toBeGreaterThanOrEqual(gj.steps.length - 2);
        expect(gj.mat[0][2].toString()).toBe("7/5");
        expect(gj.mat[1][2].toString()).toBe("6/5");
    });

    it("memakai kombinasi KPK bulat (5·B2 - 7·B1) saat tidak ada selisih ±1 langsung", () => {
        const mat = [
            [5, 1, 11],
            [7, 2, 16]
        ];
        const res = runObeReduction(mat, { mode: "gauss", pivotColLimit: 2, includeFormulaField: true });
        assertZeroFractionsExcept(res.steps, () => false);
        expect(res.steps.some((s) => s.formula && s.formula.includes("5·B2 - 7·B1"))).toBe(true);
    });

    it("menjaga invarian RREF simbolik symBlock * A === RREF tanpa pecahan di tengah", () => {
        const rawA = [
            [2, 3],
            [5, 7],
            [1, 4]
        ];
        const res = runObeReduction(rawA, { mode: "rref", pivotColLimit: 2, trackSymbolic: true });
        expect(res.rank).toBe(2);
        assertZeroFractionsExcept(res.steps, (s) => s.type === "pivot_norm");

        for (let r = 0; r < rawA.length; r++) {
            for (let c = 0; c < rawA[0].length; c++) {
                let sum = new Frac(0, 1);
                for (let k = 0; k < rawA.length; k++) {
                    sum = sum.add(res.symBlock[r][k].mul(toFracSafe(rawA[k][c])));
                }
                expect(sum.toString()).toBe(res.mat[r][c].toString());
            }
        }
    });

    it("menghitung determinan eksak bebas pecahan untuk entri bulat & eksak untuk pecahan", () => {
        const d1 = runObeReduction(
            [
                [5, 1],
                [7, 2]
            ],
            { mode: "determinant" }
        );
        expect(d1.det.toString()).toBe("3");
        assertZeroFractionsExcept(d1.steps, () => false);

        const d2 = runObeReduction(
            [
                ["1/2", 1],
                ["1/3", 2]
            ],
            { mode: "determinant" }
        );
        expect(d2.det.toString()).toBe("2/3");
    });
});
