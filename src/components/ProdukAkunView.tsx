import React, { useState, useMemo, useDeferredValue } from 'react';
import {
  Search,
  ShoppingCart,
  Zap,
  ShieldCheck,
  Sparkles,
  Info,
  CheckCircle2,
  Tv,
  Film,
  Music,
  Share2,
  Mail,
  SlidersHorizontal,
} from 'lucide-react';
import { Product } from '../types';
import { BrandLogo } from './BrandLogo';
import { Reveal } from './ui/Reveal';
import { convertUsdToIdr, formatPriceByLanguage } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { localizeProduct } from '../i18n/productTranslations';
import { resolveResellerDisplayPricing } from '../utils/resellerPricing';

interface ProdukAkunViewProps {
  products: Product[];
  onQuickView: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  currencyMode: 'USD' | 'IDR';
  isApprovedReseller?: boolean;
}

interface SubCategoryGroup {
  id: string;
  title: string;
  badge?: string;
  icon?: React.ReactNode;
}

export const ProdukAkunView: React.FC<ProdukAkunViewProps> = React.memo(({
  products,
  onQuickView,
  onBuyNow,
  onAddToCart,
  currencyMode,
  isApprovedReseller = false,
}) => {
  const { language, t } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'STREAMING' | 'SOSMED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);

  // Extract Entertainment, Cloud, Creative, and Produk Akun items
  const produkAkunList = useMemo(() => {
    return products.filter((p) => {
      const cat = (p.category || '').toLowerCase();
      return cat === 'entertainment' || cat === 'cloud' || cat === 'creative' || cat === 'produk akun';
    });
  }, [products]);

  // Subcategories matching PStore entertainment, cloud & creative catalog
  const subCategoryGroups: SubCategoryGroup[] = [
    { id: 'NETFLIX', title: 'NETFLIX PREMIUM 4K', badge: 'Streaming 4K' },
    { id: 'SPOTIFY', title: 'SPOTIFY PREMIUM', badge: 'Music Premium' },
    { id: 'GOOGLE', title: 'YOUTUBE PREMIUM', badge: 'No Ads & Music' },
    { id: 'CAPCUT', title: 'CAPCUT PRO', badge: 'Video Editor' },
    { id: 'AMAZON', title: 'PRIME VIDEO', badge: 'Movies & Series' },
    { id: 'VIU', title: 'VIU PREMIUM', badge: 'Asian Drama VIP' },
    { id: 'APPLE', title: 'APPLE ICLOUD 1TB', badge: 'Cloud Storage' },
    { id: 'ALIGHT', title: 'ALIGHT MOTION PRO', badge: 'Motion Graphics' },
  ];

  // Group products by subCategory
  const groupedProducts = useMemo(() => {
    const q = deferredSearchQuery.toLowerCase().trim();

    return subCategoryGroups.map((group) => {
      const groupItems = produkAkunList.filter((p) => {
        const pKey = `${p.id} ${p.name} ${p.subCategory || ''} ${p.brand || ''} ${p.vendor || ''}`.toUpperCase();
        const matchesSubCat = pKey.includes(group.id) || (group.id === 'GOOGLE' && pKey.includes('YOUTUBE'));
        if (!matchesSubCat) return false;

        // Search query
        if (q) {
          const matchName = p.name.toLowerCase().includes(q);
          const matchSub = (p.subCategory || '').toLowerCase().includes(q);
          const matchDesc = p.description.toLowerCase().includes(q);
          return matchName || matchSub || matchDesc;
        }

        return true;
      });

      return {
        ...group,
        items: groupItems,
      };
    }).filter((group) => group.items.length > 0);
  }, [produkAkunList, deferredSearchQuery]);

  return (
    <div className="min-h-screen bg-[#F5F0E6] paper-bg text-[#171717] py-8 sm:py-12 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header Title Section */}
        <Reveal immediate durationMs={720} className="mb-8 sm:mb-10 text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF8] border-2 border-[#171717] text-[#D9252A] text-xs font-black tracking-wider uppercase mb-3 font-space shadow-[2px_2px_0px_#171717]">
            <Sparkles className="w-3.5 h-3.5 text-[#F28C28]" />
            <span>
              {pick({
                id: 'Katalog Resmi Produk Akun',
                en: 'Official Accounts Catalog',
                zh: '官方正版账号目录',
                ms: 'Katalog Rasmi Produk Akaun',
              })}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#101321] uppercase font-display">
            {t('produk_akun.title')}
          </h1>

          <p className="text-[#171717]/75 text-xs sm:text-sm mt-2 max-w-2xl leading-relaxed font-medium">
            {t('produk_akun.subtitle')}
          </p>

          {/* Quick Trust Badges */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-4 text-xs font-black text-[#171717] font-space">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFDF8] border-2 border-[#171717] shadow-[2px_2px_0px_#171717]">
              <CheckCircle2 className="w-4 h-4 text-[#83B88A]" />
              <span>
                {pick({
                  id: '100% Private & Legal',
                  en: '100% Private & Legal',
                  zh: '100% 正版独享',
                  ms: '100% Peribadi & Sah',
                })}
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFDF8] border-2 border-[#171717] shadow-[2px_2px_0px_#171717]">
              <ShieldCheck className="w-4 h-4 text-[#D9252A]" />
              <span>{t('footer.warranty_badge')}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFDF8] border-2 border-[#171717] shadow-[2px_2px_0px_#171717]">
              <Zap className="w-4 h-4 text-[#F28C28] fill-[#F28C28]" />
              <span>
                {pick({
                  id: 'Pengiriman Instan 1-3 Menit',
                  en: 'Instant Delivery 1-3 Mins',
                  zh: '1-3分钟极速自动发货',
                  ms: 'Penghantaran Segera 1-3 Minit',
                })}
              </span>
            </div>
          </div>
        </Reveal>

        {/* Filter Pills & Search Bar */}
        <Reveal immediate delayMs={65} durationMs={680} className="bg-[#FFFDF8] rounded-2xl p-4 border-2 border-[#171717] shadow-[4px_4px_0px_#171717] mb-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 no-scrollbar font-space">
            <button
              onClick={() => setActiveFilter('ALL')}
              className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors duration-150 cursor-pointer whitespace-nowrap border-2 ${
                activeFilter === 'ALL'
                  ? 'bg-[#F28C28] text-white border-[#171717] shadow-[2px_2px_0px_#171717]'
                  : 'bg-[#F5F0E6] text-[#171717] border-[#171717] shadow-[2px_2px_0px_#171717]'
              }`}
            >
              {t('produk_akun.all')}
            </button>

            <button
              onClick={() => setActiveFilter('STREAMING')}
              className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors duration-150 cursor-pointer whitespace-nowrap border-2 ${
                activeFilter === 'STREAMING'
                  ? 'bg-[#F28C28] text-white border-[#171717] shadow-[2px_2px_0px_#171717]'
                  : 'bg-[#F5F0E6] text-[#171717] border-[#171717] shadow-[2px_2px_0px_#171717]'
              }`}
            >
              {t('produk_akun.streaming')}
            </button>

            <button
              onClick={() => setActiveFilter('SOSMED')}
              className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors duration-150 cursor-pointer whitespace-nowrap border-2 ${
                activeFilter === 'SOSMED'
                  ? 'bg-[#F28C28] text-white border-[#171717] shadow-[2px_2px_0px_#171717]'
                  : 'bg-[#F5F0E6] text-[#171717] border-[#171717] shadow-[2px_2px_0px_#171717]'
              }`}
            >
              {t('produk_akun.sosmed')}
            </button>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('produk_akun.search_placeholder')}
              className="w-full bg-white border-2 border-[#171717] rounded-xl pl-9 pr-3.5 py-2 text-xs text-[#171717] font-bold placeholder-neutral-400 focus:outline-hidden shadow-[2px_2px_0px_#171717] transition-all"
            />
          </div>
        </Reveal>

        {/* Grouped Product Sections */}
        {groupedProducts.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-neutral-300 space-y-3 shadow-xs">
            <Search className="w-10 h-10 text-neutral-400 mx-auto" />
            <h3 className="text-base font-bold text-neutral-900">
              {pick({
                id: 'Produk Akun Tidak Ditemukan',
                en: 'No Account Products Found',
                zh: '未找到相关账号商品',
                ms: 'Produk Akaun Tidak Ditemui',
              })}
            </h3>
            <p className="text-xs text-neutral-500">
              {pick({
                id: `Tidak ada produk yang cocok dengan pencarian "${searchQuery}".`,
                en: `No products matched "${searchQuery}".`,
                zh: `没有找到与“${searchQuery}”匹配的商品。`,
                ms: `Tiada produk yang sepadan dengan carian "${searchQuery}".`,
              })}
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setActiveFilter('ALL');
              }}
              className="px-4 py-2 bg-red-600 text-white text-xs font-black rounded-full hover:bg-red-700 transition-colors cursor-pointer"
            >
              {pick({ id: 'Reset Filter', en: 'Reset Filter', zh: '重置筛选', ms: 'Tetapkan Semula Penapis' })}
            </button>
          </div>
        ) : (
          <div className="space-y-10 sm:space-y-12">
            {groupedProducts.map((group) => (
              <section key={group.id} className="space-y-4">
                {/* Konoha Editorial Category Header */}
                <div className="flex items-center gap-3 pb-2 border-b-2 border-[#171717]">
                  <h2 className="text-base sm:text-lg font-black tracking-wider text-[#D9252A] uppercase font-display">
                    {group.title}
                  </h2>
                  {group.badge && (
                    <span className="text-[10px] font-black text-[#171717] bg-[#FFFDF8] px-2.5 py-0.5 rounded-md border-2 border-[#171717] shadow-[2px_2px_0px_#171717] font-space uppercase">
                      {group.badge}
                    </span>
                  )}
                </div>

                {/* Products Grid for this category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {group.items.map((product, idx) => {
                    const isSoldOut = false;
                    const baseIdr = product.priceIdr || convertUsdToIdr(product.priceUsd);
                    const originalIdr =
                      product.originalPriceIdr ||
                      (product.originalPriceUsd ? convertUsdToIdr(product.originalPriceUsd) : 0);
                    const resellerPricing = resolveResellerDisplayPricing({
                      sellingPriceIdr: baseIdr,
                      originalPriceIdr: originalIdr,
                      isApprovedReseller,
                    });
                    const displayPrice = formatPriceByLanguage(resellerPricing.finalPriceIdr, language);
                    const normalDisplayPrice = resellerPricing.strikethroughPriceIdr
                      ? formatPriceByLanguage(resellerPricing.strikethroughPriceIdr, language)
                      : null;

                    const soldOutLabel = {
                      id: 'SOLD OUT',
                      en: 'SOLD OUT',
                      zh: '已售罄',
                      ms: 'HABIS DIJUAL',
                    }[language] || 'SOLD OUT';

                    return (
                      <Reveal
                        key={product.id}
                        delayMs={(idx % 4) * 60}
                        durationMs={550}
                        className="h-full neo-product-card-slot"
                      >
                      <div
                        id={`produk-akun-card-${product.id}`}
                        onClick={() => onQuickView(product)}
                        className={`h-full p-5 flex flex-col justify-between group cursor-pointer select-none ${
                          isSoldOut
                            ? 'bg-[#ECEAE4] border-2 border-neutral-400 rounded-[14px] shadow-[5px_5px_0px_#6b7280]'
                            : 'neo-product-card'
                        }`}
                      >
                        {/* Sold Out Tag on Top Right */}
                        {isSoldOut && (
                          <div className="absolute top-0 right-0 bg-[#101321] text-white text-[10px] font-black px-3 py-1 rounded-bl-lg z-10 uppercase tracking-wider font-space border-l-2 border-b-2 border-[#171717]">
                            {soldOutLabel}
                          </div>
                        )}

                        {/* Top Area: Title & Brand */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div
                              className="cursor-pointer neo-product-card-logo"
                              onClick={(e) => {
                                e.stopPropagation();
                                onQuickView(product);
                              }}
                            >
                              <BrandLogo brand={product.brand} size="sm" imageUrl={product.imageUrl} alt={product.name} />
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onQuickView(product);
                              }}
                              className="w-8 h-8 rounded-full bg-[#F5F4F0] text-[#171C2B] border-2 border-[#171C2B] hover:bg-[#F29A45] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                              title={t('product.view_details')}
                            >
                              <Info className="w-4 h-4 stroke-[2.5]" />
                            </button>
                          </div>

                          <h3
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickView(product);
                            }}
                            className={`text-sm sm:text-[15px] font-black leading-snug cursor-pointer transition-colors uppercase font-display line-clamp-2 ${
                              isSoldOut ? 'text-neutral-600' : 'text-[#101321] group-hover:text-[#D9252A]'
                            }`}
                          >
                            {localizeProduct(product, language).name}
                          </h3>

                          {/* Price */}
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickView(product);
                            }}
                            className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 cursor-pointer"
                          >
                            <span
                              className={`text-lg sm:text-xl font-extrabold tracking-tight font-space ${
                                isSoldOut ? 'text-neutral-500' : 'text-[#DC4545]'
                              }`}
                            >
                              {displayPrice}
                            </span>
                            {normalDisplayPrice && (
                              <span className="text-xs text-[#737987]/80 line-through font-space">
                                {normalDisplayPrice}
                              </span>
                            )}
                            {resellerPricing.isResellerDiscountApplied && (
                              <span className="bg-emerald-600 text-white border border-[#171C2B] text-[10px] font-extrabold px-2 py-0.5 rounded-full font-space">
                                Reseller -20%
                              </span>
                            )}
                          </div>

                          {/* Minimal Purchase Alert Box */}
                          {product.minOrderNote && (
                            <div className="mt-3 px-2.5 py-1.5 rounded-lg bg-[#F28C28]/15 border-2 border-[#F28C28] text-[11px] font-black text-[#171717] font-space">
                              {product.minOrderNote}
                            </div>
                          )}
                        </div>

                        {/* Bottom Actions */}
                        <div className="pt-3.5 mt-3.5 border-t border-[#D8DCE5]/80 flex items-center gap-2">
                          {isSoldOut ? (
                            <button
                              type="button"
                              disabled
                              onClick={(e) => {
                                e.stopPropagation();
                              }}
                              className="w-full py-2.5 rounded-xl bg-neutral-300 text-neutral-600 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 font-space cursor-not-allowed border-2 border-neutral-400"
                            >
                              <span>{soldOutLabel}</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onBuyNow(product);
                                }}
                                className="flex-1 py-2.5 rounded-xl bg-[#111827] hover:bg-[#DC4545] text-white text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 border-2 border-[#171C2B] transition-colors duration-250 cursor-pointer font-space"
                              >
                                <ShoppingCart className="w-3.5 h-3.5 text-[#F29A45]" />
                                <span>{t('product.buy')}</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAddToCart(product);
                                }}
                                className="w-10 h-10 rounded-xl bg-[#F5F4F0] hover:bg-[#F29A45] border-2 border-[#171C2B] text-[#171C2B] hover:text-white transition-colors duration-250 cursor-pointer flex items-center justify-center flex-shrink-0"
                                title={t('product.add_cart')}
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
});
