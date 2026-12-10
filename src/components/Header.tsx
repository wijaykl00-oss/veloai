import React, { useState, useRef, useEffect } from 'react';
import {
  ShoppingCart,
  Search,
  User as UserIcon,
  Menu as MenuIcon,
  X,
  Globe,
  Check,
  ChevronDown,
  Bell,
  CheckCircle2,
  XCircle,
  PackageSearch,
} from 'lucide-react';
import { User, CustomerNotification } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { BrandMark } from './ui/BrandMark';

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
  notifications = [],
  unreadNotificationCount = 0,
  onOpenNotifications,
  onSelectNotification,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const langDropdownRef = useRef<HTMLDivElement>(null);
  const notifDropdownRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);

  // Lightweight IntersectionObserver sentinel for smooth sticky navbar transition (zero scroll listeners)
  useEffect(() => {
    const sentinel = topSentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsScrolled(!entry.isIntersecting);
        }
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
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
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

  const langMeta: Record<Language, { code: string; label: string; currency: string; symbol: string }> = {
    id: { code: 'ID', label: 'Bahasa Indonesia', currency: 'IDR (Rp)', symbol: 'Rp' },
    en: { code: 'EN', label: 'English', currency: 'USD ($)', symbol: '$' },
    zh: { code: '中文', label: '简体中文', currency: 'CNY (¥)', symbol: '¥' },
    ms: { code: 'MS', label: 'Bahasa Melayu', currency: 'MYR (RM)', symbol: 'RM' },
  };

  const navItems: { id: HeaderProps['activeTab']; label: string }[] = [
    {
      id: 'HOME',
      label: pick({ id: 'Home', en: 'Home', zh: '首页', ms: 'Utama' }),
    },
    {
      id: 'MENU',
      label: pick({ id: 'Produk', en: 'Products', zh: '全部产品', ms: 'Produk' }),
    },
    {
      id: 'PRODUK AKUN',
      label: pick({ id: 'Akun Digital', en: 'Digital Accounts', zh: '数字账号', ms: 'Akaun Digital' }),
    },
    {
      id: 'FLASH SALE',
      label: pick({ id: 'Flash Sale', en: 'Flash Sale', zh: '限时闪购', ms: 'Jualan Kilat' }),
    },
    {
      id: 'ABOUT',
      label: pick({ id: 'Tentang Kami', en: 'About', zh: '关于我们', ms: 'Tentang Kami' }),
    },
  ];

  const searchPlaceholder = pick({
    id: 'Cari ChatGPT, Claude, Cursor...',
    en: 'Search ChatGPT, Claude, Cursor...',
    zh: '搜索 ChatGPT、Claude、Cursor...',
    ms: 'Cari ChatGPT, Claude, Cursor...',
  });

  return (
    <>
      <div ref={topSentinelRef} className="h-px w-full pointer-events-none" aria-hidden="true" />
      <header
        className={`sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled
            ? 'bg-white/92 backdrop-blur-md border-[#E3DED5] shadow-[0_10px_28px_-18px_rgba(23,28,43,0.16)]'
            : 'bg-[#F6F4EF]/90 backdrop-blur-sm border-[#E3DED5]/70 shadow-none'
        }`}
      >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3 lg:gap-6">
          {/* Left: Brand Logo */}
          <button
            type="button"
            onClick={() => {
              onSelectTab('HOME');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0 focus-visible:outline-none"
          >
            <BrandMark className="w-8 h-8" />
            <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#171C2B] leading-none">
              BuyBits<span className="text-[#C94B50]">Official</span>
            </span>
          </button>

          {/* Center: Clean Editorial Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-1 text-[13.5px] font-medium font-display"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`px-3 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-[#171C2B] font-semibold bg-[#E9E5DC]/85'
                      : 'text-[#747782] hover:text-[#171C2B] hover:bg-[#E9E5DC]/45'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Center-Right: Minimalist Search Bar */}
          <div className="hidden md:flex flex-1 max-w-xs lg:max-w-[240px] xl:max-w-xs relative">
            <Search className="w-4 h-4 text-[#747782] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full h-9 pl-9 pr-8 text-[13px] bg-white text-[#171C2B] placeholder:text-[#747782]/80 rounded-xl border border-[#E3DED5] focus:outline-none focus:border-[#171C2B] focus:ring-2 focus:ring-[#171C2B]/10 transition-colors duration-150"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#747782] hover:text-[#171C2B] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right: Clean Functional Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Currency / Language Selector */}
            <div className="relative hidden sm:block" ref={langDropdownRef}>
              <button
                type="button"
                id="header-currency-btn"
                onClick={() => setLangDropdownOpen((prev) => !prev)}
                className="h-9 px-2.5 rounded-xl border border-[#E3DED5] bg-white hover:border-[#CFC8BA] text-xs font-medium text-[#171C2B] flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                title={t('topbar.select_language')}
                aria-expanded={langDropdownOpen}
              >
                <Globe className="w-3.5 h-3.5 text-[#747782]" />
                <span>{langMeta[language].code}</span>
                <span className="text-[#747782]">· {langMeta[language].symbol}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#747782] transition-transform duration-150 ${
                    langDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {langDropdownOpen && (
                <div className="dropdown-panel absolute right-0 mt-2 w-56 bg-white rounded-xl border border-[#E3DED5] shadow-[0_14px_34px_-12px_rgba(23,28,43,0.18)] p-1.5 z-50">
                  <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#747782] border-b border-[#E3DED5]/80 mb-1">
                    {t('topbar.select_language')}
                  </div>
                  {(['id', 'en', 'zh', 'ms'] as Language[]).map((langCode) => {
                    const meta = langMeta[langCode];
                    const isSelected = language === langCode;
                    return (
                      <button
                        key={langCode}
                        type="button"
                        onClick={() => handleSelectLang(langCode)}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#F6F4EF] text-[#171C2B] font-semibold'
                            : 'text-[#171C2B] hover:bg-[#F6F4EF]/65'
                        }`}
                      >
                        <div>
                          <div>{meta.label}</div>
                          <div className="text-[11px] text-[#747782]">{meta.currency}</div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#4D896A]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Track Order Shortcut */}
            <button
              type="button"
              onClick={onOpenOrderLookup}
              className="hidden sm:inline-flex h-9 w-9 rounded-xl border border-[#E3DED5] bg-white hover:border-[#CFC8BA] text-[#171C2B] items-center justify-center transition-colors duration-150 cursor-pointer"
              title={t('topbar.track_order')}
              aria-label={t('topbar.track_order')}
            >
              <PackageSearch className="w-4 h-4 text-[#171C2B]" />
            </button>

            {/* Customer Notification Bell */}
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
                className="relative h-9 w-9 rounded-xl border border-[#E3DED5] bg-white hover:border-[#CFC8BA] text-[#171C2B] flex items-center justify-center transition-colors duration-150 cursor-pointer"
                title={pick({
                  id: 'Notifikasi Pesanan',
                  en: 'Order Notifications',
                  zh: '订单通知',
                  ms: 'Notifikasi Pesanan',
                })}
                aria-label="Order Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C94B50] text-white text-[10px] font-semibold flex items-center justify-center leading-none tabular-nums">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="dropdown-panel absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-xl border border-[#E3DED5] shadow-[0_14px_34px_-12px_rgba(23,28,43,0.18)] p-2 z-50">
                  <div className="px-3 py-2 border-b border-[#E3DED5] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#171C2B] font-display">
                      {pick({
                        id: 'Notifikasi Pesanan',
                        en: 'Order Notifications',
                        zh: '订单通知',
                        ms: 'Notifikasi Pesanan',
                      })}
                    </span>
                    <span className="text-[11px] text-[#747782] tabular-nums">
                      {notifications.length}
                    </span>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="p-5 text-center text-xs text-[#747782]">
                      {pick({
                        id: 'Belum ada notifikasi verifikasi pembayaran.',
                        en: 'No payment verification notifications yet.',
                        zh: '暂无付款核验通知。',
                        ms: 'Belum ada notifikasi pengesahan pembayaran.',
                      })}
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#E3DED5]/70 mt-1 slim-scrollbar">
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
                          className={`w-full text-left p-2.5 rounded-lg hover:bg-[#F6F4EF] transition-colors flex items-start gap-2.5 cursor-pointer ${
                            !notif.isRead ? 'bg-[#F6F4EF]/75' : ''
                          }`}
                        >
                          {notif.status === 'PAID' ? (
                            <CheckCircle2 className="w-4 h-4 text-[#4D896A] shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-[#C94B50] shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[11px] font-mono font-semibold text-[#171C2B]">
                                #{notif.orderNumber}
                              </span>
                              {!notif.isRead && (
                                <span className="w-2 h-2 rounded-full bg-[#C94B50] shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-[#171C2B] leading-snug mt-0.5">
                              {notif.message}
                            </p>
                            {notif.rejectionReason && (
                              <p className="text-[11px] text-[#C94B50] mt-0.5 line-clamp-2">
                                {notif.rejectionReason}
                              </p>
                            )}
                            <span className="text-[10px] text-[#747782] block mt-1 tabular-nums">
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

            {/* Shopping Cart Button */}
            <button
              type="button"
              id="header-cart-btn"
              onClick={onOpenCart}
              className="relative h-9 px-2.5 sm:px-3 rounded-xl border border-[#E3DED5] bg-white hover:border-[#CFC8BA] text-[#171C2B] text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
              title={t('nav.cart')}
              aria-label={t('nav.cart')}
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden xl:inline">{t('nav.cart')}</span>
              <span
                className={`min-w-[18px] h-[18px] px-1 rounded-md text-[11px] font-semibold flex items-center justify-center tabular-nums ${
                  cartCount > 0
                    ? 'bg-[#C94B50] text-white'
                    : 'bg-[#E9E5DC] text-[#171C2B]'
                }`}
              >
                {cartCount}
              </span>
            </button>

            {/* User Account */}
            {currentUser ? (
              <div className="relative" ref={userDropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen((prev) => !prev)}
                  className="h-9 px-2.5 rounded-xl border border-[#E3DED5] bg-white hover:border-[#CFC8BA] text-[#171C2B] text-xs font-medium flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                >
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="w-5 h-5 rounded-full object-cover border border-[#E3DED5]"
                  />
                  <span className="hidden sm:inline max-w-[84px] truncate">
                    {currentUser.name}
                  </span>
                </button>

                {userDropdownOpen && (
                  <div className="dropdown-panel absolute right-0 mt-2 w-56 bg-white rounded-xl border border-[#E3DED5] shadow-[0_14px_34px_-12px_rgba(23,28,43,0.18)] p-1.5 z-50">
                    <div className="px-3 py-2.5 border-b border-[#E3DED5] mb-1">
                      <p className="text-xs font-semibold text-[#171C2B] truncate">
                        {currentUser.name}
                      </p>
                      <p className="text-[11px] text-[#747782] truncate">
                        {currentUser.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onOpenOrderLookup();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium text-[#171C2B] hover:bg-[#F6F4EF] rounded-lg transition-colors cursor-pointer"
                    >
                      {t('nav.my_orders')}
                    </button>
                    <a
                      href="https://t.me/buybitsofficial"
                      target="_blank"
                      rel="noreferrer"
                      className="block w-full text-left px-3 py-2 text-xs font-medium text-[#747782] hover:text-[#171C2B] hover:bg-[#F6F4EF] rounded-lg transition-colors"
                    >
                      Telegram @buybitsofficial
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium text-[#C94B50] hover:bg-[#C94B50]/5 rounded-lg transition-colors cursor-pointer"
                    >
                      {t('nav.logout')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                id="btn-open-login"
                onClick={onOpenAuthModal}
                className="h-9 px-3.5 rounded-xl bg-[#171C2B] hover:bg-[#232A3E] text-white text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">{t('nav.sign_in')}</span>
              </button>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden h-9 w-9 rounded-xl border border-[#E3DED5] bg-white text-[#171C2B] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <MenuIcon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-[#E3DED5] space-y-4">
            {/* Mobile Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#747782] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-10 pl-9 pr-8 text-sm bg-white text-[#171C2B] placeholder:text-[#747782]/80 rounded-xl border border-[#E3DED5] focus:outline-none focus:border-[#171C2B]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#747782] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Mobile Nav Links */}
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-medium text-left border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#171C2B] text-white border-[#171C2B]'
                        : 'bg-white text-[#171C2B] border-[#E3DED5] hover:bg-[#E9E5DC]/50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenOrderLookup();
                }}
                className="px-3.5 py-2.5 rounded-xl text-xs font-medium text-left border border-[#E3DED5] bg-white text-[#171C2B] hover:bg-[#E9E5DC]/50 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <PackageSearch className="w-3.5 h-3.5 text-[#747782]" />
                <span>{t('topbar.track_order')}</span>
              </button>
            </div>

            {/* Mobile Language & Currency Selector */}
            <div className="pt-3 border-t border-[#E3DED5] flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#747782] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span>{pick({ id: 'Bahasa', en: 'Language', zh: '语言', ms: 'Bahasa' })}</span>
              </span>
              <div className="flex items-center gap-1.5">
                {(['id', 'en', 'zh', 'ms'] as Language[]).map((langCode) => (
                  <button
                    key={langCode}
                    type="button"
                    onClick={() => handleSelectLang(langCode)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      language === langCode
                        ? 'bg-[#171C2B] text-white border-[#171C2B]'
                        : 'bg-white text-[#171C2B] border-[#E3DED5]'
                    }`}
                  >
                    {langMeta[langCode].code}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
    </>
  );
};
