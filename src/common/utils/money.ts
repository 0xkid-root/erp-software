/**
 * Money helpers shared by every module that adds or rounds rupee amounts.
 * Amounts are converted to integer paise before any rounding so binary
 * floating point noise (0.1 + 0.2, 1.005 × 100) never reaches totals.
 */

export function toPaise(amount: number): number {
  if (!Number.isFinite(amount)) return 0
  // Normalising to 15 significant digits removes binary noise such as
  // 1.005 * 100 = 100.49999999999999 before rounding half paise away from zero.
  const scaled = Number((Math.abs(amount) * 100).toPrecision(15))
  return Math.sign(amount) * Math.round(scaled)
}

export function fromPaise(paise: number): number {
  return paise / 100
}

export function roundTo2(amount: number): number {
  return fromPaise(toPaise(amount))
}

export function roundToRupee(amount: number): number {
  return Math.sign(amount) * Math.round(Math.abs(amount))
}

/** Adds rupee amounts exactly by summing their integer paise values. */
export function sumMoney(amounts: readonly number[]): number {
  return fromPaise(amounts.reduce((total, amount) => total + toPaise(amount), 0))
}
