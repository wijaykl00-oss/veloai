import React, { useState, useRef, useEffect } from 'react';
import {
  ShoppingCart,
  User as UserIcon,
  Menu as MenuIcon,
  X,
  LogIn,
  Check,
  ChevronDown,
  Bell,
  CheckCircle2,
  XCircle,
  LogOut,
  Shield,
} from 'lucide-react';
import { User, CustomerNotification } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { Reveal } from './ui/Reveal';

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
  currencyMode,
  onToggleCurrency,
  onOpenOrderLookup,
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
  const langDropdownRef = useRef<HTMLDivElement>(null);
  const notifDropdownRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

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

  const headerLangMeta: Record<Language, { flag: string; short: string; label: string; sub: string }> = {
    id: { flag: '🇮🇩', short: 'ID', label: 'Bahasa Indonesia', sub: 'IDR (Rp)' },
    en: { flag: '🇬🇧', short: 'EN', label: 'English', sub: 'USD ($)' },
    zh: { flag: '🇨🇳', short: '中文', label: '简体中文', sub: 'CNY (¥)' },
    ms: { flag: '🇲🇾', short: 'MS', label: 'Bahasa Melayu', sub: 'MYR (RM)' },
  };

  const navItems: Array<{
    key: 'HOME' | 'MENU' | 'FLASH SALE' | 'RESELLER' | 'ABOUT';
    label: string;
    badge?: string;
    badgeLime?: boolean;
  }> = [
    { key: 'HOME', label: t('nav.home') },
    { key: 'MENU', label: t('nav.store') },
    { key: 'FLASH SALE', label: t('nav.flash_sale'), badge: 'HOT', badgeLime: true },
    {
      key: 'RESELLER',
      label: t('nav.reseller'),
      badge: currentUser?.is_reseller_approved ? '-20%' : undefined,
    },
    { key: 'ABOUT', label: t('nav.about') },
  ];

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-40 bg-[#0B0D12]/95 backdrop-blur-md border-b-[3px] border-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-[72px] gap-2 sm:gap-4">
            {/* Brand Logo (VeloAI) */}
            <Reveal immediate delayMs={0} durationMs={950} className="flex items-center flex-shrink-0">
              <button
                type="button"
                onClick={() => onSelectTab('HOME')}
                className="flex items-center gap-2.5 sm:gap-3 text-left group cursor-pointer"
              >
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-[2px] border-[2.5px] border-[#C8FF00] bg-[#0B0D12] shadow-[3px_3px_0px_#C8FF00] overflow-hidden flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
                  <img
                    src="/veloai-logo.png"
                    alt="VeloAI Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-base sm:text-xl font-black tracking-tight text-[#FAFAFA] leading-none font-display uppercase">
                    VELO<span className="text-[#C8FF00]">AI</span>
                  </span>
                  <span className="text-[8px] sm:text-[9px] font-bold text-[#00E5FF] tracking-[0.16em] uppercase mt-1 font-space hidden xs:block">
                    THE AI MARKETPLACE
                  </span>
                </div>
              </button>
            </Reveal>

            {/* Center Navigation Tabs (Desktop) */}
            <nav className="hidden lg:flex items-center gap-1.5 font-space">
              {navItems.map((item) => {
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onSelectTab(item.key)}
                    className={`px-3.5 py-2 rounded-[2px] text-xs font-extrabold uppercase tracking-wider cursor-pointer flex items-center gap-1.5 border-[2px] transition-all ${
                      active
                        ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12] shadow-[3px_3px_0px_#000000]'
                        : 'bg-transparent text-[#FAFAFA]/85 border-transparent hover:border-[#FAFAFA] hover:bg-[#141822] hover:text-[#FAFAFA]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span
                        className={`text-[9px] font-black px-1.5 py-0.5 rounded-[2px] leading-none border ${
                          active
                            ? 'bg-[#0B0D12] text-[#C8FF00] border-[#0B0D12]'
                            : item.badgeLime
                              ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12]'
                              : 'bg-[#00E5FF]/20 text-[#00E5FF] border-[#00E5FF]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onOpenOrderLookup}
                className="px-3.5 py-2 rounded-[2px] text-xs font-extrabold uppercase tracking-wider cursor-pointer border-[2px] border-transparent text-[#00E5FF] hover:border-[#00E5FF] hover:bg-[#141822]"
              >
                {t('topbar.track_order')}
              </button>
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              {/* Language Switcher */}
              <div className="relative" ref={langDropdownRef}>
                <button
                  type="button"
                  onClick={() => setLangDropdownOpen((v) => !v)}
                  className="neo-btn-sm h-9 px-2.5 bg-[#141822] text-[#FAFAFA] text-xs font-extrabold uppercase font-space flex items-center gap-1.5 cursor-pointer"
                  title="Language"
                >
                  <span>{headerLangMeta[language].flag}</span>
                  <span className="hidden sm:inline">{headerLangMeta[language].short}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#C8FF00]" />
                </button>

                {langDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-[#141822] border-[2.5px] border-[#FAFAFA] rounded-[2px] shadow-[6px_6px_0px_#000000] p-1.5 z-50">
                    {(Object.keys(headerLangMeta) as Language[]).map((langKey) => {
                      const meta = headerLangMeta[langKey];
                      const active = language === langKey;
                      return (
                        <button
                          key={langKey}
                          type="button"
                          onClick={() => handleSelectLang(langKey)}
                          className={`w-full px-2.5 py-2 rounded-[2px] text-left flex items-center justify-between text-xs font-bold cursor-pointer ${
                            active
                              ? 'bg-[#C8FF00] text-[#0B0D12]'
                              : 'text-[#FAFAFA] hover:bg-[#1A202E]'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span>{meta.flag}</span>
                            <div>
                              <div className="font-extrabold leading-tight">{meta.label}</div>
                              <div className={`text-[10px] ${active ? 'text-[#0B0D12]/80' : 'text-[#9CA3AF]'}`}>
                                {meta.sub}
                              </div>
                            </div>
                          </div>
                          {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Notifications */}
              {notifications.length > 0 && (
                <div className="relative" ref={notifDropdownRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifDropdownOpen((v) => !v);
                      onOpenNotifications?.();
                    }}
                    className="neo-btn-sm relative w-9 h-9 bg-[#141822] text-[#FAFAFA] flex items-center justify-center cursor-pointer"
                    title="Notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadNotificationCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#C8FF00] text-[#0B0D12] border-2 border-[#0B0D12] text-[9px] font-black flex items-center justify-center font-space">
                        {unreadNotificationCount}
                      </span>
                    )}
                  </button>

                  {notifDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-[#141822] border-[2.5px] border-[#FAFAFA] rounded-[2px] shadow-[6px_6px_0px_#000000] p-2 z-50 max-h-80 overflow-y-auto slim-scrollbar">
                      <div className="px-2 py-1.5 border-b-2 border-[#FAFAFA]/15 text-[10px] font-black uppercase tracking-wider text-[#C8FF00] font-space">
                        NOTIFIKASI PESANAN
                      </div>
                      <div className="divide-y divide-[#FAFAFA]/10">
                        {notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifDropdownOpen(false);
                              onSelectNotification?.(n);
                            }}
                            className="w-full text-left p-2.5 hover:bg-[#1A202E] flex items-start gap-2 cursor-pointer"
                          >
                            {n.type === 'REJECTED' ? (
                              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-[#C8FF00] shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#FAFAFA] truncate">
                                {n.title}
                              </div>
                              <div className="text-[11px] text-[#9CA3AF] line-clamp-2 mt-0.5">
                                {n.message}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Cart Button */}
              <button
                type="button"
                onClick={onOpenCart}
                id="header-cart-btn"
                className="neo-btn-sm relative h-9 px-3 bg-[#141822] text-[#FAFAFA] flex items-center gap-1.5 cursor-pointer font-space text-xs font-black"
                title="Cart"
              >
                <ShoppingCart className="w-4 h-4 text-[#C8FF00]" />
                {cartCount > 0 && (
                  <span className="bg-[#C8FF00] text-[#0B0D12] px-1.5 py-0.5 text-[10px] font-black leading-none rounded-[2px]">
                    {cartCount}
                  </span>
                )}
              </button>

              {/* Auth / User Button */}
              {currentUser ? (
                <div className="relative" ref={userDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen((v) => !v)}
                    className="neo-btn-sm h-9 px-2.5 sm:px-3 bg-[#141822] text-[#FAFAFA] flex items-center gap-1.5 text-xs font-extrabold font-space cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-[#00E5FF]" />
                    <span className="hidden sm:inline max-w-[90px] truncate uppercase">
                      {currentUser.name || 'USER'}
                    </span>
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-[#141822] border-[2.5px] border-[#FAFAFA] rounded-[2px] shadow-[6px_6px_0px_#000000] p-2 z-50 space-y-1">
                      <div className="px-2.5 py-2 border-b-2 border-[#FAFAFA]/15">
                        <div className="text-xs font-black text-[#FAFAFA] truncate uppercase font-space">
                          {currentUser.name}
                        </div>
                        <div className="text-[11px] text-[#9CA3AF] truncate">{currentUser.email}</div>
                      </div>
                      {onOpenAdminDashboard && currentUser.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            onOpenAdminDashboard();
                          }}
                          className="w-full px-2.5 py-2 text-left text-xs font-bold text-[#C8FF00] hover:bg-[#1A202E] flex items-center gap-2 cursor-pointer"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          <span>Admin Dashboard</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onOpenOrderLookup();
                        }}
                        className="w-full px-2.5 py-2 text-left text-xs font-bold text-[#FAFAFA] hover:bg-[#1A202E] cursor-pointer"
                      >
                        {t('topbar.track_order')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onLogout();
                        }}
                        className="w-full px-2.5 py-2 text-left text-xs font-bold text-rose-400 hover:bg-[#1A202E] flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="neo-btn-lime h-9 px-3 sm:px-4 text-xs font-black uppercase tracking-wider font-space flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 stroke-[2.75]" />
                  <span className="hidden sm:inline">{t('header.login') || 'LOGIN'}</span>
                </button>
              )}

              {/* Mobile Hamburger */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden neo-btn-sm w-9 h-9 bg-[#141822] text-[#FAFAFA] flex items-center justify-center cursor-pointer"
                aria-label="Toggle navigation"
              >
                {mobileMenuOpen ? <X className="w-4 h-4 text-[#C8FF00]" /> : <MenuIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0B0D12] border-t-[2.5px] border-[#FAFAFA] px-4 py-4 space-y-2 font-space">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full px-4 py-2.5 rounded-[2px] text-left text-xs font-black uppercase tracking-wider border-[2.5px] flex items-center justify-between cursor-pointer ${
                    active
                      ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12] shadow-[3px_3px_0px_#000000]'
                      : 'bg-[#141822] text-[#FAFAFA] border-[#FAFAFA]/30 hover:border-[#C8FF00]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="text-[10px] font-black px-1.5 py-0.5 bg-[#0B0D12] text-[#C8FF00] rounded-[2px]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenOrderLookup();
              }}
              className="w-full px-4 py-2.5 rounded-[2px] text-left text-xs font-black uppercase tracking-wider border-[2.5px] border-[#00E5FF] bg-[#141822] text-[#00E5FF] cursor-pointer"
            >
              {t('topbar.track_order')}
            </button>
          </div>
        )}
      </header>

      {/* Fixed Header Spacer */}
      <div className="h-16 sm:h-[72px] w-full" aria-hidden="true" />
    </>
  );
};
