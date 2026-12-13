export type Language = 'id' | 'en' | 'zh' | 'ms';

export interface Translations {
  [key: string]: {
    id: string;
    en: string;
    zh: string;
    ms: string;
  };
}

export const translations: Translations = {
  // TopBar
  'topbar.trust_badge': {
    id: '⚡ Garansi 100% Akun Legal • Pengiriman Instan 24/7',
    en: '⚡ 100% Legal Accounts Guarantee • 24/7 Instant Delivery',
    zh: '⚡ 100% 正版合法账号保障 • 24/7 即时自动发货',
    ms: '⚡ Jaminan 100% Akaun Sah • Penghantaran Segera 24/7',
  },
  'topbar.telegram_support': {
    id: 'Bantuan Telegram: @buybitsofficial',
    en: 'Telegram Support: @buybitsofficial',
    zh: 'Telegram 客服: @buybitsofficial',
    ms: 'Sokongan Telegram: @buybitsofficial',
  },
  'topbar.track_order': {
    id: 'Lacak Pesanan',
    en: 'Track Order',
    zh: '查询订单',
    ms: 'Jejak Pesanan',
  },
  'topbar.language': {
    id: 'Bahasa',
    en: 'Language',
    zh: '语言',
    ms: 'Bahasa',
  },
  'topbar.select_language': {
    id: 'Pilih Bahasa',
    en: 'Select Language',
    zh: '选择语言',
    ms: 'Pilih Bahasa',
  },
  'topbar.indonesian': {
    id: 'Bahasa Indonesia',
    en: 'Bahasa Indonesia',
    zh: '印尼语 (Indonesia)',
    ms: 'Bahasa Indonesia',
  },
  'topbar.english': {
    id: 'English',
    en: 'English',
    zh: '英语 (English)',
    ms: 'English',
  },
  'topbar.chinese': {
    id: '中文 (Chinese)',
    en: '中文 (Chinese)',
    zh: '简体中文',
    ms: '中文 (Cina)',
  },
  'topbar.malay': {
    id: 'Bahasa Melayu',
    en: 'Bahasa Melayu',
    zh: '马来语 (Melayu)',
    ms: 'Bahasa Melayu',
  },
  'topbar.indonesian_sub': {
    id: 'IDR (Rupiah • Rp)',
    en: 'IDR (Rupiah • Rp)',
    zh: 'IDR (印尼盾 • Rp)',
    ms: 'IDR (Rupiah • Rp)',
  },
  'topbar.english_sub': {
    id: 'USD (US Dollar • $)',
    en: 'USD (US Dollar • $)',
    zh: 'USD (美元 • $)',
    ms: 'USD (Dolar AS • $)',
  },
  'topbar.chinese_sub': {
    id: 'CNY (Yuan • ¥)',
    en: 'CNY (Yuan • ¥)',
    zh: 'CNY (人民币 • ¥)',
    ms: 'CNY (Yuan • ¥)',
  },
  'topbar.malay_sub': {
    id: 'MYR (Ringgit • RM)',
    en: 'MYR (Ringgit • RM)',
    zh: 'MYR (林吉特 • RM)',
    ms: 'MYR (Ringgit • RM)',
  },

  // Header Navigation
  'nav.home': {
    id: 'Home',
    en: 'Home',
    zh: '首页',
    ms: 'Utama',
  },
  'nav.account_products': {
    id: 'Produk Akun',
    en: 'Account Products',
    zh: '账号商品',
    ms: 'Produk Akaun',
  },
  'nav.store': {
    id: 'Store',
    en: 'Store',
    zh: '商店',
    ms: 'Kedai',
  },
  'nav.flash_sale': {
    id: 'Flash Sale',
    en: 'Flash Sale',
    zh: '限时闪购',
    ms: 'Jualan Kilat',
  },
  'nav.about': {
    id: 'About',
    en: 'About Us',
    zh: '关于我们',
    ms: 'Tentang Kami',
  },
  'nav.reseller': {
    id: 'Reseller',
    en: 'Reseller',
    zh: '分销商',
    ms: 'Reseller',
  },
  'nav.cart': {
    id: 'Keranjang',
    en: 'Cart',
    zh: '购物车',
    ms: 'Troli',
  },
  'nav.sign_in': {
    id: 'Sign In',
    en: 'Sign In',
    zh: '登录',
    ms: 'Log Masuk',
  },
  'nav.my_orders': {
    id: 'Riwayat & Kredensial Saya',
    en: 'My Orders & Credentials',
    zh: '我的订单与账号凭据',
    ms: 'Pesanan & Kredensial Saya',
  },
  'nav.logout': {
    id: 'Keluar',
    en: 'Sign Out',
    zh: '退出登录',
    ms: 'Log Keluar',
  },
  'nav.support_chat': {
    id: 'Chat Telegram @buybitsofficial',
    en: 'Chat Telegram @buybitsofficial',
    zh: '联系 Telegram @buybitsofficial',
    ms: 'Sembang Telegram @buybitsofficial',
  },

  // Announcement Bar
  'announcement.full_warranty': {
    id: 'GARANSI PENUH 100%',
    en: 'FULL WARRANTY 100%',
    zh: '100% 全额质保',
    ms: 'JAMINAN PENUH 100%',
  },
  'announcement.instant_delivery': {
    id: 'PENGIRIMAN INSTAN',
    en: 'INSTANT DELIVERY',
    zh: '即时自动发货',
    ms: 'PENGHANTARAN SEGERA',
  },
  'announcement.legal_accounts': {
    id: 'AKUN RESMI & LEGAL',
    en: 'LEGAL & PRIVATE ACCOUNTS',
    zh: '正版独享账号',
    ms: 'AKAUN RASMI & SAH',
  },
  'announcement.support_247': {
    id: 'BANTUAN 24/7',
    en: '24/7 FAST SUPPORT',
    zh: '24/7 快速客服',
    ms: 'SOKONGAN PANTAS 24/7',
  },
  'announcement.best_price': {
    id: 'HARGA TERBAIK',
    en: 'BEST PRICE GUARANTEE',
    zh: '最优价格保证',
    ms: 'JAMINAN HARGA TERBAIK',
  },
  'announcement.secure_payment': {
    id: 'PEMBAYARAN AMAN QRIS',
    en: 'SECURE AUTOMATED PAYMENT',
    zh: '安全自动支付',
    ms: 'PEMBAYARAN AUTOMATIK SELAMAT',
  },

  // Hero Section
  'hero.trusted_marketplace': {
    id: 'MARKETPLACE PRODUK DIGITAL & AI TERPERCAYA',
    en: 'TRUSTED DIGITAL PRODUCT MARKETPLACE',
    zh: '值得信赖的数字产品与 AI 账号平台',
    ms: 'PASARAN PRODUK DIGITAL & AI DIPERCAYAI',
  },
  'hero.title_part1': {
    id: 'AKSES AI',
    en: 'ACCESS AI',
    zh: '畅享 AI',
    ms: 'AKSES AI',
  },
  'hero.title_part2': {
    id: '& SOFTWARE PREMIUM DENGAN HARGA TERBAIK',
    en: '& PREMIUM SOFTWARE AT THE BEST PRICE',
    zh: '与正版高端软件 · 超值优惠价',
    ms: '& PERISIAN PREMIUM PADA HARGA TERBAIK',
  },
  'hero.customers': {
    id: 'Pelanggan',
    en: 'Customers',
    zh: '位客户',
    ms: 'Pelanggan',
  },
  'hero.orders': {
    id: 'Pesanan Sukses',
    en: 'Orders',
    zh: '成功订单',
    ms: 'Pesanan Berjaya',
  },
  'hero.rating': {
    id: 'Penilaian',
    en: 'Rating',
    zh: '综合评分',
    ms: 'Penilaian',
  },
  'hero.shop_now': {
    id: 'Belanja Sekarang',
    en: 'Shop Now',
    zh: '立即选购',
    ms: 'Beli Sekarang',
  },
  'hero.how_to_order': {
    id: 'Cara Order',
    en: 'How to Order',
    zh: '购买教程',
    ms: 'Cara Pesan',
  },

  // Flash Sale Section
  'flash.badge': {
    id: 'ROTASI 6 JAM SEKALI • DISKON FLAT 80%',
    en: '6-HOUR ROTATION • FLAT 80% OFF',
    zh: '每 6 小时轮换 • 全场直降 80%',
    ms: 'PUTARAN SETIAP 6 JAM • DISKAUN RATA 80%',
  },
  'flash.title': {
    id: 'MEGA FLASH SALE 80% OFF',
    en: 'MEGA FLASH SALE 80% OFF',
    zh: '超级限时闪购 2折起 (立减 80%)',
    ms: 'JUALAN KILAT MEGA DISKAUN 80%',
  },
  'flash.time_remaining': {
    id: 'Rotasi Berikutnya Dalam:',
    en: 'Next Rotation In:',
    zh: '下次轮换倒计时：',
    ms: 'Putaran Seterusnya Dalam:',
  },
  'flash.hours': {
    id: 'Jam',
    en: 'Hours',
    zh: '小时',
    ms: 'Jam',
  },
  'flash.minutes': {
    id: 'Menit',
    en: 'Minutes',
    zh: '分钟',
    ms: 'Minit',
  },
  'flash.seconds': {
    id: 'Detik',
    en: 'Seconds',
    zh: '秒',
    ms: 'Saat',
  },
  'flash.batch1': {
    id: 'BATCH 1 ({count} PRODUK)',
    en: 'BATCH 1 ({count} PRODUCTS)',
    zh: '第一批 ({count} 款商品)',
    ms: 'KUMPULAN 1 ({count} PRODUK)',
  },
  'flash.batch2': {
    id: 'BATCH 2 ({count} PRODUK)',
    en: 'BATCH 2 ({count} PRODUCTS)',
    zh: '第二批 ({count} 款商品)',
    ms: 'KUMPULAN 2 ({count} PRODUK)',
  },
  'flash.next': {
    id: 'NEXT',
    en: 'NEXT',
    zh: '即将开始',
    ms: 'SETERUSNYA',
  },
  'flash.live': {
    id: 'LIVE',
    en: 'LIVE',
    zh: '热抢中',
    ms: 'LANGSUNG',
  },
  'flash.empty': {
    id: 'Tidak ada produk ditemukan untuk kategori {category}.',
    en: 'No products found for {category} category.',
    zh: '分类 {category} 下暂无商品。',
    ms: 'Tiada produk ditemui untuk kategori {category}.',
  },
  'flash.batch1_title': {
    id: 'Batch 1 (26 Produk)',
    en: 'Batch 1 (26 Products)',
    zh: '第一批 (26 款商品)',
    ms: 'Kumpulan 1 (26 Produk)',
  },
  'flash.batch2_title': {
    id: 'Batch 2 (26 Produk)',
    en: 'Batch 2 (26 Products)',
    zh: '第二批 (26 款商品)',
    ms: 'Kumpulan 2 (26 Produk)',
  },
  'flash.active_now': {
    id: 'SEDANG AKTIF',
    en: 'ACTIVE NOW',
    zh: '正在进行',
    ms: 'SEDANG AKTIF',
  },
  'flash.upcoming': {
    id: 'BERIKUTNYA',
    en: 'UPCOMING',
    zh: '即将开始',
    ms: 'AKAN DATANG',
  },
  'flash.view_all': {
    id: 'Lihat Semua Flash Sale',
    en: 'View All Flash Sale',
    zh: '查看全部闪购',
    ms: 'Lihat Semua Jualan Kilat',
  },

  // Best Seller & Home Showcase
  'home.customer_favorites_badge': {
    id: 'PRODUK TERLARIS',
    en: 'BESTSELLER COLLECTION',
    zh: '最受欢迎热销爆款',
    ms: 'PRODUK TERLARIS',
  },
  'home.customer_favorites_title': {
    id: 'PILIHAN FAVORIT',
    en: 'FAVORITE PICKS',
    zh: '精选推荐',
    ms: 'PILIHAN FAVORIT',
  },
  'home.customer_favorites_subtitle': {
    id: 'Koleksi akun AI dan tools digital paling banyak dipilih dan dipercaya pelanggan setia BuyBits.',
    en: 'Curated collection of top AI accounts & digital tools most trusted by BuyBits customers.',
    zh: '精选 BuyBits 忠实用户最信赖、好评度最高的顶级 AI 账号与开发工具。',
    ms: 'Koleksi pilihan akaun AI & alat digital paling dipercayai pelanggan setia BuyBits.',
  },
  'home.bestseller_badge': {
    id: 'Produk Terlaris di Indonesia',
    en: 'Best Seller in Indonesia',
    zh: '热销爆款推荐',
    ms: 'Produk Terlaris Pilihan Ramai',
  },
  'home.bestseller_title': {
    id: 'PRODUK UNGGULAN & TERLARIS',
    en: 'FEATURED & BEST-SELLER PRODUCTS',
    zh: '精选热门畅销商品',
    ms: 'PRODUK PILIHAN & TERLARIS',
  },
  'home.bestseller_subtitle': {
    id: 'Claude 3.7 Sonnet, ChatGPT Pro, Cursor Pro, Google AI Ultra & OpenAI API Keys.',
    en: 'Claude 3.7 Sonnet, ChatGPT Pro, Cursor Pro, Google AI Ultra & OpenAI API Keys.',
    zh: 'Claude 3.7 Sonnet、ChatGPT Pro、Cursor Pro、Google AI Ultra 与 OpenAI API 密钥。',
    ms: 'Claude 3.7 Sonnet, ChatGPT Pro, Cursor Pro, Google AI Ultra & OpenAI API Keys.',
  },
  'home.view_all_products': {
    id: 'Lihat Semua Produk',
    en: 'View All Products',
    zh: '查看全部商品',
    ms: 'Lihat Semua Produk',
  },
  'home.reviews_badge': {
    id: 'Ulasan Asli Pembeli Terverifikasi',
    en: 'Verified Customer Reviews',
    zh: '已验证买家的真实评价',
    ms: 'Ulasan Sebenar Pembeli Disahkan',
  },
  'home.reviews_title': {
    id: 'Dipercaya Lebih Dari 10.000+ Developer & Profesional',
    en: 'Trusted by Over 10,000+ Developers & Professionals',
    zh: '深受超过 10,000+ 开发者与专业人士信赖',
    ms: 'Dipercayai Lebih 10,000+ Pembangun & Profesional',
  },

  // Product Card
  'product.best_seller': {
    id: 'BEST SELLER',
    en: 'BEST SELLER',
    zh: '热销推荐',
    ms: 'TERLARIS',
  },
  'product.flash_sale': {
    id: 'FLASH SALE',
    en: 'FLASH SALE',
    zh: '限时秒杀',
    ms: 'JUALAN KILAT',
  },
  'product.private_no_sharing': {
    id: 'Private • No Sharing',
    en: 'Private • Dedicated Account',
    zh: '独享账号 • 绝无混用',
    ms: 'Peribadi • Tanpa Perkongsian',
  },
  'product.sold_out': {
    id: 'Stok Habis',
    en: 'Sold Out',
    zh: '已售罄',
    ms: 'Stok Habis',
  },
  'product.remaining': {
    id: 'Sisa',
    en: 'Left',
    zh: '仅剩',
    ms: 'Baki',
  },
  'product.buy_discount': {
    id: 'BELI DISKON',
    en: 'BUY DISCOUNT',
    zh: '立即抢购',
    ms: 'BELI DISKAUN',
  },
  'product.buy': {
    id: 'Beli',
    en: 'Buy Now',
    zh: '立即购买',
    ms: 'Beli',
  },
  'product.add_cart': {
    id: 'Tambah ke Keranjang',
    en: 'Add to Cart',
    zh: '加入购物车',
    ms: 'Tambah ke Troli',
  },
  'product.sold': {
    id: 'Terjual:',
    en: 'Sold:',
    zh: '已售:',
    ms: 'Terjual:',
  },
  'product.ready_stock': {
    id: 'Ready Stock',
    en: 'In Stock',
    zh: '现货秒发',
    ms: 'Stok Tersedia',
  },
  'product.view_details': {
    id: 'Lihat Detail Produk',
    en: 'View Product Details',
    zh: '查看商品详情',
    ms: 'Lihat Butiran Produk',
  },

  // Produk Akun View
  'produk_akun.title': {
    id: 'PRODUK AKUN RESMI & PREMIUM',
    en: 'OFFICIAL & PREMIUM ACCOUNT PRODUCTS',
    zh: '官方正版高级账号商品',
    ms: 'PRODUK AKAUN RASMI & PREMIUM',
  },
  'produk_akun.subtitle': {
    id: 'Akun streaming film, musik, video editor & sosial media bergaransi penuh',
    en: 'Premium streaming movies, music, video editors & social media accounts with full warranty',
    zh: '影视流媒体、音乐、视频剪辑与社交媒体高级账号，享全额质保',
    ms: 'Akaun penstriman filem, muzik, penyunting video & media sosial dengan jaminan penuh',
  },
  'produk_akun.all': {
    id: 'Semua Produk',
    en: 'All Products',
    zh: '全部商品',
    ms: 'Semua Produk',
  },
  'produk_akun.streaming': {
    id: 'Streaming & Video',
    en: 'Streaming & Video',
    zh: '影音流媒体',
    ms: 'Penstriman & Video',
  },
  'produk_akun.sosmed': {
    id: 'Sosial Media',
    en: 'Social Media',
    zh: '社交媒体',
    ms: 'Media Sosial',
  },
  'produk_akun.search_placeholder': {
    id: 'Cari akun Netflix, Spotify, CapCut, WeTV, TikTok, Instagram...',
    en: 'Search Netflix, Spotify, CapCut, WeTV, TikTok, Instagram accounts...',
    zh: '搜索 Netflix、Spotify、CapCut、WeTV、TikTok、Instagram 账号...',
    ms: 'Cari akaun Netflix, Spotify, CapCut, WeTV, TikTok, Instagram...',
  },

  // Store / Menu View
  'store.search_placeholder': {
    id: 'Cari Claude, ChatGPT, Cursor, Netflix, Gemini...',
    en: 'Search Claude, ChatGPT, Cursor, Netflix, Gemini...',
    zh: '搜索 Claude、ChatGPT、Cursor、Netflix、Gemini...',
    ms: 'Cari Claude, ChatGPT, Cursor, Netflix, Gemini...',
  },
  'store.all_categories': {
    id: 'Semua Kategori',
    en: 'All Categories',
    zh: '全部分类',
    ms: 'Semua Kategori',
  },
  'store.all_brands': {
    id: 'Semua Brand',
    en: 'All Brands',
    zh: '全部品牌',
    ms: 'Semua Jenama',
  },
  'store.sort_by': {
    id: 'Urutkan:',
    en: 'Sort by:',
    zh: '排序:',
    ms: 'Susun ikut:',
  },
  'store.sort_recommended': {
    id: 'Rekomendasi',
    en: 'Recommended',
    zh: '综合推荐',
    ms: 'Disyorkan',
  },
  'store.sort_price_low': {
    id: 'Harga Terendah',
    en: 'Lowest Price',
    zh: '价格从低到高',
    ms: 'Harga Terendah',
  },
  'store.sort_price_high': {
    id: 'Harga Tertinggi',
    en: 'Highest Price',
    zh: '价格从高到低',
    ms: 'Harga Tertinggi',
  },
  'store.sort_sold': {
    id: 'Paling Laris',
    en: 'Best Selling',
    zh: '销量最高',
    ms: 'Paling Laris',
  },
  'store.sort_rating': {
    id: 'Rating Tertinggi',
    en: 'Highest Rating',
    zh: '评分最高',
    ms: 'Penilaian Tertinggi',
  },
  'store.showing_products': {
    id: 'Menampilkan {count} produk',
    en: 'Showing {count} products',
    zh: '共显示 {count} 款商品',
    ms: 'Memaparkan {count} produk',
  },

  // Product Detail Modal
  'detail.features': {
    id: 'Fitur Utama & Keunggulan',
    en: 'Key Features & Benefits',
    zh: '核心功能与优势',
    ms: 'Ciri Utama & Kelebihan',
  },
  'detail.specs': {
    id: 'Spesifikasi Akun',
    en: 'Account Specifications',
    zh: '账号规格参数',
    ms: 'Spesifikasi Akaun',
  },
  'detail.reviews': {
    id: 'Ulasan Pembeli',
    en: 'Customer Reviews',
    zh: '买家评价',
    ms: 'Ulasan Pembeli',
  },
  'detail.warranty_title': {
    id: 'Garansi Penuh 100%',
    en: '100% Full Warranty',
    zh: '100% 全额质保',
    ms: 'Jaminan Penuh 100%',
  },
  'detail.delivery_title': {
    id: 'Pengiriman Instan Otomatis',
    en: 'Instant Automated Delivery',
    zh: '全自动即时发货',
    ms: 'Penghantaran Automatik Segera',
  },
  'detail.write_review': {
    id: 'Tulis Ulasan Anda',
    en: 'Write Your Review',
    zh: '撰写您的评价',
    ms: 'Tulis Ulasan Anda',
  },
  'detail.submit_review': {
    id: 'Kirim Ulasan',
    en: 'Submit Review',
    zh: '提交评价',
    ms: 'Hantar Ulasan',
  },
  'detail.submitting': {
    id: 'Mengirim...',
    en: 'Submitting...',
    zh: '提交中...',
    ms: 'Menghantar...',
  },
  'detail.need_login': {
    id: 'Masuk / Login terlebih dahulu untuk memberikan ulasan produk ini.',
    en: 'Please Sign In to leave a review for this product.',
    zh: '请先登录后再对该商品发表评价。',
    ms: 'Sila Log Masuk terlebih dahulu untuk meninggalkan ulasan produk ini.',
  },

  // Cart Drawer
  'cart.title': {
    id: 'Keranjang Belanja',
    en: 'Shopping Cart',
    zh: '购物车',
    ms: 'Troli Belanja',
  },
  'cart.selected_items': {
    id: '{count} item dipilih',
    en: '{count} items selected',
    zh: '已选 {count} 件商品',
    ms: '{count} item dipilih',
  },
  'cart.empty_title': {
    id: 'Keranjang Masih Kosong',
    en: 'Your Cart is Empty',
    zh: '您的购物车还是空的',
    ms: 'Troli Anda Masih Kosong',
  },
  'cart.empty_desc': {
    id: 'Pilih produk akun AI favorit Anda dan dapatkan diskon flash sale hingga 80%.',
    en: 'Choose your favorite AI accounts and enjoy up to 80% off flash sales.',
    zh: '挑选您喜爱的 AI 账号商品，享受高达 80% 的闪购折扣。',
    ms: 'Pilih produk akaun AI kegemaran anda dan nikmati diskaun jualan kilat sehingga 80%.',
  },
  'cart.start_shopping': {
    id: 'Mulai Belanja',
    en: 'Start Shopping',
    zh: '开始选购',
    ms: 'Mula Membeli-belah',
  },
  'cart.total': {
    id: 'Total Pembayaran:',
    en: 'Total Amount:',
    zh: '应付总额：',
    ms: 'Jumlah Pembayaran:',
  },
  'cart.checkout_btn': {
    id: 'Lanjut ke Pembayaran',
    en: 'Proceed to Checkout',
    zh: '去结算支付',
    ms: 'Teruskan ke Pembayaran',
  },

  // Checkout Modal
  'checkout.title': {
    id: 'Checkout & Pembayaran',
    en: 'Checkout & Payment',
    zh: '结算与支付',
    ms: 'Pembayaran & Semak Keluar',
  },
  'checkout.step_info': {
    id: 'Informasi Pemesan',
    en: 'Customer Information',
    zh: '买家信息',
    ms: 'Maklumat Pembeli',
  },
  'checkout.step_payment': {
    id: 'Metode Pembayaran',
    en: 'Payment Method',
    zh: '支付方式',
    ms: 'Kaedah Pembayaran',
  },
  'checkout.full_name': {
    id: 'Nama Lengkap',
    en: 'Full Name',
    zh: '全名',
    ms: 'Nama Penuh',
  },
  'checkout.email': {
    id: 'Alamat Email (Untuk Pengiriman Kredensial)',
    en: 'Email Address (To Receive Credentials)',
    zh: '电子邮箱（用于接收账号凭据）',
    ms: 'Alamat E-mel (Untuk Penghantaran Kredensial)',
  },
  'checkout.whatsapp': {
    id: 'Nomor WhatsApp (Opsional, Notifikasi Instan)',
    en: 'WhatsApp Number (Optional, Instant Alert)',
    zh: 'WhatsApp 号码（选填，用于即时通知）',
    ms: 'Nombor WhatsApp (Pilihan, Notifikasi Segera)',
  },
  'checkout.order_summary': {
    id: 'Ringkasan Pesanan',
    en: 'Order Summary',
    zh: '订单摘要',
    ms: 'Ringkasan Pesanan',
  },
  'checkout.continue_payment': {
    id: 'Lanjut ke Pembayaran',
    en: 'Continue to Payment',
    zh: '继续支付',
    ms: 'Teruskan ke Pembayaran',
  },
  'checkout.qris_instruction': {
    id: 'Scan QRIS Dinamis melalui aplikasi perbankan atau e-wallet Anda.',
    en: 'Scan the Dynamic QRIS with any mobile banking or e-wallet app.',
    zh: '请使用手机银行或电子钱包扫描动态 QRIS 二维码。',
    ms: 'Imbas QRIS Dinamik melalui aplikasi perbankan mudah alih atau e-dompet anda.',
  },
  'checkout.payment_status_waiting': {
    id: 'Menunggu Pembayaran...',
    en: 'Awaiting Payment...',
    zh: '等待支付中...',
    ms: 'Menunggu Pembayaran...',
  },

  // About View
  'about.badge': {
    id: 'Platform Penyedia Akun AI #1 di Indonesia',
    en: '#1 AI & Software Provider in Indonesia',
    zh: '印尼排名第一的 AI 与软件账号平台',
    ms: 'Platform Pembekal Akaun AI #1 di Nusantara',
  },
  'about.title': {
    id: 'TENTANG BUYBITS.ID',
    en: 'ABOUT BUYBITS.ID',
    zh: '关于 BUYBITS.ID',
    ms: 'TENTANG BUYBITS.ID',
  },
  'about.desc': {
    id: 'Kami adalah penyedia layanan langganan akun kecerdasan buatan (Artificial Intelligence) terlengkap dan terpercaya dengan sistem otomatisasi pengiriman instan.',
    en: 'We are Indonesia’s most trusted artificial intelligence subscription provider, featuring automated instant credential delivery and 24/7 support.',
    zh: '我们是值得信赖的人工智能订阅服务提供商，提供齐全的正版 AI 账号、全自动即时发货系统以及 24/7 客服支持。',
    ms: 'Kami ialah pembekal perkhidmatan langganan akaun kecerdasan buatan (AI) yang paling lengkap dan dipercayai dengan sistem penghantaran automatik segera.',
  },
  'about.card1_title': {
    id: 'Full Warranty 100%',
    en: '100% Full Warranty',
    zh: '100% 全额质保',
    ms: 'Jaminan Penuh 100%',
  },
  'about.card1_desc': {
    id: 'Semua produk dilindungi garansi penggantian baru selama masa aktif. Tim support kami siap merespon dalam hitungan menit.',
    en: 'All products include replacement warranty throughout the active period. Fast support response within minutes.',
    zh: '所有商品在有效期内均享有换新质保。我们的客服团队将在几分钟内快速响应。',
    ms: 'Semua produk dilindungi jaminan penggantian baharu sepanjang tempoh aktif. Pasukan sokongan kami bersedia membantu dalam beberapa minit.',
  },
  'about.card2_title': {
    id: 'Instant Delivery',
    en: 'Instant Delivery',
    zh: '即时自动发货',
    ms: 'Penghantaran Segera',
  },
  'about.card2_desc': {
    id: 'Sistem pengiriman kredensial bot otomatis mengirim email, password, dan panduan login ke layar, WhatsApp, serta Email detik itu juga.',
    en: 'Automated delivery bot instantly sends your login email, password, and instructions on screen and via email.',
    zh: '自动发货机器人会在几秒内将登录邮箱、密码和使用指南发送至您的屏幕、WhatsApp 及邮箱。',
    ms: 'Sistem penghantaran automatik menghantar e-mel, kata laluan dan panduan log masuk ke skrin, WhatsApp serta e-mel anda serta-merta.',
  },
  'about.card3_title': {
    id: 'Legal & Private',
    en: 'Legal & Private',
    zh: '正版合法与独享',
    ms: 'Sah & Peribadi',
  },
  'about.card3_desc': {
    id: 'Akun didaftarkan secara legal dengan metode pembayaran resmi internasional tanpa carding atau trik ilegal lainnya.',
    en: 'Accounts registered legally using official international payment methods without carding or illegal tricks.',
    zh: '所有账号均通过官方国际支付渠道合法注册，绝不使用黑卡或任何违规手段。',
    ms: 'Akaun didaftarkan secara sah menggunakan kaedah pembayaran rasmi antarabangsa tanpa penipuan kad atau cara menyalahi undang-undang.',
  },
  'about.faq_title': {
    id: 'Pertanyaan yang Sering Diajukan (FAQ)',
    en: 'Frequently Asked Questions (FAQ)',
    zh: '常见问题解答 (FAQ)',
    ms: 'Soalan Lazim (FAQ)',
  },

  // Footer
  'footer.description': {
    id: 'Platform penyedia akun AI resmi & software premium terpercaya di Indonesia dengan Dynamic QRIS instan dan bantuan Telegram 24/7.',
    en: 'Trusted platform for official AI subscriptions & premium software with instant automated delivery and 24/7 Telegram support.',
    zh: '值得信赖的正版 AI 订阅与高级软件平台，支持即时自动发货与 24/7 Telegram 客服支持。',
    ms: 'Platform pembekal akaun AI rasmi & perisian premium dipercayai dengan penghantaran automatik segera dan sokongan Telegram 24/7.',
  },
  'footer.quick_menu': {
    id: 'Menu Utama',
    en: 'Quick Menu',
    zh: '主菜单',
    ms: 'Menu Utama',
  },
  'footer.security_guarantee': {
    id: 'Jaminan Keamanan',
    en: 'Security Guarantee',
    zh: '安全保障',
    ms: 'Jaminan Keselamatan',
  },
  'footer.warranty_badge': {
    id: '100% Full Warranty Replace',
    en: '100% Full Replacement Warranty',
    zh: '100% 全额换新质保',
    ms: 'Jaminan Penggantian Penuh 100%',
  },
  'footer.delivery_badge': {
    id: 'Instant Delivery via Web & Email',
    en: 'Instant Delivery via Web & Email',
    zh: '网页与邮件即时发货',
    ms: 'Penghantaran Segera melalui Web & E-mel',
  },
  'footer.legal_badge': {
    id: 'Legal & Private Accounts',
    en: 'Legal & Private Accounts',
    zh: '正版合法独享账号',
    ms: 'Akaun Sah & Peribadi',
  },
  'footer.copyright': {
    id: 'Hak cipta dilindungi undang-undang.',
    en: 'All rights reserved.',
    zh: '保留所有权利。',
    ms: 'Hak cipta terpelihara.',
  },

  // Order Lookup Modal
  'order_lookup.badge': {
    id: 'Layanan Mandiri Pelanggan',
    en: 'Customer Self-Service',
    zh: '客户自助服务中心',
    ms: 'Layan Diri Pelanggan',
  },
  'order_lookup.title': {
    id: 'Lacak Pesanan & Kredensial AI',
    en: 'Track Order & AI Credentials',
    zh: '查询订单与获取 AI 账号凭据',
    ms: 'Jejak Pesanan & Kredensial AI',
  },
  'order_lookup.subtitle': {
    id: 'Masukkan Nomor Pesanan (Invoice) atau Email Anda untuk mengecek status dan mengambil kredensial akun AI.',
    en: 'Enter your Invoice / Order ID or Email to check status and retrieve your AI credentials.',
    zh: '请输入您的订单号或邮箱，以查询订单状态并获取您的 AI 账号凭据。',
    ms: 'Masukkan Nombor Pesanan (Invois) atau E-mel anda untuk menyemak status dan mendapatkan kredensial akaun AI.',
  },
  'order_lookup.order_id_label': {
    id: 'Nomor Pesanan / Order ID *',
    en: 'Order Number / Order ID *',
    zh: '订单号 / Order ID *',
    ms: 'Nombor Pesanan / Order ID *',
  },
  'order_lookup.order_id_placeholder': {
    id: 'Contoh: AIS-123456',
    en: 'e.g. AIS-123456',
    zh: '例如：AIS-123456',
    ms: 'Contoh: AIS-123456',
  },
  'order_lookup.email_label': {
    id: 'Email Pelanggan',
    en: 'Customer Email',
    zh: '客户邮箱',
    ms: 'E-mel Pelanggan',
  },
  'order_lookup.btn_search': {
    id: 'Cari Status Pesanan',
    en: 'Search Order Status',
    zh: '查询订单状态',
    ms: 'Cari Status Pesanan',
  },
  'order_lookup.btn_searching': {
    id: 'Mencari Data Pesanan...',
    en: 'Searching Order Data...',
    zh: '正在查询订单数据...',
    ms: 'Sedang Mencari Data Pesanan...',
  },
  'order_lookup.status_fulfilled': {
    id: 'PRODUK DIKIRIM (FULFILLED)',
    en: 'DELIVERED (FULFILLED)',
    zh: '已发货 (FULFILLED)',
    ms: 'PRODUK DIHANTAR (FULFILLED)',
  },
  'order_lookup.status_paid': {
    id: 'SUDAH DIBAYAR (PAID)',
    en: 'PAYMENT RECEIVED (PAID)',
    zh: '已支付 (PAID)',
    ms: 'TELAH DIBAYAR (PAID)',
  },
  'order_lookup.status_pending': {
    id: 'MENUNGGU PEMBAYARAN',
    en: 'AWAITING PAYMENT',
    zh: '等待支付',
    ms: 'MENUNGGU PEMBAYARAN',
  },
  'order_lookup.status_expired': {
    id: 'KEDALUWARSA (EXPIRED)',
    en: 'EXPIRED',
    zh: '已过期 (EXPIRED)',
    ms: 'TAMAT TEMPOH (EXPIRED)',
  },
  'order_lookup.invoice_number': {
    id: 'Nomor Invoice',
    en: 'Invoice Number',
    zh: '发票编号',
    ms: 'Nombor Invois',
  },
  'order_lookup.buyer': {
    id: 'Pembeli',
    en: 'Customer',
    zh: '买家',
    ms: 'Pembeli',
  },
  'order_lookup.total_paid': {
    id: 'Total Bayar',
    en: 'Total Paid',
    zh: '实付总额',
    ms: 'Jumlah Dibayar',
  },
  'order_lookup.ordered_products': {
    id: 'Produk yang Dipesan',
    en: 'Ordered Products',
    zh: '已购商品',
    ms: 'Produk yang Dipesan',
  },
  'order_lookup.already_paid_q': {
    id: 'Sudah melakukan pembayaran?',
    en: 'Already completed your payment?',
    zh: '已经完成付款了吗？',
    ms: 'Sudah membuat pembayaran?',
  },
  'order_lookup.already_paid_desc': {
    id: 'Upload bukti transfer Anda agar sistem langsung mengirim akun AI Anda.',
    en: 'Upload your payment receipt so our system can deliver your credentials immediately.',
    zh: '请上传您的转账凭证，系统将立即为您发送 AI 账号。',
    ms: 'Muat naik bukti pemindahan anda supaya sistem dapat menghantar akaun AI anda dengan segera.',
  },
  'order_lookup.upload_proof_btn': {
    id: 'Upload Bukti Sekarang',
    en: 'Upload Receipt Now',
    zh: '立即上传付款凭证',
    ms: 'Muat Naik Bukti Sekarang',
  },
  'order_lookup.claim_now_title': {
    id: 'Ambil Akun Anda Sekarang',
    en: 'Claim Your Account Now',
    zh: '立即领取您的账号',
    ms: 'Tuntut Akaun Anda Sekarang',
  },
  'order_lookup.claim_whatsapp_btn': {
    id: 'Ambil Akun (WhatsApp)',
    en: 'Claim Account (WhatsApp)',
    zh: '通过 WhatsApp 领取账号',
    ms: 'Tuntut Akaun (WhatsApp)',
  },

  // Order Success Modal
  'order_success.paid_badge': {
    id: 'Pembayaran Berhasil Dikonfirmasi (PAID)',
    en: 'Payment Successfully Confirmed (PAID)',
    zh: '付款已确认成功 (PAID)',
    ms: 'Pembayaran Berjaya Disahkan (PAID)',
  },
  'order_success.title': {
    id: 'Akun AI Anda Siap Digunakan!',
    en: 'Your AI Account Is Ready to Use!',
    zh: '您的 AI 账号已准备就绪！',
    ms: 'Akaun AI Anda Sedia Digunakan!',
  },
  'order_success.claim_title': {
    id: 'Ambil Akun Anda Sekarang',
    en: 'Claim Your Account Now',
    zh: '立即领取您的账号',
    ms: 'Tuntut Akaun Anda Sekarang',
  },
  'order_success.claim_desc': {
    id: 'Klik tombol di bawah ini untuk terhubung langsung dengan Admin WhatsApp kami dan menerima akun Anda.',
    en: 'Click below to instantly connect with our WhatsApp admin and receive your login credentials.',
    zh: '点击下方按钮直接联系我们的 WhatsApp 客服并领取您的账号信息。',
    ms: 'Klik butang di bawah untuk berhubung terus dengan Admin WhatsApp kami dan menerima akaun anda.',
  },
  'order_success.claim_btn': {
    id: 'Ambil Akun via WhatsApp',
    en: 'Claim Account via WhatsApp',
    zh: '通过 WhatsApp 领取账号',
    ms: 'Tuntut Akaun melalui WhatsApp',
  },
  'order_success.auto_check': {
    id: 'Atau cek status di menu Lacak Pesanan sewaktu-waktu.',
    en: 'Or check status anytime in the Track Order menu.',
    zh: '您也可以随时在“查询订单”菜单中查看状态。',
    ms: 'Atau semak status pada bila-bila masa di menu Jejak Pesanan.',
  },

  // Auth Modal
  'auth.signin_title': {
    id: 'Masuk ke Akun Anda',
    en: 'Sign In to Your Account',
    zh: '登录您的账户',
    ms: 'Log Masuk ke Akaun Anda',
  },
  'auth.register_title': {
    id: 'Daftar Akun Baru',
    en: 'Create a New Account',
    zh: '注册新账户',
    ms: 'Daftar Akaun Baharu',
  },
  'auth.signin_subtitle': {
    id: 'Akses riwayat pesanan, lisensi akun AI, dan diskon flash sale member.',
    en: 'Access order history, AI account licenses, and exclusive member discounts.',
    zh: '查看历史订单、AI 账号授权及会员专属闪购折扣。',
    ms: 'Akses sejarah pesanan, lesen akaun AI dan diskaun jualan kilat ahli.',
  },
  'auth.register_subtitle': {
    id: 'Daftar dalam 10 detik untuk kemudahan checkout & garansi pesanan.',
    en: 'Sign up in seconds for faster checkout and warranty tracking.',
    zh: '10 秒快速注册，享受便捷结算与订单质保服务。',
    ms: 'Daftar dalam 10 saat untuk pembayaran lebih mudah & jaminan pesanan.',
  },
  'auth.google_login': {
    id: 'Masuk Cepat dengan Google',
    en: 'Quick Sign In with Google',
    zh: '使用 Google 快速登录',
    ms: 'Log Masuk Pantas dengan Google',
  },
  'auth.or': {
    id: 'atau dengan email',
    en: 'or with email',
    zh: '或使用邮箱登录',
    ms: 'atau dengan e-mel',
  },
  'auth.name_label': {
    id: 'Nama Lengkap',
    en: 'Full Name',
    zh: '全名',
    ms: 'Nama Penuh',
  },
  'auth.email_label': {
    id: 'Alamat Email',
    en: 'Email Address',
    zh: '电子邮箱',
    ms: 'Alamat E-mel',
  },
  'auth.phone_label': {
    id: 'Nomor WhatsApp / HP',
    en: 'WhatsApp / Phone Number',
    zh: 'WhatsApp / 手机号码',
    ms: 'Nombor WhatsApp / Telefon',
  },
  'auth.password_label': {
    id: 'Password',
    en: 'Password',
    zh: '密码',
    ms: 'Kata Laluan',
  },
  'auth.signin_btn': {
    id: 'Masuk Sekarang',
    en: 'Sign In Now',
    zh: '立即登录',
    ms: 'Log Masuk Sekarang',
  },
  'auth.register_btn': {
    id: 'Daftar Akun',
    en: 'Register Account',
    zh: '注册账户',
    ms: 'Daftar Akaun',
  },
  'auth.have_account': {
    id: 'Sudah punya akun? Masuk',
    en: 'Already have an account? Sign In',
    zh: '已有账户？立即登录',
    ms: 'Sudah mempunyai akaun? Log Masuk',
  },
  'auth.no_account': {
    id: 'Belum punya akun? Daftar gratis',
    en: "Don't have an account? Register free",
    zh: '还没有账户？免费注册',
    ms: 'Belum mempunyai akaun? Daftar percuma',
  },

  // Upload Proof Modal
  'proof.title': {
    id: 'Upload Bukti Pembayaran',
    en: 'Upload Payment Receipt',
    zh: '上传付款凭证',
    ms: 'Muat Naik Bukti Pembayaran',
  },
  'proof.subtitle': {
    id: 'Unggah screenshot atau foto struk bukti transfer untuk verifikasi otomatis.',
    en: 'Upload a screenshot or photo of your transfer receipt for instant verification.',
    zh: '上传转账截图或付款回执照片，系统将自动核验。',
    ms: 'Muat naik tangkap layar atau gambar resit pemindahan untuk pengesahan automatik.',
  },
  'proof.order_id': {
    id: 'Nomor Pesanan / Order ID',
    en: 'Order Number / Order ID',
    zh: '订单号 / Order ID',
    ms: 'Nombor Pesanan / Order ID',
  },
  'proof.sender_name': {
    id: 'Nama Pemilik Rekening / Akun Pengirim',
    en: 'Sender Account Holder Name',
    zh: '付款人账户姓名',
    ms: 'Nama Pemilik Akaun Pengirim',
  },
  'proof.bank_source': {
    id: 'Bank / E-Wallet Pengirim',
    en: 'Sender Bank / E-Wallet',
    zh: '付款银行 / 电子钱包',
    ms: 'Bank / E-Dompet Pengirim',
  },
  'proof.dropzone': {
    id: 'Klik atau seret struk transfer ke sini',
    en: 'Click or drop receipt image here',
    zh: '点击或拖拽付款凭证图片至此处',
    ms: 'Klik atau seret gambar resit pemindahan ke sini',
  },
  'proof.dropzone_sub': {
    id: 'Mendukung format PNG, JPG, JPEG, WEBP (Bisa juga tekan CTRL+V / Paste)',
    en: 'Supports PNG, JPG, JPEG, WEBP (You can also press CTRL+V to paste)',
    zh: '支持 PNG、JPG、JPEG、WEBP 格式（也可直接按 CTRL+V 粘贴）',
    ms: 'Menyokong format PNG, JPG, JPEG, WEBP (Boleh juga tekan CTRL+V / Tampal)',
  },
  'proof.submit_btn': {
    id: 'Kirim Bukti Pembayaran',
    en: 'Submit Payment Receipt',
    zh: '提交付款凭证',
    ms: 'Hantar Bukti Pembayaran',
  },
  'proof.submitting': {
    id: 'Memproses Bukti...',
    en: 'Processing Receipt...',
    zh: '正在处理凭证...',
    ms: 'Sedang Memproses Bukti...',
  },
};
