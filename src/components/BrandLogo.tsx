import React from 'react';
import { BrandType } from '../types';

interface BrandLogoProps {
  brand: BrandType;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  imageUrl?: string;
  alt?: string;
}

function renderImageLogo(
  src: string,
  alt: string,
  sizeClasses: string,
  className: string,
  containerClass: string,
  imgClass = 'w-full h-full object-cover'
) {
  return (
    <div
      className={`${sizeClasses} ${containerClass} overflow-hidden flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
    >
      <img src={src} alt={alt} decoding="async" className={imgClass} />
    </div>
  );
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  brand,
  className = '',
  size = 'md',
  imageUrl,
  alt,
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-11 h-11 rounded-xl',
    lg: 'w-14 h-14 rounded-2xl',
  }[size];

  if (imageUrl && imageUrl.trim()) {
    return renderImageLogo(
      imageUrl.trim(),
      alt || `${brand} Logo`,
      sizeClasses,
      className,
      'bg-white border border-neutral-200'
    );
  }

  switch (brand) {
    case 'claude':
      return renderImageLogo(
        '/logos/claude.png',
        'Claude AI Logo',
        sizeClasses,
        className,
        'bg-[#d97757]'
      );

    case 'google':
      return renderImageLogo(
        '/logos/gemini.png',
        'Gemini AI Logo',
        sizeClasses,
        className,
        'bg-white border border-neutral-200 p-1',
        'w-full h-full object-contain'
      );

    case 'chatgpt':
    case 'openai':
      return renderImageLogo(
        '/logos/gpt.png',
        'OpenAI ChatGPT Logo',
        sizeClasses,
        className,
        'bg-[#10A37F] border border-[#0b7a5e] p-1.5',
        'w-full h-full object-contain brightness-0 invert'
      );

    case 'kiro':
      return (
        <div
          className={`${sizeClasses} bg-[#7c3aed] flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* Kiro Cute Ghost Icon */}
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-3/5 h-3/5 text-white"
          >
            <path d="M12 2C8.13 2 5 5.13 5 9v11c0 .55.45 1 1 1 .28 0 .53-.11.71-.29L9 18.41l2.29 2.29c.39.39 1.02.39 1.41 0L15 18.41l2.29 2.29c.18.18.43.29.71.29.55 0 1-.45 1-1V9c0-3.87-3.13-7-7-7zm-3 8c-.83 0-1.5-.67-1.5-1.5S8.17 7 9 7s1.5.67 1.5 1.5S9.83 10 9 10zm6 0c-.83 0-1.5-.67-1.5-1.5S14.17 7 15 7s1.5.67 1.5 1.5S15.83 10 15 10z" />
          </svg>
        </div>
      );

    case 'cursor':
      return renderImageLogo(
        '/logos/cursor.png',
        'Cursor AI Logo',
        sizeClasses,
        className,
        'bg-[#0b1014]'
      );

    case 'qoder':
      return (
        <div
          className={`${sizeClasses} bg-[#0b1320] flex items-center justify-center shadow-sm flex-shrink-0 relative overflow-hidden ${className}`}
        >
          <div className="w-4 h-4 rounded-full border-2 border-emerald-400 flex items-center justify-center">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full opacity-60" />
        </div>
      );

    case 'leonardo':
      return (
        <div
          className={`${sizeClasses} bg-[#181528] border border-purple-900/40 flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* Leonardo Portrait Avatar Mask */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-3/5 h-3/5 text-amber-200"
          >
            <circle cx="12" cy="8" r="5" />
            <path d="M20 21a8 8 0 1 0-16 0" />
            <path d="M12 13v3" />
            <path d="M9 18h6" />
          </svg>
        </div>
      );

    case 'deepseek':
      return (
        <div
          className={`${sizeClasses} bg-[#3b82f6] flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* DeepSeek Whale / Wave */}
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-3/5 h-3/5 text-white"
          >
            <path d="M12 3C7.03 3 3 7.03 3 12c0 3.86 2.45 7.15 5.92 8.39.51.09.7-.22.7-.49 0-.24-.01-.88-.01-1.72-2.39.52-2.89-1.15-2.89-1.15-.39-.99-.95-1.25-.95-1.25-.78-.53.06-.52.06-.52.86.06 1.31.88 1.31.88.77 1.32 2.01.94 2.5.72.08-.56.3-.94.55-1.16-1.91-.22-3.92-.95-3.92-4.24 0-.94.34-1.7 89-2.3-.09-.22-.39-1.09.08-2.27 0 0 .72-.23 2.36.88.68-.19 1.42-.29 2.15-.29.73 0 1.47.1 2.15.29 1.64-1.11 2.36-.88 2.36-.88.47 1.18.17 2.05.08 2.27.55.6 89 1.36.89 2.3 0 3.3-2.01 4.02-3.93 4.24.31.27.59.8.59 1.61 0 1.16-.01 2.1-.01 2.38 0 .27.19.59.71.49C18.55 19.15 21 15.86 21 12c0-4.97-4.03-9-9-9z" />
          </svg>
        </div>
      );

    case 'higgsfield':
      return renderImageLogo(
        '/logos/higgsfield.png',
        'Higgsfield AI Logo',
        sizeClasses,
        className,
        'bg-[#d3ff00]'
      );

    case 'netflix':
      return (
        <div
          className={`${sizeClasses} bg-[#141414] border border-red-900/30 flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* Netflix Red N */}
          <span className="text-[#E50914] font-black text-base sm:text-lg tracking-tighter leading-none font-display">
            N
          </span>
        </div>
      );

    case 'capcut':
      return (
        <div
          className={`${sizeClasses} bg-[#0b0e14] border border-cyan-800/40 flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* Capcut Ribbon Logo */}
          <svg viewBox="0 0 24 24" fill="none" className="w-3/5 h-3/5 text-white">
            <path
              d="M4 7.5L12 12L20 7.5M4 16.5L12 12L20 16.5"
              stroke="#00E5FF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );

    case 'spotify':
      return (
        <div
          className={`${sizeClasses} bg-[#121212] border border-emerald-900/30 flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* Spotify Green Icon */}
          <svg viewBox="0 0 24 24" fill="#1DB954" className="w-3/5 h-3/5">
            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.48.66.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
          </svg>
        </div>
      );

    case 'wetv':
      return (
        <div
          className={`${sizeClasses} bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          <span className="text-white font-black text-[11px] tracking-tight">
            WeTV
          </span>
        </div>
      );

    case 'instagram':
      return (
        <div
          className={`${sizeClasses} bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* Instagram Camera Logo */}
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3/5 h-3/5">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
          </svg>
        </div>
      );

    case 'tiktok':
      return (
        <div
          className={`${sizeClasses} bg-[#010101] border border-neutral-800 flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* TikTok Musical Note */}
          <svg viewBox="0 0 24 24" fill="none" className="w-3/5 h-3/5">
            <path
              d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 0 1-2.892 2.896 2.896 2.896 0 0 1-2.897-2.896 2.896 2.896 0 0 1 2.897-2.896c.394 0 .768.081 1.109.227V9.457a6.34 6.34 0 0 0-1.109-.098 6.346 6.346 0 0 0-6.34 6.346 6.346 6.346 0 0 0 6.34 6.347 6.346 6.346 0 0 0 6.34-6.347V8.761a8.196 8.196 0 0 0 4.767 1.503V6.82a4.78 4.78 0 0 1-1-.134z"
              fill="#25F4EE"
            />
            <path
              d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-1v13.672a2.896 2.896 0 0 1-2.892 2.896 2.896 2.896 0 0 1-2.897-2.896 2.896 2.896 0 0 1 2.897-2.896c.394 0 .768.081 1.109.227V9.457a6.34 6.34 0 0 0-1.109-.098 6.346 6.346 0 0 0-6.34 6.346 6.346 6.346 0 0 0 6.34 6.347 6.346 6.346 0 0 0 6.34-6.347V8.761a8.196 8.196 0 0 0 4.767 1.503V6.82a4.78 4.78 0 0 1-1-.134z"
              fill="#FE2C55"
              className="opacity-80"
            />
          </svg>
        </div>
      );

    case 'gmail':
      return (
        <div
          className={`${sizeClasses} bg-white border border-neutral-200 flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* Gmail Envelope Icon */}
          <svg viewBox="0 0 24 24" className="w-3/5 h-3/5">
            <path fill="#4285F4" d="M22 6c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v12c0 .55.45 1 1 1h18c.55 0 1-.45 1-1V6z" opacity="0.1"/>
            <path fill="#EA4335" d="M20 18h-2V9.5L12 14.5 6 9.5V18H4V6h1.5L12 11.5 18.5 6H20v12z"/>
          </svg>
        </div>
      );

    case 'youtube':
      return (
        <div
          className={`${sizeClasses} bg-[#ff0000] flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          {/* YouTube Play Icon */}
          <svg viewBox="0 0 24 24" fill="white" className="w-3/5 h-3/5">
            <path d="M10 15l5.19-3L10 9v6m11.56-7.83c.13.47.22 1.1.28 1.9.07.8.1 1.49.1 2.09L22 12c0 2.19-.16 3.8-.44 4.83-.25.9-.83 1.48-1.73 1.73-.47.13-1.33.22-2.65.28-1.3.07-2.49.1-3.59.1L12 19c-4.19 0-6.8-.16-7.83-.44-.9-.25-1.48-.83-1.73-1.73-.13-.47-.22-1.1-.28-1.9-.07-.8-.1-1.49-.1-2.09L2 12c0-2.19.16-3.8.44-4.83.25-.9.83-1.48 1.73-1.73.47-.13 1.33-.22 2.65-.28 1.3-.07 2.49-.1 3.59-.1L12 5c4.19 0 6.8.16 7.83.44.9.25 1.48.83 1.73 1.73z" />
          </svg>
        </div>
      );

    case 'apple':
      return (
        <div
          className={`${sizeClasses} bg-[#3693f3] flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          <span className="text-white font-black text-[11px] tracking-tight">
            iCloud
          </span>
        </div>
      );

    case 'viu':
      return (
        <div
          className={`${sizeClasses} bg-[#f5a623] flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          <span className="text-black font-black text-xs tracking-tight">
            VIU
          </span>
        </div>
      );

    case 'amazon':
      return (
        <div
          className={`${sizeClasses} bg-[#00a8e1] flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          <span className="text-white font-black text-[10px] tracking-tight">
            PRIME
          </span>
        </div>
      );

    case 'alight':
      return (
        <div
          className={`${sizeClasses} bg-[#1f9c70] flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          <span className="text-white font-black text-[11px] tracking-tight">
            AM
          </span>
        </div>
      );

    default:
      return (
        <div
          className={`${sizeClasses} bg-neutral-900 flex items-center justify-center shadow-sm flex-shrink-0 ${className}`}
        >
          <span className="text-white font-bold text-sm">AI</span>
        </div>
      );
  }
};
