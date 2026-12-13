import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Trash2, ShoppingBag, ArrowRight, ShieldCheck, Plus, Minus, Clock, RotateCcw } from 'lucide-react';
import { CartItem } from '../types';
import { BrandLogo } from './BrandLogo';
import { formatUsd, formatIdr, formatUsdAsIdr, convertUsdToIdr, convertIdrToUsd, formatPriceByLanguage, ALL_PRODUCTS, FLASH_SALE_PRODUCTS } from '../data/products';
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
import { calculateResellerPriceIdr, resolveResellerDisplayPricing } from '../utils/resellerPricing';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
  currencyMode: 'USD' | 'IDR';
  isApprovedReseller?: boolean;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  currencyMode,
  isApprovedReseller = false,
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

  let normalSubtotalIdr = 0;
  let resellerSavingsIdr = 0;
  const totalIdr = items.reduce((sum, item) => {
    const catalogProduct =
      FLASH_SALE_PRODUCTS.find((p) => p.id === item.product.id) ||
      ALL_PRODUCTS.find((p) => p.id === item.product.id) ||
      item.product;
    const normalUnitIdr =
      item.product.selectedTier?.price ??
      catalogProduct.priceIdr ??
      item.product.priceIdr ??
      convertUsdToIdr(item.finalPriceUsd);
    const pricing = calculateResellerPriceIdr(normalUnitIdr, isApprovedReseller);
    normalSubtotalIdr += normalUnitIdr * item.quantity;
    resellerSavingsIdr += pricing.discountAmountIdr * item.quantity;
    return sum + pricing.finalPriceIdr * item.quantity;
  }, 0);
  const totalUsd = convertIdrToUsd(totalIdr);

  return createPortal(
    <div className="fixed inset-0 z-[99999] overflow-hidden animate-in fade-in duration-200">
      <div
        className="absolute inset-0 bg-black/60 transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10 h-full">
        <div className="w-screen max-w-md bg-[#F5F0E6] border-l-2 border-[#171717] shadow-[-6px_0px_0px_#171717] flex flex-col h-full">
          {/* Cart Header */}
          <div className="p-5 border-b-2 border-[#171717] flex items-center justify-between bg-[#D9252A]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#FFFDF8] text-[#D9252A] border-2 border-[#171717] shadow-[2px_2px_0px_#171717] flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-black text-[#FFFDF8] uppercase tracking-tight font-display">
                  {t('cart.title')}
                </h3>
                <p className="text-[11px] text-[#FFFDF8]/85 font-bold">
                  {t('cart.selected_items', { count: items.length })}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg border-2 border-[#171717] bg-[#FFFDF8] text-[#171717] hover:bg-[#101321] hover:text-white transition-colors duration-150 cursor-pointer shadow-[2px_2px_0px_#171717] active:shadow-none"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-16 h-16 rounded-xl bg-[#FFFDF8] border-2 border-[#171717] shadow-[3px_3px_0px_#171717] flex items-center justify-center text-[#F28C28]">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h4 className="text-sm font-black text-[#101321] uppercase font-display">
                  {t('cart.empty_title')}
                </h4>
                <p className="text-xs text-[#171717]/75 max-w-xs">
                  {t('cart.empty_desc')}
                </p>
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-[#F28C28] hover:bg-[#DF7918] text-white text-xs font-black uppercase tracking-wider border-2 border-[#171717] shadow-[3px_3px_0px_#171717] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all duration-150 cursor-pointer mt-2 font-space"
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
                const itemNormalUnitIdr =
                  item.product.selectedTier?.price ??
                  catalogProduct.priceIdr ??
                  item.product.priceIdr ??
                  convertUsdToIdr(item.finalPriceUsd);
                const itemStoreOriginalUnitIdr =
                  !item.product.selectedTier
                    ? catalogProduct.originalPriceIdr ||
                      item.product.originalPriceIdr ||
                      (catalogProduct.originalPriceUsd
                        ? convertUsdToIdr(catalogProduct.originalPriceUsd)
                        : 0)
                    : 0;
                const itemPricing = resolveResellerDisplayPricing({
                  sellingPriceIdr: itemNormalUnitIdr,
                  originalPriceIdr: itemStoreOriginalUnitIdr,
                  isApprovedReseller,
                });
                const itemUnitFormatted = formatPriceByLanguage(itemPricing.finalPriceIdr, language);
                const itemTotalFormatted = formatPriceByLanguage(
                  itemPricing.finalPriceIdr * item.quantity,
                  language
                );
                const itemNormalTotalFormatted = itemPricing.strikethroughPriceIdr
                  ? formatPriceByLanguage(itemPricing.strikethroughPriceIdr * item.quantity, language)
                  : null;

                const itemKey = item.product.selectedTier
                  ? `${item.product.id}-${item.product.selectedTier.label}`
                  : item.product.id;

                return (
                  <div
                    key={itemKey}
                    className="p-3.5 rounded-xl bg-white border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16] flex items-center gap-3 relative group"
                  >
                    <BrandLogo brand={item.product.brand} size="sm" />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs font-black text-[#090D16] uppercase truncate font-display">
                          {localizedProduct.name}
                        </h4>
                        {item.isFlashSale && (
                          <span className="text-[9px] font-black bg-[#DC2626] text-white px-1.5 py-0.5 rounded-md border border-[#7f1d1d]">
                            -80%
                          </span>
                        )}
                        {itemPricing.isResellerDiscountApplied && (
                          <span className="text-[9px] font-black bg-emerald-600 text-white px-1.5 py-0.5 rounded-md border border-[#090D16]">
                            Reseller -20%
                          </span>
                        )}
                      </div>

                      <span className="text-[10px] font-semibold text-neutral-500 block">
                        {item.product.selectedTier?.label || localizedProduct.durationBadge}
                      </span>

                      <div className="flex items-center justify-between mt-2">
                        <div>
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-xs font-black text-[#DC2626]">
                              {itemTotalFormatted}
                            </span>
                            {itemNormalTotalFormatted && (
                              <span className="text-[10px] text-neutral-400 line-through font-mono">
                                {itemNormalTotalFormatted}
                              </span>
                            )}
                          </div>
                          {item.quantity > 1 && (
                            <span className="text-[10px] text-neutral-400 block font-space">
                              ({itemUnitFormatted} / item)
                            </span>
                          )}
                        </div>

                        {/* Quantity Counter — Neobrutalist */}
                        <div className="flex items-center border-2 border-[#090D16] rounded-lg bg-white overflow-hidden shadow-[2px_2px_0px_#090D16]">
                          <button
                            onClick={() =>
                              onUpdateQuantity(item.product.id, item.quantity - 1)
                            }
                            className="p-1.5 hover:bg-[#090D16] hover:text-white text-[#090D16] transition-colors cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-black text-[#090D16] border-x-2 border-[#090D16]">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              onUpdateQuantity(item.product.id, item.quantity + 1)
                            }
                            className="p-1.5 hover:bg-[#090D16] hover:text-white text-[#090D16] transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onRemoveItem(item.product.id)}
                      className="text-neutral-400 hover:text-[#DC2626] p-1.5 transition-colors cursor-pointer border-2 border-transparent hover:border-[#DC2626] rounded-lg"
                      title="Hapus item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Cart Footer */}
          {items.length > 0 && (
            <div className="p-5 border-t-2 border-[#090D16] bg-white space-y-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-neutral-700 font-medium">
                  <span>
                    {{
                      id: 'Subtotal (IDR):',
                      en: 'Subtotal (USD):',
                      zh: '商品小计 (CNY):',
                      ms: 'Jumlah Kecil (MYR):',
                    }[language] || 'Subtotal:'}
                  </span>
                  <span className="font-black text-[#090D16]">
                    {formatPriceByLanguage(
                      resellerSavingsIdr > 0 ? normalSubtotalIdr : totalIdr,
                      language
                    )}
                  </span>
                </div>
                {resellerSavingsIdr > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Diskon Reseller (-20%):</span>
                    <span className="font-mono">
                      -{formatPriceByLanguage(resellerSavingsIdr, language)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-baseline text-[#090D16] pt-2 border-t-2 border-[#090D16]">
                  <div>
                    <span className="text-sm font-black block font-space">
                      {{
                        id: 'Total Bayar:',
                        en: 'Total Payment:',
                        zh: '应付总额:',
                        ms: 'Jumlah Bayaran:',
                      }[language] || 'Total:'}
                    </span>
                    {language !== 'id' && (
                      <span className="text-[10px] text-neutral-500 font-bold font-space">
                        (Konversi QRIS: {formatIdr(totalIdr)})
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-base sm:text-lg text-[#DC2626] font-mono font-black block">
                      {formatPriceByLanguage(totalIdr, language)}
                    </span>
                    {language !== 'id' && (
                      <span className="text-[11px] text-neutral-500 font-bold block font-space font-mono">
                        ≈ {formatIdr(totalIdr)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Saved Unpaid Order / Checkout Draft Card */}
              {savedDraft && (
                <div className="p-3 rounded-xl bg-amber-100 border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16] space-y-2 text-xs font-space">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-black text-[#090D16] uppercase text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-[#DC2626]" />
                      {savedDraft.activeOrder
                        ? pick({
                            id: `Belum Dibayar • #${savedDraft.activeOrder.orderNumber}`,
                            en: `Unpaid Order • #${savedDraft.activeOrder.orderNumber}`,
                            zh: `待支付订单 • #${savedDraft.activeOrder.orderNumber}`,
                            ms: `Belum Dibayar • #${savedDraft.activeOrder.orderNumber}`,
                          })
                        : pick({
                            id: 'Draf Pemesanan Tersimpan',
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
                      className="inline-flex items-center gap-1 text-[10px] font-black text-neutral-700 hover:text-[#DC2626] cursor-pointer"
                      title="Hapus draf pesanan"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{pick({ id: 'Reset', en: 'Reset', zh: '重置', ms: 'Reset' })}</span>
                    </button>
                  </div>

                  <div className="text-[11px] text-neutral-800 font-bold space-y-0.5">
                    {savedDraft.activeOrder ? (
                      <>
                        <div>
                          {savedDraft.activeOrder.paymentCurrency === 'USDT' && savedDraft.activeOrder.totalUsdt
                            ? `${formatUsdt(savedDraft.activeOrder.totalUsdt)} (USDT BEP20)`
                            : `${formatIdr(savedDraft.activeOrder.finalTotalIdr)} (QRIS)`}
                          {' · '}
                          <span className="text-[#DC2626] font-mono">
                            {Math.floor(getRemainingSecondsFromIso(savedDraft.activeOrder.expiresAt, 0) / 60)}m tersisa
                          </span>
                        </div>
                        <div className="text-[10px] text-neutral-600 truncate">
                          {savedDraft.activeOrder.customerName} ({savedDraft.activeOrder.customerEmail})
                        </div>
                      </>
                    ) : (
                      <div className="text-[10px] text-neutral-700 truncate">
                        {savedDraft.customerName || 'Pelanggan'} • {savedDraft.customerEmail || 'Email tersimpan'} ({savedDraft.paymentMethod === 'USDT_BEP20' ? 'USDT BEP20' : 'QRIS'})
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="bg-red-50 border-2 border-[#7F1D1D] rounded-xl p-2.5 flex items-center gap-2 text-[11px] text-[#991B1B] font-bold shadow-[2px_2px_0px_#7F1D1D]">
                <ShieldCheck className="w-4 h-4 text-[#DC2626] flex-shrink-0" />
                <span>
                  {{
                    id: 'Instant Delivery ke Email & WhatsApp setelah bayar.',
                    en: 'Instant automated delivery to Email & WhatsApp.',
                    zh: '付款后自动极速发送至您的邮箱和 WhatsApp。',
                    ms: 'Penghantaran automatik segera ke E-mel & WhatsApp selepas bayar.',
                  }[language]}
                </span>
              </div>

              <button
                onClick={() => {
                  onClose();
                  onProceedToCheckout();
                }}
                className="w-full py-3.5 rounded-xl bg-[#DC2626] text-white text-xs font-black uppercase tracking-wider border-2 border-[#090D16] shadow-[4px_4px_0px_#090D16] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#090D16] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#090D16] flex items-center justify-center gap-2 cursor-pointer transition-all duration-150 font-space"
              >
                <span>
                  {savedDraft?.activeOrder
                    ? pick({
                        id: `Lanjutkan Pembayaran (#${savedDraft.activeOrder.orderNumber})`,
                        en: `Resume Payment (#${savedDraft.activeOrder.orderNumber})`,
                        zh: `继续支付 (#${savedDraft.activeOrder.orderNumber})`,
                        ms: `Teruskan Pembayaran (#${savedDraft.activeOrder.orderNumber})`,
                      })
                    : savedDraft
                    ? pick({
                        id: 'Lanjutkan Checkout Tersimpan',
                        en: 'Resume Saved Checkout',
                        zh: '继续已保存结账',
                        ms: 'Teruskan Checkout Disimpan',
                      })
                    : `${t('cart.checkout_btn')} (${formatPriceByLanguage(totalIdr, language)})`}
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
