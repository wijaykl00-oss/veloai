import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Star,
  ShieldCheck,
  Zap,
  CheckCircle2,
  ShoppingCart,
  Headphones,
  AlertCircle,
  Check,
  ChevronRight,
} from 'lucide-react';
import { Product, Review, User } from '../types';
import { BrandLogo } from './BrandLogo';
import { convertUsdToIdr, convertIdrToUsd, formatPriceByLanguage } from '../data/products';
import { getProductReviewsData } from '../data/reviews';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { EphemeralReviewForm } from './EphemeralReviewForm';
import { localizeProduct, translateCategoryLabel } from '../i18n/productTranslations';
import { Reveal } from './ui/Reveal';
import {
  calculateResellerPriceIdr,
  isApprovedResellerAccount,
  resolveResellerDisplayPricing,
} from '../utils/resellerPricing';

interface ProductDetailPageProps {
  product: Product;
  onBackToCatalog: () => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  currentUser: User | null;
  onOpenAuthModal: () => void;
  onAddReview: (productId: string, newReview: Review) => void;
  currencyMode: 'USD' | 'IDR';
  isFlashSaleActive?: boolean;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  onBackToCatalog,
  onAddToCart,
  onBuyNow,
  currentUser,
  isFlashSaleActive = false,
}) => {
  const { language, t } = useLanguage();
  const isApprovedReseller = isApprovedResellerAccount(currentUser);
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const [activeTab, setActiveTab] = useState<'description' | 'reviews' | 'info'>('reviews');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const [visibleReviewCount, setVisibleReviewCount] = useState(12);
  const [ephemeralReviewsByProduct, setEphemeralReviewsByProduct] = useState<
    Record<string, Review[]>
  >({});

  // Reset tab, tier, and review pagination whenever a different product is opened
  useEffect(() => {
    setActiveTab('reviews');
    setAddedFeedback(false);
    setSelectedTierIndex(0);
    setVisibleReviewCount(12);
  }, [product.id]);

  const localized = useMemo(() => localizeProduct(product, language), [product, language]);

  const baseReviewsData = useMemo(
    () => getProductReviewsData(localized, language),
    [localized, language]
  );

  const sessionReviews = ephemeralReviewsByProduct[product.id] || [];

  const reviewsData = useMemo(() => {
    if (sessionReviews.length === 0) return baseReviewsData;

    const mergedReviews = [...sessionReviews, ...baseReviewsData.reviews];
    const totalCount = baseReviewsData.totalCount + sessionReviews.length;

    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of mergedReviews) {
      const star = Math.min(5, Math.max(1, Math.round(r.rating || 5)));
      counts[star] = (counts[star] || 0) + 1;
    }

    const distribution = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      percent: totalCount > 0 ? Math.round((counts[star] / totalCount) * 100) : star === 5 ? 100 : 0,
    }));

    const sessionSum = sessionReviews.reduce((sum, r) => sum + (r.rating || 5), 0);
    const weightedRating =
      totalCount > 0
        ? Math.round(
            ((baseReviewsData.rating * baseReviewsData.totalCount + sessionSum) / totalCount) * 10
          ) / 10
        : baseReviewsData.rating;

    return {
      reviews: mergedReviews,
      totalCount,
      rating: weightedRating,
      distribution,
    };
  }, [baseReviewsData, sessionReviews]);

  const handleAddEphemeralReview = (newReview: Review) => {
    setEphemeralReviewsByProduct((prev) => ({
      ...prev,
      [product.id]: [newReview, ...(prev[product.id] || [])],
    }));
  };

  const displayedReviews = reviewsData.reviews.slice(0, visibleReviewCount);

  const activeTier = product.tiers?.[selectedTierIndex] || product.tiers?.[0];
  const activePriceIdr =
    activeTier?.price ??
    product.priceIdr ??
    (product.priceUsd ? convertUsdToIdr(product.priceUsd) : 0);
  const activePriceUsd = convertIdrToUsd(activePriceIdr);

  const activeProductWithTier: Product = {
    ...product,
    priceIdr: activePriceIdr,
    priceUsd: activePriceUsd,
    durationBadge: activeTier?.label ? activeTier.label.toUpperCase() : product.durationBadge,
    selectedTier: activeTier,
  };

  const isSoldOut = false;
  const isFlashSaleEligible = !isSoldOut && isFlashSaleActive && product.category !== 'PRODUK AKUN';

  const normalEffectivePriceIdr =
    product.flashSalePriceUsd && !activeTier
      ? convertUsdToIdr(product.flashSalePriceUsd)
      : isFlashSaleEligible &&
        !product.discountPercent &&
        !product.originalPriceIdr &&
        !activeTier
      ? Math.round(activePriceIdr * 0.2)
      : activePriceIdr;

  const storeOriginalPriceIdr =
    product.originalPriceIdr ||
    (isFlashSaleEligible && !activeTier
      ? product.originalPriceUsd
        ? convertUsdToIdr(product.originalPriceUsd)
        : activePriceIdr
      : 0);

  const resellerPricing = resolveResellerDisplayPricing({
    sellingPriceIdr: normalEffectivePriceIdr,
    originalPriceIdr: storeOriginalPriceIdr,
    isApprovedReseller,
  });
  const effectivePriceIdr = resellerPricing.finalPriceIdr;
  const rawOriginalPriceIdr = resellerPricing.strikethroughPriceIdr || 0;

  const displayPrice = formatPriceByLanguage(effectivePriceIdr, language);
  const originalDisplayPrice =
    rawOriginalPriceIdr > effectivePriceIdr
      ? formatPriceByLanguage(rawOriginalPriceIdr, language)
      : null;

  const discountPercent =
    product.discountPercent ||
    (rawOriginalPriceIdr > effectivePriceIdr
      ? Math.round(((rawOriginalPriceIdr - effectivePriceIdr) / rawOriginalPriceIdr) * 100)
      : isFlashSaleEligible
      ? 80
      : resellerPricing.isResellerDiscountApplied
      ? 20
      : 0);

  const handleAddToCartClick = () => {
    if (isSoldOut) return;
    onAddToCart(activeProductWithTier);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const avatarColors = [
    'bg-[#C8FF00] text-[#0B0D12]',
    'bg-[#00E5FF] text-[#0B0D12]',
    'bg-[#2563EB] text-[#FAFAFA]',
    'bg-[#FAFAFA] text-[#0B0D12]',
  ];

  const totalReviewsCount = pick({
    id: `${reviewsData.totalCount} ulasan`,
    en: `${reviewsData.totalCount} reviews`,
    zh: `${reviewsData.totalCount} 条评价`,
    ms: `${reviewsData.totalCount} ulasan`,
  });

  return (
    <div className="min-h-screen checkout-neobrutal-bg text-[#FAFAFA] font-space pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6 sm:space-y-8">
        {/* 1. TOP BAR, VELOAI LOGO & BACK BUTTON */}
        <Reveal immediate delayMs={0} durationMs={950}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onBackToCatalog}
                className="neo-btn-sm bg-[#141822] hover:bg-[#C8FF00] text-[#FAFAFA] hover:text-[#0B0D12] px-4 py-2 text-xs font-black uppercase tracking-wide inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2.75]" />
                <span>
                  {pick({
                    id: 'KEMBALI KE KATALOG',
                    en: 'BACK TO CATALOG',
                    zh: '返回商品目录',
                    ms: 'KEMBALI KE KATALOG',
                  })}
                </span>
              </button>

              <div className="hidden sm:flex items-center gap-2 pl-2 border-l-2 border-[#FAFAFA]/20">
                <img
                  src="/veloai-logo.png"
                  alt="VeloAI"
                  className="w-6 h-6 rounded-[2px] border border-[#C8FF00] object-cover"
                />
                <span className="text-xs font-black uppercase text-[#C8FF00] font-display">
                  VELOAI
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                <span className="text-xs font-bold text-[#FAFAFA] truncate max-w-[260px]">
                  {localized.name}
                </span>
              </div>
            </div>

            <span className="inline-flex items-center px-3 py-1 rounded-[2px] bg-[#141822] border-[2px] border-[#00E5FF] shadow-[3px_3px_0px_#000000] text-[10px] font-black uppercase tracking-wider text-[#00E5FF]">
              {translateCategoryLabel(product.category, language)}
            </span>
          </div>
        </Reveal>

        {/* 2. HERO PRODUK (FULL-SCREEN DARK NEO-BRUTALIST) */}
        <section className="neo-card p-5 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            {/* LEFT COLUMN: Product Visual Container */}
            <Reveal immediate delayMs={100} durationMs={1000} className="lg:col-span-5">
              <div className="relative aspect-square w-full rounded-[2px] bg-[#0B0D12] border-[3px] border-[#C8FF00] shadow-[6px_6px_0px_#C8FF00] p-8 sm:p-10 flex items-center justify-center overflow-hidden select-none">
                <div
                  className="absolute inset-0 opacity-20 pointer-events-none"
                  style={{
                    backgroundImage:
                      'linear-gradient(135deg, rgba(0,229,255,0.28) 0%, rgba(37,99,235,0.18) 60%, rgba(200,255,0,0.12) 100%)',
                  }}
                />

                <div className="absolute top-4 left-4 z-10">
                  <span className="px-3 py-1 rounded-[2px] bg-[#C8FF00] border-[2px] border-[#0B0D12] text-[11px] font-black uppercase text-[#0B0D12] tracking-wider shadow-[3px_3px_0px_#000000]">
                    {product.categoryBadgeText || product.brand.toUpperCase()}
                  </span>
                </div>

                <div className="relative z-10 flex items-center justify-center w-full h-full">
                  <div className="border-[3px] border-[#FAFAFA] rounded-[2px] shadow-[6px_6px_0px_#000000] bg-[#141822] p-2">
                    <BrandLogo
                      brand={product.brand}
                      size="lg"
                      imageUrl={product.imageUrl}
                      alt={localized.name}
                      className="w-32 h-32 sm:w-44 sm:h-44 rounded-[2px] transition-transform duration-500 hover:scale-105"
                    />
                  </div>
                </div>
              </div>
            </Reveal>

            {/* RIGHT COLUMN: Product Name, Description, Pricing & CTA */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              {/* Product Name & Description */}
              <Reveal immediate delayMs={200} durationMs={1000} className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="border-[2px] border-[#FAFAFA] rounded-[2px] bg-[#0B0D12] p-0.5">
                    <BrandLogo
                      brand={product.brand}
                      size="md"
                      imageUrl={product.imageUrl}
                      alt={localized.name}
                    />
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold text-[#FAFAFA] tracking-tight font-display uppercase leading-tight">
                    {localized.name}
                  </h1>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="flex text-[#C8FF00]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs sm:text-sm font-black text-[#FAFAFA]">
                    {reviewsData.rating.toFixed(1)}{' '}
                    <span className="font-bold text-[#9CA3AF]">({totalReviewsCount})</span>
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed font-body line-clamp-3">
                  {localized.description}
                </p>

                <div>
                  <span className="inline-flex items-center gap-2 text-xs font-black text-[#00E5FF] bg-[#0B0D12] px-3.5 py-1.5 rounded-[2px] border-[2px] border-[#00E5FF] shadow-[3px_3px_0px_#000000] uppercase">
                    <CheckCircle2 className="w-4 h-4 text-[#00E5FF] shrink-0" />
                    <span>
                      {pick({
                        id: 'Akun Private - No Sharing - No Invite',
                        en: 'Private Account - No Sharing - No Invite',
                        zh: '独享账号 - 不共享 - 无需邀请',
                        ms: 'Akun Private - No Sharing - No Invite',
                      })}
                    </span>
                  </span>
                </div>
              </Reveal>

              {/* Price Breakdown, Tiers & Buy CTA */}
              <Reveal immediate delayMs={300} durationMs={1050} className="space-y-5 pt-4 border-t-2 border-[#FAFAFA]/15">
                <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-2">
                  <span className="text-3xl sm:text-5xl font-black text-[#C8FF00] font-mono tracking-tight">
                    {displayPrice}
                  </span>

                  {(resellerPricing.isResellerDiscountApplied || discountPercent > 0) &&
                    originalDisplayPrice && (
                      <span className="text-base sm:text-xl text-[#9CA3AF]/60 line-through font-mono font-bold">
                        {originalDisplayPrice}
                      </span>
                    )}

                  {resellerPricing.isResellerDiscountApplied && (
                    <span className="inline-flex items-center px-3 py-1 rounded-[2px] velo-cyber-gradient text-[#0B0D12] border-2 border-[#0B0D12] text-xs font-black tracking-wide uppercase">
                      Reseller -20%
                    </span>
                  )}
                </div>

                {/* Package & Duration Tiers */}
                {product.tiers && product.tiers.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-black uppercase text-[#9CA3AF] mb-2.5 tracking-wider">
                      {pick({
                        id: 'PILIHAN PAKET & DURASI:',
                        en: 'PACKAGE & DURATION OPTIONS:',
                        zh: '套餐与时长选择：',
                        ms: 'PILIHAN PAKEJ & TEMPOH:',
                      })}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {product.tiers.map((tier, idx) => {
                        const isSelected = selectedTierIndex === idx;
                        const tierPricing = calculateResellerPriceIdr(tier.price, isApprovedReseller);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedTierIndex(idx)}
                            className={`p-3 rounded-[2px] text-left cursor-pointer border-[2.5px] transition-all ${
                              isSelected
                                ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12] shadow-[4px_4px_0px_#000000]'
                                : 'bg-[#0B0D12] text-[#FAFAFA] border-[#FAFAFA]/40 hover:border-[#C8FF00]'
                            }`}
                          >
                            <span className="block text-xs font-black truncate uppercase">{tier.label}</span>
                            <div className="flex flex-wrap items-baseline gap-1.5 mt-0.5">
                              <span className={`text-xs font-black font-mono ${isSelected ? 'text-[#0B0D12]' : 'text-[#C8FF00]'}`}>
                                {formatPriceByLanguage(tierPricing.finalPriceIdr, language)}
                              </span>
                              {tierPricing.isResellerDiscountApplied && (
                                <span className={`text-[10px] line-through font-mono ${isSelected ? 'text-[#0B0D12]/60' : 'text-[#9CA3AF]/60'}`}>
                                  {formatPriceByLanguage(tier.price, language)}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* CTA Row */}
                <div className="flex flex-row items-stretch gap-3.5">
                  <button
                    type="button"
                    onClick={() => onBuyNow(activeProductWithTier)}
                    className="neo-btn-lime flex-1 py-4 px-6 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Zap className="w-4 h-4 fill-[#0B0D12]" />
                    <span>
                      {pick({
                        id: 'BELI SEKARANG • DYNAMIC QRIS',
                        en: 'BUY NOW • DYNAMIC QRIS',
                        zh: '立即购买 • 动态 QRIS',
                        ms: 'BELI SEKARANG • DYNAMIC QRIS',
                      })}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAddToCartClick}
                    title={t('product.add_cart')}
                    aria-label={t('product.add_cart')}
                    className="neo-btn w-14 sm:w-16 shrink-0 bg-[#0B0D12] hover:bg-[#00E5FF] text-[#FAFAFA] hover:text-[#0B0D12] flex items-center justify-center cursor-pointer"
                  >
                    {addedFeedback ? (
                      <Check className="w-5 h-5 text-[#C8FF00] stroke-[3]" />
                    ) : (
                      <ShoppingCart className="w-5 h-5 stroke-[2.5]" />
                    )}
                  </button>
                </div>

                {/* Trust Badges */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1 text-[11px] font-black uppercase">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-[#0B0D12] border-[2px] border-[#FAFAFA]/40 text-[#FAFAFA]">
                    <ShieldCheck className="w-4 h-4 text-[#C8FF00]" />
                    <span>{pick({ id: '100% Aman', en: '100% Secure', zh: '100% 安全', ms: '100% Selamat' })}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-[#0B0D12] border-[2px] border-[#FAFAFA]/40 text-[#FAFAFA]">
                    <Zap className="w-4 h-4 text-[#00E5FF]" />
                    <span>{pick({ id: 'Instan 1-3 Menit', en: 'Instant Delivery', zh: '即时发货', ms: 'Pantas' })}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-[#0B0D12] border-[2px] border-[#FAFAFA]/40 text-[#FAFAFA]">
                    <Headphones className="w-4 h-4 text-[#C8FF00]" />
                    <span>{pick({ id: 'Support 24/7', en: '24/7 Support', zh: '24/7 客服', ms: 'Sokongan 24/7' })}</span>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 3. BOTTOM FULL-WIDTH TABS CARD */}
        <Reveal delayMs={400} durationMs={1000}>
          <section className="neo-card overflow-hidden">
            <div className="border-b-[3px] border-[#FAFAFA] px-5 sm:px-8 flex items-center gap-6 sm:gap-10 text-xs sm:text-sm font-black bg-[#0B0D12] overflow-x-auto no-scrollbar whitespace-nowrap">
              <button
                type="button"
                onClick={() => setActiveTab('description')}
                className={`py-4 transition-colors relative cursor-pointer uppercase tracking-wide ${
                  activeTab === 'description'
                    ? 'text-[#C8FF00] border-b-[3px] border-[#C8FF00]'
                    : 'text-[#9CA3AF] hover:text-[#FAFAFA]'
                }`}
              >
                {pick({ id: 'DESKRIPSI', en: 'DESCRIPTION', zh: '商品描述', ms: 'PENERANGAN' })}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className={`py-4 transition-colors relative cursor-pointer uppercase tracking-wide ${
                  activeTab === 'reviews'
                    ? 'text-[#C8FF00] border-b-[3px] border-[#C8FF00]'
                    : 'text-[#9CA3AF] hover:text-[#FAFAFA]'
                }`}
              >
                {pick({
                  id: `ULASAN PELANGGAN (${reviewsData.totalCount})`,
                  en: `CUSTOMER REVIEWS (${reviewsData.totalCount})`,
                  zh: `客户评价 (${reviewsData.totalCount})`,
                  ms: `ULASAN PELANGGAN (${reviewsData.totalCount})`,
                })}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('info')}
                className={`py-4 transition-colors relative cursor-pointer uppercase tracking-wide ${
                  activeTab === 'info'
                    ? 'text-[#C8FF00] border-b-[3px] border-[#C8FF00]'
                    : 'text-[#9CA3AF] hover:text-[#FAFAFA]'
                }`}
              >
                {pick({ id: 'INFORMASI PRODUK', en: 'PRODUCT INFO', zh: '产品信息', ms: 'MAKLUMAT PRODUK' })}
              </button>
            </div>

            {activeTab === 'reviews' && (
              <div className="p-5 sm:p-8 lg:p-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <aside className="lg:col-span-4 lg:sticky lg:top-24">
                    <div className="neo-card-sm p-5 sm:p-6">
                      <div className="flex flex-col items-center lg:items-start">
                        <div className="text-5xl sm:text-6xl font-black text-[#C8FF00] font-display leading-none mb-2">
                          {reviewsData.rating.toFixed(1)}
                        </div>
                        <div className="flex text-[#C8FF00] mb-1.5">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className="w-5 h-5 fill-current" />
                          ))}
                        </div>
                        <div className="text-xs font-bold text-[#9CA3AF] mb-5">
                          {pick({
                            id: `dari ${totalReviewsCount}`,
                            en: `from ${totalReviewsCount}`,
                            zh: `基于 ${totalReviewsCount}`,
                            ms: `daripada ${totalReviewsCount}`,
                          })}
                        </div>
                      </div>

                      <div className="w-full space-y-2 text-xs font-bold text-[#FAFAFA]">
                        {reviewsData.distribution.map((d) => (
                          <div key={d.star} className="flex items-center gap-2.5">
                            <span className="w-7 text-right font-black text-[#C8FF00]">{d.star} ★</span>
                            <div className="flex-1 bg-[#141822] border-2 border-[#FAFAFA]/40 h-3 rounded-[2px] overflow-hidden">
                              <div
                                className="bg-[#C8FF00] h-full transition-all duration-500"
                                style={{ width: `${d.percent}%` }}
                              />
                            </div>
                            <span className="w-9 text-right font-black text-[#FAFAFA]">{d.percent}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </aside>

                  <div className="lg:col-span-8 space-y-4">
                    <EphemeralReviewForm
                      language={language}
                      onSubmitReview={handleAddEphemeralReview}
                    />

                    {displayedReviews.length === 0 ? (
                      <div className="neo-card-sm py-12 px-6 text-center flex flex-col items-center justify-center space-y-2.5">
                        <Star className="w-7 h-7 text-[#C8FF00]" />
                        <h4 className="text-sm font-black text-[#FAFAFA] font-display uppercase">
                          {pick({
                            id: 'Belum Ada Ulasan',
                            en: 'No Reviews Yet',
                            zh: '暂无评价',
                            ms: 'Belum Ada Ulasan',
                          })}
                        </h4>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {displayedReviews.map((rev, idx) => {
                          const initial = rev.userName.charAt(0).toUpperCase();
                          const colorClass = avatarColors[idx % avatarColors.length];

                          return (
                            <article key={rev.id || idx} className="neo-card-sm p-4 sm:p-5 space-y-2">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-9 h-9 rounded-[2px] border-2 border-[#FAFAFA] flex items-center justify-center font-black text-sm shrink-0 ${colorClass}`}
                                >
                                  {initial}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="text-xs sm:text-sm font-black text-[#FAFAFA] truncate">
                                      {rev.userName}
                                    </h4>
                                    {rev.isVerified && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#0B0D12] bg-[#C8FF00] px-2 py-0.5 rounded-[2px] uppercase">
                                        <Check className="w-3 h-3 stroke-[3]" />
                                        {pick({
                                          id: 'Terverifikasi',
                                          en: 'Verified',
                                          zh: '已验证',
                                          ms: 'Disahkan',
                                        })}
                                      </span>
                                    )}
                                    <span className="text-[11px] text-[#9CA3AF] font-bold">· {rev.date}</span>
                                  </div>
                                  <div className="flex text-[#C8FF00] mt-0.5">
                                    {[...Array(rev.rating || 5)].map((_, i) => (
                                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                                    ))}
                                  </div>
                                </div>
                              </div>
                              <p className="text-xs sm:text-sm text-[#FAFAFA]/85 leading-relaxed font-body">
                                {rev.comment}
                              </p>
                            </article>
                          );
                        })}

                        {visibleReviewCount < reviewsData.totalCount && (
                          <button
                            type="button"
                            onClick={() =>
                              setVisibleReviewCount((prev) => Math.min(prev + 15, reviewsData.totalCount))
                            }
                            className="neo-btn-sm w-full py-3 bg-[#141822] hover:bg-[#C8FF00] text-[#FAFAFA] hover:text-[#0B0D12] text-xs font-black uppercase tracking-wider cursor-pointer"
                          >
                            {pick({
                              id: `Muat Ulasan Lainnya (+15)`,
                              en: `Load More Reviews (+15)`,
                              zh: `加载更多评价 (+15)`,
                              ms: `Muat Ulasan Lainnya (+15)`,
                            })}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t-2 border-[#FAFAFA]/15 flex items-center justify-center gap-2 text-xs text-[#9CA3AF] text-center font-bold">
                  <AlertCircle className="w-4 h-4 text-[#00E5FF] shrink-0" />
                  <span>
                    {pick({
                      id: 'Ulasan terverifikasi pelanggan VeloAI — The AI Marketplace.',
                      en: 'Verified customer reviews on VeloAI — The AI Marketplace.',
                      zh: '以上均为 VeloAI 平台真实认证买家评价。',
                      ms: 'Ulasan pelanggan VeloAI yang disahkan.',
                    })}
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'description' && (
              <div className="p-5 sm:p-8 lg:p-10 space-y-6">
                <div>
                  <h2 className="text-xs font-black uppercase text-[#C8FF00] tracking-wider mb-2.5">
                    {pick({ id: 'Tentang Produk Ini', en: 'About This Product', zh: '关于此商品', ms: 'Tentang Produk Ini' })}
                  </h2>
                  <p className="text-sm sm:text-base text-[#FAFAFA]/90 leading-relaxed whitespace-pre-line font-body">
                    {localized.description}
                  </p>
                </div>

                {localized.features && localized.features.length > 0 && (
                  <div className="pt-4 border-t-2 border-[#FAFAFA]/15">
                    <h2 className="text-xs font-black uppercase text-[#00E5FF] tracking-wider mb-3">
                      {pick({ id: 'Fitur & Keunggulan', en: 'Features & Benefits', zh: '功能与优势', ms: 'Ciri & Kelebihan' })}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {localized.features.map((feat, i) => (
                        <div key={i} className="neo-card-sm p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-[#FAFAFA] font-bold">
                          <CheckCircle2 className="w-4 h-4 text-[#C8FF00] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'info' && (
              <div className="p-5 sm:p-8 lg:p-10 space-y-5">
                <h2 className="text-xs font-black uppercase text-[#C8FF00] tracking-wider">
                  {pick({ id: 'Spesifikasi & Syarat Layanan', en: 'Specifications & Terms', zh: '规格与服务条款', ms: 'Spesifikasi & Terma' })}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="neo-card-sm p-4">
                    <span className="text-[10px] uppercase font-black text-[#9CA3AF] block mb-1">
                      {pick({ id: 'Durasi Akun', en: 'Account Duration', zh: '账号时长', ms: 'Tempoh Akaun' })}
                    </span>
                    <span className="font-black text-base text-[#C8FF00]">
                      {activeTier?.label || localized.durationBadge || '30 Hari'}
                    </span>
                  </div>
                  <div className="neo-card-sm p-4">
                    <span className="text-[10px] uppercase font-black text-[#9CA3AF] block mb-1">
                      {pick({ id: 'Kategori', en: 'Category', zh: '商品分类', ms: 'Kategori' })}
                    </span>
                    <span className="font-black text-base text-[#FAFAFA]">
                      {translateCategoryLabel(product.category, language)}
                    </span>
                  </div>
                  <div className="neo-card-sm p-4">
                    <span className="text-[10px] uppercase font-black text-[#9CA3AF] block mb-1">
                      {pick({ id: 'Garansi', en: 'Warranty', zh: '售后质保', ms: 'Jaminan' })}
                    </span>
                    <span className="font-black text-base text-[#00E5FF]">
                      {localized.warrantyText || 'Garansi Penuh 30 Hari'}
                    </span>
                  </div>
                  <div className="neo-card-sm p-4">
                    <span className="text-[10px] uppercase font-black text-[#9CA3AF] block mb-1">
                      {pick({ id: 'Waktu Pengiriman', en: 'Delivery Time', zh: '发货时效', ms: 'Masa Penghantaran' })}
                    </span>
                    <span className="font-black text-base text-[#FAFAFA]">
                      {localized.deliveryTime || 'Instan 1-3 Menit'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </section>
        </Reveal>
      </div>
    </div>
  );
};
