import './App.css'
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useEffect, useRef, useState } from 'react';

import { StoreProvider, useStore } from './context/StoreContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { CustomerAuthProvider } from './context/CustomerAuthContext.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';

import StoreNavBar from './components/store/StoreNavBar.jsx';
import StoreFooter from './components/store/StoreFooter.jsx';
import MobileBottomNav from './components/store/MobileBottomNav.jsx';
import StoreHome from './pages/store/StoreHome.jsx';
import StoreCategoryPage from './pages/store/StoreCategoryPage.jsx';
import StoreProductPage from './pages/store/StoreProductPage.jsx';
import CartPage from './pages/store/CartPage.jsx';
import CheckoutPage from './pages/store/CheckoutPage.jsx';
import PaymentPage from './pages/store/PaymentPage.jsx';
import OrderViewPage from './pages/store/OrderViewPage.jsx';
import PendingPayBanner from './components/store/PendingPayBanner.jsx';
import PendingPayModal from './components/store/PendingPayModal.jsx';
import OfferPopup from './components/store/OfferPopup.jsx';
import AccountPage from './pages/store/AccountPage.jsx';
import PolicyPage from './pages/store/PolicyPage.jsx';
import FaqPage from './pages/store/FaqPage.jsx';
import WishlistPage from './pages/store/WishlistPage.jsx';
import StoreNotFound from './pages/store/StoreNotFound.jsx';
import StoreLoader from './components/store/StoreLoader.jsx';
import HappyCustomersPage from './pages/store/HappyCustomersPage.jsx';
import { storeLayout } from './components/store/storeLayouts.js';

import ScrollToTop from './components/ScrollToTop.jsx';
import RouteTracker from './components/RouteTracker.jsx';
import { useScrollReveal } from './hooks/useScrollReveal.js';

async function loadPreline() {
  return import('preline/dist/index.js');
}

// On localhost the tenant is carried by ?store=slug — but a shopper who copies
// or shares the URL /p/watches/28440 without that query gets "Store not found".
// Keep the query in the address bar after every navigation so every copied
// URL is a shareable, deep-link-safe URL. Skipped in production (subdomains
// resolve natively; a subdomain URL is already shareable).
function useShareableTenantUrl(slug: string | undefined) {
  const location = useLocation();
  useEffect(() => {
    if (!slug) return;
    const host = window.location.hostname;
    const isLocalHost = host === 'localhost' || host === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(host);
    if (!isLocalHost) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('store') === slug) return;
    params.set('store', slug);
    const q = params.toString();
    const url = `${window.location.pathname}${q ? '?' + q : ''}${window.location.hash}`;
    window.history.replaceState(null, '', url);
  }, [slug, location.pathname, location.search]);
}

function AppShell() {
  const location = useLocation();
  const { status, slug, config } = useStore();

  useShareableTenantUrl(slug);
  useScrollReveal();

  // Smooth (inertia) wheel scrolling. Smooths the native window scroll, so the
  // reveal footer, sticky nav and mobile bottom nav keep working. Touch stays
  // native (no touch smoothing). Skips any nested scrollable element — dropdowns,
  // drawers, filter lists — so wheeling inside them scrolls THEM, not the page.
  // Off entirely for prefers-reduced-motion.
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canScroll = (el: HTMLElement) => {
      const oy = getComputedStyle(el).overflowY;
      return (oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1;
    };
    const lenis = new Lenis({
      smoothWheel: true,
      autoRaf: true,
      prevent: (node) => {
        for (let el: HTMLElement | null = node; el && el !== document.body; el = el.parentElement) {
          if (el.hasAttribute('data-lenis-prevent') || canScroll(el)) return true;
        }
        return false;
      },
    });
    (window as any).__lenis = lenis; // so ScrollToTop can reset it in sync on route change
    return () => { lenis.destroy(); (window as any).__lenis = null; };
  }, []);

  // "Reveal footer": the footer is pinned behind the page; the content sits on
  // top with a solid background and a bottom margin equal to the footer's height,
  // so scrolling the last stretch slides the content up off the fixed footer.
  const footerRef = useRef<HTMLDivElement>(null);
  const [footerH, setFooterH] = useState(0);
  useEffect(() => {
    const el = footerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setFooterH(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => { ro.disconnect(); window.removeEventListener('resize', update); };
  }, [status, config?.preset]);

  // Tab title + favicon from the vendor's branding (favicon_url, else the logo).
  useEffect(() => {
    if (config?.store_name) document.title = config.store_name;
    const icon = config?.favicon_url || config?.logo_url;
    if (icon) {
      let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
      if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
      link.href = icon;
    }
  }, [config?.store_name, config?.favicon_url, config?.logo_url]);

  useEffect(() => {
    const initPreline = async () => {
      await loadPreline();
      if (window.HSStaticMethods && typeof window.HSStaticMethods.autoInit === 'function') {
        window.HSStaticMethods.autoInit();
      }
    };
    initPreline();
  }, [location.pathname]);

  // Branded intro loader: plays on a fresh top-level load of the homepage OR a
  // product page — so a product opened in a new tab shows the store intro instead
  // of a blank flash. Covers the config fetch, then reveals the page. Not inside an
  // iframe (the portal's layout-gallery previews would show only this).
  // 'not-found' isn't transient → straight to the store's 404.
  const [showIntro] = useState(() => {
    const p = window.location.pathname;
    return (p === '/' || p.startsWith('/p/')) && window.self === window.top;
  });
  const loader = showIntro && status !== 'not-found' ? <StoreLoader /> : null;
  // Some layouts cover the whole store: palette + fonts for every page, and a footer
  // that scrolls normally instead of being revealed from behind the page.
  const layout = storeLayout(config);
  const content =
    status === 'loading' ? <div className="min-h-screen" />
    : status !== 'ready' ? <StoreNotFound reason={status} />
    : (
    <CartProvider>
      <WishlistProvider>
        <CustomerAuthProvider>
          <ScrollToTop />
          <RouteTracker />
          {/* content sits ON TOP of the fixed footer; its solid background hides
              the footer until the page is scrolled to the very bottom */}
          <div style={{ position: 'relative', zIndex: 1, background: 'var(--color-paper, #ffffff)', marginBottom: layout ? 0 : footerH }}>
            <StoreNavBar />
            <PendingPayBanner />
            <PendingPayModal />
            <OfferPopup />
            <Routes>
              <Route path="/" element={<StoreHome />} />
              <Route path="/c/:category" element={<StoreCategoryPage />} />
              <Route path="/search" element={<StoreCategoryPage />} />
              <Route path="/p/:dbName/:id" element={<StoreProductPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/pay/:orderNo" element={<PaymentPage />} />
              <Route path="/o/:orderNo" element={<OrderViewPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/policy/:kind" element={<PolicyPage />} />
              <Route path="/happy-customers" element={<HappyCustomersPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          {/* fixed, behind everything — revealed as the content slides up. Extra
              bottom padding on mobile so its last line clears the bottom nav. */}
          {layout ? <layout.Footer /> : <div ref={footerRef} className="pb-[64px] md:pb-0" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 0 }}>
            <StoreFooter />
          </div>}
          <MobileBottomNav />
        </CustomerAuthProvider>
      </WishlistProvider>
    </CartProvider>
    );

  return (
    <div className={layout?.cls} style={layout?.vars(config?.theme) as React.CSSProperties}>
      {layout && <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=${layout.fonts}&display=swap`} />}
      {loader}{content}
    </div>
  );
}

const App = () => (
  <StoreProvider>
    <AppShell />
  </StoreProvider>
);

export default App
