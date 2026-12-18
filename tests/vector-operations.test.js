import { describe, expect, it } from "vitest";
import {
    computeVectorLinearOp,
    computeVectorMagnitudeMode,
    computeTwoPointsVector,
    computeVectorEquality,
    computeDisplacementStory,
    computeVector3DPlotMode
} from "../src/modules/vector-operations.js";

const stripHtml = (html) =>
    String(html)
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();

describe("Operasi Vektor R² & R³ (vector-operations.js)", () => {
    it("menghitung kombinasi linear, besar vektor eksak, dan vektor dua titik", () => {
        const opRes = computeVectorLinearOp(["-8", "6"], ["12", "10"], "3", "4", "sub");
        expect(opRes.success).toBe(true);
        const resultVec = opRes.plotData.vectors.find((v) => v.isResult);
        expect([resultVec.x, resultVec.y]).toEqual([-72, -22]);

        const magRes = computeVectorMagnitudeMode(["7", "24"]);
        expect(magRes.success).toBe(true);
        expect(stripHtml(magRes.summaryValueHtml)).toContain("25");

        const tpRes = computeTwoPointsVector(["1", "2", "3"], ["4", "6", "1"]);
        expect(tpRes.success).toBe(true);
        expect(stripHtml(tpRes.kesimpulanLines[0])).toContain("(3, 4, -2)");
    });

    it("menyelesaikan kesamaan dua vektor & soal perpindahan", () => {
        const eqRes = computeVectorEquality(["11 - a", "5 - b"], ["a + 5", "b - 8"], "a + b");
        expect(eqRes.success).toBe(true);
        const eqText = stripHtml(eqRes.summaryValueHtml);
        expect(eqText).toContain("a = 3");
        expect(eqText).toContain("a + b = 9 1 2");

        const storyRes = computeDisplacementStory(["0", "0"], [
            { kind: "dir", dir: "east", scale: "5" },
            { kind: "dir", dir: "north", scale: "3" }
        ]);
        expect(storyRes.success).toBe(true);
        expect(stripHtml(storyRes.summaryValueHtml)).toContain("(5, 3)");
    });

    it("merender visualisasi vektor 3D (soal 1A, 1B, 1C)", () => {
        const rA = computeVector3DPlotMode([
            ["1", "0", "0"],
            ["0", "1", "0"],
            ["0", "0", "1"]
        ]);
        expect(rA.success).toBe(true);
        expect(rA.steps[0].title).toBe("Gambarkan Vektor i = (1, 0, 0)");
        expect(rA.steps[0].title).not.toContain("<");
        const rAText = stripHtml(rA.summaryValueHtml);
        expect(rAText).toContain("i = (1, 0, 0)");
        expect(rAText).toContain("j = (0, 1, 0)");
        expect(rAText).toContain("k = (0, 0, 1)");
        expect(rA.customPlotHtml).toContain("<svg");

        const rB = computeVector3DPlotMode([
            ["2", "4", "6"],
            ["3", "-1", "2"],
            ["-1", "-2", "5"]
        ]);
        expect(rB.success).toBe(true);
        expect(rB.steps.length).toBe(3);
        expect(rB.customPlotHtml).toContain("<svg");
    });
});
