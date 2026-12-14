import React from 'react';
import { ArrowUpRight, ShoppingCart, Zap, ShieldCheck, Star } from 'lucide-react';
import { Product } from '../types';
import { BrandLogo } from './BrandLogo';
import { useLanguage } from '../context/LanguageContext';
import { formatPriceByLanguage } from '../services/currencyService';
import { localizeProduct } from '../i18n/productTranslations';
import { resolveResellerDisplayPricing } from '../utils/resellerPricing';
import { useCursorProximity } from '../hooks/useCursorProximity';
import { Reveal } from './ui/Reveal';

interface FlashSaleProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  currencyMode: 'USD' | 'IDR';
  isApprovedReseller?: boolean;
}

export const FlashSaleProductCard: React.FC<FlashSaleProductCardProps> = React.memo(({
  product: rawProduct,
  onQuickView,
  onBuyNow,
  onAddToCart,
  isApprovedReseller = false,
}) => {
  const { language, t } = useLanguage();
  const product = localizeProduct(rawProduct, language);
  const proximityRef = useCursorProximity<HTMLDivElement>();

  const baseIdr = product.priceIdr || 0;
  const originalIdr = product.originalPriceIdr || 0;
  const resellerPricing = resolveResellerDisplayPricing({
    sellingPriceIdr: baseIdr,
    originalPriceIdr: originalIdr,
    isApprovedReseller,
  });
  const effectiveIdr = resellerPricing.finalPriceIdr;

  const displayPromoPrice = formatPriceByLanguage(effectiveIdr, language);
  const displayNormalPrice = resellerPricing.strikethroughPriceIdr
    ? formatPriceByLanguage(resellerPricing.strikethroughPriceIdr, language)
    : null;

  const discountText = product.discountPercent
    ? `-${product.discountPercent}%`
    : originalIdr > baseIdr
      ? `-${Math.round(((originalIdr - baseIdr) / originalIdr) * 100)}%`
      : null;

  return (
    <div
      ref={proximityRef}
      id={`flash-card-${product.id}`}
      onClick={() => onQuickView(product)}
      className="h-full neo-product-card p-5 flex flex-col justify-between cursor-pointer select-none group"
    >
      <div>
        {/* Top Row: Thumbnail + Discount Pill + Quick-View Arrow */}
        <Reveal delayMs={60} durationMs={950} className="flex items-center justify-between gap-2 mb-4">
          <div
            className="cursor-pointer inline-block border-[2.5px] border-[#FAFAFA] rounded-[2px] p-0.5 bg-[#0B0D12] shadow-[3px_3px_0px_#000000] transition-transform duration-300 group-hover:scale-105"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
          >
            <BrandLogo brand={product.brand} size="md" imageUrl={rawProduct.imageUrl} alt={product.name} />
          </div>

          <div className="flex items-center gap-1.5 ml-auto flex-wrap justify-end">
            {discountText && (
              <span className="bg-[#C8FF00] text-[#0B0D12] border-[2px] border-[#0B0D12] font-black text-[11px] px-2 py-0.5 rounded-[2px] font-space tracking-tight uppercase shadow-[2px_2px_0px_#000000]">
                {discountText}
              </span>
            )}
            {resellerPricing.isResellerDiscountApplied && (
              <span className="velo-cyber-gradient text-[#0B0D12] border-[2px] border-[#0B0D12] font-black text-[10px] px-2 py-0.5 rounded-[2px] font-space tracking-tight uppercase">
                Reseller -20%
              </span>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              className="w-8 h-8 rounded-[2px] bg-[#0B0D12] hover:bg-[#C8FF00] border-[2.5px] border-[#FAFAFA] hover:border-[#0B0D12] flex items-center justify-center text-[#FAFAFA] hover:text-[#0B0D12] cursor-pointer flex-shrink-0"
              title={t('product.view_details')}
            >
              <ArrowUpRight className="w-4 h-4 stroke-[2.75]" />
            </button>
          </div>
        </Reveal>

        {/* Product Title & Privacy Badge */}
        <Reveal delayMs={150} durationMs={980}>
          <h3
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
            className="text-base sm:text-[17px] font-extrabold tracking-tight leading-snug uppercase text-[#FAFAFA] font-display line-clamp-1 mt-1 group-hover:text-[#C8FF00] transition-colors"
          >
            {product.name}
          </h3>

          <div className="mt-2.5">
            <span className="inline-flex items-center gap-1.5 bg-[#0B0D12] border-[1.5px] border-[#00E5FF]/60 text-[#00E5FF] px-2.5 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider font-space">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span>{t('product.private_no_sharing')}</span>
            </span>
          </div>
        </Reveal>

        {/* Rating, Stock & Price */}
        <Reveal delayMs={240} durationMs={1000}>
          <div className="flex items-center justify-between text-xs pt-3 mt-3 border-t-2 border-[#FAFAFA]/15 font-space">
            <div className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-[#C8FF00] text-[#C8FF00]" />
              <span className="font-bold text-[#FAFAFA]">{product.rating ? product.rating.toFixed(1) : '4.9'}</span>
            </div>

            <div className="text-[#9CA3AF] font-medium">
              <span>
                {t('product.remaining')}{' '}
                <strong className="font-black text-[#C8FF00]">
                  {product.availableStock && product.availableStock > 0 ? product.availableStock : 7}
                </strong>
              </span>
            </div>
          </div>

          <div
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
            className="flex items-baseline gap-1.5 mt-3 cursor-pointer flex-wrap"
          >
            <span className="text-xl sm:text-2xl font-black text-[#C8FF00] font-space tracking-tight">
              {displayPromoPrice}
            </span>
            <span className="text-xs text-[#9CA3AF] font-bold font-space uppercase">
              /{product.durationBadge?.toLowerCase() || (language === 'zh' ? '月' : language === 'en' ? 'mo' : 'bln')}
            </span>
            {displayNormalPrice && (
              <span className="text-xs text-[#9CA3AF]/65 line-through font-space ml-1">
                {displayNormalPrice}
              </span>
            )}
          </div>
        </Reveal>
      </div>

      {/* Bottom Action Row */}
      <Reveal delayMs={330} durationMs={1020} className="pt-4 mt-4 border-t-2 border-[#FAFAFA]/15">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBuyNow(product);
            }}
            className="neo-btn-lime flex-1 py-2.5 px-4 text-xs sm:text-[13px] font-black uppercase tracking-wider cursor-pointer font-space flex items-center justify-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5 fill-[#0B0D12] text-[#0B0D12]" />
            <span>{t('product.buy_discount')}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
            className="neo-btn-sm w-10 h-10 bg-[#0B0D12] hover:bg-[#00E5FF] text-[#FAFAFA] hover:text-[#0B0D12] flex items-center justify-center flex-shrink-0 cursor-pointer"
            title={t('product.add_cart')}
          >
            <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </Reveal>
    </div>
  );
});
