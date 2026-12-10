import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Star,
  ShieldCheck,
  CheckCircle2,
  ShoppingCart,
  Headphones,
  AlertCircle,
  Check,
  Clock,
  ArrowLeft,
} from 'lucide-react';
import { Product, Review, User } from '../types';
import { BrandLogo } from './BrandLogo';
import { convertUsdToIdr, convertIdrToUsd, formatPriceByLanguage } from '../data/products';
import { getProductReviewsData } from '../data/reviews';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { ModalPortal } from './ModalPortal';
import { EphemeralReviewForm } from './EphemeralReviewForm';
import { Reveal } from './ui/Reveal';
import { localizeProduct, translateCategoryLabel } from '../i18n/productTranslations';

interface ProductDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  currentUser: User | null;
  onOpenAuthModal: () => void;
  onAddReview: (productId: string, newReview: Review) => void;
  currencyMode: 'USD' | 'IDR';
  isFlashSaleActive?: boolean;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
  onBuyNow,
  isFlashSaleActive = false,
}) => {
  const { language, t } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const [activeTab, setActiveTab] = useState<'description' | 'reviews' | 'info'>('description');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const [visibleReviewCount, setVisibleReviewCount] = useState(15);
  const [ephemeralReviewsByProduct, setEphemeralReviewsByProduct] = useState<Record<string, Review[]>>({});

  useEffect(() => {
    if (isOpen) {
      setActiveTab('description');
      setAddedFeedback(false);
      setSelectedTierIndex(0);
      setVisibleReviewCount(15);
    }
  }, [isOpen, product?.id]);

  const localized = product ? localizeProduct(product, language) : null;
  const baseReviewsData = useMemo(
    () =>
      localized
        ? getProductReviewsData(localized, language)
        : {
            reviews: [] as Review[],
            totalCount: 0,
            rating: 4.9,
            distribution: [] as { star: number; percent: number; count: number }[],
          },
    [localized, language]
  );

  const sessionReviews = product ? ephemeralReviewsByProduct[product.id] || [] : [];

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
        ? Math.round(((baseReviewsData.rating * baseReviewsData.totalCount + sessionSum) / totalCount) * 10) / 10
        : baseReviewsData.rating;

    return {
      reviews: mergedReviews,
      totalCount,
      rating: weightedRating,
      distribution,
    };
  }, [baseReviewsData, sessionReviews]);

  if (!isOpen || !product || !localized) return null;

  const handleAddEphemeralReview = (newReview: Review) => {
    setEphemeralReviewsByProduct((prev) => ({
      ...prev,
      [product.id]: [newReview, ...(prev[product.id] || [])],
    }));
  };

  const displayedReviews = reviewsData.reviews.slice(0, visibleReviewCount);

  const handleReviewsScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop - clientHeight < 80) {
      if (visibleReviewCount < reviewsData.totalCount) {
        setVisibleReviewCount((prev) => Math.min(prev + 15, reviewsData.totalCount));
      }
    }
  };

  const activeTier = product.tiers?.[selectedTierIndex] || product.tiers?.[0];
  const activePriceIdr =
    activeTier?.price ?? product.priceIdr ?? (product.priceUsd ? convertUsdToIdr(product.priceUsd) : 0);
  const activePriceUsd = convertIdrToUsd(activePriceIdr);

  const activeProductWithTier: Product = {
    ...product,
    priceIdr: activePriceIdr,
    priceUsd: activePriceUsd,
    durationBadge: activeTier?.label ? activeTier.label.toUpperCase() : product.durationBadge,
    selectedTier: activeTier,
  };

  const isSoldOut = activePriceIdr <= 0 || product.availableStock === 0;
  const isFlashSaleEligible = !isSoldOut && isFlashSaleActive && product.category !== 'PRODUK AKUN';

  const effectivePriceIdr =
    product.flashSalePriceUsd && !activeTier
      ? convertUsdToIdr(product.flashSalePriceUsd)
      : isFlashSaleEligible && !product.discountPercent && !product.originalPriceIdr && !activeTier
      ? Math.round(activePriceIdr * 0.2)
      : activePriceIdr;

  const rawOriginalPriceIdr =
    product.originalPriceIdr ||
    (isFlashSaleEligible && !activeTier
      ? product.originalPriceUsd
        ? convertUsdToIdr(product.originalPriceUsd)
        : activePriceIdr
      : 0);

  // Strictly single currency matching active language
  const displayPrice = formatPriceByLanguage(effectivePriceIdr, language);
  const originalDisplayPrice =
    rawOriginalPriceIdr > effectivePriceIdr ? formatPriceByLanguage(rawOriginalPriceIdr, language) : null;

  const durationText =
    activeTier?.label ||
    localized.durationBadge ||
    pick({ id: '30 Hari', en: '30 Days', zh: '30 天', ms: '30 Hari' });

  const warrantySummary =
    localized.warrantyText ||
    pick({
      id: 'Garansi sesuai masa aktif',
      en: 'Active-period warranty',
      zh: '有效期内质保',
      ms: 'Jaminan sepanjang tempoh aktif',
    });

  const deliverySummary =
    localized.deliveryTime ||
    pick({
      id: 'Diproses setelah verifikasi',
      en: 'Processed after verification',
      zh: '付款核验后发货',
      ms: 'Diproses selepas pengesahan',
    });

  const handleAddToCartClick = () => {
    if (isSoldOut) return;
    onAddToCart(activeProductWithTier);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const totalReviewsCount = pick({
    id: `${reviewsData.totalCount} ulasan`,
    en: `${reviewsData.totalCount} reviews`,
    zh: `${reviewsData.totalCount} 条评价`,
    ms: `${reviewsData.totalCount} ulasan`,
  });

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      {/* Responsive: Dedicated full-height detail screen on mobile, refined spacious modal on desktop */}
      <div className="modal-content relative w-full max-w-4xl min-h-[100dvh] sm:min-h-0 sm:max-h-[calc(100dvh-40px)] bg-white sm:rounded-2xl border-0 sm:border border-[#E3DED5] shadow-[0_24px_60px_-16px_rgba(23,28,43,0.22)] overflow-hidden flex flex-col z-10">
        {/* Mobile Sticky Top Header Bar */}
        <div className="sm:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-white/95 backdrop-blur-md border-b border-[#E3DED5]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#171C2B] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{pick({ id: 'Kembali', en: 'Back', zh: '返回', ms: 'Kembali' })}</span>
          </button>
          <span className="text-xs font-medium text-[#747782] truncate max-w-[180px]">
            {translateCategoryLabel(product.category, language)}
          </span>
        </div>

        {/* Desktop Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="hidden sm:flex absolute top-5 right-5 w-9 h-9 rounded-xl bg-[#F6F4EF] border border-[#E3DED5] text-[#747782] hover:text-[#171C2B] hover:border-[#CFC8BA] transition-colors duration-150 items-center justify-center cursor-pointer z-30"
          title={pick({ id: 'Tutup', en: 'Close', zh: '关闭', ms: 'Tutup' })}
          aria-label={pick({ id: 'Tutup', en: 'Close', zh: '关闭', ms: 'Tutup' })}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Scrollable Content Body */}
        <div className="overflow-y-auto slim-scrollbar flex-1">
          {/* Top Overview: 2 Columns */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 p-5 sm:p-8">
            {/* Left Column: Calm Editorial Showcase & Key Specs */}
            <div className="md:col-span-5 flex flex-col gap-4">
              <div className="relative aspect-square w-full rounded-2xl bg-[#F6F4EF] border border-[#E3DED5] p-8 flex items-center justify-center overflow-hidden select-none">
                <div className="absolute top-3.5 left-3.5">
                  <span className="px-2.5 py-1 rounded-md bg-white border border-[#E3DED5] text-[11px] font-medium text-[#747782]">
                    {translateCategoryLabel(product.category, language)}
                  </span>
                </div>

                <BrandLogo
                  brand={product.brand}
                  size="lg"
                  imageUrl={product.imageUrl}
                  alt={localized.name}
                  className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl border border-[#E3DED5] shadow-[0_12px_28px_-12px_rgba(23,28,43,0.14)]"
                />
              </div>

              {/* Compact Spec Summary */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-[#F6F4EF]/70 border border-[#E3DED5]">
                  <span className="text-[11px] text-[#747782] block">
                    {pick({ id: 'Durasi', en: 'Duration', zh: '时长', ms: 'Tempoh' })}
                  </span>
                  <span className="font-semibold text-[#171C2B] mt-0.5 block">{durationText}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F6F4EF]/70 border border-[#E3DED5]">
                  <span className="text-[11px] text-[#747782] block">
                    {pick({ id: 'Garansi', en: 'Warranty', zh: '质保', ms: 'Jaminan' })}
                  </span>
                  <span className="font-semibold text-[#171C2B] mt-0.5 block truncate" title={warrantySummary}>
                    {warrantySummary}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Product Purchase Details */}
            <div className="md:col-span-7 flex flex-col justify-between">
              <div className="space-y-5">
                {/* Title & Rating */}
                <div>
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#171C2B] tracking-[-0.02em] leading-tight pr-0 sm:pr-10">
                    {localized.name}
                  </h2>

                  {reviewsData.totalCount > 0 && (
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex items-center gap-0.5 text-[#171C2B]">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs font-medium text-[#747782] tabular-nums">
                        <strong className="text-[#171C2B]">{reviewsData.rating.toFixed(1)}</strong> ({totalReviewsCount})
                      </span>
                    </div>
                  )}
                </div>

                {/* Price Block (Single Currency, Clean Typography) */}
                <div className="pb-4 border-b border-[#E3DED5]">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-3xl sm:text-[34px] font-bold text-[#C94B50] tracking-[-0.025em] tabular-nums">
                      {displayPrice}
                    </span>

                    {originalDisplayPrice && (
                      <span className="text-base text-[#747782] line-through tabular-nums">
                        {originalDisplayPrice}
                      </span>
                    )}

                    <span className="text-xs text-[#747782]">/ {durationText}</span>
                  </div>
                </div>

                {/* Tier / Package Selection */}
                {product.tiers && product.tiers.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-[#171C2B] mb-2 font-display">
                      {pick({
                        id: 'Pilihan Paket & Durasi',
                        en: 'Plan & Duration Options',
                        zh: '套餐与时长选择',
                        ms: 'Pilihan Pakej & Tempoh',
                      })}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {product.tiers.map((tier, idx) => {
                        const isSelected = selectedTierIndex === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedTierIndex(idx)}
                            className={`p-3 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                              isSelected
                                ? 'border-[#171C2B] bg-[#F6F4EF] ring-1 ring-[#171C2B]'
                                : 'border-[#E3DED5] bg-white hover:border-[#CFC8BA]'
                            }`}
                          >
                            <span className="block text-xs font-semibold text-[#171C2B] truncate">
                              {tier.label}
                            </span>
                            <span className="block text-xs font-semibold text-[#C94B50] mt-1 tabular-nums">
                              {formatPriceByLanguage(tier.price, language)}
                            </span>
                            {tier.note && (
                              <span className="inline-block text-[10px] font-medium text-[#747782] mt-1">
                                {tier.note}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Availability & Account Type Status */}
                <div>
                  {isSoldOut ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#747782] bg-[#E9E5DC] px-3 py-1.5 rounded-lg">
                      {t('product.sold_out')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[#386B51] bg-[#4D896A]/10 border border-[#4D896A]/20 px-3 py-1.5 rounded-lg">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4D896A] shrink-0" />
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

              {/* Action Row & Subtle Guarantees */}
              <div className="space-y-4 pt-6">
                {isSoldOut ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-12 rounded-xl bg-[#E9E5DC] text-[#747782] text-sm font-medium cursor-not-allowed"
                  >
                    {t('product.sold_out')}
                  </button>
                ) : (
                  <div className="flex flex-row items-stretch gap-3">
                    {/* Primary Buy Now CTA (Expanded) */}
                    <button
                      type="button"
                      onClick={() => {
                        onBuyNow(activeProductWithTier);
                        onClose();
                      }}
                      className="flex-1 h-12 px-6 rounded-xl bg-[#C94B50] hover:bg-[#B13B40] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer shadow-[0_1px_2px_rgba(201,75,80,0.2)]"
                    >
                      <span>
                        {pick({
                          id: 'Beli Sekarang',
                          en: 'Buy Now',
                          zh: '立即购买',
                          ms: 'Beli Sekarang',
                        })}
                      </span>
                    </button>

                    {/* Compact Square Cart Icon Button */}
                    <button
                      type="button"
                      onClick={handleAddToCartClick}
                      title={t('product.add_cart')}
                      aria-label={t('product.add_cart')}
                      className="w-12 h-12 shrink-0 rounded-xl bg-[#F6F4EF] hover:bg-[#E9E5DC] text-[#171C2B] border border-[#E3DED5] hover:border-[#CFC8BA] flex items-center justify-center transition-colors duration-150 cursor-pointer"
                    >
                      {addedFeedback ? (
                        <Check className="w-5 h-5 text-[#4D896A]" />
                      ) : (
                        <ShoppingCart className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                )}

                {/* Minimal Inline Trust Highlights */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-[#E3DED5] text-xs text-[#747782]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#4D896A]" />
                    <span>{pick({ id: 'Pembayaran Terverifikasi', en: 'Verified Payment', zh: '安全核验支付', ms: 'Bayaran Disahkan' })}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#747782]" />
                    <span>{deliverySummary}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Headphones className="w-3.5 h-3.5 text-[#747782]" />
                    <span>{pick({ id: 'Support Telegram', en: 'Telegram Support', zh: 'Telegram 客服', ms: 'Sokongan Telegram' })}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Section: Clean Underlined Tabs */}
          <div className="border-t border-[#E3DED5]">
            <div className="px-5 sm:px-8 flex items-center gap-6 border-b border-[#E3DED5] bg-[#F6F4EF]/50 overflow-x-auto no-scrollbar whitespace-nowrap">
              {(
                [
                  {
                    id: 'description',
                    label: pick({ id: 'Deskripsi', en: 'Description', zh: '商品描述', ms: 'Penerangan' }),
                  },
                  {
                    id: 'reviews',
                    label: pick({
                      id: `Ulasan (${reviewsData.totalCount})`,
                      en: `Reviews (${reviewsData.totalCount})`,
                      zh: `用户评价 (${reviewsData.totalCount})`,
                      ms: `Ulasan (${reviewsData.totalCount})`,
                    }),
                  },
                  {
                    id: 'info',
                    label: pick({ id: 'Informasi Produk', en: 'Product Info', zh: '产品信息', ms: 'Maklumat Produk' }),
                  },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-3.5 text-xs sm:text-sm font-medium border-b-2 transition-colors cursor-pointer font-display ${
                      isActive
                        ? 'text-[#171C2B] border-[#171C2B] font-semibold'
                        : 'text-[#747782] border-transparent hover:text-[#171C2B]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: DESKRIPSI */}
            {activeTab === 'description' && (
              <div className="p-5 sm:p-8 space-y-6">
                <div>
                  <h4 className="text-xs font-semibold text-[#747782] mb-2 font-display">
                    {pick({
                      id: 'Tentang Produk Ini',
                      en: 'About This Product',
                      zh: '关于此商品',
                      ms: 'Tentang Produk Ini',
                    })}
                  </h4>
                  <p className="text-sm text-[#171C2B]/85 leading-relaxed whitespace-pre-line">
                    {localized.description}
                  </p>
                </div>

                {localized.features && localized.features.length > 0 && (
                  <div className="pt-4 border-t border-[#E3DED5]">
                    <h4 className="text-xs font-semibold text-[#747782] mb-3 font-display">
                      {pick({
                        id: 'Keunggulan & Fasilitas',
                        en: 'Features & Highlights',
                        zh: '功能与亮点',
                        ms: 'Ciri & Kelebihan',
                      })}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {localized.features.map((feat, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-sm text-[#171C2B]/85">
                          <CheckCircle2 className="w-4 h-4 text-[#4D896A] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ULASAN */}
            {activeTab === 'reviews' && (
              <div className="p-5 sm:p-8">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
                  {/* Left: Rating Summary & Distribution */}
                  <div className="md:col-span-4 space-y-4">
                    <div>
                      <div className="text-4xl font-bold text-[#171C2B] font-display tabular-nums leading-none">
                        {reviewsData.rating.toFixed(1)}
                      </div>
                      <div className="flex text-[#171C2B] gap-0.5 mt-2">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      <div className="text-xs text-[#747782] mt-1">
                        {pick({
                          id: `Berdasarkan ${totalReviewsCount}`,
                          en: `Based on ${totalReviewsCount}`,
                          zh: `基于 ${totalReviewsCount}`,
                          ms: `Berdasarkan ${totalReviewsCount}`,
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      {reviewsData.distribution.map((d) => (
                        <div key={d.star} className="flex items-center gap-2.5">
                          <span className="w-7 text-[#747782] tabular-nums">{d.star} ★</span>
                          <div className="flex-1 bg-[#E9E5DC] h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-[#171C2B] h-full rounded-full transition-all duration-300"
                              style={{ width: `${d.percent}%` }}
                            />
                          </div>
                          <span className="w-8 text-right text-[#747782] tabular-nums">{d.percent}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Review Form & List */}
                  <div className="md:col-span-8 md:border-l border-[#E3DED5] md:pl-6">
                    <EphemeralReviewForm language={language} onSubmitReview={handleAddEphemeralReview} />

                    <div
                      onScroll={handleReviewsScroll}
                      className="max-h-[380px] overflow-y-auto slim-scrollbar pr-1 space-y-3"
                    >
                      {displayedReviews.length === 0 ? (
                        <div className="py-10 px-4 text-center space-y-2">
                          <Star className="w-6 h-6 text-[#CFC8BA] mx-auto" />
                          <h4 className="text-sm font-semibold text-[#171C2B] font-display">
                            {pick({
                              id: 'Belum ada ulasan untuk produk ini',
                              en: 'No reviews yet for this product',
                              zh: '该商品暂无评价',
                              ms: 'Belum ada ulasan untuk produk ini',
                            })}
                          </h4>
                          <p className="text-xs text-[#747782] max-w-xs mx-auto">
                            {pick({
                              id: 'Tulis ulasan Anda setelah menyelesaikan pesanan.',
                              en: 'Leave a review after completing your order.',
                              zh: '完成订单后欢迎留下您的真实评价。',
                              ms: 'Tulis ulasan anda selepas menyelesaikan pesanan.',
                            })}
                          </p>
                        </div>
                      ) : (
                        <>
                          {displayedReviews.map((rev, idx) => {
                            const initial = rev.userName.charAt(0).toUpperCase();
                            return (
                              <Reveal
                                key={rev.id || idx}
                                delayMs={Math.min(idx, 5) * 65}
                                durationMs={660}
                                className="p-4 rounded-xl border border-[#E3DED5] bg-white space-y-2"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-[#F6F4EF] border border-[#E3DED5] flex items-center justify-center text-xs font-semibold text-[#171C2B] shrink-0">
                                    {initial}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h4 className="text-xs sm:text-sm font-semibold text-[#171C2B] truncate">
                                        {rev.userName}
                                      </h4>
                                      {rev.isVerified ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#386B51] bg-[#4D896A]/10 px-2 py-0.5 rounded-md">
                                          <Check className="w-3 h-3 text-[#4D896A]" />
                                          {pick({
                                            id: 'Pembelian Terverifikasi',
                                            en: 'Verified Purchase',
                                            zh: '已验证购买',
                                            ms: 'Pembelian Disahkan',
                                          })}
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center text-[11px] font-medium text-[#747782] bg-[#F6F4EF] px-2 py-0.5 rounded-md">
                                          {pick({
                                            id: 'Ulasan Baru',
                                            en: 'New Review',
                                            zh: '新评论',
                                            ms: 'Ulasan Baharu',
                                          })}
                                        </span>
                                      )}
                                      <span className="text-[11px] text-[#747782]">· {rev.date}</span>
                                    </div>
                                    <div className="flex text-[#171C2B] gap-0.5 mt-0.5">
                                      {[...Array(rev.rating || 5)].map((_, i) => (
                                        <Star key={i} className="w-3 h-3 fill-current" />
                                      ))}
                                    </div>
                                  </div>
                                </div>
                                <p className="text-xs sm:text-[13px] text-[#171C2B]/85 leading-relaxed">
                                  {rev.comment}
                                </p>
                              </Reveal>
                            );
                          })}

                          {visibleReviewCount < reviewsData.totalCount && (
                            <button
                              type="button"
                              onClick={() =>
                                setVisibleReviewCount((prev) => Math.min(prev + 15, reviewsData.totalCount))
                              }
                              className="w-full py-2.5 bg-[#F6F4EF] hover:bg-[#E9E5DC] text-[#171C2B] text-xs font-medium rounded-xl border border-[#E3DED5] cursor-pointer transition-colors"
                            >
                              {pick({
                                id: `Muat Ulasan Lainnya (+${Math.min(15, reviewsData.totalCount - visibleReviewCount)})`,
                                en: `Load More Reviews (+${Math.min(15, reviewsData.totalCount - visibleReviewCount)})`,
                                zh: `加载更多评价 (+${Math.min(15, reviewsData.totalCount - visibleReviewCount)})`,
                                ms: `Muat Ulasan Lainnya (+${Math.min(15, reviewsData.totalCount - visibleReviewCount)})`,
                              })}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E3DED5] flex items-center justify-center gap-2 text-xs text-[#747782]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {pick({
                      id: 'Label pembelian terverifikasi hanya ditampilkan pada ulasan yang terverifikasi.',
                      en: 'Verified purchase labels are shown only on verified reviews.',
                      zh: '仅已核实购买的评价会显示“已验证购买”标识。',
                      ms: 'Label pembelian disahkan hanya dipaparkan pada ulasan yang disahkan.',
                    })}
                  </span>
                </div>
              </div>
            )}

            {/* TAB 3: INFORMASI PRODUK */}
            {activeTab === 'info' && (
              <div className="p-5 sm:p-8 space-y-5">
                <h4 className="text-xs font-semibold text-[#747782] font-display">
                  {pick({
                    id: 'Spesifikasi & Ketentuan Layanan',
                    en: 'Specifications & Service Terms',
                    zh: '规格与服务条款',
                    ms: 'Spesifikasi & Terma Perkhidmatan',
                  })}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-[#F6F4EF]/70 p-4 rounded-xl border border-[#E3DED5]">
                    <span className="text-xs text-[#747782] block mb-1">
                      {pick({ id: 'Durasi Akun', en: 'Account Duration', zh: '账号时长', ms: 'Tempoh Akaun' })}
                    </span>
                    <span className="font-semibold text-[#171C2B]">{durationText}</span>
                  </div>
                  <div className="bg-[#F6F4EF]/70 p-4 rounded-xl border border-[#E3DED5]">
                    <span className="text-xs text-[#747782] block mb-1">
                      {pick({ id: 'Kategori', en: 'Category', zh: '商品分类', ms: 'Kategori' })}
                    </span>
                    <span className="font-semibold text-[#171C2B]">
                      {translateCategoryLabel(product.category, language)}
                    </span>
                  </div>
                  <div className="bg-[#F6F4EF]/70 p-4 rounded-xl border border-[#E3DED5]">
                    <span className="text-xs text-[#747782] block mb-1">
                      {pick({ id: 'Garansi', en: 'Warranty', zh: '售后质保', ms: 'Jaminan' })}
                    </span>
                    <span className="font-semibold text-[#171C2B]">{warrantySummary}</span>
                  </div>
                  <div className="bg-[#F6F4EF]/70 p-4 rounded-xl border border-[#E3DED5]">
                    <span className="text-xs text-[#747782] block mb-1">
                      {pick({ id: 'Pengiriman', en: 'Delivery', zh: '发货时效', ms: 'Penghantaran' })}
                    </span>
                    <span className="font-semibold text-[#171C2B]">{deliverySummary}</span>
                  </div>
                </div>

                {product.specs && Object.keys(product.specs).length > 0 && (
                  <div className="pt-2">
                    <h5 className="text-xs font-semibold text-[#747782] mb-2.5 font-display">
                      {pick({
                        id: 'Detail Spesifikasi',
                        en: 'Specification Details',
                        zh: '规格详情',
                        ms: 'Butiran Spesifikasi',
                      })}
                    </h5>
                    <div className="divide-y divide-[#E3DED5] border border-[#E3DED5] rounded-xl overflow-hidden bg-white">
                      {Object.entries(product.specs).map(([key, val]) => (
                        <div key={key} className="flex justify-between gap-4 text-xs sm:text-sm py-2.5 px-4">
                          <span className="text-[#747782]">{key}</span>
                          <span className="font-medium text-[#171C2B] text-right">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
