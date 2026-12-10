import React from 'react';
import { ArrowUpRight, ShoppingCart, Star, ShieldCheck } from 'lucide-react';
import { Product } from '../types';
import { BrandLogo } from './BrandLogo';
import { convertUsdToIdr, formatIdr, formatUsd } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { localizeProduct } from '../i18n/productTranslations';
import { formatPriceByLanguage } from '../services/currencyService';

interface ProductCardProps {
  product: Product;
  isFlashSaleActive?: boolean;
  onQuickView: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  currencyMode?: 'USD' | 'IDR';
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  isFlashSaleActive = false,
  onQuickView,
  onBuyNow,
  onAddToCart,
  currencyMode = 'USD',
}) => {
  const { language, t } = useLanguage();
  const localized = localizeProduct(product, language);

  const isSoldOut = product.availableStock === 0 || (product.priceIdr ? product.priceIdr <= 0 : product.priceUsd < 0.1);
  const isFlashSaleEligible = !isSoldOut && (isFlashSaleActive || product.inFlashSaleBatch === 1);

  // IDR Base Price
  const baseIdr = product.priceIdr || convertUsdToIdr(product.priceUsd);
  const originalIdr = product.originalPriceIdr || (product.originalPriceUsd ? convertUsdToIdr(product.originalPriceUsd) : 0);

  // Dynamic price display based on active language (Single Source of Truth)
  const displayPrice = formatPriceByLanguage(baseIdr, language);

  const originalDisplayPrice = originalIdr > baseIdr
    ? formatPriceByLanguage(originalIdr, language)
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
      className={`rounded-2xl p-4 sm:p-5 border-2 flex flex-col justify-between relative group overflow-hidden transition-all duration-150 cursor-pointer select-none ${
        isSoldOut
          ? 'bg-[#EAE4D7] border-neutral-400 shadow-[4px_4px_0px_#6b7280]'
          : 'bg-[#FFFDF8] border-[#171717] shadow-[4px_4px_0px_#171717] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#F28C28] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0px_#171717]'
      }`}
    >
      {/* Top Right Corner Tag: Discount in Akatsuki Red or Sold Out */}
      {isSoldOut ? (
        <div className="absolute top-0 right-0 bg-[#101321] text-white text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-bl-xl z-10 uppercase tracking-wider font-space border-l-2 border-b-2 border-[#171717]">
          {soldOutLabel}
        </div>
      ) : hasDiscount && discountLabel ? (
        <div className="absolute top-0 right-0 bg-[#D9252A] text-white text-[10px] sm:text-[11px] font-black px-3 py-1 rounded-bl-xl z-10 uppercase tracking-wider font-space border-l-2 border-b-2 border-[#171717]">
          {discountLabel}
        </div>
      ) : null}

      <div>
        {/* Top Row: Brand Logo + Arrow ↗ */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
          >
            <BrandLogo brand={product.brand} size="md" imageUrl={product.imageUrl} alt={localized.name} />
          </div>

          <button
            type="button"
            id={`btn-view-${product.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
            className="w-8 h-8 rounded-full bg-[#F28C28] hover:bg-[#DF7918] text-white border-2 border-[#171717] shadow-[2px_2px_0px_#171717] flex items-center justify-center transition-all duration-150 cursor-pointer ml-auto flex-shrink-0 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            title={t('product.view_details')}
          >
            <ArrowUpRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Product Title */}
        <h3
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
          className={`text-base sm:text-lg font-black tracking-tight leading-snug uppercase cursor-pointer transition-colors mt-1 font-display line-clamp-1 ${
            isSoldOut ? 'text-neutral-600' : 'text-[#101321] group-hover:text-[#D9252A]'
          }`}
        >
          {localized.name}
        </h3>

        {/* Trust Badge: Konoha Green Accent */}
        <div className="mt-2.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#83B88A]/20 text-[#171717] border border-[#83B88A] text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1F6B35]" />
            <span>{t('product.private_no_sharing')}</span>
          </div>
        </div>

        {/* Rating and Stock Row */}
        <div className="flex items-center justify-between text-xs font-bold text-neutral-600 pt-2.5 mt-2.5 border-t border-[#171717]/15 font-space">
          <div className="flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-[#F28C28] text-[#F28C28]" />
            <span className="text-[#101321] font-black">{product.rating ? product.rating : 0}</span>
          </div>
          <div>
            <span className="text-neutral-500 font-medium">{t('product.remaining')} </span>
            <span className="font-black text-[#D9252A]">
              {product.availableStock ?? 5}
            </span>
          </div>
        </div>

        {/* Price Row */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
          className="flex flex-wrap items-baseline gap-2 mt-2 cursor-pointer"
        >
          <span
            className={`text-xl sm:text-2xl font-black tracking-tight font-space ${
              isSoldOut ? 'text-neutral-500' : 'text-[#D9252A]'
            }`}
          >
            {displayPrice}
          </span>

          <span className="text-xs text-neutral-500 font-bold font-space">
            {product.priceUnit || '/bln'}
          </span>

          {hasDiscount && originalDisplayPrice && (
            <span className="text-xs text-neutral-400 line-through font-space">
              {originalDisplayPrice}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="pt-3 mt-3 border-t-2 border-[#171717] flex items-center gap-2">
        {isSoldOut ? (
          <>
            <button
              type="button"
              disabled
              onClick={(e) => { e.stopPropagation(); }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-neutral-200 text-neutral-500 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-not-allowed font-space border-2 border-neutral-300"
            >
              <span>{soldOutLabel}</span>
            </button>

            <button
              type="button"
              disabled
              onClick={(e) => { e.stopPropagation(); }}
              className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-400 cursor-not-allowed border-2 border-neutral-300 flex items-center justify-center flex-shrink-0"
              title={soldOutLabel}
            >
              <ShoppingCart className="w-4 h-4 text-neutral-400" />
            </button>
          </>
        ) : (
          <>
            {/* BUY NOW — Midnight Navy with Akatsuki Red Hover */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBuyNow(product);
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#101321] hover:bg-[#D9252A] text-[#FFFDF8] text-xs sm:text-[13px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 border-2 border-[#171717] shadow-[2px_2px_0px_#171717] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-colors duration-150 cursor-pointer font-space"
            >
              <span>{isFlashSaleEligible ? t('product.buy_discount') : t('product.buy')}</span>
            </button>

            {/* Cart Button — Naruto Orange */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(product);
              }}
              className="w-10 h-10 rounded-xl bg-[#F28C28] hover:bg-[#DF7918] text-white border-2 border-[#171717] shadow-[2px_2px_0px_#171717] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-colors duration-150 cursor-pointer flex-shrink-0 flex items-center justify-center"
              title={t('product.add_cart')}
            >
              <ShoppingCart className="w-4 h-4 text-white" />
            </button>
          </>
        )}
      </div>
    </div>
  );
});
