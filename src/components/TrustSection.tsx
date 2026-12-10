import React from 'react';
import { ShieldCheck, Zap, CheckCircle2, Headphones } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { Reveal } from './ui/Reveal';

export const TrustSection: React.FC = () => {
  const { language } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const pillars = [
    {
      icon: ShieldCheck,
      title: pick({
        id: 'Legalitas & Keamanan Produk',
        en: 'Legitimate & Private Access',
        zh: '合规与账号安全',
        ms: 'Kesahihan & Keselamatan Produk',
      }),
      description: pick({
        id: 'Akun private yang dikelola secara transparan tanpa berbagi akses dengan pembeli lain sesuai spesifikasi tiap produk.',
        en: 'Private accounts provisioned transparently without sharing credentials across unrelated buyers, matching each product specification.',
        zh: '按照各商品规格透明提供独享账号访问权限，不与其他无关买家共享凭证。',
        ms: 'Akaun peribadi disediakan secara telus tanpa berkongsi akses dengan pembeli lain mengikut spesifikasi produk.',
      }),
    },
    {
      icon: Zap,
      title: pick({
        id: 'Pengiriman Terstruktur',
        en: 'Streamlined Fulfillment',
        zh: '规范高效的交付流程',
        ms: 'Penghantaran Teratur',
      }),
      description: pick({
        id: 'Pesanan segera diproses setelah pembayaran diverifikasi dan statusnya selalu dapat dipantau melalui fitur Lacak Pesanan.',
        en: 'Orders are processed promptly after payment verification, with transparent status updates visible anytime in Order Tracking.',
        zh: '付款核验后即刻处理订单，您可随时通过订单查询功能追踪最新进度。',
        ms: 'Pesanan diproses segera selepas pengesahan pembayaran dan statusnya boleh dipantau melalui Jejak Pesanan.',
      }),
    },
    {
      icon: CheckCircle2,
      title: pick({
        id: 'Garansi Sesuai Ketentuan',
        en: 'Product-Specific Warranty',
        zh: '按商品条款提供质保',
        ms: 'Jaminan Mengikut Terma',
      }),
      description: pick({
        id: 'Setiap produk dilengkapi informasi masa aktif dan cakupan garansi yang jelas agar Anda mengetahui hak layanan sejak awal.',
        en: 'Every listing clearly states its active duration and warranty coverage so you know your protection terms before checkout.',
        zh: '每款商品均清晰标注有效期与质保范围，下单前即可明确服务保障条款。',
        ms: 'Setiap produk memaparkan tempoh aktif dan liputan jaminan dengan jelas sebelum pembayaran.',
      }),
    },
    {
      icon: Headphones,
      title: pick({
        id: 'Customer Support',
        en: 'Responsive Support',
        zh: '专属客户支持',
        ms: 'Sokongan Pelanggan',
      }),
      description: pick({
        id: 'Tim support siap membantu pertanyaan seputar produk, panduan penggunaan, hingga kendala akun melalui Telegram @buybitsofficial.',
        en: 'Our team assists with product inquiries, onboarding guidance, and account troubleshooting via Telegram @buybitsofficial.',
        zh: '通过官方 Telegram @buybitsofficial 提供产品咨询、登录指引与售后协助。',
        ms: 'Pasukan sokongan sedia membantu pertanyaan produk, panduan log masuk dan bantuan akaun melalui Telegram @buybitsofficial.',
      }),
    },
  ];

  return (
    <section className="py-16 sm:py-20 bg-white border-t border-[#E3DED5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal durationMs={720} className="max-w-2xl mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#747782] mb-2.5">
            <span className="w-5 h-[2px] bg-[#C94B50] rounded-full" />
            <span>
              {pick({
                id: 'Standar Layanan BuyBitsOfficial',
                en: 'Why BuyBitsOfficial',
                zh: 'BuyBitsOfficial 服务标准',
                ms: 'Standard Perkhidmatan BuyBitsOfficial',
              })}
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#171C2B] tracking-[-0.02em]">
            {pick({
              id: 'Dirancang untuk Transaksi Digital yang Tenang dan Jelas',
              en: 'Built for Clear, Dependable Digital Purchases',
              zh: '为安心、透明的数字产品交易而构建',
              ms: 'Direka untuk Transaksi Digital yang Jelas dan Teratur',
            })}
          </h2>
        </Reveal>

        {/* 4 Minimalist Architectural Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <Reveal
                key={idx}
                delayMs={idx * 75}
                durationMs={740}
                className="pt-5 border-t border-[#E3DED5] space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F6F4EF] border border-[#E3DED5] text-[#171C2B] flex items-center justify-center">
                  <Icon className="w-5 h-5 stroke-[1.75]" />
                </div>
                <h3 className="font-display text-base font-semibold text-[#171C2B]">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-[13.5px] text-[#747782] leading-relaxed">
                  {pillar.description}
                </p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
