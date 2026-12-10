import React, { useState, useEffect, useMemo } from 'react';
import { Clock, ArrowRight } from 'lucide-react';
import { Product } from '../types';
import { FlashSaleProductCard } from './FlashSaleProductCard';
import { Reveal } from './ui/Reveal';
import { getFlashSaleRotation } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { translateCategoryLabel } from '../i18n/productTranslations';

interface FlashSaleSectionProps {
  products: Product[];
  onQuickView: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onViewAllFlashSale?: () => void;
  currencyMode: 'USD' | 'IDR';
  compactMode?: boolean;
}

type FlashSaleCategory = 'Semua' | 'ChatGPT' | 'Claude' | 'Gemini' | 'Cursor' | 'Higgsfield' | 'Kiro';

interface FlashSaleCountdownProps {
  initialSeconds: number;
  onBoundaryReached: () => void;
}

const FlashSaleCountdown: React.FC<FlashSaleCountdownProps> = React.memo(
  ({ initialSeconds, onBoundaryReached }) => {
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
      <div className="flex items-center gap-3 bg-white/[0.06] border border-white/10 rounded-xl px-4 py-2.5 self-start lg:self-center">
        <div className="flex items-center gap-1.5 text-xs text-white/70">
          <Clock className="w-3.5 h-3.5 text-[#C94B50]" />
          <span className="hidden sm:inline">
            {language === 'zh'
              ? '距下次轮换'
              : language === 'en'
              ? 'Next rotation'
              : language === 'ms'
              ? 'Putaran seterusnya'
              : 'Rotasi berikutnya'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-white tabular-nums">
          <div className="flex items-baseline gap-0.5 bg-[#111521] border border-white/10 px-2 py-1 rounded-md">
            <span>{format2(hours)}</span>
            <span className="text-[10px] text-white/50 font-sans font-normal">
              {t('flash.hours').slice(0, 1).toLowerCase()}
            </span>
          </div>
          <span className="text-white/40">:</span>
          <div className="flex items-baseline gap-0.5 bg-[#111521] border border-white/10 px-2 py-1 rounded-md">
            <span>{format2(minutes)}</span>
            <span className="text-[10px] text-white/50 font-sans font-normal">
              {t('flash.minutes').slice(0, 1).toLowerCase()}
            </span>
          </div>
          <span className="text-white/40">:</span>
          <div className="flex items-baseline gap-0.5 bg-[#111521] border border-white/10 px-2 py-1 rounded-md">
            <span>{format2(seconds)}</span>
            <span className="text-[10px] text-white/50 font-sans font-normal">
              {t('flash.seconds').slice(0, 1).toLowerCase()}
            </span>
          </div>
        </div>
      </div>
    );
  }
);

export const FlashSaleSection: React.FC<FlashSaleSectionProps> = React.memo(
  ({
    products,
    onQuickView,
    onBuyNow,
    onAddToCart,
    onViewAllFlashSale,
    currencyMode,
    compactMode = false,
  }) => {
    const { language, t } = useLanguage();
    const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;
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
        className="py-12 sm:py-16 bg-white border-b border-[#E3DED5]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Compact Deep Navy Flash Sale Banner */}
          <Reveal durationMs={740}>
            <div className="rounded-2xl bg-[#171C2B] text-white px-6 py-5 sm:px-8 sm:py-6 mb-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-white/75">
                <span className="w-2 h-2 rounded-full bg-[#C94B50]" />
                <span>
                  {pick({
                    id: 'Flash Sale · Rotasi Setiap 6 Jam',
                    en: 'Flash Sale · 6-Hour Rotation',
                    zh: '限时闪购 · 每 6 小时轮换',
                    ms: 'Jualan Kilat · Putaran 6 Jam',
                  })}
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-white">
                {pick({
                  id: 'Penawaran Harga Khusus Hingga 80%',
                  en: 'Limited-Time Offers Up to 80% Off',
                  zh: '精选产品限时优惠，低至 2 折',
                  ms: 'Tawaran Harga Istimewa Sehingga 80%',
                })}
              </h2>
              {!compactMode && (
                <p className="text-xs sm:text-sm text-white/65">
                  {pick({
                    id: `Menampilkan ${products.length} produk promo aktif saat ini.`,
                    en: `Showing ${products.length} active promotional products.`,
                    zh: `当前共展示 ${products.length} 款限时优惠产品。`,
                    ms: `Memaparkan ${products.length} produk promosi aktif.`,
                  })}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {compactMode && (
                <FlashSaleCountdown
                  initialSeconds={rotationInfo.secondsRemaining}
                  onBoundaryReached={handleRotationBoundary}
                />
              )}

              {compactMode && onViewAllFlashSale && (
                <button
                  type="button"
                  onClick={onViewAllFlashSale}
                  className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>{t('home.view_all_products')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          </Reveal>

          {/* Minimalist Category Filter Bar */}
          <Reveal delayMs={70} durationMs={680}>
            <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap border ${
                      isSelected
                        ? 'bg-[#171C2B] text-white border-[#171C2B]'
                        : 'bg-[#F6F4EF] text-[#171C2B] border-[#E3DED5] hover:bg-[#E9E5DC]'
                    }`}
                  >
                    {translateCategoryLabel(cat, language)}
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {displayList.map((product, idx) => (
              <Reveal
                key={`flash-card-${product.id}`}
                delayMs={(idx % 4) * 75}
                durationMs={720}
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
            <div className="bg-[#F6F4EF] rounded-2xl p-10 text-center mt-6 border border-[#E3DED5]">
              <p className="text-sm text-[#747782]">
                {t('flash.empty', { category: translateCategoryLabel(selectedCategory, language) })}
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('Semua')}
                className="mt-4 px-4 py-2 bg-[#171C2B] hover:bg-[#232A3E] text-white text-xs font-medium rounded-xl transition-colors cursor-pointer"
              >
                {t('home.view_all_products')}
              </button>
            </div>
          )}
        </div>
      </section>
    );
  }
);
