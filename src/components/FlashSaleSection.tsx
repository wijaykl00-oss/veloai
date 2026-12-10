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
    <div className="bg-[#101321] rounded-2xl p-4 sm:p-5 border-2 border-[#171717] self-start lg:self-center shadow-[4px_4px_0px_#171717] font-space min-w-[260px] sm:min-w-[280px]">
      <div className="flex items-center gap-1.5 text-xs font-black text-[#F28C28] uppercase tracking-wide mb-3">
        <Clock className="w-4 h-4 text-[#F28C28]" />
        <span>
          {language === 'zh' ? '下次轮换倒计时：'
            : language === 'en' ? 'Next Rotation In:'
            : language === 'ms' ? 'Putaran Seterusnya Dalam:'
            : 'Rotasi Berikutnya Dalam:'}
        </span>
      </div>
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex flex-col items-center flex-1">
          <span className="w-full bg-[#171717] text-[#F28C28] font-mono text-xl sm:text-2xl font-black py-2 rounded-xl border-2 border-[#FFFDF8]/15 text-center">
            {format2(hours)}
          </span>
          <span className="text-[9px] font-bold text-[#FFFDF8]/75 uppercase mt-1">{t('flash.hours')}</span>
        </div>
        <span className="text-xl font-black text-[#FFFDF8]/60 -mt-4">:</span>
        <div className="flex flex-col items-center flex-1">
          <span className="w-full bg-[#171717] text-[#F28C28] font-mono text-xl sm:text-2xl font-black py-2 rounded-xl border-2 border-[#FFFDF8]/15 text-center">
            {format2(minutes)}
          </span>
          <span className="text-[9px] font-bold text-[#FFFDF8]/75 uppercase mt-1">{t('flash.minutes')}</span>
        </div>
        <span className="text-xl font-black text-[#FFFDF8]/60 -mt-4">:</span>
        <div className="flex flex-col items-center flex-1">
          <span className="w-full bg-[#171717] text-[#F28C28] font-mono text-xl sm:text-2xl font-black py-2 rounded-xl border-2 border-[#FFFDF8]/15 text-center">
            {format2(seconds)}
          </span>
          <span className="text-[9px] font-bold text-[#FFFDF8]/75 uppercase mt-1">{t('flash.seconds')}</span>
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
    <section id="flash-sale-section" className="py-8 sm:py-14 bg-[#101321] text-[#FFFDF8] border-b-2 border-[#171717]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* MEGA FLASH SALE BANNER (Konoha Akatsuki Red Editorial Card) */}
        <Reveal durationMs={740}>
          <div className="relative rounded-3xl bg-[#D9252A] p-6 sm:p-9 border-2 border-[#171717] shadow-[6px_6px_0px_#171717] overflow-hidden mb-8">
          {/* Subtle Konoha Swirl Accent (No blurred blobs) */}
          <svg
            viewBox="0 0 160 160"
            fill="none"
            className="w-40 h-40 absolute -bottom-8 -right-6 text-[#9F181D]/45 pointer-events-none"
          >
            <path
              d="M80 80m-60 0a60 60 0 1 0 120 0a45 45 0 1 0 -90 0a30 30 0 1 0 60 0a15 15 0 1 0 -30 0"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            {/* Left: Heading */}
            <div className="space-y-4 max-w-2xl">
              {/* Main Heading */}
              <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#FFFDF8] font-display leading-tight">
                {t('flash.title')}
              </h2>

              {/* Subtitle info */}
              {!compactMode && (
                <p className="text-sm font-bold text-[#FFFDF8]/85">
                  {language === 'zh' ? `共 ${products.length} 款产品`
                    : language === 'en' ? `${products.length} products available`
                    : language === 'ms' ? `${products.length} produk tersedia`
                    : `${products.length} produk tersedia`}
                </p>
              )}
            </div>

            {/* Right: Isolated Countdown Timer */}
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
        <Reveal delayMs={60} durationMs={680}>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-3 mb-6 no-scrollbar font-space">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs font-black uppercase tracking-wider transition-all duration-150 cursor-pointer whitespace-nowrap border-2 border-[#171717] ${
                    isSelected
                      ? 'bg-[#F28C28] text-white shadow-[3px_3px_0px_#171717]'
                      : 'bg-[#191E33] text-[#FFFDF8]/85 shadow-[2px_2px_0px_#171717] hover:bg-[#232A45] hover:text-white'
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
              delayMs={(idx % 4) * 70}
              durationMs={700}
              className="h-full"
            >
              <FlashSaleProductCard
                product={product}
                onQuickView={onQuickView}
                onBuyNow={onBuyNow}
                onAddToCart={onAddToCart}
                currencyMode={currencyMode}
              />
            </Reveal>
          ))}
        </div>

        {/* Empty State */}
        {displayList.length === 0 && (
          <div className="bg-[#191E33] rounded-2xl p-8 text-center mt-8 border-2 border-[#171717]">
            <p className="text-sm font-bold text-[#FFFDF8]/80 uppercase font-space">
              {t('flash.empty', { category: translateCategoryLabel(selectedCategory, language) })}
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('Semua')}
              className="mt-3 px-4 py-2 bg-[#E52332] text-white text-xs font-black rounded-full uppercase cursor-pointer"
            >
              {t('home.view_all_products')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
});
