import Decimal from "decimal.js";

// Every monetary value that reaches this module is either a decimal string
// (from a form/Zod) or a BSON Decimal128 (from Mongo). Both stringify to an
// exact decimal representation, so routing everything through Decimal keeps
// arithmetic free of IEEE-754 float rounding.
type Money = string | number | Decimal | { toString(): string } | null | undefined;

function toDecimal(value: Money): Decimal {
  if (value === null || value === undefined || value === "") {
    return new Decimal(0);
  }
  return new Decimal(value.toString());
}

export function addMoney(a: Money, b: Money): string {
  return toDecimal(a).plus(toDecimal(b)).toFixed(2);
}

export function subtractMoney(a: Money, b: Money): string {
  return toDecimal(a).minus(toDecimal(b)).toFixed(2);
}

/**
 * Divides `amount` by `divisor`, rounding up to the nearest cent. Used for
 * "minimum needed per period" figures (e.g. suggested monthly savings)
 * where rounding down could leave the total a cent short — unlike
 * `addMoney`/`subtractMoney`, which use ordinary round-half-up since
 * neither direction is "wrong" there.
 */
export function divideMoney(amount: Money, divisor: number): string {
  return toDecimal(amount).dividedBy(divisor).toDecimalPlaces(2, Decimal.ROUND_UP).toFixed(2);
}

export function formatCurrency(value: Money, currency = "INR"): string {
  const amount = toDecimal(value).toNumber();
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  }).format(amount);
}

/** Share of `part` out of `total`, as a 0–100 number rounded to 1 decimal. */
export function percentageOf(part: Money, total: Money): number {
  const totalDecimal = toDecimal(total);
  if (totalDecimal.isZero()) {
    return 0;
  }
  return toDecimal(part).dividedBy(totalDecimal).times(100).toDecimalPlaces(1).toNumber();
}

/**
 * Percent change from `previous` to `current`, rounded to 1 decimal.
 * Returns null when `previous` is zero — a "% change" from zero is
 * undefined (or infinite), so callers should render that as e.g. "New"
 * rather than a misleading number.
 */
export function percentChange(current: Money, previous: Money): number | null {
  const previousDecimal = toDecimal(previous);
  if (previousDecimal.isZero()) {
    return null;
  }
  return toDecimal(current)
    .minus(previousDecimal)
    .dividedBy(previousDecimal)
    .times(100)
    .toDecimalPlaces(1)
    .toNumber();
}
