import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense, lazy } from 'react';
import {
  Sparkles,
  Zap,
  ShieldCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
  ArrowUpRight,
  TrendingUp,
  MessageSquare,
  Users,
  Send,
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
import { AnnouncementBar } from './components/AnnouncementBar';
import { FlashSaleSection } from './components/FlashSaleSection';
import { FlashSaleProductCard } from './components/FlashSaleProductCard';
import { ProductCard } from './components/ProductCard';
import { TrustSection } from './components/TrustSection';
import { Reveal } from './components/ui/Reveal';
import { PageTransition } from './components/ui/PageTransition';
import { useLanguage } from './context/LanguageContext';
import { BlackoutDefense } from './security/BlackoutDefense';
import { AntiAiWatermark } from './security/AntiAiWatermark';
import {
  fetchCurrentCustomerSession,
  logoutCustomerSession,
  subscribeCustomerSession,
} from './services/authService';
import { isApprovedResellerAccount } from './utils/resellerPricing';

const MenuView = lazy(() => import('./components/MenuView').then((m) => ({ default: m.MenuView })));
const ProdukAkunView = lazy(() =>
  import('./components/ProdukAkunView').then((m) => ({ default: m.ProdukAkunView }))
);
const AboutView = lazy(() => import('./components/AboutView').then((m) => ({ default: m.AboutView })));
const ResellerPage = lazy(() =>
  import('./components/ResellerPage').then((m) => ({ default: m.ResellerPage }))
);
const ProductDetailPage = lazy(() =>
  import('./components/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const CheckoutPage = lazy(() =>
  import('./components/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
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

  const [activeTab, setActiveTab] = useState<'HOME' | 'PRODUK AKUN' | 'MENU' | 'FLASH SALE' | 'RESELLER' | 'ABOUT'>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/reseller') {
      return 'RESELLER';
    }
    return 'HOME';
  });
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

  const [selectedQuickViewProduct, setSelectedQuickViewProduct] = useState<Product | null>(() => {
    if (typeof window === 'undefined') return null;
    const match = window.location.pathname.match(/^\/product\/([^/]+)\/?$/);
    if (!match) return null;
    const slug = decodeURIComponent(match[1]);
    return (
      FLASH_SALE_PRODUCTS.find((p) => p.id === slug) ||
      ALL_PRODUCTS.find((p) => p.id === slug) ||
      null
    );
  });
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

  const refreshCustomerSession = useCallback(async () => {
    const serverUser = await fetchCurrentCustomerSession();
    setCurrentUser(serverUser);
  }, []);

  const handleLogout = useCallback(async () => {
    await logoutCustomerSession();
    setCurrentUser(null);
    clearPendingCheckoutDraft();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeCustomerSession((liveUser) => {
      setCurrentUser(liveUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchLiveProducts(controller.signal);
    refreshCustomerNotifications();

    const handleRefreshOnFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchLiveProducts();
        refreshCustomerNotifications();
        refreshCustomerSession();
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
  }, [fetchLiveProducts, refreshCustomerNotifications, refreshCustomerSession]);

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

  // Preload ProductDetailPage, CheckoutPage, and secondary views in background so Fade+Blur transitions never flash a Suspense fallback
  useEffect(() => {
    const preloadTimer = window.setTimeout(() => {
      void import('./components/ProductDetailPage');
      void import('./components/CheckoutPage');
      void import('./components/MenuView');
      void import('./components/AboutView');
      void import('./components/ResellerPage');
    }, 600);
    return () => window.clearTimeout(preloadTimer);
  }, []);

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
    },
    [getItemKey, flashSaleProducts, products]
  );

  // Dedicated Full-Screen Product Detail Page Handler + /product/:slug History Sync
  const openProductDetail = useCallback((product: Product) => {
    setIsCheckoutOpen(false);
    setSelectedQuickViewProduct(product);
    if (typeof window !== 'undefined') {
      const targetPath = `/product/${encodeURIComponent(product.id)}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ productId: product.id }, '', targetPath);
      }
    }
  }, []);

  const closeProductDetail = useCallback(() => {
    setSelectedQuickViewProduct(null);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/product/')) {
      window.history.pushState({}, '', '/');
    }
  }, []);

  const navigateTab = useCallback(
    (tab: 'HOME' | 'PRODUK AKUN' | 'MENU' | 'FLASH SALE' | 'RESELLER' | 'ABOUT') => {
      closeProductDetail();
      setActiveTab(tab);
      if (typeof window !== 'undefined') {
        const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
        if (tab === 'RESELLER' && cleanPath !== '/reseller') {
          window.history.pushState({ tab: 'RESELLER' }, '', '/reseller');
        } else if (tab !== 'RESELLER' && cleanPath === '/reseller') {
          window.history.pushState({ tab }, '', '/');
        }
      }
    },
    [closeProductDetail]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
      if (cleanPath === '/reseller') {
        setSelectedQuickViewProduct(null);
        setActiveTab('RESELLER');
        return;
      }
      const match = window.location.pathname.match(/^\/product\/([^/]+)\/?$/);
      if (match) {
        const slug = decodeURIComponent(match[1]);
        const found =
          flashSaleProducts.find((p) => p.id === slug) ||
          products.find((p) => p.id === slug) ||
          FLASH_SALE_PRODUCTS.find((p) => p.id === slug) ||
          ALL_PRODUCTS.find((p) => p.id === slug) ||
          null;
        setSelectedQuickViewProduct(found);
      } else {
        setSelectedQuickViewProduct(null);
        setActiveTab((prev) => (prev === 'RESELLER' ? 'HOME' : prev));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [flashSaleProducts, products]);

  // Dedicated Checkout Modal (Order & Delivery Information) Handler
  const handleBuyNow = useCallback(
    (product: Product) => {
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
    setActiveTab('HOME');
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

  const handleCheckoutOrderCompleted = useCallback(
    (_order: Order) => {
      setCartItems([]);
      clearPendingCheckoutDraft();
      fetchLiveProducts();
      refreshCustomerNotifications();
    },
    [fetchLiveProducts, refreshCustomerNotifications]
  );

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
  const isApprovedReseller = isApprovedResellerAccount(currentUser);

  return (
    <>
      {/* 1. Blackout Total & Focus Loss Shield Overlay */}
      <BlackoutDefense securedContentSelector="#secured-content" />

      {/* 4. Dynamic Watermark Anti-AI & Anti-OCR (Diagonal Pattern) */}
      <AntiAiWatermark />

      {/* Primary Secured Container (Blackout Target) */}
      <div id="secured-content" className="min-h-screen bg-[#F5F4F0] relative">
        <PageTransition transitionKey={isCheckoutOpen ? 'checkout-page' : 'storefront-page'}>
          {isCheckoutOpen ? (
            <Suspense
              fallback={
                <div className="min-h-screen checkout-neobrutal-bg flex items-center justify-center p-6 font-space">
                  <div className="neo-card rounded-2xl px-6 py-4 text-sm font-black uppercase text-black">
                    Memuat Halaman Checkout...
                  </div>
                </div>
              }
            >
              <CheckoutPage
                items={cartItems}
                currentUser={currentUser}
                onBackToCatalog={closeCheckout}
                onOrderCompleted={handleCheckoutOrderCompleted}
              />
            </Suspense>
          ) : (
      <div
        className="min-h-screen flex flex-col bg-[#F5F4F0] paper-bg text-[#171C2B] selection:bg-[#F29A45] selection:text-white relative"
      >
        {/* Realistic Tactile Paper Fiber & Grain Overlay (GPU isolated to avoid scroll repaint) */}
        <div
          className="fixed inset-0 pointer-events-none z-30 opacity-[0.035] mix-blend-multiply"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='paperNoise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23paperNoise)'/%3E%3C/svg%3E")`,
            willChange: 'transform',
            transform: 'translateZ(0)',
            contain: 'strict',
          }}
          aria-hidden="true"
        />

      {/* Persistent Storefront Header (never flickers on tab switches or product detail transitions) */}
      <Header
        activeTab={activeTab}
        onSelectTab={navigateTab}
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q) {
            closeProductDetail();
            if (activeTab !== 'MENU') {
              setActiveTab('MENU');
            }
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

      {/* MAIN VIEW CONTENT ACCORDING TO ACTIVE TAB OR PRODUCT DETAIL PAGE (Fade + Blur PageTransition) */}
      <main className="flex-1">
        <PageTransition
          transitionKey={
            selectedQuickViewProduct ? `product-${selectedQuickViewProduct.id}` : activeTab
          }
        >
        {selectedQuickViewProduct ? (
          <Suspense
            fallback={
              <div className="min-h-[70vh] checkout-neobrutal-bg flex items-center justify-center font-space text-xs font-black uppercase text-black">
                Memuat detail produk...
              </div>
            }
          >
            <ProductDetailPage
              product={selectedQuickViewProduct}
              onBackToCatalog={closeProductDetail}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              currentUser={currentUser}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onAddReview={handleAddReview}
              currencyMode={currencyMode}
              isFlashSaleActive={
                selectedQuickViewProduct.inFlashSaleBatch === cycleInfo.currentBatch
              }
            />
          </Suspense>
        ) : (
        <>
        {/* 1. HOME VIEW */}
        {activeTab === 'HOME' && (
          <div>
            {/* HERO SECTION MATCHING REFERENCE DESIGN */}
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

            {/* MARQUEE TICKER BAR WITH RED ASTERISKS */}
            <AnnouncementBar />

            {/* FLASH SALE ROTATING SECTION */}
            <FlashSaleSection
              products={activeFlashSaleProducts}
              onQuickView={openProductDetail}
              onBuyNow={handleBuyNow}
              onAddToCart={handleAddToCart}
              onViewAllFlashSale={() => {
                navigateTab('FLASH SALE');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              currencyMode={currencyMode}
              isApprovedReseller={isApprovedReseller}
              compactMode={true}
            />

            {/* PILIHAN FAVORIT PELANGGAN KAMI */}
            <section className="py-12 sm:py-16 bg-[#F5F4F0] paper-bg text-[#171C2B] border-t border-[#D8DCE5]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <Reveal durationMs={550}>
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                    <div>
                      <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#171C2B] uppercase tracking-tight">
                        {t('home.customer_favorites_title')}
                      </h2>
                    </div>

                    <button
                      onClick={() => {
                        setActiveTab('FLASH SALE');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#171C2B] hover:text-[#DC4545] transition-colors cursor-pointer font-space group"
                    >
                      <span className="underline underline-offset-4">{t('home.view_all_products')}</span>
                      <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  </div>
                </Reveal>

                {/* Customer Favorite Product Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {topTrendingProducts.map((product, idx) => (
                    <Reveal
                      key={`favorite-${product.id}`}
                      delayMs={(idx % 4) * 60}
                      durationMs={550}
                      className="h-full neo-product-card-slot"
                    >
                      <FlashSaleProductCard
                        product={product}
                        onQuickView={openProductDetail}
                        onBuyNow={handleBuyNow}
                        onAddToCart={handleAddToCart}
                        currencyMode={currencyMode}
                        isApprovedReseller={isApprovedReseller}
                      />
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>

            {/* Comprehensive Trust & Service Quality Section */}
            <TrustSection />
          </div>
        )}

        {/* 2. PRODUK AKUN VIEW */}
        {activeTab === 'PRODUK AKUN' && (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center font-space text-xs font-black uppercase text-neutral-500">
                Memuat halaman...
              </div>
            }
          >
            <ProdukAkunView
              products={activeProducts}
              onQuickView={openProductDetail}
              onBuyNow={handleBuyNow}
              onAddToCart={handleAddToCart}
              currencyMode={currencyMode}
              isApprovedReseller={isApprovedReseller}
            />
          </Suspense>
        )}

        {/* 3. MENU CATALOG VIEW */}
        {activeTab === 'MENU' && (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center font-space text-xs font-black uppercase text-neutral-500">
                Memuat katalog...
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
              isApprovedReseller={isApprovedReseller}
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
            isApprovedReseller={isApprovedReseller}
            compactMode={false}
          />
        )}

        {/* 4.5. RESELLER REGISTRATION & STATUS PAGE (/reseller) */}
        {activeTab === 'RESELLER' && (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center font-space text-xs font-black uppercase text-neutral-500">
                Memuat halaman reseller...
              </div>
            }
          >
            <ResellerPage
              currentUser={currentUser}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onUserUpdated={(updatedUser) => setCurrentUser(updatedUser)}
              onExploreCatalog={() => {
                navigateTab('MENU');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </Suspense>
        )}

        {/* 5. ABOUT VIEW */}
        {activeTab === 'ABOUT' && (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center font-space text-xs font-black uppercase text-neutral-500">
                Memuat informasi...
              </div>
            }
          >
            <AboutView />
          </Suspense>
        )}
        </>
        )}
        </PageTransition>
      </main>

      {/* FOOTER */}
      <footer className="bg-[#111827] text-white border-t border-white/10 pt-14 pb-8">
        <Reveal durationMs={550} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/10">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#DC4545] flex items-center justify-center text-white p-1.5 shadow-[0_4px_12px_-4px_rgba(220,69,69,0.5)]">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full text-white">
                    <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
                  </svg>
                </div>
                <span className="text-lg font-extrabold tracking-tight font-display uppercase">
                  buybits<span className="text-[#F29A45]">official</span>
                </span>
              </div>
              <p className="text-xs text-white/65 leading-relaxed">
                {t('footer.description')}
              </p>
              <div className="pt-1">
                <a
                  href="https://t.me/buybitsofficial"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#252D40] hover:bg-[#2AABEE] text-white text-xs font-bold uppercase tracking-wider border border-white/12 hover:border-[#2AABEE] transition-colors font-space"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Telegram: @buybitsofficial</span>
                </a>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#F29A45] mb-3.5 font-space">
                {t('footer.quick_menu')}
              </h4>
              <ul className="space-y-2.5 text-xs text-white/70 font-medium">
                <li>
                  <button
                    onClick={() => navigateTab('HOME')}
                    className="hover:text-[#F29A45] transition-colors cursor-pointer"
                  >
                    {t('nav.home')}
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      setLookupOrderNumber(undefined);
                      setIsOrderLookupOpen(true);
                    }}
                    className="hover:text-[#F29A45] transition-colors cursor-pointer text-[#F29A45] font-semibold"
                  >
                    {t('topbar.track_order')}
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigateTab('MENU')}
                    className="hover:text-[#F29A45] transition-colors cursor-pointer"
                  >
                    {t('nav.store')}
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigateTab('FLASH SALE')}
                    className="hover:text-[#F29A45] transition-colors cursor-pointer"
                  >
                    {t('nav.flash_sale')}
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigateTab('RESELLER')}
                    className="hover:text-[#F29A45] transition-colors cursor-pointer text-emerald-400 font-semibold"
                  >
                    Program Reseller (-20%)
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      navigateTab('ABOUT');
                    }}
                    className="hover:text-[#F29A45] transition-colors cursor-pointer"
                  >
                    {t('nav.about')}
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#F29A45] mb-3.5 font-space">
                {t('footer.security_guarantee')}
              </h4>
              <ul className="space-y-2.5 text-xs text-white/70 font-medium">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('footer.warranty_badge')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-[#F29A45]" />
                  <span>{t('footer.delivery_badge')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('footer.legal_badge')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-[#DC4545]" />
                  <span>Dynamic QRIS Standar Bank Indonesia</span>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#F29A45] mb-3.5 font-space">
                {{ id: 'Layanan Pelanggan & Support', en: 'Customer Care & Support', zh: '客户服务与支持', ms: 'Khidmat Pelanggan & Sokongan' }[language]}
              </h4>
              <p className="text-xs text-white/65 mb-3.5 leading-relaxed">
                {{
                  id: 'Hubungi kami kapan saja untuk konsultasi atau klaim garansi.',
                  en: 'Contact us anytime for assistance or warranty replacement.',
                  zh: '如需咨询或申请质保换新，欢迎随时联系我们。',
                  ms: 'Hubungi kami bila-bila masa untuk bantuan atau tuntutan jaminan.',
                }[language]}
              </p>
              <div className="flex flex-col gap-2.5">
                <a
                  href="https://t.me/buybitsofficial"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DC4545] hover:bg-[#c53838] text-white text-xs font-bold uppercase tracking-wider shadow-[0_6px_16px_-6px_rgba(220,69,69,0.5)] transition-colors cursor-pointer font-space"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Telegram @buybitsofficial</span>
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-white/50 gap-3 font-space">
            <p>© {new Date().getFullYear()} buybitsofficial. {t('footer.copyright')}</p>
            <p>
              Telegram: @buybitsofficial • Dynamic QRIS Bank Indonesia
            </p>
          </div>
        </Reveal>
      </footer>
      </div>
          )}
        </PageTransition>
      </div>

      {/* POPUP MODALS (LAZY-LOADED & VIEWPORT FIXED CENTERING VIA PORTAL) */}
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
            isApprovedReseller={isApprovedReseller}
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
          <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-6 font-space">
            <p className="text-sm font-black uppercase text-[#090D16]">
              Memuat Buybits Admin...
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
