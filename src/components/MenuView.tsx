import React, { useState, useMemo, useDeferredValue } from 'react';
import { Search, ArrowUpDown, X } from 'lucide-react';
import { CategoryType, Product, BrandType } from '../types';
import { ProductCard } from './ProductCard';
import { Reveal } from './ui/Reveal';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { translateCategoryLabel } from '../i18n/productTranslations';

interface MenuViewProps {
  products: Product[];
  onQuickView: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  currencyMode: 'USD' | 'IDR';
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const MenuView: React.FC<MenuViewProps> = React.memo(
  ({
    products,
    onQuickView,
    onBuyNow,
    onAddToCart,
    currencyMode,
    searchQuery,
    onSearchChange,
  }) => {
    const { language, t } = useLanguage();
    const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;
    const [selectedCategory, setSelectedCategory] = useState<CategoryType>('ALL');
    const [selectedBrand, setSelectedBrand] = useState<BrandType | 'ALL'>('ALL');
    const [sortBy, setSortBy] = useState<'recommended' | 'price_low' | 'price_high' | 'sold' | 'rating'>('recommended');
    const deferredSearchQuery = useDeferredValue(searchQuery);

    const categories: CategoryType[] = [
      'ALL',
      'AI ASSISTANT',
      'DEVELOPER',
      'AI IMAGE',
      'HIBURAN',
      'CLOUD STORAGE',
      'KREATIF',
    ];

    const brands: { id: BrandType | 'ALL'; name: string }[] = [
      { id: 'ALL', name: t('store.all_brands') },
      { id: 'claude', name: 'Claude' },
      { id: 'chatgpt', name: 'ChatGPT' },
      { id: 'google', name: 'Google AI' },
      { id: 'cursor', name: 'Cursor' },
      { id: 'kiro', name: 'Kiro AI' },
      { id: 'qoder', name: 'Qoder' },
      { id: 'leonardo', name: 'Leonardo AI' },
      { id: 'spotify', name: 'Spotify' },
      { id: 'capcut', name: 'CapCut' },
      { id: 'netflix', name: 'Netflix' },
      { id: 'apple', name: 'Apple iCloud' },
      { id: 'viu', name: 'Viu' },
      { id: 'amazon', name: 'Prime Video' },
      { id: 'alight', name: 'Alight Motion' },
      { id: 'youtube', name: 'YouTube' },
    ];

    const filteredProducts = useMemo(() => {
      return products
        .filter((p) => {
          if (selectedCategory !== 'ALL') {
            const sel = selectedCategory.toLowerCase();
            const cat = p.category.toLowerCase();
            const matchCat =
              cat === sel ||
              (sel === 'hiburan' && cat === 'entertainment') ||
              (sel === 'cloud storage' && (cat === 'cloud' || cat === 'cloud storage')) ||
              (sel === 'kreatif' && cat === 'creative') ||
              (sel === 'ai assistant' && cat === 'ai assistant') ||
              (sel === 'ai image' && cat === 'ai image') ||
              (sel === 'developer' && (cat === 'developer' || cat === 'api'));
            if (!matchCat) return false;
          }
          if (selectedBrand !== 'ALL' && p.brand !== selectedBrand) {
            return false;
          }
          if (deferredSearchQuery.trim()) {
            const q = deferredSearchQuery.toLowerCase();
            const matchName = p.name.toLowerCase().includes(q);
            const matchDesc = p.description.toLowerCase().includes(q);
            const matchCat = p.category.toLowerCase().includes(q);
            const matchBrand = p.brand.toLowerCase().includes(q);
            if (!matchName && !matchDesc && !matchCat && !matchBrand) {
              return false;
            }
          }
          return true;
        })
        .sort((a, b) => {
          if (sortBy === 'price_low') return a.priceUsd - b.priceUsd;
          if (sortBy === 'price_high') return b.priceUsd - a.priceUsd;
          if (sortBy === 'sold') return b.soldCount - a.soldCount;
          if (sortBy === 'rating') return b.rating - a.rating;
          return 0;
        });
    }, [products, selectedCategory, selectedBrand, deferredSearchQuery, sortBy]);

    return (
      <div className="py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <Reveal immediate durationMs={740} className="mb-8 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#747782] mb-2">
            <span className="w-5 h-[2px] bg-[#C94B50] rounded-full" />
            <span>
              {pick({
                id: 'Katalog Produk Digital',
                en: 'Digital Products Catalog',
                zh: '完整产品目录',
                ms: 'Katalog Produk Digital',
              })}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#171C2B] tracking-[-0.025em]">
            {pick({
              id: 'Semua Produk & Langganan AI',
              en: 'All AI Tools & Subscriptions',
              zh: '全部 AI 工具与订阅账号',
              ms: 'Semua Produk & Langganan AI',
            })}
          </h1>
          <p className="text-sm text-[#747782] mt-2 leading-relaxed">
            {pick({
              id: 'Filter berdasarkan kategori, brand, atau cari langsung produk yang Anda butuhkan.',
              en: 'Filter by category, brand, or search directly for the subscription you need.',
              zh: '按分类、品牌筛选，或直接搜索您需要的订阅产品。',
              ms: 'Tapis mengikut kategori, jenama, atau cari terus produk yang anda perlukan.',
            })}
          </p>
        </Reveal>

        {/* Clean Architectural Filter Bar */}
        <Reveal immediate delayMs={70} durationMs={700} className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E3DED5] mb-6 space-y-4">
          {/* Categories */}
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              const displayLabel = translateCategoryLabel(cat, language);
              const count =
                cat === 'ALL'
                  ? products.length
                  : products.filter((p) => {
                      const sel = cat.toLowerCase();
                      const c = p.category.toLowerCase();
                      return (
                        c === sel ||
                        (sel === 'hiburan' && c === 'entertainment') ||
                        (sel === 'cloud storage' && (c === 'cloud' || c === 'cloud storage')) ||
                        (sel === 'kreatif' && c === 'creative') ||
                        (sel === 'ai assistant' && c === 'ai assistant') ||
                        (sel === 'ai image' && c === 'ai image') ||
                        (sel === 'developer' && c === 'developer')
                      );
                    }).length;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer inline-flex items-center gap-1.5 border ${
                    isSelected
                      ? 'bg-[#171C2B] text-white border-[#171C2B]'
                      : 'bg-[#F6F4EF] hover:bg-[#E9E5DC] text-[#171C2B] border-[#E3DED5]'
                  }`}
                >
                  <span>{displayLabel}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isSelected ? 'text-white/70' : 'text-[#747782]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Brand Filter & Sort Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#E3DED5]">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
              {brands.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBrand(b.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer border ${
                    selectedBrand === b.id
                      ? 'bg-[#C94B50]/10 text-[#B13B40] border-[#C94B50]/30'
                      : 'bg-white text-[#747782] border-[#E3DED5] hover:text-[#171C2B] hover:border-[#CFC8BA]'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#747782]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="h-9 text-xs bg-white border border-[#E3DED5] hover:border-[#CFC8BA] rounded-xl px-3 font-medium text-[#171C2B] focus:outline-none focus:border-[#171C2B] cursor-pointer"
              >
                <option value="recommended">{t('store.sort_recommended')}</option>
                <option value="sold">{t('store.sort_sold')}</option>
                <option value="rating">{t('store.sort_rating')}</option>
                <option value="price_low">{t('store.sort_price_low')}</option>
                <option value="price_high">{t('store.sort_price_high')}</option>
              </select>
            </div>
          </div>
        </Reveal>

        {/* Result Count & Active Search Tag */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#747782] mb-5 px-0.5">
          <span>{t('store.showing_products', { count: filteredProducts.length })}</span>
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#E3DED5] text-[#171C2B] hover:border-[#CFC8BA] cursor-pointer"
            >
              <span>
                {pick({ id: 'Pencarian:', en: 'Search:', zh: '搜索:', ms: 'Carian:' })} “{searchQuery}”
              </span>
              <X className="w-3 h-3 text-[#747782]" />
            </button>
          )}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-[#E3DED5] space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#F6F4EF] border border-[#E3DED5] flex items-center justify-center mx-auto text-[#747782]">
              <Search className="w-5 h-5" />
            </div>
            <h3 className="font-display text-base font-semibold text-[#171C2B]">
              {pick({
                id: 'Produk tidak ditemukan',
                en: 'No products found',
                zh: '未找到相关商品',
                ms: 'Produk tidak ditemui',
              })}
            </h3>
            <p className="text-xs text-[#747782] max-w-sm mx-auto leading-relaxed">
              {pick({
                id: `Tidak ada produk yang cocok dengan filter atau kata kunci "${searchQuery}".`,
                en: `No products matched your filter or keyword "${searchQuery}".`,
                zh: `没有找到匹配筛选条件或关键词 “${searchQuery}” 的商品。`,
                ms: `Tiada produk yang sepadan dengan penapis atau carian "${searchQuery}".`,
              })}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedBrand('ALL');
                onSearchChange('');
              }}
              className="mt-2 h-9 px-4 bg-[#171C2B] hover:bg-[#232A3E] text-white text-xs font-medium rounded-xl cursor-pointer transition-colors"
            >
              {pick({
                id: 'Reset Semua Filter',
                en: 'Reset All Filters',
                zh: '重置全部筛选',
                ms: 'Tetapkan Semula Penapis',
              })}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProducts.map((product, idx) => (
              <Reveal
                key={product.id}
                delayMs={(idx % 4) * 75}
                durationMs={700}
                className="h-full"
              >
                <ProductCard
                  product={product}
                  isFlashSaleActive={!!product.inFlashSaleBatch}
                  onQuickView={onQuickView}
                  onBuyNow={onBuyNow}
                  onAddToCart={onAddToCart}
                  currencyMode={currencyMode}
                />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    );
  }
);
