import { describe, expect, it } from "vitest";
import { Frac, floatToFrac, normalizeNumericToken, parseNumericInput, toFracSafe } from "../src/core/fraction.ts";
import { simplifySqrtFrac, parseVectorNotation, parseLinearVarExpr } from "../src/core/math-helpers.ts";

describe("Aritmatika Pecahan Eksak (fraction.ts)", () => {
    it("mereduksi pecahan dan menjaga penyebut positif", () => {
        const f = new Frac(6, -8);
        expect(f.n).toBe(-3);
        expect(f.d).toBe(4);
        expect(f.toString()).toBe("-3/4");
    });

    it("mengonversi desimal berulang dan format ribuan Indonesia", () => {
        expect(floatToFrac(1 / 3).toString()).toBe("1/3");
        expect(normalizeNumericToken("1.450.000,5")).toBe("1450000.5");
        expect(parseNumericInput(" 3 / 4 ")).toEqual({ valid: true, value: "3/4" });
        expect(toFracSafe("0,25").toString()).toBe("1/4");
    });
});

describe("Helper Akar & Parser Notasi (math-helpers.ts)", () => {
    it("menyederhanakan bentuk akar eksak", () => {
        const s1 = simplifySqrtFrac(new Frac(72, 1));
        expect(s1.text).toBe("6√2");
        const s2 = simplifySqrtFrac(new Frac(25, 4));
        expect(s2.isExactRational).toBe(true);
        expect(s2.text).toBe("5/2");
    });

    it("mem-parsing notasi basis i, j, k dan tuple", () => {
        expect(parseVectorNotation("3i - 2j + 7k", 3)).toEqual(["3", "-2", "7"]);
        expect(parseVectorNotation("(1, -3)", 2)).toEqual(["1", "-3"]);
    });

    it("mem-parsing ekspresi linear 1 variabel", () => {
        const parsed = parseLinearVarExpr("11 - a");
        expect(parsed.varName).toBe("a");
        expect(parsed.coef.toString()).toBe("-1");
        expect(parsed.constant.toString()).toBe("11");
    });
});
