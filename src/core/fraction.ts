/**
 * FRACTION.TS - Modul Inti Aritmatika Pecahan Eksak & Pemformatan Angka
 */

export type FracInput = Frac | number | string;

export interface NumericParseResult {
    valid: boolean;
    value?: number | string;
}

export function getGCD(a: number, b: number): number {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b > 0) {
        const temp = b;
        b = a % b;
        a = temp;
    }
    return a || 1;
}

export class Frac {
    public n: number;
    public d: number;

    constructor(n: number, d = 1) {
        if (d === 0) throw new Error("Penyebut tidak boleh 0");
        if (d < 0) {
            n = -n;
            d = -d;
        }
        const g = getGCD(n, d);
        this.n = Math.round(n / g);
        this.d = Math.round(d / g);
        if (this.n === 0) this.n = 0;
    }

    add(o: Frac): Frac {
        return new Frac(this.n * o.d + o.n * this.d, this.d * o.d);
    }

    sub(o: Frac): Frac {
        return new Frac(this.n * o.d - o.n * this.d, this.d * o.d);
    }

    mul(o: Frac): Frac {
        return new Frac(this.n * o.n, this.d * o.d);
    }

    div(o: Frac): Frac {
        if (o.isZero()) throw new Error("Pembagian dengan pecahan bernilai 0 tidak terdefinisi");
        return new Frac(this.n * o.d, this.d * o.n);
    }

    isZero(): boolean {
        return this.n === 0;
    }

    isOne(): boolean {
        return this.n === 1 && this.d === 1;
    }

    isNegative(): boolean {
        return this.n < 0;
    }

    toString(): string {
        if (this.d === 1) return `${this.n}`;
        return `${this.n}/${this.d}`;
    }

    toHtml(): string {
        if (this.d === 1) return `<span>${formatNumberWithCommas(this.n)}</span>`;
        const sign = this.n < 0 ? "−" : "";
        return `
        <span class="matrix-frac">
          ${sign ? `<span class="frac-sign">${sign}</span>` : ""}
          <span class="frac-stack">
            <span class="frac-num">${formatNumberWithCommas(Math.abs(this.n))}</span>
            <span class="frac-bar" aria-hidden="true"></span>
            <span class="frac-den">${formatNumberWithCommas(this.d)}</span>
          </span>
        </span>
      `;
    }

    // Format pecahan vertikal bertumpuk untuk notasi matematika
    toMathDisplayHtml(_useParens = false): string {
        if (this.d === 1) return `<span>${formatNumberWithCommas(this.n)}</span>`;
        const sign = this.n < 0 ? "−" : "";
        const absN = Math.abs(this.n);
        return `
        <span class="inline-stacked-frac">
          ${sign ? `<span class="inline-frac-sign">${sign}</span>` : ""}
          <span class="inline-frac-stack">
            <span class="inline-frac-num">${formatNumberWithCommas(absN)}</span>
            <span class="inline-frac-bar" aria-hidden="true"></span>
            <span class="inline-frac-den">${formatNumberWithCommas(this.d)}</span>
          </span>
        </span>
      `;
    }
}

// Konversi bilangan desimal / float menjadi pecahan eksak Frac
export function floatToFrac(x: number, maxDen = 1000000): Frac | null {
    if (isNaN(x) || !isFinite(x)) return null;
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    if (Math.abs(x - Math.round(x)) < 1e-10) {
        return new Frac(sign * Math.round(x), 1);
    }

    const str = x.toString();
    if (str.includes(".") && !str.includes("e")) {
        const decDigits = str.split(".")[1].length;
        if (decDigits <= 6) {
            const scale = Math.pow(10, decDigits);
            const n = Math.round(x * scale);
            return new Frac(sign * n, scale);
        }
    }

    // Algoritma pecahan berlanjut (Continued Fractions) untuk desimal berulang
    let h1 = 1;
    let h0 = 0;
    let k1 = 0;
    let k0 = 1;
    let b = x;
    let iter = 0;
    while (iter++ < 25 && isFinite(b)) {
        const a = Math.floor(b);
        const h2 = a * h1 + h0;
        const k2 = a * k1 + k0;
        if (k2 > maxDen && k1 > 0) break;
        h0 = h1;
        h1 = h2;
        k0 = k1;
        k1 = k2;
        if (Math.abs(x - h1 / k1) < 1e-9 || k1 > maxDen) break;
        if (Math.abs(b - a) < 1e-12) break;
        b = 1 / (b - a);
    }

    return new Frac(sign * h1, k1);
}

/**
 * Menormalkan string angka tunggal (termasuk pemisah ribuan penuh seperti 1.450.000 atau 1,450,000)
 * menjadi string angka standar JS ("1450000", "1450000.5", "0.5"). Mengembalikan null jika tidak valid.
 */
export function normalizeNumericToken(raw: string): string | null {
    if (typeof raw !== "string") return null;
    let s = raw.trim().replace(/[−–—]/g, "-");
    if (!s) return null;

    // Pemisah ribuan spasi yang konsisten (misal "1 450 000" atau "1 450 000,5")
    if (/^[+-]?\d{1,3}(?:[ \u00A0]\d{3})+(?:[.,]\d+)?$/.test(s)) {
        s = s.replace(/[ \u00A0]/g, "");
    }

    // Format ribuan Indonesia bertitik: minimal 2 grup ribuan (1.450.000) atau campuran titik+koma (1.450,5)
    if (/^[+-]?\d{1,3}(?:\.\d{3}){2,}(?:,\d+)?$/.test(s) || /^[+-]?\d{1,3}(?:\.\d{3})+,\d+$/.test(s)) {
        s = s.replace(/\./g, "").replace(",", ".");
    } else if (/^[+-]?\d{1,3}(?:,\d{3}){2,}(?:\.\d+)?$/.test(s) || /^[+-]?\d{1,3}(?:,\d{3})+\.\d+$/.test(s)) {
        // Format ribuan internasional berkoma: minimal 2 grup ribuan (1,450,000) atau campuran koma+titik (1,450.5)
        s = s.replace(/,/g, "");
    } else {
        // Angka desimal atau bulat biasa (koma desimal tunggal diubah menjadi titik)
        s = s.replace(/,/g, ".");
    }

    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) {
        return null;
    }
    return s;
}

/**
 * Mem-parsing input sel matriks (bulat, desimal, ribuan/jutaan, atau pecahan a/b).
 * Mengembalikan { valid: true, value: number|string } atau { valid: false }.
 */
export function parseNumericInput(raw: unknown): NumericParseResult {
    if (typeof raw === "number") {
        return Number.isFinite(raw) ? { valid: true, value: raw } : { valid: false };
    }
    if (typeof raw !== "string") {
        return { valid: false };
    }

    const trimmed = raw.trim();
    if (!trimmed) {
        return { valid: false };
    }

    if (trimmed.includes("/")) {
        const parts = trimmed.split("/");
        if (parts.length !== 2) return { valid: false };
        const topNorm = normalizeNumericToken(parts[0]);
        const botNorm = normalizeNumericToken(parts[1]);
        if (topNorm === null || botNorm === null) return { valid: false };
        const topNum = Number(topNorm);
        const botNum = Number(botNorm);
        if (!Number.isFinite(topNum) || !Number.isFinite(botNum) || botNum === 0) {
            return { valid: false };
        }
        return { valid: true, value: `${topNorm}/${botNorm}` };
    }

    const norm = normalizeNumericToken(trimmed);
    if (norm === null) return { valid: false };
    const num = Number(norm);
    if (!Number.isFinite(num)) return { valid: false };
    return { valid: true, value: num };
}

// Konversi aman angka atau string pecahan (misal "1/2", "1.450.000", 0.5, 3) ke objek Frac
export function toFracSafe(v: unknown): Frac {
    if (v instanceof Frac) return new Frac(v.n, v.d);
    if (typeof v === "string") {
        const parsed = parseNumericInput(v);
        if (!parsed.valid) return new Frac(0, 1);
        if (typeof parsed.value === "string" && parsed.value.includes("/")) {
            const [pTop, pBot] = parsed.value.split("/");
            const fTop = floatToFrac(Number(pTop));
            const fBot = floatToFrac(Number(pBot));
            if (fTop && fBot && !fBot.isZero()) return fTop.div(fBot);
            return new Frac(0, 1);
        }
        return floatToFrac(Number(parsed.value)) || new Frac(0, 1);
    }
    const num = Number(v);
    if (isNaN(num)) return new Frac(0, 1);
    return floatToFrac(num) || new Frac(0, 1);
}

// Format angka dengan pemisah ribuan koma (contoh: 3000 -> 3,000, 10457.575 -> 10,457.575)
export function formatNumberWithCommas(num: number | null | undefined): string {
    if (num === null || num === undefined || isNaN(num) || !isFinite(num)) {
        return "0";
    }
    let str: string;
    if (Number.isInteger(num)) {
        str = num.toString();
    } else if (Math.abs(num) > 0 && Math.abs(num) < 1e-8) {
        str = parseFloat(num.toPrecision(8)).toString();
    } else {
        str = parseFloat(num.toFixed(8)).toString();
    }

    if (str.includes("e") || str.includes("E")) {
        return str;
    }

    const isNegative = str.startsWith("-");
    if (isNegative) str = str.slice(1);

    const parts = str.split(".");
    const intPart = parts[0];
    const decPart = parts[1];

    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const sign = isNegative ? "-" : "";

    return decPart !== undefined ? `${sign}${formattedInt}.${decPart}` : `${sign}${formattedInt}`;
}
