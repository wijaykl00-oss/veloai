import React, { useState, useMemo, useDeferredValue } from 'react';
import { Search, Sparkles, ArrowUpDown } from 'lucide-react';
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
  isApprovedReseller?: boolean;
}

export const MenuView: React.FC<MenuViewProps> = React.memo(({
  products,
  onQuickView,
  onBuyNow,
  onAddToCart,
  currencyMode,
  searchQuery,
  onSearchChange,
  isApprovedReseller = false,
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
      <Reveal immediate durationMs={980} className="mb-8">
        <div className="inline-flex items-center gap-2 bg-[#141822] border-[2px] border-[#C8FF00] px-3 py-1 rounded-[2px] text-[#C8FF00] text-[11px] font-black uppercase tracking-wider mb-3 font-space shadow-[3px_3px_0px_#C8FF00]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {pick({
              id: 'Katalog Lengkap VeloAI',
              en: 'Complete VeloAI Catalog',
              zh: 'VeloAI 完整产品目录',
              ms: 'Katalog Lengkap VeloAI',
            })}
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#FAFAFA] uppercase tracking-tight font-display">
          {pick({
            id: 'KATALOG PRODUK & AKUN AI',
            en: 'AI PRODUCT & ACCOUNT CATALOG',
            zh: 'AI 产品与正版账号目录',
            ms: 'KATALOG PRODUK & AKAUN AI',
          })}
        </h1>
        <p className="text-xs sm:text-sm text-[#9CA3AF] mt-2 max-w-2xl leading-relaxed">
          {pick({
            id: 'Pilih akun AI resmi private untuk coding, riset, copywriting, image generator, hingga API key dengan pembayaran Dynamic QRIS instan.',
            en: 'Explore official private AI accounts for coding, research, copywriting, image generation, and API keys with instant Dynamic QRIS.',
            zh: '挑选官方正版独享 AI 账号，满足编程开发、学术研究、文案创作与图像生成需求。',
            ms: 'Pilih akaun AI rasmi peribadi dengan bayaran Dynamic QRIS segera.',
          })}
        </p>
      </Reveal>

      {/* Filter & Search Bar */}
      <Reveal immediate delayMs={110} durationMs={1000} className="neo-card p-4 sm:p-6 mb-8 space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#C8FF00] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={pick({
              id: 'Cari Claude, ChatGPT, Cursor, Gemini, API...',
              en: 'Search Claude, ChatGPT, Cursor, Gemini, API...',
              zh: '搜索 Claude、ChatGPT、Cursor、Gemini...',
              ms: 'Cari Claude, ChatGPT, Cursor, Gemini...',
            })}
            className="neo-input w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-bold font-space"
          />
        </div>

        {/* Category Buttons */}
        <div>
          <span className="text-[10px] font-black text-[#9CA3AF] uppercase tracking-wider block mb-2.5 font-space">
            {pick({
              id: 'Kategori Produk',
              en: 'Product Categories',
              zh: '商品分类',
              ms: 'Kategori Produk',
            })}
          </span>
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
                        (sel === 'developer' && (c === 'developer' || c === 'api'))
                      );
                    }).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-[2px] text-xs font-black uppercase tracking-wider cursor-pointer font-space flex items-center gap-1.5 border-[2px] ${
                    isSelected
                      ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12] shadow-[3px_3px_0px_#000000]'
                      : 'bg-[#0B0D12] hover:border-[#C8FF00] text-[#FAFAFA] border-[#FAFAFA]/30'
                  }`}
                >
                  <span>{displayLabel}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-[2px] font-black ${
                      isSelected ? 'bg-[#0B0D12] text-[#C8FF00]' : 'bg-[#141822] text-[#9CA3AF]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Brand Selector & Sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t-2 border-[#FAFAFA]/15">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-2xl no-scrollbar font-space">
            {brands.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBrand(b.id)}
                className={`px-3 py-1.5 rounded-[2px] text-[11px] font-black uppercase whitespace-nowrap cursor-pointer border-[2px] ${
                  selectedBrand === b.id
                    ? 'bg-[#00E5FF] text-[#0B0D12] border-[#0B0D12]'
                    : 'bg-[#0B0D12] text-[#FAFAFA]/85 border-[#FAFAFA]/25 hover:border-[#00E5FF]'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 font-space">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#C8FF00]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="neo-input text-xs px-3 py-1.5 font-bold cursor-pointer"
            >
              <option value="recommended">{t('store.sort_recommended')}</option>
              <option value="sold">{t('store.sort_sold')}</option>
              <option value="rating">{t('store.sort_rating')} (★ 5.0)</option>
              <option value="price_low">{t('store.sort_price_low')}</option>
              <option value="price_high">{t('store.sort_price_high')}</option>
            </select>
          </div>
        </div>
      </Reveal>

      {/* Result Stats */}
      <div className="flex items-center justify-between text-xs text-[#9CA3AF] font-bold mb-5 px-1 font-space uppercase">
        <span>{t('store.showing_products', { count: filteredProducts.length })}</span>
        {searchQuery && (
          <span>
            {pick({ id: 'Filter:', en: 'Filter:', zh: '搜索:', ms: 'Penapis:' })}{' '}
            <b className="text-[#C8FF00]">"{searchQuery}"</b>
          </span>
        )}
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="neo-card p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-[2px] bg-[#0B0D12] border-[2.5px] border-[#C8FF00] flex items-center justify-center mx-auto text-[#C8FF00]">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-base font-black uppercase text-[#FAFAFA] font-display">
            {pick({
              id: 'Produk Tidak Ditemukan',
              en: 'No Products Found',
              zh: '未找到相关商品',
              ms: 'Produk Tidak Ditemui',
            })}
          </h3>
          <p className="text-xs text-[#9CA3AF] max-w-sm mx-auto">
            {pick({
              id: `Tidak ada produk yang cocok dengan "${searchQuery}". Coba kata kunci lain seperti Claude, ChatGPT, atau Cursor.`,
              en: `No products matched "${searchQuery}". Try keywords like Claude, ChatGPT, or Cursor.`,
              zh: `没有找到与“${searchQuery}”匹配的商品，请尝试 Claude、ChatGPT 或 Cursor。`,
              ms: `Tiada produk yang sepadan dengan "${searchQuery}".`,
            })}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setSelectedBrand('ALL');
              onSearchChange('');
            }}
            className="neo-btn-lime px-5 py-2.5 text-xs font-black uppercase cursor-pointer font-space"
          >
            {pick({
              id: 'Reset Semua Filter',
              en: 'Reset All Filters',
              zh: '重置全部筛选',
              ms: 'Tetapkan Semula Semua Penapis',
            })}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product, idx) => (
            <Reveal
              key={product.id}
              delayMs={(idx % 4) * 100}
              durationMs={1000}
              className="h-full neo-product-card-slot"
            >
              <ProductCard
                product={product}
                isFlashSaleActive={!!product.inFlashSaleBatch}
                onQuickView={onQuickView}
                onBuyNow={onBuyNow}
                onAddToCart={onAddToCart}
                currencyMode={currencyMode}
                isApprovedReseller={isApprovedReseller}
              />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
});
