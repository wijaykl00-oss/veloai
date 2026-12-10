import React from 'react';
import {
  ShieldCheck,
  Zap,
  Lock,
  Award,
  HelpCircle,
  MessageCircle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { Reveal } from './ui/Reveal';

export const AboutView: React.FC = () => {
  const { language, t } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const faqsByLang = {
    id: [
      {
        q: 'Apakah akun yang dijual disini resmi dan legal?',
        a: 'Ya, 100% legal dan resmi. Semua akun didaftarkan melalui pembayaran internasional legal tanpa metode ilegal (carding/crack). Privasi terjamin dan tidak dibagi dengan orang lain (Private • No Sharing).',
      },
      {
        q: 'Bagaimana cara kerja Flash Sale 80% yang berotasi 6 jam?',
        a: 'Katalog Flash Sale kami memiliki 20 produk aktif. Setiap 6 jam, sistem secara otomatis merotasi 3 dari 6 produk yang tampil di homepage dengan produk lain dari daftar. Semua 20 produk tetap dapat dilihat di halaman Flash Sale. Rotasi bersifat global dan sinkron untuk semua pengunjung berdasarkan jam WIB.',
      },
      {
        q: 'Bagaimana proses pembayaran QRIS otomatis?',
        a: 'Sistem kami mengkonversi nominal USD ke Rupiah secara realtime dengan kurs terupdate. Anda akan mendapatkan kode unik 3 digit agar mutasi pembayaran dapat diverifikasi otomatis dalam 1-5 detik tanpa perlu konfirmasi manual.',
      },
      {
        q: 'Bagaimana jika akun terkena kendala sebelum masa aktif habis?',
        a: 'Kami memberikan Full Warranty 100%. Jika terjadi kendala login atau limit sebelum masa langganan habis, kami akan mengganti akun baru secara instan melalui customer service WhatsApp & Telegram 24/7 kami.',
      },
      {
        q: 'Bagaimana cara memberikan ulasan atau review produk?',
        a: 'Untuk menjaga keaslian ulasan, setiap pengguna wajib masuk/login terlebih dahulu. Setelah login, Anda dapat memberikan rating bintang dan ulasan yang langsung ditandai dengan lencana Verified Buyer.',
      },
    ],
    en: [
      {
        q: 'Are the accounts sold here official and legal?',
        a: 'Yes, 100% legal and official. All subscriptions are registered through verified international payment methods without carding or cracks. Privacy is guaranteed (Private • No Sharing).',
      },
      {
        q: 'How does the 12-hour 80% rotating Flash Sale work?',
        a: 'Our catalog features 64 premium tools. Every 12 hours, products are rotated automatically with an 80% special discount. Batch 1 and Batch 2 switch live in realtime.',
      },
      {
        q: 'How does automated payment work?',
        a: 'Our platform converts USD to IDR with realtime live rates. You receive a unique 3-digit verification code so payment confirmation is processed automatically within seconds.',
      },
      {
        q: 'What if an account encounters issues before the subscription ends?',
        a: 'We provide a 100% Full Replacement Warranty. If any login or subscription issue occurs during the active period, we replace it promptly via 24/7 support.',
      },
      {
        q: 'How do I leave a review or rating?',
        a: 'To guarantee review authenticity, users must sign in. Once signed in, you can leave star ratings and comments labeled with a Verified Buyer badge.',
      },
    ],
    zh: [
      {
        q: '这里出售的账号都是官方正版合法的吗？',
        a: '是的，100% 官方正版合法。所有订阅均通过正规国际支付渠道开通，绝不使用黑卡或破解手段，保障隐私与独享（Private • No Sharing）。',
      },
      {
        q: '每 12 小时轮换一次的 2折 (立减 80%) 限时闪购是如何运作的？',
        a: '我们的目录包含 64 款精选数字产品。每 12 小时系统会自动轮换商品批次，提供高达 80% 的专属折扣，第一批与第二批实时切换。',
      },
      {
        q: '自动付款是如何处理的？',
        a: '系统支持实时汇率自动换算，并生成唯一核验码，付款后 1-5 秒内即可自动完成确认，无需人工等待。',
      },
      {
        q: '如果账号在有效期内出现问题怎么办？',
        a: '我们提供 100% 全额换新质保。如果在有效期内遇到任何登录或账号异常问题，我们的 24/7 WhatsApp 与 Telegram 客服将立即为您免费更换新账号。',
      },
      {
        q: '如何对商品发表评价或评分？',
        a: '为确保评价真实可信，用户需先登录账号。登录后即可发表星级评分与使用评价，并显示“已验证买家”徽章。',
      },
    ],
    ms: [
      {
        q: 'Adakah akaun yang dijual di sini rasmi dan sah?',
        a: 'Ya, 100% sah dan rasmi. Semua langganan didaftarkan melalui kaedah pembayaran antarabangsa yang sah tanpa cara menyalahi undang-undang. Privasi dijamin (Peribadi • Tiada Kongsi).',
      },
      {
        q: 'Bagaimanakah Jualan Kilat diskaun 80% setiap 12 jam berfungsi?',
        a: 'Katalog kami mempunyai 64 produk premium. Setiap 12 jam, sistem secara automatik menukar kumpulan produk untuk diskaun khas 80% secara langsung.',
      },
      {
        q: 'Bagaimanakah proses pembayaran automatik berfungsi?',
        a: 'Sistem kami menukar USD ke IDR mengikut kadar semasa secara langsung dan mengesahkan pembayaran secara automatik dalam 1-5 saat.',
      },
      {
        q: 'Bagaimana jika akaun menghadapi masalah sebelum tempoh tamat?',
        a: 'Kami menyediakan Jaminan Penggantian Penuh 100%. Jika berlaku sebarang masalah log masuk sepanjang tempoh aktif, kami akan menggantikan akaun baharu dengan segera melalui sokongan 24/7.',
      },
      {
        q: 'Bagaimanakah cara untuk memberikan ulasan produk?',
        a: 'Untuk menjaga keaslian ulasan, pengguna perlu log masuk terlebih dahulu. Selepas log masuk, anda boleh memberikan penarafan bintang dan ulasan dengan lencana Pembeli Disahkan.',
      },
    ],
  };

  const faqs = faqsByLang[language] ?? faqsByLang.id;

  return (
    <div className="py-8 sm:py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Hero Header */}
      <Reveal immediate durationMs={720} className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF8] border-2 border-[#171717] text-[#101321] text-xs font-black uppercase tracking-wider font-space shadow-[3px_3px_0px_#171717]">
          <ShieldCheck className="w-4 h-4 text-[#F28C28]" />
          <span>{t('about.badge')}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-[#101321] uppercase tracking-tight font-display">
          {t('about.title')}
        </h1>
        <p className="text-xs sm:text-sm text-[#171717]/75 max-w-2xl mx-auto leading-relaxed font-medium">
          {t('about.desc')}
        </p>
      </Reveal>

      {/* Guarantees Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Reveal immediate delayMs={60} durationMs={720} className="bg-[#FFFDF8] rounded-2xl p-6 border-2 border-[#171717] shadow-[4px_4px_0px_#171717] card-hover-smooth space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#83B88A]/25 border-2 border-[#171717] text-[#1F6B35] flex items-center justify-center shadow-[2px_2px_0px_#171717]">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-[#101321] uppercase font-display">
            {t('about.card1_title')}
          </h3>
          <p className="text-xs text-[#171717]/75 leading-relaxed font-medium">
            {t('about.card1_desc')}
          </p>
        </Reveal>

        <Reveal immediate delayMs={130} durationMs={720} className="bg-[#FFFDF8] rounded-2xl p-6 border-2 border-[#171717] shadow-[4px_4px_0px_#171717] card-hover-smooth space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#F28C28] border-2 border-[#171717] text-white flex items-center justify-center shadow-[2px_2px_0px_#171717]">
            <Zap className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-[#101321] uppercase font-display">
            {t('about.card2_title')}
          </h3>
          <p className="text-xs text-[#171717]/75 leading-relaxed font-medium">
            {t('about.card2_desc')}
          </p>
        </Reveal>

        <Reveal immediate delayMs={200} durationMs={720} className="bg-[#FFFDF8] rounded-2xl p-6 border-2 border-[#171717] shadow-[4px_4px_0px_#171717] card-hover-smooth space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#101321] border-2 border-[#171717] text-white flex items-center justify-center shadow-[2px_2px_0px_#D9252A]">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-[#101321] uppercase font-display">
            {t('about.card3_title')}
          </h3>
          <p className="text-xs text-[#171717]/75 leading-relaxed font-medium">
            {t('about.card3_desc')}
          </p>
        </Reveal>
      </div>

      {/* FAQ Accordion Section */}
      <Reveal durationMs={740} className="bg-[#FFFDF8] rounded-2xl p-6 sm:p-8 border-2 border-[#171717] shadow-[6px_6px_0px_#171717] space-y-6">
        <div className="flex items-center gap-2 pb-4 border-b-2 border-[#171717]">
          <HelpCircle className="w-5 h-5 text-[#F28C28]" />
          <h2 className="text-xl font-black text-[#101321] uppercase tracking-tight font-display">
            {t('about.faq_title')}
          </h2>
        </div>

        <div className="divide-y-2 divide-[#171717]/10 space-y-4">
          {faqs.map((faq, i) => (
            <div key={i} className="pt-4 first:pt-0 space-y-1.5">
              <h4 className="text-xs sm:text-sm font-black text-[#101321] font-space flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#F28C28] shrink-0" />
                {faq.q}
              </h4>
              <p className="text-xs text-[#171717]/75 leading-relaxed pl-4 font-medium">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </Reveal>

      {/* Customer Support CTA Card */}
      <Reveal durationMs={740} className="bg-[#101321] text-[#FFFDF8] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 border-2 border-[#171717] shadow-[6px_6px_0px_#F28C28]">
        <div className="space-y-1 text-center sm:text-left">
          <span className="text-[10px] font-black text-[#83B88A] uppercase tracking-wider font-space bg-[#83B88A]/15 px-2.5 py-0.5 rounded border border-[#83B88A]/40">
            {pick({
              id: 'Layanan Pelanggan 24/7',
              en: '24/7 Customer Support',
              zh: '24/7 客户支持',
              ms: 'Perkhidmatan Pelanggan 24/7',
            })}
          </span>
          <h3 className="text-xl font-black uppercase font-display mt-1">
            {pick({
              id: 'Butuh Bantuan atau Akun Khusus Enterprise?',
              en: 'Need Help or Custom Enterprise Subscriptions?',
              zh: '需要帮助或定制企业级订阅账号？',
              ms: 'Perlukan Bantuan atau Akaun Khas Enterprise?',
            })}
          </h3>
          <p className="text-xs text-[#FFFDF8]/75 max-w-md">
            {pick({
              id: 'Hubungi admin customer support kami melalui Telegram untuk konsultasi cepat.',
              en: 'Contact our Telegram admin support for quick assistance.',
              zh: '通过 Telegram 联系我们的客服管理员以获取快速咨询与支持。',
              ms: 'Hubungi admin sokongan pelanggan kami melalui Telegram untuk perundingan pantas.',
            })}
          </p>
        </div>

        <a
          href="https://t.me/buybitsofficial"
          target="_blank"
          rel="noreferrer"
          className="px-6 py-3 rounded-xl bg-[#2AABEE] hover:bg-[#229ED9] text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 border-2 border-[#171717] shadow-[4px_4px_0px_#171717] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all whitespace-nowrap cursor-pointer font-space"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Telegram: @buybitsofficial</span>
        </a>
      </Reveal>
    </div>
  );
};
