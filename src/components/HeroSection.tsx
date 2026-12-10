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
    <section className="w-full bg-[#F5F0E6] pt-4 sm:pt-8 pb-6 sm:pb-11 border-b-2 border-[#171717] relative overflow-hidden">
      {/* Soft Konoha Hokage Rock Village Landscape Backdrop (Right side fade into warm cream left) */}
      <div className="absolute inset-x-0 top-0 h-[430px] sm:h-[500px] pointer-events-none overflow-hidden z-0">
        <img
          src="/naruto/konoha-bg.jpg"
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-right-top opacity-35 sm:opacity-45 select-none"
          style={{
            maskImage: 'linear-gradient(to left, rgba(0,0,0,0.92) 25%, rgba(0,0,0,0.4) 55%, rgba(0,0,0,0) 82%)',
            WebkitMaskImage:
              'linear-gradient(to left, rgba(0,0,0,0.92) 25%, rgba(0,0,0,0.4) 55%, rgba(0,0,0,0) 82%)',
          }}
        />
        {/* Warm vertical blend into Cream #F5F0E6 */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(245,240,230,0.45) 0%, rgba(245,240,230,0.12) 45%, rgba(245,240,230,0.98) 92%, #F5F0E6 100%)',
          }}
        />
      </div>

      {/* Minimal Konoha Decorative Leaves & Crisp Shuriken Accent (Sparingly placed) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[1]">
        {/* Soft Stylized Konoha Clouds behind card boundary extending full to bottom */}
        <div className="absolute top-[300px] sm:top-[340px] bottom-0 inset-x-0 flex flex-col opacity-[0.92] pointer-events-none">
          <svg
            viewBox="0 0 1440 170"
            fill="none"
            preserveAspectRatio="none"
            className="w-full h-24 sm:h-32 shrink-0 block"
          >
            <path
              d="M0 118C55 88 120 92 162 120C196 86 266 84 304 114C348 76 420 76 462 112C510 74 585 74 630 112C680 78 750 80 792 114C844 74 920 72 968 112C1022 72 1105 70 1158 110C1208 76 1280 76 1326 112C1368 86 1412 92 1440 108V170H0V118Z"
              fill="#FFFDF8"
            />
          </svg>
          <div className="w-full flex-1 bg-[#FFFDF8] -mt-px" />
        </div>

        {/* Left Edge Ninja Shuriken Accent */}
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="hidden md:block w-7 h-7 absolute top-[210px] left-5 text-[#171717]/80"
        >
          <path
            d="M18 2L22 14L34 18L22 22L18 34L14 22L2 18L14 14L18 2Z"
            fill="#8E96A8"
            stroke="#171717"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="18" r="3" fill="#FFFDF8" stroke="#171717" strokeWidth="1.8" />
        </svg>

        {/* Minimal Konoha Sage Green Leaves */}
        <svg
          viewBox="0 0 28 20"
          fill="none"
          className="konoha-leaf-drift w-6 h-4 absolute top-14 left-6 sm:left-10"
        >
          <path
            d="M2 12C9 2 20 2 26 8C20 16 9 18 2 12Z"
            fill="#83B88A"
            stroke="#171717"
            strokeWidth="1.6"
          />
          <path d="M5 11.5C12 9 18 8.5 23 8.5" stroke="#171717" strokeWidth="1.2" />
        </svg>

        <svg
          viewBox="0 0 28 20"
          fill="none"
          className="konoha-leaf-drift hidden sm:block w-6 h-4 absolute top-44 right-8"
          style={{ animationDelay: '-3.5s' }}
        >
          <path
            d="M2 12C9 2 20 2 26 8C20 16 9 18 2 12Z"
            fill="#83B88A"
            stroke="#171717"
            strokeWidth="1.6"
          />
          <path d="M5 11.5C12 9 18 8.5 23 8.5" stroke="#171717" strokeWidth="1.2" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 relative z-10">
        {/* Two-Column Balanced Editorial Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-4">
          {/* LEFT COLUMN: Editorial Headline, Stats & CTAs */}
          <Reveal immediate delayMs={0} durationMs={740} className="lg:col-span-7 space-y-4 sm:space-y-5">
            {/* Marketplace Label */}
            <div className="inline-flex items-center gap-2 bg-[#FFFDF8] border-2 border-[#171717] px-3 py-1 rounded-full shadow-[2px_2px_0px_#171717]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-3.5 h-3.5 text-[#D9252A] flex-shrink-0"
              >
                <path
                  d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
                  fill="currentColor"
                />
              </svg>
              <span className="text-[10px] sm:text-xs font-black text-[#171717] tracking-[0.12em] uppercase font-space">
                {t('hero.trusted_marketplace')}
              </span>
            </div>

            {/* Large Headline */}
            <div>
              <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl lg:text-[48px] font-black text-[#101321] tracking-tight leading-[1.08] uppercase break-words">
                {t('hero.title_part1')}{' '}
                <span className="inline-flex items-center justify-center align-middle mx-1 px-2.5 py-0.5 sm:px-3 sm:py-1 bg-[#D9252A] text-white rounded-lg border-2 border-[#171717] shadow-[3px_3px_0px_#171717]">
                  <ArrowRight className="w-3.5 h-3.5 sm:w-5 sm:h-5 stroke-[3]" />
                </span>{' '}
                {t('hero.title_part2')}
              </h1>

              <p className="text-xs sm:text-sm text-[#171717]/80 mt-3 max-w-xl font-medium leading-relaxed">
                {{
                  id: 'Penyedia Akun AI Resmi & Tools Digital Terpercaya — Akun Private, Legal, Bergaransi Penuh 30 Hari & Pengiriman Instan Otomatis.',
                  en: 'Official & Trusted AI Accounts Marketplace — Private, 100% Legal, 30-Day Full Warranty & Instant Automated Delivery.',
                  zh: '官方正版 AI 账号与开发工具精选商城 — 独享私有、合规质保、秒级自动发货与 24 小时售后支持。',
                  ms: 'Pasaran Akaun AI & Alat Digital Rasmi Terpercaya — Akaun Peribadi, Sah, Waranti Penuh 30 Hari & Penghantaran Automatik.',
                }[language]}
              </p>
            </div>

            {/* Customer Stats & Primary/Secondary CTAs Row */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5">
              {/* 3 Stat Cards Capsule (Matching Reference) */}
              <div className="grid grid-cols-3 bg-[#FFFDF8] border-2 border-[#171717] shadow-[4px_4px_0px_#171717] rounded-xl overflow-hidden divide-x-2 divide-[#171717]">
                <div className="text-center px-3 sm:px-4 py-2.5">
                  <div className="text-base sm:text-xl font-black text-[#101321] font-space leading-none flex items-center justify-center gap-1">
                    <span className="text-[#F28C28] text-xs">⚡</span>
                    <span>3K+</span>
                  </div>
                  <div className="text-[8px] sm:text-[10px] text-[#171717]/70 font-bold uppercase tracking-wider mt-1">
                    {t('hero.customers')}
                  </div>
                </div>
                <div className="text-center px-3 sm:px-4 py-2.5">
                  <div className="text-base sm:text-xl font-black text-[#101321] font-space leading-none flex items-center justify-center gap-1">
                    <span className="text-[#83B88A] text-xs">✔</span>
                    <span>2K+</span>
                  </div>
                  <div className="text-[8px] sm:text-[10px] text-[#171717]/70 font-bold uppercase tracking-wider mt-1">
                    {t('hero.orders')}
                  </div>
                </div>
                <div className="text-center px-3 sm:px-4 py-2.5">
                  <div className="text-base sm:text-xl font-black text-[#101321] font-space flex items-center justify-center gap-1 leading-none">
                    <span>4.9</span>
                    <span className="text-[#F28C28] text-xs sm:text-sm font-black">★</span>
                  </div>
                  <div className="text-[8px] sm:text-[10px] text-[#171717]/70 font-bold uppercase tracking-wider mt-1">
                    {t('hero.rating')}
                  </div>
                </div>
              </div>

              {/* Primary (Naruto Orange) & Secondary (Soft White) CTA Buttons */}
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  onClick={onShopNow}
                  id="hero-btn-shop-now"
                  className="flex-1 sm:flex-none px-5 sm:px-7 py-3 rounded-xl bg-[#F28C28] hover:bg-[#DF7918] text-white font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 border-2 border-[#171717] shadow-[4px_4px_0px_#171717] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all duration-150 cursor-pointer font-space"
                >
                  <span>{t('hero.shop_now')}</span>
                  <ArrowUpRight className="w-4 h-4 stroke-[3]" />
                </button>

                <button
                  onClick={onHowToOrder}
                  id="hero-btn-how-to-order"
                  className="flex-1 sm:flex-none px-4 sm:px-5 py-3 rounded-xl bg-[#FFFDF8] hover:bg-white text-[#101321] font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center border-2 border-[#171717] shadow-[4px_4px_0px_#171717] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all duration-150 cursor-pointer font-space"
                >
                  <span>{t('hero.how_to_order')}</span>
                </button>
              </div>
            </div>
          </Reveal>

          {/* RIGHT COLUMN: Large Naruto Chibi Illustration with Subtle Chakra Ring */}
          <Reveal immediate delayMs={100} durationMs={780} className="lg:col-span-5 flex items-center justify-center relative py-2 sm:py-0">
            <div className="relative w-56 h-56 sm:w-72 sm:h-72 lg:w-[320px] lg:h-[320px] flex items-center justify-center">
              {/* Crisp Naruto Orange Chakra Ring & Editorial Speed Marks */}
              <svg
                viewBox="0 0 320 320"
                fill="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <circle
                  cx="160"
                  cy="168"
                  r="116"
                  fill="#FFFDF8"
                  fillOpacity="0.68"
                  stroke="#F28C28"
                  strokeWidth="8"
                  strokeDasharray="18 10"
                />
                <circle
                  cx="160"
                  cy="168"
                  r="94"
                  stroke="#D9252A"
                  strokeWidth="2.5"
                  strokeOpacity="0.45"
                />
                {/* Energetic orange action strokes top right */}
                <path d="M258 48L278 30" stroke="#F28C28" strokeWidth="4" strokeLinecap="round" />
                <path d="M274 72L298 64" stroke="#F28C28" strokeWidth="4" strokeLinecap="round" />
                <path d="M236 34L244 12" stroke="#D9252A" strokeWidth="3.5" strokeLinecap="round" />
              </svg>

              <img
                src="/naruto/hero-naruto.png"
                alt="Naruto Uzumaki - Buybits Official Maskot"
                decoding="async"
                className="relative z-10 w-[88%] h-[88%] object-contain drop-shadow-[0_6px_0_rgba(23,23,23,0.16)] select-none"
              />
            </div>
          </Reveal>
        </div>

        {/* 5-Card Naruto Chibi Product Showcase Row (Exact Composition Matching Mockup) */}
        <Reveal immediate delayMs={160} durationMs={760}>
          <div className="mt-4 sm:mt-6 flex md:grid md:grid-cols-5 gap-3 sm:gap-4 overflow-x-auto md:overflow-visible pb-2 md:pb-0 no-scrollbar snap-x relative z-20">
            {heroCards.map((card, idx) => (
              <ZeroGravityHeroCard key={idx} card={card} />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
};
