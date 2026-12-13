import React, { useState, useCallback, useMemo } from 'react';
import { Product } from '../types';

export type HeroShowcaseEmblem = 'gpt' | 'cursor' | 'higgsfield' | 'gemini' | 'claude';

export interface ZeroGravityHeroCardData {
  title: string;
  badge: string;
  isRed: boolean;
  product?: Product;
  boySprite: string;
  cardIndex: number;
  floatDuration: number;
  emblemType: HeroShowcaseEmblem;
}

interface ZeroGravityHeroCardProps {
  card: ZeroGravityHeroCardData;
  onClick?: () => void;
}

interface BubbleConfig {
  id: number;
  size: number;
  left: number;
  duration: number;
  delay: number;
}

function renderFooterIcon(emblem: HeroShowcaseEmblem) {
  switch (emblem) {
    case 'gpt':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFFDF8] flex-shrink-0">
          <path d="M19.34 9.5a5.5 5.5 0 0 0-.49-3.9 5.57 5.57 0 0 0-4.9-2.76 5.8 5.8 0 0 0-2.31.48 5.53 5.53 0 0 0-4.3-2.18 5.6 5.6 0 0 0-5.32 3.86 5.52 5.52 0 0 0 .91 5.48 5.5 5.5 0 0 0-.49 3.9 5.57 5.57 0 0 0 4.9 2.76c.79 0 1.57-.16 2.31-.48a5.53 5.53 0 0 0 4.3 2.18 5.6 5.6 0 0 0 5.32-3.86 5.52 5.52 0 0 0-.91-5.48Z" />
        </svg>
      );
    case 'cursor':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#F28C28" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0">
          <path d="m21 16-9 5-9-5V8l9-5 9 5v8Z" />
          <path d="m3 8 9 5 9-5" />
          <path d="M12 13v8" />
        </svg>
      );
    case 'higgsfield':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#D3FF00" strokeWidth="2.6" strokeLinecap="round" className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0">
          <path d="M4 14c2-4 4-6 7-6s5 5 7 5c2 0 3-1 3-3" />
          <path d="M4 17c3 0 5-3 8-3s4 4 8 2" />
        </svg>
      );
    case 'gemini':
      return (
        <svg viewBox="0 0 24 24" fill="#60A5FA" className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0">
          <path d="M12 2C12 7.52 7.52 12 2 12C7.52 12 12 16.48 12 22C12 16.48 16.48 12 22 12C16.48 12 12 7.52 12 2Z" />
        </svg>
      );
    case 'claude':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#F28C28" strokeWidth="2.8" strokeLinecap="round" className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0">
          <line x1="12" y1="2" x2="12" y2="22" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
          <line x1="19.07" y1="4.93" x2="4.93" y2="19.07" />
        </svg>
      );
  }
}

export const ZeroGravityHeroCard: React.FC<ZeroGravityHeroCardProps> = React.memo(({ card }) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
  }, []);

  const bubbles: BubbleConfig[] = useMemo(() => {
    const idx = card.cardIndex;
    return [
      {
        id: 1,
        size: 12 + (idx * 3) % 6,
        left: 14 + (idx * 17) % 28,
        duration: 5.0 + idx * 0.4,
        delay: -1.2 * idx,
      },
      {
        id: 2,
        size: 9 + (idx * 2) % 5,
        left: 58 + (idx * 13) % 28,
        duration: 4.1 + idx * 0.3,
        delay: -2.1 * idx,
      },
      {
        id: 3,
        size: 15 + (idx * 4) % 7,
        left: 34 + (idx * 19) % 30,
        duration: 5.8 + idx * 0.45,
        delay: -0.8 * idx,
      },
    ];
  }, [card.cardIndex]);

  // Refined alternating Brand Red vs Midnight Navy premium showcase cards
  const bgClasses = card.isRed
    ? 'bg-gradient-to-b from-[#DC4545] to-[#B93535] text-white border border-white/20 shadow-[0_10px_24px_-12px_rgba(220,69,69,0.5)] hover:shadow-[0_18px_32px_-12px_rgba(220,69,69,0.55)]'
    : 'bg-gradient-to-b from-[#252D40] to-[#111827] text-white border border-white/12 shadow-[0_10px_24px_-12px_rgba(17,24,39,0.55)] hover:shadow-[0_18px_32px_-12px_rgba(17,24,39,0.65)]';

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`${bgClasses} min-w-[158px] xs:min-w-[170px] sm:min-w-[186px] md:min-w-0 snap-center rounded-2xl p-2.5 sm:p-3 aspect-[4/5] flex flex-col items-center justify-between text-center cursor-default transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 relative flex-shrink-0 md:flex-shrink overflow-hidden group select-none`}
    >
      {/* Subtle Konoha Swirl Watermark & Soft Radial Chakra Aura */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: isHovered ? 0.92 : 0.55,
            background: card.isRed
              ? 'radial-gradient(circle at 50% 44%, rgba(255,180,90,0.24) 0%, rgba(217,37,42,0) 68%)'
              : 'radial-gradient(circle at 50% 44%, rgba(242,140,40,0.2) 0%, rgba(16,19,33,0) 68%)',
          }}
        />

        {/* Top-Right Konoha Spiral Mark */}
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className={`w-28 h-28 absolute -top-4 -right-4 ${
            card.isRed ? 'text-[#7F1115]/45' : 'text-white/[0.06]'
          }`}
        >
          <path
            d="M60 60m-42 0a42 42 0 1 0 84 0a32 32 0 1 0 -64 0a22 22 0 1 0 44 0a12 12 0 1 0 -24 0"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Zero-Gravity Bubbles & Crisp Sparkle Accents */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
        {bubbles.map((b) => (
          <img
            key={b.id}
            src="/hero-cards/bubble.svg"
            alt=""
            decoding="async"
            style={{
              position: 'absolute',
              width: `${b.size}px`,
              height: `${b.size}px`,
              left: `${b.left}%`,
              bottom: '-25px',
              animationDuration: `${b.duration}s`,
              animationDelay: `${b.delay}s`,
            }}
            className="zg-bubble select-none opacity-60"
          />
        ))}

        {/* Gold / White Twinkling Stars */}
        <div
          className={`absolute transition-all duration-200 ${
            isHovered ? 'opacity-100 scale-110' : 'opacity-70'
          }`}
          style={{
            top: `${10 + (card.cardIndex * 5) % 14}%`,
            right: `${11 + (card.cardIndex * 7) % 16}%`,
          }}
        >
          <svg
            viewBox="0 0 24 24"
            className={`w-3 h-3 ${card.isRed ? 'fill-[#FFE099]' : 'fill-[#F28C28]'}`}
          >
            <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
          </svg>
        </div>

        <div
          className="absolute opacity-55"
          style={{
            bottom: '22%',
            left: `${10 + (card.cardIndex * 6) % 14}%`,
          }}
        >
          <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 fill-[#FFFDF8]">
            <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
          </svg>
        </div>
      </div>

      {/* Dominant Enlarged Chibi Naruto Physically Gripping the AI Logo */}
      <div className="w-full flex-1 flex items-center justify-center relative z-20 pointer-events-none min-h-0">
        <div
          style={{ animationDuration: `${card.floatDuration}s` }}
          className="zg-boy w-full h-full flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.06]"
        >
          <img
            src={card.boySprite}
            alt={`Naruto Uzumaki holding ${card.title}`}
            decoding="async"
            className="w-[95%] h-[95%] max-h-[155px] xs:max-h-[172px] sm:max-h-[205px] md:max-h-[168px] lg:max-h-[205px] xl:max-h-[225px] object-contain filter drop-shadow-[0_6px_8px_rgba(0,0,0,0.34)] transition-all duration-200 group-hover:drop-shadow-[0_0_16px_rgba(255,205,110,0.45)] select-none"
          />
        </div>
      </div>

      {/* Bottom Product Icon + Clean Uppercase Label */}
      <div className="w-full pt-1 relative z-30 pointer-events-none flex items-center justify-center gap-1.5">
        {renderFooterIcon(card.emblemType)}
        <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase font-space truncate text-[#FFFDF8]">
          {card.title}
        </span>
      </div>
    </div>
  );
});
