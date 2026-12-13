import React, { useState, useMemo, useDeferredValue } from 'react';
import { Search, Filter, Sparkles, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import { CategoryType, Product, BrandType } from '../types';
import { ProductCard } from './ProductCard';
import { Reveal } from './ui/Reveal';
import { BrandLogo } from './BrandLogo';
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
        // Category filter (case-insensitive & synonym mapping)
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
        // Brand filter
        if (selectedBrand !== 'ALL' && p.brand !== selectedBrand) {
          return false;
        }
        // Search filter (deferred to keep input typing crisp)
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
    <div className="py-8 sm:py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Page Header */}
      <Reveal immediate durationMs={550} className="mb-8">
        <div className="flex items-center gap-2 text-[#DC4545] text-xs font-bold uppercase tracking-wider mb-1.5 font-space">
          <Sparkles className="w-4 h-4 text-[#F29A45]" />
          <span>
            {pick({
              id: 'Katalog Lengkap Produk & Akun AI',
              en: 'Complete Catalog of AI Tools & Accounts',
              zh: 'AI 工具与正版账号完整目录',
              ms: 'Katalog Lengkap Alat AI & Akaun',
            })}
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#171C2B] uppercase tracking-tight font-display">
          {pick({
            id: 'MENU PRODUK & LAYANAN AI',
            en: 'PRODUCT CATALOG & AI SERVICES',
            zh: '产品目录与 AI 服务',
            ms: 'MENU PRODUK & PERKHIDMATAN AI',
          })}
        </h1>
        <p className="text-xs sm:text-sm text-[#737987] mt-1.5 max-w-2xl leading-relaxed">
          {pick({
            id: 'Pilih akun AI resmi personal private untuk kebutuhan coding, riset skripsi, copywriting, image generator, hingga token API backend.',
            en: 'Explore official personal private AI accounts for coding, research, copywriting, image generation, and API tokens.',
            zh: '挑选官方正版独享 AI 账号，满足编程开发、学术研究、文案创作、图像生成与后端 API 调用需求。',
            ms: 'Pilih akaun AI rasmi peribadi untuk keperluan pengekodan, penyelidikan, penulisan iklan, penjana imej hingga token API.',
          })}
        </p>
      </Reveal>

      {/* Filter and Control Bar */}
      <Reveal immediate delayMs={60} durationMs={550} className="bg-white rounded-2xl p-4 sm:p-5 border border-[#D8DCE5] shadow-[0_2px_10px_-3px_rgba(17,24,39,0.06)] mb-8 space-y-4">
        {/* Category Buttons */}
        <div>
          <span className="text-[10px] font-bold text-[#737987] uppercase tracking-wider block mb-2.5 font-space">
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
              const count = cat === 'ALL'
                ? products.length
                : products.filter(p => {
                    const sel = cat.toLowerCase();
                    const c = p.category.toLowerCase();
                    return c === sel ||
                      (sel === 'hiburan' && c === 'entertainment') ||
                      (sel === 'cloud storage' && (c === 'cloud' || c === 'cloud storage')) ||
                      (sel === 'kreatif' && c === 'creative') ||
                      (sel === 'ai assistant' && c === 'ai assistant') ||
                      (sel === 'ai image' && c === 'ai image') ||
                      (sel === 'developer' && c === 'developer');
                  }).length;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer font-space flex items-center gap-1.5 border ${
                    isSelected
                      ? 'bg-[#111827] text-white border-[#111827] shadow-xs'
                      : 'bg-[#F5F4F0] hover:bg-white text-[#171C2B] border-[#D8DCE5] hover:border-[#F29A45]'
                  }`}
                >
                  <span>{displayLabel}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                    isSelected ? 'bg-[#F29A45] text-white' : 'bg-white text-[#737987] border border-[#D8DCE5]'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Brand Selector and Sort Selector */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3.5 border-t border-[#D8DCE5]">
          {/* Brand Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-2xl no-scrollbar font-space">
            {brands.map((b) => (
              <button
                key={b.id}
                onClick={() => setSelectedBrand(b.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer border ${
                  selectedBrand === b.id
                    ? 'bg-[#DC4545] text-white border-[#DC4545]'
                    : 'bg-white text-[#171C2B] border-[#D8DCE5] hover:border-[#F29A45]'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 flex-shrink-0 font-space">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#F29A45]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs bg-white border border-[#D8DCE5] hover:border-[#111827]/30 rounded-xl px-3 py-1.5 font-bold text-[#171C2B] focus:outline-hidden cursor-pointer"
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
      <div className="flex items-center justify-between text-xs text-neutral-500 font-semibold mb-4 px-1">
        <span>
          {t('store.showing_products', { count: filteredProducts.length })}
        </span>
        {searchQuery && (
          <span>
            {pick({ id: 'Filter pencarian:', en: 'Search filter:', zh: '搜索关键词:', ms: 'Penapis carian:' })} <b>"{searchQuery}"</b>
          </span>
        )}
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-neutral-200 space-y-3">
          <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mx-auto text-neutral-400">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-neutral-800">
            {pick({
              id: 'Produk Tidak Ditemukan',
              en: 'No Products Found',
              zh: '未找到相关商品',
              ms: 'Produk Tidak Ditemui',
            })}
          </h3>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            {pick({
              id: `Tidak ada produk yang cocok dengan pencarian "${searchQuery}". Silakan coba kata kunci lain seperti Claude, ChatGPT, Cursor, atau OpenAI.`,
              en: `No products matched "${searchQuery}". Please try keywords like Claude, ChatGPT, Cursor, or OpenAI.`,
              zh: `没有找到与“${searchQuery}”匹配的商品，请尝试 Claude、ChatGPT、Cursor 或 OpenAI 等关键词。`,
              ms: `Tiada produk yang sepadan dengan carian "${searchQuery}". Cuba kata kunci lain seperti Claude, ChatGPT, Cursor atau OpenAI.`,
            })}
          </p>
          <button
            onClick={() => {
              setSelectedCategory('ALL');
              setSelectedBrand('ALL');
              onSearchChange('');
            }}
            className="px-5 py-2 bg-neutral-900 text-white text-xs font-bold rounded-full cursor-pointer"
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredProducts.map((product, idx) => (
            <Reveal
              key={product.id}
              delayMs={(idx % 4) * 60}
              durationMs={550}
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
