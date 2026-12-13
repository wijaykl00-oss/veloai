import React from 'react';
import { ArrowUpRight, ShoppingCart, Star, ShieldCheck } from 'lucide-react';
import { Product } from '../types';
import { BrandLogo } from './BrandLogo';
import { convertUsdToIdr, formatIdr, formatUsd } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { localizeProduct } from '../i18n/productTranslations';
import { formatPriceByLanguage } from '../services/currencyService';
import { resolveResellerDisplayPricing } from '../utils/resellerPricing';

interface ProductCardProps {
  product: Product;
  isFlashSaleActive?: boolean;
  onQuickView: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  currencyMode?: 'USD' | 'IDR';
  isApprovedReseller?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  isFlashSaleActive = false,
  onQuickView,
  onBuyNow,
  onAddToCart,
  currencyMode = 'USD',
  isApprovedReseller = false,
}) => {
  const { language, t } = useLanguage();
  const localized = localizeProduct(product, language);

  const isSoldOut = false;
  const isFlashSaleEligible = !isSoldOut && (isFlashSaleActive || product.inFlashSaleBatch === 1);

  // IDR Base Price (compute reseller 20% discount in IDR first before currency conversion)
  const baseIdr = product.priceIdr || convertUsdToIdr(product.priceUsd);
  const originalIdr = product.originalPriceIdr || (product.originalPriceUsd ? convertUsdToIdr(product.originalPriceUsd) : 0);
  const resellerPricing = resolveResellerDisplayPricing({
    sellingPriceIdr: baseIdr,
    originalPriceIdr: originalIdr,
    isApprovedReseller,
  });
  const effectiveIdr = resellerPricing.finalPriceIdr;

  // Dynamic price display based on active language (Single Source of Truth)
  const displayPrice = formatPriceByLanguage(effectiveIdr, language);

  const originalDisplayPrice = resellerPricing.strikethroughPriceIdr
    ? formatPriceByLanguage(resellerPricing.strikethroughPriceIdr, language)
    : null;

  const hasDiscount = !isSoldOut && (originalIdr > baseIdr || !!product.discountPercent);
  const discountPercentValue = product.discountPercent || (originalIdr > baseIdr ? Math.round(((originalIdr - baseIdr) / originalIdr) * 100) : 0);
  const discountLabel = hasDiscount && discountPercentValue ? `-${discountPercentValue}%` : null;

  const soldOutLabel = {
    id: 'STOK HABIS',
    en: 'SOLD OUT',
    zh: '已售罄',
    ms: 'STOK HABIS',
  }[language] || 'STOK HABIS';

  return (
    <div
      id={`product-card-${product.id}`}
      onClick={() => onQuickView(product)}
      className={`h-full p-5 flex flex-col justify-between group cursor-pointer select-none ${
        isSoldOut
          ? 'bg-[#ECEAE4] border-2 border-neutral-400 rounded-[14px] shadow-[5px_5px_0px_#6b7280] opacity-80'
          : 'neo-product-card'
      }`}
    >
      <div>
        {/* Top Row: Brand Logo + Minimalist Discount Pill + Quick-View Arrow */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div
            className="cursor-pointer neo-product-card-logo"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
          >
            <BrandLogo brand={product.brand} size="md" imageUrl={product.imageUrl} alt={localized.name} />
          </div>

          <div className="flex items-center gap-1.5 ml-auto flex-wrap justify-end">
            {isSoldOut ? (
              <span className="bg-[#111827] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-space">
                {soldOutLabel}
              </span>
            ) : (
              <>
                {hasDiscount && discountLabel && (
                  <span className="bg-[#DC4545] text-white border border-[#171C2B] text-[11px] font-extrabold px-2.5 py-0.5 rounded-full tracking-tight font-space">
                    {discountLabel}
                  </span>
                )}
                {resellerPricing.isResellerDiscountApplied && (
                  <span className="bg-emerald-600 text-white border border-[#171C2B] text-[10px] font-extrabold px-2 py-0.5 rounded-full tracking-tight font-space">
                    Reseller -20%
                  </span>
                )}
              </>
            )}

            <button
              type="button"
              id={`btn-view-${product.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              className="w-8 h-8 rounded-full bg-[#F5F4F0] hover:bg-[#F29A45] text-[#171C2B] hover:text-white border-2 border-[#171C2B] flex items-center justify-center cursor-pointer flex-shrink-0"
              title={t('product.view_details')}
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Product Title */}
        <h3
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
          className={`text-base sm:text-[17px] font-extrabold tracking-tight leading-snug uppercase cursor-pointer transition-colors mt-1 font-display line-clamp-1 ${
            isSoldOut ? 'text-[#737987]' : 'text-[#171C2B] group-hover:text-[#DC4545]'
          }`}
        >
          {localized.name}
        </h3>

        {/* Trust Badge */}
        <div className="mt-2.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t('product.private_no_sharing')}</span>
          </div>
        </div>

        {/* Rating and Stock Row */}
        <div className="flex items-center justify-between text-xs font-semibold text-[#737987] pt-3 mt-3 border-t border-[#D8DCE5]/70 font-space">
          <div className="flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-[#F29A45] text-[#F29A45]" />
            <span className="text-[#171C2B] font-bold">{product.rating ? product.rating : 0}</span>
          </div>
          <div>
            <span className="text-[#737987] font-medium">{t('product.remaining')} </span>
            <span className="font-bold text-[#DC4545]">
              {product.availableStock && product.availableStock > 0 ? product.availableStock : 7}
            </span>
          </div>
        </div>

        {/* Price Row */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
          className="flex flex-wrap items-baseline gap-2 mt-2.5 cursor-pointer"
        >
          <span
            className={`text-xl sm:text-2xl font-extrabold tracking-tight font-space ${
              isSoldOut ? 'text-[#737987]' : 'text-[#DC4545]'
            }`}
          >
            {displayPrice}
          </span>

          <span className="text-xs text-[#737987] font-semibold font-space">
            {product.priceUnit || '/bln'}
          </span>

          {originalDisplayPrice && (
            <span className="text-xs text-[#737987]/75 line-through font-space">
              {originalDisplayPrice}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="pt-3.5 mt-4 border-t border-[#D8DCE5]/80 flex items-center gap-2">
        {isSoldOut ? (
          <>
            <button
              type="button"
              disabled
              onClick={(e) => { e.stopPropagation(); }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-neutral-200 text-neutral-500 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-not-allowed font-space border border-neutral-300"
            >
              <span>{soldOutLabel}</span>
            </button>

            <button
              type="button"
              disabled
              onClick={(e) => { e.stopPropagation(); }}
              className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-400 cursor-not-allowed border border-neutral-300 flex items-center justify-center flex-shrink-0"
              title={soldOutLabel}
            >
              <ShoppingCart className="w-4 h-4 text-neutral-400" />
            </button>
          </>
        ) : (
          <>
            {/* BUY NOW — Midnight Navy with Smooth Hover & Orange Accent */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBuyNow(product);
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#111827] hover:bg-[#DC4545] text-white text-xs sm:text-[13px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 border-2 border-[#171C2B] cursor-pointer font-space transition-colors duration-250"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#F29A45]" />
              <span>{isFlashSaleEligible ? t('product.buy_discount') : t('product.buy')}</span>
            </button>

            {/* Cart Button — Crisp Neo-Brutalist Surface with Orange Hover */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(product);
              }}
              className="w-10 h-10 rounded-xl bg-[#F5F4F0] hover:bg-[#F29A45] text-[#171C2B] hover:text-white border-2 border-[#171C2B] cursor-pointer flex-shrink-0 flex items-center justify-center transition-colors duration-250"
              title={t('product.add_cart')}
            >
              <ShoppingCart className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
});
