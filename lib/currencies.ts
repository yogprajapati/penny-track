export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "JPY", "CAD", "AUD"] as const;

export type Currency = (typeof CURRENCIES)[number];
