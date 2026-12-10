import { Product } from '../types';
import { Language } from './translations';

type LocalizedEntry = {
  id?: string;
  en: string;
  zh: string;
  ms: string;
};

const CATEGORY_LABELS: Record<string, Record<Language, string>> = {
  'ChatGPT': { id: 'ChatGPT', en: 'ChatGPT', zh: 'ChatGPT', ms: 'ChatGPT' },
  'Claude': { id: 'Claude', en: 'Claude', zh: 'Claude', ms: 'Claude' },
  'Gemini': { id: 'Gemini', en: 'Gemini', zh: 'Gemini', ms: 'Gemini' },
  'Cursor': { id: 'Cursor', en: 'Cursor', zh: 'Cursor', ms: 'Cursor' },
  'Higgsfield': { id: 'Higgsfield', en: 'Higgsfield', zh: 'Higgsfield', ms: 'Higgsfield' },
  'Kiro': { id: 'Kiro', en: 'Kiro', zh: 'Kiro', ms: 'Kiro' },
  ALL: { id: 'SEMUA', en: 'ALL', zh: '全部', ms: 'SEMUA' },
  'PRODUK AKUN': { id: 'PRODUK AKUN', en: 'ACCOUNT', zh: '账号商品', ms: 'PRODUK AKAUN' },
  'AI Assistant': { id: 'AI ASSISTANT', en: 'AI ASSISTANT', zh: 'AI 助手', ms: 'PEMBANTU AI' },
  'AI ASSISTANT': { id: 'AI ASSISTANT', en: 'AI ASSISTANT', zh: 'AI 助手', ms: 'PEMBANTU AI' },
  Developer: { id: 'DEVELOPER', en: 'DEVELOPER', zh: '开发者工具', ms: 'PEMBANGUN' },
  DEVELOPER: { id: 'DEVELOPER', en: 'DEVELOPER', zh: '开发者工具', ms: 'PEMBANGUN' },
  'AI Image': { id: 'AI IMAGE', en: 'AI IMAGE', zh: 'AI 图像/视频', ms: 'IMEJ AI' },
  'AI IMAGE': { id: 'AI IMAGE', en: 'AI IMAGE', zh: 'AI 图像/视频', ms: 'IMEJ AI' },
  API: { id: 'API', en: 'API', zh: 'API 密钥', ms: 'API' },
  Entertainment: { id: 'HIBURAN', en: 'ENTERTAINMENT', zh: '流媒体娱乐', ms: 'HIBURAN' },
  HIBURAN: { id: 'HIBURAN', en: 'ENTERTAINMENT', zh: '流媒体娱乐', ms: 'HIBURAN' },
  Cloud: { id: 'CLOUD STORAGE', en: 'CLOUD STORAGE', zh: '云存储', ms: 'STORAN AWAN' },
  'CLOUD STORAGE': { id: 'CLOUD STORAGE', en: 'CLOUD STORAGE', zh: '云存储', ms: 'STORAN AWAN' },
  Creative: { id: 'KREATIF', en: 'CREATIVE', zh: '创意设计', ms: 'KREATIF' },
  KREATIF: { id: 'KREATIF', en: 'CREATIVE', zh: '创意设计', ms: 'KREATIF' },
  Promo: { id: 'PROMO', en: 'PROMO', zh: '特惠促销', ms: 'PROMOSI' },
  PROMO: { id: 'PROMO', en: 'PROMO', zh: '特惠促销', ms: 'PROMOSI' },
};

const PRODUCT_NAMES: Record<string, LocalizedEntry> = {
  'Netflix private 1 bulan': {
    en: 'Netflix Private 1 Month',
    zh: 'Netflix 独享账号 1个月',
    ms: 'Netflix Peribadi 1 Bulan',
  },
  'Netflix private 7 hari': {
    en: 'Netflix Private 7 Days',
    zh: 'Netflix 独享账号 7天',
    ms: 'Netflix Peribadi 7 Hari',
  },
  'Capcut head 35 hari': {
    en: 'CapCut Pro Head 35 Days',
    zh: 'CapCut Pro 专业版 35天',
    ms: 'CapCut Pro Head 35 Hari',
  },
  'Spotify premium 1 bulan': {
    en: 'Spotify Premium 1 Month',
    zh: 'Spotify Premium 会员 1个月',
    ms: 'Spotify Premium 1 Bulan',
  },
  'Spotify premium 2 bulan': {
    en: 'Spotify Premium 2 Months',
    zh: 'Spotify Premium 会员 2个月',
    ms: 'Spotify Premium 2 Bulan',
  },
  'Wetv 1 bulan': {
    en: 'WeTV VIP 1 Month',
    zh: 'WeTV 腾讯视频VIP 1个月',
    ms: 'WeTV VIP 1 Bulan',
  },
  '2.000 followers': {
    en: '2,000 Followers Account',
    zh: '2,000 粉丝活跃账号',
    ms: 'Akaun 2,000 Pengikut',
  },
  '1.000 followers': {
    en: '1,000 Followers Account',
    zh: '1,000 粉丝活跃账号',
    ms: 'Akaun 1,000 Pengikut',
  },
};

const DURATION_BADGES: Record<string, LocalizedEntry> = {
  '1BLN': { id: '1BLN', en: '1 MO', zh: '1个月', ms: '1 BULAN' },
  '3BLN': { id: '3BLN', en: '3 MO', zh: '3个月', ms: '3 BULAN' },
  '4BLN': { id: '4BLN', en: '4 MO', zh: '4个月', ms: '4 BULAN' },
  '6BLN': { id: '6BLN', en: '6 MO', zh: '6个月', ms: '6 BULAN' },
  '12BLN': { id: '12BLN', en: '12 MO', zh: '12个月', ms: '12 BULAN' },
  '1THN': { id: '1THN', en: '1 YR', zh: '1年', ms: '1 TAHUN' },
  '30 HARI': { id: '30 HARI', en: '30 DAYS', zh: '30天', ms: '30 HARI' },
  '1 PROFIL PRIVATE': { id: '1 PROFIL PRIVATE', en: '1 PRIVATE PROFILE', zh: '1个独享车位', ms: '1 PROFIL PERIBADI' },
  '1 BULAN': { en: '1 MONTH', zh: '1个月', ms: '1 BULAN' },
  '7 HARI': { en: '7 DAYS', zh: '7天', ms: '7 HARI' },
  '35 HARI': { en: '35 DAYS', zh: '35天', ms: '35 HARI' },
  '2 BULAN': { en: '2 MONTHS', zh: '2个月', ms: '2 BULAN' },
  '2.000 FOLLOWERS': { en: '2,000 FOLLOWERS', zh: '2,000 粉丝', ms: '2,000 PENGIKUT' },
  '1.000 FOLLOWERS': { en: '1,000 FOLLOWERS', zh: '1,000 粉丝', ms: '1,000 PENGIKUT' },
  '1 MONTH': { en: '1 MONTH', zh: '1个月', ms: '1 BULAN' },
  '3 MONTHS': { en: '3 MONTHS', zh: '3个月', ms: '3 BULAN' },
  '12 MONTH': { en: '12 MONTHS', zh: '12个月', ms: '12 BULAN' },
  '18 MONTH': { en: '18 MONTHS', zh: '18个月', ms: '18 BULAN' },
  '8.000 CREDITS': { en: '8,000 CREDITS', zh: '8,000 积分', ms: '8,000 KREDIT' },
  STANDARD: { en: 'STANDARD', zh: '标准版', ms: 'STANDARD' },
  'PRO+': { en: 'PRO+', zh: 'PRO+ 增强版', ms: 'PRO+' },
  ULTRA: { en: 'ULTRA', zh: 'ULTRA 至尊版', ms: 'ULTRA' },
  '3 MONTH': { en: '3 MONTHS', zh: '3个月', ms: '3 BULAN' },
  '4 MONTH': { en: '4 MONTHS', zh: '4个月', ms: '4 BULAN' },
  '1 YEAR': { en: '1 YEAR', zh: '1年', ms: '1 TAHUN' },
  'PRO — 1.000 CREDITS': { en: 'PRO — 1,000 CREDITS', zh: 'PRO — 1,000 积分', ms: 'PRO — 1,000 KREDIT' },
  'PRO+ — 2.000 CREDITS': { en: 'PRO+ — 2,000 CREDITS', zh: 'PRO+ — 2,000 积分', ms: 'PRO+ — 2,000 KREDIT' },
  'POWER — 10.000 CREDITS': { en: 'POWER — 10,000 CREDITS', zh: 'POWER — 10,000 积分', ms: 'POWER — 10,000 KREDIT' },
  PRO: { en: 'PRO', zh: 'PRO 专业版', ms: 'PRO' },
  '1.000 REQUESTS': { en: '1,000 REQUESTS', zh: '1,000 次请求', ms: '1,000 PERMINTAAN' },
  '5.000 REQUESTS': { en: '5,000 REQUESTS', zh: '5,000 次请求', ms: '5,000 PERMINTAAN' },
  '10.000 REQUESTS': { en: '10,000 REQUESTS', zh: '10,000 次请求', ms: '10,000 PERMINTAAN' },
  'ARTISAN — 1 MONTH': { en: 'ARTISAN — 1 MONTH', zh: 'ARTISAN — 1个月', ms: 'ARTISAN — 1 BULAN' },
  'ARTISAN — YEARLY': { en: 'ARTISAN — YEARLY', zh: 'ARTISAN — 年付', ms: 'ARTISAN — TAHUNAN' },
  'MAESTRO — 1 MONTH': { en: 'MAESTRO — 1 MONTH', zh: 'MAESTRO — 1个月', ms: 'MAESTRO — 1 BULAN' },
};

const PRODUCT_DESCRIPTIONS: Record<string, LocalizedEntry> = {
  'Akun Netflix 1 Bulan Private Profile 4K UHD Resmi Garansi Penuh.': {
    en: 'Official 1-Month Netflix Private Profile 4K UHD account with full warranty.',
    zh: '官方正版 Netflix 1个月独享车位 4K UHD 高清账号，含全额质保。',
    ms: 'Akaun Netflix 1 Bulan Profil Peribadi 4K UHD rasmi dengan jaminan penuh.',
  },
  'Akun Netflix 7 Hari Private Profile 4K UHD Resmi.': {
    en: 'Official 7-Day Netflix Private Profile 4K UHD account.',
    zh: '官方正版 Netflix 7天独享车位 4K UHD 高清账号。',
    ms: 'Akaun Netflix 7 Hari Profil Peribadi 4K UHD rasmi.',
  },
  'Akun Capcut Pro Head 35 Hari fitur lengkap tanpa watermark & cloud space.': {
    en: 'CapCut Pro Head 35 Days with full features, no watermark & cloud space.',
    zh: 'CapCut Pro 35天专业版账号，全功能解锁、无水印导出并含云空间。',
    ms: 'Akaun CapCut Pro Head 35 Hari ciri lengkap tanpa tera air & ruang awan.',
  },
  'Spotify Premium Individual 1 Bulan bebas iklan & download lagu offline.': {
    en: 'Spotify Premium Individual 1 Month, ad-free & offline music downloads.',
    zh: 'Spotify Premium 个人会员 1个月，无广告畅听并支持离线下载。',
    ms: 'Spotify Premium Individu 1 Bulan tanpa iklan & muat turun lagu luar talian.',
  },
  'Spotify Premium Individual 2 Bulan bebas iklan & audio high quality.': {
    en: 'Spotify Premium Individual 2 Months, ad-free & high quality audio.',
    zh: 'Spotify Premium 个人会员 2个月，无广告畅听与高品质音质。',
    ms: 'Spotify Premium Individu 2 Bulan tanpa iklan & audio berkualiti tinggi.',
  },
  'Akun WeTV VIP 1 Bulan nonton drama Asia & film eksklusif tanpa iklan.': {
    en: 'WeTV VIP 1-Month account to watch Asian dramas & exclusive movies ad-free.',
    zh: 'WeTV VIP 1个月会员账号，无广告观看热门亚洲剧集与独家电影。',
    ms: 'Akaun WeTV VIP 1 Bulan tonton drama Asia & filem eksklusif tanpa iklan.',
  },
  'Akun Instagram Aktif dengan 2.000 Followers real aktif, siap pakai bisnis/personal.': {
    en: 'Active Instagram account with 2,000 real active followers, ready for business or personal use.',
    zh: '活跃 Instagram 账号，含 2,000 真实活跃粉丝，适合商业或个人直接使用。',
    ms: 'Akaun Instagram aktif dengan 2,000 pengikut sebenar aktif, sedia untuk perniagaan/peribadi.',
  },
  'Akun Instagram Aktif dengan 1.000 Followers real aktif, history bersih.': {
    en: 'Active Instagram account with 1,000 real active followers and clean history.',
    zh: '活跃 Instagram 账号，含 1,000 真实活跃粉丝，历史记录干净。',
    ms: 'Akaun Instagram aktif dengan 1,000 pengikut sebenar aktif, sejarah bersih.',
  },
  'Akun TikTok Aktif dengan 2.000 Followers, fitur Live streaming siap pakai.': {
    en: 'Active TikTok account with 2,000 followers and Live streaming ready.',
    zh: '活跃 TikTok 账号，含 2,000 粉丝，已开通直播功能可直接使用。',
    ms: 'Akaun TikTok aktif dengan 2,000 pengikut, ciri siaran langsung sedia digunakan.',
  },
  'Akun TikTok Aktif dengan 1.000 Followers, history bersih.': {
    en: 'Active TikTok account with 1,000 followers and clean history.',
    zh: '活跃 TikTok 账号，含 1,000 粉丝，历史记录干净。',
    ms: 'Akaun TikTok aktif dengan 1,000 pengikut, sejarah bersih.',
  },
  'Gemini 3 Pro Advanced with 2M token context window & Google Workspace integration.': {
    id: 'Gemini 3 Pro Advanced dengan jendela konteks 2 juta token & integrasi Google Workspace.',
    en: 'Gemini 3 Pro Advanced with 2M token context window & Google Workspace integration.',
    zh: 'Gemini 3 Pro 高级版，支持 200 万 Token 上下文窗口与 Google Workspace 深度集成。',
    ms: 'Gemini 3 Pro Advanced dengan tetingkap konteks 2M token & integrasi Google Workspace.',
  },
  'Gemini 3 Pro Extended Access with 2M context and full AI capabilities.': {
    id: 'Akses lanjutan Gemini 3 Pro dengan konteks 2 juta token dan kemampuan AI penuh.',
    en: 'Gemini 3 Pro Extended Access with 2M context and full AI capabilities.',
    zh: 'Gemini 3 Pro 扩展版，拥有 200 万上下文窗口及完整 AI 能力。',
    ms: 'Akses Lanjutan Gemini 3 Pro dengan konteks 2M dan keupayaan AI penuh.',
  },
  'Top Gemini limits + Veo 2 video generation, Deep Think, and agentic tools.': {
    id: 'Limit Gemini tertinggi + generator video Veo 2, Deep Think, dan fitur agentik.',
    en: 'Top Gemini limits + Veo 2 video generation, Deep Think, and agentic tools.',
    zh: 'Gemini 最高配额 + Veo 2 视频生成、Deep Think 深度思考与智能体工具。',
    ms: 'Had Gemini tertinggi + penjanaan video Veo 2, Deep Think dan alat agentik.',
  },
  'GPT-5.5 & GPT-4o high limit access with Sora video generator and Advanced Voice.': {
    id: 'Akses limit tinggi GPT-5.5 & GPT-4o dengan generator video Sora dan Advanced Voice.',
    en: 'GPT-5.5 & GPT-4o high limit access with Sora video generator and Advanced Voice.',
    zh: 'GPT-5.5 与 GPT-4o 高配额访问，支持 Sora 视频生成及高级语音模式。',
    ms: 'Akses had tinggi GPT-5.5 & GPT-4o dengan penjana video Sora dan Mod Suara Lanjutan.',
  },
  'Unlimited GPT-5.5, o1/o3 Pro reasoning models, and maximum compute capacity.': {
    id: 'GPT-5.5 tanpa batas, model penalaran o1/o3 Pro, dan kapasitas komputasi maksimal.',
    en: 'Unlimited GPT-5.5, o1/o3 Pro reasoning models, and maximum compute capacity.',
    zh: '无限量 GPT-5.5、o1/o3 Pro 推理模型以及最高算力优先级。',
    ms: 'GPT-5.5 tanpa had, model penaakulan o1/o3 Pro dan kapasiti pengkomputeran maksimum.',
  },
  'The smartest AI assistant for research, coding, and writing with Claude 3.7 Sonnet.': {
    id: 'Asisten AI paling cerdas untuk riset, coding, dan penulisan dengan Claude 3.7 Sonnet.',
    en: 'The smartest AI assistant for research, coding, and writing with Claude 3.7 Sonnet.',
    zh: '搭载 Claude 3.7 Sonnet 的智能 AI 助手，专为深度研究、编程与写作打造。',
    ms: 'Pembantu AI paling pintar untuk penyelidikan, pengekodan dan penulisan dengan Claude 3.7 Sonnet.',
  },
  'Gemini 3 Pro with full Google ecosystem integration.': {
    id: 'Gemini 3 Pro dengan integrasi penuh ekosistem Google.',
    en: 'Gemini 3 Pro with full Google ecosystem integration.',
    zh: 'Gemini 3 Pro，全面集成 Google 生态应用。',
    ms: 'Gemini 3 Pro dengan integrasi penuh ekosistem Google.',
  },
  'Top Gemini limits + Veo, Deep Think, and agentic tools.': {
    id: 'Limit Gemini tertinggi + Veo, Deep Think, dan fitur agentik.',
    en: 'Top Gemini limits + Veo, Deep Think, and agentic tools.',
    zh: 'Gemini 最高配额 + Veo 视频生成、Deep Think 与智能体工具。',
    ms: 'Had Gemini tertinggi + Veo, Deep Think dan alat agentik.',
  },
  'GPT-5.5 access with high limits, Sora, and Agent Mode.': {
    id: 'Akses GPT-5.5 limit tinggi, Sora, dan Agent Mode.',
    en: 'GPT-5.5 access with high limits, Sora, and Agent Mode.',
    zh: 'GPT-5.5 高配额访问，支持 Sora 与 Agent 智能体模式。',
    ms: 'Akses GPT-5.5 had tinggi, Sora dan Mod Ejen.',
  },
  'GPT-5.5 Pro for the most complex professional work.': {
    id: 'GPT-5.5 Pro untuk pekerjaan profesional paling kompleks.',
    en: 'GPT-5.5 Pro for the most complex professional work.',
    zh: 'GPT-5.5 Pro，专为高复杂度专业工作流打造。',
    ms: 'GPT-5.5 Pro untuk kerja profesional yang paling kompleks.',
  },
  'The smartest AI assistant for research, coding, and writing.': {
    id: 'Asisten AI paling cerdas untuk riset, coding, dan penulisan.',
    en: 'The smartest AI assistant for research, coding, and writing.',
    zh: '面向研究、编程与写作的最强 AI 助手。',
    ms: 'Pembantu AI paling pintar untuk penyelidikan, pengekodan dan penulisan.',
  },
  '5x the capacity of Claude Pro for intensive users.': {
    id: 'Kapasitas 5x lipat dari Claude Pro untuk pengguna intensif.',
    en: '5x the capacity of Claude Pro for intensive users.',
    zh: '高达 Claude Pro 5 倍的使用额度，适合高频重度用户。',
    ms: '5x kapasiti Claude Pro untuk pengguna intensif.',
  },
  'Power-user class — 20x the capacity of Claude Pro.': {
    id: 'Kelas power-user — kapasitas 20x lipat dari Claude Pro.',
    en: 'Power-user class — 20x the capacity of Claude Pro.',
    zh: '顶级重度用户规格 — 高达 Claude Pro 20 倍的使用额度。',
    ms: 'Kelas pengguna berkuasa — 20x kapasiti Claude Pro.',
  },
  'Spec-driven AI IDE powered by Opus 4.8 from AWS.': {
    id: 'IDE AI berbasis spesifikasi yang ditenagai Opus 4.8 dari AWS.',
    en: 'Spec-driven AI IDE powered by Opus 4.8 from AWS.',
    zh: '由 AWS 推出的 Opus 4.8 驱动的规范驱动型 AI IDE。',
    ms: 'IDE AI berasaskan spesifikasi yang dikuasakan oleh Opus 4.8 daripada AWS.',
  },
  'The fastest AI code editor with smart Agent & tab completion.': {
    id: 'Editor kode AI tercepat dengan Agent cerdas & tab completion.',
    en: 'The fastest AI code editor with smart Agent & tab completion.',
    zh: '极速 AI 代码编辑器，内置智能 Agent 与 Tab 自动补全。',
    ms: 'Editor kod AI terpantas dengan Ejen pintar & pelengkapan tab.',
  },
  'Agentic coding platform with Quest Mode & Repo Wiki.': {
    id: 'Platform coding agentik dengan Quest Mode & Repo Wiki.',
    en: 'Agentic coding platform with Quest Mode & Repo Wiki.',
    zh: '智能体编程平台，支持 Quest Mode 与 Repo Wiki 仓库百科。',
    ms: 'Platform pengekodan agentik dengan Quest Mode & Repo Wiki.',
  },
  'Pay per request — save with cached input & OpenAI Batch API.': {
    id: 'Bayar per request — lebih hemat dengan cached input & OpenAI Batch API.',
    en: 'Pay per request — save with cached input & OpenAI Batch API.',
    zh: '按次计费 — 支持缓存输入与 OpenAI Batch API，更加省钱。',
    ms: 'Bayar mengikut permintaan — jimat dengan input cache & OpenAI Batch API.',
  },
  'Pay per request — cheapest API, follows DeepSeek off-peak discounts.': {
    id: 'Bayar per request — API termurah mengikuti diskon off-peak DeepSeek.',
    en: 'Pay per request — cheapest API, follows DeepSeek off-peak discounts.',
    zh: '按次计费 — 超高性价比 API，同步 DeepSeek 错峰优惠。',
    ms: 'Bayar mengikut permintaan — API termurah mengikut diskaun luar puncak DeepSeek.',
  },
  'Pro-class image generation + Seedance 2.0 access.': {
    id: 'Generasi gambar kelas Pro + akses Seedance 2.0.',
    en: 'Pro-class image generation + Seedance 2.0 access.',
    zh: '专业级 AI 图像生成 + Seedance 2.0 视频动作生成权限。',
    ms: 'Penjanaan imej kelas Pro + akses Seedance 2.0.',
  },
};

const WARRANTY_TEXTS: Record<string, LocalizedEntry> = {
  'Garansi 30 Hari ganti akun instan jika ada kendala.': {
    en: '30-Day instant account replacement warranty if any issue occurs.',
    zh: '30天质保，如遇问题即时免费换号。',
    ms: 'Jaminan 30 Hari ganti akaun segera jika ada masalah.',
  },
  'Garansi 7 Hari ganti akun instan.': {
    en: '7-Day instant account replacement warranty.',
    zh: '7天质保，如遇问题即时换号。',
    ms: 'Jaminan 7 Hari ganti akaun segera.',
  },
  'Garansi 35 Hari penuh.': {
    en: 'Full 35-Day warranty.',
    zh: '35天全额质保。',
    ms: 'Jaminan 35 Hari penuh.',
  },
  'Garansi 30 Hari Penuh.': {
    en: 'Full 30-Day warranty.',
    zh: '30天全额质保。',
    ms: 'Jaminan 30 Hari penuh.',
  },
  'Garansi 60 Hari Penuh.': {
    en: 'Full 60-Day warranty.',
    zh: '60天全额质保。',
    ms: 'Jaminan 60 Hari penuh.',
  },
  'Garansi Login & Akses Awal 100% Berhasil.': {
    en: '100% First-Login & Initial Access Guarantee.',
    zh: '100% 首次登录与初始访问成功保障。',
    ms: 'Jaminan Log Masuk & Akses Awal 100% Berjaya.',
  },
  'Garansi 30 Hari penuh penggantian instan.': {
    en: 'Full 30-Day instant replacement warranty.',
    zh: '30天全额即时换新质保。',
    ms: 'Jaminan 30 Hari penuh penggantian segera.',
  },
  'Garansi 90 Hari Replace.': {
    en: '90-Day replacement warranty.',
    zh: '90天换新质保。',
    ms: 'Jaminan 90 Hari Ganti Baru.',
  },
  'Garansi 30 Hari penuh.': {
    en: 'Full 30-Day warranty.',
    zh: '30天全额质保。',
    ms: 'Jaminan 30 Hari penuh.',
  },
  'Garansi 30 Hari penuh ganti baru.': {
    en: 'Full 30-Day new replacement warranty.',
    zh: '30天全额换新质保。',
    ms: 'Jaminan 30 Hari penuh ganti baharu.',
  },
  'Garansi 30 Hari Penuh Replace.': {
    en: 'Full 30-Day replacement warranty.',
    zh: '30天全额换新质保。',
    ms: 'Jaminan 30 Hari Penuh Ganti Baru.',
  },
  'Garansi 30 Hari penuh replace baru jika terjadi kendala.': {
    en: 'Full 30-Day replacement warranty if any issue occurs.',
    zh: '30天全额质保，如有异常免费换新。',
    ms: 'Jaminan 30 Hari penuh ganti baharu jika berlaku masalah.',
  },
  'Full Garansi 12 Bulan.': {
    en: 'Full 12-Month warranty.',
    zh: '12个月全额质保。',
    ms: 'Jaminan Penuh 12 Bulan.',
  },
  'Garansi 18 Bulan Penggantian.': {
    en: '18-Month replacement warranty.',
    zh: '18个月换新质保。',
    ms: 'Jaminan 18 Bulan Penggantian.',
  },
  'Garansi 30 Hari.': {
    en: '30-Day warranty.',
    zh: '30天质保。',
    ms: 'Jaminan 30 Hari.',
  },
  'Garansi saldo penuh.': {
    en: 'Full balance warranty.',
    zh: '全额额度质保。',
    ms: 'Jaminan baki penuh.',
  },
  'Garansi 90 Hari replace.': {
    en: '90-Day replacement warranty.',
    zh: '90天换新质保。',
    ms: 'Jaminan 90 Hari ganti baharu.',
  },
  'Garansi 90 Hari.': {
    en: '90-Day warranty.',
    zh: '90天质保。',
    ms: 'Jaminan 90 Hari.',
  },
  'Garansi 90 Hari Penuh.': {
    en: 'Full 90-Day warranty.',
    zh: '90天全额质保。',
    ms: 'Jaminan 90 Hari Penuh.',
  },
  'Garansi 120 Hari.': {
    en: '120-Day warranty.',
    zh: '120天质保。',
    ms: 'Jaminan 120 Hari.',
  },
  'Full Garansi 1 Tahun 365 Hari penggantian akun baru.': {
    en: 'Full 1-Year (365 Days) new account replacement warranty.',
    zh: '全年 365天免费换新账号质保。',
    ms: 'Jaminan Penuh 1 Tahun 365 Hari penggantian akaun baharu.',
  },
  'Garansi 1 Tahun penuh replace & VIP support.': {
    en: 'Full 1-Year replacement warranty & VIP support.',
    zh: '1年全额换新质保及 VIP 专属客服支持。',
    ms: 'Jaminan 1 Tahun penuh ganti baharu & sokongan VIP.',
  },
  'Garansi 365 Hari Penggantian Baru.': {
    en: '365-Day new replacement warranty.',
    zh: '365天换新质保。',
    ms: 'Jaminan 365 Hari Penggantian Baharu.',
  },
  'Garansi 12 Bulan penuh.': {
    en: 'Full 12-Month warranty.',
    zh: '12个月全额质保。',
    ms: 'Jaminan 12 Bulan penuh.',
  },
  'Garansi 18 Bulan.': {
    en: '18-Month warranty.',
    zh: '18个月质保。',
    ms: 'Jaminan 18 Bulan.',
  },
  'Garansi 1 Tahun 365 Hari.': {
    en: '1-Year (365 Days) warranty.',
    zh: '1年 (365天) 质保。',
    ms: 'Jaminan 1 Tahun 365 Hari.',
  },
  'Garansi 1 Tahun penuh.': {
    en: 'Full 1-Year warranty.',
    zh: '1年全额质保。',
    ms: 'Jaminan 1 Tahun penuh.',
  },
  'Garansi 30 Hari resmi.': {
    en: 'Official 30-Day warranty.',
    zh: '30天官方质保。',
    ms: 'Jaminan 30 Hari rasmi.',
  },
  'Garansi 30 Hari replace kredit.': {
    en: '30-Day credit replacement warranty.',
    zh: '30天积分额度换新质保。',
    ms: 'Jaminan 30 Hari ganti kredit.',
  },
  'Garansi saldo utuh sampai habis.': {
    en: 'Full balance guaranteed until depleted.',
    zh: '质保余额完整有效直至用完。',
    ms: 'Jaminan baki penuh sehingga habis.',
  },
  'Garansi saldo utuh 100%.': {
    en: '100% intact balance warranty.',
    zh: '100% 余额完整质保。',
    ms: 'Jaminan baki penuh 100%.',
  },
  'Garansi saldo aktif.': {
    en: 'Active balance warranty.',
    zh: '有效余额质保。',
    ms: 'Jaminan baki aktif.',
  },
  'Garansi 30 Hari replace.': {
    en: '30-Day replacement warranty.',
    zh: '30天换新质保。',
    ms: 'Jaminan 30 Hari ganti baharu.',
  },
};

const DELIVERY_TIMES: Record<string, LocalizedEntry> = {
  'Instant 1-3 Menit': { en: 'Instant 1-3 Mins', zh: '1-3分钟极速发货', ms: 'Segera 1-3 Minit' },
  'Instant Delivery': { en: 'Instant Delivery', zh: '即时自动发货', ms: 'Penghantaran Segera' },
  'Instant 1-2 Menit': { en: 'Instant 1-2 Mins', zh: '1-2分钟极速发货', ms: 'Segera 1-2 Minit' },
  'Instant 1 Detik': { en: 'Instant 1 Sec', zh: '1秒极速发货', ms: 'Segera 1 Saat' },
  'Instant 1 Menit': { en: 'Instant 1 Min', zh: '1分钟极速发货', ms: 'Segera 1 Minit' },
  'Instant 1-3 Menit otomatis ke Email/WA': {
    en: 'Instant 1-3 Mins auto to Email/WA',
    zh: '1-3分钟自动发送至邮箱/WhatsApp',
    ms: 'Segera 1-3 Minit automatik ke E-mel/WA',
  },
  'Instant 1-5 Menit': { en: 'Instant 1-5 Mins', zh: '1-5分钟极速发货', ms: 'Segera 1-5 Minit' },
  'Instant 1 Detik di Layar': {
    en: 'Instant 1 Sec on Screen',
    zh: '1秒屏幕即时显示',
    ms: 'Segera 1 Saat di Skrin',
  },
};

const SPEC_KEYS: Record<string, LocalizedEntry> = {
  Tipe: { en: 'Type', zh: '类型', ms: 'Jenis' },
  Durasi: { en: 'Duration', zh: '有效期', ms: 'Tempoh' },
  Kualitas: { en: 'Quality', zh: '画质/音质', ms: 'Kualiti' },
  Garansi: { en: 'Warranty', zh: '质保', ms: 'Jaminan' },
  Platform: { en: 'Platform', zh: '支持平台', ms: 'Platform' },
  Followers: { en: 'Followers', zh: '粉丝数', ms: 'Pengikut' },
  Fitur: { en: 'Features', zh: '功能', ms: 'Ciri' },
  Model: { en: 'Model', zh: '模型', ms: 'Model' },
  Context: { en: 'Context', zh: '上下文', ms: 'Konteks' },
  Storage: { en: 'Storage', zh: '存储空间', ms: 'Storan' },
  Akun: { en: 'Account', zh: '账号类型', ms: 'Akaun' },
  Voice: { en: 'Voice', zh: '语音模式', ms: 'Suara' },
  Tier: { en: 'Tier', zh: '等级', ms: 'Tahap' },
  Reasoning: { en: 'Reasoning', zh: '推理能力', ms: 'Penaakulan' },
  'Harga Promo': { en: 'Promo Price', zh: '促销价', ms: 'Harga Promosi' },
  Promo: { en: 'Promo', zh: '优惠', ms: 'Promosi' },
  Harga: { en: 'Price', zh: '价格', ms: 'Harga' },
  Kapasitas: { en: 'Capacity', zh: '容量额度', ms: 'Kapasiti' },
  Credits: { en: 'Credits', zh: '积分额度', ms: 'Kredit' },
  'Context Window': { en: 'Context Window', zh: '上下文窗口', ms: 'Tetingkap Konteks' },
  'Tipe Akun': { en: 'Account Type', zh: '账号类型', ms: 'Jenis Akaun' },
  Compute: { en: 'Compute', zh: '算力资源', ms: 'Pengkomputeran' },
  Engine: { en: 'Engine', zh: '核心引擎', ms: 'Enjin' },
  'Fast Requests': { en: 'Fast Requests', zh: '快速请求', ms: 'Permintaan Pantas' },
  Requests: { en: 'Requests', zh: '请求次数', ms: 'Permintaan' },
  Format: { en: 'Format', zh: '格式', ms: 'Format' },
  'Masa Aktif': { en: 'Validity', zh: '有效期', ms: 'Tempoh Sah' },
  Tokens: { en: 'Tokens', zh: 'Tokens 额度', ms: 'Token' },
};

const SPEC_VALUES: Record<string, LocalizedEntry> = {
  'Private Profile': { en: 'Private Profile', zh: '独享车位', ms: 'Profil Peribadi' },
  '30 Hari': { en: '30 Days', zh: '30天', ms: '30 Hari' },
  '30 Hari Full': { en: '30 Days Full', zh: '30天全期', ms: '30 Hari Penuh' },
  '7 Hari': { en: '7 Days', zh: '7天', ms: '7 Hari' },
  '7 Hari Full': { en: '7 Days Full', zh: '7天全期', ms: '7 Hari Penuh' },
  '35 Hari': { en: '35 Days', zh: '35天', ms: '35 Hari' },
  '35 Hari Full': { en: '35 Days Full', zh: '35天全期', ms: '35 Hari Penuh' },
  '60 Hari': { en: '60 Days', zh: '60天', ms: '60 Hari' },
  '60 Hari Full': { en: '60 Days Full', zh: '60天全期', ms: '60 Hari Penuh' },
  '90 Hari': { en: '90 Days', zh: '90天', ms: '90 Hari' },
  '30 Hari Penuh': { en: '30 Days Full', zh: '30天全额', ms: '30 Hari Penuh' },
  '30 Hari Full Replace': { en: '30 Days Full Replace', zh: '30天全额换新', ms: '30 Hari Ganti Penuh' },
  '30 Hari Replace': { en: '30 Days Replace', zh: '30天换新', ms: '30 Hari Ganti' },
  '12 Bulan': { en: '12 Months', zh: '12个月', ms: '12 Bulan' },
  '18 Bulan Penuh': { en: '18 Months Full', zh: '18个月全期', ms: '18 Bulan Penuh' },
  '18 Bulan': { en: '18 Months', zh: '18个月', ms: '18 Bulan' },
  '1 Bulan': { en: '1 Month', zh: '1个月', ms: '1 Bulan' },
  '3 Bulan (90 Hari)': { en: '3 Months (90 Days)', zh: '3个月 (90天)', ms: '3 Bulan (90 Hari)' },
  '4 Bulan (120 Hari)': { en: '4 Months (120 Days)', zh: '4个月 (120天)', ms: '4 Bulan (120 Hari)' },
  '365 Hari (1 Tahun)': { en: '365 Days (1 Year)', zh: '365天 (1年)', ms: '365 Hari (1 Tahun)' },
  '365 Hari Full Warranty': { en: '365 Days Full Warranty', zh: '365天全额质保', ms: '365 Hari Jaminan Penuh' },
  '1 Tahun Full': { en: '1 Year Full', zh: '1年全期', ms: '1 Tahun Penuh' },
  '1 Tahun (365 Hari)': { en: '1 Year (365 Days)', zh: '1年 (365天)', ms: '1 Tahun (365 Hari)' },
  '1 Tahun': { en: '1 Year', zh: '1年', ms: '1 Tahun' },
  '2.000 (Aktif)': { en: '2,000 (Active)', zh: '2,000 (活跃)', ms: '2,000 (Aktif)' },
  '1.000 (Aktif)': { en: '1,000 (Active)', zh: '1,000 (活跃)', ms: '1,000 (Aktif)' },
  'Akun Siap Pakai': { en: 'Ready-to-Use Account', zh: '成品即用账号', ms: 'Akaun Sedia Digunakan' },
  'Garansi Akses Awal': { en: 'First-Login Warranty', zh: '首次登录保障', ms: 'Jaminan Akses Awal' },
  'Live Ready': { en: 'Live Ready', zh: '已开通直播', ms: 'Sedia Siaran Langsung' },
  'Private 100%': { en: '100% Private', zh: '100% 独享', ms: 'Peribadi 100%' },
  'Full Warranty': { en: 'Full Warranty', zh: '全额质保', ms: 'Jaminan Penuh' },
  'Private Dedicated': { en: 'Private Dedicated', zh: '专属独享', ms: 'Peribadi Khusus' },
  'Private 100% (No Sharing)': { en: '100% Private (No Sharing)', zh: '100% 独享 (不共享)', ms: 'Peribadi 100% (Tiada Kongsi)' },
  'Private Personal Account': { en: 'Private Personal Account', zh: '私人独享账号', ms: 'Akaun Peribadi Persendirian' },
  'Personal Private': { en: 'Personal Private', zh: '个人独享', ms: 'Peribadi Persendirian' },
  'Flash Deal Diskon 90%': { en: 'Flash Deal 90% Off', zh: '限时闪购 1折', ms: 'Tawaran Kilat Diskaun 90%' },
  'Flash Deal': { en: 'Flash Deal', zh: '限时闪购', ms: 'Tawaran Kilat' },
  '500 / month': { en: '500 / month', zh: '500次 / 月', ms: '500 / bulan' },
  '1,500 / mo': { en: '1,500 / mo', zh: '1,500次 / 月', ms: '1,500 / bulan' },
  Unlimited: { en: 'Unlimited', zh: '无限量', ms: 'Tanpa Had' },
  'Selamanya (Sampai habis)': { en: 'Never Expires (Until Depleted)', zh: '永久有效 (用完为止)', ms: 'Selamanya (Sehingga Habis)' },
  'Full Saldo Replace': { en: 'Full Balance Replace', zh: '全额余额换新', ms: 'Ganti Baki Penuh' },
  '8,500 / month': { en: '8,500 / month', zh: '8,500 / 月', ms: '8,500 / bulan' },
};

const FEATURES_MAP: Record<string, LocalizedEntry> = {
  '1 Profil Private dengan PIN': {
    en: '1 Private Profile with PIN',
    zh: '1个带 PIN 码的独享车位',
    ms: '1 Profil Peribadi dengan PIN',
  },
  'Kualitas 4K Ultra HD & Dolby Atmos': {
    en: '4K Ultra HD & Dolby Atmos Quality',
    zh: '4K 超高清画质 & 杜比全景声',
    ms: 'Kualiti 4K Ultra HD & Dolby Atmos',
  },
  'Bisa download film & series offline': {
    en: 'Offline movie & series downloads',
    zh: '支持离线下载电影与剧集',
    ms: 'Boleh muat turun filem & siri luar talian',
  },
  'Garansi 30 Hari Penuh': {
    en: 'Full 30-Day Warranty',
    zh: '30天全额质保',
    ms: 'Jaminan 30 Hari Penuh',
  },
  'Kualitas 4K Ultra HD': {
    en: '4K Ultra HD Quality',
    zh: '4K 超高清画质',
    ms: 'Kualiti 4K Ultra HD',
  },
  'Bisa tonton di HP / Laptop / TV': {
    en: 'Watch on Phone / Laptop / TV',
    zh: '支持手机 / 电脑 / 电视观看',
    ms: 'Boleh tonton di Telefon / Komputer Riba / TV',
  },
  'Garansi 7 Hari Penuh': {
    en: 'Full 7-Day Warranty',
    zh: '7天全额质保',
    ms: 'Jaminan 7 Hari Penuh',
  },
  'Semua Efek & Filter Pro Terbuka': {
    en: 'All Pro Effects & Filters Unlocked',
    zh: '解锁全部 Pro 特效与滤镜',
    ms: 'Semua Kesan & Penapis Pro Dibuka',
  },
  'Export Video 4K 60FPS Tanpa Watermark': {
    en: '4K 60FPS Video Export Without Watermark',
    zh: '支持 4K 60FPS 无水印视频导出',
    ms: 'Eksport Video 4K 60FPS Tanpa Tera Air',
  },
  'Cloud Space Tambahan': {
    en: 'Extra Cloud Storage Space',
    zh: '额外云端存储空间',
    ms: 'Ruang Awan Tambahan',
  },
  'Garansi 35 Hari Penuh': {
    en: 'Full 35-Day Warranty',
    zh: '35天全额质保',
    ms: 'Jaminan 35 Hari Penuh',
  },
  'Bebas Iklan Selamanya': {
    en: 'Completely Ad-Free Listening',
    zh: '全程无广告打扰',
    ms: 'Bebas Iklan Sepenuhnya',
  },
  'Download Musik Offline Tak Terbatas': {
    en: 'Unlimited Offline Music Downloads',
    zh: '无限量离线下载音乐',
    ms: 'Muat Turun Muzik Luar Talian Tanpa Had',
  },
  'Audio Kualitas Sangat Tinggi (320kbps)': {
    en: 'Very High Audio Quality (320kbps)',
    zh: '超高音质播放 (320kbps)',
    ms: 'Kualiti Audio Sangat Tinggi (320kbps)',
  },
  'Bisa di HP, Laptop & Smart TV': {
    en: 'Works on Phone, Laptop & Smart TV',
    zh: '支持手机、电脑与智能电视',
    ms: 'Berfungsi di Telefon, Komputer Riba & Smart TV',
  },
  'Bebas Iklan 2 Bulan Penuh': {
    en: 'Ad-Free for Full 2 Months',
    zh: '2个月全程无广告',
    ms: 'Bebas Iklan 2 Bulan Penuh',
  },
  'Download Lagu Offline': {
    en: 'Offline Song Downloads',
    zh: '支持离线下载歌曲',
    ms: 'Muat Turun Lagu Luar Talian',
  },
  'Kualitas Audio 320kbps': {
    en: '320kbps Audio Quality',
    zh: '320kbps 高音质',
    ms: 'Kualiti Audio 320kbps',
  },
  'Garansi 60 Hari Penuh': {
    en: 'Full 60-Day Warranty',
    zh: '60天全额质保',
    ms: 'Jaminan 60 Hari Penuh',
  },
  'Akses Semua Drama & Film VIP': {
    en: 'Access All VIP Dramas & Movies',
    zh: '畅看全站 VIP 剧集与电影',
    ms: 'Akses Semua Drama & Filem VIP',
  },
  'Kualitas Full HD 1080p & Fast Track': {
    en: 'Full HD 1080p Quality & Fast Track',
    zh: '1080p 全高清画质 & 抢先看特权',
    ms: 'Kualiti Full HD 1080p & Fast Track',
  },
  'Bebas Iklan Mengganggu': {
    en: 'No Annoying Ads',
    zh: '免除烦人广告',
    ms: 'Bebas Iklan Mengganggu',
  },
  '2.000 Real Active Followers': {
    en: '2,000 Real Active Followers',
    zh: '2,000 真实活跃粉丝',
    ms: '2,000 Pengikut Sebenar Aktif',
  },
  'Akun Bersih & Aman': {
    en: 'Clean & Safe Account',
    zh: '账号干净安全',
    ms: 'Akaun Bersih & Selamat',
  },
  'Bisa Ganti Email & Password': {
    en: 'Can Change Email & Password',
    zh: '支持修改邮箱与密码',
    ms: 'Boleh Tukar E-mel & Kata Laluan',
  },
  'Garansi Login Pertama': {
    en: 'First-Login Warranty',
    zh: '首次登录质保',
    ms: 'Jaminan Log Masuk Pertama',
  },
  '1.000 Real Active Followers': {
    en: '1,000 Real Active Followers',
    zh: '1,000 真实活跃粉丝',
    ms: '1,000 Pengikut Sebenar Aktif',
  },
  'Akun Bersih & Bebas Pelanggaran': {
    en: 'Clean Account & Violation-Free',
    zh: '账号干净无违规记录',
    ms: 'Akaun Bersih & Bebas Pelanggaran',
  },
  'Bisa Langsung Ganti Data': {
    en: 'Can Change Credentials Immediately',
    zh: '支持立即更换绑定资料',
    ms: 'Boleh Terus Tukar Maklumat Akaun',
  },
  '2.000 Followers Aktif': {
    en: '2,000 Active Followers',
    zh: '2,000 活跃粉丝',
    ms: '2,000 Pengikut Aktif',
  },
  'Fitur Live Streaming Siap Pakai': {
    en: 'Live Streaming Feature Ready',
    zh: '直播功能已开通可直接用',
    ms: 'Ciri Siaran Langsung Sedia Digunakan',
  },
  'Bisa Ubah Username & Password': {
    en: 'Can Change Username & Password',
    zh: '支持修改用户名与密码',
    ms: 'Boleh Ubah Nama Pengguna & Kata Laluan',
  },
  '1.000 Followers Aktif': {
    en: '1,000 Active Followers',
    zh: '1,000 活跃粉丝',
    ms: '1,000 Pengikut Aktif',
  },
  'Akun Aman & Siap Pakai': {
    en: 'Safe & Ready-to-Use Account',
    zh: '账号安全到手即用',
    ms: 'Akaun Selamat & Sedia Digunakan',
  },
  'Bisa Ganti Nomor & Email': {
    en: 'Can Change Phone & Email',
    zh: '支持更换手机号与邮箱',
    ms: 'Boleh Tukar Nombor & E-mel',
  },
  '3 Bulan Aktif Gemini 3 Pro Resmi': {
    en: '3 Months Official Gemini 3 Pro Active',
    zh: '3个月官方正版 Gemini 3 Pro',
    ms: '3 Bulan Aktif Gemini 3 Pro Rasmi',
  },
  'Integrasi Google Workspace & Deep Research': {
    en: 'Google Workspace Integration & Deep Research',
    zh: '集成 Google Workspace 与 Deep Research',
    ms: 'Integrasi Google Workspace & Deep Research',
  },
  'Garansi Full Replace 90 Hari': {
    en: '90-Day Full Replacement Warranty',
    zh: '90天全额换新质保',
    ms: 'Jaminan Ganti Penuh 90 Hari',
  },
  'Gemini Ultra Tier tertinggi': {
    en: 'Highest Gemini Ultra Tier',
    zh: '最高级别 Gemini Ultra 订阅',
    ms: 'Tahap Gemini Ultra Tertinggi',
  },
  'Tanpa batas limit pesan untuk GPT-5.5 & o3 Pro': {
    en: 'Unlimited messages for GPT-5.5 & o3 Pro',
    zh: 'GPT-5.5 与 o3 Pro 消息无限制',
    ms: 'Had mesej tanpa batas untuk GPT-5.5 & o3 Pro',
  },
  'Akses prioritas server compute tercepat OpenAI': {
    en: 'Priority access to OpenAI fastest compute servers',
    zh: '优先使用 OpenAI 最快算力服务器',
    ms: 'Akses keutamaan pelayan pengkomputeran terpantas OpenAI',
  },
  'Sora 4K Video Generation tanpa kuota': {
    en: 'Unlimited Sora 4K Video Generation',
    zh: '无限配额 Sora 4K 视频生成',
    ms: 'Penjanaan Video Sora 4K tanpa kuota',
  },
  'Promo Spesial 12 Bulan Aktif': {
    en: 'Special Promo 12 Months Active',
    zh: '12个月特惠版有效激活',
    ms: 'Promosi Khas 12 Bulan Aktif',
  },
  'Akses Gemini Advanced & Google Drive 2TB': {
    en: 'Gemini Advanced Access & 2TB Google Drive',
    zh: '包含 Gemini Advanced 与 2TB Google 云盘',
    ms: 'Akses Gemini Advanced & Google Drive 2TB',
  },
  'Super hemat untuk pelajar & profesional': {
    en: 'Super value for students & professionals',
    zh: '学生与专业人士超高性价比之选',
    ms: 'Sangat jimat untuk pelajar & profesional',
  },
  '18 Bulan Akses Gemini Advanced': {
    en: '18 Months Gemini Advanced Access',
    zh: '18个月 Gemini Advanced 使用权限',
    ms: '18 Bulan Akses Gemini Advanced',
  },
  'Paket Super Hemat Best Seller': {
    en: 'Best-Seller Super Saver Package',
    zh: '热销超值省钱套餐',
    ms: 'Pakej Super Jimat Terlaris',
  },
  'Private 100% tanpa batas waktu harian': {
    en: '100% Private with no daily time limits',
    zh: '100% 独享且无每日时间限制',
    ms: 'Peribadi 100% tanpa had masa harian',
  },
  'Termasuk Veo 2 Video Creator': {
    en: 'Includes Veo 2 Video Creator',
    zh: '包含 Veo 2 AI 视频生成器',
    ms: 'Termasuk Pencipta Video Veo 2',
  },
  'Harga Flash Sale Tergila Hanya $1.84': {
    en: 'Craziest Flash Sale Price Only $1.84',
    zh: '超值闪购价仅需 $1.84',
    ms: 'Harga Jualan Kilat Terhebat Hanya $1.84',
  },
  'Advanced Voice Mode Aktif': {
    en: 'Advanced Voice Mode Active',
    zh: '已开启高级语音模式',
    ms: 'Mod Suara Lanjutan Aktif',
  },
  'Akun Private langsung pakai': {
    en: 'Private Account Ready to Use',
    zh: '独享账号到手即用',
    ms: 'Akaun Peribadi Terus Guna',
  },
  'Akses o3 Unlimited Reasoning': {
    en: 'Unlimited o3 Reasoning Access',
    zh: '无限 o3 深度推理访问',
    ms: 'Akses Penaakulan o3 Tanpa Had',
  },
  'Super cepat tanpa antre': {
    en: 'Super fast with zero queue',
    zh: '极速响应无需排队',
    ms: 'Sangat pantas tanpa beratur',
  },
  'Harga Promo Spesial $4.91': {
    en: 'Special Promo Price $4.91',
    zh: '特惠促销价 $4.91',
    ms: 'Harga Promosi Khas $4.91',
  },
  'Unlimited coding & thinking mode': {
    en: 'Unlimited coding & thinking mode',
    zh: '无限编程与深度思考模式',
    ms: 'Mod pengekodan & pemikiran tanpa had',
  },
  '8,000 Opus 4.8 Credits Murah Meriah': {
    en: '8,000 Opus 4.8 Credits Super Affordable',
    zh: '8,000 Opus 4.8 积分超值包',
    ms: '8,000 Kredit Opus 4.8 Sangat Berpatutan',
  },
  'Super hemat untuk mahasiswa TI': {
    en: 'Super affordable for CS/IT students',
    zh: '计算机与软件工程学生超值首选',
    ms: 'Sangat jimat untuk pelajar IT',
  },
  'Cursor Pro Promo Hanya $3.07': {
    en: 'Cursor Pro Promo Only $3.07',
    zh: 'Cursor Pro 促销价仅需 $3.07',
    ms: 'Promosi Cursor Pro Hanya $3.07',
  },
  'Full garansi 30 hari no banned': {
    en: 'Full 30-day no-ban warranty',
    zh: '30天全额防封质保',
    ms: 'Jaminan penuh 30 hari bebas sekatan',
  },
  'Diskon Promo Spesial $6.13': {
    en: 'Special Promo Discount $6.13',
    zh: '特惠折扣价 $6.13',
    ms: 'Diskaun Promosi Khas $6.13',
  },
  'Harga Promo $15.34/mo': {
    en: 'Promo Price $15.34/mo',
    zh: '促销价 $15.34/月',
    ms: 'Harga Promosi $15.34/bulan',
  },
  '3 Bulan Claude Pro Private': {
    en: '3 Months Claude Pro Private',
    zh: '3个月 Claude Pro 独享版',
    ms: '3 Bulan Claude Pro Peribadi',
  },
  'Harga promo hemat 60%': {
    en: 'Promo price save 60%',
    zh: '特惠立省 60%',
    ms: 'Harga promosi jimat 60%',
  },
  'Garansi 90 hari replace': {
    en: '90-day replacement warranty',
    zh: '90天换新质保',
    ms: 'Jaminan 90 hari ganti baharu',
  },
  '3 Bulan ChatGPT Plus Private Legal': {
    en: '3 Months Official Private ChatGPT Plus',
    zh: '3个月官方正版独享 ChatGPT Plus',
    ms: '3 Bulan ChatGPT Plus Peribadi Sah',
  },
  '3 Bulan ChatGPT Pro High Compute': {
    en: '3 Months ChatGPT Pro High Compute',
    zh: '3个月 ChatGPT Pro 高算力版',
    ms: '3 Bulan ChatGPT Pro Pengkomputeran Tinggi',
  },
  'Akses o3 super reasoning': {
    en: 'o3 Super Reasoning Access',
    zh: '支持 o3 超级推理模型',
    ms: 'Akses penaakulan super o3',
  },
  '3 Bulan 5X Kapasitas Claude Pro': {
    en: '3 Months 5X Claude Pro Capacity',
    zh: '3个月 5倍 Claude Pro 额度',
    ms: '3 Bulan 5X Kapasiti Claude Pro',
  },
  'Bebas rate limit': {
    en: 'Rate-limit free',
    zh: '告别频率限制',
    ms: 'Bebas had kadar',
  },
  'Paket 4 Bulan ChatGPT Pro': {
    en: '4-Month ChatGPT Pro Package',
    zh: '4个月 ChatGPT Pro 套餐',
    ms: 'Pakej 4 Bulan ChatGPT Pro',
  },
  'Super stabil dan hemat': {
    en: 'Super stable and cost-effective',
    zh: '超稳定且高性价比',
    ms: 'Sangat stabil dan jimat',
  },
  '12 Bulan Langganan Claude Pro Resmi': {
    en: '12 Months Official Claude Pro Subscription',
    zh: '12个月官方正版 Claude Pro 订阅',
    ms: '12 Bulan Langganan Claude Pro Rasmi',
  },
  'Hemat 15% dibanding bulanan': {
    en: 'Save 15% compared to monthly',
    zh: '比按月订阅立省 15%',
    ms: 'Jimat 15% berbanding bulanan',
  },
  'Full Garansi 365 Hari Replace': {
    en: 'Full 365-Day Replacement Warranty',
    zh: '365天全额换新质保',
    ms: 'Jaminan Penuh 365 Hari Ganti Baharu',
  },
  'Email pribadi atau dari kami': {
    en: 'Your own email or provided by us',
    zh: '可使用个人邮箱或由我们提供',
    ms: 'E-mel peribadi atau disediakan oleh kami',
  },
  '500 pesan per 5 jam (5x lipat Pro standard)': {
    en: '500 messages per 5 hours (5x standard Pro)',
    zh: '每5小时 500 条消息 (标准 Pro 的 5倍)',
    ms: '500 mesej setiap 5 jam (5x ganda Pro standard)',
  },
  'Tanpa batas rate limit untuk power users': {
    en: 'No rate limits for power users',
    zh: '专为重度用户打造，无速率限制',
    ms: 'Tiada had kadar untuk pengguna berkuasa',
  },
  'Cocok untuk Agensi, Developer & Peneliti': {
    en: 'Ideal for Agencies, Developers & Researchers',
    zh: '适合代理机构、开发者与科研人员',
    ms: 'Sesuai untuk Agensi, Pembangun & Penyelidik',
  },
  'Mendukung coding script puluhan ribu baris': {
    en: 'Supports coding scripts with tens of thousands of lines',
    zh: '支持数万行大型代码脚本编写',
    ms: 'Menyokong skrip pengekodan puluhan ribu baris',
  },
  'Akses fitur eksperimental Anthropic lebih awal': {
    en: 'Early access to Anthropic experimental features',
    zh: '抢先体验 Anthropic 实验性新功能',
    ms: 'Akses awal ciri eksperimen Anthropic',
  },
  'Paket Tahunan Ultimate Claude 20X': {
    en: 'Ultimate Annual Claude 20X Package',
    zh: 'Claude 20X 至尊年付套餐',
    ms: 'Pakej Tahunan Ultimate Claude 20X',
  },
  'Hemat jutaan rupiah untuk tim profesional': {
    en: 'Save big for professional teams',
    zh: '为专业团队节省高额订阅成本',
    ms: 'Jimat besar untuk pasukan profesional',
  },
  'Garansi 365 Hari tanpa downtime': {
    en: '365-Day zero-downtime warranty',
    zh: '365天稳定无宕机质保',
    ms: 'Jaminan 365 Hari tanpa gangguan',
  },
  'Full 12 Bulan Garansi Resmi': {
    en: 'Full 12-Month Official Warranty',
    zh: '12个月全额官方质保',
    ms: 'Jaminan Rasmi 12 Bulan Penuh',
  },
  '18 Bulan Aktif Gemini Pro AI': {
    en: '18 Months Active Gemini Pro AI',
    zh: '18个月有效 Gemini Pro AI',
    ms: '18 Bulan Aktif Gemini Pro AI',
  },
  'Ekosistem Google lengkap + Drive 2TB': {
    en: 'Full Google Ecosystem + 2TB Drive',
    zh: '完整 Google 生态 + 2TB 云盘',
    ms: 'Ekosistem Google lengkap + Drive 2TB',
  },
  'Akses model audio, video, teks Gemini 3 Pro': {
    en: 'Gemini 3 Pro audio, video & text model access',
    zh: '支持 Gemini 3 Pro 音频、视频与文本多模态',
    ms: 'Akses model audio, video, teks Gemini 3 Pro',
  },
  'Paket 1 Tahun Google AI Ultra': {
    en: '1-Year Google AI Ultra Package',
    zh: '1年 Google AI Ultra 套餐',
    ms: 'Pakej 1 Tahun Google AI Ultra',
  },
  'Private account (Email & Password milik anda)': {
    en: 'Private account (Your own Email & Password)',
    zh: '独享账号（归您所有的邮箱与密码）',
    ms: 'Akaun peribadi (E-mel & Kata Laluan milik anda)',
  },
  '12 Bulan ChatGPT Plus Legal Resmi': {
    en: '12 Months Official Legal ChatGPT Plus',
    zh: '12个月官方正版 ChatGPT Plus',
    ms: '12 Bulan ChatGPT Plus Sah Rasmi',
  },
  'Garansi 365 hari penuh tanpa banned': {
    en: 'Full 365-day no-ban warranty',
    zh: '365天全额防封质保',
    ms: 'Jaminan 365 hari penuh tanpa sekatan',
  },
  'Dapat email original fresh': {
    en: 'Includes fresh original email',
    zh: '附带全新一手原始邮箱',
    ms: 'Dapat e-mel asal yang baharu',
  },
  '10,000 Credits untuk software studio': {
    en: '10,000 Credits for software studios',
    zh: '10,000 积分，专为软件工作室打造',
    ms: '10,000 Kredit untuk studio perisian',
  },
  'Private account (Bukan share)': {
    en: 'Private account (Not shared)',
    zh: '独享账号（非共享号）',
    ms: 'Akaun peribadi (Bukan kongsi)',
  },
  '1,000 Requests OpenAI API Official': {
    en: '1,000 Official OpenAI API Requests',
    zh: '1,000 次官方 OpenAI API 请求额度',
    ms: '1,000 Permintaan OpenAI API Rasmi',
  },
  'Format sk-... langsung pakai': {
    en: 'sk-... format ready to use',
    zh: 'sk-... 标准格式即插即用',
    ms: 'Format sk-... terus guna',
  },
  '5,000 API Requests Saldo Aktif': {
    en: '5,000 API Requests Active Balance',
    zh: '5,000 次 API 请求有效余额',
    ms: '5,000 Permintaan API Baki Aktif',
  },
  'Mendukung GPT-4o, GPT-4o mini, Embeddings, DALL-E': {
    en: 'Supports GPT-4o, GPT-4o mini, Embeddings, DALL-E',
    zh: '支持 GPT-4o、GPT-4o mini、Embeddings 与 DALL-E',
    ms: 'Menyokong GPT-4o, GPT-4o mini, Embeddings, DALL-E',
  },
  'Tanpa masa kadaluarsa (No Expiration)': {
    en: 'No Expiration Date',
    zh: '永不过期 (No Expiration)',
    ms: 'Tiada tarikh luput (No Expiration)',
  },
  '10,000 API Requests Saldo Penuh': {
    en: '10,000 API Requests Full Balance',
    zh: '10,000 次 API 请求全额余额',
    ms: '10,000 Permintaan API Baki Penuh',
  },
  'Akses GPT-5.5, GPT-4o, Whisper & TTS': {
    en: 'Access GPT-5.5, GPT-4o, Whisper & TTS',
    zh: '支持 GPT-5.5、GPT-4o、Whisper 语音与 TTS',
    ms: 'Akses GPT-5.5, GPT-4o, Whisper & TTS',
  },
  'Dapat langsung dicopy dan dipasang di Next.js, Python, n8n': {
    en: 'Ready to copy and use in Next.js, Python, n8n',
    zh: '可直接复制并集成至 Next.js、Python、n8n',
    ms: 'Boleh terus disalin dan dipasang di Next.js, Python, n8n',
  },
  'DeepSeek Reasoning Model super murah': {
    en: 'Super affordable DeepSeek Reasoning Model',
    zh: '超高性价比 DeepSeek 推理大模型',
    ms: 'Model Penaakulan DeepSeek sangat murah',
  },
  'Mendukung streaming response super cepat': {
    en: 'Supports ultra-fast streaming responses',
    zh: '支持超快流式输出响应',
    ms: 'Menyokong respons penstriman sangat pantas',
  },
  'Pilihan paling hemat untuk bot AI dan backend': {
    en: 'Most cost-effective choice for AI bots and backends',
    zh: 'AI 机器人与后端开发最省钱的选择',
    ms: 'Pilihan paling jimat untuk bot AI dan bahagian belakang',
  },
  '8,500 Fast Tokens per bulan': {
    en: '8,500 Fast Tokens per month',
    zh: '每月 8,500 快速生成 Token',
    ms: '8,500 Token Pantas sebulan',
  },
  'Hemat 20% biaya bulanan': {
    en: 'Save 20% on monthly cost',
    zh: '比按月付费立省 20%',
    ms: 'Jimat 20% kos bulanan',
  },
  '25,000 Fast Tokens per bulan': {
    en: '25,000 Fast Tokens per month',
    zh: '每月 25,000 快速生成 Token',
    ms: '25,000 Token Pantas sebulan',
  },
};

function translateEntry(
  map: Record<string, LocalizedEntry>,
  text: string,
  language: Language
): string {
  const entry = map[text];
  if (!entry) return text;
  if (language === 'id') return entry.id ?? text;
  return entry[language] ?? text;
}

export function translateCategoryLabel(category: string, language: Language): string {
  const entry = CATEGORY_LABELS[category];
  if (!entry) return category;
  return entry[language] ?? category;
}


export const PRODUCT_CATALOG_LOCALIZATION: Record<
  string,
  {
    name: Record<Language, string>;
    description: Record<Language, string>;
    durationBadge?: Record<Language, string>;
  }
> = {
  "chatgpt-pro": {
    "name": {
      "id": "ChatGPT Pro",
      "en": "ChatGPT Pro",
      "zh": "ChatGPT Pro 专业版",
      "ms": "ChatGPT Pro"
    },
    "description": {
      "id": "Akses penuh GPT-5.5 Pro — mode komputasi maksimal untuk jawaban paling andal pada tugas kompleks. Termasuk akses tanpa batas (sesuai kebijakan wajar) ke seluruh model reasoning, mode suara lanjutan, Deep Research, Sora untuk video, dan Operator/Agent Mode. Paket bulanan resmi $200/bln.",
      "en": "Full access to GPT-5.5 Pro — maximum compute mode for the most reliable answers on complex tasks. Includes unlimited access (fair use) to all reasoning models, advanced voice mode, Deep Research, Sora for video, and Operator/Agent Mode. Official $200/mo monthly plan.",
      "zh": "完整访问 GPT-5.5 Pro — 最高算力模式，针对复杂任务提供最可靠解答。包含无限制（合理使用）推理大模型、高级语音、Deep Research 深度研究、Sora 视频生成及 Operator 智能体模式。官方原价 $200/月套餐。",
      "ms": "Akses penuh GPT-5.5 Pro — mod pengkomputeran maksimum untuk jawapan paling dipercayai pada tugasan kompleks. Termasuk akses tanpa had (dasar penggunaan wajar) ke semua model penaakulan, mod suara lanjutan, Deep Research, Sora untuk video, dan Mod Ejen. Pelan bulanan rasmi $200/bln."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "claude-pro": {
    "name": {
      "id": "Claude Pro",
      "en": "Claude Pro",
      "zh": "Claude Pro 专业版",
      "ms": "Claude Pro"
    },
    "description": {
      "id": "Akses ke semua model Claude termasuk Sonnet 4.6 dan Opus 4.7, jauh di atas batas tier gratis. Termasuk Claude Code, Cowork, Skills, dan MCP untuk workflow developer, ditambah mode Research, Projects tanpa batas, extended thinking, dan integrasi Microsoft 365.",
      "en": "Access to all Claude models including Sonnet 4.6 and Opus 4.7, far beyond free tier limits. Includes Claude Code, Cowork, Skills, and MCP for developer workflows, plus Research mode, unlimited Projects, extended thinking, and Microsoft 365 integration.",
      "zh": "访问所有 Claude 模型（含 Sonnet 4.6 与 Opus 4.7），配额远超免费版。包含 Claude Code、Cowork 协同、Skills 与 MCP 开发者工作流，外加 Research 模式、无限量 Projects 项目、扩展深度思考及 Microsoft 365 集成。",
      "ms": "Akses ke semua model Claude termasuk Sonnet 4.6 dan Opus 4.7, jauh melebihi had peringkat percuma. Termasuk Claude Code, Cowork, Skills, dan MCP untuk aliran kerja pembangun, ditambah mod Penyelidikan, Projek tanpa had, pemikiran lanjutan dan integrasi Microsoft 365."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "claude-max-5x": {
    "name": {
      "id": "Claude Max 5x",
      "en": "Claude Max 5x",
      "zh": "Claude Max 5x (5倍算力)",
      "ms": "Claude Max 5x"
    },
    "description": {
      "id": "Kapasitas pemakaian 5x lipat dibanding Claude Pro dengan prioritas akses saat traffic tinggi. Cocok untuk pengguna harian intensif yang sering kena limit di paket Pro, dengan akses penuh ke Opus 4.7 dan seluruh tooling termasuk Claude Code.",
      "en": "5x usage capacity compared to Claude Pro with priority access during peak traffic. Ideal for heavy daily users who frequently hit limits on Pro, with full access to Opus 4.7 and complete tooling including Claude Code.",
      "zh": "使用配额是 Claude Pro 的 5 倍，高峰时段尊享优先算力通道。专为频繁触发 Pro 配额上限的深度用户设计，拥有 Opus 4.7 完整算力及包括 Claude Code 在内的全套工具链。",
      "ms": "Kapasiti penggunaan 5x ganda berbanding Claude Pro dengan akses keutamaan semasa trafik tinggi. Sesuai untuk pengguna harian intensif yang sering mencapai had pelan Pro, dengan akses penuh ke Opus 4.7 dan semua peralatan termasuk Claude Code."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "claude-max-20x": {
    "name": {
      "id": "Claude Max 20x",
      "en": "Claude Max 20x",
      "zh": "Claude Max 20x (20倍顶级算力)",
      "ms": "Claude Max 20x"
    },
    "description": {
      "id": "Kapasitas pemakaian 20x lipat dibanding Claude Pro — kelas power user. Ideal untuk menjalankan beberapa instance Claude Code paralel, dengan prioritas tertinggi dan akses penuh seluruh model dan fitur. Disebut deal terbaik di pasar untuk single power user.",
      "en": "20x usage capacity compared to Claude Pro — true power-user class. Ideal for running multiple parallel Claude Code instances, with highest priority and unrestricted access to all models and features. The best deal on the market for single power users.",
      "zh": "使用配额是 Claude Pro 的 20 倍 — 顶级极客/工程师专属。适合并行运行多个 Claude Code 实例，享有最高调度优先级以及所有最新前沿模型与功能，堪称单人超级生产力的最划算方案。",
      "ms": "Kapasiti penggunaan 20x ganda berbanding Claude Pro — kelas pengguna tegar. Sesuai untuk menjalankan beberapa contoh Claude Code secara serentak, dengan keutamaan tertinggi dan akses penuh ke semua model dan ciri. Pilihan terbaik di pasaran untuk pengguna tegar."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "google-ai-pro": {
    "name": {
      "id": "Google AI Pro",
      "en": "Google AI Pro",
      "zh": "Google AI Pro 高级版",
      "ms": "Google AI Pro"
    },
    "description": {
      "id": "Akses penuh Gemini 3 Pro dengan fitur lanjutan seperti Deep Research dan Nano Banana Pro. Kuota lebih tinggi dari tier gratis, integrasi Gmail, Docs, dan Workspace, bonus YouTube Premium Lite, serta storage Google One yang besar. Tersedia dalam paket berlangganan 12 dan 18 bulan.",
      "en": "Full access to Gemini 3 Pro with advanced features including Deep Research and Nano Banana Pro. High quota, Gmail, Docs, and Workspace integration, bundled YouTube Premium Lite, and massive Google One cloud storage. Available in 12 and 18-month plans.",
      "zh": "完整访问 Gemini 3 Pro，支持 Deep Research 与 Nano Banana Pro 高级功能。高使用配额，深度集成 Gmail、Docs 与 Google Workspace，附赠 YouTube Premium Lite 与海量 Google One 云存储，提供 12 个月与 18 个月套餐。",
      "ms": "Akses penuh Gemini 3 Pro dengan ciri lanjutan seperti Deep Research dan Nano Banana Pro. Kuota lebih tinggi daripada peringkat percuma, integrasi Gmail, Docs, dan Workspace, bonus YouTube Premium Lite, serta storan Google One yang besar. Tersedia dalam pakej 12 dan 18 bulan."
    },
    "durationBadge": {
      "id": "12BLN",
      "en": "12 MO",
      "zh": "12个月",
      "ms": "12 BULAN"
    }
  },
  "google-ai-ultra": {
    "name": {
      "id": "Google AI Ultra",
      "en": "Google AI Ultra",
      "zh": "Google AI Ultra 至尊旗舰版",
      "ms": "Google AI Ultra"
    },
    "description": {
      "id": "Limit pemakaian 5x lebih tinggi dari AI Pro (hingga 20x di tier teratas). Akses awal fitur canggih: Deep Think, Gemini Spark, Veo untuk video generation, dan Flow. Termasuk storage 20 TB, YouTube Premium Lite, dan agentic tools seperti Project Mariner.",
      "en": "5x higher limits than AI Pro (up to 20x on top tier). Early access to bleeding-edge features: Deep Think, Gemini Spark, Veo video generation, and Flow. Includes 20 TB storage, YouTube Premium Lite, and agentic tools like Project Mariner.",
      "zh": "配额比 AI Pro 高出 5 倍（最高档达 20 倍）。抢先体验前沿黑科技：Deep Think 深度推理、Gemini Spark、Veo 视频生成及 Flow。附赠 20 TB 云存储、YouTube Premium Lite 及 Project Mariner 智能体工具。",
      "ms": "Had penggunaan 5x lebih tinggi daripada AI Pro (sehingga 20x pada peringkat teratas). Akses awal ciri canggih: Deep Think, Gemini Spark, penjanaan video Veo dan Flow. Termasuk storan 20 TB, YouTube Premium Lite, dan alat agentik seperti Project Mariner."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "chatgpt-plus": {
    "name": {
      "id": "ChatGPT Plus",
      "en": "ChatGPT Plus",
      "zh": "ChatGPT Plus 会员",
      "ms": "ChatGPT Plus"
    },
    "description": {
      "id": "Akses GPT-5.5 (model flagship default) dengan limit mingguan tinggi dan bebas iklan. Termasuk Deep Research (10 run/bulan), Sora untuk video, Codex, Agent Mode, image generation 2.0, advanced voice mode, Custom GPTs, dan context window besar (~320 halaman teks).",
      "en": "Access to GPT-5.5 flagship model with high weekly limits and ad-free experience. Includes Deep Research (10 runs/month), Sora for video, Codex, Agent Mode, image generation 2.0, advanced voice mode, Custom GPTs, and huge context window (~320 text pages).",
      "zh": "旗舰级 GPT-5.5 访问权限，超高使用限额且纯净无广告。包含 Deep Research 深度搜索（每月 10 次）、Sora 视频生成、Codex 编程助手、Agent 智能体模式、高级语音、自定义 GPTs 及超大上下文窗口（约 320 页文本）。",
      "ms": "Akses GPT-5.5 (model perdana lalai) dengan had mingguan tinggi dan tanpa iklan. Termasuk Deep Research (10 kali/bulan), Sora untuk video, Codex, Mod Ejen, penjanaan imej 2.0, mod suara lanjutan, Custom GPTs, dan tetingkap konteks yang besar (~320 halaman teks)."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "kiro-ai": {
    "name": {
      "id": "Kiro AI",
      "en": "Kiro AI",
      "zh": "Kiro AI 规范驱动开发 IDE",
      "ms": "Kiro AI"
    },
    "description": {
      "id": "AI IDE berbasis spec-driven workflow yang membawa rigor engineering ke AI coding. Dilengkapi agent hooks untuk otomatisasi test, dokumentasi, dan scan saat event terjadi, sistem pay-as-you-go ($0.04/kredit) agar kerja tak berhenti mendadak, dan akses penuh Opus 4.8.",
      "en": "Spec-driven AI IDE bringing engineering rigor to AI coding. Equipped with agent hooks for automated testing, documentation, and scanning on events, pay-as-you-go credits ($0.04/credit), and full Opus 4.8 model access.",
      "zh": "基于 Spec 规范驱动的 AI IDE，为 AI 编程注入专业工程规范。配备 Agent Hooks 自动化测试、自动生成文档及事件扫描，采用按需额度机制保障开发不中断，支持 Opus 4.8 顶级模型。",
      "ms": "AI IDE berasaskan aliran kerja spec-driven yang membawakan ketelitian kejuruteraan ke pengekodan AI. Dilengkapi cangkuk ejen untuk ujian automatik, dokumentasi dan imbasan semasa peristiwa, kredit bayar mengikut gunaan ($0.04/kredit), dan akses penuh Opus 4.8."
    },
    "durationBadge": {
      "id": "PRO — 1.000 KREDIT",
      "en": "PRO — 1,000 CREDITS",
      "zh": "PRO — 1,000 积分",
      "ms": "PRO — 1,000 KREDIT"
    }
  },
  "cursor": {
    "name": {
      "id": "Cursor",
      "en": "Cursor",
      "zh": "Cursor 代码编辑器",
      "ms": "Cursor"
    },
    "description": {
      "id": "Cursor adalah AI code editor (berbasis VS Code) dengan tab completion super cepat, Agent mode untuk menyelesaikan tugas lintas-file secara otomatis, dan akses ke model frontier (Claude, GPT, Gemini). Tiap paket berbayar menyertakan kuota kredit pemakaian model premium senilai harga paketnya.",
      "en": "Cursor is the leading AI code editor (VS Code-based) with ultra-fast tab completion, multi-file Agent mode, and frontier models (Claude, GPT, Gemini). Includes premium model credits matching the plan value.",
      "zh": "Cursor 是当前顶尖的 AI 代码编辑器（基于 VS Code），具备极速 Tab 补全、跨文件自动化 Agent 模式，并接入前沿大模型（Claude、GPT、Gemini）。包含相应套餐额度的优质模型算力积分。",
      "ms": "Cursor ialah editor kod AI (berasaskan VS Code) dengan penyiapan tab sangat pantas, mod Ejen untuk menyelesaikan tugasan rentas fail secara automatik, dan akses kepada model frontier (Claude, GPT, Gemini). Termasuk kuota kredit model premium mengikut nilai pelan."
    },
    "durationBadge": {
      "id": "PRO",
      "en": "PRO",
      "zh": "PRO 专业版",
      "ms": "PRO"
    }
  },
  "qoder": {
    "name": {
      "id": "Qoder",
      "en": "Qoder",
      "zh": "Qoder 阿里智能体编程平台",
      "ms": "Qoder"
    },
    "description": {
      "id": "Qoder adalah platform coding agentik dari Alibaba untuk pengembangan software nyata. Dilengkapi Quest Mode untuk delegasi tugas otonom, Repo Wiki yang membuat dokumentasi otomatis, completion & edit tanpa batas, serta sistem kredit untuk chat dan permintaan agent sesuai paket.",
      "en": "Qoder is Alibaba's agentic coding platform for real-world software engineering. Features Quest Mode for autonomous task delegation, Repo Wiki for automatic documentation, unlimited completions & edits, and credits for agent requests.",
      "zh": "Qoder 是阿里巴巴面向真实软件开发的智能体编程平台。搭载 Quest Mode 任务自主委托、Repo Wiki 自动代码库文档生成、无限制补全与编辑，以及丰富的智能体调用积分额度。",
      "ms": "Qoder ialah platform pengekodan agentik daripada Alibaba untuk pembangunan perisian sebenar. Dilengkapi Mod Quest untuk delegasi tugas autonomi, Repo Wiki yang mencipta dokumentasi automatik, penyiapan & suntingan tanpa had, serta sistem kredit mengikut pakej."
    },
    "durationBadge": {
      "id": "PRO",
      "en": "PRO",
      "zh": "PRO 专业版",
      "ms": "PRO"
    }
  },
  "leonardo-ai-pro": {
    "name": {
      "id": "Leonardo AI Pro",
      "en": "Leonardo AI Pro",
      "zh": "Leonardo AI Pro 图像专家版",
      "ms": "Leonardo AI Pro"
    },
    "description": {
      "id": "Tier Artisan Leonardo AI (umumnya disebut Pro) dengan 25.000 kredit. AI image generation kelas pro: Phoenix, PhotoReal v2, Alchemy Refiner tanpa biaya per-use, akses model video pihak ketiga termasuk Seedance, Veo 3, Sora 2, dan Kling, plus Consistent Character Engine, LoRA training, dan Unified Canvas.",
      "en": "Leonardo AI Artisan tier (Pro) with 25,000 monthly credits. Pro image generation: Phoenix, PhotoReal v2, Alchemy Refiner with zero per-use cost, third-party video models (Seedance, Veo 3, Sora 2, Kling), Consistent Character Engine, LoRA training, and Unified Canvas.",
      "zh": "Leonardo AI Artisan 专家版（通常称为 Pro），含 25,000 积分。专业级图像生成：Phoenix、PhotoReal v2、免单次费用的 Alchemy 精修、第三方视频大模型（Seedance、Veo 3、Sora 2、Kling），并支持统一画布、角色一致性引擎与 LoRA 训练。",
      "ms": "Peringkat Artisan Leonardo AI (biasanya dipanggil Pro) dengan 25,000 kredit. Penjanaan imej AI kelas pro: Phoenix, PhotoReal v2, Alchemy Refiner tanpa kos setiap penggunaan, model video (Seedance, Veo 3, Sora 2, Kling), Enjin Watak Konsisten, latihan LoRA dan Kanvas Bersepadu."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "spotify-premium": {
    "name": {
      "id": "Spotify Premium",
      "en": "Spotify Premium",
      "zh": "Spotify Premium 会员",
      "ms": "Spotify Premium"
    },
    "description": {
      "id": "Spotify Premium dengan pemutaran tanpa iklan, kualitas audio tinggi, skip tanpa batas, dan download lagu untuk didengarkan offline.",
      "en": "Spotify Premium with ad-free playback, high-quality audio, unlimited skips, and offline song downloads.",
      "zh": "Spotify Premium 会员，享有纯净无广告畅听、高保真无损音质、无限切歌与离线音乐下载功能。",
      "ms": "Spotify Premium dengan main balik tanpa iklan, kualiti audio tinggi, langkau tanpa had dan muat turun lagu untuk didengari di luar talian."
    },
    "durationBadge": {
      "id": "3BLN",
      "en": "3 MO",
      "zh": "3个月",
      "ms": "3 BULAN"
    }
  },
  "capcut-pro": {
    "name": {
      "id": "CapCut Pro",
      "en": "CapCut Pro",
      "zh": "CapCut Pro 剪映国际专业版",
      "ms": "CapCut Pro"
    },
    "description": {
      "id": "CapCut Pro untuk editing video, template premium, efek, filter AI, penghapus background cerdas, dan ekspor kualitas tinggi tanpa watermark.",
      "en": "CapCut Pro for video editing, premium templates, effects, AI filters, smart background removal, and high-quality watermark-free exports.",
      "zh": "CapCut Pro 剪映国际专业版，畅享海量高级模板、全套特效与 AI 滤镜、智能抠图背景擦除及无水印超清视频导出。",
      "ms": "CapCut Pro untuk penyuntingan video, templat premium, kesan, penapis AI, pemadam latar belakang pintar dan eksport berkualiti tinggi tanpa tera air."
    },
    "durationBadge": {
      "id": "7 HARI",
      "en": "7 DAYS",
      "zh": "7天",
      "ms": "7 HARI"
    }
  },
  "netflix-premium-4k": {
    "name": {
      "id": "Netflix Premium 4K",
      "en": "Netflix Premium 4K",
      "zh": "Netflix 4K 超清独享车位",
      "ms": "Netflix Premium 4K"
    },
    "description": {
      "id": "Netflix Premium 4K UHD akun private profile, mendukung streaming kualitas Ultra HD, audio spatial, dan garansi penuh selama durasi langganan.",
      "en": "Netflix Premium 4K UHD private profile account, supporting Ultra HD streaming, spatial audio, and full warranty coverage.",
      "zh": "Netflix Premium 4K UHD 独享个人车位，支持 4K 超高清画质、空间音频与全周期质保服务。",
      "ms": "Netflix Premium 4K UHD akaun profil peribadi, menyokong penstriman kualiti Ultra HD, audio spatial dan liputan waranti penuh."
    },
    "durationBadge": {
      "id": "1 PROFIL PRIVATE",
      "en": "1 PRIVATE PROFILE",
      "zh": "1个独享车位",
      "ms": "1 PROFIL PERIBADI"
    }
  },
  "icloud-1tb": {
    "name": {
      "id": "iCloud 1TB",
      "en": "iCloud 1TB",
      "zh": "Apple iCloud 1TB 云存储",
      "ms": "iCloud 1TB"
    },
    "description": {
      "id": "Penyimpanan Apple iCloud 1TB untuk backup foto, dokumen, sinkronisasi antar perangkat Apple, dan perlindungan data keluarga.",
      "en": "Apple iCloud 1TB cloud storage for backing up photos, documents, syncing Apple devices, and secure cloud storage.",
      "zh": "Apple 官方 iCloud 1TB 云存储空间，轻松备份原图、文件、多设备同步并保护您的数据安全。",
      "ms": "Storan Apple iCloud 1TB untuk sandaran foto, dokumen, penyegerakan antara peranti Apple dan perlindungan data selamat."
    },
    "durationBadge": {
      "id": "1THN",
      "en": "1 YR",
      "zh": "1年",
      "ms": "1 TAHUN"
    }
  },
  "viu-premium": {
    "name": {
      "id": "Viu Premium",
      "en": "Viu Premium",
      "zh": "Viu Premium 亚洲剧场会员",
      "ms": "Viu Premium"
    },
    "description": {
      "id": "Viu Premium untuk menonton drama Korea, anime, dan serial Asia terbaru tanpa jeda iklan, kualitas full HD, dan download offline.",
      "en": "Viu Premium to watch the latest Korean dramas, anime, and Asian series ad-free in full HD with offline downloads.",
      "zh": "Viu Premium 会员，畅看最新韩剧、动漫与亚洲独播剧集，全高清无广告并支持离线缓存。",
      "ms": "Viu Premium untuk menonton drama Korea, anime dan siri Asia terkini tanpa iklan, kualiti HD penuh dan muat turun luar talian."
    },
    "durationBadge": {
      "id": "1THN",
      "en": "1 YR",
      "zh": "1年",
      "ms": "1 TAHUN"
    }
  },
  "prime-video": {
    "name": {
      "id": "Prime Video",
      "en": "Prime Video",
      "zh": "Amazon Prime Video 会员",
      "ms": "Prime Video"
    },
    "description": {
      "id": "Akses Prime Video untuk menikmati film, serial original Amazon, dan berbagai tayangan populer dalam pilihan 30 hari atau satu tahun.",
      "en": "Prime Video access to enjoy popular movies, Amazon Originals, and hit TV shows in 30-day or 1-year duration.",
      "zh": "Amazon Prime Video 会员，畅享海量热门电影、亚马逊原创独播美剧与纪录片，支持多设备超清播放。",
      "ms": "Akses Prime Video untuk menikmati filem, siri asli Amazon dan rancangan popular dalam pilihan 30 hari atau satu tahun."
    },
    "durationBadge": {
      "id": "30 HARI",
      "en": "30 DAYS",
      "zh": "30天",
      "ms": "30 HARI"
    }
  },
  "alight-motion-pro": {
    "name": {
      "id": "Alight Motion Pro",
      "en": "Alight Motion Pro",
      "zh": "Alight Motion Pro 动效设计专业版",
      "ms": "Alight Motion Pro"
    },
    "description": {
      "id": "Alight Motion Pro satu tahun dengan fitur motion graphics, visual effects, keyframe animation, dan ekspor tanpa watermark.",
      "en": "Alight Motion Pro 1-year access with professional motion graphics, visual effects, keyframe animations, and watermark-free export.",
      "zh": "Alight Motion Pro 1 年专业版，具备专业动态图形设计、视觉特效、关键帧动画与无水印高清导出。",
      "ms": "Alight Motion Pro satu tahun dengan grafik gerakan profesional, kesan visual, animasi bingkai kunci dan eksport tanpa tera air."
    },
    "durationBadge": {
      "id": "1THN",
      "en": "1 YR",
      "zh": "1年",
      "ms": "1 TAHUN"
    }
  },
  "youtube-premium": {
    "name": {
      "id": "YouTube Premium",
      "en": "YouTube Premium",
      "zh": "YouTube Premium 尊享会员",
      "ms": "YouTube Premium"
    },
    "description": {
      "id": "YouTube Premium dengan video tanpa iklan, background play, download offline, dan akses YouTube Music Premium.",
      "en": "YouTube Premium with ad-free videos, background play, offline downloads, and full access to YouTube Music Premium.",
      "zh": "YouTube Premium 尊享会员，视频免广告、后台画中画播放、离线下载，并附带 YouTube Music Premium 高音质音乐畅听。",
      "ms": "YouTube Premium dengan video tanpa iklan, mainan latar belakang, muat turun luar talian dan akses YouTube Music Premium."
    },
    "durationBadge": {
      "id": "30 HARI",
      "en": "30 DAYS",
      "zh": "30天",
      "ms": "30 HARI"
    }
  },
  "gemini-pro-private-head-1bln": {
    "name": {
      "id": "Gemini Pro Private Head",
      "en": "Gemini Pro Private Head",
      "zh": "Gemini Pro 独享 Private Head",
      "ms": "Gemini Pro Private Head"
    },
    "description": {
      "id": "Akun Gemini Pro Private Head masa aktif 18 bulan langsung aktif.",
      "en": "Gemini Pro Private Head account with 18-month active duration and instant delivery.",
      "zh": "Gemini Pro 独享 Private Head 账号，18 个月有效期，秒级开通即用。",
      "ms": "Akaun Gemini Pro Private Head tempoh aktif 18 bulan terus aktif."
    },
    "durationBadge": {
      "id": "18BLN",
      "en": "18 MO",
      "zh": "18个月",
      "ms": "18 BULAN"
    }
  },
  "gemini-pro-promo-1bln": {
    "name": {
      "id": "Gemini Pro",
      "en": "Gemini Pro",
      "zh": "Gemini Pro 独享专有账号",
      "ms": "Gemini Pro"
    },
    "description": {
      "id": "Gemini Pro akun private dengan masa aktif 1 bulan.",
      "en": "Gemini Pro private dedicated account with 1-month active duration.",
      "zh": "Gemini Pro 独享专有账号，含 1 个月完整有效期与全周期质保。",
      "ms": "Gemini Pro akaun peribadi dengan tempoh aktif 1 bulan."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "gemini-ultra-6m-flash": {
    "name": {
      "id": "Gemini Ultra",
      "en": "Gemini Ultra",
      "zh": "Gemini Ultra 旗舰大模型",
      "ms": "Gemini Ultra"
    },
    "description": {
      "id": "unlock model antigravity :\n- carbon\n- neon\n- hydrogen\n- argon\n- claude opus/sonnet 5.5\n- gpt-oss",
      "en": "unlock model antigravity :\n- carbon\n- neon\n- hydrogen\n- argon\n- claude opus/sonnet 5.5\n- gpt-oss",
      "zh": "unlock model antigravity :\n- carbon\n- neon\n- hydrogen\n- argon\n- claude opus/sonnet 5.5\n- gpt-oss",
      "ms": "unlock model antigravity :\n- carbon\n- neon\n- hydrogen\n- argon\n- claude opus/sonnet 5.5\n- gpt-oss"
    },
    "durationBadge": {
      "id": "3BLN",
      "en": "3 MO",
      "zh": "3个月",
      "ms": "3 BULAN"
    }
  },
  "gemini-ultra-20x-24bln-flash": {
    "name": {
      "id": "Gemini Ultra 20X",
      "en": "Gemini Ultra 20X",
      "zh": "Gemini Ultra 20X 旗舰独享",
      "ms": "Gemini Ultra 20X"
    },
    "description": {
      "id": "Akun Gemini Ultra 20X Private resmi dengan kapasitas 20x lipat, akses penuh fitur unggulan Google AI (Deep Think, Veo, Flow, Storage 20 TB), dan masa aktif 24 bulan.",
      "en": "Official private Gemini Ultra 20X account with 20x capacity, full Google AI flagship access (Deep Think, Veo, Flow, 20 TB Storage), and 24-month active duration.",
      "zh": "官方正版独享 Gemini Ultra 20X 账号，20 倍旗舰配额，含 Deep Think、Veo、Flow 与 20 TB 云存储，有效期 24 个月。",
      "ms": "Akaun peribadi rasmi Gemini Ultra 20X dengan kapasiti 20x ganda, akses penuh Google AI (Deep Think, Veo, Flow, Storan 20 TB), dan tempoh aktif 24 bulan."
    },
    "durationBadge": {
      "id": "24BLN",
      "en": "24 MO",
      "zh": "24个月",
      "ms": "24 BULAN"
    }
  },
  "chatgpt-plus-1bln-openai": {
    "name": {
      "id": "ChatGPT Plus",
      "en": "ChatGPT Plus",
      "zh": "ChatGPT Plus 独享版",
      "ms": "ChatGPT Plus"
    },
    "description": {
      "id": "Akun ChatGPT Plus 1 Bulan resmi (Akun Private - No Sharing - No Invite) dengan akses GPT-5.x + reasoning, fitur Plus lengkap, garansi penuh masa aktif, dan proses instan otomatis.",
      "en": "Official 1-Month ChatGPT Plus account (Private Account - No Sharing - No Invite) with GPT-5.x + reasoning, full Plus features, full active warranty, and instant automated delivery.",
      "zh": "官方 1 个月 ChatGPT Plus 独享账号（独享不共享、无需邀请），支持 GPT-5.x 与深度推理、完整 Plus 功能、全程质保及自动秒发。",
      "ms": "Akaun rasmi ChatGPT Plus 1 Bulan (Akaun Private - No Sharing - No Invite) dengan akses GPT-5.x + reasoning, ciri Plus penuh, jaminan penuh tempoh aktif & proses pantas automatik."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "claude-pro-flash": {
    "name": {
      "id": "Claude Pro",
      "en": "Claude Pro",
      "zh": "Claude Pro 专业版",
      "ms": "Claude Pro"
    },
    "description": {
      "id": "Akses ke Opus 4.7 dan Sonnet 4.6 dengan Claude Code dan Projects.",
      "en": "Access to Opus 4.7 and Sonnet 4.6 with Claude Code and unlimited Projects.",
      "zh": "畅享 Opus 4.7 与 Sonnet 4.6 模型，包含 Claude Code 编程环境与 Projects 项目库。",
      "ms": "Akses ke Opus 4.7 dan Sonnet 4.6 dengan Claude Code dan Projek tanpa had."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "claude-pro-promo-3bln": {
    "name": {
      "id": "Claude Pro",
      "en": "Claude Pro",
      "zh": "Claude Pro 3个月专有套餐",
      "ms": "Claude Pro"
    },
    "description": {
      "id": "Semua model Claude, Claude Code & Projects akun private.",
      "en": "All Claude models, Claude Code & Projects in a private dedicated account.",
      "zh": "全套 Claude 模型、Claude Code 与 Projects 独享专有账号，3 个月安心使用。",
      "ms": "Semua model Claude, Claude Code & Projek dalam akaun peribadi khusus."
    },
    "durationBadge": {
      "id": "3BLN",
      "en": "3 MO",
      "zh": "3个月",
      "ms": "3 BULAN"
    }
  },
  "claude-max-5x-1bln-flash": {
    "name": {
      "id": "Claude Max 5X",
      "en": "Claude Max 5X",
      "zh": "Claude Max 5X (5倍配额)",
      "ms": "Claude Max 5X"
    },
    "description": {
      "id": "Kapasitas pemakaian 5x lipat dibanding Claude Pro durasi 1 bulan.",
      "en": "5x usage capacity compared to Claude Pro for 1 month.",
      "zh": "使用配额是 Claude Pro 的 5 倍，1 个月有效期，优先算力无惧高峰。",
      "ms": "Kapasiti penggunaan 5x ganda berbanding Claude Pro untuk 1 bulan."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "claude-max-5x-3bln-flash": {
    "name": {
      "id": "Claude Max 5X",
      "en": "Claude Max 5X",
      "zh": "Claude Max 5X 3个月特惠",
      "ms": "Claude Max 5X"
    },
    "description": {
      "id": "Kapasitas pemakaian 5x lipat dibanding Claude Pro durasi 3 bulan.",
      "en": "5x usage capacity compared to Claude Pro for 3 months.",
      "zh": "使用配额是 Claude Pro 的 5 倍，3 个月长期优惠包，省心高产出。",
      "ms": "Kapasiti penggunaan 5x ganda berbanding Claude Pro untuk 3 bulan."
    },
    "durationBadge": {
      "id": "3BLN",
      "en": "3 MO",
      "zh": "3个月",
      "ms": "3 BULAN"
    }
  },
  "claude-max-20x-promo-1bln": {
    "name": {
      "id": "Claude Max 20X",
      "en": "Claude Max 20X",
      "zh": "Claude Max 20X (20倍顶级算力)",
      "ms": "Claude Max 20X"
    },
    "description": {
      "id": "Limit 20× Claude Pro untuk power user dan coding berskala besar.",
      "en": "20x Claude Pro limits for power users and large-scale coding.",
      "zh": "高达 20 倍 Claude Pro 配额，专为顶尖工程师与高强度代码开发打造。",
      "ms": "Had 20x Claude Pro untuk pengguna tegar dan pengekodan berskala besar."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "cursor-promo-pro": {
    "name": {
      "id": "Cursor Pro",
      "en": "Cursor Pro",
      "zh": "Cursor Pro 专业版",
      "ms": "Cursor Pro"
    },
    "description": {
      "id": "Tab completion super cepat dan agent mode multi-file.",
      "en": "Ultra-fast tab completion and multi-file agent mode.",
      "zh": "极速 Tab 代码预测补全，跨文件多智能体协同编程。",
      "ms": "Penyiapan tab sangat pantas dan mod ejen berbilang fail."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "cursor-promo-proplus": {
    "name": {
      "id": "Cursor Pro+",
      "en": "Cursor Pro+",
      "zh": "Cursor Pro+ 增强版",
      "ms": "Cursor Pro+"
    },
    "description": {
      "id": "Kredit 3× Pro dengan model frontier penuh.",
      "en": "3x Pro credits with full frontier models access.",
      "zh": "3 倍 Pro 积分额度，无缝调用前沿顶级大模型。",
      "ms": "Kredit 3x Pro dengan akses model frontier penuh."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "cursor-promo-ultra": {
    "name": {
      "id": "Cursor Ultra",
      "en": "Cursor Ultra",
      "zh": "Cursor Ultra 至尊旗舰版",
      "ms": "Cursor Ultra"
    },
    "description": {
      "id": "Multiplier 20× dan prioritas fitur baru terdepan.",
      "en": "20x multiplier and highest priority for bleeding-edge features.",
      "zh": "20 倍超大算力乘数，尊享新特性优先推送与超快响应。",
      "ms": "Pengganda 20x dan keutamaan tertinggi untuk ciri terkini."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "higgsfield-ai-basic": {
    "name": {
      "id": "Higgsfield Basic",
      "en": "Higgsfield Basic",
      "zh": "Higgsfield Basic 基础版",
      "ms": "Higgsfield Basic"
    },
    "description": {
      "id": "Platform AI video & gambar generatif dengan kontrol penuh. 120 kredit/bulan, Seedance 2.0 Fast & Mini.",
      "en": "Generative AI video & image platform with full control. 120 credits/mo, Seedance 2.0 Fast & Mini.",
      "zh": "高可控性生成式 AI 视频与图像创作平台。每月 120 积分，支持 Seedance 2.0 Fast 与 Mini。",
      "ms": "Platform video & imej generatif AI dengan kawalan penuh. 120 kredit/bulan, Seedance 2.0 Fast & Mini."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "higgsfield-ai-max": {
    "name": {
      "id": "Higgsfield Max",
      "en": "Higgsfield Max",
      "zh": "Higgsfield Max 旗舰至尊版",
      "ms": "Higgsfield Max"
    },
    "description": {
      "id": "Paket Max best value: 1.800 kredit per bulan, parallel generation tanpa batas, full line-up Seedance 2.5 1080p & 2.0 4K.",
      "en": "Best value Max plan: 1,800 credits/mo, unlimited parallel generation, Seedance 2.5 1080p & 2.0 4K.",
      "zh": "最高性价比 Max 套餐：每月 1,800 积分，无限并行任务生成，全线支持 Seedance 2.5 1080p 与 2.0 4K 超清。",
      "ms": "Pelan Max nilai terbaik: 1,800 kredit/bulan, penjanaan selari tanpa had, Seedance 2.5 1080p & 2.0 4K."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "higgsfield-ai-pro": {
    "name": {
      "id": "Higgsfield Pro",
      "en": "Higgsfield Pro",
      "zh": "Higgsfield Pro 专业版",
      "ms": "Higgsfield Pro"
    },
    "description": {
      "id": "Paket Pro: 600 kredit/bulan, full line-up Seedance 2.5 1080p & 2.0 4K, parallel 3 video & 4 image.",
      "en": "Pro plan: 600 credits/mo, Seedance 2.5 1080p & 2.0 4K, parallel 3 videos & 4 images.",
      "zh": "Pro 专业套餐：每月 600 积分，支持 Seedance 2.5 1080p 与 2.0 4K，可并行生成 3 支视频与 4 张图像。",
      "ms": "Pelan Pro: 600 kredit/bulan, Seedance 2.5 1080p & 2.0 4K, 3 video & 4 imej selari."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "kiro-ai-promo-8000": {
    "name": {
      "id": "Kiro IDE",
      "en": "Kiro IDE",
      "zh": "Kiro IDE (8,000 积分)",
      "ms": "Kiro IDE"
    },
    "description": {
      "id": "8.000 kredit agent AI IDE spec-driven bertenaga Opus 4.8 dari AWS.",
      "en": "8,000 agent credits for spec-driven AI IDE powered by Opus 4.8 from AWS.",
      "zh": "8,000 智能体积分，AWS 算力支持与 Opus 4.8 驱动的规范工程 AI IDE。",
      "ms": "8,000 kredit ejen untuk AI IDE berasaskan spesifikasi berkuasa Opus 4.8 dari AWS."
    },
    "durationBadge": {
      "id": "8.000 KREDIT",
      "en": "8,000 CREDITS",
      "zh": "8,000 积分",
      "ms": "8,000 KREDIT"
    }
  },
  "chatgpt-plus-flash": {
    "name": {
      "id": "ChatGPT Plus",
      "en": "ChatGPT Plus",
      "zh": "ChatGPT Plus 会员",
      "ms": "ChatGPT Plus"
    },
    "description": {
      "id": "Akses GPT-5.5 dengan prioritas traffic tinggi dan fitur multimodal terlengkap.",
      "en": "GPT-5.5 access with high-traffic priority and complete multimodal capabilities.",
      "zh": "访问 GPT-5.5 旗舰模型，高峰时段优先接入，具备最全面的多模态创作功能。",
      "ms": "Akses GPT-5.5 dengan keutamaan trafik tinggi dan keupayaan multimodal lengkap."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "chatgpt-plus-promo-3bln": {
    "name": {
      "id": "ChatGPT Plus",
      "en": "ChatGPT Plus",
      "zh": "ChatGPT Plus (3个月包)",
      "ms": "ChatGPT Plus"
    },
    "description": {
      "id": "Akses GPT-5.5 durasi 3 bulan tanpa repot perpanjang tiap bulan.",
      "en": "GPT-5.5 access for 3 months without the hassle of monthly renewals.",
      "zh": "GPT-5.5 访问权限，连续 3 个月有效，免去按月续费繁琐手续。",
      "ms": "Akses GPT-5.5 untuk tempoh 3 bulan tanpa perlu memperbaharui setiap bulan."
    },
    "durationBadge": {
      "id": "3BLN",
      "en": "3 MO",
      "zh": "3个月",
      "ms": "3 BULAN"
    }
  },
  "chatgpt-pro-promo-1bln": {
    "name": {
      "id": "ChatGPT Pro",
      "en": "ChatGPT Pro",
      "zh": "ChatGPT Pro 专业版",
      "ms": "ChatGPT Pro"
    },
    "description": {
      "id": "GPT-5.5 Pro penuh dengan akses komputasi tanpa batas wajar.",
      "en": "Full GPT-5.5 Pro with compute access under fair-use policy.",
      "zh": "完整 GPT-5.5 Pro 算力，合理使用政策下畅享无限制深度推理与 Agent 模式。",
      "ms": "GPT-5.5 Pro penuh dengan akses pengkomputeran di bawah dasar penggunaan wajar."
    },
    "durationBadge": {
      "id": "1BLN",
      "en": "1 MO",
      "zh": "1个月",
      "ms": "1 BULAN"
    }
  },
  "chatgpt-pro-promo-3bln": {
    "name": {
      "id": "ChatGPT Pro",
      "en": "ChatGPT Pro",
      "zh": "ChatGPT Pro (3个月专有包)",
      "ms": "ChatGPT Pro"
    },
    "description": {
      "id": "GPT-5.5 Pro penuh durasi 3 bulan akun dedicated private.",
      "en": "Full GPT-5.5 Pro for 3 months in a dedicated private account.",
      "zh": "完整 GPT-5.5 Pro 专属独立账号，长达 3 个月稳定服务保障。",
      "ms": "GPT-5.5 Pro penuh untuk tempoh 3 bulan dalam akaun peribadi khusus."
    },
    "durationBadge": {
      "id": "3BLN",
      "en": "3 MO",
      "zh": "3个月",
      "ms": "3 BULAN"
    }
  },
  "chatgpt-pro-promo-4bln": {
    "name": {
      "id": "ChatGPT Pro",
      "en": "ChatGPT Pro",
      "zh": "ChatGPT Pro (4个月特惠包)",
      "ms": "ChatGPT Pro"
    },
    "description": {
      "id": "GPT-5.5 Pro penuh durasi 4 bulan komputasi maksimal paling hemat.",
      "en": "Full GPT-5.5 Pro for 4 months — maximum compute at the best value.",
      "zh": "完整 GPT-5.5 Pro 专有账号，长达 4 个月最高算力支持，最划算的专家级选择。",
      "ms": "GPT-5.5 Pro penuh untuk tempoh 4 bulan — pengkomputeran maksimum pada nilai terbaik."
    },
    "durationBadge": {
      "id": "4BLN",
      "en": "4 MO",
      "zh": "4个月",
      "ms": "4 BULAN"
    }
  }
};

export function localizeProduct(product: Product, language: Language): Product {
  const direct = PRODUCT_CATALOG_LOCALIZATION[product.id];
  const localizedSpecs: { [key: string]: string } = {};
  if (product.specs) {
    for (const [k, v] of Object.entries(product.specs)) {
      const newKey = translateEntry(SPEC_KEYS, k, language);
      const newVal = translateEntry(SPEC_VALUES, v, language);
      localizedSpecs[newKey] = newVal;
    }
  }

  const name = product.hasCustomName
    ? product.name
    : direct?.name?.[language] || translateEntry(PRODUCT_NAMES, product.name, language);
  const description = product.hasCustomDescription
    ? product.description
    : direct?.description?.[language] || translateEntry(PRODUCT_DESCRIPTIONS, product.description, language);
  const durationBadge = direct?.durationBadge?.[language] || translateEntry(DURATION_BADGES, product.durationBadge, language);

  return {
    ...product,
    name,
    durationBadge,
    description,
    warrantyText: translateEntry(WARRANTY_TEXTS, product.warrantyText, language),
    deliveryTime: translateEntry(DELIVERY_TIMES, product.deliveryTime, language),
    features: (product.features || []).map((f) => translateEntry(FEATURES_MAP, f, language)),
    specs: localizedSpecs,
  };
}
