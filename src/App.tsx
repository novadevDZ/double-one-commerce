import React, { useMemo } from 'react';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { Header } from './components/shared/Header.tsx';
import { Footer } from './components/shared/Footer.tsx';
import { HomePage } from './components/storefront/HomePage.tsx';
import { ShopPage } from './components/storefront/ShopPage.tsx';
import { ProductDetailPage } from './components/storefront/ProductDetailPage.tsx';
import { CartDrawer } from './components/storefront/CartDrawer.tsx';
import { CheckoutPage } from './components/storefront/CheckoutPage.tsx';
import { OrderConfirmationPage } from './components/storefront/OrderConfirmationPage.tsx';
import { AdminGate } from './components/admin/AdminGate.tsx';
import { resolveAbsoluteUrl, usePageSeo, type PageSeoConfig } from './lib/seo.ts';

function AppRouter() {
  const { currentPath, lang } = useStore();
  const pathname = currentPath.split('?')[0];
  const isProductRoute = pathname.startsWith('/product/');
  const isAr = lang === 'ar';

  const routeSeo = useMemo<PageSeoConfig | null>(() => {
    // ProductDetailPage sets its own Product-specific SEO & JSON-LD once loaded
    if (isProductRoute) return null;

    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      return {
        title: isAr
          ? 'DOUBLE ONE — لوحة الإدارة الخاصة'
          : 'DOUBLE ONE — Console Propriétaire',
        description: isAr
          ? 'لوحة الإدارة الخاصة بمتجر DOUBLE ONE.'
          : 'Console privée de gestion DOUBLE ONE.',
        robots: 'noindex, nofollow',
        canonicalPath: '/admin',
      };
    }

    if (pathname === '/shop') {
      return {
        title: isAr
          ? 'المتجر — DOUBLE ONE | ستريت وير وأوفرسايز'
          : 'Boutique — DOUBLE ONE | Hoodies, Pulls, Baggy & Zip Up',
        description: isAr
          ? 'تصفح تشكيلة DOUBLE ONE الكاملة من الهوديز والكنزات والباغي مع الدفع عند الاستلام في الجزائر.'
          : 'Parcourez la collection complète DOUBLE ONE : hoodies oversize, pulls, zip-ups, joggers et denim baggy à Alger.',
        canonicalPath: '/shop',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: isAr ? 'متجر DOUBLE ONE' : 'Boutique DOUBLE ONE',
          url: resolveAbsoluteUrl('/shop'),
          isPartOf: {
            '@type': 'WebSite',
            name: 'DOUBLE ONE',
            url: window.location.origin,
          },
        },
      };
    }

    if (pathname === '/checkout') {
      return {
        title: isAr
          ? 'إتمام الطلب — DOUBLE ONE'
          : 'Finaliser la commande — DOUBLE ONE',
        description: isAr
          ? 'أكمل طلبك من DOUBLE ONE مع التوصيل والدفع عند الاستلام.'
          : 'Finalisez votre commande DOUBLE ONE avec livraison et paiement à la livraison (COD).',
        robots: 'noindex, nofollow',
        canonicalPath: '/checkout',
      };
    }

    if (pathname === '/order-confirmed') {
      return {
        title: isAr
          ? 'تأكيد الطلب — DOUBLE ONE'
          : 'Commande confirmée — DOUBLE ONE',
        description: isAr
          ? 'تم تسجيل طلبك في متجر DOUBLE ONE.'
          : 'Votre commande DOUBLE ONE a bien été enregistrée.',
        robots: 'noindex, nofollow',
        canonicalPath: '/order-confirmed',
      };
    }

    return {
      title: isAr
        ? 'DOUBLE ONE — ستريت وير وأوفرسايز | الجزائر'
        : 'DOUBLE ONE — Streetwear & Oversize Clothing | Alger',
      description: isAr
        ? 'اكتشف متجر DOUBLE ONE في باب الزوار، الجزائر: هوديز أوفرسايز، كنزات، زيب أب وجينز باغي مع الدفع عند الاستلام.'
        : 'Découvrez DOUBLE ONE à Bab Ezzouar, Alger : hoodies oversize, pulls, zip-ups et jeans baggy. Commandez en ligne avec paiement à la livraison.',
      canonicalPath: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ClothingStore',
        name: 'DOUBLE ONE',
        alternateName: 'DOUBLE ONE CLOTHING',
        url: window.location.origin,
        logo: resolveAbsoluteUrl('/icon-512.png'),
        image: resolveAbsoluteUrl(
          '/src/assets/images/hero_streetwear_campaign_1796044281872.jpg'
        ),
        priceRange: 'DZD',
        currenciesAccepted: 'DZD',
        paymentAccepted: 'Cash on Delivery',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Bab Ezzouar',
          addressRegion: 'Alger',
          addressCountry: 'DZ',
        },
        sameAs: ['https://instagram.com/double_one.dz'],
      },
    };
  }, [pathname, isProductRoute, isAr]);

  usePageSeo(routeSeo);

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <AdminGate />;
  }

  let pageContent: React.ReactNode = <HomePage />;
  if (pathname === '/shop') {
    pageContent = <ShopPage />;
  } else if (pathname.startsWith('/product/')) {
    const slug = pathname.replace('/product/', '').split('/')[0];
    pageContent = <ProductDetailPage slug={slug} />;
  } else if (pathname === '/checkout') {
    pageContent = <CheckoutPage />;
  } else if (pathname === '/order-confirmed') {
    pageContent = <OrderConfirmationPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      <Header />
      <div className="flex-1">{pageContent}</div>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
