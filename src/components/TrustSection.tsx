import React from 'react';
import { ShieldCheck, Zap, Award, Lock, Headphones, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { Reveal } from './ui/Reveal';

export const TrustSection: React.FC = () => {
  const { language } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const trustPillars = [
    {
      icon: ShieldCheck,
      title: pick({
        id: 'Legal & Private Accounts',
        en: 'Legal & Private Accounts',
        zh: '正版独享私有账号',
        ms: 'Akaun Sah & Peribadi',
      }),
      description: pick({
        id: '100% akun private legal dengan email eksklusif dan kontrol sandi penuh, bukan akun curian atau shared ilegal.',
        en: '100% legal private accounts with dedicated email & password control, never hacked or illegally shared.',
        zh: '100% 正版官方账号，独享邮箱与独立密码管理，绝非盗号或非法混用。',
        ms: '100% akaun sah peribadi dengan e-mel eksklusif & kata laluan sendiri.',
      }),
      badge: pick({ id: '100% Dedicated', en: '100% Dedicated', zh: '独享专有', ms: '100% Khusus' }),
    },
    {
      icon: Zap,
      title: pick({ id: 'Instant Delivery', en: 'Instant Delivery', zh: '极速自动交付', ms: 'Penghantaran Pantas' }),
      description: pick({
        id: 'Kredensial akun atau lisensi API langsung dikirim otomatis dalam 1-3 menit setelah pembayaran Dynamic QRIS terkonfirmasi.',
        en: 'Account credentials or API keys are automatically delivered in 1-3 minutes once Dynamic QRIS payment is verified.',
        zh: '付款完成后系统自动发货，1-3 分钟内即可收到账号凭证或 API 密钥。',
        ms: 'Akaun atau kunci API dihantar secara automatik dalam 1-3 minit selepas bayaran disahkan.',
      }),
      badge: pick({ id: '1-3 Menit', en: '1-3 Minutes', zh: '1-3 分钟', ms: '1-3 Minit' }),
    },
    {
      icon: Award,
      title: pick({ id: 'Full Warranty', en: 'Full Warranty', zh: '全周期售后质保', ms: 'Jaminan Penuh' }),
      description: pick({
        id: 'Garansi aktif selama durasi langganan. Pergantian akun instan atau perbaikan jika terjadi kendala teknis.',
        en: 'Guaranteed support for your entire active subscription. Instant account replacement if any technical issue arises.',
        zh: '订阅期内享受全周期售后保障，遇到技术问题直接极速换新或排查。',
        ms: 'Jaminan sepanjang tempoh langganan dengan penggantian pantas.',
      }),
      badge: pick({ id: 'Garansi Penuh', en: 'Full Replacement', zh: '保障护航', ms: 'Jaminan Penuh' }),
    },
    {
      icon: Lock,
      title: pick({ id: 'Dynamic QRIS EMVCo', en: 'Dynamic QRIS EMVCo', zh: '安全 Dynamic QRIS 支付', ms: 'Bayaran QRIS Selamat' }),
      description: pick({
        id: 'Standar Bank Indonesia (EMVCo) dengan kode nominal unik 3 digit otomatis terbaca di e-wallet saat scan.',
        en: 'Bank Indonesia standard (EMVCo) with automatic 3-digit unique code pre-filled by e-wallet scanners.',
        zh: '符合印尼央行标准，具备 3 位随机安全验证码，扫码自动填充精确金额。',
        ms: 'Piawaian Bank Indonesia dengan kod unik 3 digit automatik.',
      }),
      badge: pick({ id: 'EMVCo QRIS', en: 'EMVCo QRIS', zh: 'EMVCo QRIS', ms: 'EMVCo QRIS' }),
    },
    {
      icon: Headphones,
      title: pick({ id: '24/7 Customer Support', en: '24/7 Customer Support', zh: '24 小时客服在线', ms: 'Khidmat Pelanggan 24/7' }),
      description: pick({
        id: 'Tim support VeloAI siap membantu konsultasi produk, panduan login, hingga klaim garansi kapan saja.',
        en: 'The VeloAI support team is ready 24/7 for purchase guidance, setup help, and instant warranty claims.',
        zh: 'VeloAI 专业客服团队 24/7 实时响应咨询、登录配置与售后换新。',
        ms: 'Pasukan sokongan VeloAI sedia membantu anda 24/7.',
      }),
      badge: 'VELOAI CARE',
    },
  ];

  return (
    <section className="py-14 sm:py-20 bg-[#0B0D12] text-[#FAFAFA] relative overflow-hidden border-t-[3px] border-[#FAFAFA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <Reveal durationMs={1000} className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-[#0B0D12] bg-[#C8FF00] border-[2px] border-[#0B0D12] shadow-[3px_3px_0px_#000000] px-3.5 py-1 rounded-[2px] uppercase tracking-wider font-space">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0B0D12]" />
            {pick({
              id: 'STANDAR KUALITAS VELOAI',
              en: 'VELOAI QUALITY STANDARDS',
              zh: 'VELOAI 卓越服务标准',
              ms: 'PIAWAIAN KUALITI VELOAI',
            })}
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold uppercase tracking-tight mt-4 text-[#FAFAFA]">
            {pick({
              id: 'MENGAPA RIBUAN BUILDER MEMILIH VELOAI?',
              en: 'WHY THOUSANDS OF BUILDERS CHOOSE VELOAI',
              zh: '为何数千名开发者选择 VELOAI？',
              ms: 'MENGAPA RIBUAN PENGGUNA MEMILIH VELOAI?',
            })}
          </h2>
          <p className="text-xs sm:text-sm text-[#9CA3AF] mt-3 leading-relaxed">
            {pick({
              id: 'Infrastruktur marketplace AI dengan pengiriman instan, keamanan penuh, dan pembayaran Dynamic QRIS otomatis.',
              en: 'AI marketplace infrastructure engineered for instant delivery, full warranty, and automated Dynamic QRIS payments.',
              zh: '专注为您提供最高品质、安全可靠的数字账号与 AI 工具支持。',
              ms: 'Komitmen kami memberikan akaun digital & AI terbaik dengan jaminan keselamatan maksimum.',
            })}
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trustPillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <Reveal key={idx} delayMs={idx * 100} durationMs={1000} className="h-full">
                <div className="h-full neo-card p-6 hover:border-[#C8FF00] hover:shadow-[6px_6px_0px_#C8FF00] group">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="w-11 h-11 rounded-[2px] bg-[#0B0D12] border-[2.5px] border-[#C8FF00] text-[#C8FF00] flex items-center justify-center transition-colors group-hover:bg-[#C8FF00] group-hover:text-[#0B0D12]">
                      <Icon className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-[2px] bg-[#0B0D12] text-[#00E5FF] border-[1.5px] border-[#00E5FF]/60 font-space">
                      {pillar.badge}
                    </span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-extrabold uppercase text-[#FAFAFA] tracking-tight mb-2 group-hover:text-[#C8FF00] transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#9CA3AF] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
