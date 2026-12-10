import React from 'react';
import { ShieldCheck, Zap, Lock, HelpCircle, MessageCircle, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { Reveal } from './ui/Reveal';

export const AboutView: React.FC = () => {
  const { language, t } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const steps = [
    {
      num: '01',
      title: pick({
        id: 'Pilih Produk & Durasi',
        en: 'Select Product & Plan',
        zh: '选择产品与套餐',
        ms: 'Pilih Produk & Tempoh',
      }),
      desc: pick({
        id: 'Buka katalog, periksa deskripsi serta cakupan garansi, lalu klik Beli Sekarang atau tambahkan ke keranjang.',
        en: 'Browse the catalog, review plan details and warranty coverage, then click Buy Now or add to your cart.',
        zh: '浏览目录并查看套餐与质保说明，随后点击立即购买或加入购物车。',
        ms: 'Semak katalog dan butiran jaminan, kemudian klik Beli Sekarang atau tambah ke troli.',
      }),
    },
    {
      num: '02',
      title: pick({
        id: 'Selesaikan Pembayaran',
        en: 'Complete Payment',
        zh: '完成支付',
        ms: 'Selesaikan Pembayaran',
      }),
      desc: pick({
        id: 'Isi nama serta email penerima, pilih metode QRIS Dinamis atau USDT (BEP20), lalu bayar sesuai nominal tepat.',
        en: 'Enter your name and delivery email, choose Dynamic QRIS or USDT (BEP20), and pay the exact invoice amount.',
        zh: '填写姓名与收货邮箱，选择动态 QRIS 或 USDT (BEP20) 并按准确金额完成支付。',
        ms: 'Masukkan nama dan e-mel penerima, pilih QRIS Dinamik atau USDT (BEP20), dan bayar mengikut jumlah tepat.',
      }),
    },
    {
      num: '03',
      title: pick({
        id: 'Unggah Bukti & Pantau Status',
        en: 'Upload Proof & Track Order',
        zh: '上传凭证并追踪进度',
        ms: 'Muat Naik Bukti & Jejak Status',
      }),
      desc: pick({
        id: 'Unggah bukti transaksi pada tahap konfirmasi. Status verifikasi admin dapat dipantau langsung melalui menu Lacak Pesanan.',
        en: 'Upload your receipt at the confirmation step. You can monitor verification updates anytime via Track Order.',
        zh: '在确认步骤上传付款截图，随后可随时在订单查询中查看审核状态与通知。',
        ms: 'Muat naik resit di langkah pengesahan. Status pengesahan admin boleh dipantau melalui Jejak Pesanan.',
      }),
    },
  ];

  const faqsByLang = {
    id: [
      {
        q: 'Apakah akun yang tersedia bersifat private?',
        a: 'Ya, produk yang bertanda Private tidak dibagikan ke pembeli lain. Pastikan membaca deskripsi serta spesifikasi paket pada halaman detail produk sebelum checkout.',
      },
      {
        q: 'Bagaimana cara kerja rotasi Flash Sale 6 jam?',
        a: 'Setiap 6 jam berdasarkan waktu WIB, sebagian daftar produk promo di beranda berotasi secara otomatis. Seluruh produk promo aktif tetap dapat diakses melalui halaman Flash Sale.',
      },
      {
        q: 'Metode pembayaran apa saja yang didukung?',
        a: 'Saat ini tersedia pembayaran melalui Dynamic QRIS (mendukung bank dan e-wallet Indonesia serta Alipay+) dan USDT melalui jaringan BEP20 (BNB Smart Chain).',
      },
      {
        q: 'Bagaimana cara melacak status pesanan saya?',
        a: 'Klik ikon Lacak Pesanan di navigasi atas, lalu masukkan Nomor Invoice dan Email yang digunakan saat checkout untuk melihat status verifikasi admin terbaru.',
      },
      {
        q: 'Bagaimana jika akun mengalami kendala sebelum masa aktif berakhir?',
        a: 'Hubungi tim customer support melalui Telegram @buybitsofficial dengan menyertakan nomor invoice agar kami dapat membantu sesuai ketentuan garansi produk.',
      },
    ],
    en: [
      {
        q: 'Are accounts private and dedicated?',
        a: 'Yes, items marked Private are not shared with unrelated buyers. Please review each product description and specifications prior to checkout.',
      },
      {
        q: 'How does the 6-hour Flash Sale rotation work?',
        a: 'Every 6 hours (WIB), the featured promotional items on the homepage rotate automatically. All active Flash Sale offers remain accessible in the Flash Sale tab.',
      },
      {
        q: 'Which payment methods are supported?',
        a: 'We currently accept Dynamic QRIS (Indonesian banks, e-wallets, and Alipay+) as well as USDT over the BEP20 (BNB Smart Chain) network.',
      },
      {
        q: 'How do I track my order status?',
        a: 'Use the Track Order icon in the top navigation bar and enter your Invoice Number along with your checkout email to view live verification updates.',
      },
      {
        q: 'What if I experience an issue during the active period?',
        a: 'Reach out to our support team on Telegram @buybitsofficial with your invoice number for assistance under the product warranty terms.',
      },
    ],
    zh: [
      {
        q: '所售账号是否为独享账号？',
        a: '是的，标注独享的商品不会与其他无关买家共享。下单前请先查看商品详情页的具体说明与规格。',
      },
      {
        q: '每 6 小时轮换一次的限时闪购如何运作？',
        a: '首页精选闪购商品每 6 小时（WIB 时间）自动轮换一次，全部在售促销商品均可在限时闪购页面查看。',
      },
      {
        q: '支持哪些付款方式？',
        a: '目前支持动态 QRIS（支持印尼银行、电子钱包及 Alipay+）以及基于 BEP20 (BNB Smart Chain) 网络的 USDT 付款。',
      },
      {
        q: '如何查询订单状态？',
        a: '点击顶部导航栏中的订单查询图标，输入订单号与下单邮箱即可查看管理员审核状态与通知。',
      },
      {
        q: '有效期内遇到账号问题怎么办？',
        a: '请携带您的订单号通过官方 Telegram @buybitsofficial 联系客服，我们将按对应商品的质保条款为您处理。',
      },
    ],
    ms: [
      {
        q: 'Adakah akaun yang dijual bersifat peribadi?',
        a: 'Ya, produk bertanda Private tidak dikongsi dengan pembeli lain. Sila semak penerangan dan spesifikasi produk sebelum membuat pembayaran.',
      },
      {
        q: 'Bagaimanakah putaran Jualan Kilat 6 jam berfungsi?',
        a: 'Setiap 6 jam (waktu WIB), sebahagian senarai promosi di halaman utama bertukar secara automatik. Semua promosi aktif boleh dilihat di halaman Jualan Kilat.',
      },
      {
        q: 'Kaedah pembayaran apakah yang disokong?',
        a: 'Kami menyokong QRIS Dinamik (bank, e-dompet, dan Alipay+) serta USDT melalui rangkaian BEP20 (BNB Smart Chain).',
      },
      {
        q: 'Bagaimanakah cara menyemak status pesanan saya?',
        a: 'Klik ikon Jejak Pesanan pada navigasi atas dan masukkan Nombor Invois bersama e-mel pesanan anda untuk melihat status terkini.',
      },
      {
        q: 'Bagaimana jika berlaku masalah dalam tempoh aktif?',
        a: 'Hubungi sokongan pelanggan di Telegram @buybitsofficial berserta nombor invois anda untuk bantuan mengikut terma jaminan produk.',
      },
    ],
  };

  const faqs = faqsByLang[language] ?? faqsByLang.id;

  return (
    <div className="py-12 sm:py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Intro Header */}
      <Reveal immediate durationMs={740} className="max-w-2xl space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#747782]">
          <span className="w-5 h-[2px] bg-[#C94B50] rounded-full" />
          <span>{t('about.badge')}</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#171C2B] tracking-[-0.025em]">
          {pick({
            id: 'Tentang BuyBitsOfficial & Cara Pemesanan',
            en: 'About BuyBitsOfficial & How to Order',
            zh: '关于 BuyBitsOfficial 与购买流程',
            ms: 'Tentang BuyBitsOfficial & Cara Pemesanan',
          })}
        </h1>
        <p className="text-sm text-[#747782] leading-relaxed">
          {t('about.desc')}
        </p>
      </Reveal>

      {/* 3-Step How to Order */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {steps.map((s, idx) => (
          <Reveal
            key={s.num}
            immediate
            delayMs={80 + idx * 80}
            durationMs={740}
            className="bg-white rounded-2xl p-6 border border-[#E3DED5] space-y-3"
          >
            <span className="text-xs font-mono font-semibold text-[#C94B50]">{s.num}</span>
            <h3 className="font-display text-base font-semibold text-[#171C2B]">{s.title}</h3>
            <p className="text-xs sm:text-sm text-[#747782] leading-relaxed">{s.desc}</p>
          </Reveal>
        ))}
      </div>

      {/* Key Commitments */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Reveal delayMs={0} durationMs={720} className="bg-[#F6F4EF] rounded-2xl p-5 border border-[#E3DED5] space-y-2">
          <ShieldCheck className="w-5 h-5 text-[#4D896A]" />
          <h3 className="font-display text-sm font-semibold text-[#171C2B]">{t('about.card1_title')}</h3>
          <p className="text-xs text-[#747782] leading-relaxed">{t('about.card1_desc')}</p>
        </Reveal>
        <Reveal delayMs={75} durationMs={720} className="bg-[#F6F4EF] rounded-2xl p-5 border border-[#E3DED5] space-y-2">
          <Zap className="w-5 h-5 text-[#171C2B]" />
          <h3 className="font-display text-sm font-semibold text-[#171C2B]">{t('about.card2_title')}</h3>
          <p className="text-xs text-[#747782] leading-relaxed">{t('about.card2_desc')}</p>
        </Reveal>
        <Reveal delayMs={150} durationMs={720} className="bg-[#F6F4EF] rounded-2xl p-5 border border-[#E3DED5] space-y-2">
          <Lock className="w-5 h-5 text-[#C94B50]" />
          <h3 className="font-display text-sm font-semibold text-[#171C2B]">{t('about.card3_title')}</h3>
          <p className="text-xs text-[#747782] leading-relaxed">{t('about.card3_desc')}</p>
        </Reveal>
      </div>

      {/* FAQ Section */}
      <Reveal durationMs={760} className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E3DED5] space-y-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[#E3DED5]">
          <HelpCircle className="w-5 h-5 text-[#171C2B]" />
          <h2 className="font-display text-xl font-bold text-[#171C2B] tracking-[-0.02em]">
            {t('about.faq_title')}
          </h2>
        </div>

        <div className="divide-y divide-[#E3DED5]">
          {faqs.map((faq, i) => (
            <Reveal key={i} delayMs={i * 60} durationMs={680} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
              <h4 className="font-display text-sm font-semibold text-[#171C2B]">
                {faq.q}
              </h4>
              <p className="text-xs sm:text-sm text-[#747782] leading-relaxed">
                {faq.a}
              </p>
            </Reveal>
          ))}
        </div>
      </Reveal>

      {/* Deep Navy Support CTA */}
      <Reveal durationMs={760} className="bg-[#171C2B] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#6FB38E]">
            {pick({
              id: 'Layanan Pelanggan Resmi',
              en: 'Official Customer Support',
              zh: '官方客户支持',
              ms: 'Sokongan Pelanggan Rasmi',
            })}
          </span>
          <h3 className="font-display text-xl font-bold tracking-[-0.02em]">
            {pick({
              id: 'Butuh bantuan pesanan atau paket khusus?',
              en: 'Need help with an order or custom plan?',
              zh: '需要订单协助或定制方案？',
              ms: 'Perlukan bantuan pesanan atau pakej khas?',
            })}
          </h3>
          <p className="text-xs sm:text-sm text-white/70 max-w-lg">
            {pick({
              id: 'Hubungi tim BuyBitsOfficial melalui Telegram resmi untuk konsultasi produk maupun dukungan garansi.',
              en: 'Reach our team on official Telegram for product questions or warranty support.',
              zh: '欢迎通过官方 Telegram 联系 BuyBitsOfficial 团队获取产品咨询或售后支持。',
              ms: 'Hubungi pasukan BuyBitsOfficial melalui Telegram rasmi untuk pertanyaan produk atau bantuan jaminan.',
            })}
          </p>
        </div>

        <a
          href="https://t.me/buybitsofficial"
          target="_blank"
          rel="noreferrer"
          className="h-11 px-5 rounded-xl bg-white hover:bg-[#F6F4EF] text-[#171C2B] font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-4 h-4" />
          <span>@buybitsofficial</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#747782]" />
        </a>
      </Reveal>
    </div>
  );
};
