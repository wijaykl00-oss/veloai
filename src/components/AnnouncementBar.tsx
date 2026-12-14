import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export const AnnouncementBar: React.FC = () => {
  const { language } = useLanguage();

  const itemsByLang = {
    id: [
      'VELOAI — THE AI MARKETPLACE',
      'GARANSI PENUH 100%',
      'PENGIRIMAN INSTAN 1-3 MENIT',
      'AKUN LEGAL & PRIVATE',
      'DYNAMIC QRIS OTOMATIS',
      'SUPPORT 24/7',
      'VELOAI — THE AI MARKETPLACE',
      'GARANSI PENUH 100%',
      'PENGIRIMAN INSTAN 1-3 MENIT',
      'AKUN LEGAL & PRIVATE',
    ],
    en: [
      'VELOAI — THE AI MARKETPLACE',
      '100% FULL WARRANTY',
      'INSTANT 1-3 MIN DELIVERY',
      'LEGAL & PRIVATE ACCOUNTS',
      'AUTOMATED DYNAMIC QRIS',
      '24/7 FAST SUPPORT',
      'VELOAI — THE AI MARKETPLACE',
      '100% FULL WARRANTY',
      'INSTANT 1-3 MIN DELIVERY',
      'LEGAL & PRIVATE ACCOUNTS',
    ],
    zh: [
      'VELOAI — THE AI MARKETPLACE',
      '100% 全额质保',
      '即时自动发货',
      '正版独享账号',
      '安全动态 QRIS 支付',
      '24/7 快速客服',
      'VELOAI — THE AI MARKETPLACE',
      '100% 全额质保',
      '即时自动发货',
      '正版独享账号',
    ],
    ms: [
      'VELOAI — THE AI MARKETPLACE',
      'JAMINAN PENUH 100%',
      'PENGHANTARAN SEGERA',
      'AKAUN SAH & PERIBADI',
      'DYNAMIC QRIS AUTOMATIK',
      'SOKONGAN PANTAS 24/7',
      'VELOAI — THE AI MARKETPLACE',
      'JAMINAN PENUH 100%',
      'PENGHANTARAN SEGERA',
      'AKAUN SAH & PERIBADI',
    ],
  };

  const items = itemsByLang[language] ?? itemsByLang.id;

  return (
    <div className="w-full bg-[#C8FF00] text-[#0B0D12] py-2.5 border-y-[3px] border-[#0B0D12] overflow-hidden relative select-none">
      <div className="flex items-center gap-6 sm:gap-8 whitespace-nowrap animate-marquee">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs font-extrabold tracking-[0.14em] uppercase font-space"
          >
            <span className="inline-block w-2 h-2 bg-[#0B0D12] rotate-45 flex-shrink-0" />
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
