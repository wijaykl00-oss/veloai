import React, { useState, useEffect, useCallback } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  XCircle,
  Lock,
  Landmark,
  User as UserIcon,
  Mail,
  Link2,
  Wallet,
  Send,
  LogIn,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Percent,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
} from 'lucide-react';
import { ResellerApplication, User } from '../types';
import {
  fetchMyResellerApplications,
  submitResellerApplication,
} from '../services/authService';
import { isApprovedResellerAccount } from '../utils/resellerPricing';
import { Reveal } from './ui/Reveal';

interface ResellerPageProps {
  currentUser: User | null;
  onOpenAuthModal: () => void;
  onUserUpdated: (user: User) => void;
  onExploreCatalog: () => void;
}

export const ResellerPage: React.FC<ResellerPageProps> = ({
  currentUser,
  onOpenAuthModal,
  onUserUpdated,
  onExploreCatalog,
}) => {
  const [nama, setNama] = useState(currentUser?.name || '');
  const [namaBankEwallet, setNamaBankEwallet] = useState('');
  const [namaRekening, setNamaRekening] = useState('');
  const [alamatUsdtBep20, setAlamatUsdtBep20] = useState('');
  const [urlSosmed, setUrlSosmed] = useState('');

  const [applications, setApplications] = useState<ResellerApplication[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<ResellerApplication | null>(null);
  const [copiedTicket, setCopiedTicket] = useState<string | null>(null);

  const isApprovedReseller = isApprovedResellerAccount(currentUser);
  const hasPendingApplication = applications.some((a) => a.status === 'pending');

  useEffect(() => {
    if (currentUser?.name && !nama) {
      setNama(currentUser.name);
    }
  }, [currentUser?.name]);

  const loadMyApplications = useCallback(async () => {
    if (!currentUser) {
      setApplications([]);
      return;
    }
    setIsLoadingHistory(true);
    try {
      const result = await fetchMyResellerApplications();
      setApplications(result.applications);
      if (result.user) {
        onUserUpdated(result.user);
      }
    } catch {
      // keep existing UI state on transient error
    } finally {
      setIsLoadingHistory(false);
    }
  }, [currentUser?.id, onUserUpdated]);

  useEffect(() => {
    loadMyApplications();
  }, [loadMyApplications]);

  const handleCopyTicket = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedTicket(code);
    setTimeout(() => setCopiedTicket(null), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuthModal();
      return;
    }

    setFormError(null);
    setIsSubmitting(true);
    try {
      const created = await submitResellerApplication({
        nama: nama.trim(),
        nama_bank_ewallet: namaBankEwallet.trim(),
        nama_rekening: namaRekening.trim(),
        alamat_usdt_bep20: alamatUsdtBep20.trim() || undefined,
        url_sosmed: urlSosmed.trim(),
      });
      setSubmittedTicket(created);
      setNamaBankEwallet('');
      setNamaRekening('');
      setAlamatUsdtBep20('');
      setUrlSosmed('');
      await loadMyApplications();
    } catch (err: any) {
      setFormError(err?.message || 'Gagal mengirim pengajuan reseller. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStatusBadge = (status: ResellerApplication['status']) => {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Disetujui</span>
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3.5 h-3.5" />
          <span>Ditolak</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3.5 h-3.5" />
        <span>Menunggu ACC Admin</span>
      </span>
    );
  };

  return (
    <div className="min-h-[82vh] bg-[#F5F4F0] paper-bg py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Page Header Banner */}
        <Reveal immediate durationMs={520}>
          <div className="rounded-2xl bg-[#18181B] text-white p-6 sm:p-8 border border-white/10 shadow-[0_14px_34px_-16px_rgba(24,24,27,0.5)] relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
              <div className="space-y-2.5 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5484D]/15 border border-[#E5484D]/35 text-[#FF8A8E] text-[11px] font-bold uppercase tracking-wider font-space">
                  <Award className="w-3.5 h-3.5" />
                  <span>Program Kemitraan Resmi BuyBitsOfficial</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight font-display">
                  Program Reseller &amp; Diskon Otomatis{' '}
                  <span className="text-[#E5484D]">20%</span>
                </h1>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  Daftar menjadi reseller resmi buybitsofficial dan nikmati potongan harga otomatis{' '}
                  <strong className="text-white">20%</strong> untuk seluruh produk dengan harga dasar di
                  atas <strong className="text-white">Rp 50.000</strong> setelah akun Anda di-ACC admin.
                </p>
              </div>

              {isApprovedReseller && (
                <div className="shrink-0 bg-emerald-500/15 border border-emerald-400/30 rounded-2xl p-4 sm:p-5 text-left md:text-right space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-emerald-300 text-xs font-bold uppercase tracking-wider font-space">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Reseller Aktif</span>
                  </div>
                  <p className="text-xs text-zinc-200 max-w-[240px]">
                    Diskon 20% otomatis aktif di katalog, detail produk, keranjang, dan checkout.
                  </p>
                  <button
                    type="button"
                    onClick={onExploreCatalog}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer font-space"
                  >
                    <span>Belanja Harga Reseller</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </Reveal>

        {/* Auth Required Gate */}
        {!currentUser ? (
          <Reveal immediate delayMs={60} durationMs={520}>
            <div className="bg-white rounded-2xl border border-[#E4E4E7] p-8 sm:p-10 text-center max-w-xl mx-auto shadow-[0_6px_24px_-12px_rgba(24,24,27,0.12)] space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#E5484D]/10 border border-[#E5484D]/25 text-[#E5484D] flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-extrabold text-[#18181B] font-display">
                  Login Diperlukan untuk Mendaftar Reseller
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  Pengajuan reseller dan aktivasi diskon otomatis 20% terikat langsung ke akun Anda.
                  Silakan masuk atau buat akun terlebih dahulu untuk mengisi formulir pendaftaran.
                </p>
              </div>
              <button
                type="button"
                id="btn-reseller-login-gate"
                onClick={onOpenAuthModal}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#E5484D] hover:bg-[#d13b40] text-white text-xs sm:text-sm font-bold tracking-wide transition-colors cursor-pointer font-space shadow-xs"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk / Daftar Akun Sekarang</span>
              </button>
            </div>
          </Reveal>
        ) : (
          /* 2-COLUMN DESKTOP LAYOUT */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: DATA PENDAFTARAN RESELLER */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-[0_6px_24px_-14px_rgba(24,24,27,0.1)] p-6 sm:p-7 space-y-5">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E4E4E7]">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5484D] font-space">
                      Formulir Mitra Resmi
                    </span>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#18181B] font-display mt-0.5">
                      DATA PENDAFTARAN RESELLER
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 border border-zinc-200 text-[11px] font-semibold text-zinc-700 font-space">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#E5484D]" />
                    <span>Terverifikasi Akun</span>
                  </span>
                </div>

                {/* Green Success Alert After Submit */}
                {submittedTicket && (
                  <div
                    id="reseller-submit-success"
                    className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="space-y-1 flex-1 min-w-0">
                        <p className="text-sm font-bold text-emerald-900">
                          Pendaftaran Reseller Berhasil Dikirim!
                        </p>
                        <p className="text-xs text-emerald-800 leading-relaxed">
                          Pengajuan Anda telah tercatat dengan status{' '}
                          <span className="font-bold">Menunggu ACC Admin</span>. Simpan kode tiket di
                          bawah ini untuk konfirmasi jika diperlukan.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-emerald-200 rounded-lg px-3.5 py-2.5">
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                          Kode Tiket Pendaftaran
                        </span>
                        <span className="text-base font-mono font-extrabold text-[#18181B] tracking-wide">
                          {submittedTicket.ticket_code}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3" />
                          <span>Menunggu ACC Admin</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyTicket(submittedTicket.ticket_code)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          {copiedTicket === submittedTicket.ticket_code ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Disalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Active Reseller Info Banner */}
                {isApprovedReseller && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-900 space-y-1">
                      <p className="font-bold text-sm">Akun Anda Sudah Berstatus Reseller Aktif</p>
                      <p className="leading-relaxed">
                        Semua produk dengan harga dasar di atas Rp 50.000 otomatis mendapatkan potongan
                        harga 20% saat Anda login menggunakan akun{' '}
                        <span className="font-mono font-bold">{currentUser.email}</span>.
                      </p>
                    </div>
                  </div>
                )}

                {/* Form Error Alert */}
                {formError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-xs font-medium text-rose-800">
                    <AlertCircle className="w-4 h-4 text-[#E5484D] shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Nama & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#18181B] mb-1.5">
                        Nama Lengkap <span className="text-[#E5484D]">*</span>
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          minLength={2}
                          disabled={isApprovedReseller || hasPendingApplication}
                          value={nama}
                          onChange={(e) => setNama(e.target.value)}
                          placeholder="Nama lengkap Anda"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-[#E4E4E7] rounded-xl text-[#18181B] placeholder-zinc-400 focus:outline-hidden focus:border-[#18181B] disabled:bg-zinc-100 disabled:text-zinc-500 transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#18181B] mb-1.5">
                        Email Akun <span className="text-zinc-400 font-normal">(Otomatis)</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          readOnly
                          value={currentUser.email}
                          className="w-full pl-10 pr-9 py-2.5 text-sm bg-zinc-50 border border-[#E4E4E7] rounded-xl text-zinc-700 font-medium cursor-not-allowed focus:outline-hidden"
                        />
                        <Lock className="w-3.5 h-3.5 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>
                  </div>

                  {/* Box Rekening Pencairan */}
                  <div className="rounded-xl bg-[#FAF9F6] border border-[#E4E4E7] p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#18181B] text-white flex items-center justify-center">
                        <Landmark className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#18181B] font-space">
                          Rekening Pencairan
                        </h3>
                        <p className="text-[11px] text-zinc-500">
                          Digunakan untuk pencairan komisi / refund transaksi reseller
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-[#18181B] mb-1.5">
                          Nama Bank / E-Wallet <span className="text-[#E5484D]">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          disabled={isApprovedReseller || hasPendingApplication}
                          value={namaBankEwallet}
                          onChange={(e) => setNamaBankEwallet(e.target.value)}
                          placeholder="Contoh: BCA / Mandiri / DANA / GoPay"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E4E7] rounded-xl text-[#18181B] placeholder-zinc-400 focus:outline-hidden focus:border-[#18181B] disabled:bg-zinc-100 disabled:text-zinc-500 transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#18181B] mb-1.5">
                          Nama Rekening &amp; No. Rek <span className="text-[#E5484D]">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          disabled={isApprovedReseller || hasPendingApplication}
                          value={namaRekening}
                          onChange={(e) => setNamaRekening(e.target.value)}
                          placeholder="Contoh: Budi Santoso - 1234567890"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E4E7] rounded-xl text-[#18181B] placeholder-zinc-400 focus:outline-hidden focus:border-[#18181B] disabled:bg-zinc-100 disabled:text-zinc-500 transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#18181B] mb-1.5">
                        Alamat USDT BNB BEP-20{' '}
                        <span className="text-zinc-400 font-normal">(Opsional)</span>
                      </label>
                      <div className="relative">
                        <Wallet className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          disabled={isApprovedReseller || hasPendingApplication}
                          value={alamatUsdtBep20}
                          onChange={(e) => setAlamatUsdtBep20(e.target.value)}
                          placeholder="0x... (Wallet BEP-20 / BNB Smart Chain)"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-white border border-[#E4E4E7] rounded-xl text-[#18181B] placeholder-zinc-400 focus:outline-hidden focus:border-[#18181B] disabled:bg-zinc-100 disabled:text-zinc-500 transition-colors"
                        />
                      </div>
                    </div>
                  </div>

                  {/* URL Sosmed */}
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1.5">
                      URL Sosmed / Toko Online / Channel <span className="text-[#E5484D]">*</span>
                    </label>
                    <div className="relative">
                      <Link2 className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        minLength={4}
                        disabled={isApprovedReseller || hasPendingApplication}
                        value={urlSosmed}
                        onChange={(e) => setUrlSosmed(e.target.value)}
                        placeholder="https://instagram.com/tokokamu atau https://t.me/channelkamu"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-[#E4E4E7] rounded-xl text-[#18181B] placeholder-zinc-400 focus:outline-hidden focus:border-[#18181B] disabled:bg-zinc-100 disabled:text-zinc-500 transition-colors"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    id="btn-submit-reseller-application"
                    disabled={isSubmitting || isApprovedReseller || hasPendingApplication}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#E5484D] hover:bg-[#d13b40] disabled:bg-zinc-300 disabled:text-zinc-600 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-2 font-space shadow-xs"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Mengirim Pendaftaran...</span>
                      </>
                    ) : isApprovedReseller ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Akun Sudah Aktif Sebagai Reseller</span>
                      </>
                    ) : hasPendingApplication ? (
                      <>
                        <Clock className="w-4 h-4" />
                        <span>Pengajuan Sedang Menunggu ACC Admin</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Ajukan Pendaftaran Reseller</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>

            {/* RIGHT COLUMN: KEUNTUNGAN & STATUS PENGAJUAN */}
            <div className="lg:col-span-5 space-y-5">
              {/* Card 1: KEUNTUNGAN & PROSES ACC */}
              <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-[0_6px_24px_-14px_rgba(24,24,27,0.1)] p-6 space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#E4E4E7]">
                  <div className="w-9 h-9 rounded-xl bg-[#E5484D]/10 text-[#E5484D] flex items-center justify-center">
                    <Percent className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#18181B] font-display">
                      KEUNTUNGAN &amp; PROSES ACC
                    </h3>
                    <p className="text-[11px] text-zinc-500">Benefit eksklusif mitra reseller</p>
                  </div>
                </div>

                <ul className="space-y-3 text-xs text-zinc-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#18181B]">Diskon Otomatis 20%</strong> berlaku untuk
                      semua produk dengan harga dasar{' '}
                      <strong className="text-[#E5484D]">di atas Rp 50.000</strong> setelah akun
                      disetujui (ACC) oleh admin.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#18181B]">Harga Transparan &amp; Otomatis:</strong>{' '}
                      Potongan harga langsung muncul di katalog, halaman detail, keranjang, hingga
                      invoice QRIS &amp; USDT BEP-20.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#18181B]">Pencairan Komisi Fleksibel:</strong> Mendukung
                      Bank Lokal Indonesia, E-Wallet (DANA/GoPay/OVO), serta Crypto USDT BNB BEP-20.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#18181B]">Proses ACC Cepat:</strong> Tim admin meninjau
                      pengajuan Anda dan mengaktifkan role reseller langsung ke akun terdaftar.
                    </span>
                  </li>
                </ul>

                <div className="pt-3 border-t border-[#E4E4E7] flex items-center justify-between gap-3">
                  <div className="text-[11px] text-zinc-500">
                    Butuh percepatan ACC atau konsultasi?
                  </div>
                  <a
                    href="https://t.me/buybitsofficial"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-white text-[11px] font-bold transition-colors shrink-0 font-space"
                  >
                    <Send className="w-3 h-3" />
                    <span>CS Telegram</span>
                  </a>
                </div>
              </div>

              {/* Card 2: STATUS PENGAJUAN / RIWAYAT PENDAFTARAN KAMU */}
              <div className="bg-white rounded-2xl border border-[#E4E4E7] shadow-[0_6px_24px_-14px_rgba(24,24,27,0.1)] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E4E7]">
                  <div>
                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#18181B] font-display">
                      STATUS PENGAJUAN KAMU
                    </h3>
                    <p className="text-[11px] text-zinc-500">
                      Riwayat pendaftaran akun {currentUser.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadMyApplications}
                    disabled={isLoadingHistory}
                    className="p-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors cursor-pointer"
                    title="Muat ulang status"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {isLoadingHistory && applications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-zinc-500">
                    Memuat riwayat pengajuan...
                  </div>
                ) : applications.length === 0 ? (
                  <div className="rounded-xl bg-zinc-50 border border-dashed border-zinc-300 p-5 text-center space-y-1.5">
                    <p className="text-xs font-bold text-[#18181B]">Belum Ada Riwayat Pendaftaran</p>
                    <p className="text-[11px] text-zinc-500">
                      Isi formulir di sebelah kiri untuk mengajukan diri sebagai Reseller resmi.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {applications.map((appItem) => (
                      <div
                        key={appItem.id}
                        className="rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#18181B] bg-white px-2.5 py-1 rounded-md border border-[#E4E4E7]">
                            {appItem.ticket_code}
                          </span>
                          {renderStatusBadge(appItem.status)}
                        </div>

                        <div className="grid grid-cols-1 gap-1 text-[11px] text-zinc-600">
                          <div>
                            <span className="font-semibold text-[#18181B]">Nama:</span> {appItem.nama}
                          </div>
                          <div>
                            <span className="font-semibold text-[#18181B]">Rekening:</span>{' '}
                            {appItem.nama_bank_ewallet} — {appItem.nama_rekening}
                          </div>
                          {appItem.alamat_usdt_bep20 && (
                            <div className="truncate">
                              <span className="font-semibold text-[#18181B]">USDT BEP-20:</span>{' '}
                              <span className="font-mono">{appItem.alamat_usdt_bep20}</span>
                            </div>
                          )}
                          <div className="truncate">
                            <span className="font-semibold text-[#18181B]">Sosmed:</span>{' '}
                            {appItem.url_sosmed}
                          </div>
                          {appItem.admin_note && appItem.status === 'rejected' && (
                            <div className="mt-1 p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                              <span className="font-bold">Catatan Admin:</span> {appItem.admin_note}
                            </div>
                          )}
                        </div>

                        <div className="text-[10px] text-zinc-400 font-mono pt-1.5 border-t border-[#E4E4E7]/80">
                          Diajukan:{' '}
                          {new Date(appItem.created_at).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
