import React from 'react';
import { CheckCircle2, Clock, ExternalLink, MessageCircle, X } from 'lucide-react';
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
      id: 'Bukti Pembayaran Terkirim',
      en: 'Payment Proof Submitted',
      zh: '付款凭证已提交',
      ms: 'Bukti Pembayaran Dihantar',
    }[language],
    boxTitle: {
      id: 'Sedang Diperiksa Admin',
      en: 'Under Admin Review',
      zh: '管理员审核中',
      ms: 'Sedang Disemak Admin',
    }[language],
    boxDesc: {
      id: 'Bukti transfer Anda telah diterima dengan status PENDING. Admin akan memverifikasi mutasi terlebih dahulu sebelum kredensial dikirimkan. Anda dapat memantau status terbaru kapan saja melalui Lacak Pesanan.',
      en: 'Your payment proof has been received with status PENDING. Our admin will verify your transfer before releasing account credentials. Track status updates anytime via Track Order.',
      zh: '您的付款凭证已提交（状态 PENDING）。管理员核实到账后将为您发送账号凭据，您可随时通过“订单查询”查看最新状态。',
      ms: 'Bukti pembayaran anda telah diterima dengan status PENDING. Admin akan menyemak transaksi sebelum kredensial dihantar. Semak status terkini melalui Jejak Pesanan.',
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
      <div className="modal-content bg-white sm:rounded-2xl max-w-lg w-full p-6 sm:p-7 border border-[#E3DED5] shadow-[0_24px_60px_-16px_rgba(23,28,43,0.22)] relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-lg bg-[#F6F4EF] border border-[#E3DED5] text-[#747782] hover:text-[#171C2B] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Status Header */}
        <div className="text-center pb-5 border-b border-[#E3DED5]">
          <div
            className={`w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto mb-3 ${
              isPaid
                ? 'bg-[#4D896A]/10 border-[#4D896A]/25 text-[#4D896A]'
                : 'bg-[#F6F4EF] border-[#E3DED5] text-[#171C2B]'
            }`}
          >
            {isPaid ? <CheckCircle2 className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
          </div>

          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium ${
              isPaid
                ? 'text-[#386B51] bg-[#4D896A]/10'
                : 'text-[#171C2B] bg-[#E9E5DC]'
            }`}
          >
            {isPaid ? t('order_success.paid_badge') : pendingCopy.badge}
          </span>

          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#171C2B] tracking-[-0.02em] mt-2.5">
            {isPaid ? t('order_success.title') : pendingCopy.title}
          </h3>

          <p className="text-xs text-[#747782] mt-1.5">
            Invoice:{' '}
            <span className="font-semibold text-[#171C2B] font-mono bg-[#F6F4EF] px-2 py-0.5 border border-[#E3DED5] rounded-md">
              #{order.orderNumber}
            </span>{' '}
            · {order.createdAt}
          </p>
        </div>

        {/* Status Info Card */}
        <div className="my-5 p-5 rounded-xl bg-[#F6F4EF]/70 border border-[#E3DED5] text-center space-y-2">
          <h4 className="font-display text-base font-semibold text-[#171C2B]">
            {isPaid ? t('order_success.claim_title') : pendingCopy.boxTitle}
          </h4>
          <p className="text-xs sm:text-sm text-[#747782] leading-relaxed">
            {isPaid ? t('order_success.claim_desc') : pendingCopy.boxDesc}
          </p>
        </div>

        {/* Bottom Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="h-11 px-4 rounded-xl bg-[#4D896A] hover:bg-[#3F7458] text-white text-xs sm:text-sm font-medium transition-colors flex items-center justify-center gap-2 text-center"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">{isPaid ? t('order_success.claim_btn') : pendingCopy.waBtn}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-xl bg-[#171C2B] hover:bg-[#232A3E] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            {{ id: 'Selesai & Tutup', en: 'Done & Close', zh: '完成并关闭', ms: 'Selesai & Tutup' }[language]}
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
