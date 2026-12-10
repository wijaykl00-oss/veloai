import React, { useState, useMemo, useDeferredValue } from 'react';
import { Search, ShoppingCart, ShieldCheck, X } from 'lucide-react';
import { Product } from '../types';
import { BrandLogo } from './BrandLogo';
import { Reveal } from './ui/Reveal';
import { convertUsdToIdr, formatPriceByLanguage } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { localizeProduct } from '../i18n/productTranslations';

interface ProdukAkunViewProps {
  products: Product[];
  onQuickView: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  currencyMode: 'USD' | 'IDR';
}

interface SubCategoryGroup {
  id: string;
  title: string;
  badge?: string;
}

export const ProdukAkunView: React.FC<ProdukAkunViewProps> = React.memo(
  ({ products, onQuickView, onBuyNow, onAddToCart }) => {
    const { language, t } = useLanguage();
    const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;
    const [activeFilter, setActiveFilter] = useState<'ALL' | 'STREAMING' | 'CREATIVE'>('ALL');
    const [searchQuery, setSearchQuery] = useState('');
    const deferredSearchQuery = useDeferredValue(searchQuery);

    const produkAkunList = useMemo(() => {
      return products.filter((p) => {
        const cat = (p.category || '').toLowerCase();
        return cat === 'entertainment' || cat === 'cloud' || cat === 'creative' || cat === 'produk akun';
      });
    }, [products]);

    const subCategoryGroups: SubCategoryGroup[] = [
      { id: 'NETFLIX', title: 'Netflix Premium 4K', badge: 'Streaming' },
      { id: 'SPOTIFY', title: 'Spotify Premium', badge: 'Music' },
      { id: 'GOOGLE', title: 'YouTube Premium', badge: 'Streaming' },
      { id: 'CAPCUT', title: 'CapCut Pro', badge: 'Creative' },
      { id: 'AMAZON', title: 'Prime Video', badge: 'Streaming' },
      { id: 'VIU', title: 'Viu Premium', badge: 'Streaming' },
      { id: 'APPLE', title: 'Apple iCloud 1TB', badge: 'Cloud Storage' },
      { id: 'ALIGHT', title: 'Alight Motion Pro', badge: 'Creative' },
    ];

    const groupedProducts = useMemo(() => {
      const q = deferredSearchQuery.toLowerCase().trim();

      return subCategoryGroups
        .filter((group) => {
          if (activeFilter === 'STREAMING') {
            return ['NETFLIX', 'SPOTIFY', 'GOOGLE', 'AMAZON', 'VIU'].includes(group.id);
          }
          if (activeFilter === 'CREATIVE') {
            return ['CAPCUT', 'APPLE', 'ALIGHT'].includes(group.id);
          }
          return true;
        })
        .map((group) => {
          const groupItems = produkAkunList.filter((p) => {
            const pKey = `${p.id} ${p.name} ${p.subCategory || ''} ${p.brand || ''} ${p.vendor || ''}`.toUpperCase();
            const matchesSubCat = pKey.includes(group.id) || (group.id === 'GOOGLE' && pKey.includes('YOUTUBE'));
            if (!matchesSubCat) return false;

            if (q) {
              const matchName = p.name.toLowerCase().includes(q);
              const matchSub = (p.subCategory || '').toLowerCase().includes(q);
              const matchDesc = p.description.toLowerCase().includes(q);
              return matchName || matchSub || matchDesc;
            }
            return true;
          });

          return { ...group, items: groupItems };
        })
        .filter((group) => group.items.length > 0);
    }, [produkAkunList, deferredSearchQuery, activeFilter]);

    return (
      <div className="min-h-screen bg-[#F6F4EF] py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <Reveal immediate durationMs={740} className="mb-8 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#747782] mb-2">
              <span className="w-5 h-[2px] bg-[#C94B50] rounded-full" />
              <span>
                {pick({
                  id: 'Katalog Akun Digital',
                  en: 'Digital Accounts Catalog',
                  zh: '数字订阅账号目录',
                  ms: 'Katalog Akaun Digital',
                })}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-[#171C2B]">
              {pick({
                id: 'Akun Hiburan, Kreatif & Cloud',
                en: 'Streaming, Creative & Cloud Accounts',
                zh: '影音、创作与云存储订阅账号',
                ms: 'Akaun Hiburan, Kreatif & Awan',
              })}
            </h1>
            <p className="text-sm text-[#747782] mt-2 leading-relaxed">
              {t('produk_akun.subtitle')}
            </p>
          </Reveal>

          {/* Filter & Search Bar */}
          <Reveal immediate delayMs={70} durationMs={700} className="bg-white rounded-2xl p-4 border border-[#E3DED5] mb-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'ALL', label: t('produk_akun.all') },
                  { id: 'STREAMING', label: t('produk_akun.streaming') },
                  {
                    id: 'CREATIVE',
                    label: pick({
                      id: 'Kreatif & Cloud',
                      en: 'Creative & Cloud',
                      zh: '创作与云盘',
                      ms: 'Kreatif & Awan',
                    }),
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap border ${
                    activeFilter === tab.id
                      ? 'bg-[#171C2B] text-white border-[#171C2B]'
                      : 'bg-[#F6F4EF] text-[#171C2B] border-[#E3DED5] hover:bg-[#E9E5DC]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-[#747782] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('produk_akun.search_placeholder')}
                className="w-full h-10 bg-white border border-[#E3DED5] rounded-xl pl-9 pr-8 text-xs sm:text-sm text-[#171C2B] placeholder:text-[#747782]/75 focus:outline-none focus:border-[#171C2B] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#747782] hover:text-[#171C2B] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </Reveal>

          {/* Grouped Product Sections */}
          {groupedProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-[#E3DED5] space-y-3">
              <Search className="w-8 h-8 text-[#CFC8BA] mx-auto" />
              <h3 className="font-display text-base font-semibold text-[#171C2B]">
                {pick({
                  id: 'Produk akun tidak ditemukan',
                  en: 'No account products found',
                  zh: '未找到相关账号商品',
                  ms: 'Produk akaun tidak ditemui',
                })}
              </h3>
              <p className="text-xs text-[#747782]">
                {pick({
                  id: `Tidak ada produk yang cocok dengan pencarian "${searchQuery}".`,
                  en: `No products matched "${searchQuery}".`,
                  zh: `没有找到与“${searchQuery}”匹配的商品。`,
                  ms: `Tiada produk yang sepadan dengan carian "${searchQuery}".`,
                })}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('ALL');
                }}
                className="h-9 px-4 bg-[#171C2B] text-white text-xs font-medium rounded-xl hover:bg-[#232A3E] transition-colors cursor-pointer"
              >
                {pick({ id: 'Reset Filter', en: 'Reset Filter', zh: '重置筛选', ms: 'Tetapkan Semula' })}
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {groupedProducts.map((group) => (
                <section key={group.id} className="space-y-4">
                  <Reveal durationMs={700} className="flex items-center justify-between pb-3 border-b border-[#E3DED5]">
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-display text-lg font-bold text-[#171C2B]">
                        {group.title}
                      </h2>
                      {group.badge && (
                        <span className="text-[11px] font-medium text-[#747782] bg-[#E9E5DC] px-2.5 py-0.5 rounded-md">
                          {group.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#747782] tabular-nums">
                      {group.items.length} {pick({ id: 'paket', en: 'plans', zh: '款', ms: 'pakej' })}
                    </span>
                  </Reveal>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {group.items.map((product, idx) => {
                      const isSoldOut = product.priceUsd < 2;
                      const baseIdr = product.priceIdr || convertUsdToIdr(product.priceUsd);
                      const displayPrice = formatPriceByLanguage(baseIdr, language);
                      const localized = localizeProduct(product, language);

                      return (
                        <Reveal
                          key={product.id}
                          delayMs={(idx % 4) * 75}
                          durationMs={700}
                          className="h-full"
                        >
                        <div
                          id={`produk-akun-card-${product.id}`}
                          onClick={() => onQuickView(product)}
                          className={`h-full rounded-2xl p-5 flex flex-col justify-between relative cursor-pointer select-none group ${
                            isSoldOut
                              ? 'bg-[#F6F4EF] border border-[#E3DED5] opacity-80'
                              : 'surface-card-interactive'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-4">
                              <BrandLogo
                                brand={product.brand}
                                size="sm"
                                imageUrl={product.imageUrl}
                                alt={localized.name}
                                className="rounded-xl border border-[#E3DED5]"
                              />
                              {isSoldOut && (
                                <span className="px-2 py-0.5 rounded-md bg-[#E9E5DC] text-[#747782] text-[11px] font-medium">
                                  {t('product.sold_out')}
                                </span>
                              )}
                            </div>

                            <h3 className="font-display text-[15px] font-semibold text-[#171C2B] group-hover:text-[#C94B50] transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
                              {localized.name}
                            </h3>

                            <div className="mt-2 inline-flex items-center gap-1 text-xs text-[#386B51] font-medium">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#4D896A]" />
                              <span>{localized.durationBadge || '30 Hari'}</span>
                            </div>

                            <div className="mt-4 pt-3.5 border-t border-[#E3DED5]/80">
                              <span
                                className={`text-xl font-bold tabular-nums tracking-[-0.02em] ${
                                  isSoldOut ? 'text-[#747782]' : 'text-[#C94B50]'
                                }`}
                              >
                                {displayPrice}
                              </span>
                            </div>

                            {product.minOrderNote && (
                              <div className="mt-3 px-2.5 py-1.5 rounded-lg bg-[#F6F4EF] border border-[#E3DED5] text-[11px] font-medium text-[#171C2B]">
                                {product.minOrderNote}
                              </div>
                            )}
                          </div>

                          <div className="mt-4 flex items-center gap-2">
                            {isSoldOut ? (
                              <button
                                type="button"
                                disabled
                                onClick={(e) => e.stopPropagation()}
                                className="flex-1 h-10 rounded-xl bg-[#E9E5DC] text-[#747782] text-xs font-medium cursor-not-allowed"
                              >
                                {t('product.sold_out')}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onQuickView(product);
                                  }}
                                  className="h-10 px-3 rounded-xl bg-[#F6F4EF] hover:bg-[#E9E5DC] text-[#171C2B] text-xs font-medium border border-[#E3DED5] transition-colors cursor-pointer"
                                >
                                  {pick({ id: 'Detail', en: 'Details', zh: '详情', ms: 'Butiran' })}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onBuyNow(product);
                                  }}
                                  className="flex-1 h-10 px-3.5 rounded-xl bg-[#171C2B] hover:bg-[#C94B50] text-white text-xs font-medium transition-colors cursor-pointer"
                                >
                                  {pick({ id: 'Beli', en: 'Buy Now', zh: '立即购买', ms: 'Beli' })}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onAddToCart(product);
                                  }}
                                  className="w-10 h-10 rounded-xl bg-white hover:bg-[#F6F4EF] text-[#171C2B] border border-[#E3DED5] hover:border-[#CFC8BA] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                                  title={t('product.add_cart')}
                                  aria-label={t('product.add_cart')}
                                >
                                  <ShoppingCart className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        </Reveal>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
);
