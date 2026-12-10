import React from 'react';

interface BrandMarkProps {
  className?: string;
  inverted?: boolean;
}

/**
 * Original BuyBitsOfficial geometric emblem:
 * Precision 2x2 modular grid representing curated digital bits & AI tools.
 * Deep Navy (#171C2B) structure with a single Muted Red (#C94B50) focal bit.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'w-8 h-8',
  inverted = false,
}) => {
  return (
    <div
      className={`${className} rounded-[10px] flex items-center justify-center flex-shrink-0 ${
        inverted
          ? 'bg-white/10 border border-white/15'
          : 'bg-[#171C2B] border border-[#171C2B]'
      }`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-[58%] h-[58%]"
      >
        <rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="#FFFFFF" />
        <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="#C94B50" />
        <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="#FFFFFF" fillOpacity="0.6" />
        <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="#FFFFFF" />
      </svg>
    </div>
  );
};
