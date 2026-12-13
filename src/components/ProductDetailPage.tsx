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
    'bg-[#DC2626] text-white',
    'bg-[#090D16] text-white',
    'bg-[#7F1D1D] text-white',
    'bg-[#991B1B] text-white',
    'bg-[#450A0A] text-white',
    'bg-[#B91C1C] text-white',
  ];

  const totalReviewsCount = pick({
    id: `${reviewsData.totalCount} ulasan`,
    en: `${reviewsData.totalCount} reviews`,
    zh: `${reviewsData.totalCount} 条评价`,
    ms: `${reviewsData.totalCount} ulasan`,
  });

  return (
    <div className="min-h-screen checkout-neobrutal-bg text-black font-space pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 space-y-6 sm:space-y-8">
        {/* ========================================================
            1. TOP NAVIGATION / BREADCRUMB BAR
           ======================================================== */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="neo-btn-sm bg-white hover:bg-[#FAF8F4] text-black px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wide inline-flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span>
                {pick({
                  id: 'KEMBALI KE KATALOG',
                  en: 'BACK TO CATALOG',
                  zh: '返回商品目录',
                  ms: 'KEMBALI KE KATALOG',
                })}
              </span>
            </button>

            <nav
              aria-label="Breadcrumb"
              className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-neutral-600"
            >
              <button
                type="button"
                onClick={onBackToCatalog}
                className="hover:text-[#DC2626] cursor-pointer transition-colors"
              >
                {pick({ id: 'Katalog', en: 'Catalog', zh: '目录', ms: 'Katalog' })}
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              <span className="font-black text-black">{localized.name}</span>
            </nav>
          </div>

          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border-2 border-black shadow-[2px_2px_0px_#000] text-[10px] font-black uppercase tracking-wider text-black">
            {translateCategoryLabel(product.category, language)}
          </span>
        </div>

        {/* ========================================================
            2. HERO PRODUK (2 COLUMNS DESKTOP: 45% VISUAL / 55% INFO)
           ======================================================== */}
        <section className="neo-card rounded-2xl p-5 sm:p-8 lg:p-10 neo-scroll-reveal">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            {/* LEFT COLUMN (45% -> 5/12): Visual Banner Card */}
            <div className="lg:col-span-5">
              <div className="relative aspect-square w-full rounded-2xl bg-[#D9252A] border-2 border-black shadow-[6px_6px_0px_#000] p-8 sm:p-10 flex items-center justify-center overflow-hidden select-none">
                {/* Category / Brand Badge */}
                <div className="absolute top-4 left-4 z-10">
                  <span className="px-3 py-1 rounded-lg bg-[#FFFDF8] border-2 border-black text-[11px] font-black uppercase text-black tracking-wider shadow-[3px_3px_0px_#000]">
                    {product.categoryBadgeText || product.brand.toUpperCase()}
                  </span>
                </div>

                {/* Centered Brand Logo */}
                <div className="relative z-10 flex items-center justify-center w-full h-full">
                  <BrandLogo
                    brand={product.brand}
                    size="lg"
                    imageUrl={product.imageUrl}
                    alt={localized.name}
                    className="w-32 h-32 sm:w-44 sm:h-44 rounded-3xl border-2 border-black shadow-[6px_6px_0px_#000] transition-transform duration-500 hover:scale-105"
                  />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN (55% -> 7/12): Product Info & Actions */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                {/* Icon + Big Title */}
                <div className="flex items-center gap-3">
                  <BrandLogo
                    brand={product.brand}
                    size="md"
                    imageUrl={product.imageUrl}
                    alt={localized.name}
                  />
                  <h1 className="text-2xl sm:text-4xl font-black text-black tracking-tight font-display uppercase leading-tight">
                    {localized.name}
                  </h1>
                </div>

                {/* Rating Stars Row */}
                <div className="flex items-center gap-2.5">
                  <div className="flex text-[#F28C28]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs sm:text-sm font-black text-black">
                    {reviewsData.rating.toFixed(1)}{' '}
                    <span className="font-bold text-neutral-600">({totalReviewsCount})</span>
                  </span>
                </div>

                {/* Price Row */}
                <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-2">
                  <span className="text-3xl sm:text-5xl font-black text-[#DC2626] font-mono tracking-tight">
                    {displayPrice}
                  </span>

                  {(resellerPricing.isResellerDiscountApplied || discountPercent > 0) &&
                    originalDisplayPrice && (
                      <span className="text-base sm:text-xl text-neutral-400 line-through font-mono font-bold">
                        {originalDisplayPrice}
                      </span>
                    )}

                  {resellerPricing.isResellerDiscountApplied && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-600 text-white border-2 border-black shadow-[2px_2px_0px_#000] text-xs font-black tracking-wide">
                      Reseller -20%
                    </span>
                  )}
                </div>

                {/* Package & Duration Tiers (if available) */}
                {product.tiers && product.tiers.length > 0 && (
                  <div className="pt-1">
                    <label className="block text-[11px] font-black uppercase text-black mb-2 tracking-wide">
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
                            className={`p-3 rounded-xl text-left cursor-pointer ${
                              isSelected
                                ? 'neo-btn-red-shadow bg-[#FEF2F2] text-black'
                                : 'neo-btn-sm bg-white text-neutral-800 hover:bg-[#FAF8F4]'
                            }`}
                          >
                            <span className="block text-xs font-black truncate">{tier.label}</span>
                            <div className="flex flex-wrap items-baseline gap-1.5 mt-0.5">
                              <span className="text-xs font-black text-[#DC2626] font-mono">
                                {formatPriceByLanguage(tierPricing.finalPriceIdr, language)}
                              </span>
                              {tierPricing.isResellerDiscountApplied && (
                                <span className="text-[10px] text-neutral-400 line-through font-mono">
                                  {formatPriceByLanguage(tier.price, language)}
                                </span>
                              )}
                            </div>
                            {tierPricing.isResellerDiscountApplied && (
                              <span className="inline-block text-[9px] font-black text-white bg-emerald-600 px-1.5 py-0.5 rounded mt-1">
                                Reseller -20%
                              </span>
                            )}
                            {tier.note && (
                              <span className="inline-block text-[9px] font-black text-[#991B1B] bg-red-100 px-1.5 py-0.5 rounded border border-red-300 mt-1 ml-1">
                                {tier.note}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Highlight Pill */}
                <div>
                  {isSoldOut ? (
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-neutral-600 bg-neutral-200 border-2 border-neutral-400 px-4 py-1.5 rounded-xl">
                      {pick({
                        id: 'Habis Terjual (Sold Out)',
                        en: 'Sold Out',
                        zh: '已售罄 (Sold Out)',
                        ms: 'Habis Dijual (Sold Out)',
                      })}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-[#991B1B] bg-[#FEF2F2] px-4 py-1.5 rounded-xl border-2 border-[#7F1D1D] shadow-[3px_3px_0px_#7F1D1D]">
                      <CheckCircle2 className="w-4 h-4 text-[#DC2626] shrink-0" />
                      <span>
                        {pick({
                          id: 'Akun Private - No Sharing - No Invite',
                          en: 'Private Account - No Sharing - No Invite',
                          zh: '独享账号 - 不共享 - 无需邀请',
                          ms: 'Akun Private - No Sharing - No Invite',
                        })}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {/* CTA Row + Trust Badges */}
              <div className="space-y-4 pt-2">
                {isSoldOut ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-4 rounded-xl bg-neutral-300 text-neutral-600 text-xs sm:text-sm font-black uppercase tracking-wider cursor-not-allowed border-2 border-neutral-400"
                  >
                    {t('product.sold_out')}
                  </button>
                ) : (
                  <div className="flex flex-row items-stretch gap-3.5">
                    {/* Big Orange Buy Now CTA */}
                    <button
                      type="button"
                      onClick={() => onBuyNow(activeProductWithTier)}
                      className="neo-btn flex-1 py-4 px-6 rounded-xl bg-[#F28C28] hover:bg-[#DF7918] text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Zap className="w-4 h-4 fill-current" />
                      <span>
                        {pick({
                          id: 'BELI SEKARANG',
                          en: 'BUY NOW',
                          zh: '立即购买',
                          ms: 'BELI SEKARANG',
                        })}
                      </span>
                    </button>

                    {/* Dark Square Cart Icon Button */}
                    <button
                      type="button"
                      onClick={handleAddToCartClick}
                      title={t('product.add_cart')}
                      aria-label={t('product.add_cart')}
                      className="neo-btn w-14 sm:w-16 shrink-0 rounded-xl bg-[#101321] hover:bg-[#DC2626] text-white flex items-center justify-center cursor-pointer"
                    >
                      {addedFeedback ? (
                        <Check className="w-5 h-5 text-emerald-400 stroke-[3]" />
                      ) : (
                        <ShoppingCart className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                )}

                {/* Trust Badges Row */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-black text-black">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border-2 border-black shadow-[2px_2px_0px_#000]">
                    <ShieldCheck className="w-4 h-4 text-[#DC2626]" />
                    <span>
                      {pick({
                        id: '100% Aman',
                        en: '100% Secure',
                        zh: '100% 安全保障',
                        ms: '100% Selamat',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border-2 border-black shadow-[2px_2px_0px_#000]">
                    <Zap className="w-4 h-4 text-[#DC2626]" />
                    <span>
                      {pick({
                        id: 'Pengiriman Instan',
                        en: 'Instant Delivery',
                        zh: '即时发货',
                        ms: 'Penghantaran Pantas',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border-2 border-black shadow-[2px_2px_0px_#000]">
                    <Headphones className="w-4 h-4 text-[#DC2626]" />
                    <span>
                      {pick({
                        id: 'Bantuan 24/7',
                        en: '24/7 Support',
                        zh: '24/7 全天候支持',
                        ms: 'Sokongan 24/7',
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================
            3. BOTTOM FULL-WIDTH TABS CARD (NO INNER SCROLLBOX!)
           ======================================================== */}
        <Reveal>
          <section className="neo-card rounded-2xl overflow-hidden">
            {/* Tab Navigation Bar */}
            <div className="border-b-2 border-black px-5 sm:px-8 flex items-center gap-6 sm:gap-10 text-xs sm:text-sm font-black bg-[#F5F2EA] overflow-x-auto no-scrollbar whitespace-nowrap">
              <button
                type="button"
                onClick={() => setActiveTab('description')}
                className={`py-4 transition-colors relative cursor-pointer uppercase tracking-wide ${
                  activeTab === 'description'
                    ? 'text-[#DC2626] border-b-[3px] border-[#DC2626]'
                    : 'text-neutral-600 hover:text-black'
                }`}
              >
                {pick({
                  id: 'DESKRIPSI',
                  en: 'DESCRIPTION',
                  zh: '商品描述',
                  ms: 'PENERANGAN',
                })}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className={`py-4 transition-colors relative cursor-pointer uppercase tracking-wide ${
                  activeTab === 'reviews'
                    ? 'text-[#DC2626] border-b-[3px] border-[#DC2626]'
                    : 'text-neutral-600 hover:text-black'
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
                    ? 'text-[#DC2626] border-b-[3px] border-[#DC2626]'
                    : 'text-neutral-600 hover:text-black'
                }`}
              >
                {pick({
                  id: 'INFORMASI PRODUK',
                  en: 'PRODUCT INFO',
                  zh: '产品信息',
                  ms: 'MAKLUMAT PRODUK',
                })}
              </button>
            </div>

            {/* TAB 1: ULASAN PELANGGAN (30% Sticky Left / 70% Natural Flow Right) */}
            {activeTab === 'reviews' && (
              <div className="p-5 sm:p-8 lg:p-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* LEFT (30% -> 4/12, Sticky on desktop) */}
                  <aside className="lg:col-span-4 lg:sticky lg:top-24 neo-sticky-card">
                    <div className="neo-card-sm rounded-2xl p-5 sm:p-6 bg-[#FAF8F4]">
                      <div className="flex flex-col items-center lg:items-start">
                        <div className="text-5xl sm:text-6xl font-black text-black font-display leading-none mb-2">
                          {reviewsData.rating.toFixed(1)}
                        </div>

                        <div className="flex text-[#F28C28] mb-1.5">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className="w-5 h-5 fill-current" />
                          ))}
                        </div>

                        <div className="text-xs font-bold text-neutral-600 mb-5">
                          {pick({
                            id: `dari ${totalReviewsCount}`,
                            en: `from ${totalReviewsCount}`,
                            zh: `基于 ${totalReviewsCount}`,
                            ms: `daripada ${totalReviewsCount}`,
                          })}
                        </div>
                      </div>

                      {/* Star Distribution Bars 5 -> 1 */}
                      <div className="w-full space-y-2 text-xs font-bold text-neutral-800">
                        {reviewsData.distribution.map((d) => (
                          <div key={d.star} className="flex items-center gap-2.5">
                            <span className="w-7 text-right font-black">{d.star} ★</span>
                            <div className="flex-1 bg-white border-2 border-black h-3 rounded-sm overflow-hidden">
                              <div
                                className="bg-[#DC2626] h-full transition-all duration-500"
                                style={{ width: `${d.percent}%` }}
                              />
                            </div>
                            <span className="w-9 text-right font-black text-black">
                              {d.percent}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </aside>

                  {/* RIGHT (70% -> 8/12): Write Review Form + Full Natural Scroll Review Cards */}
                  <div className="lg:col-span-8 space-y-4">
                    <EphemeralReviewForm
                      language={language}
                      onSubmitReview={handleAddEphemeralReview}
                    />

                    {displayedReviews.length === 0 ? (
                      <div className="neo-card-sm rounded-2xl py-12 px-6 text-center flex flex-col items-center justify-center space-y-2.5">
                        <div className="w-12 h-12 rounded-xl bg-white border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center text-neutral-400">
                          <Star className="w-6 h-6 stroke-[1.5]" />
                        </div>
                        <h4 className="text-sm font-black text-black font-display uppercase">
                          {pick({
                            id: 'Belum Ada Ulasan untuk Produk Ini',
                            en: 'No Reviews Yet for This Product',
                            zh: '该商品暂无评价',
                            ms: 'Belum Ada Ulasan untuk Produk Ini',
                          })}
                        </h4>
                        <p className="text-xs text-neutral-600 max-w-sm">
                          {pick({
                            id: 'Jadilah pelanggan pertama yang memberikan ulasan setelah menyelesaikan pesanan!',
                            en: 'Be the first buyer to leave a review after completing your order!',
                            zh: '成为完成订单后首位留下评价的用户！',
                            ms: 'Jadilah pembeli pertama yang memberi ulasan selepas membuat pesanan!',
                          })}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {displayedReviews.map((rev, idx) => {
                          const initial = rev.userName.charAt(0).toUpperCase();
                          const colorClass = avatarColors[idx % avatarColors.length];

                          return (
                            <article
                              key={rev.id || idx}
                              className="neo-card-sm rounded-xl p-4 sm:p-5 space-y-2"
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-9 h-9 rounded-lg border-2 border-black flex items-center justify-center font-black text-sm shadow-[2px_2px_0px_#000] shrink-0 ${colorClass}`}
                                >
                                  {initial}
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="text-xs sm:text-sm font-black text-black truncate">
                                      {rev.userName}
                                    </h4>
                                    {rev.isVerified ? (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#991B1B] bg-red-100 border border-red-300 px-2 py-0.5 rounded-md">
                                        <Check className="w-3 h-3 text-[#DC2626] stroke-[3]" />
                                        {pick({
                                          id: 'Pembelian Terverifikasi',
                                          en: 'Verified Purchase',
                                          zh: '已验证购买',
                                          ms: 'Pembelian Disahkan',
                                        })}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-950 bg-amber-200 border border-black px-2 py-0.5 rounded-md">
                                        {pick({
                                          id: 'Ulasan Baru',
                                          en: 'New Review',
                                          zh: '新评论',
                                          ms: 'Ulasan Baharu',
                                        })}
                                      </span>
                                    )}
                                    <span className="text-[11px] text-neutral-400 font-bold">
                                      · {rev.date}
                                    </span>
                                  </div>

                                  <div className="flex text-[#F28C28] mt-0.5">
                                    {[...Array(rev.rating || 5)].map((_, i) => (
                                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <p className="text-xs sm:text-sm text-neutral-800 leading-relaxed font-medium">
                                {rev.comment}
                              </p>
                            </article>
                          );
                        })}

                        {visibleReviewCount < reviewsData.totalCount && (
                          <button
                            type="button"
                            onClick={() =>
                              setVisibleReviewCount((prev) =>
                                Math.min(prev + 15, reviewsData.totalCount)
                              )
                            }
                            className="neo-btn-sm w-full py-3 bg-white hover:bg-[#FAF8F4] text-black text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer"
                          >
                            {pick({
                              id: `Muat Ulasan Lainnya (+15 dari ${reviewsData.totalCount - visibleReviewCount} tersisa)`,
                              en: `Load More Reviews (+15 of ${reviewsData.totalCount - visibleReviewCount} remaining)`,
                              zh: `加载更多评价 (+15 / 剩余 ${reviewsData.totalCount - visibleReviewCount} 条)`,
                              ms: `Muat Ulasan Lainnya (+15 daripada ${reviewsData.totalCount - visibleReviewCount} baki)`,
                            })}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Verification Footnote */}
                <div className="mt-8 pt-4 border-t-2 border-black flex items-center justify-center gap-2 text-xs text-neutral-600 text-center font-bold">
                  <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <span>
                    {pick({
                      id: 'Ulasan ini adalah ulasan terverifikasi pelanggan BuyBits.',
                      en: 'These reviews are from verified BuyBits customers.',
                      zh: '以上均为 BuyBits 平台真实认证买家评价。',
                      ms: 'Ulasan ini adalah ulasan pelanggan BuyBits yang disahkan.',
                    })}
                  </span>
                </div>
              </div>
            )}

            {/* TAB 2: DESKRIPSI */}
            {activeTab === 'description' && (
              <div className="p-5 sm:p-8 lg:p-10 space-y-6">
                <div>
                  <h2 className="text-xs font-black uppercase text-neutral-500 tracking-wider mb-2.5">
                    {pick({
                      id: 'Tentang Produk Ini',
                      en: 'About This Product',
                      zh: '关于此商品',
                      ms: 'Tentang Produk Ini',
                    })}
                  </h2>
                  <p className="text-sm sm:text-base text-neutral-800 leading-relaxed whitespace-pre-line font-medium">
                    {localized.description}
                  </p>
                </div>

                {localized.features && localized.features.length > 0 && (
                  <div className="pt-2 border-t border-neutral-200">
                    <h2 className="text-xs font-black uppercase text-neutral-500 tracking-wider mb-3">
                      {pick({
                        id: 'Fitur & Keunggulan',
                        en: 'Features & Benefits',
                        zh: '功能与优势',
                        ms: 'Ciri & Kelebihan',
                      })}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {localized.features.map((feat, i) => (
                        <div
                          key={i}
                          className="neo-card-sm rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-black font-bold"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: INFORMASI PRODUK */}
            {activeTab === 'info' && (
              <div className="p-5 sm:p-8 lg:p-10 space-y-5">
                <h2 className="text-xs font-black uppercase text-neutral-500 tracking-wider">
                  {pick({
                    id: 'Spesifikasi & Syarat Layanan',
                    en: 'Specifications & Terms of Service',
                    zh: '规格与服务条款',
                    ms: 'Spesifikasi & Terma Perkhidmatan',
                  })}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="neo-card-sm p-4 rounded-xl">
                    <span className="text-[10px] uppercase font-black text-neutral-500 block mb-1">
                      {pick({
                        id: 'Durasi Akun',
                        en: 'Account Duration',
                        zh: '账号时长',
                        ms: 'Tempoh Akaun',
                      })}
                    </span>
                    <span className="font-black text-base text-black">
                      {activeTier?.label ||
                        localized.durationBadge ||
                        pick({ id: '30 Hari', en: '30 Days', zh: '30 天', ms: '30 Hari' })}
                    </span>
                  </div>

                  <div className="neo-card-sm p-4 rounded-xl">
                    <span className="text-[10px] uppercase font-black text-neutral-500 block mb-1">
                      {pick({
                        id: 'Kategori',
                        en: 'Category',
                        zh: '商品分类',
                        ms: 'Kategori',
                      })}
                    </span>
                    <span className="font-black text-base text-black">
                      {translateCategoryLabel(product.category, language)}
                    </span>
                  </div>

                  <div className="neo-card-sm p-4 rounded-xl">
                    <span className="text-[10px] uppercase font-black text-neutral-500 block mb-1">
                      {pick({
                        id: 'Garansi',
                        en: 'Warranty',
                        zh: '售后质保',
                        ms: 'Jaminan',
                      })}
                    </span>
                    <span className="font-black text-base text-black">
                      {localized.warrantyText ||
                        pick({
                          id: 'Garansi Penuh 30 Hari',
                          en: '30-Day Full Warranty',
                          zh: '30 天全额质保',
                          ms: 'Jaminan Penuh 30 Hari',
                        })}
                    </span>
                  </div>

                  <div className="neo-card-sm p-4 rounded-xl">
                    <span className="text-[10px] uppercase font-black text-neutral-500 block mb-1">
                      {pick({
                        id: 'Waktu Pengiriman',
                        en: 'Delivery Time',
                        zh: '发货时效',
                        ms: 'Masa Penghantaran',
                      })}
                    </span>
                    <span className="font-black text-base text-black">
                      {localized.deliveryTime ||
                        pick({
                          id: 'Instan 1-3 Menit',
                          en: 'Instant 1-3 Minutes',
                          zh: '1-3 分钟即时发货',
                          ms: 'Pantas 1-3 Minit',
                        })}
                    </span>
                  </div>
                </div>

                {product.specs && Object.keys(product.specs).length > 0 && (
                  <div className="pt-2">
                    <h3 className="text-[11px] font-black text-black uppercase mb-2.5">
                      {pick({
                        id: 'Detail Spesifikasi:',
                        en: 'Specification Details:',
                        zh: '规格详情：',
                        ms: 'Butiran Spesifikasi:',
                      })}
                    </h3>
                    <div className="space-y-2">
                      {Object.entries(product.specs).map(([key, val]) => (
                        <div
                          key={key}
                          className="flex justify-between text-xs py-2.5 px-3.5 bg-[#FAF8F4] border-2 border-black rounded-xl"
                        >
                          <span className="text-neutral-600 font-bold">{key}:</span>
                          <span className="font-black text-black">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </Reveal>
      </div>
    </div>
  );
};
