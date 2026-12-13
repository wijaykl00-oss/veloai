/**
 * Single Source of Truth for BuyBits Reseller 20% Automatic Discount.
 * Shared between frontend UI and backend checkout validation.
 *
 * Strict Rules:
 * 1. Only active when user is authenticated AND `is_reseller_approved === true`.
 * 2. Only applies to products/tiers whose base IDR price is STRICTLY greater than Rp 50.000 (`> 50000`).
 * 3. Multi-currency conversion MUST always occur AFTER applying the 20% discount to the base IDR price.
 */

export const RESELLER_DISCOUNT_PERCENT = 20;
export const RESELLER_MIN_ELIGIBLE_PRICE_IDR = 50000;

export interface ResellerPriceResult {
  basePriceIdr: number;
  finalPriceIdr: number;
  discountAmountIdr: number;
  discountPercent: number;
  isResellerDiscountApplied: boolean;
}

export function isApprovedResellerAccount(
  user?: { role?: string; is_reseller_approved?: boolean } | null
): boolean {
  return Boolean(user && user.is_reseller_approved === true);
}

export function calculateResellerPriceIdr(
  basePriceIdr: number,
  isApprovedReseller: boolean
): ResellerPriceResult {
  const cleanBase = Math.max(0, Math.round(Number(basePriceIdr) || 0));
  const isEligible = Boolean(isApprovedReseller && cleanBase > RESELLER_MIN_ELIGIBLE_PRICE_IDR);

  if (!isEligible) {
    return {
      basePriceIdr: cleanBase,
      finalPriceIdr: cleanBase,
      discountAmountIdr: 0,
      discountPercent: 0,
      isResellerDiscountApplied: false,
    };
  }

  const discountAmountIdr = Math.round((cleanBase * RESELLER_DISCOUNT_PERCENT) / 100);
  const finalPriceIdr = Math.max(0, cleanBase - discountAmountIdr);

  return {
    basePriceIdr: cleanBase,
    finalPriceIdr,
    discountAmountIdr,
    discountPercent: RESELLER_DISCOUNT_PERCENT,
    isResellerDiscountApplied: true,
  };
}

export interface ResellerDisplayPricing extends ResellerPriceResult {
  /**
   * Strikethrough reference price in IDR:
   * - If the product already has an original_price > selling_price, ALWAYS preserve original_price!
   * - Only fall back to selling_price as the strikethrough price when reseller discount applies
   *   and the product does NOT have an original_price.
   */
  strikethroughPriceIdr: number | null;
}

export function resolveResellerDisplayPricing(params: {
  sellingPriceIdr: number;
  originalPriceIdr?: number | null;
  isApprovedReseller: boolean;
}): ResellerDisplayPricing {
  const pricing = calculateResellerPriceIdr(params.sellingPriceIdr, params.isApprovedReseller);
  const cleanOriginal = Math.max(0, Math.round(Number(params.originalPriceIdr) || 0));
  const hasOriginalPrice = cleanOriginal > pricing.basePriceIdr;

  const strikethroughPriceIdr = hasOriginalPrice
    ? cleanOriginal
    : pricing.isResellerDiscountApplied
    ? pricing.basePriceIdr
    : null;

  return {
    ...pricing,
    strikethroughPriceIdr,
  };
}
