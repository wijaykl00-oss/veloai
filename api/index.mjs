// server/index.ts
import "dotenv/config";
import express from "express";
import crypto5 from "crypto";
import fs5 from "fs";
import path5 from "path";
import zlib from "zlib";
import { fileURLToPath as fileURLToPath2, pathToFileURL } from "url";

// server/db.ts
import fs2 from "fs";
import path2 from "path";
import crypto2 from "crypto";

// src/data/reviews.ts
var INDONESIAN_REVIEWS_POOL = [
  {
    id: "rev-pool-1",
    userName: "Rizky Pratama",
    userCity: "Jakarta",
    avatar: "",
    rating: 5,
    date: "2 hari yang lalu",
    comment: "Layanan cepat dan memuaskan. Akun langsung aktif!",
    isVerified: true,
    isDemo: true
  },
  {
    id: "rev-pool-2",
    userName: "Aditya Saputra",
    userCity: "Surabaya",
    avatar: "",
    rating: 5,
    date: "3 hari yang lalu",
    comment: "Harga terbaik, CS responsif dan ramah.",
    isVerified: true,
    isDemo: true
  }
];

// src/services/currencyService.ts
import { useState, useEffect } from "react";
var STORAGE_KEY_RATES = "buybits_multi_currency_rates_v1";
var EVENT_RATES_UPDATED = "buybits-exchange-rate-updated";
var TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1e3;
var SAFE_DEFAULT_RATE = 16600;
var SAFE_DEFAULT_CNY_RATE = 7.25;
var SAFE_DEFAULT_MYR_RATE = 4.45;
function isValidRate(rate, min = 1, max = 5e4) {
  return typeof rate === "number" && !isNaN(rate) && rate >= min && rate <= max;
}
function isValidRatesObject(rates) {
  if (!rates || typeof rates !== "object") return false;
  const r = rates;
  return isValidRate(r.USD_IDR, 1e4, 35e3) && isValidRate(r.USD_CNY, 3, 15) && isValidRate(r.USD_MYR, 2, 10);
}
function getInitialRates() {
  if (typeof window === "undefined") {
    return {
      USD_IDR: SAFE_DEFAULT_RATE,
      USD_CNY: SAFE_DEFAULT_CNY_RATE,
      USD_MYR: SAFE_DEFAULT_MYR_RATE,
      lastUpdated: (/* @__PURE__ */ new Date()).toISOString(),
      timestamp: Date.now(),
      expiresAt: Date.now() + TWENTY_FOUR_HOURS_MS,
      source: "server_env_fallback"
    };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RATES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidRatesObject(parsed)) {
        return parsed;
      }
    }
  } catch {
  }
  return {
    USD_IDR: SAFE_DEFAULT_RATE,
    USD_CNY: SAFE_DEFAULT_CNY_RATE,
    USD_MYR: SAFE_DEFAULT_MYR_RATE,
    lastUpdated: (/* @__PURE__ */ new Date()).toISOString(),
    timestamp: Date.now(),
    expiresAt: 0,
    // Mark expired so it triggers sync on mount
    source: "initial_fallback"
  };
}
var activeRates = getInitialRates();
function persistRates(data) {
  activeRates = data;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(data));
      window.dispatchEvent(new CustomEvent(EVENT_RATES_UPDATED, { detail: data }));
    } catch {
    }
  }
}
async function syncExchangeRate(force = false) {
  const now = Date.now();
  if (!force && activeRates.expiresAt > now && isValidRatesObject(activeRates)) {
    return activeRates;
  }
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(5e3)
    });
    if (res.ok) {
      const json = await res.json();
      const idrRate = Number(json?.rates?.IDR);
      const cnyRate = Number(json?.rates?.CNY);
      const myrRate = Number(json?.rates?.MYR);
      if (isValidRate(idrRate, 1e4, 35e3) && isValidRate(cnyRate, 3, 15) && isValidRate(myrRate, 2, 10)) {
        const newData = {
          USD_IDR: Math.round(idrRate * 100) / 100,
          USD_CNY: Math.round(cnyRate * 1e4) / 1e4,
          USD_MYR: Math.round(myrRate * 1e4) / 1e4,
          lastUpdated: json.time_last_update_utc || (/* @__PURE__ */ new Date()).toISOString(),
          timestamp: now,
          expiresAt: now + TWENTY_FOUR_HOURS_MS,
          source: "open_er_api"
        };
        persistRates(newData);
        return newData;
      }
    }
  } catch {
  }
  try {
    const res = await fetch("https://api.frankfurter.app/latest?from=USD&to=IDR,CNY,MYR", {
      signal: AbortSignal.timeout(5e3)
    });
    if (res.ok) {
      const json = await res.json();
      const idrRate = Number(json?.rates?.IDR);
      const cnyRate = Number(json?.rates?.CNY);
      const myrRate = Number(json?.rates?.MYR);
      if (isValidRate(idrRate, 1e4, 35e3) && isValidRate(cnyRate, 3, 15) && isValidRate(myrRate, 2, 10)) {
        const newData = {
          USD_IDR: Math.round(idrRate * 100) / 100,
          USD_CNY: Math.round(cnyRate * 1e4) / 1e4,
          USD_MYR: Math.round(myrRate * 1e4) / 1e4,
          lastUpdated: json.date || (/* @__PURE__ */ new Date()).toISOString(),
          timestamp: now,
          expiresAt: now + TWENTY_FOUR_HOURS_MS,
          source: "frankfurter_api"
        };
        persistRates(newData);
        return newData;
      }
    }
  } catch {
  }
  if (!isValidRatesObject(activeRates)) {
    activeRates = {
      USD_IDR: SAFE_DEFAULT_RATE,
      USD_CNY: SAFE_DEFAULT_CNY_RATE,
      USD_MYR: SAFE_DEFAULT_MYR_RATE,
      lastUpdated: (/* @__PURE__ */ new Date()).toISOString(),
      timestamp: now,
      expiresAt: now + TWENTY_FOUR_HOURS_MS,
      source: "safe_default_fallback"
    };
  }
  return activeRates;
}
if (typeof window !== "undefined") {
  syncExchangeRate().catch(() => {
  });
}

// src/data/products.ts
var ALL_PRODUCTS = [
  // [1/19] ChatGPT Pro (AI ASSISTANT)
  {
    id: "chatgpt-pro",
    name: "ChatGPT Pro",
    category: "AI ASSISTANT",
    vendor: "OpenAI",
    subCategory: "OPENAI",
    categoryBadgeText: "OpenAI",
    durationBadge: "1BLN",
    badgeStyle: "outline",
    tagline: "GPT-5.5 Pro untuk pekerjaan profesional paling kompleks.",
    description: "Akses penuh GPT-5.5 Pro \u2014 mode komputasi maksimal untuk jawaban paling andal pada tugas kompleks. Termasuk akses tanpa batas (sesuai kebijakan wajar) ke seluruh model reasoning, mode suara lanjutan, Deep Research, Sora untuk video, dan Operator/Agent Mode. Paket bulanan resmi $200/bln.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 350,
    priceIdr: 326e4,
    priceUsd: 196.39,
    priceUnit: "/bln",
    brand: "chatgpt",
    features: [
      "GPT-5.5 Pro \u2014 mode komputasi maksimal",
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
        "price": 326e4,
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
    badgeStyle: "outline",
    tagline: "Asisten AI paling cerdas untuk riset, koding, dan menulis.",
    description: "Akses ke semua model Claude termasuk Sonnet 4.6 dan Opus 4.7, jauh di atas batas tier gratis. Termasuk Claude Code, Cowork, Skills, dan MCP untuk workflow developer, ditambah mode Research, Projects tanpa batas, extended thinking, dan integrasi Microsoft 365.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 1280,
    priceIdr: 326e3,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 16,
    tiers: [
      {
        "label": "1 Bulan",
        "price": 326e3,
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
    badgeStyle: "outline",
    tagline: "Kapasitas 5x lipat Claude Pro untuk pengguna intensif.",
    description: "Kapasitas pemakaian 5x lipat dibanding Claude Pro dengan prioritas akses saat traffic tinggi. Cocok untuk pengguna harian intensif yang sering kena limit di paket Pro, dengan akses penuh ke Opus 4.7 dan seluruh tooling termasuk Claude Code.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 420,
    priceIdr: 163e4,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 17,
    tiers: [
      {
        "label": "1 Bulan",
        "price": 163e4,
        "priceIntl": 9235,
        "priceUsd": 98.19
      },
      {
        "label": "1 Tahun",
        "price": 17604e3,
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
    badgeStyle: "outline",
    tagline: "Kelas power user \u2014 kapasitas 20x lipat Claude Pro.",
    description: "Kapasitas pemakaian 20x lipat dibanding Claude Pro \u2014 kelas power user. Ideal untuk menjalankan beberapa instance Claude Code paralel, dengan prioritas tertinggi dan akses penuh seluruh model dan fitur. Disebut deal terbaik di pasar untuk single power user.",
    isPrivate: true,
    rating: 5,
    soldCount: 260,
    priceIdr: 326e4,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 16,
    tiers: [
      {
        "label": "1 Bulan",
        "price": 326e4,
        "priceIntl": 18470,
        "priceUsd": 196.39
      },
      {
        "label": "1 Tahun",
        "price": 35208e3,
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
    badgeStyle: "outline",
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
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
        "price": 504e4,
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
    badgeStyle: "outline",
    tagline: "Limit tertinggi Gemini + Veo, Deep Think, dan agentic tools.",
    description: "Limit pemakaian 5x lebih tinggi dari AI Pro (hingga 20x di tier teratas). Akses awal fitur canggih: Deep Think, Gemini Spark, Veo untuk video generation, dan Flow. Termasuk storage 20 TB, YouTube Premium Lite, dan agentic tools seperti Project Mariner.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 310,
    priceIdr: 1629e3,
    priceUsd: 98.13,
    priceUnit: "/bln",
    brand: "google",
    features: [
      "Limit 5x\u201320x lebih tinggi dari AI Pro",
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
        "price": 1629e3,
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
    originalPriceIdr: 81576e3,
    discountPercent: 99,
    priceUsd: 72.3,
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
    badgeStyle: "outline",
    tagline: "Akses GPT-5.5 dengan limit tinggi, Sora, dan Agent Mode.",
    description: "Akses GPT-5.5 (model flagship default) dengan limit mingguan tinggi dan bebas iklan. Termasuk Deep Research (10 run/bulan), Sora untuk video, Codex, Agent Mode, image generation 2.0, advanced voice mode, Custom GPTs, dan context window besar (~320 halaman teks).",
    isPrivate: true,
    rating: 4.8,
    soldCount: 940,
    priceIdr: 326e3,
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
        "price": 326e3,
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
    durationBadge: "PRO \u2014 1.000 KREDIT",
    badgeStyle: "outline",
    tagline: "AI IDE spec-driven bertenaga Opus 4.8 dari AWS.",
    description: "AI IDE berbasis spec-driven workflow yang membawa rigor engineering ke AI coding. Dilengkapi agent hooks untuk otomatisasi test, dokumentasi, dan scan saat event terjadi, sistem pay-as-you-go ($0.04/kredit) agar kerja tak berhenti mendadak, dan akses penuh Opus 4.8.",
    isPrivate: true,
    rating: 4.8,
    soldCount: 190,
    priceIdr: 326e3,
    priceUsd: 19.64,
    priceUnit: "/bln",
    brand: "kiro",
    features: [
      "Spec-driven workflow \u2014 rigor engineering untuk AI coding",
      "Agent hooks: otomatisasi test, docs & scan",
      "Pay-as-you-go $0.04/kredit, kerja tak berhenti",
      "Akses penuh Opus 4.8"
    ],
    specs: {
      "Tipe Akun": "Akun Private Resmi",
      "Durasi": "PRO \u2014 1.000 KREDIT",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "Instant 1-3 Menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 15,
    tiers: [
      {
        "label": "Pro \u2014 1.000 kredit",
        "price": 326e3,
        "priceIntl": 1847,
        "priceUsd": 19.64
      },
      {
        "label": "Pro+ \u2014 2.000 kredit",
        "price": 652e3,
        "priceIntl": 3694,
        "priceUsd": 39.28
      },
      {
        "label": "Power \u2014 10.000 kredit",
        "price": 326e4,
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
    badgeStyle: "outline",
    tagline: "AI code editor tercepat dengan Agent & tab completion pintar.",
    description: "Cursor adalah AI code editor (berbasis VS Code) dengan tab completion super cepat, Agent mode untuk menyelesaikan tugas lintas-file secara otomatis, dan akses ke model frontier (Claude, GPT, Gemini). Tiap paket berbayar menyertakan kuota kredit pemakaian model premium senilai harga paketnya.",
    isPrivate: true,
    rating: 4.9,
    soldCount: 650,
    priceIdr: 326e3,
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
        "price": 326e3,
        "priceIntl": 1847,
        "priceUsd": 19.64
      },
      {
        "label": "Pro+",
        "price": 978e3,
        "note": "Kredit 3x Pro",
        "priceIntl": 5541,
        "priceUsd": 58.92
      },
      {
        "label": "Ultra",
        "price": 326e4,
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
    badgeStyle: "outline",
    tagline: "Platform coding agentik dengan Quest Mode & Repo Wiki.",
    description: "Qoder adalah platform coding agentik dari Alibaba untuk pengembangan software nyata. Dilengkapi Quest Mode untuk delegasi tugas otonom, Repo Wiki yang membuat dokumentasi otomatis, completion & edit tanpa batas, serta sistem kredit untuk chat dan permintaan agent sesuai paket.",
    isPrivate: true,
    rating: 4.8,
    soldCount: 140,
    priceIdr: 326e3,
    priceUsd: 19.64,
    priceUnit: "/bln",
    brand: "qoder",
    features: [
      "Quest Mode \u2014 delegasi tugas otonom",
      "Repo Wiki \u2014 dokumentasi otomatis",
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
        "price": 326e3,
        "note": "2.000 kredit",
        "priceIntl": 1847,
        "priceUsd": 19.64
      },
      {
        "label": "Pro+",
        "price": 978e3,
        "note": "Kuota lebih besar",
        "priceIntl": 5541,
        "priceUsd": 58.92
      },
      {
        "label": "Ultra",
        "price": 326e4,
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
    badgeStyle: "outline",
    tagline: "Image generation kelas pro + akses Seedance 2.0.",
    description: "Tier Artisan Leonardo AI (umumnya disebut Pro) dengan 25.000 kredit. AI image generation kelas pro: Phoenix, PhotoReal v2, Alchemy Refiner tanpa biaya per-use, akses model video pihak ketiga termasuk Seedance, Veo 3, Sora 2, dan Kling, plus Consistent Character Engine, LoRA training, dan Unified Canvas.",
    isPrivate: true,
    rating: 4.7,
    soldCount: 280,
    priceIdr: 489e3,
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
      "Durasi": "ARTISAN \u2014 1 BULAN",
      "Garansi": "Garansi Penuh 100%",
      "Pengiriman": "Instant 1-3 Menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "Instant 1-3 Menit",
    availableStock: 13,
    tiers: [
      {
        "label": "Artisan \u2014 1 Bulan",
        "price": 489e3,
        "priceIntl": 2771,
        "priceUsd": 29.46
      },
      {
        "label": "Artisan \u2014 Tahunan",
        "price": 391e3,
        "note": "Per bln, hemat 20%",
        "priceIntl": 2215,
        "priceUsd": 23.55
      },
      {
        "label": "Maestro \u2014 1 Bulan",
        "price": 978e3,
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
    badgeStyle: "outline",
    tagline: "Dengarkan musik tanpa iklan dan bisa diputar offline.",
    description: "Spotify Premium dengan pemutaran tanpa iklan, kualitas audio tinggi, skip tanpa batas, dan download lagu untuk didengarkan offline.",
    isPrivate: true,
    rating: 0,
    soldCount: 310,
    priceIdr: 2e4,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 5,
    tiers: [
      {
        "label": "3 Bulan",
        "price": 2e4,
        "priceIntl": 113,
        "priceUsd": 1.2
      },
      {
        "label": "1 Tahun",
        "price": 123e3,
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
    badgeStyle: "outline",
    tagline: "Edit video tanpa watermark dengan seluruh fitur Pro.",
    description: "CapCut Pro untuk editing video, template premium, efek, filter, dan ekspor tanpa watermark. Pilih paket 7 hari atau 30 hari sesuai kebutuhan.",
    isPrivate: true,
    rating: 0,
    soldCount: 420,
    priceIdr: 11e3,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 5,
    tiers: [
      {
        "label": "7 Hari",
        "price": 11e3,
        "priceIntl": 62,
        "priceUsd": 0.66
      },
      {
        "label": "30 Hari",
        "price": 351e3,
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
    badgeStyle: "outline",
    tagline: "Streaming film dan serial Netflix hingga kualitas 4K.",
    description: "Netflix Premium 4K tersedia dalam pilihan profil private atau akses sharing. Pilih paket yang sesuai pada halaman produk.",
    isPrivate: true,
    rating: 0,
    soldCount: 560,
    priceIdr: 35e3,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 4,
    tiers: [
      {
        "label": "1 Profil Private",
        "price": 35e3,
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
    badgeStyle: "outline",
    tagline: "Penyimpanan cloud 1 TB untuk satu tahun.",
    description: "Kapasitas iCloud 1 TB selama satu tahun untuk menyimpan foto, video, dokumen, dan backup perangkat Apple.",
    isPrivate: true,
    rating: 0,
    soldCount: 110,
    priceIdr: 32e4,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 18,
    tiers: [
      {
        "label": "1 Tahun",
        "price": 32e4,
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
    badgeStyle: "outline",
    tagline: "Nonton drama Asia favorit tanpa gangguan iklan.",
    description: "Viu Premium satu tahun untuk menikmati drama Korea, anime, dan tayangan Asia dengan akses premium.",
    isPrivate: true,
    rating: 0,
    soldCount: 95,
    priceIdr: 25e3,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 2,
    tiers: [
      {
        "label": "1 Tahun",
        "price": 25e3,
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
    badgeStyle: "outline",
    tagline: "Streaming film dan serial Amazon Prime Video.",
    description: "Akses Prime Video untuk menikmati film, serial original Amazon, dan berbagai tayangan populer dalam pilihan 30 hari atau satu tahun.",
    isPrivate: true,
    rating: 0,
    soldCount: 140,
    priceIdr: 23e3,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 5,
    tiers: [
      {
        "label": "30 Hari",
        "price": 23e3,
        "priceIntl": 130,
        "priceUsd": 1.39
      },
      {
        "label": "1 Tahun",
        "price": 52e3,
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
    badgeStyle: "outline",
    tagline: "Motion graphics dan video editing versi Pro.",
    description: "Alight Motion Pro satu tahun dengan fitur motion graphics, visual effects, keyframe animation, dan ekspor tanpa watermark.",
    isPrivate: true,
    rating: 0,
    soldCount: 185,
    priceIdr: 5e3,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 5,
    tiers: [
      {
        "label": "1 Tahun",
        "price": 5e3,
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
    badgeStyle: "outline",
    tagline: "YouTube tanpa iklan, background play, dan download offline.",
    description: "YouTube Premium dengan video tanpa iklan, background play, download offline, dan akses YouTube Music Premium.",
    isPrivate: true,
    rating: 0,
    soldCount: 620,
    priceIdr: 1e4,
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
      "Pengiriman": "10\u201320 menit"
    },
    warrantyText: "Garansi Penuh 100% ganti akun baru jika terjadi kendala login atau masa aktif.",
    deliveryTime: "10\u201320 menit",
    availableStock: 5,
    tiers: [
      {
        "label": "30 Hari",
        "price": 1e4,
        "priceIntl": 57,
        "priceUsd": 0.6
      },
      {
        "label": "1 Tahun",
        "price": 58e3,
        "priceIntl": 329,
        "priceUsd": 3.49
      }
    ],
    reviews: [INDONESIAN_REVIEWS_POOL[0]]
  }
];
var FLASH_SALE_PRODUCTS = [
  // --- GEMINI (3) ---
  {
    id: "gemini-pro-private-head-1bln",
    name: "Gemini Pro Private Head",
    category: "Gemini",
    categoryBadgeText: "BEST SELLER",
    durationBadge: "18BLN",
    priceIdr: 3e4,
    originalPriceIdr: 9e4,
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
    priceIdr: 8e4,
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
    priceIdr: 25e4,
    originalPriceIdr: 9600100,
    discountPercent: 97,
    priceUsd: 15.06,
    originalPriceUsd: 578.32,
    availableStock: 2,
    rating: 4.9,
    soldCount: 190,
    inFlashSaleBatch: 1,
    brand: "google",
    tagline: "Promo spesial Gemini Ultra \u2014 model terunggul Google 3 Bulan & 6 Bulan.",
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
        price: 25e4,
        priceUsd: 15.06
      },
      {
        label: "6 Bulan",
        price: 551e3,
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
    originalPriceIdr: 81576e3,
    discountPercent: 99,
    priceUsd: 72.3,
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
    priceIdr: 8e4,
    originalPriceIdr: 326e3,
    discountPercent: 75,
    priceUsd: 4.82,
    originalPriceUsd: 19.64,
    availableStock: 3,
    rating: 4.9,
    soldCount: 520,
    inFlashSaleBatch: 1,
    brand: "claude",
    tagline: "Promos spesial Claude Pro \u2014 hemat banyak.",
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
    priceIdr: 125e3,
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
    priceIdr: 251e3,
    originalPriceIdr: 163e4,
    discountPercent: 85,
    priceUsd: 15.12,
    originalPriceUsd: 98.19,
    availableStock: 13,
    rating: 4.9,
    soldCount: 410,
    inFlashSaleBatch: 1,
    brand: "claude",
    tagline: "Promos spesial Claude Max 5x \u2014 kapasitas 5x lipat.",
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
        price: 251e3,
        priceUsd: 15.12
      },
      {
        label: "3 Bulan",
        price: 381e3,
        priceUsd: 22.95
      },
      {
        label: "6 Bulan",
        price: 8e5,
        priceUsd: 48.19
      },
      {
        label: "1 Tahun",
        price: 1e6,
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
    priceIdr: 381e3,
    originalPriceIdr: 163e4,
    discountPercent: 77,
    priceUsd: 22.95,
    originalPriceUsd: 98.19,
    availableStock: 13,
    rating: 5,
    soldCount: 290,
    inFlashSaleBatch: 1,
    brand: "claude",
    tagline: "Promos spesial Claude Max 5x \u2014 kapasitas 5x durasi 3 bulan.",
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
        price: 381e3,
        priceUsd: 22.95
      },
      {
        label: "6 Bulan",
        price: 8e5,
        priceUsd: 48.19
      },
      {
        label: "1 Tahun",
        price: 1e6,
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
    priceIdr: 1e6,
    originalPriceIdr: 3030303,
    discountPercent: 67,
    priceUsd: 60.24,
    originalPriceUsd: 182.55,
    availableStock: 8,
    rating: 5,
    soldCount: 180,
    inFlashSaleBatch: 2,
    brand: "claude",
    tagline: "Promo spesial Claude Max 20x \u2014 power user kapasitas 20x lipat.",
    description: "Limit 20\xD7 Claude Pro untuk power user dan coding berskala besar.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Limit 20\xD7 Claude Pro",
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
    priceIdr: 5e4,
    originalPriceIdr: 151515,
    discountPercent: 67,
    priceUsd: 3.01,
    originalPriceUsd: 9.13,
    availableStock: 20,
    rating: 4.9,
    soldCount: 340,
    inFlashSaleBatch: 2,
    brand: "cursor",
    tagline: "Promo spesial Cursor Pro Standard \u2014 AI code editor tercepat.",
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
    priceIdr: 1e5,
    originalPriceIdr: 303030,
    discountPercent: 67,
    priceUsd: 6.02,
    originalPriceUsd: 18.25,
    availableStock: 15,
    rating: 4.9,
    soldCount: 220,
    inFlashSaleBatch: 2,
    brand: "cursor",
    tagline: "Promo spesial Cursor Pro+ \u2014 kuota kredit 3\xD7 lebih banyak.",
    description: "Kredit 3\xD7 Pro dengan model frontier penuh.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Kredit 3\xD7 Pro",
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
    priceIdr: 25e4,
    originalPriceIdr: 757576,
    discountPercent: 67,
    priceUsd: 15.06,
    originalPriceUsd: 45.64,
    availableStock: 10,
    rating: 5,
    soldCount: 150,
    inFlashSaleBatch: 2,
    brand: "cursor",
    tagline: "Promo spesial Cursor Ultra \u2014 multiplier 20\xD7 model frontier.",
    description: "Multiplier 20\xD7 dan prioritas fitur baru terdepan.",
    isPrivate: true,
    priceUnit: "/bln",
    badgeStyle: "outline",
    features: [
      "Multiplier 20\xD7",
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
    tagline: "Promo spesial Higgsfield AI Basic \u2014 video sinematik & gambar generatif.",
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
    priceIdr: 52e4,
    originalPriceIdr: 1394350,
    discountPercent: 63,
    priceUsd: 31.33,
    originalPriceUsd: 84,
    availableStock: 4,
    rating: 4.9,
    soldCount: 240,
    inFlashSaleBatch: 2,
    brand: "higgsfield",
    tagline: "Promo spesial Higgsfield AI Max \u2014 best value, 1.800 kredit & parallel unlimited.",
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
    priceIdr: 312e3,
    originalPriceIdr: 511850,
    discountPercent: 39,
    priceUsd: 18.8,
    originalPriceUsd: 30.83,
    availableStock: 15,
    rating: 4.8,
    soldCount: 240,
    inFlashSaleBatch: 2,
    brand: "higgsfield",
    tagline: "Promo spesial Higgsfield AI Pro \u2014 600 kredit/bulan & Seedance 2.5/2.0 full.",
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
    priceIdr: 5e4,
    originalPriceIdr: 151515,
    discountPercent: 67,
    priceUsd: 3.01,
    originalPriceUsd: 9.13,
    availableStock: 30,
    rating: 4.8,
    soldCount: 240,
    inFlashSaleBatch: 2,
    brand: "kiro",
    tagline: "Promo spesial Kiro IDE \u2014 8.000 kredit agent spec-driven workflow.",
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
    priceIdr: 35e3,
    originalPriceIdr: 326e3,
    discountPercent: 89,
    priceUsd: 2.11,
    originalPriceUsd: 19.64,
    availableStock: 8,
    rating: 4.9,
    soldCount: 420,
    inFlashSaleBatch: 1,
    brand: "chatgpt",
    tagline: "Promos spesial ChatGPT Plus \u2014 hemat hingga 89%.",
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
    priceIdr: 199e3,
    originalPriceIdr: 326e3,
    discountPercent: 39,
    priceUsd: 11.99,
    originalPriceUsd: 19.64,
    availableStock: 9,
    rating: 4.9,
    soldCount: 310,
    inFlashSaleBatch: 2,
    brand: "chatgpt",
    tagline: "Promo spesial ChatGPT Plus 3 Bulan \u2014 hemat ekstra jangka panjang.",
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
    priceIdr: 8e4,
    originalPriceIdr: 326e4,
    discountPercent: 98,
    priceUsd: 4.82,
    originalPriceUsd: 196.39,
    availableStock: 4,
    rating: 4.9,
    soldCount: 280,
    inFlashSaleBatch: 2,
    brand: "chatgpt",
    tagline: "Promo spesial ChatGPT Pro \u2014 mode komputasi maksimal 1 bulan.",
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
    priceIdr: 282e3,
    originalPriceIdr: 326e4,
    discountPercent: 91,
    priceUsd: 16.99,
    originalPriceUsd: 196.39,
    availableStock: 4,
    rating: 4.9,
    soldCount: 190,
    inFlashSaleBatch: 2,
    brand: "chatgpt",
    tagline: "Promo spesial ChatGPT Pro Private 3 Bulan \u2014 komputasi maksimal tanpa batas.",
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
    priceIdr: 32e4,
    originalPriceIdr: 326e4,
    discountPercent: 90,
    priceUsd: 19.28,
    originalPriceUsd: 196.39,
    availableStock: 15,
    rating: 5,
    soldCount: 140,
    inFlashSaleBatch: 2,
    brand: "chatgpt",
    tagline: "Promo spesial ChatGPT Pro Private 4 Bulan \u2014 komputasi maksimal paling hemat.",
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
  }
];
var CUSTOMER_FAVORITE_PRODUCTS = [
  FLASH_SALE_PRODUCTS.find((p) => p.id === "gemini-pro-private-head-1bln") || FLASH_SALE_PRODUCTS[0],
  FLASH_SALE_PRODUCTS.find((p) => p.id === "gemini-ultra-6m-flash") || FLASH_SALE_PRODUCTS[2],
  FLASH_SALE_PRODUCTS.find((p) => p.id === "gemini-ultra-20x-24bln-flash") || FLASH_SALE_PRODUCTS[3],
  FLASH_SALE_PRODUCTS.find((p) => p.id === "claude-pro-flash") || FLASH_SALE_PRODUCTS[4],
  FLASH_SALE_PRODUCTS.find((p) => p.id === "claude-max-5x-1bln-flash") || FLASH_SALE_PRODUCTS[6],
  FLASH_SALE_PRODUCTS.find((p) => p.id === "claude-max-5x-3bln-flash") || FLASH_SALE_PRODUCTS[7],
  FLASH_SALE_PRODUCTS.find((p) => p.id === "chatgpt-plus-flash") || FLASH_SALE_PRODUCTS[16]
];
var CATALOG_PRODUCTS = Array.from(
  new Map([...ALL_PRODUCTS, ...FLASH_SALE_PRODUCTS].map((p) => [p.id, p])).values()
);
function findCatalogProduct(productId) {
  return CATALOG_PRODUCTS.find((p) => p.id === productId);
}
var WIB_OFFSET_MS = 7 * 60 * 60 * 1e3;
var ROTATION_INTERVAL_MS = 6 * 60 * 60 * 1e3;
function getFlashSaleRotation(products, nowMs = Date.now()) {
  if (!products || products.length === 0) {
    return { displayedProducts: [], periodIndex: 0, secondsRemaining: 0, nextRotationMs: nowMs };
  }
  if (products.length <= 6) {
    const wibNow2 = nowMs + WIB_OFFSET_MS;
    const periodIndex2 = Math.floor(wibNow2 / ROTATION_INTERVAL_MS);
    const nextRotationMs2 = (periodIndex2 + 1) * ROTATION_INTERVAL_MS - WIB_OFFSET_MS;
    const secondsRemaining2 = Math.max(0, Math.floor((nextRotationMs2 - nowMs) / 1e3));
    return { displayedProducts: products, periodIndex: periodIndex2, secondsRemaining: secondsRemaining2, nextRotationMs: nextRotationMs2 };
  }
  const wibNow = nowMs + WIB_OFFSET_MS;
  const periodIndex = Math.floor(wibNow / ROTATION_INTERVAL_MS);
  const nextRotationMs = (periodIndex + 1) * ROTATION_INTERVAL_MS - WIB_OFFSET_MS;
  const secondsRemaining = Math.max(0, Math.floor((nextRotationMs - nowMs) / 1e3));
  const N = products.length;
  const getAt = (idx) => products[(idx % N + N) % N];
  const groupA = [
    getAt(periodIndex * 3),
    getAt(periodIndex * 3 + 1),
    getAt(periodIndex * 3 + 2)
  ];
  const groupB = [
    getAt((periodIndex + 1) * 3),
    getAt((periodIndex + 1) * 3 + 1),
    getAt((periodIndex + 1) * 3 + 2)
  ];
  const seenIds = /* @__PURE__ */ new Set();
  const displayedProducts = [];
  for (const p of [...groupA, ...groupB]) {
    if (!seenIds.has(p.id)) {
      seenIds.add(p.id);
      displayedProducts.push(p);
      if (displayedProducts.length === 6) break;
    }
  }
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
function getFlashSaleCycleInfo() {
  const rotation = getFlashSaleRotation(FLASH_SALE_PRODUCTS);
  return {
    currentBatch: 1,
    // batch concept removed; all flash products are always active
    secondsRemaining: rotation.secondsRemaining,
    batchDurationSeconds: 6 * 3600
  };
}

// server/adminAuth.ts
import crypto from "crypto";
var ADMIN_COOKIE_NAME = "buybits_admin_token";
var TOKEN_TTL_MS = 12 * 60 * 60 * 1e3;
var fallbackSessionSecret = null;
function setFallbackSessionSecret(secret) {
  if (secret && typeof secret === "string" && secret.trim().length >= 32) {
    fallbackSessionSecret = secret.trim();
  }
}
function getSessionSecret() {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret) {
    return envSecret;
  }
  if (!fallbackSessionSecret) {
    fallbackSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  return fallbackSessionSecret;
}
function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}
function verifyPasswordScrypt(password, storedHash) {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, expectedHex] = parts;
  const expectedBuf = Buffer.from(expectedHex, "hex");
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
function createAdminSessionToken(admin) {
  const now = Date.now();
  const payload = {
    sub: admin.id,
    username: admin.username,
    email: admin.email,
    role: admin.role,
    iat: now,
    exp: now + TOKEN_TTL_MS
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = crypto.createHmac("sha256", getSessionSecret()).update(encodedPayload).digest("base64url");
  return `${encodedPayload}.${signature}`;
}
function verifyAdminSessionToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(encodedPayload).digest("base64url");
  const a = Buffer.from(providedSig, "utf-8");
  const b = Buffer.from(expectedSig, "utf-8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf-8")
    );
    if (!payload || payload.role !== "ADMIN" || !payload.sub || !payload.username || typeof payload.exp !== "number" || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
function extractAdminTokenFromRequest(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(";");
    for (const c of cookies) {
      const eqIdx = c.indexOf("=");
      if (eqIdx === -1) continue;
      const key = c.slice(0, eqIdx).trim();
      const val = c.slice(eqIdx + 1).trim();
      if (key === ADMIN_COOKIE_NAME) {
        return decodeURIComponent(val);
      }
    }
  }
  return null;
}
function requireAdminAuth(req, res, next) {
  const token = extractAdminTokenFromRequest(req);
  const payload = verifyAdminSessionToken(token);
  if (!payload) {
    return res.status(401).json({
      success: false,
      error: "Sesi admin tidak valid atau telah berakhir. Silakan login kembali."
    });
  }
  if (payload.role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      error: "Akses ditolak: hanya role ADMIN yang diizinkan."
    });
  }
  req.admin = payload;
  next();
}
function createCustomerOrderAccessToken(orderId, customerEmail) {
  const normalized = `${orderId.trim()}:${customerEmail.trim().toLowerCase()}`;
  return crypto.createHmac("sha256", getSessionSecret()).update(`order-access:${normalized}`).digest("base64url").slice(0, 32);
}
function verifyCustomerOrderAccessToken(order, providedToken) {
  if (!providedToken || typeof providedToken !== "string") return false;
  const cleanProvided = providedToken.trim();
  if (!cleanProvided) return false;
  const expectedToken = order.customerAccessToken || createCustomerOrderAccessToken(order.id, order.customerEmail);
  const a = Buffer.from(cleanProvided, "utf-8");
  const b = Buffer.from(expectedToken, "utf-8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
var CUSTOMER_COOKIE_NAME = "buybits_user_token";
var CUSTOMER_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
function createCustomerSessionToken(user) {
  const now = Date.now();
  const payload = {
    sub: user.id,
    email: user.email.trim().toLowerCase(),
    typ: "CUSTOMER",
    iat: now,
    exp: now + CUSTOMER_TOKEN_TTL_MS
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = crypto.createHmac("sha256", getSessionSecret()).update(`customer-session:${encodedPayload}`).digest("base64url");
  return `${encodedPayload}.${signature}`;
}
function verifyCustomerSessionToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(`customer-session:${encodedPayload}`).digest("base64url");
  const a = Buffer.from(providedSig, "utf-8");
  const b = Buffer.from(expectedSig, "utf-8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf-8")
    );
    if (!payload || payload.typ !== "CUSTOMER" || !payload.sub || !payload.email || typeof payload.exp !== "number" || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
function extractCustomerTokenFromRequest(req) {
  const customHeader = req.headers["x-user-token"];
  if (typeof customHeader === "string" && customHeader.trim()) {
    return customHeader.trim();
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (verifyCustomerSessionToken(bearer)) {
      return bearer;
    }
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(";");
    for (const c of cookies) {
      const eqIdx = c.indexOf("=");
      if (eqIdx === -1) continue;
      const key = c.slice(0, eqIdx).trim();
      const val = c.slice(eqIdx + 1).trim();
      if (key === CUSTOMER_COOKIE_NAME) {
        return decodeURIComponent(val);
      }
    }
  }
  return null;
}
function requireCustomerAuth(req, res, next) {
  const token = extractCustomerTokenFromRequest(req);
  const payload = verifyCustomerSessionToken(token);
  if (!payload) {
    return res.status(401).json({
      success: false,
      error: "Silakan login terlebih dahulu untuk mengakses fitur ini."
    });
  }
  req.customerSession = payload;
  next();
}

// server/dataDir.ts
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
function resolveSeedDataDir() {
  const candidates = [
    path.resolve(__dirname, "../data_store"),
    path.resolve(process.cwd(), "data_store")
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  return candidates[0];
}
var SEED_DATA_DIR = resolveSeedDataDir();
var cachedWritableDir = null;
function ensureWritableDir(dir) {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.accessSync(dir, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}
function getWritableDataDir() {
  if (cachedWritableDir) {
    return cachedWritableDir;
  }
  const isServerless = Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION
  );
  if (!isServerless && ensureWritableDir(SEED_DATA_DIR)) {
    cachedWritableDir = SEED_DATA_DIR;
    return cachedWritableDir;
  }
  const tmpDir = path.join(os.tmpdir(), "buybits_data_store");
  ensureWritableDir(tmpDir);
  cachedWritableDir = tmpDir;
  return cachedWritableDir;
}
function resolveReadableDataFile(filename) {
  const runtimePath = path.join(getWritableDataDir(), filename);
  if (fs.existsSync(runtimePath)) {
    return runtimePath;
  }
  const seedPath = path.join(SEED_DATA_DIR, filename);
  if (fs.existsSync(seedPath)) {
    return seedPath;
  }
  return runtimePath;
}

// server/remoteStore.ts
var REMOTE_DB_KEY = process.env.BUYBITS_DB_KEY?.trim() || "buybits:db:v1";
var lastKvFailureAt = 0;
var lastKvErrorMessage = null;
var KV_ERROR_COOLDOWN_MS = 15e3;
function getRemoteKvConfig() {
  const url = process.env.KV_REST_API_URL?.trim() || process.env.UPSTASH_REDIS_REST_URL?.trim() || "";
  const token = process.env.KV_REST_API_TOKEN?.trim() || process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || "";
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}
function isRemoteKvEnabled() {
  return Boolean(getRemoteKvConfig());
}
function getLastRemoteKvError() {
  return lastKvErrorMessage;
}
async function executeUpstashCommand(command, options = {}) {
  const cfg = getRemoteKvConfig();
  if (!cfg) {
    return { ok: false, error: "Remote KV not configured" };
  }
  if (!options.bypassCooldown && lastKvFailureAt && Date.now() - lastKvFailureAt < KV_ERROR_COOLDOWN_MS) {
    return {
      ok: false,
      status: 503,
      error: lastKvErrorMessage || "Remote KV temporarily in error cooldown"
    };
  }
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(command),
      cache: "no-store"
    });
    if (!res.ok) {
      const rawBody = await res.text().catch(() => "");
      const cleanBody = rawBody.replace(/\s+/g, " ").trim().slice(0, 220);
      const errMsg = `HTTP ${res.status}${cleanBody ? `: ${cleanBody}` : ""}`;
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        lastKvFailureAt = Date.now();
      }
      lastKvErrorMessage = errMsg;
      console.error(`[RemoteStore] Upstash command ${command[0]} failed (${errMsg})`);
      return { ok: false, status: res.status, error: errMsg };
    }
    lastKvFailureAt = 0;
    lastKvErrorMessage = null;
    const body = await res.json();
    if (body?.error) {
      lastKvErrorMessage = body.error;
      console.error(`[RemoteStore] Upstash command ${command[0]} returned error: ${body.error}`);
      return { ok: false, status: 400, error: body.error };
    }
    return { ok: true, result: body.result };
  } catch (err) {
    const errMsg = err?.message || "Network error calling Upstash REST API";
    lastKvErrorMessage = errMsg;
    console.error(`[RemoteStore] Network error on ${command[0]}:`, errMsg);
    return { ok: false, error: errMsg };
  }
}
async function loadRemoteDbStateDetailed() {
  const outcome = await executeUpstashCommand(["GET", REMOTE_DB_KEY]);
  if (!outcome.ok) {
    return {
      ok: false,
      found: false,
      value: null,
      status: outcome.status,
      error: outcome.error
    };
  }
  if (outcome.result == null) {
    return { ok: true, found: false, value: null };
  }
  try {
    const parsed = typeof outcome.result === "string" ? JSON.parse(outcome.result) : outcome.result;
    return { ok: true, found: true, value: parsed };
  } catch (err) {
    console.error("[RemoteStore] Failed to parse remote DB JSON:", err?.message);
    return { ok: false, found: false, value: null, error: "Invalid JSON in remote DB" };
  }
}
async function saveRemoteDbStateDetailed(state) {
  const serialized = JSON.stringify(state);
  const outcome = await executeUpstashCommand(["SET", REMOTE_DB_KEY, serialized], {
    bypassCooldown: true
  });
  if (!outcome.ok) {
    return { ok: false, status: outcome.status, error: outcome.error };
  }
  return { ok: true };
}

// server/db.ts
var DATA_DIR = getWritableDataDir();
var DB_FILE = path2.join(DATA_DIR, "db.json");
var LEGACY_COMPROMISED_DEFAULT_HASH = "scrypt$e02fcebf1467a7fd6ee847e0be76afe6$6d1718c023e20c88fa16e2bf797778037296dfb82b28227c45337d59a74e09e6d1d4d8e5df6e416a8b6d6716058e72b50ce69f9f951c0ccc730a3fd806d9d3ff";
var AsyncMutex = class {
  constructor() {
    this.queue = [];
    this.locked = false;
  }
  async acquire() {
    return new Promise((resolve) => {
      const run = () => {
        this.locked = true;
        resolve(() => {
          this.locked = false;
          const next = this.queue.shift();
          if (next) {
            next();
          }
        });
      };
      if (!this.locked) {
        run();
      } else {
        this.queue.push(run);
      }
    });
  }
};
var dbMutex = new AsyncMutex();
function createInventoryForProduct(product, now, count = 10) {
  const items = [];
  const isApiKey = product.category === "API";
  for (let i = 1; i <= count; i++) {
    const randSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    const numPad = i.toString().padStart(2, "0");
    if (isApiKey) {
      items.push({
        id: `inv-${product.id}-${numPad}`,
        productId: product.id,
        productName: product.name,
        type: "LICENSE_KEY",
        licenseKey: `sk-proj-${product.brand}-${randSuffix}${Date.now().toString().slice(-6)}`,
        loginUrl: "https://platform.openai.com/api-keys",
        instructions: "Salin API Secret Key di atas dan masukkan ke environment variable atau Authorization Bearer Header Anda.",
        status: "AVAILABLE",
        createdAt: now
      });
    } else {
      const loginUrl = product.brand === "claude" ? "https://claude.ai/login" : product.brand === "chatgpt" ? "https://chatgpt.com/auth/login" : product.brand === "cursor" ? "https://cursor.com/login" : product.brand === "google" ? "https://gemini.google.com/app" : "https://kiro.ai/login";
      items.push({
        id: `inv-${product.id}-${numPad}`,
        productId: product.id,
        productName: product.name,
        type: "ACCOUNT",
        accountEmail: `user.${product.brand}.${randSuffix.toLowerCase()}@buybits.id`,
        accountPassword: `Pass#${randSuffix}!2026`,
        loginUrl,
        instructions: "Akun 100% Legal & Private. Anda dapat langsung login dan mengganti password serta mengaktifkan 2FA sendiri.",
        status: "AVAILABLE",
        createdAt: now
      });
    }
  }
  return items;
}
function generateInitialInventory() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return CATALOG_PRODUCTS.flatMap((product) => createInventoryForProduct(product, now, 10));
}
var Database = class {
  constructor() {
    this.dirtyForRemote = false;
    this.data = {
      orders: [],
      inventory: [],
      processedWebhooks: []
    };
    this.init();
  }
  init() {
    try {
      if (!fs2.existsSync(DATA_DIR)) {
        fs2.mkdirSync(DATA_DIR, { recursive: true });
      }
      const readableDbFile = resolveReadableDataFile("db.json");
      if (fs2.existsSync(readableDbFile)) {
        const raw = fs2.readFileSync(readableDbFile, "utf-8");
        this.data = JSON.parse(raw);
        if (!this.data.inventory || this.data.inventory.length === 0) {
          this.data.inventory = generateInitialInventory();
          this.saveSync();
        } else {
          const existingProductIds = new Set(this.data.inventory.map((it) => it.productId));
          const now = (/* @__PURE__ */ new Date()).toISOString();
          const missingItems = CATALOG_PRODUCTS.filter((p) => !existingProductIds.has(p.id)).flatMap(
            (p) => createInventoryForProduct(p, now, 10)
          );
          if (missingItems.length > 0) {
            this.data.inventory.push(...missingItems);
            this.saveSync();
          }
        }
        if (!this.data.admins || this.data.admins.length === 0) {
          this.data.admins = this.createInitialAdmins();
          this.saveSync();
        } else {
          this.syncConfiguredAdminFromEnv();
        }
        if (!this.data.adminAuditLogs) {
          this.data.adminAuditLogs = [];
        }
        if (!Array.isArray(this.data.users)) {
          this.data.users = [];
        }
        if (!Array.isArray(this.data.reseller_applications)) {
          this.data.reseller_applications = [];
        }
        if (this.data.productOverrides && Object.keys(this.data.productOverrides).length > 0) {
          this.data.productOverrides = {};
          this.saveSync();
        } else {
          this.data.productOverrides = {};
        }
        if (!this.data.sessionSecret) {
          this.data.sessionSecret = crypto2.randomBytes(32).toString("hex");
          this.saveSync();
        }
        setFallbackSessionSecret(this.data.sessionSecret);
      } else {
        const sessionSecret = crypto2.randomBytes(32).toString("hex");
        this.data = {
          orders: [],
          inventory: generateInitialInventory(),
          processedWebhooks: [],
          users: [],
          reseller_applications: [],
          admins: this.createInitialAdmins(),
          adminAuditLogs: [],
          productOverrides: {},
          sessionSecret
        };
        setFallbackSessionSecret(sessionSecret);
        this.saveSync();
      }
    } catch (err) {
      console.error("[DB] Failed to load database file, creating fresh in-memory DB", err);
      const sessionSecret = crypto2.randomBytes(32).toString("hex");
      this.data = {
        orders: [],
        inventory: generateInitialInventory(),
        processedWebhooks: [],
        users: [],
        reseller_applications: [],
        admins: this.createInitialAdmins(),
        adminAuditLogs: [],
        productOverrides: {},
        sessionSecret
      };
      setFallbackSessionSecret(sessionSecret);
    }
  }
  resolveConfiguredAdminCredential() {
    const username = process.env.ADMIN_USERNAME?.trim() || "admin";
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "admin@buybits.xyz";
    const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
    const envPlain = process.env.ADMIN_PASSWORD?.trim();
    if (envHash && envHash.startsWith("scrypt$")) {
      return { username, email, passwordHash: envHash, isExplicitEnv: true };
    }
    if (envPlain) {
      return {
        username,
        email,
        passwordHash: hashPasswordScrypt(envPlain),
        plainPassword: envPlain,
        isExplicitEnv: true
      };
    }
    return { username, email, passwordHash: LEGACY_COMPROMISED_DEFAULT_HASH, isExplicitEnv: false };
  }
  hasExplicitAdminEnvCredential() {
    const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
    const envPlain = process.env.ADMIN_PASSWORD?.trim();
    return Boolean(envHash && envHash.startsWith("scrypt$") || envPlain);
  }
  isUsingCompromisedDefaultAdminCredential() {
    if (this.hasExplicitAdminEnvCredential()) {
      const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
      const envPlain = process.env.ADMIN_PASSWORD?.trim();
      if (envHash === LEGACY_COMPROMISED_DEFAULT_HASH) return true;
      if (envPlain && verifyPasswordScrypt(envPlain, LEGACY_COMPROMISED_DEFAULT_HASH)) return true;
      return false;
    }
    return (this.data.admins || []).some((a) => a.passwordHash === LEGACY_COMPROMISED_DEFAULT_HASH);
  }
  syncConfiguredAdminFromEnv() {
    const { username, email, passwordHash, plainPassword, isExplicitEnv } = this.resolveConfiguredAdminCredential();
    if (!this.data.admins) {
      this.data.admins = [];
    }
    if (isExplicitEnv) {
      const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
      const targetHash = envHash && envHash.startsWith("scrypt$") ? envHash : passwordHash;
      const existing = this.data.admins.length === 1 ? this.data.admins[0] : null;
      const matchesSingleAdmin = existing && existing.username === username && existing.email === email && (envHash && envHash.startsWith("scrypt$") ? existing.passwordHash === envHash : plainPassword ? verifyPasswordScrypt(plainPassword, existing.passwordHash) : false);
      if (matchesSingleAdmin) {
        return false;
      }
      this.data.admins = [
        {
          id: existing?.id || `adm-${Date.now()}`,
          username,
          email,
          passwordHash: targetHash,
          role: "ADMIN",
          createdAt: existing?.createdAt || (/* @__PURE__ */ new Date()).toISOString()
        }
      ];
      this.saveSync();
      return true;
    }
    const idx = this.data.admins.findIndex(
      (a) => a.username.toLowerCase() === username.toLowerCase() || a.email && a.email.toLowerCase() === email
    );
    if (idx === -1) {
      this.data.admins.push({
        id: `adm-${Date.now()}`,
        username,
        email,
        passwordHash,
        role: "ADMIN",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      this.saveSync();
      return true;
    }
    return false;
  }
  createInitialAdmins() {
    const { username, email, passwordHash } = this.resolveConfiguredAdminCredential();
    return [
      {
        id: "adm-buybits-001",
        username,
        email,
        passwordHash,
        role: "ADMIN",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    ];
  }
  saveSync() {
    try {
      this.data.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      if (!fs2.existsSync(DATA_DIR)) {
        fs2.mkdirSync(DATA_DIR, { recursive: true });
      }
      const serialized = JSON.stringify(this.data);
      const tmpFile = `${DB_FILE}.tmp`;
      fs2.writeFileSync(tmpFile, serialized, "utf-8");
      try {
        fs2.renameSync(tmpFile, DB_FILE);
      } catch {
        fs2.writeFileSync(DB_FILE, serialized, "utf-8");
        if (fs2.existsSync(tmpFile)) {
          try {
            fs2.unlinkSync(tmpFile);
          } catch {
          }
        }
      }
      this.dirtyForRemote = true;
    } catch (err) {
      console.error("[DB] Failed to save database file", err);
    }
  }
  getStorageMode() {
    if (isRemoteKvEnabled()) return "REMOTE_KV";
    if (DATA_DIR === SEED_DATA_DIR) return "LOCAL_DISK";
    return "EPHEMERAL_TMP";
  }
  async ensureReady() {
    if (!isRemoteKvEnabled()) {
      return;
    }
    const remoteResult = await loadRemoteDbStateDetailed();
    if (!remoteResult.ok) {
      return;
    }
    const remoteState = remoteResult.value;
    if (remoteResult.found && remoteState && typeof remoteState === "object") {
      this.data = {
        orders: Array.isArray(remoteState.orders) ? remoteState.orders : [],
        inventory: Array.isArray(remoteState.inventory) && remoteState.inventory.length > 0 ? remoteState.inventory : generateInitialInventory(),
        processedWebhooks: Array.isArray(remoteState.processedWebhooks) ? remoteState.processedWebhooks : [],
        users: Array.isArray(remoteState.users) ? remoteState.users : [],
        reseller_applications: Array.isArray(remoteState.reseller_applications) ? remoteState.reseller_applications : [],
        admins: Array.isArray(remoteState.admins) && remoteState.admins.length > 0 ? remoteState.admins : this.createInitialAdmins(),
        adminAuditLogs: Array.isArray(remoteState.adminAuditLogs) ? remoteState.adminAuditLogs : [],
        // Fitur Edit Produk sudah dinonaktifkan permanen: bersihkan productOverrides terkompromi di remote KV
        productOverrides: {},
        notifications: Array.isArray(remoteState.notifications) ? remoteState.notifications : [],
        visitorStats: remoteState.visitorStats && typeof remoteState.visitorStats === "object" ? {
          totalUniqueUsers: Number(remoteState.visitorStats.totalUniqueUsers) || 0,
          totalVisits: Number(remoteState.visitorStats.totalVisits) || 0,
          visitorIds: Array.isArray(remoteState.visitorStats.visitorIds) ? remoteState.visitorStats.visitorIds : [],
          updatedAt: remoteState.visitorStats.updatedAt
        } : { totalUniqueUsers: 0, totalVisits: 0, visitorIds: [] },
        sessionSecret: remoteState.sessionSecret || this.data.sessionSecret,
        updatedAt: remoteState.updatedAt
      };
      if (this.data.sessionSecret) {
        setFallbackSessionSecret(this.data.sessionSecret);
      }
      const hadTamperedOverrides = Boolean(
        remoteState.productOverrides && Object.keys(remoteState.productOverrides).length > 0
      );
      this.dirtyForRemote = false;
      const adminSynced = this.syncConfiguredAdminFromEnv();
      if (hadTamperedOverrides || adminSynced) {
        await saveRemoteDbStateDetailed(this.data);
        this.dirtyForRemote = false;
      }
    } else if (!remoteResult.found) {
      const seedRes = await saveRemoteDbStateDetailed(this.data);
      if (seedRes.ok) {
        this.dirtyForRemote = false;
      }
    }
  }
  async flushPersistence() {
    if (isRemoteKvEnabled() && this.dirtyForRemote) {
      const saveRes = await saveRemoteDbStateDetailed(this.data);
      if (saveRes.ok) {
        this.dirtyForRemote = false;
        return true;
      }
      return false;
    }
    return true;
  }
  // --- Orders ---
  getOrders() {
    return this.data.orders;
  }
  getActiveOrders() {
    return this.data.orders.filter((o) => !o.deletedAt);
  }
  softDeleteOrder(id, adminUsername) {
    const order = this.getOrderById(id);
    if (!order || order.deletedAt) return void 0;
    order.deletedAt = (/* @__PURE__ */ new Date()).toISOString();
    order.deletedByAdminName = adminUsername;
    order.adminHistory = [
      ...order.adminHistory || [],
      {
        action: "DELETE",
        adminId: adminUsername,
        adminUsername,
        timestamp: order.deletedAt
      }
    ];
    this.saveSync();
    return order;
  }
  // --- Customer Notifications ---
  addCustomerNotification(notification) {
    if (!this.data.notifications) {
      this.data.notifications = [];
    }
    this.data.notifications.unshift(notification);
    if (this.data.notifications.length > 1e3) {
      this.data.notifications = this.data.notifications.slice(0, 1e3);
    }
    this.saveSync();
  }
  getCustomerNotificationsForOrderIds(verifiedOrderIds) {
    if (verifiedOrderIds.size === 0) return [];
    return (this.data.notifications || []).filter((n) => verifiedOrderIds.has(n.orderId));
  }
  markCustomerNotificationsRead(verifiedOrderIds, notificationIds) {
    if (!this.data.notifications || verifiedOrderIds.size === 0) return 0;
    const idFilter = Array.isArray(notificationIds) && notificationIds.length > 0 ? new Set(notificationIds) : null;
    let changed = 0;
    for (const n of this.data.notifications) {
      if (!verifiedOrderIds.has(n.orderId)) continue;
      if (idFilter && !idFilter.has(n.id)) continue;
      if (!n.isRead) {
        n.isRead = true;
        changed++;
      }
    }
    if (changed > 0) {
      this.saveSync();
    }
    return changed;
  }
  getOrderById(id) {
    const clean = id.trim().replace(/^#+/, "").toLowerCase();
    if (!clean) return void 0;
    return this.data.orders.find(
      (o) => o.id.toLowerCase() === clean || o.orderNumber.replace(/^#+/, "").toLowerCase() === clean
    );
  }
  getOrdersByEmail(email) {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return [];
    return this.data.orders.filter(
      (o) => (o.customerEmail || "").trim().toLowerCase() === cleanEmail
    );
  }
  findOrderByProofHash(fileHash, excludeOrderId) {
    return this.data.orders.find(
      (o) => o.id !== excludeOrderId && o.orderNumber !== excludeOrderId && o.paymentProof?.fileHash === fileHash
    );
  }
  saveOrder(order) {
    const idx = this.data.orders.findIndex((o) => o.id === order.id);
    if (idx !== -1) {
      this.data.orders[idx] = order;
    } else {
      this.data.orders.unshift(order);
    }
    this.saveSync();
  }
  // --- Inventory ---
  getInventory() {
    return this.data.inventory;
  }
  getAvailableStockForProduct(productId) {
    let count = 0;
    for (const item of this.data.inventory) {
      if (item.productId === productId && item.status === "AVAILABLE") {
        count++;
      }
    }
    return count;
  }
  /**
   * Single-pass O(M) inventory tally for all products (avoids N*M nested scans on /api/products).
   */
  getAvailableStockMap() {
    const map = /* @__PURE__ */ new Map();
    for (const item of this.data.inventory) {
      if (item.status === "AVAILABLE") {
        map.set(item.productId, (map.get(item.productId) || 0) + 1);
      }
    }
    return map;
  }
  addInventoryItems(newItems) {
    this.data.inventory.push(...newItems);
    this.saveSync();
  }
  updateInventoryItem(item) {
    const idx = this.data.inventory.findIndex((i) => i.id === item.id);
    if (idx !== -1) {
      this.data.inventory[idx] = item;
      this.saveSync();
    }
  }
  // --- Webhooks Idempotency ---
  isWebhookProcessed(transactionId) {
    return this.data.processedWebhooks.some(
      (w) => w.transactionId === transactionId
    );
  }
  recordProcessedWebhook(transactionId, orderId, amount) {
    this.data.processedWebhooks.push({
      transactionId,
      orderId,
      receivedAt: (/* @__PURE__ */ new Date()).toISOString(),
      amount
    });
    this.saveSync();
  }
  // --- Admins & Audit Logs ---
  getAdminByIdentifier(identifier) {
    const normalized = identifier.trim().toLowerCase();
    return (this.data.admins || []).find(
      (a) => a.username.toLowerCase() === normalized || typeof a.email === "string" && a.email.toLowerCase() === normalized
    );
  }
  getAdminByUsername(username) {
    return this.getAdminByIdentifier(username);
  }
  addAuditLog(log) {
    if (!this.data.adminAuditLogs) {
      this.data.adminAuditLogs = [];
    }
    this.data.adminAuditLogs.unshift(log);
    if (this.data.adminAuditLogs.length > 500) {
      this.data.adminAuditLogs = this.data.adminAuditLogs.slice(0, 500);
    }
    this.saveSync();
  }
  getAuditLogs() {
    return this.data.adminAuditLogs || [];
  }
  // --- Customer Accounts & Reseller Roles ---
  getUsers() {
    if (!Array.isArray(this.data.users)) {
      this.data.users = [];
    }
    return this.data.users;
  }
  getUserById(userId) {
    const cleanId = (userId || "").trim();
    if (!cleanId) return void 0;
    return this.getUsers().find((u) => u.id === cleanId);
  }
  getUserByEmail(email) {
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail) return void 0;
    return this.getUsers().find((u) => u.email.toLowerCase() === cleanEmail);
  }
  saveUser(user) {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx !== -1) {
      users[idx] = user;
    } else {
      users.unshift(user);
    }
    this.saveSync();
    return user;
  }
  setUserResellerStatus(userId, approved) {
    const user = this.getUserById(userId);
    if (!user) return void 0;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    user.role = approved ? "reseller" : "customer";
    user.is_reseller_approved = approved;
    if (approved) {
      user.reseller_approved_at = now;
      user.reseller_revoked_at = void 0;
    } else {
      user.reseller_revoked_at = now;
    }
    user.updatedAt = now;
    this.saveSync();
    return user;
  }
  // --- Reseller Applications ---
  getResellerApplications() {
    if (!Array.isArray(this.data.reseller_applications)) {
      this.data.reseller_applications = [];
    }
    return this.data.reseller_applications;
  }
  getResellerApplicationById(id) {
    const clean = (id || "").trim().toLowerCase();
    if (!clean) return void 0;
    return this.getResellerApplications().find(
      (a) => a.id.toLowerCase() === clean || a.ticket_code.toLowerCase() === clean
    );
  }
  getResellerApplicationsByUserId(userId) {
    const cleanId = (userId || "").trim();
    if (!cleanId) return [];
    return this.getResellerApplications().filter((a) => a.user_id === cleanId);
  }
  generateUniqueResellerTicketCode() {
    const existing = new Set(
      this.getResellerApplications().map((a) => (a.ticket_code || "").toUpperCase())
    );
    for (let i = 0; i < 25; i++) {
      const candidate = `RSL-${crypto2.randomBytes(3).toString("hex").toUpperCase()}`;
      if (!existing.has(candidate)) {
        return candidate;
      }
    }
    return `RSL-${Date.now().toString(36).slice(-6).toUpperCase()}`;
  }
  saveResellerApplication(app2) {
    const list = this.getResellerApplications();
    const idx = list.findIndex((a) => a.id === app2.id);
    if (idx !== -1) {
      list[idx] = app2;
    } else {
      list.unshift(app2);
    }
    this.saveSync();
    return app2;
  }
  // --- Website Visitor Analytics ---
  getVisitorCount() {
    return this.data.visitorStats?.totalUniqueUsers || 0;
  }
  recordWebsiteVisit(visitorId) {
    const cleanId = visitorId.trim().slice(0, 80);
    if (!this.data.visitorStats || typeof this.data.visitorStats !== "object") {
      this.data.visitorStats = { totalUniqueUsers: 0, totalVisits: 0, visitorIds: [] };
    }
    const stats = this.data.visitorStats;
    if (!Array.isArray(stats.visitorIds)) {
      stats.visitorIds = [];
    }
    stats.totalVisits = (stats.totalVisits || 0) + 1;
    let isNewVisitor = false;
    if (cleanId && !stats.visitorIds.includes(cleanId)) {
      stats.totalUniqueUsers = (stats.totalUniqueUsers || 0) + 1;
      stats.visitorIds.push(cleanId);
      if (stats.visitorIds.length > 5e3) {
        stats.visitorIds = stats.visitorIds.slice(-5e3);
      }
      isNewVisitor = true;
    }
    stats.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.saveSync();
    return {
      visitorCount: stats.totalUniqueUsers || 0,
      isNewVisitor
    };
  }
  // --- Recovery: Purge Compromised Order & Notification History ---
  purgeOrdersAndNotifications(adminUsername) {
    const purgedCount = this.data.orders.length;
    this.data.orders = [];
    this.data.notifications = [];
    this.data.processedWebhooks = [];
    this.data.productOverrides = {};
    this.addAuditLog({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: "-",
      orderNumber: "-",
      action: "PURGE",
      adminId: adminUsername,
      adminUsername,
      reason: `Pemulihan database: membersihkan ${purgedCount} riwayat transaksi & notifikasi lama.`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    return purgedCount;
  }
  // --- Static Clean Catalog (Product Editing Permanently Disabled for Integrity) ---
  buildCleanCatalogProduct(base, catalogGroup) {
    const group = catalogGroup || (ALL_PRODUCTS.some((p) => p.id === base.id) && FLASH_SALE_PRODUCTS.some((p) => p.id === base.id) ? "BOTH" : FLASH_SALE_PRODUCTS.some((p) => p.id === base.id) ? "FLASH_SALE" : "REGULAR");
    return {
      ...base,
      isActive: base.isActive ?? true,
      catalogGroup: group
    };
  }
  getEffectiveAllProducts() {
    return ALL_PRODUCTS.map((p) => this.buildCleanCatalogProduct(p));
  }
  getEffectiveFlashSaleProducts() {
    return FLASH_SALE_PRODUCTS.map((p) => this.buildCleanCatalogProduct(p));
  }
  getEffectiveCustomerFavoriteProducts() {
    return CUSTOMER_FAVORITE_PRODUCTS.map((p) => this.buildCleanCatalogProduct(p));
  }
  getAllEffectiveCatalogProducts() {
    return CATALOG_PRODUCTS.map((p) => this.buildCleanCatalogProduct(p));
  }
  getEffectiveCatalogProduct(productId) {
    const base = findCatalogProduct(productId);
    return base ? this.buildCleanCatalogProduct(base) : void 0;
  }
  // Reset helper for testing
  resetDb() {
    const sessionSecret = this.data.sessionSecret || crypto2.randomBytes(32).toString("hex");
    this.data = {
      orders: [],
      inventory: generateInitialInventory(),
      processedWebhooks: [],
      users: [],
      reseller_applications: [],
      admins: this.createInitialAdmins(),
      adminAuditLogs: [],
      productOverrides: {},
      notifications: [],
      visitorStats: { totalUniqueUsers: 0, totalVisits: 0, visitorIds: [] },
      sessionSecret
    };
    setFallbackSessionSecret(sessionSecret);
    this.saveSync();
  }
};
var db = new Database();

// server/firebaseAdmin.ts
import crypto3 from "crypto";
var GOOGLE_SECURETOKEN_CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
var GOOGLE_OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
var FIRESTORE_SCOPE = "https://www.googleapis.com/auth/datastore";
var cachedCerts = null;
var cachedAccessToken = null;
var adminInitError = null;
function getFirebaseProjectId() {
  return process.env.FIREBASE_PROJECT_ID?.trim() || process.env.VITE_FIREBASE_PROJECT_ID?.trim() || "";
}
function parseServiceAccountFromEnv() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith("{") ? rawJson : Buffer.from(rawJson, "base64").toString("utf-8");
      const parsed = JSON.parse(decoded);
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        adminInitError = null;
        return {
          projectId: String(parsed.project_id),
          clientEmail: String(parsed.client_email),
          privateKey: String(parsed.private_key).replace(/\\n/g, "\n")
        };
      }
      adminInitError = "FIREBASE_SERVICE_ACCOUNT_JSON tidak lengkap (harus memiliki project_id, client_email, private_key).";
    } catch (err) {
      adminInitError = `FIREBASE_SERVICE_ACCOUNT_JSON tidak valid: ${err?.message || "parse error"}`;
      console.error("[FirebaseAdmin]", adminInitError);
    }
  }
  const projectId = getFirebaseProjectId();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim() || "";
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n").trim();
  if (projectId && clientEmail && privateKey) {
    adminInitError = null;
    return { projectId, clientEmail, privateKey };
  }
  return null;
}
function isFirebaseAdminConfigured() {
  return Boolean(parseServiceAccountFromEnv());
}
function getFirebaseAdminInitError() {
  return adminInitError;
}
async function getFirestoreAdminAccessToken() {
  const sa = parseServiceAccountFromEnv();
  if (!sa) {
    const projectId = getFirebaseProjectId() || "buybits-xyz-app";
    throw new Error(
      adminInitError || `Firebase Admin Service Account belum ditambahkan di Environment Variables server (FIREBASE_SERVICE_ACCOUNT_JSON). Buat kunci di Firebase Console -> Project Settings (${projectId}) -> Service Accounts -> Generate new private key, lalu simpan di Vercel Environment Variables.`
    );
  }
  if (cachedAccessToken && Date.now() < cachedAccessToken.expiresAt) {
    return { accessToken: cachedAccessToken.accessToken, projectId: sa.projectId };
  }
  const nowSec = Math.floor(Date.now() / 1e3);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claimSet = Buffer.from(
    JSON.stringify({
      iss: sa.clientEmail,
      scope: FIRESTORE_SCOPE,
      aud: GOOGLE_OAUTH_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600
    })
  ).toString("base64url");
  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto3.createSign("RSA-SHA256");
  signer.update(unsignedJwt);
  signer.end();
  const signature = signer.sign(sa.privateKey).toString("base64url");
  const assertion = `${unsignedJwt}.${signature}`;
  const tokenRes = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    }),
    cache: "no-store"
  });
  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => "");
    throw new Error(
      `Gagal mendapatkan token Google Service Account (HTTP ${tokenRes.status}): ${errText.slice(0, 180)}`
    );
  }
  const tokenJson = await tokenRes.json();
  if (!tokenJson.access_token) {
    throw new Error("Respons OAuth Google tidak menyertakan access_token.");
  }
  const ttlMs = Math.max(60, (Number(tokenJson.expires_in) || 3600) - 120) * 1e3;
  cachedAccessToken = {
    accessToken: tokenJson.access_token,
    expiresAt: Date.now() + ttlMs
  };
  return { accessToken: tokenJson.access_token, projectId: sa.projectId };
}
function encodeFirestoreValue(value) {
  if (value === null || value === void 0) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeFirestoreValue) } };
  }
  if (typeof value === "object") {
    const fields = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== void 0) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}
function encodeFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== void 0) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  return fields;
}
function decodeFirestoreValue(field) {
  if (!field || typeof field !== "object") return void 0;
  if ("stringValue" in field) return field.stringValue;
  if ("booleanValue" in field) return field.booleanValue;
  if ("integerValue" in field) return Number(field.integerValue);
  if ("doubleValue" in field) return Number(field.doubleValue);
  if ("nullValue" in field) return void 0;
  if ("timestampValue" in field) return field.timestampValue;
  if ("arrayValue" in field) {
    const vals = field.arrayValue?.values;
    return Array.isArray(vals) ? vals.map(decodeFirestoreValue) : [];
  }
  if ("mapValue" in field) {
    return decodeFirestoreDocumentFields(field.mapValue?.fields);
  }
  return void 0;
}
function decodeFirestoreDocumentFields(fields) {
  const out = {};
  if (!fields || typeof fields !== "object") return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}
function extractDocIdFromFirestoreName(name) {
  if (!name) return "";
  const parts = name.split("/");
  return parts[parts.length - 1] || "";
}
function firestoreBaseUrl(projectId) {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents`;
}
async function firestoreAdminGetDoc(collectionName, docId) {
  const { accessToken, projectId } = await getFirestoreAdminAccessToken();
  const url = `${firestoreBaseUrl(projectId)}/${encodeURIComponent(
    collectionName
  )}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store"
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Firestore GET ${collectionName}/${docId} gagal (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }
  const json = await res.json();
  return {
    id: extractDocIdFromFirestoreName(json.name) || docId,
    data: decodeFirestoreDocumentFields(json.fields)
  };
}
async function firestoreAdminListCollection(collectionName, pageSize = 300) {
  const { accessToken, projectId } = await getFirestoreAdminAccessToken();
  const results = [];
  let pageToken;
  do {
    const params = new URLSearchParams({ pageSize: String(pageSize) });
    if (pageToken) params.set("pageToken", pageToken);
    const url = `${firestoreBaseUrl(projectId)}/${encodeURIComponent(
      collectionName
    )}?${params.toString()}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store"
    });
    if (res.status === 404) return [];
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Firestore LIST ${collectionName} gagal (HTTP ${res.status}): ${errText.slice(0, 180)}`);
    }
    const json = await res.json();
    if (Array.isArray(json.documents)) {
      for (const d of json.documents) {
        results.push({
          id: extractDocIdFromFirestoreName(d.name),
          data: decodeFirestoreDocumentFields(d.fields)
        });
      }
    }
    pageToken = json.nextPageToken;
  } while (pageToken && results.length < 1e3);
  return results;
}
async function firestoreAdminQueryEquals(collectionName, fieldPath, value, limitCount = 50) {
  const { accessToken, projectId } = await getFirestoreAdminAccessToken();
  const url = `${firestoreBaseUrl(projectId)}:runQuery`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collectionName }],
        where: {
          fieldFilter: {
            field: { fieldPath },
            op: "EQUAL",
            value: { stringValue: value }
          }
        },
        limit: limitCount
      }
    }),
    cache: "no-store"
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Firestore QUERY ${collectionName} gagal (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows)) return [];
  const results = [];
  for (const row of rows) {
    if (row.document) {
      results.push({
        id: extractDocIdFromFirestoreName(row.document.name),
        data: decodeFirestoreDocumentFields(row.document.fields)
      });
    }
  }
  return results;
}
async function firestoreAdminSetDoc(collectionName, docId, data) {
  const { accessToken, projectId } = await getFirestoreAdminAccessToken();
  const fields = encodeFirestoreFields(data);
  const fieldPaths = Object.keys(fields);
  const params = new URLSearchParams();
  for (const fp of fieldPaths) {
    params.append("updateMask.fieldPaths", fp);
  }
  const url = `${firestoreBaseUrl(projectId)}/${encodeURIComponent(
    collectionName
  )}/${encodeURIComponent(docId)}?${params.toString()}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ fields }),
    cache: "no-store"
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Firestore SET ${collectionName}/${docId} gagal (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }
}
async function getGoogleSecureTokenCerts() {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }
  const res = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public keys (HTTP ${res.status})`);
  }
  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1e3 : 3600 * 1e3;
  const certs = await res.json();
  cachedCerts = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}
async function verifyFirebaseIdToken(idToken) {
  if (!idToken || typeof idToken !== "string") return null;
  const trimmed = idToken.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3) return null;
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  try {
    const [encodedHeader, encodedPayload, encodedSig] = parts;
    const header = JSON.parse(Buffer.from(encodedHeader, "base64url").toString("utf-8"));
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf-8"));
    if (header.alg !== "RS256" || typeof header.kid !== "string") return null;
    const nowSec = Math.floor(Date.now() / 1e3);
    if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}` || typeof payload.sub !== "string" || !payload.sub || typeof payload.exp !== "number" || payload.exp <= nowSec || typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
      return null;
    }
    const certs = await getGoogleSecureTokenCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;
    const verifier = crypto3.createVerify("RSA-SHA256");
    verifier.update(`${encodedHeader}.${encodedPayload}`);
    verifier.end();
    const sigBuf = Buffer.from(encodedSig, "base64url");
    if (!verifier.verify(certPem, sigBuf)) {
      return null;
    }
    return {
      uid: payload.sub,
      email: typeof payload.email === "string" ? payload.email.toLowerCase() : "",
      name: typeof payload.name === "string" ? payload.name : void 0
    };
  } catch {
    return null;
  }
}
async function verifyFirebaseTokenAndFetchUser(idToken) {
  const verified = await verifyFirebaseIdToken(idToken);
  if (!verified) return null;
  if (isFirebaseAdminConfigured()) {
    try {
      const docSnap = await firestoreAdminGetDoc("users", verified.uid);
      if (!docSnap) {
        return {
          id: verified.uid,
          name: verified.name || verified.email.split("@")[0] || "Member",
          email: verified.email,
          avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(verified.email || verified.uid)}`,
          passwordHash: "",
          isVerifiedBuyer: true,
          role: "customer",
          is_reseller_approved: false,
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
      }
      const d = docSnap.data;
      return {
        id: String(d.id || verified.uid),
        name: String(d.name || verified.name || ""),
        email: String(d.email || verified.email).toLowerCase(),
        phone: d.phone || void 0,
        avatar: String(d.avatar || ""),
        passwordHash: "",
        isVerifiedBuyer: d.isVerifiedBuyer !== false,
        role: d.role === "reseller" ? "reseller" : "customer",
        is_reseller_approved: Boolean(d.is_reseller_approved === true),
        reseller_approved_at: d.reseller_approved_at || void 0,
        reseller_revoked_at: d.reseller_revoked_at || void 0,
        createdAt: String(d.createdAt || (/* @__PURE__ */ new Date()).toISOString()),
        updatedAt: String(d.updatedAt || (/* @__PURE__ */ new Date()).toISOString())
      };
    } catch (err) {
      console.error("[FirebaseAdmin] Failed reading user profile:", err);
    }
  }
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  try {
    const url = `${firestoreBaseUrl(projectId)}/users/${encodeURIComponent(verified.uid)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken.trim()}` },
      cache: "no-store"
    });
    if (res.status === 404) {
      return {
        id: verified.uid,
        name: verified.name || verified.email.split("@")[0] || "Member",
        email: verified.email,
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(verified.email || verified.uid)}`,
        passwordHash: "",
        isVerifiedBuyer: true,
        role: "customer",
        is_reseller_approved: false,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
    }
    if (!res.ok) return null;
    const json = await res.json();
    const d = decodeFirestoreDocumentFields(json.fields);
    return {
      id: String(d.id || verified.uid),
      name: String(d.name || verified.name || ""),
      email: String(d.email || verified.email).toLowerCase(),
      phone: d.phone || void 0,
      avatar: String(d.avatar || ""),
      passwordHash: "",
      isVerifiedBuyer: d.isVerifiedBuyer !== false,
      role: d.role === "reseller" ? "reseller" : "customer",
      is_reseller_approved: Boolean(d.is_reseller_approved === true),
      reseller_approved_at: d.reseller_approved_at || void 0,
      reseller_revoked_at: d.reseller_revoked_at || void 0,
      createdAt: String(d.createdAt || (/* @__PURE__ */ new Date()).toISOString()),
      updatedAt: String(d.updatedAt || (/* @__PURE__ */ new Date()).toISOString())
    };
  } catch (err) {
    console.error("[FirebaseRest] Failed reading user profile:", err);
    return null;
  }
}

// server/cloudAuthStore.ts
var KV_USERS_HASH = process.env.BUYBITS_USERS_KEY?.trim() || "buybits:users:v1";
var KV_USERS_EMAIL_HASH = process.env.BUYBITS_USERS_EMAIL_KEY?.trim() || "buybits:users_by_email:v1";
var KV_RESELLER_APPS_HASH = process.env.BUYBITS_RESELLER_APPS_KEY?.trim() || "buybits:reseller_apps:v1";
function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || "").replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_SECRET_KEY?.trim() || "";
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}
function getActiveCloudAuthProvider() {
  if (isFirebaseAdminConfigured()) return "FIREBASE_FIRESTORE";
  if (getSupabaseConfig()) return "SUPABASE";
  if (getFirebaseProjectId() && process.env.NODE_ENV !== "test") {
    return "FIREBASE_FIRESTORE";
  }
  if (isRemoteKvEnabled()) return "UPSTASH_KV";
  return "LOCAL_DISK";
}
var CloudStorageError = class extends Error {
  constructor(message, provider, httpStatus = 503) {
    super(message);
    this.name = "CloudStorageError";
    this.provider = provider;
    this.httpStatus = httpStatus;
  }
};
function ensureFirestoreAdminConfigured() {
  if (!isFirebaseAdminConfigured()) {
    const projectId = getFirebaseProjectId() || "buybits-xyz-app";
    const detail = getFirebaseAdminInitError();
    throw new CloudStorageError(
      detail || `Firebase Admin Service Account belum ditambahkan di Environment Variables server (FIREBASE_SERVICE_ACCOUNT_JSON). Buat kunci di Firebase Console -> Project Settings (${projectId}) -> Service Accounts -> Generate new private key, lalu simpan di Vercel Environment Variables.`,
      "FIREBASE_FIRESTORE",
      503
    );
  }
}
function firestoreDocToUser(docId, data) {
  return {
    id: String(data.id || docId),
    name: String(data.name || ""),
    email: String(data.email || "").toLowerCase(),
    phone: data.phone || void 0,
    avatar: String(data.avatar || ""),
    passwordHash: String(data.passwordHash || ""),
    isVerifiedBuyer: data.isVerifiedBuyer !== false,
    role: data.role === "reseller" ? "reseller" : "customer",
    is_reseller_approved: Boolean(data.is_reseller_approved === true),
    reseller_approved_at: data.reseller_approved_at || void 0,
    reseller_revoked_at: data.reseller_revoked_at || void 0,
    createdAt: String(data.createdAt || (/* @__PURE__ */ new Date()).toISOString()),
    updatedAt: String(data.updatedAt || (/* @__PURE__ */ new Date()).toISOString())
  };
}
function userToFirestoreDoc(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email.trim().toLowerCase(),
    phone: user.phone || null,
    avatar: user.avatar,
    isVerifiedBuyer: user.isVerifiedBuyer !== false,
    role: user.role === "reseller" ? "reseller" : "customer",
    is_reseller_approved: Boolean(user.is_reseller_approved === true),
    reseller_approved_at: user.reseller_approved_at || null,
    reseller_revoked_at: user.reseller_revoked_at || null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}
function firestoreDocToResellerApp(docId, data) {
  return {
    id: String(data.id || docId),
    ticket_code: String(data.ticket_code || ""),
    user_id: String(data.user_id || ""),
    nama: String(data.nama || ""),
    email: String(data.email || "").toLowerCase(),
    nama_bank_ewallet: String(data.nama_bank_ewallet || ""),
    nama_rekening: String(data.nama_rekening || ""),
    alamat_usdt_bep20: data.alamat_usdt_bep20 || void 0,
    url_sosmed: String(data.url_sosmed || ""),
    status: data.status === "approved" || data.status === "rejected" ? data.status : "pending",
    admin_note: data.admin_note || void 0,
    reviewed_by: data.reviewed_by || void 0,
    reviewed_at: data.reviewed_at || void 0,
    revoked_at: data.revoked_at || void 0,
    created_at: String(data.created_at || (/* @__PURE__ */ new Date()).toISOString())
  };
}
function resellerAppToFirestoreDoc(app2) {
  return {
    id: app2.id,
    ticket_code: app2.ticket_code,
    user_id: app2.user_id,
    nama: app2.nama,
    email: app2.email.trim().toLowerCase(),
    nama_bank_ewallet: app2.nama_bank_ewallet,
    nama_rekening: app2.nama_rekening,
    alamat_usdt_bep20: app2.alamat_usdt_bep20 || null,
    url_sosmed: app2.url_sosmed,
    status: app2.status,
    admin_note: app2.admin_note || null,
    reviewed_by: app2.reviewed_by || null,
    reviewed_at: app2.reviewed_at || null,
    revoked_at: app2.revoked_at || null,
    created_at: app2.created_at
  };
}
async function supabaseRequest(tablePath, options = {}) {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new CloudStorageError("Supabase belum dikonfigurasi.", "SUPABASE", 503);
  }
  const res = await fetch(`${cfg.url}/rest/v1/${tablePath}`, {
    method: options.method || "GET",
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      "Content-Type": "application/json",
      ...options.prefer ? { Prefer: options.prefer } : {}
    },
    body: options.body !== void 0 ? JSON.stringify(options.body) : void 0,
    cache: "no-store"
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    const clean = errText.replace(/\s+/g, " ").trim().slice(0, 240);
    console.error(`[SupabaseStore] ${options.method || "GET"} ${tablePath} failed (HTTP ${res.status}): ${clean}`);
    throw new CloudStorageError(
      `Gagal terhubung ke database cloud Supabase (HTTP ${res.status}).`,
      "SUPABASE",
      503
    );
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
function rowToCustomerUser(row) {
  return {
    id: String(row.id),
    name: String(row.name || ""),
    email: String(row.email || "").toLowerCase(),
    phone: row.phone || void 0,
    avatar: String(row.avatar || ""),
    passwordHash: String(row.password_hash || ""),
    isVerifiedBuyer: row.is_verified_buyer !== false,
    role: row.role === "reseller" ? "reseller" : "customer",
    is_reseller_approved: Boolean(row.is_reseller_approved === true),
    reseller_approved_at: row.reseller_approved_at || void 0,
    reseller_revoked_at: row.reseller_revoked_at || void 0,
    createdAt: String(row.created_at || (/* @__PURE__ */ new Date()).toISOString()),
    updatedAt: String(row.updated_at || (/* @__PURE__ */ new Date()).toISOString())
  };
}
function customerUserToRow(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email.trim().toLowerCase(),
    phone: user.phone || null,
    avatar: user.avatar,
    password_hash: user.passwordHash,
    is_verified_buyer: user.isVerifiedBuyer !== false,
    role: user.role || "customer",
    is_reseller_approved: Boolean(user.is_reseller_approved === true),
    reseller_approved_at: user.reseller_approved_at || null,
    reseller_revoked_at: user.reseller_revoked_at || null,
    created_at: user.createdAt,
    updated_at: user.updatedAt
  };
}
function rowToResellerApp(row) {
  return {
    id: String(row.id),
    ticket_code: String(row.ticket_code),
    user_id: String(row.user_id),
    nama: String(row.nama),
    email: String(row.email).toLowerCase(),
    nama_bank_ewallet: String(row.nama_bank_ewallet),
    nama_rekening: String(row.nama_rekening),
    alamat_usdt_bep20: row.alamat_usdt_bep20 || void 0,
    url_sosmed: String(row.url_sosmed),
    status: row.status === "approved" || row.status === "rejected" ? row.status : "pending",
    admin_note: row.admin_note || void 0,
    reviewed_by: row.reviewed_by || void 0,
    reviewed_at: row.reviewed_at || void 0,
    revoked_at: row.revoked_at || void 0,
    created_at: String(row.created_at || (/* @__PURE__ */ new Date()).toISOString())
  };
}
function resellerAppToRow(app2) {
  return {
    id: app2.id,
    ticket_code: app2.ticket_code,
    user_id: app2.user_id,
    nama: app2.nama,
    email: app2.email.trim().toLowerCase(),
    nama_bank_ewallet: app2.nama_bank_ewallet,
    nama_rekening: app2.nama_rekening,
    alamat_usdt_bep20: app2.alamat_usdt_bep20 || null,
    url_sosmed: app2.url_sosmed,
    status: app2.status,
    admin_note: app2.admin_note || null,
    reviewed_by: app2.reviewed_by || null,
    reviewed_at: app2.reviewed_at || null,
    revoked_at: app2.revoked_at || null,
    created_at: app2.created_at
  };
}
function parseRedisHashPairs(raw) {
  if (!raw) return [];
  const items = [];
  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const val = raw[i + 1];
      try {
        items.push(typeof val === "string" ? JSON.parse(val) : val);
      } catch {
      }
    }
    return items;
  }
  if (typeof raw === "object") {
    for (const val of Object.values(raw)) {
      try {
        items.push(typeof val === "string" ? JSON.parse(val) : val);
      } catch {
      }
    }
  }
  return items;
}
var cloudAuthStore = {
  getProvider() {
    return getActiveCloudAuthProvider();
  },
  async checkHealth() {
    const provider = getActiveCloudAuthProvider();
    if (provider === "FIREBASE_FIRESTORE") {
      const projectId = getFirebaseProjectId();
      if (!isFirebaseAdminConfigured()) {
        return {
          provider,
          healthy: false,
          adminSdkReady: false,
          projectId,
          error: getFirebaseAdminInitError() || "FIREBASE_SERVICE_ACCOUNT_JSON belum diset di Environment Variables (Client Firebase Auth + Firestore tetap aktif, Admin Panel butuh Service Account untuk ACC/Tolak reseller)."
        };
      }
      try {
        ensureFirestoreAdminConfigured();
        await firestoreAdminListCollection("users", 1);
        return { provider, healthy: true, adminSdkReady: true, projectId };
      } catch (err) {
        return {
          provider,
          healthy: false,
          adminSdkReady: true,
          projectId,
          error: err?.message || "Firestore unreachable"
        };
      }
    }
    if (provider === "SUPABASE") {
      try {
        await supabaseRequest("users?select=id&limit=1");
        return { provider, healthy: true };
      } catch (err) {
        return { provider, healthy: false, error: err?.message || "Supabase unreachable" };
      }
    }
    if (provider === "UPSTASH_KV") {
      const ping = await executeUpstashCommand(["PING"], { bypassCooldown: true });
      if (!ping.ok) {
        return { provider, healthy: false, error: ping.error };
      }
      return { provider, healthy: true };
    }
    return { provider, healthy: true };
  },
  // --- USERS ---
  async listUsers() {
    const provider = getActiveCloudAuthProvider();
    if (provider === "FIREBASE_FIRESTORE") {
      ensureFirestoreAdminConfigured();
      const docs = await firestoreAdminListCollection("users");
      const list = docs.map((d) => firestoreDocToUser(d.id, d.data));
      return list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    if (provider === "SUPABASE") {
      const rows = await supabaseRequest("users?select=*&order=created_at.desc");
      return Array.isArray(rows) ? rows.map(rowToCustomerUser) : [];
    }
    if (provider === "UPSTASH_KV") {
      const res = await executeUpstashCommand(["HGETALL", KV_USERS_HASH], { bypassCooldown: true });
      if (!res.ok) {
        throw new CloudStorageError(
          `Database cloud Upstash KV tidak dapat diakses (${res.error}).`,
          "UPSTASH_KV",
          503
        );
      }
      const list = parseRedisHashPairs(res.result);
      return list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    return db.getUsers();
  },
  async getUserById(userId) {
    const cleanId = (userId || "").trim();
    if (!cleanId) return null;
    const provider = getActiveCloudAuthProvider();
    if (provider === "FIREBASE_FIRESTORE") {
      ensureFirestoreAdminConfigured();
      const snap = await firestoreAdminGetDoc("users", cleanId);
      return snap ? firestoreDocToUser(snap.id, snap.data) : null;
    }
    if (provider === "SUPABASE") {
      const rows = await supabaseRequest(
        `users?id=eq.${encodeURIComponent(cleanId)}&select=*&limit=1`
      );
      return Array.isArray(rows) && rows.length > 0 ? rowToCustomerUser(rows[0]) : null;
    }
    if (provider === "UPSTASH_KV") {
      const res = await executeUpstashCommand(["HGET", KV_USERS_HASH, cleanId], {
        bypassCooldown: true
      });
      if (!res.ok) {
        throw new CloudStorageError(
          `Database cloud Upstash KV tidak dapat diakses (${res.error}).`,
          "UPSTASH_KV",
          503
        );
      }
      if (!res.result) return null;
      return typeof res.result === "string" ? JSON.parse(res.result) : res.result;
    }
    return db.getUserById(cleanId) || null;
  },
  async getUserByEmail(email) {
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail) return null;
    const provider = getActiveCloudAuthProvider();
    if (provider === "FIREBASE_FIRESTORE") {
      ensureFirestoreAdminConfigured();
      const rows = await firestoreAdminQueryEquals("users", "email", cleanEmail, 1);
      if (rows.length === 0) return null;
      return firestoreDocToUser(rows[0].id, rows[0].data);
    }
    if (provider === "SUPABASE") {
      const rows = await supabaseRequest(
        `users?email=eq.${encodeURIComponent(cleanEmail)}&select=*&limit=1`
      );
      return Array.isArray(rows) && rows.length > 0 ? rowToCustomerUser(rows[0]) : null;
    }
    if (provider === "UPSTASH_KV") {
      const idxRes = await executeUpstashCommand(
        ["HGET", KV_USERS_EMAIL_HASH, cleanEmail],
        { bypassCooldown: true }
      );
      if (!idxRes.ok) {
        throw new CloudStorageError(
          `Database cloud Upstash KV tidak dapat diakses (${idxRes.error}).`,
          "UPSTASH_KV",
          503
        );
      }
      if (idxRes.result) {
        const byId = await this.getUserById(String(idxRes.result));
        if (byId) return byId;
      }
      const all = await this.listUsers();
      return all.find((u) => u.email.toLowerCase() === cleanEmail) || null;
    }
    return db.getUserByEmail(cleanEmail) || null;
  },
  async saveUser(user) {
    const normalized = {
      ...user,
      email: user.email.trim().toLowerCase(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const provider = getActiveCloudAuthProvider();
    if (provider === "FIREBASE_FIRESTORE") {
      ensureFirestoreAdminConfigured();
      await firestoreAdminSetDoc("users", normalized.id, userToFirestoreDoc(normalized));
      return normalized;
    }
    if (provider === "SUPABASE") {
      const rows = await supabaseRequest("users?on_conflict=id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=representation",
        body: customerUserToRow(normalized)
      });
      return Array.isArray(rows) && rows.length > 0 ? rowToCustomerUser(rows[0]) : normalized;
    }
    if (provider === "UPSTASH_KV") {
      const saveUserRes = await executeUpstashCommand(
        ["HSET", KV_USERS_HASH, normalized.id, JSON.stringify(normalized)],
        { bypassCooldown: true }
      );
      if (!saveUserRes.ok) {
        throw new CloudStorageError(
          `Gagal menyimpan akun ke database cloud (${saveUserRes.error}).`,
          "UPSTASH_KV",
          503
        );
      }
      const saveIdxRes = await executeUpstashCommand(
        ["HSET", KV_USERS_EMAIL_HASH, normalized.email, normalized.id],
        { bypassCooldown: true }
      );
      if (!saveIdxRes.ok) {
        throw new CloudStorageError(
          `Gagal menyimpan indeks email akun ke database cloud (${saveIdxRes.error}).`,
          "UPSTASH_KV",
          503
        );
      }
      db.saveUser(normalized);
      return normalized;
    }
    return db.saveUser(normalized);
  },
  async setUserResellerStatus(userId, approved) {
    const existing = await this.getUserById(userId);
    if (!existing) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const updated = {
      ...existing,
      role: approved ? "reseller" : "customer",
      is_reseller_approved: approved,
      reseller_approved_at: approved ? now : existing.reseller_approved_at,
      reseller_revoked_at: approved ? void 0 : now,
      updatedAt: now
    };
    return this.saveUser(updated);
  },
  // --- RESELLER APPLICATIONS ---
  async listResellerApplications() {
    const provider = getActiveCloudAuthProvider();
    if (provider === "FIREBASE_FIRESTORE") {
      ensureFirestoreAdminConfigured();
      const docs = await firestoreAdminListCollection("reseller_applications");
      const list = docs.map((d) => firestoreDocToResellerApp(d.id, d.data));
      return list.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    }
    if (provider === "SUPABASE") {
      const rows = await supabaseRequest(
        "reseller_applications?select=*&order=created_at.desc"
      );
      return Array.isArray(rows) ? rows.map(rowToResellerApp) : [];
    }
    if (provider === "UPSTASH_KV") {
      const res = await executeUpstashCommand(["HGETALL", KV_RESELLER_APPS_HASH], {
        bypassCooldown: true
      });
      if (!res.ok) {
        throw new CloudStorageError(
          `Database cloud Upstash KV tidak dapat diakses (${res.error}).`,
          "UPSTASH_KV",
          503
        );
      }
      const list = parseRedisHashPairs(res.result);
      return list.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    }
    return db.getResellerApplications();
  },
  async listResellerApplicationsByUserId(userId) {
    const cleanId = (userId || "").trim();
    if (!cleanId) return [];
    const provider = getActiveCloudAuthProvider();
    if (provider === "FIREBASE_FIRESTORE") {
      ensureFirestoreAdminConfigured();
      const rows = await firestoreAdminQueryEquals("reseller_applications", "user_id", cleanId, 100);
      const list = rows.map((d) => firestoreDocToResellerApp(d.id, d.data));
      return list.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    }
    if (provider === "SUPABASE") {
      const rows = await supabaseRequest(
        `reseller_applications?user_id=eq.${encodeURIComponent(cleanId)}&select=*&order=created_at.desc`
      );
      return Array.isArray(rows) ? rows.map(rowToResellerApp) : [];
    }
    const all = await this.listResellerApplications();
    return all.filter((a) => a.user_id === cleanId);
  },
  async getResellerApplicationById(idOrTicket) {
    const clean = (idOrTicket || "").trim();
    if (!clean) return null;
    const provider = getActiveCloudAuthProvider();
    if (provider === "FIREBASE_FIRESTORE") {
      ensureFirestoreAdminConfigured();
      const direct = await firestoreAdminGetDoc("reseller_applications", clean);
      if (direct) {
        return firestoreDocToResellerApp(direct.id, direct.data);
      }
      const byTicket = await firestoreAdminQueryEquals(
        "reseller_applications",
        "ticket_code",
        clean.toUpperCase(),
        1
      );
      if (byTicket.length > 0) {
        return firestoreDocToResellerApp(byTicket[0].id, byTicket[0].data);
      }
      return null;
    }
    if (provider === "SUPABASE") {
      const byId = await supabaseRequest(
        `reseller_applications?id=eq.${encodeURIComponent(clean)}&select=*&limit=1`
      );
      if (Array.isArray(byId) && byId.length > 0) return rowToResellerApp(byId[0]);
      const byTicket = await supabaseRequest(
        `reseller_applications?ticket_code=eq.${encodeURIComponent(clean.toUpperCase())}&select=*&limit=1`
      );
      return Array.isArray(byTicket) && byTicket.length > 0 ? rowToResellerApp(byTicket[0]) : null;
    }
    const all = await this.listResellerApplications();
    const cleanLower = clean.toLowerCase();
    return all.find(
      (a) => a.id.toLowerCase() === cleanLower || a.ticket_code.toLowerCase() === cleanLower
    ) || null;
  },
  async saveResellerApplication(app2) {
    const provider = getActiveCloudAuthProvider();
    if (provider === "FIREBASE_FIRESTORE") {
      ensureFirestoreAdminConfigured();
      await firestoreAdminSetDoc(
        "reseller_applications",
        app2.id,
        resellerAppToFirestoreDoc(app2)
      );
      return app2;
    }
    if (provider === "SUPABASE") {
      const rows = await supabaseRequest("reseller_applications?on_conflict=id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=representation",
        body: resellerAppToRow(app2)
      });
      return Array.isArray(rows) && rows.length > 0 ? rowToResellerApp(rows[0]) : app2;
    }
    if (provider === "UPSTASH_KV") {
      const saveRes = await executeUpstashCommand(
        ["HSET", KV_RESELLER_APPS_HASH, app2.id, JSON.stringify(app2)],
        { bypassCooldown: true }
      );
      if (!saveRes.ok) {
        throw new CloudStorageError(
          `Gagal menyimpan pengajuan reseller ke database cloud (${saveRes.error}).`,
          "UPSTASH_KV",
          503
        );
      }
      db.saveResellerApplication(app2);
      return app2;
    }
    return db.saveResellerApplication(app2);
  }
};

// server/qris.ts
var MERCHANT_STATIC_QRIS = "00020101021126610014COM.GO-JEK.WWW01189360091433118405080210G3118405080303UMI51440014ID.CO.QRIS.WWW0215ID10254288628700303UMI5204581253033605802ID5914Toko Kelontong6015JAKARTA SELATAN61051243062070703A016304EA89";
function calculateCRC16(data) {
  let crc = 65535;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 32768) !== 0) {
        crc = (crc << 1 ^ 4129) & 65535;
      } else {
        crc = crc << 1 & 65535;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
function formatTLV(tag, value) {
  const length = value.length.toString().padStart(2, "0");
  return `${tag}${length}${value}`;
}
function parseTLV(str) {
  const map = /* @__PURE__ */ new Map();
  let i = 0;
  while (i < str.length) {
    const tag = str.substr(i, 2);
    const lenStr = str.substr(i + 2, 2);
    const len = parseInt(lenStr, 10);
    if (isNaN(len) || i + 4 + len > str.length) break;
    const val = str.substr(i + 4, len);
    map.set(tag, val);
    i += 4 + len;
  }
  return map;
}
function generateDynamicQRIS(options) {
  const { amount, orderId, baseStaticQris = MERCHANT_STATIC_QRIS } = options;
  if (!amount || amount <= 0) {
    throw new Error("Nominal transaksi harus lebih besar dari 0");
  }
  let clean = baseStaticQris.trim();
  const crcIdx = clean.lastIndexOf("6304");
  if (crcIdx !== -1) {
    clean = clean.substring(0, crcIdx);
  }
  const tlv = parseTLV(clean);
  tlv.set("01", "12");
  const formattedAmount = Math.round(amount).toString();
  tlv.set("54", formattedAmount);
  if (tlv.has("62")) {
    const originalTag62 = tlv.get("62");
    tlv.set("62", originalTag62);
  }
  const standardOrder = ["00", "01", "26", "51", "52", "53", "54", "58", "59", "60", "61", "62"];
  let payload = "";
  for (const tag of standardOrder) {
    if (tlv.has(tag)) {
      payload += formatTLV(tag, tlv.get(tag));
    }
  }
  for (const [tag, val] of tlv.entries()) {
    if (!standardOrder.includes(tag) && tag !== "63") {
      payload += formatTLV(tag, val);
    }
  }
  const payloadWithCrcTag = payload + "6304";
  const checksum = calculateCRC16(payloadWithCrcTag);
  return payloadWithCrcTag + checksum;
}

// server/inventory.ts
function checkStockAvailabilitySync(_items) {
  return {
    valid: true,
    outOfStockProducts: []
  };
}
async function validateStockForCheckout(items) {
  const release = await dbMutex.acquire();
  try {
    return checkStockAvailabilitySync(items);
  } finally {
    release();
  }
}
async function fulfillOrderAtomically(orderId, transactionId) {
  const release = await dbMutex.acquire();
  try {
    const order = db.getOrderById(orderId);
    if (!order) {
      return { success: false, error: "Order not found" };
    }
    if (order.status === "FULFILLED") {
      return {
        success: true,
        order,
        assignedCredentials: order.credentials
      };
    }
    if (order.status === "EXPIRED" || order.status === "CANCELLED") {
      return { success: false, error: `Order is in ${order.status} state` };
    }
    const assignedCredentials = [];
    const itemsToUpdate = [];
    const allInventory = db.getInventory();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    for (const cartItem of order.items) {
      const neededQty = cartItem.quantity;
      const matchingAvailable = allInventory.filter(
        (inv) => inv.productId === cartItem.product.id && inv.status === "AVAILABLE" && !itemsToUpdate.some((u) => u.id === inv.id)
      );
      if (matchingAvailable.length < neededQty) {
        return {
          success: false,
          error: `Insufficient stock for product ${cartItem.product.name} (Need: ${neededQty}, Available: ${matchingAvailable.length})`
        };
      }
      for (let i = 0; i < neededQty; i++) {
        const invItem = matchingAvailable[i];
        invItem.status = "SOLD";
        invItem.orderId = order.id;
        invItem.soldAt = now;
        itemsToUpdate.push(invItem);
        const duration = cartItem.product.durationBadge || "1 Bulan";
        const expiresAt = duration.toLowerCase().includes("year") || duration.toLowerCase().includes("tahun") ? "365 Hari dari sekarang" : duration.toLowerCase().includes("3 month") ? "90 Hari dari sekarang" : "30 Hari dari sekarang";
        assignedCredentials.push({
          serviceName: cartItem.product.name,
          productId: cartItem.product.id,
          accountEmail: invItem.accountEmail,
          accountPassword: invItem.accountPassword,
          licenseKey: invItem.licenseKey,
          loginUrl: invItem.loginUrl || "https://buybits.id",
          instructions: invItem.instructions || "Gunakan kredensial resmi ini untuk login.",
          expiresAt
        });
      }
    }
    for (const item of itemsToUpdate) {
      db.updateInventoryItem(item);
    }
    order.status = "FULFILLED";
    order.transactionId = transactionId;
    order.paidAt = now;
    order.fulfilledAt = now;
    order.credentials = assignedCredentials;
    db.saveOrder(order);
    return {
      success: true,
      order,
      assignedCredentials
    };
  } finally {
    release();
  }
}

// server/proofValidator.ts
import crypto4 from "crypto";
import fs3 from "fs";
import path3 from "path";
import { GoogleGenAI, Type } from "@google/genai";

// src/types.ts
var USDT_BEP20_WALLET_ADDRESS = "0x43c6ba1c6f82a2e8d8bafe985b19c3364a80b77d";
var USDT_BEP20_NETWORK = "BEP20 (BNB Smart Chain)";

// server/proofValidator.ts
var PROOFS_DIR = path3.join(getWritableDataDir(), "payment_proofs");
var MAX_PROOF_FILE_SIZE_BYTES = 5 * 1024 * 1024;
var AI_VISION_TIMEOUT_MS = 12e3;
function formatIdrPlain(amount) {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}
function formatUsdtPlain(amount) {
  return `${Number(amount).toFixed(2)} USDT`;
}
function inspectPngBuffer(buffer) {
  const PNG_SIG = [137, 80, 78, 71, 13, 10, 26, 10];
  if (buffer.length < 24) {
    return { valid: false, error: "File PNG tidak lengkap atau rusak." };
  }
  for (let i = 0; i < PNG_SIG.length; i++) {
    if (buffer[i] !== PNG_SIG[i]) {
      return { valid: false, error: "Signature file bukan PNG asli." };
    }
  }
  const ihdr = buffer.subarray(12, 16).toString("ascii");
  if (ihdr !== "IHDR") {
    return { valid: false, error: "Struktur header PNG (IHDR) tidak valid." };
  }
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return { valid: true, width, height };
}
function inspectJpegBuffer(buffer) {
  if (buffer.length < 4 || buffer[0] !== 255 || buffer[1] !== 216 || buffer[2] !== 255) {
    return { valid: false, error: "Signature file bukan JPEG/JPG asli." };
  }
  let offset = 2;
  let width;
  let height;
  while (offset + 3 < buffer.length) {
    if (buffer[offset] !== 255) {
      offset++;
      continue;
    }
    while (offset < buffer.length && buffer[offset] === 255) {
      offset++;
    }
    if (offset >= buffer.length) break;
    const marker = buffer[offset];
    offset++;
    if (marker === 0 || marker === 1 || marker >= 208 && marker <= 217) {
      if (marker === 217) break;
      continue;
    }
    if (offset + 2 > buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) {
      break;
    }
    const isSof = marker >= 192 && marker <= 195 || marker >= 197 && marker <= 199 || marker >= 201 && marker <= 203 || marker >= 205 && marker <= 207;
    if (isSof && offset + 7 <= buffer.length) {
      height = buffer.readUInt16BE(offset + 3);
      width = buffer.readUInt16BE(offset + 5);
      break;
    }
    if (marker === 218) {
      break;
    }
    offset += segmentLength;
  }
  return { valid: true, width, height };
}
function inspectWebpBuffer(buffer) {
  if (buffer.length < 16 || buffer.subarray(0, 4).toString("ascii") !== "RIFF" || buffer.subarray(8, 12).toString("ascii") !== "WEBP") {
    return { valid: false, error: "Signature file bukan WEBP asli." };
  }
  const chunkHeader = buffer.subarray(12, 16).toString("ascii");
  if (chunkHeader === "VP8X" && buffer.length >= 30) {
    const width = 1 + buffer.readUIntLE(24, 3);
    const height = 1 + buffer.readUIntLE(27, 3);
    return { valid: true, width, height };
  }
  if (chunkHeader === "VP8L" && buffer.length >= 25) {
    const bits = buffer.readUInt32LE(21);
    const width = (bits & 16383) + 1;
    const height = (bits >> 14 & 16383) + 1;
    return { valid: true, width, height };
  }
  if (chunkHeader === "VP8 " && buffer.length >= 30) {
    const width = buffer.readUInt16LE(26) & 16383;
    const height = buffer.readUInt16LE(28) & 16383;
    return { valid: true, width, height };
  }
  return { valid: true };
}
function inspectGifBuffer(buffer) {
  if (buffer.length < 10) {
    return { valid: false, error: "File GIF tidak lengkap atau rusak." };
  }
  const header = buffer.subarray(0, 6).toString("ascii");
  if (header !== "GIF87a" && header !== "GIF89a") {
    return { valid: false, error: "Signature file bukan GIF asli." };
  }
  const width = buffer.readUInt16LE(6);
  const height = buffer.readUInt16LE(8);
  return { valid: true, width, height };
}
function inspectBmpBuffer(buffer) {
  if (buffer.length < 26 || buffer[0] !== 66 || buffer[1] !== 77) {
    return { valid: false, error: "Signature file bukan BMP asli." };
  }
  const width = buffer.readInt32LE(18);
  const height = Math.abs(buffer.readInt32LE(22));
  if (width <= 0 || height <= 0) {
    return { valid: false, error: "Dimensi gambar BMP tidak valid." };
  }
  return { valid: true, width, height };
}
function detectIsobmffImage(buffer) {
  if (buffer.length < 16 || buffer.subarray(4, 8).toString("ascii") !== "ftyp") {
    return null;
  }
  const brand = buffer.subarray(8, 12).toString("ascii").toLowerCase();
  if (["avif", "avis"].includes(brand)) {
    return { mime: "image/avif", ext: "avif" };
  }
  if (["heic", "heix", "hevc", "hevx"].includes(brand)) {
    return { mime: "image/heic", ext: "heic" };
  }
  if (["mif1", "msf1", "heif", "heis", "hevs"].includes(brand)) {
    return { mime: "image/heif", ext: "heif" };
  }
  return null;
}
var RAW_MIME_MAP = {
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/jfif": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/png": "image/png",
  "image/x-png": "image/png",
  "image/webp": "image/webp",
  "image/heic": "image/heic",
  "image/heif": "image/heif",
  "image/gif": "image/gif",
  "image/bmp": "image/bmp",
  "image/x-ms-bmp": "image/bmp",
  "image/avif": "image/avif",
  "image/tiff": "image/tiff",
  "image/x-tiff": "image/tiff",
  "image/x-icon": "image/x-icon",
  "image/vnd.microsoft.icon": "image/x-icon"
};
function parseAndValidateImageDataUrl(imageDataUrl) {
  if (!imageDataUrl || typeof imageDataUrl !== "string") {
    return { valid: false, error: "Bukti pembayaran (foto) wajib diunggah." };
  }
  const match = /^data:([^;]*);base64,([A-Za-z0-9+/=\s]+)$/.exec(imageDataUrl.trim());
  if (!match) {
    return {
      valid: false,
      error: "Format unggahan tidak valid. Gunakan file foto atau gambar (maksimal 5 MB)."
    };
  }
  const rawMime = match[1].toLowerCase().trim();
  const isGenericBinaryMime = rawMime === "" || rawMime === "application/octet-stream";
  const normalizedDeclaredMime = RAW_MIME_MAP[rawMime] || (rawMime.startsWith("image/") && rawMime !== "image/svg+xml" ? "image/jpeg" : null);
  if (!isGenericBinaryMime && !normalizedDeclaredMime) {
    return {
      valid: false,
      error: `Format file "${rawMime}" tidak diizinkan. Hanya file foto/gambar yang diperbolehkan.`
    };
  }
  const base64Body = match[2].replace(/\s+/g, "");
  const buffer = Buffer.from(base64Body, "base64");
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: "File gambar kosong atau rusak." };
  }
  if (buffer.length > MAX_PROOF_FILE_SIZE_BYTES) {
    const sizeMb = (buffer.length / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `Ukuran foto (${sizeMb} MB) melebihi batas maksimal 5 MB.`
    };
  }
  const isPngMagic = buffer.length >= 8 && buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71;
  const isJpegMagic = buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
  const isWebpMagic = buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  const isGifMagic = buffer.length >= 6 && (buffer.subarray(0, 6).toString("ascii") === "GIF87a" || buffer.subarray(0, 6).toString("ascii") === "GIF89a");
  const isBmpMagic = buffer.length >= 26 && buffer[0] === 66 && buffer[1] === 77;
  const isTiffMagic = buffer.length >= 4 && (buffer[0] === 73 && buffer[1] === 73 && buffer[2] === 42 && buffer[3] === 0 || buffer[0] === 77 && buffer[1] === 77 && buffer[2] === 0 && buffer[3] === 42);
  const isIcoMagic = buffer.length >= 4 && buffer[0] === 0 && buffer[1] === 0 && buffer[2] === 1 && buffer[3] === 0;
  const isobmff = detectIsobmffImage(buffer);
  let detectedMime = null;
  let extension = null;
  let inspection = { valid: true };
  if (isPngMagic) {
    detectedMime = "image/png";
    extension = "png";
    inspection = inspectPngBuffer(buffer);
  } else if (isJpegMagic) {
    detectedMime = "image/jpeg";
    extension = "jpg";
    inspection = inspectJpegBuffer(buffer);
  } else if (isWebpMagic) {
    detectedMime = "image/webp";
    extension = "webp";
    inspection = inspectWebpBuffer(buffer);
  } else if (isGifMagic) {
    detectedMime = "image/gif";
    extension = "gif";
    inspection = inspectGifBuffer(buffer);
  } else if (isBmpMagic) {
    detectedMime = "image/bmp";
    extension = "bmp";
    inspection = inspectBmpBuffer(buffer);
  } else if (isTiffMagic) {
    detectedMime = "image/tiff";
    extension = "tiff";
  } else if (isIcoMagic) {
    detectedMime = "image/x-icon";
    extension = "ico";
  } else if (isobmff) {
    detectedMime = isobmff.mime;
    extension = isobmff.ext;
  } else {
    return {
      valid: false,
      error: "File ditolak: isi file bukan foto atau gambar asli (kemungkinan HTML, PDF, atau dokumen yang diubah ekstensinya)."
    };
  }
  if (!inspection.valid) {
    return {
      valid: false,
      error: inspection.error || "Struktur file gambar rusak atau tidak valid."
    };
  }
  const fileHash = crypto4.createHash("sha256").update(buffer).digest("hex");
  return {
    valid: true,
    mimeType: detectedMime,
    extension,
    buffer,
    fileSizeBytes: buffer.length,
    width: inspection.width,
    height: inspection.height,
    fileHash
  };
}
var GEMINI_SUPPORTED_MIMES = /* @__PURE__ */ new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif"
]);
async function analyzeReceiptWithGeminiVision(buffer, mimeType, expectedAmountIdr, optionsOrTimeout) {
  const timeoutMs = typeof optionsOrTimeout === "number" ? optionsOrTimeout : optionsOrTimeout?.timeoutMs ?? AI_VISION_TIMEOUT_MS;
  const paymentCurrency = typeof optionsOrTimeout === "object" && optionsOrTimeout?.paymentCurrency === "USDT" ? "USDT" : "IDR";
  const expectedAmountUsdt = typeof optionsOrTimeout === "object" ? optionsOrTimeout?.expectedAmountUsdt : void 0;
  if (!GEMINI_SUPPORTED_MIMES.has(mimeType)) {
    return {
      analysis: null,
      error: `Format ${mimeType} dialihkan ke pemeriksaan manual admin.`
    };
  }
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return { analysis: null, error: "GEMINI_API_KEY belum dikonfigurasi" };
  }
  try {
    const ai = new GoogleGenAI({ apiKey });
    const isUsdtOrder = paymentCurrency === "USDT" && (expectedAmountUsdt ?? 0) > 0;
    const prompt = [
      "Anda adalah asisten auditor pembayaran untuk toko digital Indonesia (BuyBits).",
      isUsdtOrder ? "Pesanan ini menggunakan pembayaran CRYPTO USDT (BEP20 / BNB Smart Chain). Periksa gambar ini untuk menentukan apakah ini foto/screenshot bukti transfer USDT dari:" : "Periksa gambar ini untuk menentukan apakah ini bukti transfer / struk pembayaran dari:",
      ...isUsdtOrder ? [
        "- Exchange / Wallet Crypto (Binance, Bybit, OKX, Bitget, Trust Wallet, MetaMask, Tokocrypto, Indodax, Pintu, SafePal, BscScan)",
        `- Tujuan wallet merchant (BEP20): ${USDT_BEP20_WALLET_ADDRESS}`,
        "- Foto/screenshot bukti pengiriman USDT atau konfirmasi transaksi blockchain BSC/BEP20"
      ] : [
        "- Mobile banking (BCA, Mandiri, BRI, BNI, BSI, SeaBank, Jago, CIMB, Permata, dll)",
        "- Internet banking",
        "- E-wallet (GoPay, DANA, OVO, ShopeePay, LinkAja)",
        "- QRIS",
        "- Screenshot transaksi atau foto layar/struk dari kamera HP"
      ],
      "",
      isUsdtOrder ? `Total tagihan pesanan: ${formatUsdtPlain(expectedAmountUsdt)} (setara ~${formatIdrPlain(expectedAmountIdr)}).` : `Total tagihan pesanan: ${formatIdrPlain(expectedAmountIdr)} (${Math.round(expectedAmountIdr)}).`,
      "",
      "PENTING (Toleransi Bukti Asli & Filter Ketat Non-Transaksi):",
      "- Berikan toleransi terhadap perbedaan layout aplikasi, font, warna, resolusi rendah, foto kamera agak miring/sedikit buram, atau sebagian teks tidak terbaca.",
      "- Jika gambar tampak seperti foto/screenshot struk atau bukti transaksi pembayaran meski sebagian teks buram atau terpotong, klasifikasikan sebagai PAYMENT_RECEIPT dan isPaymentReceipt=true.",
      "- HANYA terima foto atau screenshot bukti transaksi pembayaran. Tolak (isPaymentReceipt=false) jika gambar BUKAN bukti transaksi (misalnya anime, meme, screenshot game, screenshot aplikasi/website/dashboard biasa, selfie/foto pribadi/pemandangan, gambar kosong polos, dokumen teks non-transfer, atau gambar random lain).",
      "",
      "Ekstrak informasi yang terbaca (isi null jika tidak terbaca jelas, jangan mengarang):",
      isUsdtOrder ? "- transferAmountIdr: isi dengan angka jumlah USDT yang ditransfer (boleh desimal, contoh: 12.5 atau 2.41), atau null jika ragu/tidak terbaca." : "- transferAmountIdr: angka integer Rupiah (contoh: 110987), atau null jika ragu/tidak terbaca.",
      "- transactionDate: tanggal/waktu transaksi.",
      "- recipientName: nama penerima/merchant/alamat wallet tujuan jika tersedia.",
      "- senderName: nama/wallet pengirim jika tersedia.",
      isUsdtOrder ? "- bankOrProvider: nama wallet/exchange/jaringan (contoh: Binance BEP20, Trust Wallet BSC, Tokocrypto)." : "- bankOrProvider: nama bank/e-wallet/QRIS (contoh: BCA, DANA, GoPay, QRIS).",
      "- transactionStatus: SUCCESS (berhasil/sukses/lunas/completed/confirmed), PENDING (processing/confirming), FAILED (gagal/dibatalkan/failed), atau UNKNOWN.",
      "- confidence: HIGH (sangat yakin & jelas), MEDIUM (bukti transfer tetapi agak buram/sebagian teks hilang), LOW (sangat buram/kurang yakin).",
      "- reason: ringkasan singkat dalam Bahasa Indonesia."
    ].join("\n");
    const timeoutPromise = new Promise((resolve) => {
      setTimeout(() => resolve({ timedOut: true }), timeoutMs);
    });
    const apiPromise = ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: buffer.toString("base64")
              }
            }
          ]
        }
      ],
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isPaymentReceipt: { type: Type.BOOLEAN },
            imageCategory: {
              type: Type.STRING,
              enum: [
                "PAYMENT_RECEIPT",
                "ANIME",
                "MEME",
                "GAME_SCREENSHOT",
                "SELFIE_OR_PERSONAL",
                "BLANK_OR_SOLID",
                "OTHER_IRRELEVANT"
              ]
            },
            transferAmountIdr: { type: Type.NUMBER, nullable: true },
            transactionDate: { type: Type.STRING, nullable: true },
            recipientName: { type: Type.STRING, nullable: true },
            senderName: { type: Type.STRING, nullable: true },
            bankOrProvider: { type: Type.STRING, nullable: true },
            transactionStatus: {
              type: Type.STRING,
              enum: ["SUCCESS", "PENDING", "FAILED", "UNKNOWN"]
            },
            confidence: {
              type: Type.STRING,
              enum: ["HIGH", "MEDIUM", "LOW"]
            },
            reason: { type: Type.STRING }
          },
          required: [
            "isPaymentReceipt",
            "imageCategory",
            "transactionStatus",
            "confidence",
            "reason"
          ]
        }
      }
    });
    const raced = await Promise.race([apiPromise, timeoutPromise]);
    if ("timedOut" in raced) {
      console.warn("[ProofValidator] Gemini Vision timeout, routing to REVIEW");
      return { analysis: null, timedOut: true, error: "OCR/AI timeout" };
    }
    const rawText = raced.text;
    if (!rawText) {
      return { analysis: null, error: "Empty AI response" };
    }
    const parsed = JSON.parse(rawText);
    return { analysis: parsed };
  } catch (err) {
    console.warn("[ProofValidator] Gemini Vision error, routing to REVIEW:", err?.message || err);
    return { analysis: null, error: err?.message || "AI Vision error" };
  }
}
var IRRELEVANT_CATEGORY_MESSAGES = {
  ANIME: "Gambar ditolak: terdeteksi gambar anime/ilustrasi, bukan bukti transfer pembayaran.",
  MEME: "Gambar ditolak: terdeteksi meme/gambar hiburan, bukan bukti transfer pembayaran.",
  GAME_SCREENSHOT: "Gambar ditolak: terdeteksi screenshot game, bukan bukti transfer pembayaran.",
  SELFIE_OR_PERSONAL: "Gambar ditolak: terdeteksi foto pribadi/orang/objek, bukan bukti transfer pembayaran.",
  BLANK_OR_SOLID: "Gambar ditolak: gambar kosong atau tidak terbaca.",
  OTHER_IRRELEVANT: "Gambar ditolak: gambar tidak terdeteksi sebagai bukti transfer pembayaran."
};
function evaluateReceiptAnalysis(analysisResult, expectedAmountIdr, options) {
  const checkedAt = (/* @__PURE__ */ new Date()).toISOString();
  const { analysis, timedOut } = analysisResult;
  const paymentCurrency = options?.paymentCurrency === "USDT" && (options?.expectedAmountUsdt ?? 0) > 0 ? "USDT" : "IDR";
  const expectedAmountUsdt = options?.expectedAmountUsdt ?? 0;
  if (!analysis) {
    return {
      accepted: true,
      validation: {
        status: "REVIEW",
        engine: "HEURISTIC_FALLBACK",
        confidence: "LOW",
        category: "UNVERIFIED_IMAGE",
        expectedCurrency: paymentCurrency,
        extractedAmount: null,
        extractedDate: null,
        extractedRecipient: null,
        extractedSender: null,
        extractedBank: null,
        extractedStatus: "UNKNOWN",
        amountMatchesOrder: false,
        reason: timedOut ? "Pemeriksaan OCR/AI mengalami timeout; bukti transfer diteruskan ke pemeriksaan manual admin." : "Pemeriksaan AI belum aktif atau mengalami kendala; bukti transfer diteruskan ke pemeriksaan manual admin.",
        checkedAt
      }
    };
  }
  const isStrictIrrelevant = [
    "ANIME",
    "MEME",
    "GAME_SCREENSHOT",
    "SELFIE_OR_PERSONAL",
    "BLANK_OR_SOLID"
  ].includes(analysis.imageCategory);
  if (!analysis.isPaymentReceipt && analysis.imageCategory !== "PAYMENT_RECEIPT") {
    if (analysis.imageCategory === "OTHER_IRRELEVANT" && analysis.confidence === "LOW") {
      return {
        accepted: true,
        validation: {
          status: "REVIEW",
          engine: "GEMINI_VISION",
          confidence: analysis.confidence,
          category: analysis.imageCategory,
          extractedAmount: analysis.transferAmountIdr ?? null,
          extractedDate: analysis.transactionDate ?? null,
          extractedRecipient: analysis.recipientName ?? null,
          extractedSender: analysis.senderName ?? null,
          extractedBank: analysis.bankOrProvider ?? null,
          extractedStatus: analysis.transactionStatus,
          amountMatchesOrder: false,
          reason: "Gambar kurang jelas untuk dipastikan otomatis; diteruskan ke pemeriksaan manual admin.",
          checkedAt
        }
      };
    }
    if (isStrictIrrelevant || analysis.confidence !== "LOW") {
      const reason = IRRELEVANT_CATEGORY_MESSAGES[analysis.imageCategory] || analysis.reason || "Foto terdeteksi bukan bukti transfer standar; ditandai untuk pemeriksaan admin.";
      return {
        accepted: true,
        validation: {
          status: "REJECTED",
          engine: "GEMINI_VISION",
          confidence: analysis.confidence,
          category: analysis.imageCategory,
          expectedCurrency: paymentCurrency,
          extractedAmount: analysis.transferAmountIdr ?? null,
          extractedDate: analysis.transactionDate ?? null,
          extractedRecipient: analysis.recipientName ?? null,
          extractedSender: analysis.senderName ?? null,
          extractedBank: analysis.bankOrProvider ?? null,
          extractedStatus: analysis.transactionStatus,
          amountMatchesOrder: false,
          reason,
          checkedAt
        }
      };
    }
  }
  if (analysis.transactionStatus === "FAILED") {
    if (analysis.confidence === "HIGH") {
      const reason = "Status transaksi pada foto terdeteksi GAGAL / DIBATALKAN; ditandai untuk pemeriksaan admin.";
      return {
        accepted: true,
        validation: {
          status: "REJECTED",
          engine: "GEMINI_VISION",
          confidence: analysis.confidence,
          category: analysis.imageCategory,
          expectedCurrency: paymentCurrency,
          extractedAmount: analysis.transferAmountIdr ?? null,
          extractedDate: analysis.transactionDate ?? null,
          extractedRecipient: analysis.recipientName ?? null,
          extractedSender: analysis.senderName ?? null,
          extractedBank: analysis.bankOrProvider ?? null,
          extractedStatus: analysis.transactionStatus,
          amountMatchesOrder: false,
          reason,
          checkedAt
        }
      };
    }
    return {
      accepted: true,
      validation: {
        status: "REVIEW",
        engine: "GEMINI_VISION",
        confidence: analysis.confidence,
        category: analysis.imageCategory,
        extractedAmount: analysis.transferAmountIdr ?? null,
        extractedDate: analysis.transactionDate ?? null,
        extractedRecipient: analysis.recipientName ?? null,
        extractedSender: analysis.senderName ?? null,
        extractedBank: analysis.bankOrProvider ?? null,
        extractedStatus: analysis.transactionStatus,
        amountMatchesOrder: false,
        reason: "Status transaksi perlu dipastikan manual oleh admin.",
        checkedAt
      }
    };
  }
  const hasNumericAmount = typeof analysis.transferAmountIdr === "number" && Number.isFinite(analysis.transferAmountIdr) && analysis.transferAmountIdr > 0;
  const extractedNormalized = hasNumericAmount ? paymentCurrency === "USDT" ? Math.round(analysis.transferAmountIdr * 100) / 100 : Math.round(analysis.transferAmountIdr) : null;
  const expectedFormatted = paymentCurrency === "USDT" ? formatUsdtPlain(expectedAmountUsdt) : formatIdrPlain(Math.round(expectedAmountIdr));
  const extractedFormatted = extractedNormalized !== null ? paymentCurrency === "USDT" ? formatUsdtPlain(extractedNormalized) : formatIdrPlain(extractedNormalized) : "";
  const amountMatchesOrder = extractedNormalized !== null && (paymentCurrency === "USDT" ? Math.abs(extractedNormalized - expectedAmountUsdt) <= 0.05 : extractedNormalized === Math.round(expectedAmountIdr));
  if (extractedNormalized !== null && !amountMatchesOrder) {
    if (analysis.confidence === "HIGH") {
      const reason = `Nominal pada foto (${extractedFormatted}) berbeda dari tagihan (${expectedFormatted}); ditandai untuk verifikasi admin.`;
      return {
        accepted: true,
        validation: {
          status: "REJECTED",
          engine: "GEMINI_VISION",
          confidence: analysis.confidence,
          category: analysis.imageCategory,
          expectedCurrency: paymentCurrency,
          extractedAmount: extractedNormalized,
          extractedDate: analysis.transactionDate ?? null,
          extractedRecipient: analysis.recipientName ?? null,
          extractedSender: analysis.senderName ?? null,
          extractedBank: analysis.bankOrProvider ?? null,
          extractedStatus: analysis.transactionStatus,
          amountMatchesOrder: false,
          reason,
          checkedAt
        }
      };
    }
    return {
      accepted: true,
      validation: {
        status: "REVIEW",
        engine: "GEMINI_VISION",
        confidence: analysis.confidence,
        category: analysis.imageCategory,
        expectedCurrency: paymentCurrency,
        extractedAmount: extractedNormalized,
        extractedDate: analysis.transactionDate ?? null,
        extractedRecipient: analysis.recipientName ?? null,
        extractedSender: analysis.senderName ?? null,
        extractedBank: analysis.bankOrProvider ?? null,
        extractedStatus: analysis.transactionStatus,
        amountMatchesOrder: false,
        reason: `OCR membaca nominal ${extractedFormatted} dengan keyakinan ${analysis.confidence}; perlu pemeriksaan manual admin.`,
        checkedAt
      }
    };
  }
  const isSuccessStatus = analysis.transactionStatus === "SUCCESS";
  if (analysis.confidence !== "HIGH" || !amountMatchesOrder || !isSuccessStatus) {
    return {
      accepted: true,
      validation: {
        status: "REVIEW",
        engine: "GEMINI_VISION",
        confidence: analysis.confidence,
        category: analysis.imageCategory,
        expectedCurrency: paymentCurrency,
        extractedAmount: extractedNormalized,
        extractedDate: analysis.transactionDate ?? null,
        extractedRecipient: analysis.recipientName ?? null,
        extractedSender: analysis.senderName ?? null,
        extractedBank: analysis.bankOrProvider ?? null,
        extractedStatus: analysis.transactionStatus,
        amountMatchesOrder,
        reason: analysis.reason || "Bukti transfer diterima, namun sebagian informasi memerlukan pemeriksaan manual admin.",
        checkedAt
      }
    };
  }
  return {
    accepted: true,
    validation: {
      status: "VALID",
      engine: "GEMINI_VISION",
      confidence: analysis.confidence,
      category: analysis.imageCategory,
      expectedCurrency: paymentCurrency,
      extractedAmount: extractedNormalized,
      extractedDate: analysis.transactionDate ?? null,
      extractedRecipient: analysis.recipientName ?? null,
      extractedSender: analysis.senderName ?? null,
      extractedBank: analysis.bankOrProvider ?? null,
      extractedStatus: analysis.transactionStatus,
      amountMatchesOrder: true,
      reason: analysis.reason || "Lolos pemeriksaan awal: bukti transfer terbaca jelas dan nominal sesuai tagihan. Menunggu verifikasi admin.",
      checkedAt
    }
  };
}
async function validateAndStorePaymentProof(params) {
  const {
    orderId,
    expectedAmountIdr,
    expectedAmountUsdt,
    paymentCurrency = "IDR",
    imageDataUrl,
    findDuplicateOrderByHash,
    aiAnalyzer = analyzeReceiptWithGeminiVision,
    persistFile = true
  } = params;
  const parsed = parseAndValidateImageDataUrl(imageDataUrl);
  if (!parsed.valid || !parsed.buffer || !parsed.mimeType || !parsed.fileHash || !parsed.extension) {
    return {
      accepted: false,
      httpStatus: 400,
      error: parsed.error || "File bukti transfer tidak valid.",
      validation: {
        status: "REJECTED",
        engine: "HEURISTIC_FALLBACK",
        confidence: "HIGH",
        category: "INVALID_FILE",
        amountMatchesOrder: false,
        reason: parsed.error || "File bukti transfer tidak valid.",
        checkedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    };
  }
  const duplicateOrder = findDuplicateOrderByHash(parsed.fileHash, orderId);
  if (duplicateOrder) {
    const dupMsg = `Bukti transfer ini sudah pernah digunakan pada pesanan #${duplicateOrder.orderNumber}. Gunakan bukti transfer baru yang sesuai.`;
    return {
      accepted: false,
      httpStatus: 409,
      error: dupMsg,
      validation: {
        status: "REJECTED",
        engine: "HEURISTIC_FALLBACK",
        confidence: "HIGH",
        category: "DUPLICATE_PROOF",
        amountMatchesOrder: false,
        reason: dupMsg,
        checkedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    };
  }
  let aiResult;
  try {
    aiResult = await aiAnalyzer(parsed.buffer, parsed.mimeType, expectedAmountIdr, {
      paymentCurrency,
      expectedAmountUsdt
    });
  } catch (err) {
    aiResult = { analysis: null, error: err?.message || "AI analyzer exception" };
  }
  const evaluation = evaluateReceiptAnalysis(aiResult, expectedAmountIdr, {
    paymentCurrency,
    expectedAmountUsdt
  });
  if (!evaluation.accepted) {
    return {
      accepted: false,
      httpStatus: 400,
      error: evaluation.error,
      fileHash: parsed.fileHash,
      mimeType: parsed.mimeType,
      fileSizeBytes: parsed.fileSizeBytes,
      validation: evaluation.validation
    };
  }
  let storedFilePath;
  if (persistFile) {
    try {
      if (!fs3.existsSync(PROOFS_DIR)) {
        fs3.mkdirSync(PROOFS_DIR, { recursive: true });
      }
      const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, "_");
      const fileName = `${safeOrderId}-${Date.now()}.${parsed.extension}`;
      const fullPath = path3.join(PROOFS_DIR, fileName);
      fs3.writeFileSync(fullPath, parsed.buffer);
      storedFilePath = `data_store/payment_proofs/${fileName}`;
    } catch (err) {
      console.error("[ProofValidator] Failed to persist proof image to disk:", err);
    }
  }
  return {
    accepted: true,
    httpStatus: 200,
    fileHash: parsed.fileHash,
    mimeType: parsed.mimeType,
    fileSizeBytes: parsed.fileSizeBytes,
    storedFilePath,
    validation: evaluation.validation
  };
}

// src/utils/resellerPricing.ts
var RESELLER_DISCOUNT_PERCENT = 20;
var RESELLER_MIN_ELIGIBLE_PRICE_IDR = 5e4;
function isApprovedResellerAccount(user) {
  return Boolean(user && user.is_reseller_approved === true);
}
function calculateResellerPriceIdr(basePriceIdr, isApprovedReseller) {
  const cleanBase = Math.max(0, Math.round(Number(basePriceIdr) || 0));
  const isEligible = Boolean(isApprovedReseller && cleanBase > RESELLER_MIN_ELIGIBLE_PRICE_IDR);
  if (!isEligible) {
    return {
      basePriceIdr: cleanBase,
      finalPriceIdr: cleanBase,
      discountAmountIdr: 0,
      discountPercent: 0,
      isResellerDiscountApplied: false
    };
  }
  const discountAmountIdr = Math.round(cleanBase * RESELLER_DISCOUNT_PERCENT / 100);
  const finalPriceIdr = Math.max(0, cleanBase - discountAmountIdr);
  return {
    basePriceIdr: cleanBase,
    finalPriceIdr,
    discountAmountIdr,
    discountPercent: RESELLER_DISCOUNT_PERCENT,
    isResellerDiscountApplied: true
  };
}

// server/exchangeRate.ts
import fs4 from "fs";
import path4 from "path";
var DATA_DIR2 = getWritableDataDir();
var CACHE_FILE = path4.join(DATA_DIR2, "exchange_rate.json");
var SAFE_FALLBACK_RATE = 16600;
var SAFE_FALLBACK_CNY_RATE = 7.25;
var SAFE_FALLBACK_MYR_RATE = 4.45;
var activeRateData = {
  rate: SAFE_FALLBACK_RATE,
  cnyRate: SAFE_FALLBACK_CNY_RATE,
  myrRate: SAFE_FALLBACK_MYR_RATE,
  lastUpdated: (/* @__PURE__ */ new Date()).toISOString(),
  timestamp: Date.now(),
  expiresAt: Date.now() + 24 * 60 * 60 * 1e3,
  source: "initial_fallback"
};
function isValidRate2(rate) {
  return typeof rate === "number" && !isNaN(rate) && rate >= 1e4 && rate <= 35e3;
}
function loadCachedRate() {
  try {
    const readableCache = resolveReadableDataFile("exchange_rate.json");
    if (fs4.existsSync(readableCache)) {
      const raw = fs4.readFileSync(readableCache, "utf-8");
      const parsed = JSON.parse(raw);
      if (isValidRate2(parsed?.rate) && typeof parsed.timestamp === "number") {
        return parsed;
      }
    }
  } catch (err) {
    console.warn("[ExchangeRate] Failed to read cached rate file:", err);
  }
  return null;
}
function saveCachedRate(data) {
  try {
    if (!fs4.existsSync(DATA_DIR2)) {
      fs4.mkdirSync(DATA_DIR2, { recursive: true });
    }
    fs4.writeFileSync(CACHE_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("[ExchangeRate] Failed to write cache file:", err);
  }
}
async function fetchLiveExchangeRate() {
  const now = Date.now();
  const ttlMs = 24 * 60 * 60 * 1e3;
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      headers: { "User-Agent": "BuyBits-Rate-Sync/1.0" },
      signal: AbortSignal.timeout(6e3)
    });
    if (res.ok) {
      const data = await res.json();
      const idrRate = Number(data?.rates?.IDR);
      const cnyRate = Number(data?.rates?.CNY) || SAFE_FALLBACK_CNY_RATE;
      const myrRate = Number(data?.rates?.MYR) || SAFE_FALLBACK_MYR_RATE;
      if (isValidRate2(idrRate)) {
        const result = {
          rate: Math.round(idrRate * 100) / 100,
          // Round to 2 decimals for precision
          cnyRate: Math.round(cnyRate * 1e4) / 1e4,
          myrRate: Math.round(myrRate * 1e4) / 1e4,
          lastUpdated: data.time_last_update_utc || (/* @__PURE__ */ new Date()).toISOString(),
          timestamp: now,
          expiresAt: now + ttlMs,
          source: "open.er-api.com"
        };
        activeRateData = result;
        saveCachedRate(result);
        console.log(`[ExchangeRate] Live rate updated from Open ER API: $1 = Rp ${result.rate.toLocaleString("id-ID")}`);
        return result;
      }
    }
  } catch (err) {
    console.warn("[ExchangeRate] Primary API failed:", err.message || err);
  }
  try {
    const res = await fetch("https://api.exchangerate-api.com/v4/latest/USD", {
      headers: { "User-Agent": "BuyBits-Rate-Sync/1.0" },
      signal: AbortSignal.timeout(6e3)
    });
    if (res.ok) {
      const data = await res.json();
      const idrRate = Number(data?.rates?.IDR);
      if (isValidRate2(idrRate)) {
        const result = {
          rate: Math.round(idrRate * 100) / 100,
          lastUpdated: data.date ? new Date(data.date).toISOString() : (/* @__PURE__ */ new Date()).toISOString(),
          timestamp: now,
          expiresAt: now + ttlMs,
          source: "api.exchangerate-api.com"
        };
        activeRateData = result;
        saveCachedRate(result);
        console.log(`[ExchangeRate] Live rate updated from Secondary API: $1 = Rp ${result.rate.toLocaleString("id-ID")}`);
        return result;
      }
    }
  } catch (err) {
    console.warn("[ExchangeRate] Secondary API failed:", err.message || err);
  }
  const cached = loadCachedRate();
  if (cached && isValidRate2(cached.rate)) {
    activeRateData = cached;
    console.warn(`[ExchangeRate] Using existing cached rate: $1 = Rp ${cached.rate.toLocaleString("id-ID")} (${cached.source})`);
    return cached;
  }
  console.warn(`[ExchangeRate] All rate sources failed. Using safe fallback: $1 = Rp ${SAFE_FALLBACK_RATE}`);
  return activeRateData;
}
function initExchangeRateSystem() {
  const cached = loadCachedRate();
  if (cached && isValidRate2(cached.rate)) {
    activeRateData = cached;
    const isExpired = Date.now() > cached.expiresAt;
    console.log(`[ExchangeRate] Loaded cache: $1 = Rp ${cached.rate.toLocaleString("id-ID")} (expired: ${isExpired})`);
    if (isExpired) {
      fetchLiveExchangeRate().catch(() => {
      });
    }
  } else {
    fetchLiveExchangeRate().catch(() => {
    });
  }
  if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
    const TWELVE_HOURS_MS = 12 * 60 * 60 * 1e3;
    setInterval(() => {
      fetchLiveExchangeRate().catch((err) => {
        console.error("[ExchangeRate] Scheduled update error:", err);
      });
    }, TWELVE_HOURS_MS).unref();
  }
}
function getExchangeRate() {
  return activeRateData.rate;
}
function getExchangeRateDetails() {
  return activeRateData;
}

// server/index.ts
var app = express();
var PORT = process.env.PORT || 3001;
initExchangeRateSystem();
var IS_PROD_RUNTIME = process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
var WEBHOOK_SECRET = process.env.WEBHOOK_SECRET?.trim() || "";
function sanitizePlainText(value, maxLength = 200) {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLength);
}
function isAllowedCorsOrigin(origin) {
  if (!origin) return false;
  const configuredOrigin = process.env.APP_URL?.trim();
  if (configuredOrigin && origin === configuredOrigin) return true;
  if (/^https:\/\/(www\.)?buybits\.xyz$/i.test(origin)) return true;
  if (/^https:\/\/buybits[a-z0-9-]*\.vercel\.app$/i.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isAllowedCorsOrigin(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Vary", "Origin");
    res.header("Access-Control-Allow-Credentials", "true");
  }
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Webhook-Signature, X-Order-Token, X-User-Token, X-Firebase-Token");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});
var rateLimitWindowMs = 60 * 1e3;
var rateLimitBuckets = [];
var MAX_RATE_LIMIT_IPS = 1e4;
setInterval(() => {
  const cutoff = Date.now() - rateLimitWindowMs;
  for (const bucket of rateLimitBuckets) {
    for (const [ip, timestamps] of bucket.entries()) {
      const active = timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        bucket.delete(ip);
      } else if (active.length !== timestamps.length) {
        bucket.set(ip, active);
      }
    }
  }
}, 5 * 60 * 1e3).unref();
app.use((req, res, next) => {
  const acceptEncoding = req.headers["accept-encoding"] || "";
  if (!acceptEncoding.includes("gzip") || !req.path.startsWith("/api")) {
    return next();
  }
  const origJson = res.json.bind(res);
  res.json = (body) => {
    try {
      const jsonStr = JSON.stringify(body);
      if (Buffer.byteLength(jsonStr, "utf-8") <= 2048 || res.headersSent) {
        return origJson(body);
      }
      zlib.gzip(jsonStr, (err, compressed) => {
        if (err || res.headersSent) {
          return origJson(body);
        }
        res.setHeader("Content-Encoding", "gzip");
        res.setHeader("Vary", "Accept-Encoding");
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Content-Length", compressed.length.toString());
        res.end(compressed);
      });
      return res;
    } catch {
      return origJson(body);
    }
  };
  next();
});
var apiRateLimiter = (maxRequestsPerMinute) => {
  const ipRequestHistory = /* @__PURE__ */ new Map();
  rateLimitBuckets.push(ipRequestHistory);
  return (req, res, next) => {
    const rawIp = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress || "127.0.0.1";
    const now = Date.now();
    const timestamps = (ipRequestHistory.get(rawIp) || []).filter((time) => now - time < rateLimitWindowMs);
    if (timestamps.length >= maxRequestsPerMinute) {
      return res.status(429).json({
        success: false,
        error: "Terlalu banyak permintaan (Rate limit exceeded). Silakan coba lagi dalam 1 menit."
      });
    }
    if (!ipRequestHistory.has(rawIp) && ipRequestHistory.size >= MAX_RATE_LIMIT_IPS) {
      const oldestKey = ipRequestHistory.keys().next().value;
      if (oldestKey) ipRequestHistory.delete(oldestKey);
    }
    timestamps.push(now);
    ipRequestHistory.set(rawIp, timestamps);
    next();
  };
};
var antiScraperDefense = (req, res, next) => {
  const ua = (req.headers["user-agent"] || "").toLowerCase();
  if (req.path === "/api/health") {
    return next();
  }
  const blockedBotSignatures = [
    "headlesschrome",
    "puppeteer",
    "playwright",
    "selenium",
    "phantomjs",
    "python-urllib",
    "python-requests",
    "aiohttp",
    "scrapy",
    "wget",
    "curl/",
    "postmanruntime",
    "node-fetch",
    "go-http-client",
    "libwww-perl"
  ];
  const isBlockedBot = blockedBotSignatures.some((sig) => ua.includes(sig));
  if (isBlockedBot) {
    console.warn(`[SECURITY 403] Bot scraper blocked from IP ${req.ip} with User-Agent: ${ua}`);
    return res.status(403).json({
      success: false,
      error: "403 Forbidden: Akses otomatis / Bot Scraper diblokir oleh Buybits Security Engine."
    });
  }
  next();
};
app.use("/api", antiScraperDefense);
app.use("/api", apiRateLimiter(120));
app.use("/api/orders/checkout", apiRateLimiter(20));
app.use("/api", async (req, _res, next) => {
  if (req.path === "/health" || req.path === "/products" || req.path === "/exchange-rate" || req.path.startsWith("/auth/") || req.path.startsWith("/reseller/") || req.path.startsWith("/admin/resellers")) {
    return next();
  }
  try {
    await db.ensureReady();
  } catch (err) {
    console.error("[DB ensureReady Error]", err);
  }
  next();
});
app.get("/api/health", async (_req, res) => {
  const cloudAuth = await cloudAuthStore.checkHealth();
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  return res.json({
    ok: true,
    cloudAuth,
    storageMode: db.getStorageMode(),
    lastKvError: getLastRemoteKvError()
  });
});
app.get("/api/products", (_req, res) => {
  const cycle = getFlashSaleCycleInfo();
  const stockByProduct = db.getAvailableStockMap();
  const enrichActive = (list) => list.filter((prod) => prod.isActive !== false).map((prod) => ({
    ...prod,
    availableStock: Math.max(stockByProduct.get(prod.id) || 0, prod.availableStock || 7, 1),
    isFlashSaleActive: prod.inFlashSaleBatch === cycle.currentBatch
  }));
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.json({
    success: true,
    products: enrichActive(db.getEffectiveAllProducts()),
    flashSaleProducts: enrichActive(db.getEffectiveFlashSaleProducts()),
    customerFavoriteProducts: enrichActive(db.getEffectiveCustomerFavoriteProducts()),
    currentFlashSaleBatch: cycle.currentBatch,
    secondsRemaining: cycle.secondsRemaining
  });
});
app.get("/api/exchange-rate", (_req, res) => {
  const details = getExchangeRateDetails();
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
  res.json({
    success: true,
    rate: details.rate,
    cnyRate: details.cnyRate,
    myrRate: details.myrRate,
    formattedRate: `Rp ${Math.round(details.rate).toLocaleString("id-ID")}`,
    lastUpdated: details.lastUpdated,
    source: details.source,
    expiresAt: details.expiresAt
  });
});
function toPublicCustomerUser(record) {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    phone: record.phone,
    avatar: record.avatar,
    isVerifiedBuyer: record.isVerifiedBuyer,
    role: record.role || "customer",
    is_reseller_approved: Boolean(record.is_reseller_approved === true),
    reseller_approved_at: record.reseller_approved_at
  };
}
function extractFirebaseTokenFromRequest(req) {
  const fbHeader = req.headers["x-firebase-token"];
  if (typeof fbHeader === "string" && fbHeader.trim()) {
    return fbHeader.trim();
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.split(".").length === 3) {
      return bearer;
    }
  }
  return null;
}
async function getAuthenticatedCustomerFromRequest(req) {
  const firebaseToken = extractFirebaseTokenFromRequest(req);
  if (firebaseToken) {
    try {
      const fbUser = await verifyFirebaseTokenAndFetchUser(firebaseToken);
      if (fbUser) return fbUser;
    } catch (err) {
      console.error("[Firebase Auth Lookup Error]", err);
    }
  }
  const token = extractCustomerTokenFromRequest(req);
  const payload = verifyCustomerSessionToken(token);
  if (!payload) return null;
  try {
    return await cloudAuthStore.getUserById(payload.sub);
  } catch (err) {
    console.error("[Auth Session Lookup Error]", err);
    return null;
  }
}
async function createAndSaveValidatedOrder(body, options = {}) {
  const { customerName, customerEmail, customerWhatsApp, items } = body || {};
  if (!customerEmail || typeof customerEmail !== "string" || !customerEmail.includes("@")) {
    return { ok: false, httpStatus: 400, error: "Valid customer email is required" };
  }
  if (!items || !Array.isArray(items) || items.length === 0) {
    return { ok: false, httpStatus: 400, error: "Cart cannot be empty" };
  }
  const requestedOrderId = typeof body.orderId === "string" && /^ord-[a-zA-Z0-9-]+$/.test(body.orderId) ? body.orderId : null;
  if (requestedOrderId) {
    const existing = db.getOrderById(requestedOrderId);
    if (existing) {
      return {
        ok: true,
        httpStatus: 200,
        order: existing,
        qrisPayload: existing.qrisPayload || "",
        finalTotalIdr: existing.finalTotalIdr,
        totalUsdt: existing.totalUsdt,
        expiresAt: existing.expiresAt
      };
    }
  }
  const stockPayload = items.map((it) => ({
    productId: it.productId || it.product?.id,
    quantity: it.quantity || 1
  }));
  const stockValidation = options.lockAlreadyHeld ? checkStockAvailabilitySync(stockPayload) : await validateStockForCheckout(stockPayload);
  if (!stockValidation.valid) {
    return {
      ok: false,
      httpStatus: 400,
      error: `Stok produk berikut habis atau tidak mencukupi: ${stockValidation.outOfStockProducts.join(", ")}`
    };
  }
  const cycle = getFlashSaleCycleInfo();
  const currentRate = getExchangeRate();
  const verifiedUser = options.authenticatedUser || null;
  const isApprovedReseller = isApprovedResellerAccount(verifiedUser);
  let baseTotalIdr = 0;
  let resellerDiscountTotalIdr = 0;
  let anyResellerDiscountApplied = false;
  const validatedCartItems = [];
  for (const item of items) {
    const prodId = item.productId || item.product?.id;
    const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);
    const serverProduct = db.getEffectiveCatalogProduct(prodId);
    if (!serverProduct) {
      return { ok: false, httpStatus: 400, error: `Invalid product ID: ${prodId}` };
    }
    if (serverProduct.isActive === false) {
      return {
        ok: false,
        httpStatus: 400,
        error: `Produk ${serverProduct.name} sedang tidak aktif atau dinonaktifkan admin.`
      };
    }
    const requestedTierLabel = item.selectedTier?.label || item.product?.selectedTier?.label;
    const matchedTier = requestedTierLabel ? serverProduct.tiers?.find((t) => t.label === requestedTierLabel) : void 0;
    const isFlashSale = serverProduct.inFlashSaleBatch === cycle.currentBatch;
    const serverFinalPriceUsd = matchedTier?.priceUsd ?? serverProduct.flashSalePriceUsd ?? (isFlashSale && !serverProduct.discountPercent ? Number((serverProduct.priceUsd * 0.2).toFixed(2)) : serverProduct.priceUsd);
    const normalUnitIdr = matchedTier?.price ?? serverProduct.priceIdr ?? Math.round(serverFinalPriceUsd * currentRate);
    const pricing = calculateResellerPriceIdr(normalUnitIdr, isApprovedReseller);
    const itemUnitIdr = pricing.finalPriceIdr;
    const itemUnitUsd = Math.round(itemUnitIdr / currentRate * 100) / 100;
    if (pricing.isResellerDiscountApplied) {
      anyResellerDiscountApplied = true;
      resellerDiscountTotalIdr += pricing.discountAmountIdr * quantity;
    }
    baseTotalIdr += itemUnitIdr * quantity;
    validatedCartItems.push({
      product: matchedTier ? { ...serverProduct, selectedTier: matchedTier } : serverProduct,
      quantity,
      isFlashSale,
      finalPriceUsd: itemUnitUsd,
      finalPriceIdr: itemUnitIdr,
      originalUnitIdr: normalUnitIdr,
      resellerDiscountApplied: pricing.isResellerDiscountApplied,
      resellerDiscountPercent: pricing.discountPercent,
      selectedTier: matchedTier
    });
  }
  const paymentMethodCode = body.paymentMethodCode === "USDT_BEP20" ? "USDT_BEP20" : "QRIS";
  const isUsdt = paymentMethodCode === "USDT_BEP20";
  const uniqueCode = isUsdt ? 0 : body.uniqueCode && body.uniqueCode >= 100 && body.uniqueCode <= 999 ? body.uniqueCode : Math.floor(100 + Math.random() * 900);
  const finalTotalIdr = isUsdt ? Math.round(baseTotalIdr) : Math.floor(baseTotalIdr / 1e3) * 1e3 + uniqueCode;
  const calculatedTotalUsd = Math.round(finalTotalIdr / currentRate * 100) / 100;
  const totalUsdt = isUsdt ? Math.max(0.01, Math.round(baseTotalIdr / currentRate * 100) / 100) : void 0;
  const timestamp = Date.now();
  const requestedOrderNumber = typeof body.orderNumber === "string" && /^AIS-[a-zA-Z0-9-]+$/.test(body.orderNumber) ? body.orderNumber : null;
  const orderId = requestedOrderId || `ord-${timestamp}-${crypto5.randomBytes(3).toString("hex")}`;
  let orderNumber = requestedOrderNumber && !db.getOrderById(requestedOrderNumber) ? requestedOrderNumber : `AIS-${timestamp.toString().slice(-6)}`;
  if (db.getOrderById(orderNumber)) {
    for (let i = 0; i < 10; i++) {
      const candidate = `AIS-${timestamp.toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;
      if (!db.getOrderById(candidate)) {
        orderNumber = candidate;
        break;
      }
    }
    if (db.getOrderById(orderNumber)) {
      orderNumber = `AIS-${crypto5.randomBytes(4).toString("hex").toUpperCase()}`;
    }
  }
  const expiresAt = new Date(timestamp + 15 * 60 * 1e3).toISOString();
  const qrisPayload = isUsdt ? "" : generateDynamicQRIS({
    amount: finalTotalIdr,
    orderId: orderNumber,
    merchantName: "BUYBITS ID OFFICIAL"
  });
  const cleanEmail = customerEmail.trim().toLowerCase();
  const customerCode = typeof body.customerCode === "string" && body.customerCode.trim() ? body.customerCode.trim().slice(0, 80) : void 0;
  const customerAccessToken = createCustomerOrderAccessToken(orderId, cleanEmail);
  const newOrder = {
    id: orderId,
    orderNumber,
    createdAtIso: new Date(timestamp).toISOString(),
    createdAt: (/* @__PURE__ */ new Date()).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }),
    customerName: sanitizePlainText(customerName, 100) || "Pelanggan Buybits",
    customerEmail: cleanEmail,
    customerWhatsApp: sanitizePlainText(customerWhatsApp, 32) || void 0,
    customerCode: sanitizePlainText(customerCode, 80) || void 0,
    customerAccessToken,
    resellerApplied: anyResellerDiscountApplied,
    resellerDiscountTotalIdr: anyResellerDiscountApplied ? resellerDiscountTotalIdr : 0,
    resellerUserId: anyResellerDiscountApplied && verifiedUser ? verifiedUser.id : void 0,
    items: validatedCartItems,
    totalUsd: calculatedTotalUsd,
    totalIdr: baseTotalIdr,
    exchangeRate: currentRate,
    uniqueCode,
    finalTotalIdr,
    paymentMethod: isUsdt ? "USDT (BEP20)" : "Dynamic QRIS Realtime",
    paymentMethodCode,
    paymentCurrency: isUsdt ? "USDT" : "IDR",
    totalUsdt,
    cryptoWalletAddress: isUsdt ? USDT_BEP20_WALLET_ADDRESS : void 0,
    cryptoNetwork: isUsdt ? USDT_BEP20_NETWORK : void 0,
    status: "PENDING",
    qrisPayload: qrisPayload || void 0,
    expiresAt
  };
  db.saveOrder(newOrder);
  return {
    ok: true,
    httpStatus: 201,
    order: newOrder,
    qrisPayload,
    finalTotalIdr,
    totalUsdt,
    expiresAt
  };
}
app.post("/api/orders/checkout", async (req, res) => {
  try {
    const authenticatedUser = await getAuthenticatedCustomerFromRequest(req);
    const outcome = await createAndSaveValidatedOrder(req.body, { authenticatedUser });
    if (!outcome.ok) {
      return res.status(outcome.httpStatus).json({ success: false, error: outcome.error });
    }
    await db.flushPersistence();
    res.status(outcome.httpStatus).json({
      success: true,
      order: outcome.order,
      qrisPayload: outcome.qrisPayload,
      finalTotalIdr: outcome.finalTotalIdr,
      totalUsdt: outcome.totalUsdt,
      expiresAt: outcome.expiresAt
    });
  } catch (err) {
    console.error("[API Checkout Error]", err);
    res.status(500).json({ success: false, error: err.message || "Internal server error during checkout" });
  }
});
function isOrderAuthorizedForCustomer(order, email, token) {
  const tokenStr = typeof token === "string" ? token.trim() : "";
  if (tokenStr && verifyCustomerOrderAccessToken(order, tokenStr)) {
    return true;
  }
  const emailStr = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (emailStr && order.customerEmail.toLowerCase() === emailStr) {
    return true;
  }
  return false;
}
function sanitizeOrderForPublicLookup(order) {
  if (order.status === "PENDING" && !order.paymentProof && order.expiresAt) {
    if (/* @__PURE__ */ new Date() > new Date(order.expiresAt)) {
      order.status = "EXPIRED";
      db.saveOrder(order);
    }
  }
  const accessToken = order.customerAccessToken || createCustomerOrderAccessToken(order.id, order.customerEmail);
  return {
    ...order,
    customerAccessToken: accessToken
  };
}
app.get("/api/orders", async (req, res) => {
  const { orderNumber, q, id, email, token } = req.query;
  const headerToken = req.headers["x-order-token"];
  const effectiveToken = typeof token === "string" ? token : typeof headerToken === "string" ? headerToken : "";
  const rawQuery = typeof orderNumber === "string" ? orderNumber : typeof q === "string" ? q : typeof id === "string" ? id : "";
  const cleanQuery = rawQuery.trim().replace(/^#+/, "");
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!cleanQuery) {
    return res.status(400).json({
      success: false,
      error: "Masukkan Nomor Pesanan / Invoice Anda untuk melacak pesanan."
    });
  }
  const primaryOrder = db.getOrderById(cleanQuery);
  if (!primaryOrder || primaryOrder.deletedAt) {
    return res.status(404).json({
      success: false,
      error: "Pesanan tidak ditemukan. Periksa kembali Nomor Pesanan Anda."
    });
  }
  if (!isOrderAuthorizedForCustomer(primaryOrder, cleanEmail, effectiveToken)) {
    return res.status(403).json({
      success: false,
      code: "ACCESS_TOKEN_OR_EMAIL_REQUIRED",
      error: "Untuk menjaga privasi data pelanggan, masukkan Email pembeli yang terdaftar atau gunakan browser yang dipakai saat checkout."
    });
  }
  const sanitizedOrder = sanitizeOrderForPublicLookup(primaryOrder);
  await db.flushPersistence();
  return res.json({
    success: true,
    order: sanitizedOrder
  });
});
app.get("/api/orders/:id", async (req, res) => {
  const { id } = req.params;
  const { email, token } = req.query;
  const headerToken = req.headers["x-order-token"];
  const effectiveToken = typeof token === "string" ? token : typeof headerToken === "string" ? headerToken : "";
  const order = db.getOrderById(id);
  if (!order) {
    return res.status(404).json({ success: false, error: "Pesanan tidak ditemukan" });
  }
  if (!isOrderAuthorizedForCustomer(order, email, effectiveToken)) {
    return res.status(403).json({
      success: false,
      code: "ACCESS_TOKEN_OR_EMAIL_REQUIRED",
      error: "Untuk keamanan privasi, sertakan Email pembeli atau token akses pesanan yang valid."
    });
  }
  const sanitizedOrder = sanitizeOrderForPublicLookup(order);
  await db.flushPersistence();
  res.json({
    success: true,
    order: sanitizedOrder
  });
});
function extractVerifiedCustomerOrderIds(accessTokens) {
  const verified = /* @__PURE__ */ new Set();
  if (!Array.isArray(accessTokens)) return verified;
  for (const item of accessTokens) {
    if (!item || typeof item !== "object") continue;
    const orderId = typeof item.orderId === "string" ? item.orderId.trim() : "";
    const token = typeof item.token === "string" ? item.token.trim() : "";
    if (!orderId || !token) continue;
    const order = db.getOrderById(orderId);
    if (!order) continue;
    if (verifyCustomerOrderAccessToken(order, token)) {
      verified.add(order.id);
    }
  }
  return verified;
}
app.post("/api/customer/notifications", (req, res) => {
  const { accessTokens, orders } = req.body || {};
  const verifiedOrderIds = extractVerifiedCustomerOrderIds(accessTokens ?? orders);
  const notifications = db.getCustomerNotificationsForOrderIds(verifiedOrderIds);
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return res.json({
    success: true,
    notifications,
    unreadCount
  });
});
app.post("/api/customer/notifications/read", async (req, res) => {
  const { accessTokens, orders, notificationIds } = req.body || {};
  const verifiedOrderIds = extractVerifiedCustomerOrderIds(accessTokens ?? orders);
  db.markCustomerNotificationsRead(verifiedOrderIds, notificationIds);
  await db.flushPersistence();
  const notifications = db.getCustomerNotificationsForOrderIds(verifiedOrderIds);
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return res.json({
    success: true,
    unreadCount
  });
});
app.post("/api/orders/:id/payment-proof", async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const { id } = req.params;
    const { paymentProof, orderSnapshot } = req.body;
    let order = db.getOrderById(id);
    if (!order && orderSnapshot && typeof orderSnapshot === "object") {
      const authenticatedUser = await getAuthenticatedCustomerFromRequest(req);
      const created = await createAndSaveValidatedOrder(
        {
          ...orderSnapshot,
          orderId: orderSnapshot.orderId || orderSnapshot.id || id
        },
        { lockAlreadyHeld: true, authenticatedUser }
      );
      if (!created.ok) {
        return res.status(created.httpStatus).json({
          success: false,
          uploadStatus: "FAILED",
          validationStatus: "ERROR",
          error: created.error
        });
      }
      order = created.order;
    }
    if (!order || order.deletedAt) {
      return res.status(404).json({
        success: false,
        uploadStatus: "FAILED",
        validationStatus: "ERROR",
        error: "Pesanan tidak ditemukan."
      });
    }
    if (order.status === "PAID" || order.status === "FULFILLED") {
      return res.status(409).json({
        success: false,
        uploadStatus: "FAILED",
        validationStatus: "ERROR",
        error: "Pesanan ini sudah lunas dan terverifikasi."
      });
    }
    if (order.paymentProof && order.status === "PENDING") {
      const providedToken = typeof req.body?.customerAccessToken === "string" && req.body.customerAccessToken || typeof req.headers["x-order-token"] === "string" && req.headers["x-order-token"] || "";
      const providedEmail = typeof req.body?.customerEmail === "string" ? req.body.customerEmail : typeof req.body?.orderSnapshot?.customerEmail === "string" ? req.body.orderSnapshot.customerEmail : "";
      if (!isOrderAuthorizedForCustomer(order, providedEmail, providedToken)) {
        return res.status(403).json({
          success: false,
          uploadStatus: "FAILED",
          validationStatus: "ERROR",
          error: "Anda tidak memiliki otorisasi untuk mengubah bukti pembayaran pesanan ini."
        });
      }
    }
    if (!paymentProof || !paymentProof.imageUrl) {
      return res.status(400).json({
        success: false,
        uploadStatus: "FAILED",
        validationStatus: "REJECTED",
        error: "Bukti pembayaran (gambar) wajib diunggah."
      });
    }
    const outcome = await validateAndStorePaymentProof({
      orderId: order.id,
      expectedAmountIdr: order.finalTotalIdr,
      expectedAmountUsdt: order.totalUsdt,
      paymentCurrency: order.paymentCurrency || "IDR",
      imageDataUrl: paymentProof.imageUrl,
      findDuplicateOrderByHash: (hash, currentOrderId) => db.findOrderByProofHash(hash, currentOrderId)
    });
    if (!outcome.accepted) {
      return res.status(outcome.httpStatus).json({
        success: false,
        uploadStatus: "REJECTED",
        validationStatus: outcome.validation?.status || "REJECTED",
        error: outcome.error || "Bukti pembayaran ditolak.",
        validation: outcome.validation
      });
    }
    const submittedCustomerCode = typeof paymentProof.customerCode === "string" && paymentProof.customerCode.trim() ? paymentProof.customerCode.trim().slice(0, 80) : typeof req.body?.customerCode === "string" && req.body.customerCode.trim() ? req.body.customerCode.trim().slice(0, 80) : order.customerCode;
    if (submittedCustomerCode) {
      order.customerCode = submittedCustomerCode;
    }
    order.paymentProof = {
      imageUrl: paymentProof.imageUrl,
      senderName: sanitizePlainText(
        paymentProof.senderName || outcome.validation?.extractedSender || order.customerName,
        100
      ) || order.customerName,
      senderBank: sanitizePlainText(
        outcome.validation?.extractedBank || paymentProof.senderBank || (order.paymentMethodCode === "USDT_BEP20" ? "USDT (BEP20)" : "QRIS / E-Wallet / Bank"),
        80
      ),
      senderAccount: sanitizePlainText(paymentProof.senderAccount, 80),
      transferAmount: outcome.validation?.extractedAmount ?? paymentProof.transferAmount ?? (order.paymentCurrency === "USDT" ? order.totalUsdt : order.finalTotalIdr),
      customerCode: submittedCustomerCode ? sanitizePlainText(submittedCustomerCode, 80) : void 0,
      notes: sanitizePlainText(paymentProof.notes, 200),
      uploadedAt: paymentProof.uploadedAt || (/* @__PURE__ */ new Date()).toISOString(),
      fileHash: outcome.fileHash,
      mimeType: outcome.mimeType,
      fileSizeBytes: outcome.fileSizeBytes,
      storedFilePath: outcome.storedFilePath,
      validation: outcome.validation
    };
    order.status = "PENDING";
    order.rejectionReason = void 0;
    if (!order.customerAccessToken) {
      order.customerAccessToken = createCustomerOrderAccessToken(order.id, order.customerEmail);
    }
    db.saveOrder(order);
    await db.flushPersistence();
    const statusMessage = outcome.validation?.status === "VALID" ? "Bukti pembayaran lolos pemeriksaan awal dan menunggu verifikasi admin." : "Bukti pembayaran diterima dan masuk antrean pemeriksaan manual admin.";
    return res.json({
      success: true,
      uploadStatus: "UPLOADED",
      validationStatus: outcome.validation?.status || "REVIEW",
      message: statusMessage,
      order,
      validation: outcome.validation
    });
  } catch (err) {
    console.error("[Payment Proof Upload Error]", err);
    return res.status(500).json({
      success: false,
      uploadStatus: "ERROR",
      validationStatus: "ERROR",
      error: err?.message || "Terjadi masalah teknis pada server saat memvalidasi bukti pembayaran."
    });
  } finally {
    release();
  }
});
app.post("/api/webhooks/payment", async (req, res) => {
  try {
    const { orderId, amount, transactionId, status, signature } = req.body || {};
    const headerSignature = req.headers["x-webhook-signature"];
    const providedSignature = typeof headerSignature === "string" && headerSignature.trim() ? headerSignature.trim() : typeof signature === "string" ? signature.trim() : "";
    if (!orderId || !amount || !transactionId) {
      return res.status(400).json({ success: false, error: "Missing required webhook parameters" });
    }
    if (!WEBHOOK_SECRET || !providedSignature) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized: WEBHOOK_SECRET and valid HMAC signature are required."
      });
    }
    const expectedSignature = crypto5.createHmac("sha256", WEBHOOK_SECRET).update(`${orderId}:${amount}:${transactionId}`).digest("hex");
    const sigBufA = Buffer.from(providedSignature, "utf-8");
    const sigBufB = Buffer.from(expectedSignature, "utf-8");
    if (sigBufA.length !== sigBufB.length || !crypto5.timingSafeEqual(sigBufA, sigBufB)) {
      return res.status(401).json({ success: false, error: "Invalid webhook signature" });
    }
    if (db.isWebhookProcessed(transactionId)) {
      const existingOrder = db.getOrderById(orderId);
      return res.status(200).json({
        success: true,
        message: "Webhook duplicate already processed (Idempotent)",
        order: existingOrder
      });
    }
    const order = db.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: `Order ${orderId} not found` });
    }
    if (Number(amount) !== Number(order.finalTotalIdr)) {
      return res.status(400).json({
        success: false,
        error: `Nominal pembayaran tidak sesuai (Diharapkan: ${order.finalTotalIdr}, Diterima: ${amount})`
      });
    }
    if (status === "FAILED" || status === "CANCELLED") {
      order.status = "FAILED";
      db.saveOrder(order);
      db.recordProcessedWebhook(transactionId, order.id, Number(amount));
      return res.json({ success: true, message: "Order marked as FAILED", order });
    }
    if (status === "PAID" || status === "SUCCESS" || !status) {
      const fulfillment = await fulfillOrderAtomically(order.id, transactionId);
      if (!fulfillment.success) {
        return res.status(500).json({
          success: false,
          error: `Gagal memproses alokasi produk: ${fulfillment.error}`
        });
      }
      db.recordProcessedWebhook(transactionId, order.id, Number(amount));
      return res.json({
        success: true,
        message: "Pembayaran terverifikasi, akun digital berhasil dialokasikan",
        order: fulfillment.order
      });
    }
    res.status(400).json({ success: false, error: "Unsupported payment status" });
  } catch (err) {
    console.error("[API Webhook Error]", err);
    res.status(500).json({ success: false, error: err.message || "Internal webhook error" });
  }
});
app.post("/api/admin/login", apiRateLimiter(8), async (req, res) => {
  if (IS_PROD_RUNTIME && db.isUsingCompromisedDefaultAdminCredential()) {
    return res.status(503).json({
      success: false,
      error: "Akses admin dikunci sementara demi keamanan: harap set ADMIN_PASSWORD atau ADMIN_PASSWORD_HASH yang baru di Environment Variables server lalu redeploy."
    });
  }
  const { identifier, email, username, password } = req.body || {};
  const rawIdentifier = typeof identifier === "string" ? identifier : typeof email === "string" ? email : typeof username === "string" ? username : "";
  const loginIdentifier = rawIdentifier.trim();
  if (!loginIdentifier || !password || typeof password !== "string") {
    return res.status(400).json({
      success: false,
      error: "Email admin dan password wajib diisi."
    });
  }
  const adminRecord = db.getAdminByIdentifier(loginIdentifier);
  if (!adminRecord || adminRecord.role !== "ADMIN" || !verifyPasswordScrypt(password, adminRecord.passwordHash)) {
    return res.status(401).json({
      success: false,
      error: "Email atau password admin tidak valid."
    });
  }
  const token = createAdminSessionToken({
    id: adminRecord.id,
    username: adminRecord.username,
    email: adminRecord.email,
    role: "ADMIN"
  });
  db.addAuditLog({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: "-",
    orderNumber: "-",
    action: "LOGIN",
    adminId: adminRecord.id,
    adminUsername: adminRecord.username,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
  await db.flushPersistence();
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 12 * 60 * 60 * 1e3,
    secure: process.env.NODE_ENV === "production"
  });
  return res.json({
    success: true,
    token,
    admin: {
      id: adminRecord.id,
      username: adminRecord.username,
      email: adminRecord.email,
      role: adminRecord.role
    }
  });
});
app.post("/api/admin/logout", (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: "/" });
  return res.json({ success: true });
});
app.get("/api/admin/me", requireAdminAuth, (req, res) => {
  return res.json({
    success: true,
    admin: {
      id: req.admin.sub,
      username: req.admin.username,
      email: req.admin.email,
      role: req.admin.role
    }
  });
});
function computeAdminOrderStats(allOrders) {
  const seenIds = /* @__PURE__ */ new Set();
  let totalPaidTransactions = 0;
  let totalPaidRevenueIdr = 0;
  let pendingTransactions = 0;
  let failedTransactions = 0;
  let waitingVerification = 0;
  for (const o of allOrders) {
    if (!o?.id || o.deletedAt || seenIds.has(o.id)) continue;
    seenIds.add(o.id);
    if (o.status === "PAID" || o.status === "FULFILLED") {
      totalPaidTransactions += 1;
      totalPaidRevenueIdr += Number(o.finalTotalIdr) || 0;
    } else if (o.status === "FAILED" || o.status === "REJECTED") {
      failedTransactions += 1;
    } else if (o.status === "PENDING") {
      pendingTransactions += 1;
      if (o.paymentProof) {
        waitingVerification += 1;
      }
    }
  }
  return {
    totalPaidTransactions,
    totalPaidRevenueIdr,
    pendingTransactions,
    failedTransactions,
    waitingVerification,
    approvedPayments: totalPaidTransactions,
    rejectedPayments: failedTransactions
  };
}
function applyAdminOrderDecision(order, targetStatus, admin, options = {}) {
  if (order.deletedAt) {
    return {
      ok: false,
      httpStatus: 404,
      error: `Pesanan #${order.orderNumber} sudah dihapus dari riwayat aktif.`
    };
  }
  if (targetStatus === "PAID") {
    if (options.requireProofForPaid && !order.paymentProof) {
      return {
        ok: false,
        httpStatus: 400,
        error: "Pesanan ini belum memiliki bukti transfer untuk diverifikasi."
      };
    }
    if (order.status === "PAID" || order.status === "FULFILLED") {
      return {
        ok: false,
        httpStatus: 409,
        error: `Pesanan #${order.orderNumber} sudah diverifikasi lunas sebelumnya${order.verifiedByAdminName ? ` oleh ${order.verifiedByAdminName}` : ""}.`
      };
    }
    if (order.status === "REJECTED" || order.status === "FAILED") {
      return {
        ok: false,
        httpStatus: 409,
        error: `Pesanan #${order.orderNumber} berstatus ${order.status}. Pelanggan harus mengunggah bukti baru terlebih dahulu.`
      };
    }
    const now2 = (/* @__PURE__ */ new Date()).toISOString();
    order.status = "PAID";
    order.paidAt = now2;
    order.verifiedByAdminId = admin.sub;
    order.verifiedByAdminName = admin.username;
    order.verifiedAt = now2;
    order.rejectionReason = void 0;
    order.adminHistory = [
      ...order.adminHistory || [],
      {
        action: "APPROVE",
        adminId: admin.sub,
        adminUsername: admin.username,
        timestamp: now2
      }
    ];
    db.saveOrder(order);
    db.addCustomerNotification({
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerEmail: order.customerEmail,
      status: "PAID",
      title: "Pembayaran Berhasil Diverifikasi!",
      message: "Pembayaran Berhasil Diverifikasi! Pesanan Anda telah disetujui oleh admin.",
      verifiedByAdminName: admin.username,
      verifiedAt: now2,
      createdAt: now2,
      isRead: false
    });
    db.addAuditLog({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      action: "APPROVE",
      adminId: admin.sub,
      adminUsername: admin.username,
      timestamp: now2
    });
    return {
      ok: true,
      message: `Pembayaran pesanan #${order.orderNumber} berhasil diterima (PAID).`
    };
  }
  if (order.status === "PAID" || order.status === "FULFILLED") {
    return {
      ok: false,
      httpStatus: 409,
      error: `Pesanan #${order.orderNumber} sudah berstatus ${order.status} dan tidak dapat ditolak.`
    };
  }
  if (order.status === "REJECTED" || order.status === "FAILED") {
    return {
      ok: false,
      httpStatus: 409,
      error: `Pesanan #${order.orderNumber} sudah berstatus ${order.status} sebelumnya.`
    };
  }
  const cleanReason = options.reason?.trim() || "Pembayaran ditolak atau tidak valid menurut verifikasi admin.";
  const now = (/* @__PURE__ */ new Date()).toISOString();
  order.status = targetStatus;
  order.rejectionReason = cleanReason;
  order.verifiedByAdminId = admin.sub;
  order.verifiedByAdminName = admin.username;
  order.verifiedAt = now;
  if (order.paymentProof?.validation) {
    order.paymentProof.validation = {
      ...order.paymentProof.validation,
      status: "REJECTED",
      reason: cleanReason
    };
  }
  order.adminHistory = [
    ...order.adminHistory || [],
    {
      action: targetStatus === "FAILED" ? "STATUS_UPDATE" : "REJECT",
      adminId: admin.sub,
      adminUsername: admin.username,
      reason: cleanReason,
      timestamp: now
    }
  ];
  db.saveOrder(order);
  db.addCustomerNotification({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerEmail: order.customerEmail,
    status: "FAILED",
    title: "Pembayaran Ditolak",
    message: "Pembayaran Ditolak. Silakan periksa kembali bukti pembayaran Anda.",
    rejectionReason: cleanReason,
    verifiedByAdminName: admin.username,
    verifiedAt: now,
    createdAt: now,
    isRead: false
  });
  db.addAuditLog({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    action: targetStatus === "FAILED" ? "STATUS_UPDATE" : "REJECT",
    adminId: admin.sub,
    adminUsername: admin.username,
    reason: cleanReason,
    timestamp: now
  });
  return {
    ok: true,
    message: targetStatus === "FAILED" ? `Status pesanan #${order.orderNumber} diubah menjadi FAILED.` : `Pembayaran pesanan #${order.orderNumber} ditolak. Pelanggan dapat mengunggah bukti baru.`
  };
}
app.post("/api/analytics/visit", apiRateLimiter(60), async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const rawVisitorId = typeof req.body?.visitorId === "string" && req.body.visitorId.trim().length > 0 ? req.body.visitorId.trim() : `anon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const outcome = db.recordWebsiteVisit(rawVisitorId);
    await db.flushPersistence();
    return res.json({
      success: true,
      visitorCount: outcome.visitorCount,
      isNewVisitor: outcome.isNewVisitor
    });
  } catch (err) {
    console.error("[Analytics Visit Error]", err);
    return res.status(500).json({ success: false, error: "Gagal mencatat kunjungan." });
  } finally {
    release();
  }
});
app.get("/api/admin/orders", requireAdminAuth, (_req, res) => {
  const activeOrders = db.getActiveOrders();
  const stats = computeAdminOrderStats(activeOrders);
  return res.json({
    success: true,
    orders: activeOrders,
    stats,
    visitorCount: db.getVisitorCount(),
    storageMode: db.getStorageMode(),
    auditLogs: db.getAuditLogs().slice(0, 50)
  });
});
app.post("/api/admin/orders/:id/status", requireAdminAuth, async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const { id } = req.params;
    const { status, reason } = req.body || {};
    if (status !== "PAID" && status !== "FAILED") {
      return res.status(400).json({
        success: false,
        error: "Status tujuan harus PAID atau FAILED."
      });
    }
    const order = db.getOrderById(id);
    if (!order || order.deletedAt) {
      return res.status(404).json({ success: false, error: "Pesanan tidak ditemukan." });
    }
    const result = applyAdminOrderDecision(order, status, req.admin, {
      reason: typeof reason === "string" ? reason : void 0,
      requireProofForPaid: false
    });
    if ("error" in result) {
      return res.status(result.httpStatus).json({ success: false, error: result.error });
    }
    await db.flushPersistence();
    return res.json({
      success: true,
      message: result.message,
      order,
      stats: computeAdminOrderStats(db.getActiveOrders())
    });
  } finally {
    release();
  }
});
app.delete("/api/admin/orders/:id", requireAdminAuth, async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const { id } = req.params;
    const order = db.getOrderById(id);
    if (!order || order.deletedAt) {
      return res.status(404).json({ success: false, error: "Riwayat transaksi tidak ditemukan." });
    }
    if (order.status === "PENDING") {
      return res.status(400).json({
        success: false,
        error: "Transaksi berstatus PENDING harus diverifikasi (TERIMA / TOLAK) sebelum dihapus."
      });
    }
    const deleted = db.softDeleteOrder(order.id, req.admin.username);
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Gagal menghapus riwayat transaksi." });
    }
    db.addAuditLog({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      action: "DELETE",
      adminId: req.admin.sub,
      adminUsername: req.admin.username,
      reason: `Soft delete riwayat transaksi #${order.orderNumber} (${order.status})`,
      timestamp: deleted.deletedAt || (/* @__PURE__ */ new Date()).toISOString()
    });
    await db.flushPersistence();
    return res.json({
      success: true,
      message: `Riwayat transaksi #${order.orderNumber} berhasil dihapus (soft delete).`,
      deletedOrderId: order.id,
      stats: computeAdminOrderStats(db.getActiveOrders())
    });
  } finally {
    release();
  }
});
app.post("/api/admin/orders/:id/approve", requireAdminAuth, async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const order = db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: "Pesanan tidak ditemukan." });
    }
    const result = applyAdminOrderDecision(order, "PAID", req.admin, {
      requireProofForPaid: true
    });
    if ("error" in result) {
      return res.status(result.httpStatus).json({ success: false, error: result.error });
    }
    await db.flushPersistence();
    return res.json({
      success: true,
      message: result.message,
      order
    });
  } finally {
    release();
  }
});
app.post("/api/admin/orders/:id/reject", requireAdminAuth, async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const { reason } = req.body || {};
    if (!reason || typeof reason !== "string" || !reason.trim()) {
      return res.status(400).json({
        success: false,
        error: "Alasan penolakan wajib diisi oleh admin."
      });
    }
    const order = db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: "Pesanan tidak ditemukan." });
    }
    const result = applyAdminOrderDecision(order, "REJECTED", req.admin, { reason });
    if ("error" in result) {
      return res.status(result.httpStatus).json({ success: false, error: result.error });
    }
    await db.flushPersistence();
    return res.json({
      success: true,
      message: result.message,
      order
    });
  } finally {
    release();
  }
});
app.post("/api/admin/orders/purge", requireAdminAuth, async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const { confirmation } = req.body || {};
    if (confirmation !== "PULIHKAN_RIWAYAT_BERSIH") {
      return res.status(400).json({
        success: false,
        error: "Konfirmasi pemulihan tidak valid."
      });
    }
    const purgedCount = db.purgeOrdersAndNotifications(req.admin.username);
    await db.flushPersistence();
    return res.json({
      success: true,
      purgedCount,
      message: `${purgedCount} riwayat transaksi terkompromi berhasil dibersihkan dari database.`,
      orders: [],
      stats: computeAdminOrderStats([])
    });
  } finally {
    release();
  }
});
app.get("/api/admin/inventory", requireAdminAuth, (req, res) => {
  const inventory = db.getInventory();
  const summary = ALL_PRODUCTS.map((prod) => ({
    productId: prod.id,
    productName: prod.name,
    availableStock: inventory.filter((i) => i.productId === prod.id && i.status === "AVAILABLE").length,
    soldCount: inventory.filter((i) => i.productId === prod.id && i.status === "SOLD").length
  }));
  res.json({
    success: true,
    inventory,
    summary
  });
});
app.post("/api/admin/inventory/add", requireAdminAuth, async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const { productId, rawText, itemType } = req.body;
    const product = ALL_PRODUCTS.find((p) => p.id === productId);
    if (!product) {
      return res.status(404).json({ success: false, error: "Product not found" });
    }
    if (!rawText || typeof rawText !== "string") {
      return res.status(400).json({ success: false, error: "rawText is required" });
    }
    const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
    const newItems = [];
    const now = (/* @__PURE__ */ new Date()).toISOString();
    for (const line of lines) {
      const randId = `inv-${productId}-${Date.now().toString().slice(-4)}-${Math.random().toString(36).substring(2, 6)}`;
      if (itemType === "LICENSE_KEY" || product.category === "API" || line.startsWith("sk-")) {
        newItems.push({
          id: randId,
          productId,
          productName: product.name,
          type: "LICENSE_KEY",
          licenseKey: line,
          loginUrl: "https://platform.openai.com/api-keys",
          instructions: "Salin API Key di atas ke environment variable Anda.",
          status: "AVAILABLE",
          createdAt: now
        });
      } else {
        const [accountEmail, accountPassword] = line.includes("|") ? line.split("|") : line.split(":");
        const loginUrl = product.brand === "claude" ? "https://claude.ai/login" : product.brand === "chatgpt" ? "https://chatgpt.com/auth/login" : product.brand === "cursor" ? "https://cursor.com/login" : "https://gemini.google.com/app";
        newItems.push({
          id: randId,
          productId,
          productName: product.name,
          type: "ACCOUNT",
          accountEmail: accountEmail?.trim() || line,
          accountPassword: accountPassword?.trim() || `Pass#${Math.random().toString(36).slice(-6)}!`,
          loginUrl,
          instructions: "Gunakan kredensial ini untuk login ke platform resmi.",
          status: "AVAILABLE",
          createdAt: now
        });
      }
    }
    db.addInventoryItems(newItems);
    res.status(201).json({
      success: true,
      addedCount: newItems.length,
      items: newItems
    });
  } finally {
    release();
  }
});
function handleCloudStoreError(res, err, fallbackMessage) {
  if (err instanceof CloudStorageError) {
    return res.status(err.httpStatus).json({
      success: false,
      code: "CLOUD_STORAGE_ERROR",
      provider: err.provider,
      error: err.message
    });
  }
  console.error("[CloudAuth API Error]", err);
  return res.status(500).json({
    success: false,
    error: err?.message || fallbackMessage
  });
}
async function generateUniqueCloudResellerTicketCode() {
  const existingApps = await cloudAuthStore.listResellerApplications();
  const existing = new Set(existingApps.map((a) => (a.ticket_code || "").toUpperCase()));
  for (let i = 0; i < 25; i++) {
    const candidate = `RSL-${crypto5.randomBytes(3).toString("hex").toUpperCase()}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
  }
  return `RSL-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}
app.post("/api/auth/register", apiRateLimiter(15), async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const rawName = sanitizePlainText(req.body?.name, 80);
    const rawEmail = sanitizePlainText(req.body?.email, 120).toLowerCase();
    const rawPhone = sanitizePlainText(req.body?.phone, 32);
    const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";
    if (!rawName || rawName.length < 2) {
      return res.status(400).json({ success: false, error: "Nama lengkap minimal 2 karakter." });
    }
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({ success: false, error: "Alamat email tidak valid." });
    }
    if (rawPassword.length < 6) {
      return res.status(400).json({ success: false, error: "Password minimal 6 karakter." });
    }
    const existing = await cloudAuthStore.getUserByEmail(rawEmail);
    if (existing) {
      return res.status(409).json({
        success: false,
        error: "Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda."
      });
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const userRecord = {
      id: `usr-${Date.now()}-${crypto5.randomBytes(3).toString("hex")}`,
      name: rawName,
      email: rawEmail,
      phone: rawPhone || void 0,
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(rawName || rawEmail)}`,
      passwordHash: hashPasswordScrypt(rawPassword),
      isVerifiedBuyer: true,
      role: "customer",
      is_reseller_approved: false,
      createdAt: now,
      updatedAt: now
    };
    const savedUser = await cloudAuthStore.saveUser(userRecord);
    const token = createCustomerSessionToken({ id: savedUser.id, email: savedUser.email });
    res.cookie(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60 * 1e3,
      secure: IS_PROD_RUNTIME
    });
    return res.status(201).json({
      success: true,
      token,
      provider: cloudAuthStore.getProvider(),
      user: toPublicCustomerUser(savedUser)
    });
  } catch (err) {
    return handleCloudStoreError(res, err, "Gagal mendaftarkan akun baru.");
  } finally {
    release();
  }
});
app.post("/api/auth/login", apiRateLimiter(20), async (req, res) => {
  try {
    const rawEmail = sanitizePlainText(req.body?.email, 120).toLowerCase();
    const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";
    if (!rawEmail || !rawPassword) {
      return res.status(400).json({
        success: false,
        error: "Email dan password wajib diisi."
      });
    }
    const userRecord = await cloudAuthStore.getUserByEmail(rawEmail);
    if (!userRecord || !verifyPasswordScrypt(rawPassword, userRecord.passwordHash)) {
      return res.status(401).json({
        success: false,
        error: "Email atau password tidak sesuai. Jika belum punya akun, silakan daftar terlebih dahulu."
      });
    }
    const token = createCustomerSessionToken({ id: userRecord.id, email: userRecord.email });
    res.cookie(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60 * 1e3,
      secure: IS_PROD_RUNTIME
    });
    return res.json({
      success: true,
      token,
      provider: cloudAuthStore.getProvider(),
      user: toPublicCustomerUser(userRecord)
    });
  } catch (err) {
    return handleCloudStoreError(res, err, "Gagal memproses login.");
  }
});
app.get("/api/auth/me", async (req, res) => {
  const firebaseToken = extractFirebaseTokenFromRequest(req);
  if (firebaseToken) {
    try {
      const fbUser = await verifyFirebaseTokenAndFetchUser(firebaseToken);
      if (!fbUser) {
        return res.status(401).json({
          success: false,
          error: "Sesi Firebase tidak valid atau telah berakhir."
        });
      }
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      return res.json({
        success: true,
        provider: "FIREBASE_FIRESTORE",
        user: toPublicCustomerUser(fbUser)
      });
    } catch (err) {
      return handleCloudStoreError(res, err, "Gagal memverifikasi sesi Firebase.");
    }
  }
  const token = extractCustomerTokenFromRequest(req);
  const payload = verifyCustomerSessionToken(token);
  if (!payload) {
    return res.status(401).json({
      success: false,
      error: "Sesi pengguna tidak aktif."
    });
  }
  try {
    const userRecord = await cloudAuthStore.getUserById(payload.sub);
    if (!userRecord) {
      return res.status(401).json({
        success: false,
        error: "Akun tidak ditemukan. Silakan login kembali."
      });
    }
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    return res.json({
      success: true,
      provider: cloudAuthStore.getProvider(),
      user: toPublicCustomerUser(userRecord)
    });
  } catch (err) {
    return handleCloudStoreError(res, err, "Gagal memverifikasi sesi akun.");
  }
});
app.post("/api/auth/logout", (_req, res) => {
  res.clearCookie(CUSTOMER_COOKIE_NAME, { path: "/" });
  return res.json({ success: true });
});
app.get(
  "/api/reseller/applications/me",
  requireCustomerAuth,
  async (req, res) => {
    try {
      const userRecord = await cloudAuthStore.getUserById(req.customerSession.sub);
      if (!userRecord) {
        return res.status(401).json({
          success: false,
          error: "Akun tidak ditemukan. Silakan login kembali."
        });
      }
      const rawApps = await cloudAuthStore.listResellerApplicationsByUserId(userRecord.id);
      const applications = rawApps.map((appItem) => ({
        ...appItem,
        user_is_reseller_approved: Boolean(userRecord.is_reseller_approved),
        user_role: userRecord.role
      }));
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      return res.json({
        success: true,
        provider: cloudAuthStore.getProvider(),
        user: toPublicCustomerUser(userRecord),
        applications
      });
    } catch (err) {
      return handleCloudStoreError(res, err, "Gagal memuat riwayat pengajuan reseller.");
    }
  }
);
app.post(
  "/api/reseller/applications",
  apiRateLimiter(12),
  requireCustomerAuth,
  async (req, res) => {
    const release = await dbMutex.acquire();
    try {
      const userRecord = await cloudAuthStore.getUserById(req.customerSession.sub);
      if (!userRecord) {
        return res.status(401).json({
          success: false,
          error: "Sesi akun tidak valid. Silakan login ulang."
        });
      }
      if (userRecord.is_reseller_approved) {
        return res.status(409).json({
          success: false,
          error: "Akun Anda sudah terdaftar dan aktif sebagai Reseller resmi BuyBits."
        });
      }
      const existingApps = await cloudAuthStore.listResellerApplicationsByUserId(userRecord.id);
      const activePending = existingApps.find((a) => a.status === "pending");
      if (activePending) {
        return res.status(409).json({
          success: false,
          error: `Anda sudah memiliki pengajuan aktif (${activePending.ticket_code}) yang sedang menunggu ACC Admin.`,
          existingApplication: activePending
        });
      }
      const nama = sanitizePlainText(req.body?.nama, 100);
      const nama_bank_ewallet = sanitizePlainText(req.body?.nama_bank_ewallet, 80);
      const nama_rekening = sanitizePlainText(req.body?.nama_rekening, 100);
      const alamat_usdt_bep20 = sanitizePlainText(req.body?.alamat_usdt_bep20, 120);
      const url_sosmed = sanitizePlainText(req.body?.url_sosmed, 240);
      if (!nama || nama.length < 2) {
        return res.status(400).json({ success: false, error: "Nama lengkap wajib diisi (minimal 2 karakter)." });
      }
      if (!nama_bank_ewallet || nama_bank_ewallet.length < 2) {
        return res.status(400).json({ success: false, error: "Nama Bank / E-Wallet wajib diisi." });
      }
      if (!nama_rekening || nama_rekening.length < 2) {
        return res.status(400).json({ success: false, error: "Nama Pemilik Rekening wajib diisi." });
      }
      if (!url_sosmed || url_sosmed.length < 4) {
        return res.status(400).json({ success: false, error: "URL Sosial Media / Toko wajib diisi." });
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const ticketCode = await generateUniqueCloudResellerTicketCode();
      const application = {
        id: `rsl-${Date.now()}-${crypto5.randomBytes(3).toString("hex")}`,
        ticket_code: ticketCode,
        user_id: userRecord.id,
        nama,
        email: userRecord.email,
        nama_bank_ewallet,
        nama_rekening,
        alamat_usdt_bep20: alamat_usdt_bep20 || void 0,
        url_sosmed,
        status: "pending",
        created_at: now
      };
      const savedApp = await cloudAuthStore.saveResellerApplication(application);
      return res.status(201).json({
        success: true,
        message: "Pendaftaran reseller berhasil dikirim dan sedang menunggu ACC Admin.",
        application: savedApp
      });
    } catch (err) {
      return handleCloudStoreError(res, err, "Gagal menyimpan pengajuan reseller.");
    } finally {
      release();
    }
  }
);
async function buildAdminResellerPayload() {
  const [allUsers, rawApplications] = await Promise.all([
    cloudAuthStore.listUsers(),
    cloudAuthStore.listResellerApplications()
  ]);
  const usersById = new Map(allUsers.map((u) => [u.id, u]));
  const applications = rawApplications.map((appItem) => {
    const linkedUser = usersById.get(appItem.user_id);
    return {
      ...appItem,
      user_is_reseller_approved: Boolean(linkedUser?.is_reseller_approved),
      user_role: linkedUser?.role || "customer"
    };
  });
  const stats = {
    total: applications.length,
    pending: applications.filter((a) => a.status === "pending").length,
    approved: applications.filter((a) => a.status === "approved").length,
    rejected: applications.filter((a) => a.status === "rejected").length,
    activeResellers: allUsers.filter((u) => u.is_reseller_approved === true).length
  };
  return { applications, stats, provider: cloudAuthStore.getProvider() };
}
app.get("/api/admin/resellers", requireAdminAuth, async (_req, res) => {
  try {
    const payload = await buildAdminResellerPayload();
    return res.json({
      success: true,
      ...payload
    });
  } catch (err) {
    return handleCloudStoreError(res, err, "Gagal memuat daftar pengajuan reseller.");
  }
});
app.post(
  "/api/admin/resellers/:id/approve",
  requireAdminAuth,
  async (req, res) => {
    const release = await dbMutex.acquire();
    try {
      const application = await cloudAuthStore.getResellerApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ success: false, error: "Pengajuan reseller tidak ditemukan." });
      }
      const linkedUser = await cloudAuthStore.getUserById(application.user_id);
      if (!linkedUser) {
        return res.status(404).json({
          success: false,
          error: "Akun user terkait pengajuan ini tidak ditemukan di database."
        });
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      application.status = "approved";
      application.reviewed_by = req.admin.username;
      application.reviewed_at = now;
      application.revoked_at = void 0;
      application.admin_note = sanitizePlainText(req.body?.note, 200) || "Disetujui oleh admin.";
      await cloudAuthStore.saveResellerApplication(application);
      await cloudAuthStore.setUserResellerStatus(linkedUser.id, true);
      db.addAuditLog({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderId: application.id,
        orderNumber: application.ticket_code,
        action: "RESELLER_APPROVE",
        adminId: req.admin.sub,
        adminUsername: req.admin.username,
        reason: `ACC Reseller ${application.ticket_code} (${linkedUser.email})`,
        timestamp: now
      });
      return res.json({
        success: true,
        message: `Pengajuan ${application.ticket_code} disetujui! Akun ${linkedUser.email} kini aktif sebagai Reseller (-20%).`,
        application: {
          ...application,
          user_is_reseller_approved: true,
          user_role: "reseller"
        },
        ...await buildAdminResellerPayload()
      });
    } catch (err) {
      return handleCloudStoreError(res, err, "Gagal menyetujui pengajuan reseller.");
    } finally {
      release();
    }
  }
);
app.post(
  "/api/admin/resellers/:id/reject",
  requireAdminAuth,
  async (req, res) => {
    const release = await dbMutex.acquire();
    try {
      const application = await cloudAuthStore.getResellerApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ success: false, error: "Pengajuan reseller tidak ditemukan." });
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const note = sanitizePlainText(req.body?.reason || req.body?.note, 200) || "Pengajuan ditolak oleh admin.";
      application.status = "rejected";
      application.reviewed_by = req.admin.username;
      application.reviewed_at = now;
      application.admin_note = note;
      await cloudAuthStore.saveResellerApplication(application);
      const linkedUser = await cloudAuthStore.getUserById(application.user_id);
      if (linkedUser?.is_reseller_approved) {
        await cloudAuthStore.setUserResellerStatus(application.user_id, false);
      }
      db.addAuditLog({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderId: application.id,
        orderNumber: application.ticket_code,
        action: "RESELLER_REJECT",
        adminId: req.admin.sub,
        adminUsername: req.admin.username,
        reason: `Tolak Reseller ${application.ticket_code}: ${note}`,
        timestamp: now
      });
      return res.json({
        success: true,
        message: `Pengajuan ${application.ticket_code} telah ditolak.`,
        application,
        ...await buildAdminResellerPayload()
      });
    } catch (err) {
      return handleCloudStoreError(res, err, "Gagal menolak pengajuan reseller.");
    } finally {
      release();
    }
  }
);
app.post(
  "/api/admin/resellers/:id/revoke",
  requireAdminAuth,
  async (req, res) => {
    const release = await dbMutex.acquire();
    try {
      const targetId = req.params.id;
      const application = await cloudAuthStore.getResellerApplicationById(targetId);
      const targetUserId = application ? application.user_id : targetId;
      const linkedUser = await cloudAuthStore.getUserById(targetUserId);
      if (!linkedUser) {
        return res.status(404).json({ success: false, error: "Akun reseller tidak ditemukan." });
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const note = sanitizePlainText(req.body?.reason || req.body?.note, 200) || "Status reseller dicabut oleh admin.";
      await cloudAuthStore.setUserResellerStatus(linkedUser.id, false);
      const userApps = await cloudAuthStore.listResellerApplicationsByUserId(linkedUser.id);
      for (const appItem of userApps) {
        if (appItem.status === "approved" || application && appItem.id === application.id) {
          appItem.status = "rejected";
          appItem.revoked_at = now;
          appItem.reviewed_by = req.admin.username;
          appItem.reviewed_at = now;
          appItem.admin_note = note;
          await cloudAuthStore.saveResellerApplication(appItem);
        }
      }
      db.addAuditLog({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderId: application?.id || linkedUser.id,
        orderNumber: application?.ticket_code || linkedUser.email,
        action: "RESELLER_REVOKE",
        adminId: req.admin.sub,
        adminUsername: req.admin.username,
        reason: `Cabut status reseller ${linkedUser.email}: ${note}`,
        timestamp: now
      });
      return res.json({
        success: true,
        message: `Status reseller untuk ${linkedUser.email} berhasil dicabut. Harga akun kembali normal.`,
        ...await buildAdminResellerPayload()
      });
    } catch (err) {
      return handleCloudStoreError(res, err, "Gagal mencabut status reseller.");
    } finally {
      release();
    }
  }
);
app.use("/api/*", (_req, res) => {
  return res.status(404).json({
    success: false,
    uploadStatus: "FAILED",
    validationStatus: "ERROR",
    error: "Endpoint API tidak ditemukan."
  });
});
var __serverFilename = fileURLToPath2(import.meta.url);
var __serverDirname = path5.dirname(__serverFilename);
var distDir = path5.resolve(__serverDirname, "../dist");
var distIndexHtml = path5.join(distDir, "index.html");
var isStandaloneEntry = !!process.argv[1] && pathToFileURL(path5.resolve(process.argv[1])).href === import.meta.url;
if (!process.env.VERCEL && (isStandaloneEntry || process.env.NODE_ENV === "production") && fs5.existsSync(distIndexHtml)) {
  app.use(
    express.static(distDir, {
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path5.sep}assets${path5.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else if (/\.(png|jpg|jpeg|webp|svg|ico)$/i.test(filePath)) {
          res.setHeader("Cache-Control", "public, max-age=604800");
        } else if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache");
        }
      }
    })
  );
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(distIndexHtml);
  });
}
app.use((err, _req, res, _next) => {
  if (err?.type === "entity.too.large" || err?.status === 413) {
    return res.status(413).json({
      success: false,
      uploadStatus: "FAILED",
      validationStatus: "REJECTED",
      error: "Ukuran file melebihi batas yang dapat diproses server (maksimal 5 MB)."
    });
  }
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      success: false,
      uploadStatus: "ERROR",
      validationStatus: "ERROR",
      error: "Format request JSON tidak valid."
    });
  }
  console.error("[Unhandled Server Error]", err);
  return res.status(err?.status || 500).json({
    success: false,
    uploadStatus: "ERROR",
    validationStatus: "ERROR",
    error: err?.message || "Terjadi kesalahan teknis pada server."
  });
});
if (!process.env.VERCEL && process.env.VITE_API_MIDDLEWARE !== "1" && process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(`[Buybits Backend] Server running on http://localhost:${PORT}`);
  });
}

// server/vercelHandler.ts
function handler(req, res) {
  if (req.url) {
    try {
      const parsed = new URL(req.url, "http://localhost");
      const rewrittenPath = parsed.searchParams.get("__path");
      if (rewrittenPath !== null) {
        parsed.searchParams.delete("__path");
        const remainingQuery = parsed.searchParams.toString();
        const normalizedSubpath = rewrittenPath.replace(/^\/+/, "");
        req.url = `/api/${normalizedSubpath}${remainingQuery ? `?${remainingQuery}` : ""}`;
      }
    } catch {
    }
  }
  return app(req, res);
}
export {
  handler as default
};
