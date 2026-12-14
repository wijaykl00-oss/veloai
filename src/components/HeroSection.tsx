import React from 'react';
import { ArrowRight, ArrowUpRight, ShieldCheck, Zap, Cpu } from 'lucide-react';
import { Product } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Reveal } from './ui/Reveal';
import { BrandLogo } from './BrandLogo';
import { useCursorProximity } from '../hooks/useCursorProximity';

interface HeroSectionProps {
  onShopNow: () => void;
  onSelectProduct: (product: Product) => void;
  onHowToOrder: () => void;
  products: Product[];
}

interface FeaturedHeroTileProps {
  title: string;
  badge: string;
  product?: Product;
  onSelect: (product: Product) => void;
  index: number;
}

const FeaturedHeroTile: React.FC<FeaturedHeroTileProps> = ({
  title,
  badge,
  product,
  onSelect,
  index,
}) => {
  const proximityRef = useCursorProximity<HTMLButtonElement>();
  if (!product) return null;

  return (
    <Reveal immediate delayMs={320 + index * 95} durationMs={1000} className="neo-product-card-slot min-w-[155px] sm:min-w-0 snap-start">
      <button
        ref={proximityRef}
        type="button"
        onClick={() => onSelect(product)}
        className="w-full h-full neo-product-card p-3.5 sm:p-4 text-left flex flex-col justify-between gap-3 cursor-pointer group"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="border-[2px] border-[#FAFAFA] rounded-[2px] p-0.5 bg-[#0B0D12]">
            <BrandLogo brand={product.brand} size="sm" imageUrl={product.imageUrl} alt={title} />
          </div>
          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 bg-[#0B0D12] text-[#00E5FF] border border-[#00E5FF]/60 rounded-[2px] font-space">
            {badge}
          </span>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-sm sm:text-base font-black uppercase tracking-tight text-[#FAFAFA] group-hover:text-[#C8FF00] font-display leading-none">
              {title}
            </div>
            <div className="text-[10px] font-bold text-[#9CA3AF] uppercase mt-1 font-space">
              INSTANT QRIS
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#C8FF00] stroke-[2.75] shrink-0" />
        </div>
      </button>
    </Reveal>
  );
};

export const HeroSection: React.FC<HeroSectionProps> = ({
  onShopNow,
  onSelectProduct,
  onHowToOrder,
  products,
}) => {
  const { t } = useLanguage();

  const gptProduct = products.find((p) => p.brand === 'chatgpt') || products[0];
  const cursorProduct = products.find((p) => p.brand === 'cursor') || products[1];
  const higgsfieldProduct = products.find((p) => p.brand === 'higgsfield') || products[2];
  const geminiProduct = products.find((p) => p.brand === 'google') || products[3];
  const claudeProduct = products.find((p) => p.brand === 'claude') || products[4];

  const featuredTiles = [
    { title: 'CHATGPT', badge: 'PLUS / PRO', product: gptProduct },
    { title: 'CURSOR', badge: 'AI IDE', product: cursorProduct },
    { title: 'CLAUDE', badge: 'MAX / PRO', product: claudeProduct },
    { title: 'GEMINI', badge: 'ULTRA / PRO', product: geminiProduct },
    { title: 'HIGGSFIELD', badge: 'VIDEO AI', product: higgsfieldProduct },
  ];

  return (
    <section className="w-full velo-grid-bg pt-8 sm:pt-12 pb-10 sm:pb-16 border-b-[3px] border-[#FAFAFA] relative overflow-hidden">
      {/* Subtle Cyber Cyan-Blue Ambient Glow (non-muddy, crisp contrast) */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full opacity-15 blur-3xl"
        style={{ background: 'linear-gradient(135deg, #00E5FF 0%, #2563EB 100%)' }}
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
          {/* LEFT COLUMN: Brutalist Display Headline, Stats & CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <Reveal immediate delayMs={0} durationMs={950}>
              <div className="inline-flex items-center gap-2 bg-[#141822] border-[2.5px] border-[#C8FF00] px-3.5 py-1.5 rounded-[2px] shadow-[4px_4px_0px_#C8FF00]">
                <Cpu className="w-3.5 h-3.5 text-[#C8FF00]" />
                <span className="text-[10px] sm:text-xs font-black text-[#FAFAFA] tracking-[0.14em] uppercase font-space">
                  VELOAI — THE AI MARKETPLACE
                </span>
              </div>
            </Reveal>

            <Reveal immediate delayMs={100} durationMs={1000}>
              <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-extrabold text-[#FAFAFA] tracking-tight leading-[1.06] uppercase">
                {t('hero.title_part1')}{' '}
                <span className="inline-flex items-center justify-center align-middle mx-1 px-2.5 py-1 bg-[#C8FF00] text-[#0B0D12] border-[2.5px] border-[#0B0D12] rounded-[2px] shadow-[4px_4px_0px_#000000]">
                  <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3]" />
                </span>{' '}
                <span className="velo-cyber-text">{t('hero.title_part2')}</span>
              </h1>
            </Reveal>

            <Reveal immediate delayMs={200} durationMs={1020}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
                {/* 3 Neo-Brutalist Stat Blocks */}
                <div className="grid grid-cols-3 bg-[#141822] border-[2.5px] border-[#FAFAFA] shadow-[5px_5px_0px_#000000] rounded-[2px] divide-x-[2px] divide-[#FAFAFA]/20">
                  <div className="text-center px-3.5 sm:px-4 py-2.5">
                    <div className="text-base sm:text-xl font-black text-[#C8FF00] font-space leading-none">
                      3K+
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-[#9CA3AF] font-bold uppercase tracking-wider mt-1 font-space">
                      {t('hero.customers')}
                    </div>
                  </div>
                  <div className="text-center px-3.5 sm:px-4 py-2.5">
                    <div className="text-base sm:text-xl font-black text-[#00E5FF] font-space leading-none">
                      2K+
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-[#9CA3AF] font-bold uppercase tracking-wider mt-1 font-space">
                      {t('hero.orders')}
                    </div>
                  </div>
                  <div className="text-center px-3.5 sm:px-4 py-2.5">
                    <div className="text-base sm:text-xl font-black text-[#FAFAFA] font-space leading-none">
                      4.9★
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-[#9CA3AF] font-bold uppercase tracking-wider mt-1 font-space">
                      {t('hero.rating')}
                    </div>
                  </div>
                </div>

                {/* Primary & Secondary CTAs */}
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onShopNow}
                    id="hero-btn-shop-now"
                    className="neo-btn-lime flex-1 sm:flex-none px-5 sm:px-7 py-3.5 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer font-space"
                  >
                    <span>{t('hero.shop_now')}</span>
                    <ArrowUpRight className="w-4 h-4 stroke-[3]" />
                  </button>

                  <button
                    type="button"
                    onClick={onHowToOrder}
                    id="hero-btn-how-to-order"
                    className="neo-btn flex-1 sm:flex-none px-4 sm:px-5 py-3.5 bg-[#141822] hover:bg-[#1A202E] text-[#FAFAFA] font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center cursor-pointer font-space"
                  >
                    <span>{t('hero.how_to_order')}</span>
                  </button>
                </div>
              </div>
            </Reveal>
          </div>

          {/* RIGHT COLUMN: VeloAI Brand Emblem Card */}
          <Reveal immediate delayMs={180} durationMs={1050} className="lg:col-span-5 flex items-center justify-center">
            <div className="w-full max-w-[360px] neo-card-lime p-6 relative">
              <div className="flex items-center justify-between pb-4 mb-5 border-b-2 border-[#FAFAFA]/15">
                <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#C8FF00] font-space">
                  SYS // VERIFIED AI STORE
                </span>
                <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-[#C8FF00] text-[#0B0D12] rounded-[2px] font-space">
                  ONLINE
                </span>
              </div>

              <div className="flex items-center justify-center py-2">
                <div className="w-40 h-40 sm:w-48 sm:h-48 border-[3px] border-[#FAFAFA] rounded-[2px] shadow-[6px_6px_0px_#000000] overflow-hidden bg-[#0B0D12]">
                  <img
                    src="/veloai-logo.png"
                    alt="VeloAI — The AI Marketplace"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="mt-5 pt-4 border-t-2 border-[#FAFAFA]/15 grid grid-cols-2 gap-2.5 text-[11px] font-bold font-space">
                <div className="flex items-center gap-1.5 text-[#FAFAFA]">
                  <Zap className="w-3.5 h-3.5 text-[#C8FF00] shrink-0" />
                  <span>DYNAMIC QRIS</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#00E5FF]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
                  <span>100% PRIVATE</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* 5-Card Featured AI Tools Row */}
        <div className="mt-8 sm:mt-10 flex md:grid md:grid-cols-5 gap-3.5 sm:gap-4 overflow-x-auto md:overflow-visible pb-3 md:pb-0 no-scrollbar snap-x relative z-20">
          {featuredTiles.map((tile, idx) => (
            <FeaturedHeroTile
              key={tile.title}
              title={tile.title}
              badge={tile.badge}
              product={tile.product}
              onSelect={onSelectProduct}
              index={idx}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
