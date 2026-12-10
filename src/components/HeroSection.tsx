import React from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck, QrCode, SearchCheck } from 'lucide-react';
import { Product } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';
import { Reveal } from './ui/Reveal';
import { formatPriceByLanguage, convertUsdToIdr } from '../data/products';
import { localizeProduct } from '../i18n/productTranslations';

interface HeroSectionProps {
  onShopNow: () => void;
  onSelectProduct: (product: Product) => void;
  onHowToOrder: () => void;
  products: Product[];
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onShopNow,
  onSelectProduct,
  onHowToOrder,
  products,
}) => {
  const { language } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  // Curated live featured products from existing catalog (interactive, not decorative)
  const featuredProducts = React.useMemo(() => {
    const preferredBrands: Array<Product['brand']> = ['chatgpt', 'claude', 'google', 'cursor'];
    const selected: Product[] = [];
    for (const brand of preferredBrands) {
      const found = products.find((p) => p.brand === brand && p.isActive !== false && (p.availableStock ?? 1) > 0);
      if (found && !selected.some((s) => s.id === found.id)) {
        selected.push(found);
      }
    }
    if (selected.length < 4) {
      for (const p of products) {
        if (selected.length >= 4) break;
        if (p.isActive !== false && !selected.some((s) => s.id === p.id)) {
          selected.push(p);
        }
      }
    }
    return selected.slice(0, 4);
  }, [products]);

  const trustHighlights = [
    {
      icon: ShieldCheck,
      label: pick({
        id: 'Akun Private (No Sharing)',
        en: 'Private Accounts (No Sharing)',
        zh: '独享私有账号（不共享）',
        ms: 'Akaun Peribadi (Tiada Kongsi)',
      }),
    },
    {
      icon: QrCode,
      label: pick({
        id: 'Pembayaran QRIS & USDT',
        en: 'QRIS & USDT Payments',
        zh: '支持 QRIS 与 USDT 支付',
        ms: 'Pembayaran QRIS & USDT',
      }),
    },
    {
      icon: SearchCheck,
      label: pick({
        id: 'Status Pesanan Terlacak',
        en: 'Trackable Order Status',
        zh: '订单状态实时可查',
        ms: 'Status Pesanan Boleh Dijejak',
      }),
    },
  ];

  return (
    <section className="w-full bg-[#F6F4EF] border-b border-[#E3DED5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Headline, Concise Value Prop & Clear Actions */}
          <Reveal immediate delayMs={0} durationMs={760} className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#747782]">
              <span className="w-5 h-[2px] bg-[#C94B50] rounded-full" />
              <span className="tracking-wide">
                {pick({
                  id: 'Marketplace Produk Digital & Akun AI',
                  en: 'Digital Subscriptions & AI Accounts Marketplace',
                  zh: '正版 AI 账号与数字工具严选平台',
                  ms: 'Pasaran Produk Digital & Akaun AI',
                })}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#171C2B] tracking-[-0.025em] leading-[1.14]">
              {pick({
                id: 'Langganan AI dan Software Digital yang Rapi, Transparan, dan Siap Pakai.',
                en: 'Premium AI Accounts and Digital Tools, Curated with Clarity.',
                zh: '简洁、透明、即买即用的精选 AI 账号与数字软件平台。',
                ms: 'Langganan AI dan Perisian Digital yang Kemas, Telus, dan Sedia Digunakan.',
              })}
            </h1>

            <p className="text-sm sm:text-base text-[#747782] max-w-xl leading-relaxed">
              {pick({
                id: 'Temukan akun private resmi untuk kebutuhan riset, pemrograman, dan produktivitas harian. Harga tampil jelas, pembayaran terverifikasi, dan status pesanan dapat dipantau langsung.',
                en: 'Access private subscriptions for coding, research, and daily creative workflows. Transparent pricing, verified checkout, and real-time order tracking in one place.',
                zh: '专为开发、科研与日常创作打造的独享订阅目录。透明定价、清晰结账流程与实时订单追踪，一站式完成选购。',
                ms: 'Dapatkan akaun peribadi rasmi untuk pembangunan, penyelidikan dan produktiviti harian. Harga telus, pembayaran disahkan, dan status pesanan boleh dijejak terus.',
              })}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                id="hero-btn-shop-now"
                onClick={onShopNow}
                className="h-11 px-6 rounded-xl bg-[#171C2B] hover:bg-[#232A3E] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer shadow-[0_1px_2px_rgba(23,28,43,0.08)]"
              >
                <span>
                  {pick({
                    id: 'Jelajahi Produk',
                    en: 'Explore Products',
                    zh: '浏览全部产品',
                    ms: 'Terokai Produk',
                  })}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                id="hero-btn-how-to-order"
                onClick={onHowToOrder}
                className="h-11 px-5 rounded-xl bg-white hover:bg-[#E9E5DC]/60 text-[#171C2B] text-sm font-medium border border-[#E3DED5] hover:border-[#CFC8BA] inline-flex items-center justify-center transition-colors duration-150 cursor-pointer"
              >
                {pick({
                  id: 'Cara Pemesanan',
                  en: 'How to Order',
                  zh: '购买流程说明',
                  ms: 'Cara Pemesanan',
                })}
              </button>
            </div>

            {/* Simple Honest Trust Indicators */}
            <div className="pt-4 border-t border-[#E3DED5] flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-[#747782]">
              {trustHighlights.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={idx} className="inline-flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#4D896A] shrink-0" />
                    <span className="font-medium text-[#171C2B]/85">{item.label}</span>
                  </div>
                );
              })}
            </div>
          </Reveal>

          {/* Right Column: Original Architectural Digital Catalog Showcase (Interactive) */}
          <Reveal immediate delayMs={110} durationMs={800} className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-[#E3DED5] shadow-[0_18px_42px_-20px_rgba(23,28,43,0.14)] overflow-hidden">
              {/* Showcase Window Header */}
              <div className="px-5 py-3.5 bg-[#F6F4EF]/70 border-b border-[#E3DED5] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#4D896A]" />
                  <span className="text-xs font-semibold text-[#171C2B] font-display">
                    {pick({
                      id: 'Katalog Pilihan',
                      en: 'Featured Catalog',
                      zh: '精选订阅目录',
                      ms: 'Katalog Pilihan',
                    })}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#747782] tabular-nums">
                  {products.length}{' '}
                  {pick({
                    id: 'produk',
                    en: 'products',
                    zh: '款产品',
                    ms: 'produk',
                  })}
                </span>
              </div>

              {/* Interactive Featured Rows */}
              <div className="divide-y divide-[#E3DED5]">
                {featuredProducts.map((product) => {
                  const localized = localizeProduct(product, language);
                  const baseIdr = product.priceIdr || convertUsdToIdr(product.priceUsd);
                  const originalIdr =
                    product.originalPriceIdr ||
                    (product.originalPriceUsd ? convertUsdToIdr(product.originalPriceUsd) : 0);
                  const displayPrice = formatPriceByLanguage(baseIdr, language);
                  const hasDiscount = originalIdr > baseIdr;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F6F4EF]/70 transition-colors duration-150 cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <BrandLogo
                          brand={product.brand}
                          size="sm"
                          imageUrl={product.imageUrl}
                          alt={localized.name}
                          className="rounded-xl border border-[#E3DED5]"
                        />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[#171C2B] group-hover:text-[#C94B50] transition-colors truncate font-display">
                            {localized.name}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#747782] mt-0.5">
                            <CheckCircle2 className="w-3 h-3 text-[#4D896A] shrink-0" />
                            <span className="truncate">
                              {localized.durationBadge ||
                                pick({ id: '1 Bulan', en: '1 Month', zh: '1 个月', ms: '1 Bulan' })}{' '}
                              · Private
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right">
                          <div className="text-[13.5px] font-semibold text-[#171C2B] tabular-nums">
                            {displayPrice}
                          </div>
                          {hasDiscount && (
                            <div className="text-[11px] text-[#747782] line-through tabular-nums">
                              {formatPriceByLanguage(originalIdr, language)}
                            </div>
                          )}
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#747782] group-hover:text-[#171C2B] transition-colors" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Showcase Footer Action */}
              <div className="px-5 py-3 bg-[#F6F4EF]/50 border-t border-[#E3DED5] flex items-center justify-between">
                <span className="text-[11px] text-[#747782]">
                  {pick({
                    id: 'Klik produk untuk detail paket & garansi',
                    en: 'Select any item for plan details & terms',
                    zh: '点击商品查看套餐与质保详情',
                    ms: 'Klik produk untuk butiran pakej & jaminan',
                  })}
                </span>
                <button
                  type="button"
                  onClick={onShopNow}
                  className="text-xs font-semibold text-[#C94B50] hover:text-[#B13B40] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {pick({ id: 'Lihat Semua', en: 'View All', zh: '查看全部', ms: 'Lihat Semua' })}
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
