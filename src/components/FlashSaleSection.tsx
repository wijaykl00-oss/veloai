import React, { useState, useEffect, useMemo } from 'react';
import { Clock } from 'lucide-react';
import { Product } from '../types';
import { FlashSaleProductCard } from './FlashSaleProductCard';
import { Reveal } from './ui/Reveal';
import { getFlashSaleRotation } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { translateCategoryLabel } from '../i18n/productTranslations';

interface FlashSaleSectionProps {
  products: Product[];
  onQuickView: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onViewAllFlashSale?: () => void;
  currencyMode: 'USD' | 'IDR';
  isApprovedReseller?: boolean;
  /**
   * compactMode=true  → homepage: hanya tampilkan max 6 produk berdasarkan rotasi 6 jam
   * compactMode=false → menu Flash Sale: tampilkan seluruh produk tanpa batasan
   */
  compactMode?: boolean;
}

type FlashSaleCategory = 'Semua' | 'ChatGPT' | 'Claude' | 'Gemini' | 'Cursor' | 'Higgsfield' | 'Kiro';

interface FlashSaleCountdownProps {
  initialSeconds: number;
  onBoundaryReached: () => void;
}

const FlashSaleCountdown: React.FC<FlashSaleCountdownProps> = React.memo(({
  initialSeconds,
  onBoundaryReached,
}) => {
  const { language, t } = useLanguage();
  const [timeLeft, setTimeLeft] = useState(initialSeconds);

  useEffect(() => {
    setTimeLeft(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          onBoundaryReached();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [onBoundaryReached]);

  const hours = Math.floor(timeLeft / 3600);
  const minutes = Math.floor((timeLeft % 3600) / 60);
  const seconds = timeLeft % 60;
  const format2 = (n: number) => n.toString().padStart(2, '0');

  return (
    <div className="bg-[#111827]/75 rounded-2xl p-4 sm:p-5 border border-white/10 self-start lg:self-center font-space min-w-[260px] sm:min-w-[280px]">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#F29A45] uppercase tracking-wider mb-3">
        <Clock className="w-3.5 h-3.5 text-[#F29A45]" />
        <span>
          {language === 'zh' ? '下次轮换倒计时：'
            : language === 'en' ? 'Next Rotation In:'
            : language === 'ms' ? 'Putaran Seterusnya Dalam:'
            : 'Rotasi Berikutnya Dalam:'}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col items-center flex-1">
          <span className="w-full bg-[#252D40] text-white font-mono text-xl sm:text-2xl font-extrabold py-2 rounded-xl border border-white/10 text-center">
            {format2(hours)}
          </span>
          <span className="text-[9px] font-semibold text-white/60 uppercase mt-1.5 tracking-wider">{t('flash.hours')}</span>
        </div>
        <span className="text-lg font-bold text-[#F29A45] -mt-4">:</span>
        <div className="flex flex-col items-center flex-1">
          <span className="w-full bg-[#252D40] text-white font-mono text-xl sm:text-2xl font-extrabold py-2 rounded-xl border border-white/10 text-center">
            {format2(minutes)}
          </span>
          <span className="text-[9px] font-semibold text-white/60 uppercase mt-1.5 tracking-wider">{t('flash.minutes')}</span>
        </div>
        <span className="text-lg font-bold text-[#F29A45] -mt-4">:</span>
        <div className="flex flex-col items-center flex-1">
          <span className="w-full bg-[#252D40] text-white font-mono text-xl sm:text-2xl font-extrabold py-2 rounded-xl border border-white/10 text-center">
            {format2(seconds)}
          </span>
          <span className="text-[9px] font-semibold text-white/60 uppercase mt-1.5 tracking-wider">{t('flash.seconds')}</span>
        </div>
      </div>
    </div>
  );
});

export const FlashSaleSection: React.FC<FlashSaleSectionProps> = React.memo(({
  products,
  onQuickView,
  onBuyNow,
  onAddToCart,
  currencyMode,
  isApprovedReseller = false,
  compactMode = false,
}) => {
  const { language, t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<FlashSaleCategory>('Semua');

  // ---- Rotation state (recalculates only at 6h boundary or products update) ----
  const [rotationInfo, setRotationInfo] = useState(() => getFlashSaleRotation(products));

  useEffect(() => {
    setRotationInfo(getFlashSaleRotation(products));
  }, [products]);

  const handleRotationBoundary = React.useCallback(() => {
    setRotationInfo(getFlashSaleRotation(products));
  }, [products]);

  const categories: FlashSaleCategory[] = [
    'Semua', 'ChatGPT', 'Claude', 'Gemini', 'Cursor', 'Higgsfield', 'Kiro',
  ];

  const matchesCategory = (p: Product, cat: FlashSaleCategory): boolean => {
    if (cat === 'Semua') return true;
    const brand = (p.brand || '').toLowerCase();
    const name = (p.name || '').toLowerCase();
    const category = (p.category || '').toLowerCase();
    switch (cat) {
      case 'ChatGPT': return brand === 'chatgpt' || name.includes('chatgpt') || category.includes('chatgpt');
      case 'Claude':  return brand === 'claude'  || name.includes('claude')  || category.includes('claude');
      case 'Gemini':  return brand === 'google'  || name.includes('gemini')  || category.includes('gemini');
      case 'Cursor':  return brand === 'cursor'  || name.includes('cursor')  || category.includes('cursor');
      case 'Higgsfield': return brand === 'higgsfield' || name.includes('higgsfield') || category.includes('higgsfield');
      case 'Kiro':    return brand === 'kiro'    || name.includes('kiro')    || category.includes('kiro');
      default: return true;
    }
  };

  /**
   * displayList logic:
   * - Homepage (compactMode=true): gunakan max 6 produk dari rotasi, lalu filter kategori
   * - Menu Flash Sale (compactMode=false): tampilkan SELURUH produk, lalu filter kategori
   */
  const displayList = useMemo(() => {
    const sourceList = compactMode ? rotationInfo.displayedProducts : products;
    if (selectedCategory === 'Semua') return sourceList;
    return sourceList.filter((p) => matchesCategory(p, selectedCategory));
  }, [compactMode, rotationInfo.displayedProducts, products, selectedCategory]);

  return (
    <section id="flash-sale-section" className="py-10 sm:py-16 bg-[#111827] text-white border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* REFINED FLASH SALE BANNER (Midnight Navy Surface with Muted Red Discount Accent) */}
        <Reveal durationMs={550}>
          <div className="relative rounded-2xl bg-[#252D40] p-6 sm:p-8 border border-white/12 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.55)] overflow-hidden mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              {/* Left: Eyebrow + Heading + Discount Accent */}
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DC4545]/15 border border-[#DC4545]/30 text-[11px] font-bold uppercase tracking-wider text-[#DC4545] font-space">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#DC4545]" />
                  <span>
                    {language === 'zh' ? '限时特惠 • 最高省 99%'
                      : language === 'en' ? 'Limited Offer • Save Up To 99%'
                      : language === 'ms' ? 'Tawaran Terhad • Jimat Sehingga 99%'
                      : 'Promo Terbatas • Hemat Hingga 99%'}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-white font-display leading-tight">
                  {t('flash.title')}
                </h2>

                {!compactMode && (
                  <p className="text-sm font-medium text-white/70">
                    {language === 'zh' ? `共 ${products.length} 款产品`
                      : language === 'en' ? `${products.length} products available`
                      : language === 'ms' ? `${products.length} produk tersedia`
                      : `${products.length} produk tersedia`}
                  </p>
                )}
              </div>

              {/* Right: Integrated Countdown Timer */}
              {compactMode && (
                <FlashSaleCountdown
                  initialSeconds={rotationInfo.secondsRemaining}
                  onBoundaryReached={handleRotationBoundary}
                />
              )}
            </div>
          </div>
        </Reveal>

        {/* CATEGORY FILTER BAR */}
        <Reveal delayMs={60} durationMs={550}>
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar font-space">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 sm:px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap border ${
                    isSelected
                      ? 'bg-[#DC4545] text-white border-[#DC4545] shadow-[0_6px_16px_-6px_rgba(220,69,69,0.55)]'
                      : 'bg-[#252D40] text-white/80 border-white/10 hover:border-[#F29A45]/50 hover:text-white'
                  }`}
                >
                  {translateCategoryLabel(cat, language)}
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* PRODUCT CARDS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {displayList.map((product, idx) => (
            <Reveal
              key={`flash-card-${product.id}`}
              delayMs={(idx % 4) * 60}
              durationMs={550}
              className="h-full neo-product-card-slot"
            >
              <FlashSaleProductCard
                product={product}
                onQuickView={onQuickView}
                onBuyNow={onBuyNow}
                onAddToCart={onAddToCart}
                currencyMode={currencyMode}
                isApprovedReseller={isApprovedReseller}
              />
            </Reveal>
          ))}
        </div>

        {/* Empty State */}
        {displayList.length === 0 && (
          <div className="bg-[#252D40] rounded-2xl p-8 text-center mt-8 border border-white/10">
            <p className="text-sm font-semibold text-white/75 uppercase font-space">
              {t('flash.empty', { category: translateCategoryLabel(selectedCategory, language) })}
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('Semua')}
              className="mt-3 px-5 py-2 bg-[#DC4545] hover:bg-[#c53838] text-white text-xs font-bold rounded-full uppercase cursor-pointer"
            >
              {t('home.view_all_products')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
});
