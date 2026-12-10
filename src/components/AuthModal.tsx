import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon, Phone } from 'lucide-react';
import { User } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { ModalPortal } from './ModalPortal';
import { BrandMark } from './ui/BrandMark';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const { language, t } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (!isRegister) {
      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email: email.trim(), password }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.admin?.role === 'ADMIN') {
            if (data.token && typeof sessionStorage !== 'undefined') {
              sessionStorage.setItem('buybits_admin_session_token', data.token);
            }
            setIsLoading(false);
            onClose();
            window.location.assign('/admin');
            return;
          }
        }
      } catch {
        // Fallback to standard customer login below
      }
    }

    setTimeout(() => {
      const newUser: User = {
        id: `user-${Date.now()}`,
        name: name.trim() || (isRegister ? 'Pelanggan Baru' : email.split('@')[0] || 'Member BuyBits'),
        email: email.trim() || 'user@buybits.xyz',
        phone: phone.trim() || '',
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || email || 'BB')}`,
        isVerifiedBuyer: true,
      };

      onLoginSuccess(newUser);
      setIsLoading(false);
      onClose();
    }, 500);
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="modal-content bg-white sm:rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-[0_24px_60px_-16px_rgba(23,28,43,0.22)] border border-[#E3DED5] relative">
        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-lg bg-[#F6F4EF] border border-[#E3DED5] text-[#747782] hover:text-[#171C2B] hover:border-[#CFC8BA] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <BrandMark className="w-10 h-10 mb-4" />
          <h3 className="font-display text-xl font-bold text-[#171C2B] tracking-[-0.02em]">
            {isRegister ? t('auth.register_title') : t('auth.signin_title')}
          </h3>
          <p className="text-xs sm:text-sm text-[#747782] mt-1 leading-relaxed">
            {isRegister ? t('auth.register_subtitle') : t('auth.signin_subtitle')}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
                {t('auth.name_label')}
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#747782] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder={pick({ id: 'Nama lengkap', en: 'Full name', zh: '您的姓名', ms: 'Nama penuh' })}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 pl-9 pr-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] focus:ring-2 focus:ring-[#171C2B]/10 transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
              {t('auth.email_label')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#747782] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 pl-9 pr-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] focus:ring-2 focus:ring-[#171C2B]/10 transition-colors"
              />
            </div>
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
                {t('auth.phone_label')}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#747782] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  placeholder="0812xxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 pl-9 pr-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] focus:ring-2 focus:ring-[#171C2B]/10 transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
              {t('auth.password_label')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#747782] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder={pick({ id: 'Minimal 6 karakter', en: 'At least 6 characters', zh: '至少 6 位字符', ms: 'Minimum 6 aksara' })}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 pl-9 pr-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] focus:ring-2 focus:ring-[#171C2B]/10 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-xl bg-[#171C2B] hover:bg-[#232A3E] text-white text-sm font-semibold transition-colors duration-150 mt-2 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>{isRegister ? t('auth.register_btn') : t('auth.signin_btn')}</span>
            )}
          </button>
        </form>

        {/* Toggle */}
        <div className="text-center mt-5 pt-4 border-t border-[#E3DED5] text-xs text-[#747782]">
          <button
            type="button"
            onClick={() => setIsRegister((prev) => !prev)}
            className="font-medium text-[#C94B50] hover:text-[#B13B40] hover:underline cursor-pointer"
          >
            {isRegister ? t('auth.have_account') : t('auth.no_account')}
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
