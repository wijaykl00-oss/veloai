import React, { useState } from 'react';
import { X, ShieldCheck, Mail, Lock, User as UserIcon, Phone, Sparkles, AlertCircle } from 'lucide-react';
import { User } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { ModalPortal } from './ModalPortal';
import { loginCustomerAccount, registerCustomerAccount } from '../services/authService';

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
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAuthError(null);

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

    try {
      const result = isRegister
        ? await registerCustomerAccount({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim() || undefined,
            password,
          })
        : await loginCustomerAccount({
            email: email.trim().toLowerCase(),
            password,
          });

      onLoginSuccess(result.user);
      setPassword('');
      setAuthError(null);
      onClose();
    } catch (err: any) {
      setAuthError(err?.message || 'Autentikasi gagal. Silakan periksa kembali data Anda.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="modal-content bg-[#FFFDF8] rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-[6px_6px_0px_#171717] border-2 border-[#171717] relative font-space">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 bg-[#F5F0E6] border-2 border-[#171717] shadow-[2px_2px_0px_#171717] text-[#171717] hover:bg-[#D9252A] hover:text-white p-1.5 rounded-lg transition-colors duration-150 cursor-pointer active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <X className="w-5 h-5 stroke-[2.5]" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#F28C28] border-2 border-[#171717] text-white flex items-center justify-center mx-auto mb-3 shadow-[3px_3px_0px_#171717]">
            <ShieldCheck className="w-6 h-6 stroke-[2.5]" />
          </div>
          <h3 className="text-xl font-black text-[#101321] uppercase tracking-tight font-display">
            {isRegister ? t('auth.register_title') : t('auth.signin_title')}
          </h3>
          <p className="text-xs text-[#171717]/75 mt-1 max-w-xs mx-auto font-medium">
            {isRegister ? t('auth.register_subtitle') : t('auth.signin_subtitle')}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {isRegister && (
            <div>
              <label className="block text-[11px] font-black text-[#090D16] uppercase mb-1">
                {t('auth.name_label')}
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="Contoh: Rian Pratama"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border-2 border-[#090D16] rounded-xl text-[#090D16] font-bold placeholder-neutral-400 focus:outline-hidden shadow-[2px_2px_0px_#090D16]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-black text-[#090D16] uppercase mb-1">
              {t('auth.email_label')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
              <input
                type="email"
                required
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border-2 border-[#090D16] rounded-xl text-[#090D16] font-bold placeholder-neutral-400 focus:outline-hidden shadow-[2px_2px_0px_#090D16]"
              />
            </div>
          </div>

          {isRegister && (
            <div>
              <label className="block text-[11px] font-black text-[#090D16] uppercase mb-1">
                {t('auth.phone_label')}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
                <input
                  type="tel"
                  placeholder="0812xxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border-2 border-[#090D16] rounded-xl text-[#090D16] font-bold placeholder-neutral-400 focus:outline-hidden shadow-[2px_2px_0px_#090D16]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-black text-[#090D16] uppercase mb-1">
              {t('auth.password_label')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
              <input
                type="password"
                required
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border-2 border-[#090D16] rounded-xl text-[#090D16] font-bold placeholder-neutral-400 focus:outline-hidden shadow-[2px_2px_0px_#090D16]"
              />
            </div>
          </div>

          {authError && (
            <div className="p-2.5 rounded-xl bg-red-50 border-2 border-[#D9252A] text-[#991B1B] text-[11px] font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D9252A]" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-[#F28C28] hover:bg-[#DF7918] text-white text-xs font-black uppercase tracking-wider transition-colors duration-150 mt-4 border-2 border-[#171717] shadow-[4px_4px_0px_#171717] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#FFFDF8]" />
                <span>{isRegister ? t('auth.register_btn') : t('auth.signin_btn')}</span>
              </>
            )}
          </button>
        </form>

        {/* Switch between Login and Register */}
        <div className="text-center mt-5 pt-4 border-t-2 border-[#171717] text-xs text-neutral-700">
          {isRegister ? (
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setIsRegister(false);
              }}
              className="font-black text-[#D9252A] hover:underline cursor-pointer uppercase font-space"
            >
              {t('auth.have_account')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setIsRegister(true);
              }}
              className="font-black text-[#D9252A] hover:underline cursor-pointer uppercase font-space"
            >
              {t('auth.no_account')}
            </button>
          )}
        </div>
      </div>
    </ModalPortal>
  );
};
