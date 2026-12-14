import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Zap } from 'lucide-react';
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
    <div className="bg-[#0B0D12] rounded-[2px] p-4 sm:p-5 border-[2.5px] border-[#C8FF00] shadow-[5px_5px_0px_#C8FF00] self-start lg:self-center font-space min-w-[260px] sm:min-w-[290px]">
      <div className="flex items-center gap-1.5 text-[11px] font-black text-[#C8FF00] uppercase tracking-wider mb-3">
        <Clock className="w-3.5 h-3.5 text-[#C8FF00]" />
        <span>
          {language === 'zh'
            ? '下次轮换倒计时：'
            : language === 'en'
              ? 'Next Rotation In:'
              : language === 'ms'
                ? 'Putaran Seterusnya Dalam:'
                : 'Rotasi Berikutnya Dalam:'}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        {[
          { val: format2(hours), label: t('flash.hours') },
          { val: format2(minutes), label: t('flash.minutes') },
          { val: format2(seconds), label: t('flash.seconds') },
        ].map((unit, i) => (
          <React.Fragment key={unit.label}>
            <div className="flex flex-col items-center flex-1">
              <span className="w-full bg-[#141822] text-[#C8FF00] font-mono text-xl sm:text-2xl font-black py-2 rounded-[2px] border-[2px] border-[#FAFAFA] text-center">
                {unit.val}
              </span>
              <span className="text-[9px] font-bold text-[#9CA3AF] uppercase mt-1.5 tracking-wider">
                {unit.label}
              </span>
            </div>
            {i < 2 && <span className="text-lg font-black text-[#C8FF00] -mt-4">:</span>}
          </React.Fragment>
        ))}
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
  const [rotationInfo, setRotationInfo] = useState(() => getFlashSaleRotation(products));

  useEffect(() => {
    setRotationInfo(getFlashSaleRotation(products));
  }, [products]);

  const handleRotationBoundary = React.useCallback(() => {
    setRotationInfo(getFlashSaleRotation(products));
  }, [products]);

  const categories: FlashSaleCategory[] = [
    'Semua',
    'ChatGPT',
    'Claude',
    'Gemini',
    'Cursor',
    'Higgsfield',
    'Kiro',
  ];

  const matchesCategory = (p: Product, cat: FlashSaleCategory): boolean => {
    if (cat === 'Semua') return true;
    const brand = (p.brand || '').toLowerCase();
    const name = (p.name || '').toLowerCase();
    const category = (p.category || '').toLowerCase();
    switch (cat) {
      case 'ChatGPT':
        return brand === 'chatgpt' || name.includes('chatgpt') || category.includes('chatgpt');
      case 'Claude':
        return brand === 'claude' || name.includes('claude') || category.includes('claude');
      case 'Gemini':
        return brand === 'google' || name.includes('gemini') || category.includes('gemini');
      case 'Cursor':
        return brand === 'cursor' || name.includes('cursor') || category.includes('cursor');
      case 'Higgsfield':
        return brand === 'higgsfield' || name.includes('higgsfield') || category.includes('higgsfield');
      case 'Kiro':
        return brand === 'kiro' || name.includes('kiro') || category.includes('kiro');
      default:
        return true;
    }
  };

  const displayList = useMemo(() => {
    const sourceList = compactMode ? rotationInfo.displayedProducts : products;
    if (selectedCategory === 'Semua') return sourceList;
    return sourceList.filter((p) => matchesCategory(p, selectedCategory));
  }, [compactMode, rotationInfo.displayedProducts, products, selectedCategory]);

  return (
    <section
      id="flash-sale-section"
      className="py-12 sm:py-16 bg-[#0B0D12] text-[#FAFAFA] border-b-[3px] border-[#FAFAFA]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* DARK NEO-BRUTALIST FLASH SALE BANNER */}
        <Reveal durationMs={1000}>
          <div className="relative neo-card p-6 sm:p-8 overflow-hidden mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[2px] bg-[#C8FF00] border-[2px] border-[#0B0D12] text-[11px] font-black uppercase tracking-wider text-[#0B0D12] font-space shadow-[3px_3px_0px_#000000]">
                  <Zap className="w-3.5 h-3.5 fill-[#0B0D12]" />
                  <span>
                    {language === 'zh'
                      ? '限时特惠 • 最高省 99%'
                      : language === 'en'
                        ? 'Limited Offer • Save Up To 99%'
                        : language === 'ms'
                          ? 'Tawaran Terhad • Jimat Sehingga 99%'
                          : 'Promo Terbatas • Hemat Hingga 99%'}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#FAFAFA] font-display leading-tight">
                  {t('flash.title')}
                </h2>

                {!compactMode && (
                  <p className="text-sm font-bold text-[#9CA3AF] font-space uppercase">
                    {language === 'zh'
                      ? `共 ${products.length} 款产品`
                      : language === 'en'
                        ? `${products.length} AI products available`
                        : language === 'ms'
                          ? `${products.length} produk AI tersedia`
                          : `${products.length} produk AI tersedia`}
                  </p>
                )}
              </div>

              {compactMode && (
                <FlashSaleCountdown
                  initialSeconds={rotationInfo.secondsRemaining}
                  onBoundaryReached={handleRotationBoundary}
                />
              )}
            </div>
          </div>
        </Reveal>

        {/* CATEGORY FILTER TAGS */}
        <Reveal delayMs={100} durationMs={980}>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-3 mb-7 no-scrollbar font-space">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 sm:px-5 py-2 rounded-[2px] text-xs font-black uppercase tracking-wider cursor-pointer whitespace-nowrap border-[2.5px] ${
                    isSelected
                      ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12] shadow-[4px_4px_0px_#000000]'
                      : 'bg-[#141822] text-[#FAFAFA] border-[#FAFAFA]/40 hover:border-[#C8FF00] hover:text-[#C8FF00]'
                  }`}
                >
                  {translateCategoryLabel(cat, language)}
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* PRODUCT CARDS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {displayList.map((product, idx) => (
            <Reveal
              key={`flash-card-${product.id}`}
              delayMs={(idx % 4) * 100}
              durationMs={1000}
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
          <div className="neo-card p-8 text-center mt-8">
            <p className="text-sm font-bold text-[#9CA3AF] uppercase font-space">
              {t('flash.empty', { category: translateCategoryLabel(selectedCategory, language) })}
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('Semua')}
              className="neo-btn-lime mt-4 px-5 py-2.5 text-xs font-black uppercase cursor-pointer font-space"
            >
              {t('home.view_all_products')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
});
