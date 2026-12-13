import React from 'react';
import { ArrowUpRight, ShoppingCart, Zap, ShieldCheck } from 'lucide-react';
import { Product } from '../types';
import { BrandLogo } from './BrandLogo';
import { useLanguage } from '../context/LanguageContext';
import { formatPriceByLanguage } from '../services/currencyService';
import { localizeProduct } from '../i18n/productTranslations';

interface FlashSaleProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  currencyMode: 'USD' | 'IDR';
}

export const FlashSaleProductCard: React.FC<FlashSaleProductCardProps> = React.memo(({
  product: rawProduct,
  onQuickView,
  onBuyNow,
  onAddToCart,
  currencyMode,
}) => {
  const { language, t } = useLanguage();
  const product = localizeProduct(rawProduct, language);
  const isSoldOut = false;
  const baseIdr = product.priceIdr || 0;
  const originalIdr = product.originalPriceIdr || baseIdr;

  // Single Source of Truth currency formatting
  const displayPromoPrice = formatPriceByLanguage(baseIdr, language);
  const displayNormalPrice = formatPriceByLanguage(originalIdr, language);

  const discountText = product.discountPercent
    ? `-${product.discountPercent}%`
    : originalIdr > baseIdr
      ? `-${Math.round(((originalIdr - baseIdr) / originalIdr) * 100)}%`
      : null;

  return (
    <div
      id={`flash-card-${product.id}`}
      onClick={() => onQuickView(product)}
      className="h-full bg-white rounded-2xl border border-[#D8DCE5] shadow-[0_2px_10px_-3px_rgba(17,24,39,0.08)] hover:border-[#111827]/25 p-5 flex flex-col justify-between relative cursor-pointer select-none group card-hover-smooth overflow-hidden"
    >
      <div>
        {/* Top Row: Brand Logo + Minimalist Discount Pill + Quick-View Arrow */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div
            className="cursor-pointer inline-block"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
          >
            <BrandLogo brand={product.brand} size="md" imageUrl={rawProduct.imageUrl} alt={product.name} />
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            {discountText && (
              <span className="bg-[#DC4545]/10 text-[#DC4545] border border-[#DC4545]/20 font-bold text-[11px] px-2.5 py-0.5 rounded-full font-space tracking-tight">
                {discountText}
              </span>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              className="w-8 h-8 rounded-full bg-[#F5F4F0] hover:bg-[#F29A45] border border-[#D8DCE5] hover:border-[#F29A45] flex items-center justify-center text-[#171C2B] hover:text-white cursor-pointer flex-shrink-0"
              title={t('product.view_details')}
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2.25]" />
            </button>
          </div>
        </div>

        {/* Product Title */}
        <h3
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
          className="text-base sm:text-[17px] font-extrabold tracking-tight leading-snug uppercase text-[#171C2B] font-display line-clamp-1 mt-1 group-hover:text-[#DC4545] transition-colors"
        >
          {product.name}
        </h3>

        {/* Security / Privacy Feature Badge */}
        <div className="mt-2.5">
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200/80 text-emerald-800 px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t('product.private_no_sharing')}</span>
          </span>
        </div>

        {/* Rating & Stock Sisa Row */}
        <div className="flex items-center justify-between text-xs pt-3 mt-3 border-t border-[#D8DCE5]/70 font-space">
          <div className="flex items-center gap-1">
            <span className="text-[#F29A45] text-sm">★</span>
            <span className="font-bold text-[#171C2B]">{product.rating ? product.rating.toFixed(1) : '4.8'}</span>
          </div>

          <div className="text-[#737987] font-medium">
            {isSoldOut ? (
              <span className="font-bold text-[#DC4545]">{t('product.sold_out')}</span>
            ) : (
              <span>
                {t('product.remaining')} <strong className="font-bold text-[#DC4545]">{product.availableStock && product.availableStock > 0 ? product.availableStock : 7}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Price Row */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
          className="flex items-baseline gap-1.5 mt-2.5 cursor-pointer flex-wrap"
        >
          <span className="text-xl sm:text-2xl font-extrabold text-[#DC4545] font-space tracking-tight">
            {displayPromoPrice}
          </span>

          <span className="text-xs text-[#737987] font-semibold font-space">
            /{product.durationBadge?.toLowerCase() || (language === 'zh' ? '月' : language === 'en' ? 'mo' : 'bln')}
          </span>

          {originalIdr > baseIdr && (
            <span className="text-xs text-[#737987]/75 line-through font-space ml-1">
              {displayNormalPrice}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Action Row */}
      <div className="pt-3.5 mt-4 border-t border-[#D8DCE5]/80">
        <div className="flex items-center gap-2">
          {isSoldOut ? (
            <>
              <button
                type="button"
                disabled
                onClick={(e) => e.stopPropagation()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-neutral-200 text-neutral-500 text-xs font-bold uppercase tracking-wider border border-neutral-300 cursor-not-allowed flex items-center justify-center font-space"
              >
                <span>{t('product.sold_out')}</span>
              </button>

              <button
                type="button"
                disabled
                onClick={(e) => e.stopPropagation()}
                className="w-10 h-10 rounded-xl bg-neutral-200 text-neutral-400 border border-neutral-300 flex items-center justify-center flex-shrink-0 cursor-not-allowed"
                title={t('product.sold_out')}
              >
                <ShoppingCart className="w-4 h-4 text-neutral-400" />
              </button>
            </>
          ) : (
            <>
              {/* Midnight Navy CTA with Orange Accent */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBuyNow(product);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#111827] hover:bg-[#252D40] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider border border-[#111827] hover:border-[#F29A45]/60 cursor-pointer font-space flex items-center justify-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 fill-[#F29A45] text-[#F29A45]" />
                <span>{t('product.buy_discount')}</span>
              </button>

              {/* Subtle Surface Cart Button with Orange Hover */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(product);
                }}
                className="w-10 h-10 rounded-xl bg-[#F5F4F0] hover:bg-[#F29A45] text-[#171C2B] hover:text-white border border-[#D8DCE5] hover:border-[#F29A45] flex items-center justify-center flex-shrink-0 cursor-pointer"
                title={t('product.add_cart')}
              >
                <ShoppingCart className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
});
