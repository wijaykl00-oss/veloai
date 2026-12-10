import React, { useState, useRef, useEffect } from 'react';
import {
  ShoppingCart,
  Zap,
  Search,
  User as UserIcon,
  Menu as MenuIcon,
  X,
  DollarSign,
  Globe,
  LogIn,
  Send,
  Check,
  ChevronDown,
  Bell,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { User, CustomerNotification } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';

interface HeaderProps {
  activeTab: 'HOME' | 'PRODUK AKUN' | 'MENU' | 'FLASH SALE' | 'ABOUT';
  onSelectTab: (tab: 'HOME' | 'PRODUK AKUN' | 'MENU' | 'FLASH SALE' | 'ABOUT') => void;
  cartCount: number;
  onOpenCart: () => void;
  currentUser: User | null;
  onOpenAuthModal: () => void;
  onLogout: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  currencyMode: 'USD' | 'IDR';
  onToggleCurrency: () => void;
  onOpenOrderLookup: () => void;
  onOpenUploadProof: () => void;
  onOpenAdminDashboard?: () => void;
  notifications?: CustomerNotification[];
  unreadNotificationCount?: number;
  onOpenNotifications?: () => void;
  onSelectNotification?: (notif: CustomerNotification) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  cartCount,
  onOpenCart,
  currentUser,
  onOpenAuthModal,
  onLogout,
  searchQuery,
  onSearchChange,
  currencyMode,
  onToggleCurrency,
  onOpenOrderLookup,
  onOpenUploadProof,
  onOpenAdminDashboard,
  notifications = [],
  unreadNotificationCount = 0,
  onOpenNotifications,
  onSelectNotification,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);
  const notifDropdownRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = topSentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsScrolled(!entries[0].isIntersecting);
      },
      { threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
        setLangDropdownOpen(false);
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target as Node)) {
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectLang = (lang: Language) => {
    setLanguage(lang);
    if (lang === 'id' && currencyMode !== 'IDR') {
      onToggleCurrency();
    } else if (lang !== 'id' && currencyMode !== 'USD') {
      onToggleCurrency();
    }
    setLangDropdownOpen(false);
  };

  const headerLangMeta: Record<Language, { flag: string; short: string; label: string; sub: string; symbol: string }> = {
    id: { flag: '🇮🇩', short: 'ID', label: 'Bahasa Indonesia', sub: 'IDR (Rp)', symbol: 'Rp' },
    en: { flag: '🇬🇧', short: 'EN', label: 'English', sub: 'USD ($)', symbol: '$' },
    zh: { flag: '🇨🇳', short: '中文', label: '简体中文', sub: 'CNY (¥)', symbol: '¥' },
    ms: { flag: '🇲🇾', short: 'MS', label: 'Bahasa Melayu', sub: 'MYR (RM)', symbol: 'RM' },
  };

  return (
    <>
      <div ref={topSentinelRef} className="h-px w-full pointer-events-none" aria-hidden="true" />
      <header
        className={`sticky top-0 z-40 border-b-2 border-[#171717] transition-[background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled
            ? 'bg-[#F5F0E6]/95 backdrop-blur-md shadow-[0_10px_28px_-14px_rgba(16,19,33,0.22)]'
            : 'bg-[#F5F0E6]'
        }`}
      >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
          {/* Logo & Brand: buybitsofficial with Konoha Crimson & Orange accent */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <button
              onClick={() => onSelectTab('HOME')}
              className="flex items-center gap-2 sm:gap-2.5 text-left group cursor-pointer"
            >
              {/* Emblem Box */}
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#D9252A] border-2 border-[#171717] shadow-[2px_2px_0px_#171717] flex items-center justify-center text-white transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 p-1.5">
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-full h-full text-white"
                >
                  <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-sm sm:text-lg font-black tracking-tight text-[#101321] leading-none font-display">
                  buybits<span className="text-[#D9252A] font-black">official</span>
                </span>
                <span className="text-[8px] sm:text-[9px] font-bold text-[#171717]/65 tracking-wider uppercase mt-0.5 font-space hidden xs:flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#F28C28]" />
                  <span>Konoha Digital Market</span>
                </span>
              </div>
            </button>
          </div>

          {/* Center Navigation Tabs: Home, Produk Akun, Store, Flash Sale, About */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-xs sm:text-[13px] font-bold text-[#171717] font-space">
            <button
              onClick={() => onSelectTab('HOME')}
              className={`relative py-1.5 transition-colors cursor-pointer ${
                activeTab === 'HOME'
                  ? 'text-[#F28C28] font-black border-b-2 border-[#F28C28]'
                  : 'text-[#171717] hover:text-[#F28C28]'
              }`}
            >
              <span>{t('nav.home')}</span>
            </button>

            <button
              onClick={() => onSelectTab('PRODUK AKUN')}
              className={`relative py-1.5 transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'PRODUK AKUN'
                  ? 'text-[#F28C28] font-black border-b-2 border-[#F28C28]'
                  : 'text-[#171717] hover:text-[#F28C28]'
              }`}
            >
              <span>{t('nav.account_products')}</span>
            </button>

            <button
              onClick={() => onSelectTab('MENU')}
              className={`relative py-1.5 transition-colors cursor-pointer ${
                activeTab === 'MENU'
                  ? 'text-[#F28C28] font-black border-b-2 border-[#F28C28]'
                  : 'text-[#171717] hover:text-[#F28C28]'
              }`}
            >
              <span>{t('nav.store')}</span>
            </button>

            <button
              onClick={() => onSelectTab('FLASH SALE')}
              className={`relative py-1.5 transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'FLASH SALE'
                  ? 'text-[#F28C28] font-black border-b-2 border-[#F28C28]'
                  : 'text-[#171717] hover:text-[#F28C28]'
              }`}
            >
              <span>{t('nav.flash_sale')}</span>
              <span className="bg-[#D9252A] text-white border border-[#171717] text-[9px] font-black px-1.5 py-0.5 rounded leading-none">
                HOT
              </span>
            </button>

            <button
              onClick={() => onSelectTab('ABOUT')}
              className={`relative py-1.5 transition-colors cursor-pointer ${
                activeTab === 'ABOUT'
                  ? 'text-[#F28C28] font-black border-b-2 border-[#F28C28]'
                  : 'text-[#171717] hover:text-[#F28C28]'
              }`}
            >
              <span>{t('nav.about')}</span>
            </button>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {/* Header Language / Currency Dropdown Menu */}
            <div className="relative hidden sm:block" ref={langDropdownRef}>
              <button
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                id="header-currency-btn"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#171717] bg-[#FFFDF8] hover:bg-white text-xs font-black text-[#171717] transition-all duration-150 shadow-[2px_2px_0px_#171717] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer font-space"
                title={t('topbar.select_language')}
              >
                <Globe className="w-3.5 h-3.5 text-[#F28C28]" />
                <span className="flex items-center gap-1">
                  <span>{headerLangMeta[language].flag} {headerLangMeta[language].short}</span>
                  <span className="text-neutral-500">({headerLangMeta[language].symbol})</span>
                </span>
                <ChevronDown className="w-3 h-3 text-neutral-600" />
              </button>

              {langDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#FFFDF8] rounded-xl shadow-[4px_4px_0px_#171717] border-2 border-[#171717] p-1.5 z-50 animate-in fade-in duration-100">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase text-neutral-500 border-b-2 border-[#171717]/15 font-space">
                    {t('topbar.select_language')}
                  </div>
                  {(['id', 'en', 'zh', 'ms'] as Language[]).map((langCode) => {
                    const meta = headerLangMeta[langCode];
                    return (
                      <button
                        key={langCode}
                        onClick={() => handleSelectLang(langCode)}
                        className={`w-full text-left px-3 py-2 text-xs rounded-lg flex items-center justify-between transition-colors mt-1 cursor-pointer font-space border-2 ${
                          language === langCode
                            ? 'bg-[#D9252A] text-white border-[#171717] font-black shadow-[2px_2px_0px_#171717]'
                            : 'border-transparent text-[#171717] hover:bg-[#F5F0E6]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span>{meta.flag}</span>
                          <div>
                            <div className="font-bold">{meta.label}</div>
                            <div className={`text-[10px] ${language === langCode ? 'text-white/80' : 'text-neutral-500'}`}>{meta.sub}</div>
                          </div>
                        </div>
                        {language === langCode && <Check className="w-4 h-4 text-white stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cart Button with Count Badge */}
            <button
              onClick={onOpenCart}
              id="header-cart-btn"
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-xl border-2 border-[#171717] text-xs font-black transition-all duration-150 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none shadow-[2px_2px_0px_#171717] cursor-pointer font-space uppercase ${
                cartCount > 0
                  ? 'bg-[#FFF0E0] text-[#D9252A]'
                  : 'bg-[#FFFDF8] text-[#171717] hover:bg-white'
              }`}
              title="Buka Keranjang"
            >
              <ShoppingCart className={`w-3.5 h-3.5 ${cartCount > 0 ? 'text-[#D9252A]' : 'text-[#171717]'}`} />
              <span className="hidden xs:inline">{t('nav.cart')}</span>
              <span
                className={`text-white text-[10px] font-black px-1.5 py-0.5 rounded min-w-[18px] sm:min-w-[20px] text-center leading-none border border-[#171717] ${
                  cartCount > 0 ? 'bg-[#D9252A]' : 'bg-[#101321]'
                }`}
              >
                {cartCount}
              </span>
            </button>

            {/* Customer Order Notification Bell Button */}
            <div className="relative" ref={notifDropdownRef}>
              <button
                type="button"
                id="header-notif-btn"
                onClick={() => {
                  const next = !notifDropdownOpen;
                  setNotifDropdownOpen(next);
                  if (next && onOpenNotifications) {
                    onOpenNotifications();
                  }
                }}
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#FFFDF8] hover:bg-white text-[#171717] flex items-center justify-center border-2 border-[#171717] shadow-[2px_2px_0px_#171717] hover:-translate-x-px hover:-translate-y-px active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform duration-150 cursor-pointer flex-shrink-0"
                title="Notifikasi Pesanan"
                aria-label="Notifikasi Pesanan"
              >
                <Bell className="w-4 h-4 text-[#171717]" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D9252A] text-white text-[10px] font-black border border-[#171717] flex items-center justify-center leading-none">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-[#FFFDF8] rounded-xl shadow-[4px_4px_0px_#171717] border-2 border-[#171717] p-2 z-50 animate-in fade-in duration-100 font-space">
                  <div className="px-3 py-2 border-b-2 border-[#171717]/15 flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase text-[#101321]">
                      Notifikasi Pesanan
                    </span>
                    <span className="text-[10px] font-bold text-neutral-500">
                      {notifications.length} item
                    </span>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-xs text-neutral-500 font-medium">
                      Belum ada notifikasi verifikasi pembayaran untuk pesanan Anda.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#171717]/10 mt-1">
                      {notifications.map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => {
                            setNotifDropdownOpen(false);
                            if (onSelectNotification) {
                              onSelectNotification(notif);
                            }
                          }}
                          className={`w-full text-left p-2.5 rounded-lg hover:bg-[#F5F0E6] transition-colors flex items-start gap-2.5 cursor-pointer ${
                            !notif.isRead ? 'bg-amber-50/80' : ''
                          }`}
                        >
                          {notif.status === 'PAID' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-[#D9252A] shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[10px] font-mono font-black text-[#101321]">
                                #{notif.orderNumber}
                              </span>
                              {!notif.isRead && (
                                <span className="w-2 h-2 rounded-full bg-[#D9252A] shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] font-bold text-[#171717] leading-snug mt-0.5">
                              {notif.message}
                            </p>
                            {notif.rejectionReason && (
                              <p className="text-[10px] text-rose-700 mt-0.5 line-clamp-2">
                                Alasan: {notif.rejectionReason}
                              </p>
                            )}
                            <span className="text-[9px] text-neutral-500 font-mono block mt-1">
                              {new Date(notif.verifiedAt || notif.createdAt).toLocaleString('id-ID')}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Telegram Button linking to @buybitsofficial */}
            <a
              href="https://t.me/buybitsofficial"
              target="_blank"
              rel="noreferrer"
              id="header-telegram-btn"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#2AABEE] text-white flex items-center justify-center border-2 border-[#171717] shadow-[2px_2px_0px_#171717] hover:-translate-x-px hover:-translate-y-px active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform duration-150 cursor-pointer flex-shrink-0"
              title="Hubungi Admin Telegram @buybitsofficial"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 translate-x-[-1px] translate-y-[1px]"
              >
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
              </svg>
            </a>

            {/* User Login / Profile Button */}
            {currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FFFDF8] border-2 border-[#171717] text-[#171717] text-xs font-black shadow-[2px_2px_0px_#171717] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform duration-150 cursor-pointer font-space"
                >
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="w-5 h-5 rounded-md object-cover border border-[#171717]"
                  />
                  <span className="hidden sm:inline max-w-[80px] truncate">
                    {currentUser.name}
                  </span>
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-[#FFFDF8] rounded-xl shadow-[4px_4px_0px_#171717] border-2 border-[#171717] p-2 z-50 animate-in fade-in duration-100 font-space">
                    <div className="p-3 border-b-2 border-[#171717]/15">
                      <p className="text-xs font-black text-[#171717]">{currentUser.name}</p>
                      <p className="text-[11px] text-neutral-500 truncate">{currentUser.email}</p>
                    </div>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onOpenOrderLookup();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-black text-[#D9252A] hover:bg-[#F5F0E6] rounded-lg transition-colors mt-1 cursor-pointer"
                    >
                      {t('nav.my_orders')}
                    </button>
                    <a
                      href="https://t.me/buybitsofficial"
                      target="_blank"
                      rel="noreferrer"
                      className="w-full text-left px-3 py-2 text-xs font-black text-[#2AABEE] hover:bg-[#F5F0E6] rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <span>Support @buybitsofficial</span>
                    </a>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-black text-neutral-600 hover:bg-[#F5F0E6] rounded-lg transition-colors cursor-pointer"
                    >
                      {t('nav.logout')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                id="btn-open-login"
                onClick={onOpenAuthModal}
                className="flex items-center gap-1 px-2.5 xs:px-4 py-1.5 xs:py-2 rounded-xl bg-[#101321] hover:bg-[#F28C28] text-[#FFFDF8] text-[11px] xs:text-xs font-black uppercase tracking-wider transition-colors duration-150 border-2 border-[#171717] shadow-[2px_2px_0px_#171717] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer font-space"
              >
                <LogIn className="w-3.5 h-3.5 text-[#F28C28]" />
                <span className="hidden xs:inline">{t('nav.sign_in')}</span>
              </button>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 sm:p-2 rounded-xl border-2 border-[#171717] text-[#171717] bg-[#FFFDF8] hover:bg-white shadow-[2px_2px_0px_#171717] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform cursor-pointer flex-shrink-0"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t-2 border-[#171717] space-y-3 font-space">
            {/* Mobile Language Switcher Card */}
            <div className="bg-[#FFFDF8] p-3 rounded-xl flex items-center justify-between border-2 border-[#171717] shadow-[3px_3px_0px_#171717]">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#171717]">
                <Globe className="w-3.5 h-3.5 text-[#F28C28]" />
                <span>Bahasa / Language:</span>
              </div>
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {(['id', 'en', 'zh', 'ms'] as Language[]).map((langCode) => (
                  <button
                    key={langCode}
                    onClick={() => handleSelectLang(langCode)}
                    className={`px-2 py-1 rounded-md text-xs font-black transition-colors cursor-pointer border-2 ${
                      language === langCode
                        ? 'bg-[#D9252A] text-white border-[#171717]'
                        : 'bg-white text-[#171717] border-neutral-300'
                    }`}
                  >
                    {headerLangMeta[langCode].flag} {headerLangMeta[langCode].short}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  onSelectTab('HOME');
                  setMobileMenuOpen(false);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-black text-left border-2 border-[#171717] shadow-[2px_2px_0px_#171717] ${
                  activeTab === 'HOME' ? 'bg-[#F28C28] text-white' : 'bg-[#FFFDF8] text-[#171717]'
                }`}
              >
                {t('nav.home')}
              </button>
              <button
                onClick={() => {
                  onSelectTab('PRODUK AKUN');
                  setMobileMenuOpen(false);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-black text-left border-2 border-[#171717] shadow-[2px_2px_0px_#171717] flex items-center justify-between ${
                  activeTab === 'PRODUK AKUN' ? 'bg-[#F28C28] text-white' : 'bg-[#FFFDF8] text-[#171717]'
                }`}
              >
                <span>{t('nav.account_products')}</span>
              </button>
              <button
                onClick={() => {
                  onSelectTab('MENU');
                  setMobileMenuOpen(false);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-black text-left border-2 border-[#171717] shadow-[2px_2px_0px_#171717] ${
                  activeTab === 'MENU' ? 'bg-[#F28C28] text-white' : 'bg-[#FFFDF8] text-[#171717]'
                }`}
              >
                {t('nav.store')}
              </button>
              <button
                onClick={() => {
                  onSelectTab('FLASH SALE');
                  setMobileMenuOpen(false);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-black text-left border-2 border-[#171717] shadow-[2px_2px_0px_#171717] flex items-center justify-between ${
                  activeTab === 'FLASH SALE' ? 'bg-[#D9252A] text-white' : 'bg-[#FFFDF8] text-[#171717]'
                }`}
              >
                <span>{t('nav.flash_sale')}</span>
                <span className="bg-[#D9252A] text-white text-[9px] font-black px-1.5 py-0.5 rounded border border-[#171717]">
                  HOT
                </span>
              </button>
              <button
                onClick={() => {
                  onSelectTab('ABOUT');
                  setMobileMenuOpen(false);
                }}
                className={`col-span-2 px-4 py-2.5 rounded-xl text-xs font-black text-left border-2 border-[#171717] shadow-[2px_2px_0px_#171717] ${
                  activeTab === 'ABOUT' ? 'bg-[#F28C28] text-white' : 'bg-[#FFFDF8] text-[#171717]'
                }`}
              >
                {t('nav.about')}
              </button>
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t-2 border-[#171717]">
              <a
                href="https://t.me/buybitsofficial"
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 bg-[#2AABEE] text-white border-2 border-[#171717] rounded-xl text-xs font-black shadow-[3px_3px_0px_#171717] flex items-center justify-center gap-2"
              >
                <span>Chat Telegram @buybitsofficial</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
    </>
  );
};
