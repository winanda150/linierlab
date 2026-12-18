import { describe, expect, it } from "vitest";
import {
    computeRREF,
    computeDeterminant,
    computeEuclideanSpace,
    analyzeLinearCombination,
    analyzeSpanAndIndependence,
    analyzeMatrixSubspaces,
    evaluateSubspaceCase
} from "../src/modules/vector-space/index.js";

describe("Ruang Vektor, Basis, Rank & Nulitas (vector-space/)", () => {
    it("menghitung Ruang Euclides R⁴ (panjang, jarak, inner product)", () => {
        const res = computeEuclideanSpace([1, 1, 2, 3], [2, 2, 1, 1], 2);
        expect(res.dotUV.toString()).toBe("9");
        expect(res.normU.text).toBe("√15");
        expect(res.distance.text).toBe("√7");
    });

    it("menguji kombinasi linear, membangun (span), bebas linear & determinan", () => {
        const lc = analyzeLinearCombination(
            [
                [2, 4, 0],
                [1, -1, 3]
            ],
            [4, 2, 6]
        );
        expect(lc.isLinearComb).toBe(true);

        const basisMat = [
            [1, 1, 0],
            [1, 0, 1],
            [0, 1, 1]
        ];
        expect(computeDeterminant(basisMat).toString()).toBe("-2");

        const dep = analyzeSpanAndIndependence([
            [-1, 3, 2],
            [1, 1, -1],
            [2, -6, -4]
        ]);
        expect(dep.isIndependent).toBe(false);
    });

    it("menghitung Basis Ruang Kolom, Ruang Baris, Null Space & Teorema Rank-Nulitas", () => {
        const sub = analyzeMatrixSubspaces([
            [2, 1, -2, -2],
            [1, -1, 2, -1],
            [-1, 2, -4, 1],
            [3, 0, 0, -3]
        ]);
        expect(sub.rank).toBe(2);
        expect(sub.nullity).toBe(2);
        expect(sub.rank + sub.nullity).toBe(4);
        expect(sub.nullSpaceBasis.length).toBe(2);
    });

    it("mengevaluasi uji 4 syarat subruang & computeRREF", () => {
        const w = evaluateSubspaceCase("mat_zero_diag", { a1: 3, a2: -2, b1: 5, b2: 4, k: 2 });
        expect(w.isSubspace).toBe(true);

        const d = evaluateSubspaceCase("mat_det_zero", { a: 3, b: 1 });
        expect(d.isSubspace).toBe(false);

        const rrefRes = computeRREF(
            [
                [1, 2, 3],
                [2, 4, 6]
            ],
            2
        );
        expect(rrefRes.rank).toBe(1);
    });
});
