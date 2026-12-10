import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Trash2, ShoppingBag, ArrowRight, ShieldCheck, Plus, Minus, Clock, RotateCcw } from 'lucide-react';
import { CartItem } from '../types';
import { BrandLogo } from './BrandLogo';
import { formatIdr, convertUsdToIdr, formatPriceByLanguage, ALL_PRODUCTS, FLASH_SALE_PRODUCTS } from '../data/products';
import { useExchangeRate, formatUsdt } from '../services/currencyService';
import {
  computeCartSignature,
  getPendingCheckoutDraft,
  clearPendingCheckoutDraft,
  getRemainingSecondsFromIso,
  PendingCheckoutDraft,
} from '../services/orderService';
import { useLanguage } from '../context/LanguageContext';
import { localizeProduct } from '../i18n/productTranslations';
import { Language } from '../i18n/translations';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
  currencyMode: 'USD' | 'IDR';
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  const { language, t } = useLanguage();
  const { rate: currentExchangeRate, rates } = useExchangeRate();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;
  const [savedDraft, setSavedDraft] = useState<PendingCheckoutDraft | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const draft = getPendingCheckoutDraft();
    const currentSig = computeCartSignature(items);
    if (draft && draft.cartSignature === currentSig) {
      setSavedDraft(draft);
    } else {
      setSavedDraft(null);
    }
  }, [isOpen, items]);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const totalIdr = items.reduce((sum, item) => {
    const catalogProduct =
      FLASH_SALE_PRODUCTS.find((p) => p.id === item.product.id) ||
      ALL_PRODUCTS.find((p) => p.id === item.product.id) ||
      item.product;
    const baseIdr =
      item.product.selectedTier?.price ??
      item.finalPriceIdr ??
      catalogProduct.priceIdr ??
      item.product.priceIdr ??
      convertUsdToIdr(item.finalPriceUsd);
    return sum + baseIdr * item.quantity;
  }, 0);

  return createPortal(
    <div className="fixed inset-0 z-[99999] overflow-hidden">
      <div
        className="drawer-overlay absolute inset-0 bg-[#171C2B]/42 backdrop-blur-[4px]"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10 h-full">
        <div className="drawer-panel w-screen max-w-md bg-[#F6F4EF] border-l border-[#E3DED5] shadow-[-16px_0_48px_-16px_rgba(23,28,43,0.22)] flex flex-col h-full">
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#E3DED5] flex items-center justify-between bg-white">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F6F4EF] border border-[#E3DED5] text-[#171C2B] flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[#171C2B] leading-tight">
                  {t('cart.title')}
                </h3>
                <p className="text-xs text-[#747782]">
                  {t('cart.selected_items', { count: items.length })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-[#E3DED5] bg-[#F6F4EF] text-[#747782] hover:text-[#171C2B] hover:border-[#CFC8BA] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3 slim-scrollbar">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-white border border-[#E3DED5] flex items-center justify-center text-[#747782]">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <h4 className="font-display text-base font-semibold text-[#171C2B]">
                  {t('cart.empty_title')}
                </h4>
                <p className="text-xs text-[#747782] max-w-xs leading-relaxed">
                  {t('cart.empty_desc')}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 h-10 px-5 rounded-xl bg-[#171C2B] hover:bg-[#232A3E] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  {t('cart.start_shopping')}
                </button>
              </div>
            ) : (
              items.map((item) => {
                const catalogProduct =
                  FLASH_SALE_PRODUCTS.find((p) => p.id === item.product.id) ||
                  ALL_PRODUCTS.find((p) => p.id === item.product.id) ||
                  item.product;
                const localizedProduct = localizeProduct(catalogProduct, language);
                const itemBaseIdr =
                  item.product.selectedTier?.price ??
                  item.finalPriceIdr ??
                  catalogProduct.priceIdr ??
                  item.product.priceIdr ??
                  convertUsdToIdr(item.finalPriceUsd);
                const itemUnitFormatted = formatPriceByLanguage(itemBaseIdr, language);
                const itemTotalFormatted = formatPriceByLanguage(itemBaseIdr * item.quantity, language);

                const itemKey = item.product.selectedTier
                  ? `${item.product.id}-${item.product.selectedTier.label}`
                  : item.product.id;

                return (
                  <div
                    key={itemKey}
                    className="p-4 rounded-2xl bg-white border border-[#E3DED5] flex items-center gap-3.5"
                  >
                    <BrandLogo
                      brand={item.product.brand}
                      size="sm"
                      imageUrl={catalogProduct.imageUrl}
                      className="rounded-xl border border-[#E3DED5]"
                    />

                    <div className="flex-1 min-w-0">
                      <h4 className="font-display text-sm font-semibold text-[#171C2B] truncate">
                        {localizedProduct.name}
                      </h4>
                      <span className="text-[11px] text-[#747782] block mt-0.5">
                        {item.product.selectedTier?.label || localizedProduct.durationBadge}
                      </span>

                      <div className="flex items-center justify-between mt-2.5 gap-2">
                        <div>
                          <span className="text-sm font-bold text-[#C94B50] tabular-nums block">
                            {itemTotalFormatted}
                          </span>
                          {item.quantity > 1 && (
                            <span className="text-[11px] text-[#747782] block tabular-nums">
                              {itemUnitFormatted} / item
                            </span>
                          )}
                        </div>

                        {/* Clean Quantity Stepper */}
                        <div className="inline-flex items-center border border-[#E3DED5] rounded-lg bg-[#F6F4EF] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center text-[#171C2B] hover:bg-[#E9E5DC] transition-colors cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold text-[#171C2B] tabular-nums bg-white h-7 flex items-center border-x border-[#E3DED5]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center text-[#171C2B] hover:bg-[#E9E5DC] transition-colors cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.product.id)}
                      className="text-[#747782] hover:text-[#C94B50] p-1.5 rounded-lg hover:bg-[#C94B50]/5 transition-colors cursor-pointer"
                      title={pick({ id: 'Hapus item', en: 'Remove item', zh: '删除商品', ms: 'Buang item' })}
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Summary */}
          {items.length > 0 && (
            <div className="p-5 border-t border-[#E3DED5] bg-white space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[#747782]">
                  <span>
                    {pick({
                      id: 'Subtotal',
                      en: 'Subtotal',
                      zh: '商品小计',
                      ms: 'Jumlah Kecil',
                    })}
                  </span>
                  <span className="font-semibold text-[#171C2B] tabular-nums">
                    {formatPriceByLanguage(totalIdr, language)}
                  </span>
                </div>

                {language !== 'id' && (
                  <div className="flex justify-between text-[#747782]">
                    <span>
                      {pick({
                        id: `Kurs ($1 = ${formatIdr(currentExchangeRate)})`,
                        en: `QRIS Rate ($1 ≈ ${formatIdr(currentExchangeRate)})`,
                        zh: `QRIS 汇率 (1 CNY ≈ ${formatIdr(Math.round(currentExchangeRate / (rates?.USD_CNY || 6.67)))})`,
                        ms: `Kadar QRIS (1 MYR ≈ ${formatIdr(Math.round(currentExchangeRate / (rates?.USD_MYR || 4.12)))})`,
                      })}
                    </span>
                    <span className="tabular-nums font-medium text-[#171C2B]">
                      {formatIdr(totalIdr)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-baseline pt-3 border-t border-[#E3DED5]">
                  <span className="text-sm font-semibold text-[#171C2B] font-display">
                    {pick({
                      id: 'Total Estimasi',
                      en: 'Estimated Total',
                      zh: '预计总额',
                      ms: 'Jumlah Anggaran',
                    })}
                  </span>
                  <span className="text-lg font-bold text-[#C94B50] tabular-nums">
                    {formatPriceByLanguage(totalIdr, language)}
                  </span>
                </div>
              </div>

              {/* Saved Unpaid Draft Reminder */}
              {savedDraft && (
                <div className="p-3.5 rounded-xl bg-[#F6F4EF] border border-[#E3DED5] space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#171C2B]">
                      <Clock className="w-3.5 h-3.5 text-[#C94B50]" />
                      {savedDraft.activeOrder
                        ? pick({
                            id: `Menunggu Bayar · #${savedDraft.activeOrder.orderNumber}`,
                            en: `Unpaid Order · #${savedDraft.activeOrder.orderNumber}`,
                            zh: `待支付订单 · #${savedDraft.activeOrder.orderNumber}`,
                            ms: `Belum Dibayar · #${savedDraft.activeOrder.orderNumber}`,
                          })
                        : pick({
                            id: 'Draf Checkout Tersimpan',
                            en: 'Saved Checkout Draft',
                            zh: '已保存结账草稿',
                            ms: 'Draf Pesanan Disimpan',
                          })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        clearPendingCheckoutDraft();
                        setSavedDraft(null);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#747782] hover:text-[#C94B50] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{pick({ id: 'Reset', en: 'Reset', zh: '重置', ms: 'Reset' })}</span>
                    </button>
                  </div>

                  {savedDraft.activeOrder ? (
                    <div className="text-[11px] text-[#747782] tabular-nums">
                      {savedDraft.activeOrder.paymentCurrency === 'USDT' && savedDraft.activeOrder.totalUsdt
                        ? `${formatUsdt(savedDraft.activeOrder.totalUsdt)} (USDT BEP20)`
                        : `${formatIdr(savedDraft.activeOrder.finalTotalIdr)} (QRIS)`}{' '}
                      · {Math.floor(getRemainingSecondsFromIso(savedDraft.activeOrder.expiresAt, 0) / 60)}m
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#747782] truncate">
                      {savedDraft.customerName || '-'} · {savedDraft.customerEmail || '-'}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-[#386B51] bg-[#4D896A]/10 border border-[#4D896A]/20 rounded-xl px-3 py-2.5">
                <ShieldCheck className="w-4 h-4 text-[#4D896A] shrink-0" />
                <span>
                  {pick({
                    id: 'Kredensial dikirim setelah pembayaran terverifikasi.',
                    en: 'Credentials are delivered once payment is verified.',
                    zh: '付款核验后即发送账号凭据。',
                    ms: 'Kredensial dihantar selepas pembayaran disahkan.',
                  })}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onProceedToCheckout();
                }}
                className="w-full h-12 rounded-xl bg-[#C94B50] hover:bg-[#B13B40] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 shadow-[0_1px_2px_rgba(201,75,80,0.2)]"
              >
                <span>
                  {savedDraft?.activeOrder
                    ? pick({
                        id: `Lanjutkan Pembayaran (#${savedDraft.activeOrder.orderNumber})`,
                        en: `Resume Payment (#${savedDraft.activeOrder.orderNumber})`,
                        zh: `继续支付 (#${savedDraft.activeOrder.orderNumber})`,
                        ms: `Teruskan Pembayaran (#${savedDraft.activeOrder.orderNumber})`,
                      })
                    : `${t('cart.checkout_btn')} · ${formatPriceByLanguage(totalIdr, language)}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
