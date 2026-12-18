/**
 * OBE-ENGINE.TS - Mesin Terpusat Operasi Baris Elementer (OBE) LinierLab
 * Menangani Eliminasi Gauss (Opsi A), Gauss-Jordan / RREF, RREF Simbolik,
 * serta Determinan OBE secara anti-pecahan dan langkah demi langkah.
 */

import { Frac, formatNumberWithCommas, getGCD, toFracSafe, type FracInput } from "./fraction.ts";

export type ObeMode = "gauss" | "gauss-jordan" | "rref" | "determinant";

export interface ObeOperation {
    formula: string;
    desc: string;
}

export interface ObeStep {
    type: string;
    title: string;
    operations: ObeOperation[];
    desc: string;
    formula?: string;
    mat: Frac[][];
    symBlock?: Frac[][] | null;
}

export interface PendingElimItem {
    r: number;
    factor: Frac | null;
    stepDesc?: string | null;
    stepTitle?: string;
    op: ObeOperation;
    mat: Frac[][];
    symBlock?: Frac[][] | null;
}

export interface AdaptiveElimContext {
    targetRow: number;
    targetCol: number;
    pivotVal: Frac;
    totalCols: number;
    isDet?: boolean;
    method?: string;
    includeFormulaField?: boolean;
}

export interface ObeReductionOptions {
    mode?: ObeMode;
    pivotColLimit?: number | null;
    trackSymbolic?: boolean;
    initialTitle?: string;
    initialDesc?: string;
    initialFormula?: string;
    includeFormulaField?: boolean;
}

export interface ObeReductionResult {
    mat: Frac[][];
    symBlock: Frac[][] | null;
    pivotCols: number[];
    pivotPositions: [number, number][];
    rank: number;
    steps: ObeStep[];
    detSign: number;
    det: Frac | null;
    diagEntries: Frac[];
}

export function cloneFracMatrix(mat: Frac[][]): Frac[][] {
    return mat.map((row) => row.map((cell) => new Frac(cell.n, cell.d)));
}

/**
 * Format rumus & teks OBE agar pecahan (misal 1/2, (-3/5)) dirender vertikal bertumpuk.
 */
export function formatObeFormulaHtml(str: string | null | undefined): string {
    if (!str) return "";
    return str.replace(
        /\(\s*([+-]?\d+)\s*\/\s*(\d+)\s*\)|(?<![bB]\d*)(?<=[+\-·*÷\s]|(?:\/\s*))([+-]?\d+)\/(\d+)(?![0-9/])/g,
        (match, n1?: string, d1?: string, n2?: string, d2?: string) => {
            const hadParens = n1 !== undefined;
            const rawN = hadParens ? n1! : n2!;
            const d = hadParens ? d1! : d2!;
            const isNeg = rawN.startsWith("-");
            const absN = isNeg || rawN.startsWith("+") ? rawN.slice(1) : rawN;
            const fmtN = formatNumberWithCommas(Number(absN));
            const fmtD = formatNumberWithCommas(Number(d));
            const fracHtml = `${isNeg ? "−" : ""}<span class="formula-frac"><span class="formula-frac-num">${fmtN}</span><span class="formula-frac-bar" aria-hidden="true"></span><span class="formula-frac-den">${fmtD}</span></span>`;
            return hadParens && isNeg ? `(${fracHtml})` : fracHtml;
        }
    );
}

/**
 * Memformat operasi baris elementer standar (k·B_target ± m·B_pivot) dengan rapi.
 */
export function formatScaledRowElimOp(
    targetRowIdx: number,
    pivotRowIdx: number,
    rowScaleInt: number,
    pivotFactorFrac: Frac
): string {
    const leftPart = rowScaleInt === 1 ? `B${targetRowIdx + 1}` : `${rowScaleInt}·B${targetRowIdx + 1}`;
    let opPart = "";
    if (pivotFactorFrac.isOne()) {
        opPart = `- B${pivotRowIdx + 1}`;
    } else if (pivotFactorFrac.mul(new Frac(-1, 1)).isOne()) {
        opPart = `+ B${pivotRowIdx + 1}`;
    } else if (pivotFactorFrac.isNegative()) {
        const absF = pivotFactorFrac.mul(new Frac(-1, 1));
        opPart = `+ ${absF.toString()}·B${pivotRowIdx + 1}`;
    } else {
        opPart = `- ${pivotFactorFrac.toString()}·B${pivotRowIdx + 1}`;
    }
    return `${leftPart} ${opPart}`;
}

export function formatRowElimOp(targetRowIdx: number, pivotRowIdx: number, factor: Frac): string {
    return formatScaledRowElimOp(targetRowIdx, pivotRowIdx, 1, factor);
}

function formatIntLinearCheck(a: number, q: number, b: number, rem: number): string {
    const bStr = b < 0 ? `(${b})` : `${b}`;
    const absQ = Math.abs(q);
    const term = absQ === 1 ? bStr : `${absQ}×${bStr}`;
    return `${a} ${q > 0 ? "−" : "+"} ${term} = ${rem}`;
}

export function rowDividesCleanly(rowArr: Frac[], divisor: Frac | null | undefined): boolean {
    if (!divisor || divisor.isZero()) return false;
    return rowArr.every((cell) => cell.div(divisor).d === 1);
}

export function selectSmartPivotRow(mat: Frac[][], startRow: number, col: number): number {
    const m = mat.length;
    if (startRow >= m) return -1;

    const cur = mat[startRow][col];
    const isUnit = (v: Frac) => v.isOne() || (v.n === -1 && v.d === 1);
    const dividesOthersCleanly = (pivotIdx: number) => {
        const pVal = mat[pivotIdx][col];
        if (pVal.isZero() || pVal.d !== 1) return false;
        for (let r = startRow; r < m; r++) {
            if (r === pivotIdx || mat[r][col].isZero()) continue;
            if (mat[r][col].div(pVal).d !== 1) return false;
        }
        return true;
    };

    if (!cur.isZero() && (isUnit(cur) || dividesOthersCleanly(startRow))) {
        return startRow;
    }

    let negOneRow = -1;
    let cleanDivisorRow = -1;
    let cleanDivisorAbs = Infinity;
    let firstNonZero = -1;

    for (let r = startRow + 1; r < m; r++) {
        const val = mat[r][col];
        if (val.isZero()) continue;
        if (firstNonZero === -1) firstNonZero = r;
        if (val.isOne()) return r;
        if (val.n === -1 && val.d === 1 && negOneRow === -1) {
            negOneRow = r;
            continue;
        }
        if (dividesOthersCleanly(r)) {
            const absVal = Math.abs(val.n);
            if (absVal < cleanDivisorAbs) {
                cleanDivisorAbs = absVal;
                cleanDivisorRow = r;
            }
        }
    }

    if (negOneRow !== -1) return negOneRow;
    if (cleanDivisorRow !== -1) return cleanDivisorRow;
    return cur.isZero() ? firstNonZero : startRow;
}

export function clearInitialFractionRows(
    mat: Frac[][],
    totalCols: number,
    sym: Frac[][] | null,
    onStep: (payload: {
        type: string;
        title: string;
        formula: string;
        desc: string;
        opDesc: string;
        mat: Frac[][];
        symBlock: Frac[][] | null;
    }) => void
): void {
    const lcm2 = (a: number, b: number) => (a / getGCD(a, b)) * b;
    for (let r = 0; r < mat.length; r++) {
        let rowLcm = 1;
        const dens: number[] = [];
        for (let c = 0; c < totalCols; c++) {
            const d = mat[r][c].d;
            if (d > 1) {
                dens.push(d);
                rowLcm = lcm2(rowLcm, d);
            }
        }
        if (rowLcm <= 1 || !Number.isSafeInteger(rowLcm) || rowLcm > 10000) continue;
        const scaleFrac = new Frac(rowLcm, 1);
        for (let c = 0; c < totalCols; c++) {
            mat[r][c] = mat[r][c].mul(scaleFrac);
        }
        if (sym) {
            for (let c = 0; c < sym[r].length; c++) {
                sym[r][c] = sym[r][c].mul(scaleFrac);
            }
        }
        const uniqDens = Array.from(new Set(dens)).join(", ");
        const formula = `B${r + 1} · ${rowLcm}`;
        onStep({
            type: "row_scale",
            title: `Sederhanakan Pecahan Baris ${r + 1}`,
            formula,
            desc: `Baris ${r + 1} masih berbentuk pecahan; kalikan dengan KPK penyebut (${rowLcm}) agar menjadi bilangan bulat:`,
            opDesc: `Baris ${r + 1} memiliki penyebut ${uniqDens} (KPK = ${rowLcm}), kalikan ${rowLcm} agar seluruh elemen bulat`,
            mat: cloneFracMatrix(mat),
            symBlock: sym ? cloneFracMatrix(sym) : null
        });
    }
}

export function findIntegerPrepStepForPivot(
    mat: Frac[][],
    startRow: number,
    col: number,
    totalCols: number,
    sym: Frac[][] | null,
    allowEuclidean = false
): {
    type: string;
    title: string;
    formula: string;
    desc: string;
    opDesc: string;
    mat: Frac[][];
    symBlock: Frac[][] | null;
} | null {
    const m = mat.length;
    if (startRow >= m - 1) return null;

    const isUnit = (v: Frac) => v.isOne() || (v.n === -1 && v.d === 1);
    const dividesOthers = (pivotIdx: number) => {
        const pVal = mat[pivotIdx][col];
        if (pVal.isZero() || pVal.d !== 1) return false;
        for (let r = startRow; r < m; r++) {
            if (r === pivotIdx || mat[r][col].isZero()) continue;
            if (mat[r][col].div(pVal).d !== 1) return false;
        }
        return true;
    };

    for (let r = startRow; r < m; r++) {
        const v = mat[r][col];
        if (v.isZero()) continue;
        if (isUnit(v) || dividesOthers(r)) return null;
    }

    const bestIdx = selectSmartPivotRow(mat, startRow, col);
    if (bestIdx !== -1) {
        const bv = mat[bestIdx][col];
        if (rowDividesCleanly(mat[bestIdx], bv) && (!sym || rowDividesCleanly(sym[bestIdx], bv))) {
            return null;
        }
    }

    interface PrepCand {
        target: number;
        source: number;
        q: number;
        a: number;
        b: number;
        rem: number;
        tier: number;
        score: number[];
    }

    const isBetterScore = (cand: PrepCand, best: PrepCand | null) => {
        if (!best) return true;
        for (let i = 0; i < cand.score.length; i++) {
            if (cand.score[i] !== best.score[i]) return cand.score[i] < best.score[i];
        }
        return false;
    };

    let bestCand: PrepCand | null = null;
    for (let target = startRow; target < m; target++) {
        const tv = mat[target][col];
        if (tv.isZero() || tv.d !== 1) continue;
        const a = tv.n;
        for (let source = startRow; source < m; source++) {
            if (source === target) continue;
            const sv = mat[source][col];
            if (sv.isZero() || sv.d !== 1) continue;
            const b = sv.n;

            const qSet = new Set([Math.floor(a / b), Math.ceil(a / b)]);
            for (const q of qSet) {
                if (q === 0 || Math.abs(q) > 5) continue;
                const rem = a - q * b;
                if (rem === 0) continue;

                let tier = 0;
                if (rem === 1) tier = 1;
                else if (rem === -1) tier = 2;
                else {
                    let dividesAll = true;
                    for (let r = startRow; r < m; r++) {
                        if (r === target || mat[r][col].isZero()) continue;
                        if (mat[r][col].d !== 1 || mat[r][col].n % rem !== 0) {
                            dividesAll = false;
                            break;
                        }
                    }
                    if (dividesAll) tier = 3;
                }

                if (tier > 0) {
                    const cand: PrepCand = {
                        target,
                        source,
                        q,
                        a,
                        b,
                        rem,
                        tier,
                        score: [tier, target === startRow ? 0 : 1, Math.abs(q), Math.abs(a)]
                    };
                    if (isBetterScore(cand, bestCand)) bestCand = cand;
                }
            }
        }
    }

    if (!bestCand && allowEuclidean) {
        for (let target = startRow; target < m; target++) {
            const tv = mat[target][col];
            if (tv.isZero() || tv.d !== 1 || Math.abs(tv.n) > 100) continue;
            const a = tv.n;
            for (let source = startRow; source < m; source++) {
                if (source === target) continue;
                const sv = mat[source][col];
                if (sv.isZero() || sv.d !== 1 || Math.abs(sv.n) > 100) continue;
                const b = sv.n;
                if (Math.abs(a) <= Math.abs(b)) continue;
                const q = Math.round(a / b);
                if (q === 0 || Math.abs(q) > 5) continue;
                const rem = a - q * b;
                if (rem === 0 || Math.abs(rem) >= Math.abs(a)) continue;
                const cand: PrepCand = {
                    target,
                    source,
                    q,
                    a,
                    b,
                    rem,
                    tier: 4,
                    score: [4, Math.abs(rem), Math.abs(q), target === startRow ? 0 : 1]
                };
                if (isBetterScore(cand, bestCand)) bestCand = cand;
            }
        }
    }

    if (!bestCand) return null;

    const { target, source, q, a, b, rem, tier } = bestCand;
    const qFrac = new Frac(q, 1);
    for (let c = 0; c < totalCols; c++) {
        mat[target][c] = mat[target][c].sub(qFrac.mul(mat[source][c]));
    }
    if (sym) {
        for (let c = 0; c < sym[target].length; c++) {
            sym[target][c] = sym[target][c].sub(qFrac.mul(sym[source][c]));
        }
    }

    const formula = formatScaledRowElimOp(target, source, 1, qFrac);
    const arithText = formatIntLinearCheck(a, q, b, rem);
    const goalText =
        tier <= 2
            ? `memunculkan angka ${rem} sebagai kandidat pivot`
            : tier === 3
              ? `memunculkan pembagi bulat ${rem}`
              : `memperkecil angka menjadi ${rem}`;

    return {
        type: "eliminate_col",
        title: `Sederhanakan Baris ${target + 1} (Kolom ${col + 1})`,
        formula,
        desc: `Belum ada pivot ±1 atau pembagi bulat di kolom ${col + 1}. Kurangkan/jumlahkan dengan kelipatan bulat terlebih dahulu agar tidak memunculkan pecahan:`,
        opDesc: `Operasikan Baris ${target + 1} (${arithText}) untuk ${goalText} tanpa pecahan`,
        mat: cloneFracMatrix(mat),
        symBlock: sym ? cloneFracMatrix(sym) : null
    };
}

export function buildElimOperation(
    mat: Frac[][],
    r: number,
    targetRow: number,
    targetCol: number,
    totalCols: number,
    sym: Frac[][] | null,
    options: { allowRowScaling?: boolean; isDet?: boolean } = {}
): PendingElimItem {
    const { allowRowScaling = true, isDet = false } = options;
    const targetVal = mat[r][targetCol];
    const pivotVal = mat[targetRow][targetCol];
    const ratio = targetVal.div(pivotVal);

    const canScaleLcm = allowRowScaling && ratio.d > 1 && targetVal.d === 1 && pivotVal.d === 1;

    let formula = "";
    let opDesc = "";
    let effectiveFactor: Frac | null = ratio;
    let stepDescOverride: string | null = null;

    if (canScaleLcm) {
        const k = ratio.d;
        const mSigned = ratio.n;
        const kFrac = new Frac(k, 1);
        const mFrac = new Frac(mSigned, 1);
        for (let c = 0; c < totalCols; c++) {
            mat[r][c] = mat[r][c].mul(kFrac).sub(mat[targetRow][c].mul(mFrac));
        }
        if (sym) {
            for (let c = 0; c < sym[r].length; c++) {
                sym[r][c] = sym[r][c].mul(kFrac).sub(sym[targetRow][c].mul(mFrac));
            }
        }
        formula = formatScaledRowElimOp(r, targetRow, k, mFrac);
        effectiveFactor = null;
        const lcmAbs = Math.abs(k * targetVal.n);
        opDesc = `KPK dari ${Math.abs(targetVal.n)} dan ${Math.abs(pivotVal.n)} adalah ${lcmAbs}; gunakan ${formula} agar elemen (${r + 1}, ${targetCol + 1}) menjadi 0 tanpa pecahan`;
        stepDescOverride = `Eliminasi elemen baris ${r + 1} kolom ${targetCol + 1} menggunakan kombinasi kelipatan bulat agar terhindar dari pecahan:`;
    } else {
        for (let c = 0; c < totalCols; c++) {
            mat[r][c] = mat[r][c].sub(ratio.mul(mat[targetRow][c]));
        }
        if (sym) {
            for (let c = 0; c < sym[r].length; c++) {
                sym[r][c] = sym[r][c].sub(ratio.mul(sym[targetRow][c]));
            }
        }
        formula = formatScaledRowElimOp(r, targetRow, 1, ratio);
        const detSuffix = isDet ? " (nilai determinan tetap)" : "";

        if (ratio.d === 1 && Math.abs(ratio.n) === 1) {
            if (ratio.n === 1) {
                opDesc = `Elemen (${r + 1}, ${targetCol + 1}) sama dengan pivot Baris ${targetRow + 1} (${pivotVal.toString()}), sehingga B${r + 1} − B${targetRow + 1} langsung menjadi 0${detSuffix}`;
            } else {
                opDesc = `Elemen (${r + 1}, ${targetCol + 1}) = ${targetVal.toString()} berlawanan tanda dengan pivot (${pivotVal.toString()}), sehingga B${r + 1} + B${targetRow + 1} langsung menjadi 0${detSuffix}`;
            }
        } else if (ratio.d === 1) {
            const absR = Math.abs(ratio.n);
            const actionWord = ratio.n > 0 ? "kurangkan" : "jumlahkan";
            if (pivotVal.isOne()) {
                opDesc = `Elemen (${r + 1}, ${targetCol + 1}) = ${targetVal.toString()} dan pivot bernilai 1, jadi kalikan Baris ${targetRow + 1} dengan ${absR} lalu ${actionWord} agar menjadi 0${detSuffix}`;
            } else {
                opDesc = `Elemen (${r + 1}, ${targetCol + 1}) = ${targetVal.toString()} dibagi pivot ${pivotVal.toString()} = ${ratio.toString()}, sehingga kalikan Baris ${targetRow + 1} dengan ${absR} untuk mengenolkan${detSuffix}`;
            }
        } else {
            opDesc = `Elemen (${r + 1}, ${targetCol + 1}) = ${targetVal.toString()} dibagi pivot ${pivotVal.toString()} memberi pengali ${ratio.toString()} untuk mengenolkan entri tersebut${detSuffix}`;
        }
    }

    return {
        r,
        factor: effectiveFactor,
        stepDesc: stepDescOverride,
        op: {
            formula,
            desc: opDesc
        },
        mat: cloneFracMatrix(mat),
        symBlock: sym ? cloneFracMatrix(sym) : null
    };
}

export function formatPivotNormalizeOp(targetRow: number, pivotVal: Frac): ObeOperation {
    const rowNum = targetRow + 1;
    const recip = new Frac(1, 1).div(pivotVal);
    const recipStr = recip.toString();
    const formula = recip.isNegative() ? `B${rowNum} · (${recipStr})` : `B${rowNum} · ${recipStr}`;
    let desc = "";
    if (pivotVal.n === -1 && pivotVal.d === 1) {
        desc = `Kalikan Baris ${rowNum} dengan −1 agar tanda pivot berubah menjadi 1 utama`;
    } else if (pivotVal.d === 1 && pivotVal.n > 1) {
        desc = `Bagi seluruh elemen Baris ${rowNum} dengan ${pivotVal.n} (dikali 1/${pivotVal.n}) agar pivot menjadi 1 utama`;
    } else if (pivotVal.d === 1 && pivotVal.n < -1) {
        desc = `Bagi seluruh elemen Baris ${rowNum} dengan ${pivotVal.n} (dikali ${recipStr}) agar pivot menjadi 1 utama`;
    } else {
        desc = `Kalikan Baris ${rowNum} dengan kebalikan pivot (${recipStr}) agar pivot menjadi 1 utama`;
    }
    return { formula, desc };
}

export function emitAdaptiveElimSteps(steps: ObeStep[], pending: PendingElimItem[], ctx: AdaptiveElimContext): void {
    if (!Array.isArray(pending) || pending.length === 0) return;
    const {
        targetRow,
        targetCol,
        pivotVal,
        totalCols,
        isDet = false,
        method = "gauss",
        includeFormulaField = false
    } = ctx;

    const canGroupDense =
        Boolean(pivotVal && pivotVal.isOne()) &&
        totalCols >= 4 &&
        pending.length >= 3 &&
        pending.every((item) => item.factor && item.factor.d === 1 && Math.abs(item.factor.n) <= 5);

    const pushSingle = (p: PendingElimItem) => {
        const desc =
            p.stepDesc ||
            (isDet
                ? `Nolkan elemen baris ${p.r + 1} kolom ${targetCol + 1} tanpa mengubah nilai determinan:`
                : method === "gauss"
                  ? `Nolkan elemen baris ${p.r + 1} kolom ${targetCol + 1} secara berurutan:`
                  : `Nolkan elemen Baris ${p.r + 1} kolom ${targetCol + 1}:`);
        const stepObj: ObeStep = {
            type: "eliminate_col",
            title: p.stepTitle || `Eliminasi Baris ${p.r + 1} (Kolom ${targetCol + 1})`,
            operations: [p.op],
            desc,
            mat: p.mat
        };
        if (p.symBlock !== undefined && p.symBlock !== null) stepObj.symBlock = p.symBlock;
        if (includeFormulaField) stepObj.formula = p.op.formula;
        steps.push(stepObj);
    };

    if (!canGroupDense) {
        pending.forEach(pushSingle);
        return;
    }

    for (let start = 0; start < pending.length; start += 3) {
        const chunk = pending.slice(start, start + 3);
        if (chunk.length === 1) {
            pushSingle(chunk[0]);
            continue;
        }
        const last = chunk[chunk.length - 1];
        const desc = isDet
            ? `Nolkan elemen di bawah pivot kolom ${targetCol + 1} sekaligus tanpa mengubah nilai determinan:`
            : `Karena pivot Baris ${targetRow + 1} sudah bernilai 1 dan pengalinya bulat kecil, eliminasi kolom ${targetCol + 1} dilakukan berurutan:`;
        const stepObj: ObeStep = {
            type: "eliminate_col",
            title: isDet ? `Eliminasi di Bawah Pivot Kolom ${targetCol + 1}` : `Eliminasi Kolom ${targetCol + 1}`,
            operations: chunk.map((p) => p.op),
            desc,
            mat: last.mat
        };
        if (last.symBlock !== undefined && last.symBlock !== null) stepObj.symBlock = last.symBlock;
        if (includeFormulaField) stepObj.formula = chunk.map((p) => p.op.formula).join(" & ");
        steps.push(stepObj);
    }
}

/**
 * Mesin OBE Terpusat untuk:
 * - "gauss" (Eliminasi Gauss Opsi A: berhenti di eselon baris / segitiga atas)
 * - "gauss-jordan" / "rref" (RREF penuh, normalisasi pecahan ditunda di akhir)
 * - "determinant" (reduksi baris segitiga atas tanpa penskalaan baris)
 */
export function runObeReduction(rawMat: FracInput[][], options: ObeReductionOptions = {}): ObeReductionResult {
    const {
        mode = "rref",
        pivotColLimit = null,
        trackSymbolic = false,
        initialTitle = "Matriks Awal",
        initialDesc = "",
        initialFormula,
        includeFormulaField = false
    } = options;

    const m = rawMat.length;
    const totalCols = rawMat[0].length;
    const colLimit = pivotColLimit === null ? totalCols : Math.min(pivotColLimit, totalCols);

    const mat: Frac[][] = rawMat.map((rArr) => rArr.map((v) => toFracSafe(v)));
    const sym: Frac[][] | null =
        trackSymbolic && mode !== "determinant"
            ? Array.from({ length: m }, (_, r) => Array.from({ length: m }, (_, c) => new Frac(r === c ? 1 : 0, 1)))
            : null;

    const steps: ObeStep[] = [];
    const initialStep: ObeStep = {
        type: "initial",
        title: initialTitle,
        operations: [],
        desc: initialDesc,
        mat: cloneFracMatrix(mat)
    };
    if (sym) initialStep.symBlock = cloneFracMatrix(sym);
    if (initialFormula !== undefined) initialStep.formula = initialFormula;
    steps.push(initialStep);

    const pivotCols: number[] = [];
    const pivotPositions: [number, number][] = [];

    if (mode === "determinant") {
        let sign = 1;
        let det = new Frac(1, 1);

        for (let col = 0; col < m; col++) {
            let pivotRow = selectSmartPivotRow(mat, col, col);
            if (pivotRow === -1) {
                steps.push({
                    type: "det_zero",
                    title: `Kolom ${col + 1} Tidak Memiliki Pivot Tak Nol`,
                    desc: `Semua elemen pada kolom ${col + 1} dari baris ${col + 1} ke bawah bernilai 0, sehingga terdapat elemen diagonal utama bernilai 0 dan det(MK) = 0.`,
                    operations: [],
                    mat: cloneFracMatrix(mat)
                });
                return {
                    mat,
                    symBlock: null,
                    pivotCols,
                    pivotPositions,
                    rank: pivotCols.length,
                    steps,
                    detSign: sign,
                    det: new Frac(0, 1),
                    diagEntries: []
                };
            }

            // Pada determinan hanya pakai B_target ± q·B_source agar determinan tidak berubah skala
            for (let prepCount = 0; prepCount < 2; prepCount++) {
                const prepStep = findIntegerPrepStepForPivot(mat, col, col, totalCols, null, true);
                if (!prepStep) break;
                steps.push({
                    type: prepStep.type,
                    title: prepStep.title,
                    desc: `${prepStep.desc} (nilai determinan tetap)`,
                    operations: [{ formula: prepStep.formula, desc: `${prepStep.opDesc} (determinan tetap)` }],
                    mat: prepStep.mat
                });
                pivotRow = selectSmartPivotRow(mat, col, col);
                if (pivotRow === -1) break;
            }
            if (pivotRow === -1) {
                return {
                    mat,
                    symBlock: null,
                    pivotCols,
                    pivotPositions,
                    rank: pivotCols.length,
                    steps,
                    detSign: sign,
                    det: new Frac(0, 1),
                    diagEntries: []
                };
            }

            if (pivotRow !== col) {
                const tmp = mat[col];
                mat[col] = mat[pivotRow];
                mat[pivotRow] = tmp;
                sign = -sign;
                steps.push({
                    type: "pivot_swap",
                    title: `Pertukaran Baris (Tanda × −1)`,
                    desc: `Tukar Baris ${col + 1} dengan Baris ${pivotRow + 1} agar pivot tak nol atau lebih sederhana; tanda determinan saat ini = ${sign < 0 ? "−1" : "+1"}.`,
                    operations: [
                        {
                            formula: `B${col + 1} ↔ B${pivotRow + 1}`,
                            desc: `Kalikan faktor tanda dengan −1 (tanda kini ${sign < 0 ? "−" : "+"})`
                        }
                    ],
                    mat: cloneFracMatrix(mat)
                });
            }

            const pivot = mat[col][col];
            det = det.mul(pivot);
            pivotCols.push(col);
            pivotPositions.push([col, col]);

            const pending: PendingElimItem[] = [];
            for (let r = col + 1; r < m; r++) {
                if (mat[r][col].isZero()) continue;
                pending.push(
                    buildElimOperation(mat, r, col, col, totalCols, null, {
                        allowRowScaling: false,
                        isDet: true
                    })
                );
            }
            emitAdaptiveElimSteps(steps, pending, {
                targetRow: col,
                targetCol: col,
                pivotVal: pivot,
                totalCols,
                isDet: true,
                includeFormulaField
            });
        }

        const diagEntries = Array.from({ length: m }, (_, i) => mat[i][i]);
        const finalDet = sign < 0 ? det.mul(new Frac(-1, 1)) : det;
        return {
            mat,
            symBlock: null,
            pivotCols,
            pivotPositions,
            rank: pivotCols.length,
            steps,
            detSign: sign,
            det: finalDet,
            diagEntries
        };
    }

    // Mode "gauss", "gauss-jordan", atau "rref": bersihkan pecahan input di awal jika ada
    clearInitialFractionRows(mat, totalCols, sym, (s) => {
        const stepObj: ObeStep = {
            type: s.type,
            title: s.title,
            operations: [{ formula: s.formula, desc: s.opDesc }],
            desc: s.desc,
            mat: s.mat
        };
        if (s.symBlock) stepObj.symBlock = s.symBlock;
        if (includeFormulaField) stepObj.formula = s.formula;
        steps.push(stepObj);
    });

    const canDivideSelfCleanly = (rIdx: number, val: Frac) =>
        !val.isZero() &&
        !val.isOne() &&
        ((val.n === -1 && val.d === 1) ||
            (rowDividesCleanly(mat[rIdx], val) && (!sym || rowDividesCleanly(sym[rIdx], val))));

    const normalizePivotRow = (targetRow: number, targetCol: number, isDeferredFinal = false) => {
        const pivotVal = mat[targetRow][targetCol];
        if (pivotVal.isOne()) return;
        for (let c = 0; c < totalCols; c++) {
            mat[targetRow][c] = mat[targetRow][c].div(pivotVal);
        }
        if (sym) {
            for (let c = 0; c < m; c++) {
                sym[targetRow][c] = sym[targetRow][c].div(pivotVal);
            }
        }
        const { formula: opStr, desc: opDesc } = formatPivotNormalizeOp(targetRow, pivotVal);
        const desc =
            isDeferredFinal && pivotVal.d === 1 && Math.abs(pivotVal.n) > 1
                ? `Seluruh elemen di atas dan di bawah pivot kolom ${targetCol + 1} sudah 0; langkah terakhir membagi baris ${targetRow + 1} dengan ${pivotVal.toString()} agar pivot menjadi 1 utama:`
                : `Jadikan elemen pivot baris ${targetRow + 1} kolom ${targetCol + 1} menjadi 1 utama:`;
        const stepObj: ObeStep = {
            type: "pivot_norm",
            title: `Normalisasi Pivot Utama Baris ${targetRow + 1}`,
            operations: [{ formula: opStr, desc: opDesc }],
            desc,
            mat: cloneFracMatrix(mat)
        };
        if (sym) stepObj.symBlock = cloneFracMatrix(sym);
        if (includeFormulaField) stepObj.formula = opStr;
        steps.push(stepObj);
    };

    const methodLabel = mode === "gauss" ? "gauss" : "gauss-jordan";

    const eliminateRowRange = (targetRow: number, targetCol: number, rowStart: number, rowEnd: number, reverseOrder = false) => {
        const stepDir = reverseOrder ? -1 : 1;
        const startIdx = reverseOrder ? rowEnd - 1 : rowStart;
        const endCond = (r: number) => (reverseOrder ? r >= rowStart : r < rowEnd);
        const pivotVal = mat[targetRow][targetCol];
        const pending: PendingElimItem[] = [];
        for (let r = startIdx; endCond(r); r += stepDir) {
            if (r === targetRow || mat[r][targetCol].isZero()) continue;
            pending.push(
                buildElimOperation(mat, r, targetRow, targetCol, totalCols, sym, {
                    allowRowScaling: true,
                    isDet: false
                })
            );
        }
        emitAdaptiveElimSteps(steps, pending, {
            targetRow,
            targetCol,
            pivotVal,
            totalCols,
            isDet: false,
            method: methodLabel,
            includeFormulaField
        });
    };

    // Fase 1: Eliminasi maju bebas pecahan
    let row = 0;
    for (let col = 0; col < colLimit && row < m; col++) {
        const curVal = mat[row][col];
        const curCleanRow = canDivideSelfCleanly(row, curVal);
        let pivotRow = row;

        if (!curCleanRow) {
            pivotRow = selectSmartPivotRow(mat, row, col);
            if (pivotRow === -1) continue;

            const prepStep = findIntegerPrepStepForPivot(mat, row, col, totalCols, sym, false);
            if (prepStep) {
                const prepObj: ObeStep = {
                    type: prepStep.type,
                    title: prepStep.title,
                    operations: [{ formula: prepStep.formula, desc: prepStep.opDesc }],
                    desc: prepStep.desc,
                    mat: prepStep.mat
                };
                if (prepStep.symBlock) prepObj.symBlock = prepStep.symBlock;
                if (includeFormulaField) prepObj.formula = prepStep.formula;
                steps.push(prepObj);

                pivotRow = selectSmartPivotRow(mat, row, col);
                if (pivotRow === -1) continue;
            }
        }

        if (pivotRow !== row) {
            const wasZeroPivot = mat[row][col].isZero();
            const tmp = mat[row];
            mat[row] = mat[pivotRow];
            mat[pivotRow] = tmp;
            if (sym) {
                const tmpS = sym[row];
                sym[row] = sym[pivotRow];
                sym[pivotRow] = tmpS;
            }
            const swapFormula = `B${row + 1} ↔ B${pivotRow + 1}`;
            const swapStep: ObeStep = {
                type: "pivot_swap",
                title: `Pertukaran Baris (Pivot Kolom ${col + 1})`,
                operations: [
                    {
                        formula: swapFormula,
                        desc: wasZeroPivot
                            ? `Tukar posisi Baris ${row + 1} dengan Baris ${pivotRow + 1} karena elemen pivot bernilai 0`
                            : `Tukar posisi Baris ${row + 1} dengan Baris ${pivotRow + 1} agar angka ${mat[row][col].toString()} menjadi pivot dan eliminasi tetap bulat`
                    }
                ],
                desc: wasZeroPivot
                    ? `Pindahkan baris non-nol ke baris ${row + 1}:`
                    : `Tukar baris agar eliminasi kolom ${col + 1} dapat memakai bilangan bulat:`,
                mat: cloneFracMatrix(mat)
            };
            if (sym) swapStep.symBlock = cloneFracMatrix(sym);
            if (includeFormulaField) swapStep.formula = swapFormula;
            steps.push(swapStep);
        }

        const pVal = mat[row][col];
        const hasLowerNonZero = mat.slice(row + 1).some((rArr) => !rArr[col].isZero());
        if ((mode !== "gauss" || hasLowerNonZero) && canDivideSelfCleanly(row, pVal)) {
            normalizePivotRow(row, col, false);
        }

        eliminateRowRange(row, col, row + 1, m, false);

        pivotCols.push(col);
        pivotPositions.push([row, col]);
        row++;
    }

    // Fase 2 (Gauss-Jordan / RREF): Eliminasi ke atas dulu memakai operasi bulat (tunda pembagian pecahan),
    // lalu normalkan pivot tersisa yang bukan 1 pada langkah paling akhir.
    if (mode !== "gauss") {
        for (let i = pivotPositions.length - 1; i >= 0; i--) {
            const [pRow, pCol] = pivotPositions[i];
            if (canDivideSelfCleanly(pRow, mat[pRow][pCol])) {
                normalizePivotRow(pRow, pCol, false);
            }
            eliminateRowRange(pRow, pCol, 0, pRow, true);
        }
        for (let i = 0; i < pivotPositions.length; i++) {
            const [pRow, pCol] = pivotPositions[i];
            if (!mat[pRow][pCol].isOne()) {
                normalizePivotRow(pRow, pCol, true);
            }
        }
    }

    return {
        mat,
        symBlock: sym,
        pivotCols,
        pivotPositions,
        rank: pivotCols.length,
        steps,
        detSign: 1,
        det: null,
        diagEntries: []
    };
}
