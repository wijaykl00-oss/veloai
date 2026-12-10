import { Product } from '../types.js';
import { INDONESIAN_REVIEWS_POOL } from './reviews.js';

/**
 * EXACT 19 PRODUCTS IN BUYBITS STORE CATALOG
 * Strictly matching Photo 1 (12 products) and Photo 2 (7 products)
 */
export const ALL_PRODUCTS: Product[] = [
  // [1/19] ChatGPT Pro (AI ASSISTANT)
  {
    id: "chatgpt-pro",
    name: "ChatGPT Pro",
    category: "AI ASSISTANT",
    vendor: "OpenAI",
    subCategory: "OPENAI",
    categoryBadgeText: "OpenAI",
    durationBadge: "1BLN",
    badgeStyle: 'outline',
    tagline: "GPT-5.5 Pro untuk pekerjaan profesional paling kompleks.",
    description: "Akses penuh GPT-5.5 Pro — mode komputasi maksimal untuk jawaban paling andal pada tugas kompleks. Termasuk akses tanpa batas (sesuai kebijakan wajar) ke seluruh model reasoning, mode suara lanjutan, Deep Research, Sora untuk video, dan Operator/Agent Mode. Paket bulanan resmi $200/bln.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 350,
    priceIdr: 3260000,
    priceUsd: 196.39,
    priceUnit: "/bln",
    brand: "chatgpt",
    features: [
      "GPT-5.5 Pro — mode komputasi maksimal",
      "Akses tanpa batas seluruh model reasoning",
      "Deep Research, Sora (video) & Agent Mode",
      "Mode suara lanjutan tanpa batas"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "Instant 1-3 Menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 13,
    tiers: [
      {
            "label": "1 Bulan",
            "price": 3260000,
            "priceIntl": 18470,
            "priceUsd": 196.39
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [2/19] Claude Pro (AI ASSISTANT)
  {
    id: "claude-pro",
    name: "Claude Pro",
    category: "AI ASSISTANT",
    vendor: "Anthropic",
    subCategory: "ANTHROPIC",
    categoryBadgeText: "Anthropic",
    durationBadge: "1BLN",
    badgeStyle: 'outline',
    tagline: "Asisten AI paling cerdas untuk riset, koding, dan menulis.",
    description: "Akses ke semua model Claude termasuk Sonnet 4.6 dan Opus 4.7, jauh di atas batas tier gratis. Termasuk Claude Code, Cowork, Skills, dan MCP untuk workflow developer, ditambah mode Research, Projects tanpa batas, extended thinking, dan integrasi Microsoft 365.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 1280,
    priceIdr: 326000,
    priceUsd: 19.64,
    priceUnit: "/bln",
    brand: "claude",
    features: [
      "Semua model Claude (Sonnet 4.6 & Opus 4.7)",
      "Claude Code, Cowork, Skills & MCP",
      "Research, Projects tanpa batas, extended thinking",
      "Integrasi Microsoft 365 & voice mode"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 16,
    tiers: [
      {
            "label": "1 Bulan",
            "price": 326000,
            "priceIntl": 1847,
            "priceUsd": 19.64
      },
      {
            "label": "1 Tahun",
            "price": 3325200,
            "note": "Hemat ~17%",
            "priceIntl": 18840,
            "priceUsd": 200.31
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // [3/19] Claude Max 5x (AI ASSISTANT)
  {
    id: "claude-max-5x",
    name: "Claude Max 5x",
    category: "AI ASSISTANT",
    vendor: "Anthropic",
    subCategory: "ANTHROPIC",
    categoryBadgeText: "Anthropic",
    durationBadge: "1BLN",
    badgeStyle: 'outline',
    tagline: "Kapasitas 5x lipat Claude Pro untuk pengguna intensif.",
    description: "Kapasitas pemakaian 5x lipat dibanding Claude Pro dengan prioritas akses saat traffic tinggi. Cocok untuk pengguna harian intensif yang sering kena limit di paket Pro, dengan akses penuh ke Opus 4.7 dan seluruh tooling termasuk Claude Code.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 420,
    priceIdr: 1630000,
    priceUsd: 98.19,
    priceUnit: "/bln",
    brand: "claude",
    features: [
      "Kapasitas pemakaian 5x lipat Claude Pro",
      "Prioritas akses saat traffic tinggi",
      "Cocok untuk pengguna harian intensif",
      "Akses penuh Opus 4.7 + seluruh tooling"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 17,
    tiers: [
      {
            "label": "1 Bulan",
            "price": 1630000,
            "priceIntl": 9235,
            "priceUsd": 98.19
      },
      {
            "label": "1 Tahun",
            "price": 17604000,
            "note": "Hemat ~10%",
            "priceIntl": 99739,
            "priceUsd": 1060.48
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [4/19] Claude Max 20x (AI ASSISTANT)
  {
    id: "claude-max-20x",
    name: "Claude Max 20x",
    category: "AI ASSISTANT",
    vendor: "Anthropic",
    subCategory: "ANTHROPIC",
    categoryBadgeText: "Anthropic",
    durationBadge: "1BLN",
    badgeStyle: 'outline',
    tagline: "Kelas power user — kapasitas 20x lipat Claude Pro.",
    description: "Kapasitas pemakaian 20x lipat dibanding Claude Pro — kelas power user. Ideal untuk menjalankan beberapa instance Claude Code paralel, dengan prioritas tertinggi dan akses penuh seluruh model dan fitur. Disebut deal terbaik di pasar untuk single power user.",
    isPrivate: true,
    rating: 5,
    soldCount: 260,
    priceIdr: 3260000,
    priceUsd: 196.39,
    priceUnit: "/bln",
    brand: "claude",
    features: [
      "Kapasitas pemakaian 20x lipat Claude Pro",
      "Jalankan beberapa instance Claude Code paralel",
      "Prioritas tertinggi di antara semua tier",
      "Akses penuh seluruh model & fitur"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 16,
    tiers: [
      {
            "label": "1 Bulan",
            "price": 3260000,
            "priceIntl": 18470,
            "priceUsd": 196.39
      },
      {
            "label": "1 Tahun",
            "price": 35208000,
            "note": "Hemat ~10%",
            "priceIntl": 199479,
            "priceUsd": 2120.96
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // [5/19] Google AI Pro (AI ASSISTANT)
  {
    id: "google-ai-pro",
    name: "Google AI Pro",
    category: "AI ASSISTANT",
    vendor: "Google",
    subCategory: "GOOGLE",
    categoryBadgeText: "Google",
    durationBadge: "12BLN",
    badgeStyle: 'outline',
    tagline: "Gemini 3 Pro dengan integrasi penuh ekosistem Google.",
    description: "Akses penuh Gemini 3 Pro dengan fitur lanjutan seperti Deep Research dan Nano Banana Pro. Kuota lebih tinggi dari tier gratis, integrasi Gmail, Docs, dan Workspace, bonus YouTube Premium Lite, serta storage Google One yang besar. Tersedia dalam paket berlangganan 12 dan 18 bulan.",
    isPrivate: true,
    rating: 4.8,
    soldCount: 180,
    priceIdr: 3520800,
    priceUsd: 212.1,
    priceUnit: "/12 bln",
    brand: "google",
    features: [
      "Gemini 3 Pro + Deep Research & Nano Banana Pro",
      "Integrasi Gmail, Docs & Workspace",
      "Bonus YouTube Premium Lite",
      "Storage Google One besar"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "12 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 5,
    tiers: [
      {
            "label": "12 Bulan",
            "price": 3520800,
            "note": "Hemat ~10%",
            "priceIntl": 19948,
            "priceUsd": 212.1
      },
      {
            "label": "18 Bulan",
            "price": 5040000,
            "note": "Paling hemat ~14%",
            "priceIntl": 28555,
            "priceUsd": 303.61
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [6/19] Google AI Ultra (AI ASSISTANT)
  {
    id: "google-ai-ultra",
    name: "Google AI Ultra",
    category: "AI ASSISTANT",
    vendor: "Google",
    subCategory: "GOOGLE",
    categoryBadgeText: "Google",
    durationBadge: "1BLN",
    badgeStyle: 'outline',
    tagline: "Limit tertinggi Gemini + Veo, Deep Think, dan agentic tools.",
    description: "Limit pemakaian 5x lebih tinggi dari AI Pro (hingga 20x di tier teratas). Akses awal fitur canggih: Deep Think, Gemini Spark, Veo untuk video generation, dan Flow. Termasuk storage 20 TB, YouTube Premium Lite, dan agentic tools seperti Project Mariner.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 310,
    priceIdr: 1629000,
    priceUsd: 98.13,
    priceUnit: "/bln",
    brand: "google",
    features: [
      "Limit 5x–20x lebih tinggi dari AI Pro",
      "Deep Think, Gemini Spark, Veo & Flow",
      "Storage 20 TB + YouTube Premium Lite",
      "Agentic tools (Project Mariner / Agent Mode)"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "Instant 1-3 Menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 13,
    tiers: [
      {
            "label": "1 Bulan",
            "price": 1629000,
            "priceIntl": 9229,
            "priceUsd": 98.13
      },
      {
            "label": "1 Tahun",
            "price": 17593200,
            "note": "Hemat ~10%",
            "priceIntl": 99678,
            "priceUsd": 1059.83
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // Gemini Ultra 20X (24 Bulan Promo)
  {
    id: "gemini-ultra-20x-24bln-flash",
    name: "Gemini Ultra 20X",
    category: "AI ASSISTANT",
    vendor: "Google",
    subCategory: "GOOGLE",
    categoryBadgeText: "NEW 20X",
    durationBadge: "24BLN",
    badgeStyle: "outline",
    tagline: "Gemini Ultra 20X kapasitas 20x lipat dengan masa aktif 24 bulan.",
    description: "Akun Gemini Ultra 20X Private resmi dengan kapasitas 20x lipat, akses penuh fitur unggulan Google AI (Deep Think, Veo, Flow, Storage 20 TB), dan masa aktif 24 bulan.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 85,
    priceIdr: 1200100,
    originalPriceIdr: 81576000,
    discountPercent: 99,
    priceUsd: 72.30,
    originalPriceUsd: 4914.22,
    priceUnit: "/24 bln",
    inFlashSaleBatch: 1,
    brand: "google",
    features: [
      "Kapasitas 20x Lipat Ultra Tier",
      "Masa aktif 24 Bulan",
      "Deep Think, Veo & Storage 20 TB",
      "Garansi Penuh 100%"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Kapasitas": "20X Ultra Tier",
      "Durasi": "24 Bulan",
      "Garansi": "Garansi Penuh 100%"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 7,
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [7/19] ChatGPT Plus (AI ASSISTANT)
  {
    id: "chatgpt-plus",
    name: "ChatGPT Plus",
    category: "AI ASSISTANT",
    vendor: "OpenAI",
    subCategory: "OPENAI",
    categoryBadgeText: "OpenAI",
    durationBadge: "1BLN",
    badgeStyle: 'outline',
    tagline: "Akses GPT-5.5 dengan limit tinggi, Sora, dan Agent Mode.",
    description: "Akses GPT-5.5 (model flagship default) dengan limit mingguan tinggi dan bebas iklan. Termasuk Deep Research (10 run/bulan), Sora untuk video, Codex, Agent Mode, image generation 2.0, advanced voice mode, Custom GPTs, dan context window besar (~320 halaman teks).",
    isPrivate: true,
    rating: 4.8,
    soldCount: 940,
    priceIdr: 326000,
    priceUsd: 19.64,
    priceUnit: "/bln",
    brand: "chatgpt",
    features: [
      "GPT-5.5 flagship, limit mingguan tinggi, bebas iklan",
      "Deep Research, Sora (video), Codex & Agent Mode",
      "Image generation 2.0 + advanced voice mode",
      "Context window ~320 halaman per percakapan"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "Instant 1-3 Menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 4,
    tiers: [
      {
            "label": "1 Bulan",
            "price": 326000,
            "priceIntl": 1847,
            "priceUsd": 19.64
      },
      {
            "label": "1 Tahun",
            "price": 3520800,
            "note": "Hemat ~10%",
            "priceIntl": 19948,
            "priceUsd": 212.1
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [8/19] Kiro AI (DEVELOPER)
  {
    id: "kiro-ai",
    name: "Kiro AI",
    category: "DEVELOPER",
    vendor: "Kiro",
    subCategory: "KIRO",
    categoryBadgeText: "Kiro",
    durationBadge: "PRO — 1.000 KREDIT",
    badgeStyle: 'outline',
    tagline: "AI IDE spec-driven bertenaga Opus 4.8 dari AWS.",
    description: "AI IDE berbasis spec-driven workflow yang membawa rigor engineering ke AI coding. Dilengkapi agent hooks untuk otomatisasi test, dokumentasi, dan scan saat event terjadi, sistem pay-as-you-go ($0.04/kredit) agar kerja tak berhenti mendadak, dan akses penuh Opus 4.8.",
    isPrivate: true,
    rating: 4.8,
    soldCount: 190,
    priceIdr: 326000,
    priceUsd: 19.64,
    priceUnit: "/bln",
    brand: "kiro",
    features: [
      "Spec-driven workflow — rigor engineering untuk AI coding",
      "Agent hooks: otomatisasi test, docs & scan",
      "Pay-as-you-go $0.04/kredit, kerja tak berhenti",
      "Akses penuh Opus 4.8"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "PRO — 1.000 KREDIT",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "Instant 1-3 Menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 15,
    tiers: [
      {
            "label": "Pro — 1.000 kredit",
            "price": 326000,
            "priceIntl": 1847,
            "priceUsd": 19.64
      },
      {
            "label": "Pro+ — 2.000 kredit",
            "price": 652000,
            "priceIntl": 3694,
            "priceUsd": 39.28
      },
      {
            "label": "Power — 10.000 kredit",
            "price": 3260000,
            "note": "Power user",
            "priceIntl": 18470,
            "priceUsd": 196.39
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // [9/19] Cursor (DEVELOPER)
  {
    id: "cursor",
    name: "Cursor",
    category: "DEVELOPER",
    vendor: "Anysphere",
    subCategory: "ANYSPHERE",
    categoryBadgeText: "Anysphere",
    durationBadge: "PRO",
    badgeStyle: 'outline',
    tagline: "AI code editor tercepat dengan Agent & tab completion pintar.",
    description: "Cursor adalah AI code editor (berbasis VS Code) dengan tab completion super cepat, Agent mode untuk menyelesaikan tugas lintas-file secara otomatis, dan akses ke model frontier (Claude, GPT, Gemini). Tiap paket berbayar menyertakan kuota kredit pemakaian model premium senilai harga paketnya.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 650,
    priceIdr: 326000,
    priceUsd: 19.64,
    priceUnit: "/bln",
    brand: "cursor",
    features: [
      "Tab completion super cepat & Auto mode tanpa batas",
      "Agent mode untuk tugas lintas-file otomatis",
      "Akses model frontier (Claude, GPT, Gemini)",
      "Kredit pemakaian model premium sesuai paket"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "PRO",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "Instant 1-3 Menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 18,
    tiers: [
      {
            "label": "Pro",
            "price": 326000,
            "priceIntl": 1847,
            "priceUsd": 19.64
      },
      {
            "label": "Pro+",
            "price": 978000,
            "note": "Kredit 3x Pro",
            "priceIntl": 5541,
            "priceUsd": 58.92
      },
      {
            "label": "Ultra",
            "price": 3260000,
            "note": "Multiplier 20x",
            "priceIntl": 18470,
            "priceUsd": 196.39
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [10/19] Qoder (DEVELOPER)
  {
    id: "qoder",
    name: "Qoder",
    category: "DEVELOPER",
    vendor: "Alibaba",
    subCategory: "ALIBABA",
    categoryBadgeText: "Alibaba",
    durationBadge: "PRO",
    badgeStyle: 'outline',
    tagline: "Platform coding agentik dengan Quest Mode & Repo Wiki.",
    description: "Qoder adalah platform coding agentik dari Alibaba untuk pengembangan software nyata. Dilengkapi Quest Mode untuk delegasi tugas otonom, Repo Wiki yang membuat dokumentasi otomatis, completion & edit tanpa batas, serta sistem kredit untuk chat dan permintaan agent sesuai paket.",
    isPrivate: true,
    rating: 4.8,
    soldCount: 140,
    priceIdr: 326000,
    priceUsd: 19.64,
    priceUnit: "/bln",
    brand: "qoder",
    features: [
      "Quest Mode — delegasi tugas otonom",
      "Repo Wiki — dokumentasi otomatis",
      "Completion & edit tanpa batas",
      "Kredit chat & agent sesuai paket"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "PRO",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "Instant 1-3 Menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 5,
    tiers: [
      {
            "label": "Pro",
            "price": 326000,
            "note": "2.000 kredit",
            "priceIntl": 1847,
            "priceUsd": 19.64
      },
      {
            "label": "Pro+",
            "price": 978000,
            "note": "Kuota lebih besar",
            "priceIntl": 5541,
            "priceUsd": 58.92
      },
      {
            "label": "Ultra",
            "price": 3260000,
            "note": "20.000 kredit",
            "priceIntl": 18470,
            "priceUsd": 196.39
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // [11/19] Leonardo AI Pro (AI IMAGE)
  {
    id: "leonardo-ai-pro",
    name: "Leonardo AI Pro",
    category: "AI IMAGE",
    vendor: "Leonardo",
    subCategory: "LEONARDO",
    categoryBadgeText: "Leonardo",
    durationBadge: "1BLN",
    badgeStyle: 'outline',
    tagline: "Image generation kelas pro + akses Seedance 2.0.",
    description: "Tier Artisan Leonardo AI (umumnya disebut Pro) dengan 25.000 kredit. AI image generation kelas pro: Phoenix, PhotoReal v2, Alchemy Refiner tanpa biaya per-use, akses model video pihak ketiga termasuk Seedance, Veo 3, Sora 2, dan Kling, plus Consistent Character Engine, LoRA training, dan Unified Canvas.",
    isPrivate: true,
    rating: 4.7,
    soldCount: 280,
    priceIdr: 489000,
    priceUsd: 29.46,
    priceUnit: "/bln",
    brand: "leonardo",
    features: [
      "Phoenix, PhotoReal v2 & Alchemy Refiner",
      "Akses Seedance, Veo 3, Sora 2 & Kling",
      "Consistent Character Engine + LoRA training",
      "Unified Canvas: inpainting & outpainting"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "ARTISAN — 1 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "Instant 1-3 Menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 13,
    tiers: [
      {
            "label": "Artisan — 1 Bulan",
            "price": 489000,
            "priceIntl": 2771,
            "priceUsd": 29.46
      },
      {
            "label": "Artisan — Tahunan",
            "price": 391000,
            "note": "Per bln, hemat 20%",
            "priceIntl": 2215,
            "priceUsd": 23.55
      },
      {
            "label": "Maestro — 1 Bulan",
            "price": 978000,
            "note": "60.000 kredit",
            "priceIntl": 5541,
            "priceUsd": 58.92
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [12/19] Spotify Premium (HIBURAN)
  {
    id: "spotify-premium",
    name: "Spotify Premium",
    category: "HIBURAN",
    vendor: "Spotify",
    subCategory: "SPOTIFY",
    categoryBadgeText: "Spotify",
    durationBadge: "3BLN",
    badgeStyle: 'outline',
    tagline: "Dengarkan musik tanpa iklan dan bisa diputar offline.",
    description: "Spotify Premium dengan pemutaran tanpa iklan, kualitas audio tinggi, skip tanpa batas, dan download lagu untuk didengarkan offline.",
    isPrivate: true,
    rating: 0,
    soldCount: 310,
    priceIdr: 20000,
    priceUsd: 1.2,
    priceUnit: "/3 bln",
    brand: "spotify",
    features: [
      "Musik tanpa iklan",
      "Download dan putar offline",
      "Kualitas audio tinggi"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "3 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 5,
    tiers: [
      {
            "label": "3 Bulan",
            "price": 20000,
            "priceIntl": 113,
            "priceUsd": 1.2
      },
      {
            "label": "1 Tahun",
            "price": 123000,
            "priceIntl": 697,
            "priceUsd": 7.41
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // [13/19] CapCut Pro (HIBURAN)
  {
    id: "capcut-pro",
    name: "CapCut Pro",
    category: "HIBURAN",
    vendor: "ByteDance",
    subCategory: "BYTEDANCE",
    categoryBadgeText: "ByteDance",
    durationBadge: "7 HARI",
    badgeStyle: 'outline',
    tagline: "Edit video tanpa watermark dengan seluruh fitur Pro.",
    description: "CapCut Pro untuk editing video, template premium, efek, filter, dan ekspor tanpa watermark. Pilih paket 7 hari atau 30 hari sesuai kebutuhan.",
    isPrivate: true,
    rating: 0,
    soldCount: 420,
    priceIdr: 11000,
    priceUsd: 0.66,
    priceUnit: "/7 hari",
    brand: "capcut",
    features: [
      "Seluruh fitur CapCut Pro",
      "Template dan efek premium",
      "Ekspor tanpa watermark"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "7 HARI",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 5,
    tiers: [
      {
            "label": "7 Hari",
            "price": 11000,
            "priceIntl": 62,
            "priceUsd": 0.66
      },
      {
            "label": "30 Hari",
            "price": 351000,
            "priceIntl": 1989,
            "priceUsd": 21.14
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [14/19] Netflix Premium 4K (HIBURAN)
  {
    id: "netflix-premium-4k",
    name: "Netflix Premium 4K",
    category: "HIBURAN",
    vendor: "Netflix",
    subCategory: "NETFLIX",
    categoryBadgeText: "Netflix",
    durationBadge: "1 PROFIL PRIVATE",
    badgeStyle: 'outline',
    tagline: "Streaming film dan serial Netflix hingga kualitas 4K.",
    description: "Netflix Premium 4K tersedia dalam pilihan profil private atau akses sharing. Pilih paket yang sesuai pada halaman produk.",
    isPrivate: true,
    rating: 0,
    soldCount: 560,
    priceIdr: 35000,
    priceUsd: 2.11,
    priceUnit: "/bln",
    brand: "netflix",
    features: [
      "Kualitas hingga Ultra HD 4K",
      "Film dan serial Netflix",
      "Pilihan private atau sharing"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 PROFIL PRIVATE",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 4,
    tiers: [
      {
            "label": "1 Profil Private",
            "price": 35000,
            "priceIntl": 198,
            "priceUsd": 2.11
      },
      {
            "label": "Sharing",
            "price": 8200,
            "priceIntl": 46,
            "priceUsd": 0.49
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // [15/19] iCloud 1TB (CLOUD STORAGE)
  {
    id: "icloud-1tb",
    name: "iCloud 1TB",
    category: "CLOUD STORAGE",
    vendor: "Apple",
    subCategory: "APPLE",
    categoryBadgeText: "Apple",
    durationBadge: "1THN",
    badgeStyle: 'outline',
    tagline: "Penyimpanan cloud 1 TB untuk satu tahun.",
    description: "Kapasitas iCloud 1 TB selama satu tahun untuk menyimpan foto, video, dokumen, dan backup perangkat Apple.",
    isPrivate: true,
    rating: 0,
    soldCount: 110,
    priceIdr: 320000,
    priceUsd: 19.28,
    priceUnit: "/thn",
    brand: "apple",
    features: [
      "Kapasitas 1 TB",
      "Masa aktif 1 tahun",
      "Backup dan sinkronisasi perangkat"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 TAHUN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 18,
    tiers: [
      {
            "label": "1 Tahun",
            "price": 320000,
            "priceIntl": 1813,
            "priceUsd": 19.28
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [16/19] Viu Premium (HIBURAN)
  {
    id: "viu-premium",
    name: "Viu Premium",
    category: "HIBURAN",
    vendor: "Viu",
    subCategory: "VIU",
    categoryBadgeText: "Viu",
    durationBadge: "1THN",
    badgeStyle: 'outline',
    tagline: "Nonton drama Asia favorit tanpa gangguan iklan.",
    description: "Viu Premium satu tahun untuk menikmati drama Korea, anime, dan tayangan Asia dengan akses premium.",
    isPrivate: true,
    rating: 0,
    soldCount: 95,
    priceIdr: 25000,
    priceUsd: 1.51,
    priceUnit: "/thn",
    brand: "viu",
    features: [
      "Masa aktif 1 tahun",
      "Konten premium Viu",
      "Tayangan drama dan hiburan Asia"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 TAHUN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 2,
    tiers: [
      {
            "label": "1 Tahun",
            "price": 25000,
            "priceIntl": 142,
            "priceUsd": 1.51
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // [17/19] Prime Video (HIBURAN)
  {
    id: "prime-video",
    name: "Prime Video",
    category: "HIBURAN",
    vendor: "Amazon",
    subCategory: "AMAZON",
    categoryBadgeText: "Amazon",
    durationBadge: "30 HARI",
    badgeStyle: 'outline',
    tagline: "Streaming film dan serial Amazon Prime Video.",
    description: "Akses Prime Video untuk menikmati film, serial original Amazon, dan berbagai tayangan populer dalam pilihan 30 hari atau satu tahun.",
    isPrivate: true,
    rating: 0,
    soldCount: 140,
    priceIdr: 23000,
    priceUsd: 1.39,
    priceUnit: "/30 hari",
    brand: "amazon",
    features: [
      "Film dan serial Prime Video",
      "Amazon Originals",
      "Pilihan 30 hari atau 1 tahun"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "30 HARI",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 5,
    tiers: [
      {
            "label": "30 Hari",
            "price": 23000,
            "priceIntl": 130,
            "priceUsd": 1.39
      },
      {
            "label": "1 Tahun",
            "price": 52000,
            "priceIntl": 295,
            "priceUsd": 3.13
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [18/19] Alight Motion Pro (KREATIF)
  {
    id: "alight-motion-pro",
    name: "Alight Motion Pro",
    category: "KREATIF",
    vendor: "Alight Creative",
    subCategory: "ALIGHT CREATIVE",
    categoryBadgeText: "Alight Creative",
    durationBadge: "1THN",
    badgeStyle: 'outline',
    tagline: "Motion graphics dan video editing versi Pro.",
    description: "Alight Motion Pro satu tahun dengan fitur motion graphics, visual effects, keyframe animation, dan ekspor tanpa watermark.",
    isPrivate: true,
    rating: 0,
    soldCount: 185,
    priceIdr: 5000,
    priceUsd: 0.3,
    priceUnit: "/thn",
    brand: "alight",
    features: [
      "Masa aktif 1 tahun",
      "Fitur motion graphics Pro",
      "Ekspor tanpa watermark"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 TAHUN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 5,
    tiers: [
      {
            "label": "1 Tahun",
            "price": 5000,
            "priceIntl": 28,
            "priceUsd": 0.3
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // [19/19] YouTube Premium (HIBURAN)
  {
    id: "youtube-premium",
    name: "YouTube Premium",
    category: "HIBURAN",
    vendor: "Google",
    subCategory: "GOOGLE",
    categoryBadgeText: "Google",
    durationBadge: "30 HARI",
    badgeStyle: 'outline',
    tagline: "YouTube tanpa iklan, background play, dan download offline.",
    description: "YouTube Premium dengan video tanpa iklan, background play, download offline, dan akses YouTube Music Premium.",
    isPrivate: true,
    rating: 0,
    soldCount: 620,
    priceIdr: 10000,
    priceUsd: 0.6,
    priceUnit: "/30 hari",
    brand: "youtube",
    features: [
      "YouTube tanpa iklan",
      "Background play dan download offline",
      "YouTube Music Premium"
],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "30 HARI",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "10–20 menit"
},
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10–20 menit",
    availableStock: 5,
    tiers: [
      {
            "label": "30 Hari",
            "price": 10000,
            "priceIntl": 57,
            "priceUsd": 0.6
      },
      {
            "label": "1 Tahun",
            "price": 58000,
            "priceIntl": 329,
            "priceUsd": 3.49
      }
],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // [NEW] ChatGPT Plus 1BLN OpenAI Promo
  {
    id: "chatgpt-plus-1bln-openai",
    name: "ChatGPT Plus",
    category: "AI ASSISTANT",
    vendor: "OpenAI",
    subCategory: "OPENAI",
    categoryBadgeText: "OPENAI",
    durationBadge: "1BLN",
    badgeStyle: 'outline',
    tagline: "Akun Private - No Sharing - No Invite • GPT-5.x + reasoning.",
    description: "Akun ChatGPT Plus 1 Bulan resmi (Akun Private - No Sharing - No Invite) dengan akses GPT-5.x + reasoning, fitur Plus lengkap, garansi penuh masa aktif, dan proses instan otomatis.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 431,
    priceIdr: 35000,
    originalPriceIdr: 326000,
    discountPercent: 89,
    priceUsd: 2.11,
    originalPriceUsd: 19.64,
    priceUnit: "/1 bln",
    brand: "chatgpt",
    inFlashSaleBatch: 1,
    features: [
      "GPT-5.x + reasoning",
      "Akses penuh fitur Plus",
      "Akun private no sharing",
      "Garansi penuh masa aktif & proses instan otomatis"
    ],
    specs: {
      "Brand": "OpenAI",
      "Tipe Akun": "Akun Private - No Sharing - No Invite",
      "Durasi": "1 Bulan (1BLN)",
      "Garansi": "Garansi Penuh Masa Aktif",
      "Pengiriman": "Proses Instan Otomatis"
    },
    warrantyText: "Garansi penuh masa aktif",
    deliveryTime: "Proses instan otomatis",
    availableStock: 4,
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  }

];

/**
 * 20 VERIFIED FLASH SALE PRODUCTS (Single Source of Truth for Flash Sale)
 * 1. Gemini (3): Gemini Pro Private Head (1bln), Gemini Pro (1bln), Gemini Ultra (6bln)
 * 2. Claude (5): Claude Pro (1bln), Claude Pro (3bln), Claude Max 5X (1bln), Claude Max 5X (3bln), Claude Max 20X (1bln)
 * 3. Cursor (3): Cursor Pro, Cursor Pro+, Cursor Ultra
 * 4. Higgsfield (3): Higgsfield Basic (1bln), Higgsfield Max (1bln), Higgsfield Pro (1bln)
 * 5. Kiro (1): Kiro IDE
 * 6. ChatGPT (5): ChatGPT Plus (1bln), ChatGPT Plus (3bln), ChatGPT Pro (1bln), ChatGPT Pro Private (3bln), ChatGPT Pro Private (4bln)
 */
export const FLASH_SALE_PRODUCTS: Product[] = [
  // --- GEMINI (3) ---
  {
    id: "gemini-pro-private-head-1bln",
    name: "Gemini Pro Private Head",
    category: "Gemini",
    categoryBadgeText: "BEST SELLER",
    durationBadge: "18BLN",
    priceIdr: 30000,
    originalPriceIdr: 90000,
    discountPercent: 67,
    priceUsd: 1.81,
    originalPriceUsd: 5.42,
    availableStock: 4,
    rating: 4.8,
    soldCount: 380,
    inFlashSaleBatch: 1,
    brand: "google",
    tagline: "Gemini Pro akun private head dengan masa aktif 18 bulan.",
    description: "Akun Gemini Pro Private Head masa aktif 18 bulan langsung aktif.",
    isPrivate: true,
    priceUnit: "/18 bln",
    badgeStyle: "outline",
    features: [
      "Masa aktif 18 Bulan",
      "Private Head Account",
      "Full Ekosistem Google",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Private Head",
      "Durasi": "18 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "gemini-pro-promo-1bln",
    name: "Gemini Pro",
    category: "Gemini",
    durationBadge: "1BLN",
    priceIdr: 80000,
    originalPriceIdr: 242424,
    discountPercent: 67,
    priceUsd: 4.82,
    originalPriceUsd: 14.6,
    availableStock: 15,
    rating: 4.9,
    soldCount: 240,
    inFlashSaleBatch: 2,
    brand: "google",
    tagline: "Gemini Pro private untuk pemakaian 1 bulan.",
    description: "Gemini Pro akun private dengan masa aktif 1 bulan.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Gemini Pro penuh",
      "Masa aktif 1 bulan",
      "Akun private no sharing",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },
  {
    id: "gemini-ultra-6m-flash",
    name: "Gemini Ultra",
    category: "Gemini",
    durationBadge: "3BLN",
    priceIdr: 250000,
    originalPriceIdr: 9600100,
    discountPercent: 97,
    priceUsd: 15.06,
    originalPriceUsd: 578.32,
    availableStock: 2,
    rating: 4.9,
    soldCount: 190,
    inFlashSaleBatch: 1,
    brand: "google",
    tagline: "Promo spesial Gemini Ultra — model terunggul Google 3 Bulan & 6 Bulan.",
    description: "unlock model antigravity :\n- carbon\n- neon\n- hydrogen\n- argon\n- claude opus/sonnet 5.5\n- gpt-oss",
    isPrivate: true,
    priceUnit: "/3 bln",
    badgeStyle: "outline",
    features: [
      "Gemini Ultra Flagship",
      "Veo & Deep Think",
      "Storage 20 TB",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Private Resmi",
      "Durasi": "3 Bulan / 6 Bulan"
    },
    tiers: [
      {
        label: "3 Bulan",
        price: 250000,
        priceUsd: 15.06
      },
      {
        label: "6 Bulan",
        price: 551000,
        priceUsd: 33.19
      }
    ],
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "gemini-ultra-20x-24bln-flash",
    name: "Gemini Ultra 20X",
    category: "Gemini",
    categoryBadgeText: "NEW 20X",
    durationBadge: "24BLN",
    priceIdr: 1200100,
    originalPriceIdr: 81576000,
    discountPercent: 99,
    priceUsd: 72.30,
    originalPriceUsd: 4914.22,
    availableStock: 7,
    rating: 4.9,
    soldCount: 85,
    inFlashSaleBatch: 1,
    brand: "google",
    tagline: "Gemini Ultra 20X kapasitas 20x lipat dengan masa aktif 24 bulan.",
    description: "Akun Gemini Ultra 20X Private resmi dengan kapasitas 20x lipat, akses penuh fitur unggulan Google AI (Deep Think, Veo, Flow, Storage 20 TB), dan masa aktif 24 bulan.",
    isPrivate: true,
    priceUnit: "/24 bln",
    badgeStyle: "outline",
    features: [
      "Kapasitas 20x Lipat Ultra Tier",
      "Masa aktif 24 Bulan",
      "Deep Think, Veo & Storage 20 TB",
      "Garansi Penuh 100%"
    ],
    specs: {
      "Tipe Akun": "Private Resmi",
      "Kapasitas": "20X Ultra Tier",
      "Durasi": "24 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // --- CLAUDE (5) ---
  {
    id: "claude-pro-flash",
    name: "Claude Pro",
    category: "Claude",
    durationBadge: "1BLN",
    priceIdr: 80000,
    originalPriceIdr: 326000,
    discountPercent: 75,
    priceUsd: 4.82,
    originalPriceUsd: 19.64,
    availableStock: 3,
    rating: 4.9,
    soldCount: 520,
    inFlashSaleBatch: 1,
    brand: "claude",
    tagline: "Promos spesial Claude Pro — hemat banyak.",
    description: "Akses ke Opus 4.7 dan Sonnet 4.6 dengan Claude Code dan Projects.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Opus 4.7 & Sonnet 4.6",
      "Claude Code & Projects",
      "Extended Thinking",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "claude-pro-promo-3bln",
    name: "Claude Pro",
    category: "Claude",
    durationBadge: "3BLN",
    priceIdr: 125000,
    originalPriceIdr: 378788,
    discountPercent: 67,
    priceUsd: 7.53,
    originalPriceUsd: 22.82,
    availableStock: 25,
    rating: 4.9,
    soldCount: 310,
    inFlashSaleBatch: 2,
    brand: "claude",
    tagline: "Promo spesial Claude Pro durasi 3 bulan, hemat maksimal.",
    description: "Semua model Claude, Claude Code & Projects akun private.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Semua model Claude",
      "Durasi 3 Bulan",
      "Claude Code & Projects",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Private Resmi",
      "Durasi": "3 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },
  {
    id: "claude-max-5x-1bln-flash",
    name: "Claude Max 5X",
    category: "Claude",
    durationBadge: "1BLN",
    priceIdr: 251000,
    originalPriceIdr: 1630000,
    discountPercent: 85,
    priceUsd: 15.12,
    originalPriceUsd: 98.19,
    availableStock: 13,
    rating: 4.9,
    soldCount: 410,
    inFlashSaleBatch: 1,
    brand: "claude",
    tagline: "Promos spesial Claude Max 5x — kapasitas 5x lipat.",
    description: "Kapasitas pemakaian 5x lipat dibanding Claude Pro durasi 1 bulan.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Kapasitas 5x Lipat",
      "Durasi 1 Bulan",
      "Opus 4.7 Lengkap",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Private Resmi",
      "Durasi": "1 Bulan / 3 Bulan / 6 Bulan / 1 Tahun"
    },
    tiers: [
      {
        label: "1 Bulan",
        price: 251000,
        priceUsd: 15.12
      },
      {
        label: "3 Bulan",
        price: 381000,
        priceUsd: 22.95
      },
      {
        label: "6 Bulan",
        price: 800000,
        priceUsd: 48.19
      },
      {
        label: "1 Tahun",
        price: 1000000,
        priceUsd: 60.24,
        note: "Paling hemat"
      }
    ],
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "claude-max-5x-3bln-flash",
    name: "Claude Max 5X",
    category: "Claude",
    durationBadge: "3BLN",
    priceIdr: 381000,
    originalPriceIdr: 1630000,
    discountPercent: 77,
    priceUsd: 22.95,
    originalPriceUsd: 98.19,
    availableStock: 13,
    rating: 5,
    soldCount: 290,
    inFlashSaleBatch: 1,
    brand: "claude",
    tagline: "Promos spesial Claude Max 5x — kapasitas 5x durasi 3 bulan.",
    description: "Kapasitas pemakaian 5x lipat dibanding Claude Pro durasi 3 bulan.",
    isPrivate: true,
    priceUnit: "/3 bln",
    badgeStyle: "outline",
    features: [
      "Kapasitas 5x Lipat",
      "Pilihan 3 Bulan, 6 Bulan, 1 Tahun",
      "Opus 4.7 Lengkap",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Private Resmi",
      "Durasi": "3 Bulan / 6 Bulan / 1 Tahun"
    },
    tiers: [
      {
        label: "3 Bulan",
        price: 381000,
        priceUsd: 22.95
      },
      {
        label: "6 Bulan",
        price: 800000,
        priceUsd: 48.19
      },
      {
        label: "1 Tahun",
        price: 1000000,
        priceUsd: 60.24,
        note: "Paling hemat"
      }
    ],
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "claude-max-20x-promo-1bln",
    name: "Claude Max 20X",
    category: "Claude",
    durationBadge: "1BLN",
    priceIdr: 1000000,
    originalPriceIdr: 3030303,
    discountPercent: 67,
    priceUsd: 60.24,
    originalPriceUsd: 182.55,
    availableStock: 8,
    rating: 5,
    soldCount: 180,
    inFlashSaleBatch: 2,
    brand: "claude",
    tagline: "Promo spesial Claude Max 20x — power user kapasitas 20x lipat.",
    description: "Limit 20× Claude Pro untuk power user dan coding berskala besar.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Limit 20× Claude Pro",
      "Power user kelas atas",
      "Akses model Opus & Sonnet",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // --- CURSOR (3) ---
  {
    id: "cursor-promo-pro",
    name: "Cursor Pro",
    category: "Cursor",
    durationBadge: "1BLN",
    priceIdr: 50000,
    originalPriceIdr: 151515,
    discountPercent: 67,
    priceUsd: 3.01,
    originalPriceUsd: 9.13,
    availableStock: 20,
    rating: 4.9,
    soldCount: 340,
    inFlashSaleBatch: 2,
    brand: "cursor",
    tagline: "Promo spesial Cursor Pro Standard — AI code editor tercepat.",
    description: "Tab completion super cepat dan agent mode multi-file.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Tab completion super cepat",
      "Agent mode multi-file",
      "Akun private no sharing",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "cursor-promo-proplus",
    name: "Cursor Pro+",
    category: "Cursor",
    durationBadge: "1BLN",
    priceIdr: 100000,
    originalPriceIdr: 303030,
    discountPercent: 67,
    priceUsd: 6.02,
    originalPriceUsd: 18.25,
    availableStock: 15,
    rating: 4.9,
    soldCount: 220,
    inFlashSaleBatch: 2,
    brand: "cursor",
    tagline: "Promo spesial Cursor Pro+ — kuota kredit 3× lebih banyak.",
    description: "Kredit 3× Pro dengan model frontier penuh.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Kredit 3× Pro",
      "Model frontier penuh",
      "Akun private no sharing",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },
  {
    id: "cursor-promo-ultra",
    name: "Cursor Ultra",
    category: "Cursor",
    durationBadge: "1BLN",
    priceIdr: 250000,
    originalPriceIdr: 757576,
    discountPercent: 67,
    priceUsd: 15.06,
    originalPriceUsd: 45.64,
    availableStock: 10,
    rating: 5,
    soldCount: 150,
    inFlashSaleBatch: 2,
    brand: "cursor",
    tagline: "Promo spesial Cursor Ultra — multiplier 20× model frontier.",
    description: "Multiplier 20× dan prioritas fitur baru terdepan.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Multiplier 20×",
      "Prioritas fitur baru",
      "Akun private no sharing",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // --- HIGGSFIELD (3) ---
  {
    id: "higgsfield-ai-basic",
    name: "Higgsfield Basic",
    category: "Higgsfield",
    durationBadge: "1BLN",
    priceIdr: 31770,
    originalPriceIdr: 158850,
    discountPercent: 80,
    priceUsd: 1.91,
    originalPriceUsd: 9.57,
    availableStock: 6,
    rating: 4.7,
    soldCount: 240,
    inFlashSaleBatch: 2,
    brand: "higgsfield",
    tagline: "Promo spesial Higgsfield AI Basic — video sinematik & gambar generatif.",
    description: "Platform AI video & gambar generatif dengan kontrol penuh. 120 kredit/bulan, Seedance 2.0 Fast & Mini.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "120 kredit/bulan",
      "Unlimited Nano Banana Pro & 2",
      "Parallel 2 video & 2 image",
      "Akun private no sharing"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "higgsfield-ai-max",
    name: "Higgsfield Max",
    category: "Higgsfield",
    categoryBadgeText: "MAX",
    durationBadge: "1BLN",
    priceIdr: 520000,
    originalPriceIdr: 1394350,
    discountPercent: 63,
    priceUsd: 31.33,
    originalPriceUsd: 84,
    availableStock: 4,
    rating: 4.9,
    soldCount: 240,
    inFlashSaleBatch: 2,
    brand: "higgsfield",
    tagline: "Promo spesial Higgsfield AI Max — best value, 1.800 kredit & parallel unlimited.",
    description: "Paket Max best value: 1.800 kredit per bulan, parallel generation tanpa batas, full line-up Seedance 2.5 1080p & 2.0 4K.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "1.800 kredit/bulan",
      "Parallel generations tanpa batas",
      "Full line-up Seedance 2.5 & 2.0",
      "Akun private no sharing"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },
  {
    id: "higgsfield-ai-pro",
    name: "Higgsfield Pro",
    category: "Higgsfield",
    categoryBadgeText: "PRO",
    durationBadge: "1BLN",
    priceIdr: 312000,
    originalPriceIdr: 511850,
    discountPercent: 39,
    priceUsd: 18.8,
    originalPriceUsd: 30.83,
    availableStock: 15,
    rating: 4.8,
    soldCount: 240,
    inFlashSaleBatch: 2,
    brand: "higgsfield",
    tagline: "Promo spesial Higgsfield AI Pro — 600 kredit/bulan & Seedance 2.5/2.0 full.",
    description: "Paket Pro: 600 kredit/bulan, full line-up Seedance 2.5 1080p & 2.0 4K, parallel 3 video & 4 image.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "600 kredit/bulan",
      "Full line-up Seedance 2.5 & 2.0",
      "Parallel 3 video & 4 image",
      "Akun private no sharing"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },

  // --- KIRO (1) ---
  {
    id: "kiro-ai-promo-8000",
    name: "Kiro IDE",
    category: "Kiro",
    durationBadge: "8.000 KREDIT",
    priceIdr: 50000,
    originalPriceIdr: 151515,
    discountPercent: 67,
    priceUsd: 3.01,
    originalPriceUsd: 9.13,
    availableStock: 30,
    rating: 4.8,
    soldCount: 240,
    inFlashSaleBatch: 2,
    brand: "kiro",
    tagline: "Promo spesial Kiro IDE — 8.000 kredit agent spec-driven workflow.",
    description: "8.000 kredit agent AI IDE spec-driven bertenaga Opus 4.8 dari AWS.",
    isPrivate: true,
    priceUnit: "/paket",
    badgeStyle: "outline",
    features: [
      "8.000 kredit agent",
      "Spec-driven workflow",
      "Akun private no sharing",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "8.000 Kredit"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },

  // --- CHATGPT (5) ---
  {
    id: "chatgpt-plus-flash",
    name: "ChatGPT Plus",
    category: "ChatGPT",
    durationBadge: "1BLN",
    priceIdr: 35000,
    originalPriceIdr: 326000,
    discountPercent: 89,
    priceUsd: 2.11,
    originalPriceUsd: 19.64,
    availableStock: 8,
    rating: 4.9,
    soldCount: 420,
    inFlashSaleBatch: 1,
    brand: "chatgpt",
    tagline: "Promos spesial ChatGPT Plus — hemat hingga 89%.",
    description: "Akses GPT-5.5 dengan prioritas traffic tinggi dan fitur multimodal terlengkap.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "GPT-5.5 & Sora Video",
      "Code Interpreter & DALL-E 3",
      "Prioritas Traffic",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "chatgpt-plus-promo-3bln",
    name: "ChatGPT Plus",
    category: "ChatGPT",
    durationBadge: "3BLN",
    priceIdr: 199000,
    originalPriceIdr: 326000,
    discountPercent: 39,
    priceUsd: 11.99,
    originalPriceUsd: 19.64,
    availableStock: 9,
    rating: 4.9,
    soldCount: 310,
    inFlashSaleBatch: 2,
    brand: "chatgpt",
    tagline: "Promo spesial ChatGPT Plus 3 Bulan — hemat ekstra jangka panjang.",
    description: "Akses GPT-5.5 durasi 3 bulan tanpa repot perpanjang tiap bulan.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "GPT-5.5 penuh",
      "Durasi 3 Bulan",
      "Prioritas Traffic",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Private Resmi",
      "Durasi": "3 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "chatgpt-pro-promo-1bln",
    name: "ChatGPT Pro",
    category: "ChatGPT",
    durationBadge: "1BLN",
    priceIdr: 80000,
    originalPriceIdr: 3260000,
    discountPercent: 98,
    priceUsd: 4.82,
    originalPriceUsd: 196.39,
    availableStock: 4,
    rating: 4.9,
    soldCount: 280,
    inFlashSaleBatch: 2,
    brand: "chatgpt",
    tagline: "Promo spesial ChatGPT Pro — mode komputasi maksimal 1 bulan.",
    description: "GPT-5.5 Pro penuh dengan akses komputasi tanpa batas wajar.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "GPT-5.5 Pro penuh",
      "Akses tanpa batas wajar",
      "Akun private no sharing",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "1 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },
  {
    id: "chatgpt-pro-promo-3bln",
    name: "ChatGPT Pro",
    category: "ChatGPT",
    categoryBadgeText: "PRIVATE",
    durationBadge: "3BLN",
    priceIdr: 282000,
    originalPriceIdr: 3260000,
    discountPercent: 91,
    priceUsd: 16.99,
    originalPriceUsd: 196.39,
    availableStock: 4,
    rating: 4.9,
    soldCount: 190,
    inFlashSaleBatch: 2,
    brand: "chatgpt",
    tagline: "Promo spesial ChatGPT Pro Private 3 Bulan — komputasi maksimal tanpa batas.",
    description: "GPT-5.5 Pro penuh durasi 3 bulan akun dedicated private.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "GPT-5.5 Pro penuh",
      "Durasi 3 Bulan",
      "Akun dedicated private",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "3 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  },
  {
    id: "chatgpt-pro-promo-4bln",
    name: "ChatGPT Pro",
    category: "ChatGPT",
    categoryBadgeText: "PRIVATE",
    durationBadge: "4BLN",
    priceIdr: 320000,
    originalPriceIdr: 3260000,
    discountPercent: 90,
    priceUsd: 19.28,
    originalPriceUsd: 196.39,
    availableStock: 15,
    rating: 5,
    soldCount: 140,
    inFlashSaleBatch: 2,
    brand: "chatgpt",
    tagline: "Promo spesial ChatGPT Pro Private 4 Bulan — komputasi maksimal paling hemat.",
    description: "GPT-5.5 Pro penuh durasi 4 bulan komputasi maksimal paling hemat.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "GPT-5.5 Pro penuh",
      "Durasi 4 Bulan",
      "Akun dedicated private",
      "Garansi Penuh"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "4 Bulan"
    },
    warrantyText: "Garansi Penuh 100%",
    deliveryTime: "Instant 1-3 Menit",
    reviews: [INDONESIAN_REVIEWS_POOL[1]]
  },
  {
    id: "chatgpt-plus-1bln-openai",
    name: "ChatGPT Plus",
    category: "ChatGPT",
    vendor: "OpenAI",
    subCategory: "OPENAI",
    categoryBadgeText: "OPENAI",
    durationBadge: "1BLN",
    priceIdr: 35000,
    originalPriceIdr: 326000,
    discountPercent: 89,
    priceUsd: 2.11,
    originalPriceUsd: 19.64,
    availableStock: 4,
    rating: 4.9,
    soldCount: 431,
    inFlashSaleBatch: 1,
    brand: "chatgpt",
    tagline: "Akun Private - No Sharing - No Invite • GPT-5.x + reasoning.",
    description: "Akun ChatGPT Plus 1 Bulan resmi (Akun Private - No Sharing - No Invite) dengan akses GPT-5.x + reasoning, fitur Plus lengkap, garansi penuh masa aktif, dan proses instan otomatis.",
    isPrivate: true,
    priceUnit: "/1 bln",
    badgeStyle: "outline",
    features: [
      "GPT-5.x + reasoning",
      "Akses penuh fitur Plus",
      "Akun private no sharing",
      "Garansi penuh masa aktif & proses instan otomatis"
    ],
    specs: {
      "Brand": "OpenAI",
      "Tipe Akun": "Akun Private - No Sharing - No Invite",
      "Durasi": "1 Bulan (1BLN)",
      "Garansi": "Garansi Penuh Masa Aktif",
      "Pengiriman": "Proses Instan Otomatis"
    },
    warrantyText: "Garansi penuh masa aktif",
    deliveryTime: "Proses instan otomatis",
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  }
];

/**
 * Exactly 6 Customer Favorite Products matching user's photo reference:
 * 1. Gemini Pro Private Head (1BLN) - Rp 30.000 / Rp 90.000, -67%, Terjual: 380, Ready Stock
 * 2. Gemini Ultra (6BLN) - Rp 250.000 / Rp 9.600.100, -97%, Terjual: 190, Ready Stock
 * 3. Claude Pro (1BLN) - Rp 80.000 / Rp 326.000, -75%, Terjual: 520, Ready Stock
 * 4. Claude Max 5X (1BLN) - Rp 251.000 / Rp 1.630.000, -85%, Terjual: 410, Ready Stock
 * 5. Claude Max 5X (3BLN) - Rp 381.000 / Rp 1.630.000, -77%, Terjual: 290, Ready Stock
 * 6. ChatGPT Plus (1BLN) - Rp 35.000 / Rp 326.000, -89%, Terjual: 420, Stok Habis
 */
export const CUSTOMER_FAVORITE_PRODUCTS: Product[] = [
  FLASH_SALE_PRODUCTS.find(p => p.id === 'gemini-pro-private-head-1bln') || FLASH_SALE_PRODUCTS[0],
  FLASH_SALE_PRODUCTS.find(p => p.id === 'gemini-ultra-6m-flash') || FLASH_SALE_PRODUCTS[2],
  FLASH_SALE_PRODUCTS.find(p => p.id === 'gemini-ultra-20x-24bln-flash') || FLASH_SALE_PRODUCTS[3],
  FLASH_SALE_PRODUCTS.find(p => p.id === 'claude-pro-flash') || FLASH_SALE_PRODUCTS[4],
  FLASH_SALE_PRODUCTS.find(p => p.id === 'claude-max-5x-1bln-flash') || FLASH_SALE_PRODUCTS[6],
  FLASH_SALE_PRODUCTS.find(p => p.id === 'claude-max-5x-3bln-flash') || FLASH_SALE_PRODUCTS[7],
  FLASH_SALE_PRODUCTS.find(p => p.id === 'chatgpt-plus-flash') || FLASH_SALE_PRODUCTS[16],
  FLASH_SALE_PRODUCTS.find(p => p.id === 'chatgpt-plus-1bln-openai') || FLASH_SALE_PRODUCTS[FLASH_SALE_PRODUCTS.length - 1],
];

/**
 * Deduplicated full catalog combining regular SKUs and flash-sale/promo SKUs.
 */
export const CATALOG_PRODUCTS: Product[] = Array.from(
  new Map([...ALL_PRODUCTS, ...FLASH_SALE_PRODUCTS].map((p) => [p.id, p])).values()
);

export function findCatalogProduct(productId: string): Product | undefined {
  return CATALOG_PRODUCTS.find((p) => p.id === productId);
}

import {
  getActiveExchangeRate,
  convertUsdToIdr as convertUsdToIdrUnified,
  convertIdrToUsd as convertIdrToUsdUnified,
  convertIdrToCny as convertIdrToCnyUnified,
  convertIdrToMyr as convertIdrToMyrUnified,
  formatIdr as formatIdrUnified,
  formatUsd as formatUsdUnified,
  formatCny as formatCnyUnified,
  formatMyr as formatMyrUnified,
  formatUsdAsIdr as formatUsdAsIdrUnified,
  formatPriceByLanguage as formatPriceByLanguageUnified,
  SAFE_DEFAULT_RATE,
} from '../services/currencyService.js';

// Dynamic rate getter; retains USD_TO_IDR_RATE alias for backward compatibility
export const USD_TO_IDR_RATE = SAFE_DEFAULT_RATE;

export function convertUsdToIdr(amountUsd: number, customRate?: number): number {
  return convertUsdToIdrUnified(amountUsd, customRate);
}

export function convertIdrToUsd(amountIdr: number): number {
  return convertIdrToUsdUnified(amountIdr);
}

export function convertIdrToCny(amountIdr: number): number {
  return convertIdrToCnyUnified(amountIdr);
}

export function convertIdrToMyr(amountIdr: number): number {
  return convertIdrToMyrUnified(amountIdr);
}

export function formatUsd(amountUsd: number): string {
  return formatUsdUnified(amountUsd);
}

export function formatCny(amountCny: number): string {
  return formatCnyUnified(amountCny);
}

export function formatMyr(amountMyr: number): string {
  return formatMyrUnified(amountMyr);
}

/** Format an IDR amount (already in Rupiah) as "Rp xxx.xxx" */
export function formatIdr(amountIdr: number): string {
  return formatIdrUnified(amountIdr);
}

/** Convert USD to IDR and format */
export function formatUsdAsIdr(amountUsd: number, customRate?: number): string {
  return formatUsdAsIdrUnified(amountUsd, customRate);
}

export function formatPriceByLanguage(amountIdr: number, lang?: string): string {
  return formatPriceByLanguageUnified(amountIdr, lang);
}

// ============================================================
// NEW: Flash Sale 6-Hour Rotation System (replaces batch logic)
// ============================================================

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000; // UTC+7
const ROTATION_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

/**
 * Deterministic 6-hour rotation:
 * - period k shows products at index [k*3 .. k*3+2] and [(k+1)*3 .. (k+1)*3+2]
 * - Every 6 hours exactly 3 products change (the new group), 3 stay (the shared group)
 * - Based on wall-clock WIB so all visitors see the same products
 */
export function getFlashSaleRotation(products: Product[], nowMs: number = Date.now()): {
  displayedProducts: Product[];
  periodIndex: number;
  secondsRemaining: number;
  nextRotationMs: number;
} {
  if (!products || products.length === 0) {
    return { displayedProducts: [], periodIndex: 0, secondsRemaining: 0, nextRotationMs: nowMs };
  }
  if (products.length <= 6) {
    const wibNow = nowMs + WIB_OFFSET_MS;
    const periodIndex = Math.floor(wibNow / ROTATION_INTERVAL_MS);
    const nextRotationMs = (periodIndex + 1) * ROTATION_INTERVAL_MS - WIB_OFFSET_MS;
    const secondsRemaining = Math.max(0, Math.floor((nextRotationMs - nowMs) / 1000));
    return { displayedProducts: products, periodIndex, secondsRemaining, nextRotationMs };
  }

  const wibNow = nowMs + WIB_OFFSET_MS;
  const periodIndex = Math.floor(wibNow / ROTATION_INTERVAL_MS);
  const nextRotationMs = (periodIndex + 1) * ROTATION_INTERVAL_MS - WIB_OFFSET_MS;
  const secondsRemaining = Math.max(0, Math.floor((nextRotationMs - nowMs) / 1000));

  const N = products.length;
  const getAt = (idx: number): Product => products[((idx % N) + N) % N];

  // Current group: products at positions k*3, k*3+1, k*3+2
  const groupA: Product[] = [
    getAt(periodIndex * 3),
    getAt(periodIndex * 3 + 1),
    getAt(periodIndex * 3 + 2),
  ];
  // Next group: positions (k+1)*3, (k+1)*3+1, (k+1)*3+2
  const groupB: Product[] = [
    getAt((periodIndex + 1) * 3),
    getAt((periodIndex + 1) * 3 + 1),
    getAt((periodIndex + 1) * 3 + 2),
  ];

  const seenIds = new Set<string>();
  const displayedProducts: Product[] = [];

  for (const p of [...groupA, ...groupB]) {
    if (!seenIds.has(p.id)) {
      seenIds.add(p.id);
      displayedProducts.push(p);
      if (displayedProducts.length === 6) break;
    }
  }

  // Fill remaining slots if wrap-around caused duplicates
  if (displayedProducts.length < 6) {
    for (const p of products) {
      if (!seenIds.has(p.id)) {
        seenIds.add(p.id);
        displayedProducts.push(p);
        if (displayedProducts.length === 6) break;
      }
    }
  }

  return { displayedProducts, periodIndex, secondsRemaining, nextRotationMs };
}

/**
 * @deprecated Use getFlashSaleRotation() instead.
 * Kept for backward compatibility in orderService.ts (isFlashSale check).
 */
export function getFlashSaleCycleInfo() {
  const rotation = getFlashSaleRotation(FLASH_SALE_PRODUCTS);
  return {
    currentBatch: 1 as 1 | 2, // batch concept removed; all flash products are always active
    secondsRemaining: rotation.secondsRemaining,
    batchDurationSeconds: 6 * 3600,
  };
}
