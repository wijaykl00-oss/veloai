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
  const isSoldOut = (product.availableStock ?? 0) <= 0;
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
      className="bg-[#FFFDF8] rounded-2xl border-2 border-[#171717] shadow-[4px_4px_0px_#171717] p-5 flex flex-col justify-between relative cursor-pointer select-none group transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#F28C28] overflow-hidden"
    >
      {/* Top Right Corner: Attached Akatsuki Red Discount Pill */}
      {discountText && (
        <div className="absolute top-0 right-0 bg-[#D9252A] text-white font-black text-xs px-3.5 py-1.5 rounded-bl-xl border-l-2 border-b-2 border-[#171717] font-space tracking-tight z-10">
          {discountText}
        </div>
      )}

      {/* Top Right: Circular Naruto Orange Arrow Button ↗ */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onQuickView(product);
        }}
        className="absolute top-9 right-3.5 w-8 h-8 rounded-full bg-[#F28C28] hover:bg-[#DF7918] border-2 border-[#171717] shadow-[2px_2px_0px_#171717] flex items-center justify-center text-white cursor-pointer active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all z-10"
        title={t('product.view_details')}
      >
        <ArrowUpRight className="w-4 h-4 stroke-[3]" />
      </button>

      <div>
        {/* Top Left: Brand Logo */}
        <div
          className="cursor-pointer inline-block mb-3"
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
        >
          <BrandLogo brand={product.brand} size="md" imageUrl={rawProduct.imageUrl} alt={product.name} />
        </div>

        {/* Product Title */}
        <h3
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
          className="text-lg sm:text-xl font-black tracking-tight leading-snug uppercase text-[#101321] font-display line-clamp-1 mt-3 group-hover:text-[#D9252A] transition-colors"
        >
          {product.name}
        </h3>

        {/* Security / Privacy Feature Badge (Konoha Green Accent) */}
        <div className="mt-2.5">
          <span className="inline-flex items-center gap-1.5 bg-[#83B88A]/20 border border-[#83B88A] text-[#171717] px-3 py-1 rounded-full text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1F6B35]" />
            <span>{t('product.private_no_sharing')}</span>
          </span>
        </div>

        {/* Rating & Stock Sisa Row */}
        <div className="flex items-center justify-between text-xs mt-3.5 pt-1 font-space">
          <div className="flex items-center gap-1">
            <span className="text-[#F28C28] text-sm">★</span>
            <span className="font-extrabold text-[#101321]">{product.rating ? product.rating.toFixed(1) : '4.8'}</span>
          </div>

          <div className="text-neutral-600 font-medium">
            {isSoldOut ? (
              <span className="font-black text-[#D9252A]">{t('product.sold_out')}</span>
            ) : (
              <span>
                {t('product.remaining')} <strong className="font-black text-[#D9252A]">{product.availableStock ?? 4}</strong>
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
          className="flex items-baseline gap-1.5 mt-2 cursor-pointer flex-wrap"
        >
          <span className="text-2xl sm:text-3xl font-black text-[#D9252A] font-space tracking-tight">
            {displayPromoPrice}
          </span>

          <span className="text-xs text-neutral-500 font-bold font-space">
            /{product.durationBadge?.toLowerCase() || (language === 'zh' ? '月' : language === 'en' ? 'mo' : 'bln')}
          </span>

          {originalIdr > baseIdr && (
            <span className="text-xs text-neutral-400 line-through font-space ml-1">
              {displayNormalPrice}
            </span>
          )}
        </div>
      </div>

      {/* Horizontal Divider */}
      <div>
        <div className="w-full h-[2px] bg-[#171717] my-3.5" />

        {/* Bottom Action Row */}
        <div className="flex items-center gap-2">
          {isSoldOut ? (
            <>
              <button
                type="button"
                disabled
                onClick={(e) => e.stopPropagation()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-neutral-200 text-neutral-500 text-xs font-black uppercase tracking-wider border-2 border-neutral-400 cursor-not-allowed flex items-center justify-center font-space"
              >
                <span>{t('product.sold_out')}</span>
              </button>

              <button
                type="button"
                disabled
                onClick={(e) => e.stopPropagation()}
                className="w-11 h-11 rounded-xl bg-neutral-200 text-neutral-400 border-2 border-neutral-300 flex items-center justify-center flex-shrink-0 cursor-not-allowed"
                title={t('product.sold_out')}
              >
                <ShoppingCart className="w-5 h-5 text-neutral-400" />
              </button>
            </>
          ) : (
            <>
              {/* Midnight Navy Pill CTA */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBuyNow(product);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#101321] hover:bg-[#D9252A] text-[#FFFDF8] text-xs sm:text-[13px] font-black uppercase tracking-wider border-2 border-[#171717] shadow-[3px_3px_0px_#171717] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-colors cursor-pointer font-space flex items-center justify-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 fill-[#F28C28] text-[#F28C28]" />
                <span>{t('product.buy_discount')}</span>
              </button>

              {/* Naruto Orange Cart Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(product);
                }}
                className="w-11 h-11 rounded-xl bg-[#F28C28] hover:bg-[#DF7918] text-white border-2 border-[#171717] shadow-[3px_3px_0px_#171717] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-colors flex items-center justify-center flex-shrink-0 cursor-pointer"
                title={t('product.add_cart')}
              >
                <ShoppingCart className="w-5 h-5 text-white" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
});
