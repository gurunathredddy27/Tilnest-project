import type { CorrelationMatrix, RiskVariable, RISK_VARIABLES } from "./monte-carlo-types";

// ── Default Correlation Matrix ──
// Based on climate risk literature: carbon price and stranded assets are positively correlated;
// revenue and physical risks have mild positive correlation with each other;
// carbon price is negatively correlated with revenue (transition costs reduce revenue);
// interest rate shocks correlate positively with revenue risk (macro stress).

const DEFAULT_CORRELATION: CorrelationMatrix = [
  // Carbon   Stranded  Revenue   PhysEAL   BI      IntRate
  [1.0,      0.60,    -0.30,    0.10,     0.10,  -0.20],  // Carbon
  [0.60,     1.0,     -0.40,    0.05,     0.05,  -0.15],  // Stranded
  [-0.30,   -0.40,     1.0,     0.20,     0.25,   0.30],  // Revenue
  [0.10,     0.05,     0.20,    1.0,      0.80,   0.10],  // PhysEAL
  [0.10,     0.05,     0.25,    0.80,     1.0,    0.10],  // BI
  [-0.20,   -0.15,     0.30,    0.10,     0.10,   1.0],   // IntRate
];

export function getDefaultCorrelationMatrix(): CorrelationMatrix {
  return DEFAULT_CORRELATION.map((row) => [...row]);
}

// ── Cholesky Decomposition ──
// Decomposes a positive-definite symmetric matrix A into L × L^T
// where L is lower triangular.

export function choleskyDecomposition(matrix: number[][]): number[][] {
  const n = matrix.length;
  const L: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) {
        sum += L[i][k] * L[j][k];
      }
      if (i === j) {
        const diag = matrix[i][i] - sum;
        if (diag <= 0) {
          throw new Error(
            `Cholesky decomposition failed: non-positive diagonal at [${i}][${i}] value=${diag}. Matrix may not be positive-definite.`
          );
        }
        L[i][j] = Math.sqrt(diag);
      } else {
        L[i][j] = (matrix[i][j] - sum) / L[j][j];
      }
    }
  }
  return L;
}

// ── Box-Muller Transform ──
// Generates independent standard normal random variables.

export function boxMullerNormal(random: () => number = Math.random): number {
  let u1 = 0;
  let u2 = 0;
  // Avoid log(0)
  while (u1 === 0) u1 = random();
  while (u2 === 0) u2 = random();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

// ── Correlated Normal Samples ──
// Takes the Cholesky factor L and independent standard normals Z,
// returns correlated normals: Z_correlated = L × Z.

export function correlatedNormals(L: number[][], zIndependent: number[]): number[] {
  const n = L.length;
  const result = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      result[i] += L[i][j] * zIndependent[j];
    }
  }
  return result;
}

// ── Inverse Normal CDF (Probit) ──
// Abramowitz & Stegun approximation, accurate to ~1.5×10⁻⁷.

export function inverseNormalCDF(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p === 0.5) return 0;

  const a1 = -3.969683028665376e1;
  const a2 = 2.209460984245205e2;
  const a3 = -2.759285104469687e2;
  const a4 = 1.383577518672690e2;
  const a5 = -3.066479806614716e1;
  const a6 = 2.506628277459239e0;
  const b1 = -5.447609879822406e1;
  const b2 = 1.615858368580409e2;
  const b3 = -1.556989798598866e2;
  const b4 = 6.680131188771972e1;
  const b5 = -1.328068155288572e1;
  const c1 = -7.784894002430293e-3;
  const c2 = -3.223964580411365e-1;
  const c3 = -2.400758277161838e0;
  const c4 = -2.549732539343734e0;
  const c5 = 4.374664141464968e0;
  const c6 = 2.938163982698783e0;
  const d1 = 7.784695709041462e-3;
  const d2 = 3.224671290700398e-1;
  const d3 = 2.445134137142996e0;
  const d4 = 3.754408661907416e0;

  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  let q: number;
  let r: number;

  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
      ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  } else if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (((((a1 * r + a2) * r + a3) * r + a4) * r + a5) * r + a6) * q /
      (((((b1 * r + b2) * r + b3) * r + b4) * r + b5) * r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
      ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  }
}

// ── Inverse Log-Normal CDF ──
// If X ~ LogNormal(μ, σ), then ln(X) ~ Normal(μ, σ).

export function inverseLogNormalCDF(p: number, mu: number, sigma: number): number {
  const z = inverseNormalCDF(p);
  return Math.exp(mu + sigma * z);
}

// ── Inverse Beta CDF (approximation via normal) ──
// For moderate α, β (≥1), uses a normal approximation with matching mean/variance.

export function inverseBetaCDF(p: number, alpha: number, beta: number): number {
  const mean = alpha / (alpha + beta);
  const variance = (alpha * beta) / ((alpha + beta) ** 2 * (alpha + beta + 1));
  const sigma = Math.sqrt(variance);
  // Normal approximation
  const z = inverseNormalCDF(p);
  const raw = mean + sigma * z;
  // Clamp to [0, 1]
  return Math.max(0, Math.min(1, raw));
}

// ── Validate correlation matrix ──

export function validateCorrelationMatrix(matrix: number[][]): boolean {
  const n = matrix.length;
  if (n === 0) return false;
  for (let i = 0; i < n; i++) {
    if (matrix[i].length !== n) return false;
    if (Math.abs(matrix[i][i] - 1.0) > 1e-10) return false;
    for (let j = 0; j < i; j++) {
      if (Math.abs(matrix[i][j] - matrix[j][i]) > 1e-10) return false;
      if (Math.abs(matrix[i][j]) > 1.0) return false;
    }
  }
  return true;
}
