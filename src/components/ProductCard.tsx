import React from 'react';
import { ArrowUpRight, ShoppingCart, Star, ShieldCheck, Zap } from 'lucide-react';
import { Product } from '../types';
import { BrandLogo } from './BrandLogo';
import { convertUsdToIdr } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { localizeProduct } from '../i18n/productTranslations';
import { formatPriceByLanguage } from '../services/currencyService';
import { resolveResellerDisplayPricing } from '../utils/resellerPricing';
import { useCursorProximity } from '../hooks/useCursorProximity';
import { Reveal } from './ui/Reveal';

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
  isApprovedReseller = false,
}) => {
  const { language, t } = useLanguage();
  const localized = localizeProduct(product, language);
  const proximityRef = useCursorProximity<HTMLDivElement>();

  const isSoldOut = false;
  const isFlashSaleEligible = !isSoldOut && (isFlashSaleActive || product.inFlashSaleBatch === 1);

  const baseIdr = product.priceIdr || convertUsdToIdr(product.priceUsd);
  const originalIdr =
    product.originalPriceIdr || (product.originalPriceUsd ? convertUsdToIdr(product.originalPriceUsd) : 0);
  const resellerPricing = resolveResellerDisplayPricing({
    sellingPriceIdr: baseIdr,
    originalPriceIdr: originalIdr,
    isApprovedReseller,
  });
  const effectiveIdr = resellerPricing.finalPriceIdr;

  const displayPrice = formatPriceByLanguage(effectiveIdr, language);
  const originalDisplayPrice = resellerPricing.strikethroughPriceIdr
    ? formatPriceByLanguage(resellerPricing.strikethroughPriceIdr, language)
    : null;

  const hasDiscount = !isSoldOut && (originalIdr > baseIdr || !!product.discountPercent);
  const discountPercentValue =
    product.discountPercent ||
    (originalIdr > baseIdr ? Math.round(((originalIdr - baseIdr) / originalIdr) * 100) : 0);
  const discountLabel = hasDiscount && discountPercentValue ? `-${discountPercentValue}%` : null;

  return (
    <div
      ref={proximityRef}
      id={`product-card-${product.id}`}
      onClick={() => onQuickView(product)}
      className="h-full neo-product-card p-5 flex flex-col justify-between group cursor-pointer select-none"
    >
      <div>
        {/* Top Row: Thumbnail / Logo + Category / Discount Badges + View Arrow */}
        <Reveal delayMs={60} durationMs={950} className="flex items-center justify-between gap-2 mb-4">
          <div
            className="cursor-pointer border-[2.5px] border-[#FAFAFA] rounded-[2px] p-0.5 bg-[#0B0D12] shadow-[3px_3px_0px_#000000] transition-transform duration-300 group-hover:scale-105"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
          >
            <BrandLogo brand={product.brand} size="md" imageUrl={product.imageUrl} alt={localized.name} />
          </div>

          <div className="flex items-center gap-1.5 ml-auto flex-wrap justify-end">
            {hasDiscount && discountLabel && (
              <span className="bg-[#C8FF00] text-[#0B0D12] border-[2px] border-[#0B0D12] text-[11px] font-black px-2 py-0.5 rounded-[2px] tracking-tight font-space uppercase shadow-[2px_2px_0px_#000000]">
                {discountLabel}
              </span>
            )}
            {resellerPricing.isResellerDiscountApplied && (
              <span className="velo-cyber-gradient text-[#0B0D12] border-[2px] border-[#0B0D12] text-[10px] font-black px-2 py-0.5 rounded-[2px] tracking-tight font-space uppercase">
                Reseller -20%
              </span>
            )}

            <button
              type="button"
              id={`btn-view-${product.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              className="w-8 h-8 rounded-[2px] bg-[#0B0D12] hover:bg-[#C8FF00] text-[#FAFAFA] hover:text-[#0B0D12] border-[2.5px] border-[#FAFAFA] hover:border-[#0B0D12] flex items-center justify-center cursor-pointer flex-shrink-0"
              title={t('product.view_details')}
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2.75]" />
            </button>
          </div>
        </Reveal>

        {/* Product Name */}
        <Reveal delayMs={150} durationMs={980}>
          <h3
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
            className="text-base sm:text-[17px] font-extrabold tracking-tight leading-snug uppercase cursor-pointer transition-colors mt-1 font-display line-clamp-1 text-[#FAFAFA] group-hover:text-[#C8FF00]"
          >
            {localized.name}
          </h3>

          {/* Trust Badge */}
          <div className="mt-2.5 flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] bg-[#0B0D12] text-[#00E5FF] border-[1.5px] border-[#00E5FF]/60 text-[10px] font-bold uppercase tracking-wider font-space">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span>{t('product.private_no_sharing')}</span>
            </div>
          </div>
        </Reveal>

        {/* Rating & Stock + Price Row */}
        <Reveal delayMs={240} durationMs={1000}>
          <div className="flex items-center justify-between text-xs font-semibold text-[#9CA3AF] pt-3 mt-3 border-t-2 border-[#FAFAFA]/15 font-space">
            <div className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-[#C8FF00] text-[#C8FF00]" />
              <span className="text-[#FAFAFA] font-bold">{product.rating ? product.rating.toFixed(1) : '4.9'}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF] font-medium">{t('product.remaining')} </span>
              <span className="font-black text-[#C8FF00]">
                {product.availableStock && product.availableStock > 0 ? product.availableStock : 7}
              </span>
            </div>
          </div>

          <div
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
            className="flex flex-wrap items-baseline gap-2 mt-3 cursor-pointer"
          >
            <span className="text-xl sm:text-2xl font-black tracking-tight font-space text-[#C8FF00]">
              {displayPrice}
            </span>
            <span className="text-xs text-[#9CA3AF] font-bold font-space uppercase">
              {product.priceUnit || '/bln'}
            </span>
            {originalDisplayPrice && (
              <span className="text-xs text-[#9CA3AF]/65 line-through font-space">
                {originalDisplayPrice}
              </span>
            )}
          </div>
        </Reveal>
      </div>

      {/* Bottom Action Buttons */}
      <Reveal delayMs={330} durationMs={1020} className="pt-4 mt-4 border-t-2 border-[#FAFAFA]/15 flex items-center gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onBuyNow(product);
          }}
          className="neo-btn-lime flex-1 py-2.5 px-4 text-xs sm:text-[13px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer font-space"
        >
          <Zap className="w-3.5 h-3.5 fill-[#0B0D12] text-[#0B0D12]" />
          <span>{isFlashSaleEligible ? t('product.buy_discount') : t('product.buy')}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAddToCart(product);
          }}
          className="neo-btn-sm w-10 h-10 bg-[#0B0D12] hover:bg-[#00E5FF] text-[#FAFAFA] hover:text-[#0B0D12] cursor-pointer flex-shrink-0 flex items-center justify-center"
          title={t('product.add_cart')}
        >
          <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
        </button>
      </Reveal>
    </div>
  );
});
