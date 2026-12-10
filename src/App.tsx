import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense, lazy } from 'react';
import {
  ArrowRight,
  Send,
  ExternalLink,
} from 'lucide-react';
import { Product, CartItem, User, Order, Review, CustomerNotification } from './types';
import { ALL_PRODUCTS, FLASH_SALE_PRODUCTS, CUSTOMER_FAVORITE_PRODUCTS, getFlashSaleCycleInfo } from './data/products';
import { convertUsdToIdr, convertIdrToUsd } from './services/currencyService';
import {
  clearPendingCheckoutDraft,
  getCheckoutModalOpenFlag,
  setCheckoutModalOpenFlag,
  fetchCustomerNotifications,
  getCachedCustomerNotifications,
  markCustomerNotificationsRead,
} from './services/orderService';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { FlashSaleSection } from './components/FlashSaleSection';
import { FlashSaleProductCard } from './components/FlashSaleProductCard';
import { TrustSection } from './components/TrustSection';
import { BrandMark, Toast, ToastData, Reveal } from './components/ui';
import { useLanguage } from './context/LanguageContext';
import { Language } from './i18n/translations';
import { BlackoutDefense } from './security/BlackoutDefense';

const MenuView = lazy(() => import('./components/MenuView').then((m) => ({ default: m.MenuView })));
const ProdukAkunView = lazy(() =>
  import('./components/ProdukAkunView').then((m) => ({ default: m.ProdukAkunView }))
);
const AboutView = lazy(() => import('./components/AboutView').then((m) => ({ default: m.AboutView })));
const ProductDetailModal = lazy(() =>
  import('./components/ProductDetailModal').then((m) => ({ default: m.ProductDetailModal }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const CheckoutModal = lazy(() =>
  import('./components/CheckoutModal').then((m) => ({ default: m.CheckoutModal }))
);
const OrderSuccessModal = lazy(() =>
  import('./components/OrderSuccessModal').then((m) => ({ default: m.OrderSuccessModal }))
);
const OrderLookupModal = lazy(() =>
  import('./components/OrderLookupModal').then((m) => ({ default: m.OrderLookupModal }))
);
const UploadProofModal = lazy(() =>
  import('./components/UploadProofModal').then((m) => ({ default: m.UploadProofModal }))
);
const AdminDashboardPage = lazy(() =>
  import('./components/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);

function StorefrontApp() {
  const { language, t } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'info' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      localStorage.removeItem('aistore_products_v10');
    } catch {
      // ignore storage restricted context
    }
    return ALL_PRODUCTS;
  });
  const [flashSaleProducts, setFlashSaleProducts] = useState<Product[]>(FLASH_SALE_PRODUCTS);
  const [customerFavoriteProducts, setCustomerFavoriteProducts] = useState<Product[]>(
    CUSTOMER_FAVORITE_PRODUCTS
  );

  const [activeTab, setActiveTab] = useState<'HOME' | 'PRODUK AKUN' | 'MENU' | 'FLASH SALE' | 'ABOUT'>('HOME');
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('aistore_cart');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('aistore_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [selectedQuickViewProduct, setSelectedQuickViewProduct] = useState<Product | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = localStorage.getItem('aistore_cart');
      const parsed = saved ? JSON.parse(saved) : [];
      return getCheckoutModalOpenFlag() && Array.isArray(parsed) && parsed.length > 0;
    } catch {
      return false;
    }
  });
  const [isOrderLookupOpen, setIsOrderLookupOpen] = useState(false);
  const [lookupOrderNumber, setLookupOrderNumber] = useState<string | undefined>(undefined);
  const [isUploadProofOpen, setIsUploadProofOpen] = useState(false);
  const [proofTargetOrder, setProofTargetOrder] = useState<Order | null>(null);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [customerNotifications, setCustomerNotifications] = useState<CustomerNotification[]>(() =>
    getCachedCustomerNotifications()
  );
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(
    () => getCachedCustomerNotifications().filter((n) => !n.isRead).length
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [currencyMode, setCurrencyMode] = useState<'USD' | 'IDR'>('USD');
  const [cycleInfo] = useState(getFlashSaleCycleInfo());
  const hasMountedProductsRef = useRef(false);

  // Fetch live product catalog & admin overrides from server
  const fetchLiveProducts = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch('/api/products', {
        cache: 'no-store',
        ...(signal ? { signal } : {}),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.products)) {
          setProducts(data.products);
        }
        if (data.success && Array.isArray(data.flashSaleProducts)) {
          setFlashSaleProducts(data.flashSaleProducts);
        }
        if (data.success && Array.isArray(data.customerFavoriteProducts)) {
          setCustomerFavoriteProducts(data.customerFavoriteProducts);
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      // Fallback silently to client state
    }
  }, []);

  const refreshCustomerNotifications = useCallback(async () => {
    try {
      const result = await fetchCustomerNotifications();
      setCustomerNotifications(result.notifications);
      setUnreadNotificationCount(result.unreadCount);
    } catch {
      // Ignore silent background polling errors
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchLiveProducts(controller.signal);
    refreshCustomerNotifications();

    const handleRefreshOnFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchLiveProducts();
        refreshCustomerNotifications();
      }
    };
    const notifTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshCustomerNotifications();
      }
    }, 12000);
    window.addEventListener('focus', handleRefreshOnFocus);
    document.addEventListener('visibilitychange', handleRefreshOnFocus);
    return () => {
      controller.abort();
      window.clearInterval(notifTimer);
      window.removeEventListener('focus', handleRefreshOnFocus);
      document.removeEventListener('visibilitychange', handleRefreshOnFocus);
    };
  }, [fetchLiveProducts, refreshCustomerNotifications]);

  // Record unique storefront visitor click persistently for Admin Dashboard counter
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const sessionKey = 'buybits_visit_tracked_v1';
      if (sessionStorage.getItem(sessionKey) === '1') return;
      sessionStorage.setItem(sessionKey, '1');

      const visitorKey = 'buybits_visitor_id_v1';
      let visitorId = localStorage.getItem(visitorKey);
      if (!visitorId) {
        visitorId =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem(visitorKey, visitorId);
      }

      fetch('/api/analytics/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorId }),
        keepalive: true,
      }).catch(() => {
        // Ignore silent tracking failure
      });
    } catch {
      // Ignore storage restricted contexts
    }
  }, []);

  // Save cart to local storage & clear draft if cart becomes empty
  useEffect(() => {
    localStorage.setItem('aistore_cart', JSON.stringify(cartItems));
    if (cartItems.length === 0) {
      clearPendingCheckoutDraft();
    }
  }, [cartItems]);

  // Track open checkout state so mobile browser tab reloads return straight to payment screen
  useEffect(() => {
    setCheckoutModalOpenFlag(isCheckoutOpen);
  }, [isCheckoutOpen]);

  // Save user to local storage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('aistore_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('aistore_user');
    }
  }, [currentUser]);

  // Keep runtime products synced in state only (clear legacy cache key so tampered snapshots never persist client-side)
  useEffect(() => {
    if (!hasMountedProductsRef.current) {
      hasMountedProductsRef.current = true;
    }
  }, [products]);

  // Flash sale rotation is now handled inside FlashSaleSection directly

  const getItemKey = useCallback(
    (p: Product) => (p.selectedTier ? `${p.id}-${p.selectedTier.label}` : p.id),
    []
  );

  const handleAddToCart = useCallback(
    (product: Product) => {
      if (product.availableStock === 0 || product.priceUsd < 0.1) return; // Prevent adding sold out products

      const catalogProduct =
        flashSaleProducts.find((p) => p.id === product.id) ||
        products.find((p) => p.id === product.id) ||
        FLASH_SALE_PRODUCTS.find((p) => p.id === product.id) ||
        ALL_PRODUCTS.find((p) => p.id === product.id) ||
        product;

      const isFlashSale = !!catalogProduct.inFlashSaleBatch;
      const finalPriceIdr =
        product.selectedTier?.price ??
        (product.priceIdr ?? catalogProduct.priceIdr ?? convertUsdToIdr(product.priceUsd));
      const finalPriceUsd = convertIdrToUsd(finalPriceIdr);

      const productKey = getItemKey(product);

      setCartItems((prev) => {
        const existing = prev.find((item) => getItemKey(item.product) === productKey);
        if (existing) {
          return prev.map((item) =>
            getItemKey(item.product) === productKey
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        }
        return [
          ...prev,
          {
            product: { ...catalogProduct, ...product, priceIdr: finalPriceIdr },
            quantity: 1,
            isFlashSale,
            finalPriceUsd,
            finalPriceIdr,
            selectedTier: product.selectedTier,
          },
        ];
      });

      setIsCartOpen(true);
      showToast(
        language === 'en'
          ? `${product.name} added to cart`
          : language === 'zh'
          ? `已将 ${product.name} 加入购物车`
          : language === 'ms'
          ? `${product.name} ditambah ke troli`
          : `${product.name} ditambahkan ke keranjang`
      );
    },
    [getItemKey, flashSaleProducts, products, language, showToast]
  );

  // Dedicated Product Detail Modal Handler
  const openProductDetail = useCallback((product: Product) => {
    setIsCheckoutOpen(false); // Strict separation: close checkout if open
    setSelectedQuickViewProduct(product);
  }, []);

  const closeProductDetail = useCallback(() => {
    setSelectedQuickViewProduct(null);
  }, []);

  // Dedicated Checkout Modal (Order & Delivery Information) Handler
  const handleBuyNow = useCallback(
    (product: Product) => {
      if (product.availableStock === 0 || product.priceUsd < 0.1) return; // SOLD OUT products cannot checkout!
      closeProductDetail(); // Ensure detail modal is closed before checkout opens

      const catalogProduct =
        flashSaleProducts.find((p) => p.id === product.id) ||
        products.find((p) => p.id === product.id) ||
        FLASH_SALE_PRODUCTS.find((p) => p.id === product.id) ||
        ALL_PRODUCTS.find((p) => p.id === product.id) ||
        product;

      const isFlashSale = !!catalogProduct.inFlashSaleBatch;
      const finalPriceIdr =
        product.selectedTier?.price ??
        (product.priceIdr ?? catalogProduct.priceIdr ?? convertUsdToIdr(product.priceUsd));
      const finalPriceUsd = convertIdrToUsd(finalPriceIdr);

      setCartItems([
        {
          product: { ...catalogProduct, ...product, priceIdr: finalPriceIdr },
          quantity: 1,
          isFlashSale,
          finalPriceUsd,
          finalPriceIdr,
          selectedTier: product.selectedTier,
        },
      ]);

      setIsCheckoutOpen(true);
    },
    [closeProductDetail, flashSaleProducts, products]
  );

  const closeCheckout = useCallback(() => {
    setIsCheckoutOpen(false);
  }, []);

  const handleRemoveFromCart = useCallback(
    (productId: string) => {
      setCartItems((prev) =>
        prev.filter((item) => getItemKey(item.product) !== productId && item.product.id !== productId)
      );
    },
    [getItemKey]
  );

  const handleUpdateQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        handleRemoveFromCart(productId);
        return;
      }
      setCartItems((prev) =>
        prev.map((item) =>
          getItemKey(item.product) === productId || item.product.id === productId
            ? { ...item, quantity }
            : item
        )
      );
    },
    [getItemKey, handleRemoveFromCart]
  );

  const handleAddReview = useCallback((productId: string, newReview: Review) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === productId) {
          const updatedReviews = [newReview, ...p.reviews];
          const newAvgRating = Number(
            (
              updatedReviews.reduce((sum, r) => sum + r.rating, 0) /
              updatedReviews.length
            ).toFixed(1)
          );
          return {
            ...p,
            reviews: updatedReviews,
            rating: newAvgRating,
            soldCount: p.soldCount + 1,
          };
        }
        return p;
      })
    );

    setSelectedQuickViewProduct((prev) =>
      prev && prev.id === productId
        ? {
            ...prev,
            reviews: [newReview, ...prev.reviews],
            soldCount: prev.soldCount + 1,
          }
        : prev
    );
  }, []);

  const handleOrderSuccess = useCallback(
    (order: Order) => {
      setActiveOrder(order);
      setCartItems([]);
      clearPendingCheckoutDraft();
      setIsCheckoutOpen(false);
      fetchLiveProducts();
      refreshCustomerNotifications();
    },
    [fetchLiveProducts, refreshCustomerNotifications]
  );

  const handleOpenNotifications = useCallback(() => {
    refreshCustomerNotifications();
  }, [refreshCustomerNotifications]);

  const handleSelectNotification = useCallback(async (notif: CustomerNotification) => {
    if (!notif.isRead) {
      setCustomerNotifications((prev) =>
        prev.map((item) => (item.id === notif.id ? { ...item, isRead: true } : item))
      );
      setUnreadNotificationCount((prev) => Math.max(0, prev - 1));
      await markCustomerNotificationsRead([notif.id]);
    }
    setLookupOrderNumber(notif.orderId);
    setIsOrderLookupOpen(true);
  }, []);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive !== false),
    [products]
  );
  const activeFlashSaleProducts = useMemo(
    () => flashSaleProducts.filter((p) => p.isActive !== false),
    [flashSaleProducts]
  );
  // Top trending products for home showcase (live synced with admin product overrides)
  const topTrendingProducts = useMemo(
    () => customerFavoriteProducts.filter((p) => p.isActive !== false),
    [customerFavoriteProducts]
  );

  return (
    <>
      {/* Focus Loss Shield Overlay */}
      <BlackoutDefense securedContentSelector="#secured-content" />

      {/* Primary Application Container */}
      <div
        id="secured-content"
        className="min-h-screen flex flex-col bg-[#F6F4EF] text-[#171C2B] selection:bg-[#C94B50]/15 selection:text-[#171C2B] relative"
      >
        {/* Minimalist Sticky Navbar */}
        <Header
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          cartCount={totalCartCount}
          onOpenCart={() => setIsCartOpen(true)}
          currentUser={currentUser}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onLogout={() => setCurrentUser(null)}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (q && activeTab !== 'MENU') {
              setActiveTab('MENU');
            }
          }}
          currencyMode={currencyMode}
          onToggleCurrency={() =>
            setCurrencyMode((prev) => (prev === 'USD' ? 'IDR' : 'USD'))
          }
          onOpenUploadProof={() => {
            setProofTargetOrder(null);
            setIsUploadProofOpen(true);
          }}
          onOpenOrderLookup={() => {
            setLookupOrderNumber(undefined);
            setIsOrderLookupOpen(true);
          }}
          notifications={customerNotifications}
          unreadNotificationCount={unreadNotificationCount}
          onOpenNotifications={handleOpenNotifications}
          onSelectNotification={handleSelectNotification}
        />

        {/* MAIN VIEW CONTENT ACCORDING TO ACTIVE TAB */}
        <main className="flex-1">
          {/* 1. HOME VIEW */}
          {activeTab === 'HOME' && (
            <div>
              {/* Editorial Hero Section */}
              <HeroSection
                onShopNow={() => {
                  setActiveTab('MENU');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onHowToOrder={() => {
                  setActiveTab('ABOUT');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSelectProduct={openProductDetail}
                products={activeProducts}
              />

              {/* Flash Sale Section (White Surface + Deep Navy Banner) */}
              <FlashSaleSection
                products={activeFlashSaleProducts}
                onQuickView={openProductDetail}
                onBuyNow={handleBuyNow}
                onAddToCart={handleAddToCart}
                onViewAllFlashSale={() => {
                  setActiveTab('FLASH SALE');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                currencyMode={currencyMode}
                compactMode={true}
              />

              {/* Curated Customer Favorites (Soft Ivory Surface) */}
              <section className="py-14 sm:py-20 bg-[#F6F4EF] text-[#171C2B]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <Reveal durationMs={740}>
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                      <div className="max-w-xl">
                        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#747782] mb-2">
                          <span className="w-5 h-[2px] bg-[#C94B50] rounded-full" />
                          <span>
                            {pick({
                              id: 'Katalog Pilihan',
                              en: 'Curated Selection',
                              zh: '精选推荐',
                              ms: 'Pilihan Utama',
                            })}
                          </span>
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#171C2B] tracking-[-0.02em]">
                          {pick({
                            id: 'Produk Favorit Pelanggan',
                            en: 'Most Requested Digital Tools',
                            zh: '热门订阅产品',
                            ms: 'Produk Pilihan Pelanggan',
                          })}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#747782] mt-1.5 leading-relaxed">
                          {t('home.customer_favorites_subtitle')}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('MENU');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#171C2B] hover:text-[#C94B50] transition-colors cursor-pointer group self-start sm:self-auto"
                      >
                        <span>{t('home.view_all_products')}</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </Reveal>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {topTrendingProducts.map((product, idx) => (
                      <Reveal
                        key={`favorite-${product.id}`}
                        delayMs={(idx % 4) * 75}
                        durationMs={720}
                        className="h-full"
                      >
                        <FlashSaleProductCard
                          product={product}
                          onQuickView={openProductDetail}
                          onBuyNow={handleBuyNow}
                          onAddToCart={handleAddToCart}
                          currencyMode={currencyMode}
                        />
                      </Reveal>
                    ))}
                  </div>
                </div>
              </section>

              {/* Minimalist 4-Pillar Trust Section */}
              <TrustSection />
            </div>
          )}

          {/* 2. PRODUK AKUN VIEW */}
          {activeTab === 'PRODUK AKUN' && (
            <Suspense
              fallback={
                <div className="min-h-[60vh] flex items-center justify-center text-xs font-medium text-[#747782]">
                  {pick({ id: 'Memuat halaman...', en: 'Loading page...', zh: '正在加载...', ms: 'Memuatkan...' })}
                </div>
              }
            >
              <ProdukAkunView
                products={activeProducts}
                onQuickView={openProductDetail}
                onBuyNow={handleBuyNow}
                onAddToCart={handleAddToCart}
                currencyMode={currencyMode}
              />
            </Suspense>
          )}

          {/* 3. MENU CATALOG VIEW */}
          {activeTab === 'MENU' && (
            <Suspense
              fallback={
                <div className="min-h-[60vh] flex items-center justify-center text-xs font-medium text-[#747782]">
                  {pick({ id: 'Memuat katalog...', en: 'Loading catalog...', zh: '正在加载目录...', ms: 'Memuatkan katalog...' })}
                </div>
              }
            >
              <MenuView
                products={activeProducts}
                onQuickView={openProductDetail}
                onBuyNow={handleBuyNow}
                onAddToCart={handleAddToCart}
                currencyMode={currencyMode}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
              />
            </Suspense>
          )}

          {/* 4. FLASH SALE FULL VIEW */}
          {activeTab === 'FLASH SALE' && (
            <FlashSaleSection
              products={activeFlashSaleProducts}
              onQuickView={openProductDetail}
              onBuyNow={handleBuyNow}
              onAddToCart={handleAddToCart}
              currencyMode={currencyMode}
              compactMode={false}
            />
          )}

          {/* 5. ABOUT VIEW */}
          {activeTab === 'ABOUT' && (
            <Suspense
              fallback={
                <div className="min-h-[60vh] flex items-center justify-center text-xs font-medium text-[#747782]">
                  {pick({ id: 'Memuat informasi...', en: 'Loading information...', zh: '正在加载...', ms: 'Memuatkan...' })}
                </div>
              }
            >
              <AboutView />
            </Suspense>
          )}
        </main>

        {/* DEEP NAVY MINIMALIST FOOTER */}
        <footer className="bg-[#171C2B] text-[#F6F4EF] pt-14 pb-10 border-t border-white/10">
          <Reveal durationMs={780} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-white/10">
              {/* Brand Column */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center gap-2.5">
                  <BrandMark className="w-8 h-8" inverted />
                  <span className="font-display text-lg font-bold tracking-[-0.02em] text-white">
                    BuyBits<span className="text-[#C94B50]">Official</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-white/65 leading-relaxed max-w-sm">
                  {t('footer.description')}
                </p>
                <div className="pt-1">
                  <a
                    href="https://t.me/buybitsofficial"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Telegram @buybitsofficial</span>
                    <ExternalLink className="w-3 h-3 text-white/60" />
                  </a>
                </div>
              </div>

              {/* Navigation Column */}
              <div>
                <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-white/50 mb-4">
                  {pick({ id: 'Navigasi', en: 'Navigation', zh: '导航', ms: 'Navigasi' })}
                </h4>
                <ul className="space-y-2.5 text-xs sm:text-sm text-white/75">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('HOME');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {pick({ id: 'Home', en: 'Home', zh: '首页', ms: 'Utama' })}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('MENU');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {pick({ id: 'Produk', en: 'Products', zh: '全部产品', ms: 'Produk' })}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('PRODUK AKUN');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {pick({ id: 'Akun Digital', en: 'Digital Accounts', zh: '数字账号', ms: 'Akaun Digital' })}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('FLASH SALE');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      Flash Sale
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('ABOUT');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {pick({ id: 'Tentang Kami', en: 'About Us', zh: '关于我们', ms: 'Tentang Kami' })}
                    </button>
                  </li>
                </ul>
              </div>

              {/* Product Info & Order Tools Column */}
              <div>
                <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-white/50 mb-4">
                  {pick({ id: 'Layanan & Pesanan', en: 'Orders & Info', zh: '订单与服务', ms: 'Pesanan & Info' })}
                </h4>
                <ul className="space-y-2.5 text-xs sm:text-sm text-white/75">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setLookupOrderNumber(undefined);
                        setIsOrderLookupOpen(true);
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {t('topbar.track_order')}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setProofTargetOrder(null);
                        setIsUploadProofOpen(true);
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {pick({
                        id: 'Unggah Bukti Bayar',
                        en: 'Upload Payment Proof',
                        zh: '上传付款凭证',
                        ms: 'Muat Naik Bukti Bayaran',
                      })}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('ABOUT');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {pick({
                        id: 'Kebijakan & FAQ',
                        en: 'Policies & FAQ',
                        zh: '条款与常见问题',
                        ms: 'Dasar & Soalan Lazim',
                      })}
                    </button>
                  </li>
                </ul>
              </div>

              {/* Support Column */}
              <div>
                <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-white/50 mb-4">
                  {pick({ id: 'Customer Support', en: 'Customer Support', zh: '客户支持', ms: 'Sokongan Pelanggan' })}
                </h4>
                <ul className="space-y-2.5 text-xs sm:text-sm text-white/75">
                  <li>
                    <a
                      href="https://t.me/buybitsofficial"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-white transition-colors"
                    >
                      Telegram · @buybitsofficial
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://wa.me/6285124935573"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-white transition-colors"
                    >
                      WhatsApp Support
                    </a>
                  </li>
                  <li className="text-xs text-white/50 pt-1">
                    QRIS &amp; USDT (BEP20)
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-white/50 gap-3">
              <p>© {new Date().getFullYear()} BuyBitsOfficial. {t('footer.copyright')}</p>
              <p>Dynamic QRIS · USDT BEP20</p>
            </div>
          </Reveal>
        </footer>
      </div>

      {/* Subtle Toast Notification */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {/* POPUP MODALS (LAZY-LOADED & VIEWPORT FIXED CENTERING VIA PORTAL) */}
      {/* 1. Product Detail Modal */}
      {selectedQuickViewProduct && (
        <Suspense fallback={null}>
          <ProductDetailModal
            product={selectedQuickViewProduct}
            isOpen={!!selectedQuickViewProduct}
            onClose={closeProductDetail}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onAddReview={handleAddReview}
            currencyMode={currencyMode}
            isFlashSaleActive={
              selectedQuickViewProduct?.inFlashSaleBatch === cycleInfo.currentBatch
            }
          />
        </Suspense>
      )}

      {/* 2. Cart Drawer */}
      {isCartOpen && (
        <Suspense fallback={null}>
          <CartDrawer
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            items={cartItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveFromCart}
            onProceedToCheckout={() => {
              setIsCartOpen(false);
              setIsCheckoutOpen(true);
            }}
            currencyMode={currencyMode}
          />
        </Suspense>
      )}

      {/* 3. Checkout Modal with Dynamic QRIS Real-time IDR Conversion */}
      {isCheckoutOpen && (
        <Suspense fallback={null}>
          <CheckoutModal
            isOpen={isCheckoutOpen}
            onClose={closeCheckout}
            items={cartItems}
            currentUser={currentUser}
            onOrderSuccess={handleOrderSuccess}
          />
        </Suspense>
      )}

      {/* 4. Order Success & Credentials Delivery Modal with Telegram Redirection */}
      {activeOrder && (
        <Suspense fallback={null}>
          <OrderSuccessModal
            order={activeOrder}
            isOpen={!!activeOrder}
            onClose={() => setActiveOrder(null)}
          />
        </Suspense>
      )}

      {/* 5. Customer Self-Service Order Lookup Modal */}
      {isOrderLookupOpen && (
        <Suspense fallback={null}>
          <OrderLookupModal
            isOpen={isOrderLookupOpen}
            defaultEmail={currentUser?.email}
            initialOrderNumber={lookupOrderNumber}
            onClose={() => {
              setIsOrderLookupOpen(false);
              setLookupOrderNumber(undefined);
            }}
            onOpenUploadProof={(order) => {
              setIsOrderLookupOpen(false);
              setLookupOrderNumber(undefined);
              setProofTargetOrder(order);
              setIsUploadProofOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* 5b. Dedicated Payment Proof Upload Modal */}
      {isUploadProofOpen && (
        <Suspense fallback={null}>
          <UploadProofModal
            isOpen={isUploadProofOpen}
            initialOrder={proofTargetOrder}
            onClose={() => {
              setIsUploadProofOpen(false);
              setProofTargetOrder(null);
            }}
            onProofSubmitted={(fulfilledOrder) => {
              setIsUploadProofOpen(false);
              setProofTargetOrder(null);
              handleOrderSuccess(fulfilledOrder);
            }}
          />
        </Suspense>
      )}

      {/* 6. User Auth (Login/Register) Modal */}
      {isAuthModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            onLoginSuccess={(user) => setCurrentUser(user)}
          />
        </Suspense>
      )}
    </>
  );
}

export default function App() {
  const isAdminRoute =
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/admin';

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#F6F4EF] flex items-center justify-center p-6">
            <p className="text-sm font-medium text-[#171C2B]">
              Memuat BuyBits Admin...
            </p>
          </div>
        }
      >
        <AdminDashboardPage />
      </Suspense>
    );
  }

  return <StorefrontApp />;
}
