import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Star,
} from 'lucide-react';
import { Product } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { ZeroGravityHeroCard, ZeroGravityHeroCardData } from './ZeroGravityHeroCard';
import { Reveal } from './ui/Reveal';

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
  const { language, t } = useLanguage();

  const gptProduct = products.find((p) => p.brand === 'chatgpt') || products[0];
  const cursorProduct = products.find((p) => p.brand === 'cursor') || products[1];
  const higgsfieldProduct = products.find((p) => p.brand === 'higgsfield') || products[2];
  const geminiProduct = products.find((p) => p.brand === 'google') || products[3];
  const claudeProduct = products.find((p) => p.brand === 'claude') || products[4];

  const heroCards: ZeroGravityHeroCardData[] = [
    {
      title: 'GPT',
      badge: 'PLUS / PRO',
      isRed: true,
      product: gptProduct,
      boySprite: '/naruto/naruto-grip-1.png',
      cardIndex: 1,
      floatDuration: 3.8,
      emblemType: 'gpt',
    },
    {
      title: 'CURSOR',
      badge: 'AI IDE',
      isRed: false,
      product: cursorProduct,
      boySprite: '/naruto/naruto-grip-2.png',
      cardIndex: 2,
      floatDuration: 4.3,
      emblemType: 'cursor',
    },
    {
      title: 'HIGGSFIELD',
      badge: 'VIDEO AI',
      isRed: true,
      product: higgsfieldProduct,
      boySprite: '/naruto/naruto-grip-3.png',
      cardIndex: 3,
      floatDuration: 3.6,
      emblemType: 'higgsfield',
    },
    {
      title: 'GEMINI',
      badge: 'ULTRA / PRO',
      isRed: false,
      product: geminiProduct,
      boySprite: '/naruto/naruto-grip-4.png',
      cardIndex: 4,
      floatDuration: 4.5,
      emblemType: 'gemini',
    },
    {
      title: 'CLAUDE',
      badge: 'MAX / PRO',
      isRed: true,
      product: claudeProduct,
      boySprite: '/naruto/naruto-grip-5.png',
      cardIndex: 5,
      floatDuration: 4.0,
      emblemType: 'claude',
    },
  ];

  return (
    <section className="w-full bg-[#F5F4F0] pt-5 sm:pt-9 pb-7 sm:pb-12 border-b border-[#D8DCE5] relative overflow-hidden">
      {/* Subtle Soft Backdrop (Right side fade into #F5F4F0) */}
      <div className="absolute inset-x-0 top-0 h-[430px] sm:h-[500px] pointer-events-none overflow-hidden z-0">
        <img
          src="/naruto/konoha-bg.jpg"
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-right-top opacity-20 sm:opacity-25 select-none"
          style={{
            maskImage: 'linear-gradient(to left, rgba(0,0,0,0.85) 20%, rgba(0,0,0,0.3) 55%, rgba(0,0,0,0) 80%)',
            WebkitMaskImage:
              'linear-gradient(to left, rgba(0,0,0,0.85) 20%, rgba(0,0,0,0.3) 55%, rgba(0,0,0,0) 80%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(245,244,240,0.55) 0%, rgba(245,244,240,0.22) 45%, rgba(245,244,240,0.96) 90%, #F5F4F0 100%)',
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 relative z-10">
        {/* Two-Column Balanced Editorial Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-6">
          {/* LEFT COLUMN: Editorial Headline, Stats & CTAs */}
          <Reveal immediate delayMs={0} durationMs={550} className="lg:col-span-7 space-y-5 sm:space-y-6">
            {/* Marketplace Label */}
            <div className="inline-flex items-center gap-2 bg-white border border-[#D8DCE5] px-3.5 py-1.5 rounded-full shadow-[0_2px_8px_-3px_rgba(17,24,39,0.08)]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-3.5 h-3.5 text-[#DC4545] flex-shrink-0"
              >
                <path
                  d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
                  fill="currentColor"
                />
              </svg>
              <span className="text-[10px] sm:text-xs font-bold text-[#171C2B] tracking-[0.1em] uppercase font-space">
                {t('hero.trusted_marketplace')}
              </span>
            </div>

            {/* Large Headline */}
            <div>
              <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl lg:text-[46px] font-black text-[#171C2B] tracking-tight leading-[1.12] uppercase break-words">
                {t('hero.title_part1')}{' '}
                <span className="inline-flex items-center justify-center align-middle mx-1 px-2.5 py-0.5 sm:px-3 sm:py-1 bg-[#DC4545] text-white rounded-lg shadow-[0_6px_16px_-6px_rgba(220,69,69,0.55)]">
                  <ArrowRight className="w-3.5 h-3.5 sm:w-5 sm:h-5 stroke-[2.75]" />
                </span>{' '}
                {t('hero.title_part2')}
              </h1>
            </div>

            {/* Customer Stats & Primary/Secondary CTAs Row */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
              {/* 3 Stat Cards Capsule */}
              <div className="grid grid-cols-3 bg-white border border-[#D8DCE5] shadow-[0_4px_14px_-6px_rgba(17,24,39,0.08)] rounded-2xl overflow-hidden divide-x divide-[#D8DCE5]">
                <div className="text-center px-3.5 sm:px-4 py-2.5">
                  <div className="text-base sm:text-xl font-extrabold text-[#171C2B] font-space leading-none flex items-center justify-center gap-1">
                    <span className="text-[#F29A45] text-xs">⚡</span>
                    <span>3K+</span>
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-[#737987] font-semibold uppercase tracking-wider mt-1">
                    {t('hero.customers')}
                  </div>
                </div>
                <div className="text-center px-3.5 sm:px-4 py-2.5">
                  <div className="text-base sm:text-xl font-extrabold text-[#171C2B] font-space leading-none flex items-center justify-center gap-1">
                    <span className="text-emerald-600 text-xs">✔</span>
                    <span>2K+</span>
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-[#737987] font-semibold uppercase tracking-wider mt-1">
                    {t('hero.orders')}
                  </div>
                </div>
                <div className="text-center px-3.5 sm:px-4 py-2.5">
                  <div className="text-base sm:text-xl font-extrabold text-[#171C2B] font-space flex items-center justify-center gap-1 leading-none">
                    <span>4.9</span>
                    <span className="text-[#F29A45] text-xs sm:text-sm font-black">★</span>
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-[#737987] font-semibold uppercase tracking-wider mt-1">
                    {t('hero.rating')}
                  </div>
                </div>
              </div>

              {/* Primary (Brand Red) & Secondary (Clean White) CTA Buttons */}
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  onClick={onShopNow}
                  id="hero-btn-shop-now"
                  className="flex-1 sm:flex-none px-5 sm:px-7 py-3 rounded-xl bg-[#DC4545] hover:bg-[#c53838] text-white font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[0_8px_20px_-8px_rgba(220,69,69,0.55)] hover:-translate-y-0.5 cursor-pointer font-space"
                >
                  <span>{t('hero.shop_now')}</span>
                  <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                </button>

                <button
                  onClick={onHowToOrder}
                  id="hero-btn-how-to-order"
                  className="flex-1 sm:flex-none px-4 sm:px-5 py-3 rounded-xl bg-white hover:bg-[#FAF9F6] text-[#171C2B] font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center border border-[#D8DCE5] hover:border-[#111827]/30 shadow-[0_2px_8px_-3px_rgba(17,24,39,0.06)] hover:-translate-y-0.5 cursor-pointer font-space"
                >
                  <span>{t('hero.how_to_order')}</span>
                </button>
              </div>
            </div>
          </Reveal>

          {/* RIGHT COLUMN: Main Character Illustration with Subtle Refined Halo */}
          <Reveal immediate delayMs={90} durationMs={580} className="lg:col-span-5 flex items-center justify-center relative py-2 sm:py-0">
            <div className="relative w-56 h-56 sm:w-72 sm:h-72 lg:w-[320px] lg:h-[320px] flex items-center justify-center">
              <svg
                viewBox="0 0 320 320"
                fill="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <circle
                  cx="160"
                  cy="168"
                  r="116"
                  fill="#FFFFFF"
                  fillOpacity="0.72"
                  stroke="#D8DCE5"
                  strokeWidth="1.5"
                />
                <circle
                  cx="160"
                  cy="168"
                  r="98"
                  stroke="#F29A45"
                  strokeWidth="1.5"
                  strokeOpacity="0.35"
                  strokeDasharray="10 8"
                />
              </svg>

              <img
                src="/naruto/hero-naruto.png"
                alt="Naruto Uzumaki - Buybits Official Maskot"
                decoding="async"
                className="relative z-10 w-[88%] h-[88%] object-contain drop-shadow-[0_14px_24px_rgba(17,24,39,0.16)] select-none"
              />
            </div>
          </Reveal>
        </div>

        {/* 5-Card Product Showcase Row */}
        <Reveal immediate delayMs={140} durationMs={580}>
          <div className="mt-5 sm:mt-7 flex md:grid md:grid-cols-5 gap-3 sm:gap-4 overflow-x-auto md:overflow-visible pb-2 md:pb-0 no-scrollbar snap-x relative z-20">
            {heroCards.map((card, idx) => (
              <ZeroGravityHeroCard key={idx} card={card} />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
};
