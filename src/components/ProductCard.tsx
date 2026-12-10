import React from 'react';
import { ShoppingCart, Star, ShieldCheck } from 'lucide-react';
import { Product } from '../types';
import { BrandLogo } from './BrandLogo';
import { convertUsdToIdr } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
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

export const ProductCard: React.FC<ProductCardProps> = React.memo(
  ({ product, isFlashSaleActive = false, onQuickView, onBuyNow, onAddToCart }) => {
    const { language, t } = useLanguage();
    const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;
    const localized = localizeProduct(product, language);

    const isSoldOut =
      product.availableStock === 0 ||
      (product.priceIdr ? product.priceIdr <= 0 : product.priceUsd < 0.1);
    const isFlashSaleEligible = !isSoldOut && (isFlashSaleActive || product.inFlashSaleBatch === 1);

    const baseIdr = product.priceIdr || convertUsdToIdr(product.priceUsd);
    const originalIdr =
      product.originalPriceIdr ||
      (product.originalPriceUsd ? convertUsdToIdr(product.originalPriceUsd) : 0);

    // Single currency strictly matching active language
    const displayPrice = formatPriceByLanguage(baseIdr, language);
    const originalDisplayPrice =
      originalIdr > baseIdr ? formatPriceByLanguage(originalIdr, language) : null;

    const hasDiscount = !isSoldOut && (originalIdr > baseIdr || !!product.discountPercent);
    const discountPercentValue =
      product.discountPercent ||
      (originalIdr > baseIdr ? Math.round(((originalIdr - baseIdr) / originalIdr) * 100) : 0);

    const priceUnit =
      product.priceUnit ||
      (language === 'zh' ? '/月' : language === 'en' ? '/mo' : '/bln');

    return (
      <div
        id={`product-card-${product.id}`}
        onClick={() => onQuickView(product)}
        className={`h-full rounded-2xl p-5 flex flex-col justify-between relative cursor-pointer select-none group ${
          isSoldOut
            ? 'bg-[#F6F4EF] border border-[#E3DED5] opacity-80'
            : 'surface-card-interactive'
        }`}
      >
        <div>
          {/* Top Row: Brand Logo + Subtle Discount/Status Indicator */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <BrandLogo
              brand={product.brand}
              size="md"
              imageUrl={product.imageUrl}
              alt={localized.name}
              className="rounded-xl border border-[#E3DED5]"
            />

            {isSoldOut ? (
              <span className="px-2 py-0.5 rounded-md bg-[#E9E5DC] text-[#747782] text-[11px] font-medium">
                {t('product.sold_out')}
              </span>
            ) : hasDiscount && discountPercentValue > 0 ? (
              <span className="px-2 py-0.5 rounded-md bg-[#C94B50]/10 text-[#C94B50] text-[11px] font-semibold tabular-nums">
                -{discountPercentValue}%
              </span>
            ) : null}
          </div>

          {/* Product Name */}
          <h3
            className={`font-display text-[15.5px] font-semibold leading-snug line-clamp-2 min-h-[2.6rem] transition-colors ${
              isSoldOut ? 'text-[#747782]' : 'text-[#171C2B] group-hover:text-[#C94B50]'
            }`}
          >
            {localized.name}
          </h3>

          {/* Meta Row: Private Status & Rating */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#747782]">
            <span className="inline-flex items-center gap-1 text-[#386B51] font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-[#4D896A] shrink-0" />
              <span>{t('product.private_no_sharing')}</span>
            </span>

            {product.rating > 0 && (
              <span className="inline-flex items-center gap-1 text-[#171C2B] font-medium tabular-nums ml-auto">
                <Star className="w-3.5 h-3.5 fill-[#171C2B] text-[#171C2B]" />
                <span>{product.rating.toFixed(1)}</span>
              </span>
            )}
          </div>

          {/* Focal Point: Price */}
          <div className="mt-4 pt-3.5 border-t border-[#E3DED5]/80">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span
                className={`text-xl sm:text-[22px] font-bold tracking-[-0.02em] tabular-nums ${
                  isSoldOut
                    ? 'text-[#747782]'
                    : hasDiscount
                    ? 'text-[#C94B50]'
                    : 'text-[#171C2B]'
                }`}
              >
                {displayPrice}
              </span>
              <span className="text-xs text-[#747782]">{priceUnit}</span>
            </div>

            {hasDiscount && originalDisplayPrice ? (
              <div className="text-xs text-[#747782] line-through tabular-nums mt-0.5">
                {originalDisplayPrice}
              </div>
            ) : (
              <div className="text-xs text-transparent select-none mt-0.5">—</div>
            )}
          </div>
        </div>

        {/* Bottom Action Row */}
        <div className="mt-4 flex items-center gap-2">
          {isSoldOut ? (
            <button
              type="button"
              disabled
              onClick={(e) => e.stopPropagation()}
              className="flex-1 h-10 rounded-xl bg-[#E9E5DC] text-[#747782] text-xs font-medium cursor-not-allowed"
            >
              {t('product.sold_out')}
            </button>
          ) : (
            <>
              <button
                type="button"
                id={`btn-view-${product.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickView(product);
                }}
                className="h-10 px-3 rounded-xl bg-[#F6F4EF] hover:bg-[#E9E5DC] text-[#171C2B] text-xs font-medium border border-[#E3DED5] transition-colors duration-150 cursor-pointer"
              >
                {pick({ id: 'Detail', en: 'Details', zh: '详情', ms: 'Butiran' })}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBuyNow(product);
                }}
                className={`flex-1 h-10 px-3.5 rounded-xl text-white text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  isFlashSaleEligible
                    ? 'bg-[#C94B50] hover:bg-[#B13B40]'
                    : 'bg-[#171C2B] hover:bg-[#C94B50]'
                }`}
              >
                {pick({ id: 'Beli', en: 'Buy Now', zh: '立即购买', ms: 'Beli' })}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(product);
                }}
                className="w-10 h-10 rounded-xl bg-white hover:bg-[#F6F4EF] text-[#171C2B] border border-[#E3DED5] hover:border-[#CFC8BA] flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
                title={t('product.add_cart')}
                aria-label={t('product.add_cart')}
              >
                <ShoppingCart className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }
);
