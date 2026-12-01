export const demoPromoCode = "MAISON10";

export function isDemoPromoCode(code: string | null) {
  return code?.trim().toUpperCase() === demoPromoCode;
}

export function demoDiscountOre(subtotalOre: number) {
  return Math.round(subtotalOre * 0.1);
}
