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
  activeTab: 'HOME' | 'PRODUK AKUN' | 'MENU' | 'FLASH SALE' | 'RESELLER' | 'ABOUT';
  onSelectTab: (tab: 'HOME' | 'PRODUK AKUN' | 'MENU' | 'FLASH SALE' | 'RESELLER' | 'ABOUT') => void;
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
        className={`sticky top-0 z-40 border-b border-[#D8DCE5] transition-[background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled
            ? 'bg-[#F5F4F0]/92 backdrop-blur-md shadow-[0_8px_24px_-12px_rgba(17,24,39,0.12)]'
            : 'bg-[#F5F4F0]'
        }`}
      >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <button
              onClick={() => onSelectTab('HOME')}
              className="flex items-center gap-2 sm:gap-2.5 text-left group cursor-pointer"
            >
              {/* Emblem Box */}
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#DC4545] shadow-[0_4px_12px_-4px_rgba(220,69,69,0.5)] flex items-center justify-center text-white transition-transform duration-200 group-hover:scale-105 p-1.5">
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-full h-full text-white"
                >
                  <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-sm sm:text-lg font-extrabold tracking-tight text-[#171C2B] leading-none font-display">
                  buybits<span className="text-[#DC4545] font-extrabold">official</span>
                </span>
                <span className="text-[8px] sm:text-[9px] font-semibold text-[#737987] tracking-wider uppercase mt-0.5 font-space hidden xs:flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#F29A45]" />
                  <span>Digital AI Marketplace</span>
                </span>
              </div>
            </button>
          </div>

          {/* Center Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-xs sm:text-[13px] font-semibold text-[#171C2B] font-space">
            <button
              onClick={() => onSelectTab('HOME')}
              className={`relative py-1.5 transition-colors cursor-pointer ${
                activeTab === 'HOME'
                  ? 'text-[#DC4545] font-bold border-b-2 border-[#DC4545]'
                  : 'text-[#171C2B]/80 hover:text-[#171C2B]'
              }`}
            >
              <span>{t('nav.home')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenOrderLookup}
              className="relative py-1.5 transition-colors flex items-center gap-1.5 cursor-pointer text-[#171C2B]/80 hover:text-[#171C2B]"
            >
              <span>{t('topbar.track_order')}</span>
            </button>

            <button
              onClick={() => onSelectTab('MENU')}
              className={`relative py-1.5 transition-colors cursor-pointer ${
                activeTab === 'MENU'
                  ? 'text-[#DC4545] font-bold border-b-2 border-[#DC4545]'
                  : 'text-[#171C2B]/80 hover:text-[#171C2B]'
              }`}
            >
              <span>{t('nav.store')}</span>
            </button>

            <button
              onClick={() => onSelectTab('FLASH SALE')}
              className={`relative py-1.5 transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'FLASH SALE'
                  ? 'text-[#DC4545] font-bold border-b-2 border-[#DC4545]'
                  : 'text-[#171C2B]/80 hover:text-[#171C2B]'
              }`}
            >
              <span>{t('nav.flash_sale')}</span>
              <span className="bg-[#DC4545]/12 text-[#DC4545] border border-[#DC4545]/25 text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                HOT
              </span>
            </button>

            <button
              onClick={() => onSelectTab('RESELLER')}
              id="nav-reseller-btn"
              className={`relative py-1.5 transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'RESELLER'
                  ? 'text-[#DC4545] font-bold border-b-2 border-[#DC4545]'
                  : 'text-[#171C2B]/80 hover:text-[#171C2B]'
              }`}
            >
              <span>{t('nav.reseller')}</span>
              {currentUser?.is_reseller_approved && (
                <span className="bg-emerald-500/15 text-emerald-700 border border-emerald-500/30 text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                  -20%
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectTab('ABOUT')}
              className={`relative py-1.5 transition-colors cursor-pointer ${
                activeTab === 'ABOUT'
                  ? 'text-[#DC4545] font-bold border-b-2 border-[#DC4545]'
                  : 'text-[#171C2B]/80 hover:text-[#171C2B]'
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
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D8DCE5] bg-white hover:border-[#F29A45] text-xs font-bold text-[#171C2B] shadow-[0_1px_3px_rgba(17,24,39,0.05)] cursor-pointer font-space"
                title={t('topbar.select_language')}
              >
                <Globe className="w-3.5 h-3.5 text-[#F29A45]" />
                <span className="flex items-center gap-1">
                  <span>{headerLangMeta[language].flag} {headerLangMeta[language].short}</span>
                  <span className="text-[#737987]">({headerLangMeta[language].symbol})</span>
                </span>
                <ChevronDown className="w-3 h-3 text-[#737987]" />
              </button>

              {langDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-[0_14px_32px_-12px_rgba(17,24,39,0.2)] border border-[#D8DCE5] p-1.5 z-50 animate-in fade-in duration-100">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase text-[#737987] border-b border-[#D8DCE5] font-space">
                    {t('topbar.select_language')}
                  </div>
                  {(['id', 'en', 'zh', 'ms'] as Language[]).map((langCode) => {
                    const meta = headerLangMeta[langCode];
                    return (
                      <button
                        key={langCode}
                        onClick={() => handleSelectLang(langCode)}
                        className={`w-full text-left px-3 py-2 text-xs rounded-lg flex items-center justify-between transition-colors mt-1 cursor-pointer font-space ${
                          language === langCode
                            ? 'bg-[#111827] text-white font-bold'
                            : 'text-[#171C2B] hover:bg-[#F5F4F0]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span>{meta.flag}</span>
                          <div>
                            <div className="font-bold">{meta.label}</div>
                            <div className={`text-[10px] ${language === langCode ? 'text-white/75' : 'text-[#737987]'}`}>{meta.sub}</div>
                          </div>
                        </div>
                        {language === langCode && <Check className="w-4 h-4 text-[#F29A45] stroke-[2.5]" />}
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
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-xl border text-xs font-bold shadow-[0_1px_3px_rgba(17,24,39,0.05)] cursor-pointer font-space uppercase ${
                cartCount > 0
                  ? 'bg-[#DC4545]/8 border-[#DC4545]/30 text-[#DC4545]'
                  : 'bg-white border-[#D8DCE5] text-[#171C2B] hover:border-[#F29A45]'
              }`}
              title="Buka Keranjang"
            >
              <ShoppingCart className={`w-3.5 h-3.5 ${cartCount > 0 ? 'text-[#DC4545]' : 'text-[#171C2B]'}`} />
              <span className="hidden xs:inline">{t('nav.cart')}</span>
              <span
                className={`text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md min-w-[18px] sm:min-w-[20px] text-center leading-none ${
                  cartCount > 0 ? 'bg-[#DC4545]' : 'bg-[#111827]'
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
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white hover:border-[#F29A45] text-[#171C2B] flex items-center justify-center border border-[#D8DCE5] shadow-[0_1px_3px_rgba(17,24,39,0.05)] cursor-pointer flex-shrink-0"
                title="Notifikasi Pesanan"
                aria-label="Notifikasi Pesanan"
              >
                <Bell className="w-4 h-4 text-[#171C2B]" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DC4545] text-white text-[10px] font-bold flex items-center justify-center leading-none shadow-xs">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-xl shadow-[0_16px_36px_-12px_rgba(17,24,39,0.2)] border border-[#D8DCE5] p-2 z-50 animate-in fade-in duration-100 font-space">
                  <div className="px-3 py-2 border-b border-[#D8DCE5] flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-[#171C2B]">
                      Notifikasi Pesanan
                    </span>
                    <span className="text-[10px] font-semibold text-[#737987]">
                      {notifications.length} item
                    </span>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-xs text-[#737987] font-medium">
                      Belum ada notifikasi verifikasi pembayaran untuk pesanan Anda.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#D8DCE5]/60 mt-1">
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
                          className={`w-full text-left p-2.5 rounded-lg hover:bg-[#F5F4F0] transition-colors flex items-start gap-2.5 cursor-pointer ${
                            !notif.isRead ? 'bg-amber-50/70' : ''
                          }`}
                        >
                          {notif.status === 'PAID' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-[#DC4545] shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[10px] font-mono font-bold text-[#171C2B]">
                                #{notif.orderNumber}
                              </span>
                              {!notif.isRead && (
                                <span className="w-2 h-2 rounded-full bg-[#DC4545] shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] font-semibold text-[#171C2B] leading-snug mt-0.5">
                              {notif.message}
                            </p>
                            {notif.rejectionReason && (
                              <p className="text-[10px] text-[#DC4545] mt-0.5 line-clamp-2">
                                Alasan: {notif.rejectionReason}
                              </p>
                            )}
                            <span className="text-[9px] text-[#737987] font-mono block mt-1">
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
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white hover:bg-[#2AABEE] text-[#2AABEE] hover:text-white flex items-center justify-center border border-[#D8DCE5] hover:border-[#2AABEE] shadow-[0_1px_3px_rgba(17,24,39,0.05)] transition-colors duration-200 cursor-pointer flex-shrink-0"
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
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white border border-[#D8DCE5] hover:border-[#F29A45] text-[#171C2B] text-xs font-bold shadow-[0_1px_3px_rgba(17,24,39,0.05)] cursor-pointer font-space"
                >
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="w-5 h-5 rounded-md object-cover border border-[#D8DCE5]"
                  />
                  <span className="hidden sm:inline max-w-[80px] truncate">
                    {currentUser.name}
                  </span>
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-[0_14px_32px_-12px_rgba(17,24,39,0.2)] border border-[#D8DCE5] p-2 z-50 animate-in fade-in duration-100 font-space">
                    <div className="p-3 border-b border-[#D8DCE5]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#171C2B] truncate">{currentUser.name}</p>
                        {currentUser.is_reseller_approved && (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-extrabold shrink-0">
                            RESELLER -20%
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#737987] truncate">{currentUser.email}</p>
                    </div>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onSelectTab('RESELLER');
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-[#171C2B] hover:bg-[#F5F4F0] rounded-lg transition-colors mt-1 cursor-pointer flex items-center justify-between"
                    >
                      <span>{currentUser.is_reseller_approved ? 'Portal Reseller Aktif' : 'Daftar Reseller (-20%)'}</span>
                      {currentUser.is_reseller_approved && (
                        <span className="text-[10px] text-emerald-600 font-extrabold">AKTIF</span>
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onOpenOrderLookup();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-[#DC4545] hover:bg-[#F5F4F0] rounded-lg transition-colors mt-1 cursor-pointer"
                    >
                      {t('nav.my_orders')}
                    </button>
                    <a
                      href="https://t.me/buybitsofficial"
                      target="_blank"
                      rel="noreferrer"
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-[#2AABEE] hover:bg-[#F5F4F0] rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <span>Support @buybitsofficial</span>
                    </a>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-[#737987] hover:bg-[#F5F4F0] rounded-lg transition-colors cursor-pointer"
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
                className="flex items-center gap-1.5 px-3 xs:px-4 py-1.5 xs:py-2 rounded-xl bg-[#111827] hover:bg-[#252D40] text-white text-[11px] xs:text-xs font-bold uppercase tracking-wider shadow-xs cursor-pointer font-space"
              >
                <LogIn className="w-3.5 h-3.5 text-[#F29A45]" />
                <span className="hidden xs:inline">{t('nav.sign_in')}</span>
              </button>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 sm:p-2 rounded-xl border border-[#D8DCE5] text-[#171C2B] bg-white hover:border-[#F29A45] shadow-[0_1px_3px_rgba(17,24,39,0.05)] cursor-pointer flex-shrink-0"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-[#D8DCE5] space-y-3 font-space">
            {/* Mobile Language Switcher Card */}
            <div className="bg-white p-3 rounded-xl flex items-center justify-between border border-[#D8DCE5] shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#171C2B]">
                <Globe className="w-3.5 h-3.5 text-[#F29A45]" />
                <span>Bahasa / Language:</span>
              </div>
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {(['id', 'en', 'zh', 'ms'] as Language[]).map((langCode) => (
                  <button
                    key={langCode}
                    onClick={() => handleSelectLang(langCode)}
                    className={`px-2 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                      language === langCode
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-[#F5F4F0] text-[#171C2B] border-[#D8DCE5]'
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
                className={`px-4 py-2.5 rounded-xl text-xs font-bold text-left border ${
                  activeTab === 'HOME'
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#171C2B] border-[#D8DCE5]'
                }`}
              >
                {t('nav.home')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenOrderLookup();
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-left border border-[#D8DCE5] flex items-center justify-between bg-white text-[#171C2B] cursor-pointer"
              >
                <span>{t('topbar.track_order')}</span>
              </button>
              <button
                onClick={() => {
                  onSelectTab('MENU');
                  setMobileMenuOpen(false);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold text-left border ${
                  activeTab === 'MENU'
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#171C2B] border-[#D8DCE5]'
                }`}
              >
                {t('nav.store')}
              </button>
              <button
                onClick={() => {
                  onSelectTab('FLASH SALE');
                  setMobileMenuOpen(false);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold text-left border flex items-center justify-between ${
                  activeTab === 'FLASH SALE'
                    ? 'bg-[#DC4545] text-white border-[#DC4545]'
                    : 'bg-white text-[#171C2B] border-[#D8DCE5]'
                }`}
              >
                <span>{t('nav.flash_sale')}</span>
                <span className="bg-[#DC4545]/15 text-[#DC4545] text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                  HOT
                </span>
              </button>
              <button
                onClick={() => {
                  onSelectTab('RESELLER');
                  setMobileMenuOpen(false);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold text-left border flex items-center justify-between ${
                  activeTab === 'RESELLER'
                    ? 'bg-[#DC4545] text-white border-[#DC4545]'
                    : 'bg-white text-[#171C2B] border-[#D8DCE5]'
                }`}
              >
                <span>{t('nav.reseller')}</span>
                <span className="bg-emerald-500/15 text-emerald-700 text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                  -20%
                </span>
              </button>
              <button
                onClick={() => {
                  onSelectTab('ABOUT');
                  setMobileMenuOpen(false);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold text-left border ${
                  activeTab === 'ABOUT'
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#171C2B] border-[#D8DCE5]'
                }`}
              >
                {t('nav.about')}
              </button>
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-[#D8DCE5]">
              <a
                href="https://t.me/buybitsofficial"
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 bg-[#111827] hover:bg-[#252D40] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2"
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
