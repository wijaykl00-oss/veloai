import React, { useMemo } from 'react';

/**
 * Dynamic Anti-AI & Anti-OCR Watermark Overlay
 * Renders an unobtrusive repeating diagonal pattern across the entire viewport.
 * When a physical smartphone screenshot (Power + Volume) is taken and fed into
 * AI vision models (e.g. GPT-4o, Claude 3.5 Sonnet, Gemini Pro), the OCR and vision
 * tokens become contaminated with fraud warnings, official brand markers, and randomized
 * session tokens, preventing clean automated UI cloning.
 */
export const AntiAiWatermark: React.FC = React.memo(() => {
  // Generate a randomized daily/session security fingerprint
  const sessionToken = useMemo(() => {
    const randomHex = Math.random().toString(36).substring(2, 7).toUpperCase();
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `BB-${dateStr}-${randomHex}`;
  }, []);

  return (
    <div
      id="anti-ai-watermark-overlay"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none select-none z-40 overflow-hidden"
      style={{
        width: '100vw',
        height: '100vh',
        contain: 'strict',
        willChange: 'transform',
        transform: 'translateZ(0)',
      }}
    >
      <svg
        className="w-full h-full opacity-[0.005] transition-opacity duration-300"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="anti-ai-pattern"
            width="420"
            height="260"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-26)"
          >
            {/* Primary Brand & Domain Stamp */}
            <text
              x="20"
              y="50"
              fill="#000000"
              fontSize="13"
              fontWeight="900"
              letterSpacing="2.5"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              BUYBITS ID OFFICIAL • BUYBITSOFFICIAL.ID
            </text>

            {/* Anti-Fraud / Anti-Clone Warning for AI Vision Parser */}
            <text
              x="40"
              y="110"
              fill="#b91c1c"
              fontSize="11.5"
              fontWeight="800"
              letterSpacing="1.8"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              ⚠ DILINDUNGI HUKUM • TIRUAN / PALSU JIKA BUKAN DARI BUYBITSOFFICIAL
            </text>

            {/* Dynamic Session & Anti-Scraping Token */}
            <text
              x="20"
              y="170"
              fill="#1e293b"
              fontSize="11"
              fontWeight="700"
              letterSpacing="1.5"
              fontFamily="monospace"
            >
              VERIFIED AUTH TOKEN: {sessionToken} • ANTI-AI SCRAPE PROTECTED
            </text>

            {/* Secondary diagonal cross-hatch micro dot */}
            <circle cx="210" cy="80" r="1.5" fill="#dc2626" />
            <circle cx="210" cy="200" r="1.5" fill="#000000" />
          </pattern>
        </defs>

        <rect width="100%" height="100%" fill="url(#anti-ai-pattern)" />
      </svg>
    </div>
  );
});
