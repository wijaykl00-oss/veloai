import React, { useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Order } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { ModalPortal } from './ModalPortal';

interface OrderSuccessModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  order,
  isOpen,
  onClose,
}) => {
  const { language, t } = useLanguage();
  const isPaid = order?.status === 'PAID';

  useEffect(() => {
    if (isOpen && order && isPaid) {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (err) {
        // Safe fallback
      }
    }
  }, [isOpen, order, isPaid]);

  if (!isOpen || !order) return null;

  const whatsappUrl = `https://wa.me/6285124935573?text=${encodeURIComponent(
    isPaid
      ? {
          id: `Halo Admin, saya sudah membayar pesanan #${order.orderNumber}. Mau ambil akun saya.`,
          en: `Hello Admin, I have paid for order #${order.orderNumber}. I would like to receive my account.`,
          zh: `您好管理员，我已完成订单 #${order.orderNumber} 的付款，请发送我的账号。`,
          ms: `Helo Admin, saya telah membayar pesanan #${order.orderNumber}. Saya ingin menerima akaun saya.`,
        }[language]
      : {
          id: `Halo Admin, saya sudah mengirim bukti transfer untuk pesanan #${order.orderNumber} (status PENDING). Mohon bantu verifikasi ya.`,
          en: `Hello Admin, I have uploaded transfer proof for order #${order.orderNumber} (status PENDING). Please help verify it.`,
          zh: `您好管理员，我已上传订单 #${order.orderNumber} 的付款凭证（状态 PENDING），请协助核验。`,
          ms: `Helo Admin, saya telah memuat naik bukti bayaran untuk pesanan #${order.orderNumber} (status PENDING). Mohon sahkan.`,
        }[language]
  )}`;

  const pendingCopy = {
    badge: {
      id: 'Menunggu Verifikasi Admin (PENDING)',
      en: 'Awaiting Admin Verification (PENDING)',
      zh: '等待管理员核验 (PENDING)',
      ms: 'Menunggu Pengesahan Admin (PENDING)',
    }[language],
    title: {
      id: 'Bukti Pembayaran Terkirim!',
      en: 'Payment Proof Submitted!',
      zh: '付款凭证已提交！',
      ms: 'Bukti Pembayaran Dihantar!',
    }[language],
    boxTitle: {
      id: 'Sedang Diperiksa Admin',
      en: 'Under Admin Review',
      zh: '管理员审核中',
      ms: 'Sedang Disemak Admin',
    }[language],
    boxDesc: {
      id: 'Bukti transfer Anda telah diterima sistem dengan status PENDING. Admin akan memeriksa mutasi rekening terlebih dahulu sebelum akun/kredensial dikirimkan. Cek status terbaru kapan saja di menu Lacak Pesanan.',
      en: 'Your payment proof has been received with status PENDING. Our admin will verify the bank transfer before releasing your account credentials. You can check your latest status anytime in Track Order.',
      zh: '您的付款凭证已提交（当前状态：PENDING）。管理员核实到账后将为您开通/发送账号凭据。您可以随时在“查询订单”中查看最新状态。',
      ms: 'Bukti pembayaran anda telah diterima dengan status PENDING. Admin akan menyemak mutasi terlebih dahulu sebelum akaun dihantar. Semak status di menu Jejak Pesanan.',
    }[language],
    waBtn: {
      id: 'Konfirmasi ke Admin WhatsApp',
      en: 'Notify Admin via WhatsApp',
      zh: '联系 WhatsApp 客服确认',
      ms: 'Maklumkan Admin WhatsApp',
    }[language],
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="modal-content bg-[#FFFDF8] rounded-2xl max-w-xl w-full p-5 sm:p-7 border-2 border-[#171717] shadow-[6px_6px_0px_#171717] relative">
        {/* Top Success / Pending Header */}
        <div className="text-center pb-4 border-b-2 border-[#171717]">
          <div
            className={`w-14 h-14 rounded-xl border-2 border-[#171717] flex items-center justify-center mx-auto mb-3 shadow-[3px_3px_0px_#171717] ${
              isPaid ? 'bg-[#83B88A]/30 text-[#1F6B35]' : 'bg-[#F28C28]/20 text-[#D9690B]'
            }`}
          >
            {isPaid ? <CheckCircle2 className="w-8 h-8" /> : <Clock className="w-8 h-8" />}
          </div>
          <span
            className={`text-[10px] font-black border-2 border-[#171717] px-3 py-0.5 rounded-full uppercase tracking-wider font-space ${
              isPaid ? 'text-[#1F6B35] bg-[#83B88A]/35' : 'text-[#171717] bg-[#F28C28]/25'
            }`}
          >
            {isPaid ? t('order_success.paid_badge') : pendingCopy.badge}
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-[#101321] uppercase tracking-tight font-display mt-2">
            {isPaid ? t('order_success.title') : pendingCopy.title}
          </h3>
          <p className="text-xs text-neutral-600 mt-1">
            No. Invoice:{' '}
            <span className="font-bold text-[#090D16] font-mono bg-white px-2 py-0.5 border border-[#090D16] rounded-md">
              #{order.orderNumber}
            </span>{' '}
            • {order.createdAt}
          </p>
        </div>

        {/* Action Section */}
        <div
          className={`my-5 p-6 rounded-xl border-2 border-[#090D16] text-center flex flex-col items-center shadow-[4px_4px_0px_#090D16] ${
            isPaid ? 'bg-emerald-50' : 'bg-amber-50'
          }`}
        >
          <div
            className={`w-14 h-14 rounded-xl border-2 border-[#090D16] text-white flex items-center justify-center shadow-[3px_3px_0px_#090D16] mb-3 ${
              isPaid ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          >
            {isPaid ? <MessageCircle className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
          </div>
          <h4 className="text-base sm:text-lg font-black text-[#090D16] uppercase font-display mb-2">
            {isPaid ? t('order_success.claim_title') : pendingCopy.boxTitle}
          </h4>
          <p className="text-xs text-neutral-700 mb-4 max-w-md font-medium">
            {isPaid ? t('order_success.claim_desc') : pendingCopy.boxDesc}
          </p>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs uppercase tracking-wider border-2 border-[#090D16] shadow-[4px_4px_0px_#090D16] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#090D16] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer font-space"
          >
            <MessageCircle className="w-4 h-4 fill-white/20" />
            <span>{isPaid ? t('order_success.claim_btn') : pendingCopy.waBtn}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Bottom Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full px-5 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black uppercase tracking-wider border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#090D16] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer text-center font-space"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>{isPaid ? t('order_success.claim_btn') : pendingCopy.waBtn}</span>
          </a>

          <button
            onClick={onClose}
            className="w-full px-5 py-3.5 rounded-xl bg-[#090D16] hover:bg-neutral-800 text-white text-xs font-black uppercase tracking-wider border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#090D16] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all cursor-pointer text-center font-space"
          >
            {{ id: 'Selesai & Simpan', en: 'Done & Close', zh: '完成并关闭', ms: 'Selesai & Tutup' }[language]}
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
