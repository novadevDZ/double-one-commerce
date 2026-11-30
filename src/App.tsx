import React from 'react';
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

function AppRouter() {
  const { currentPath } = useStore();
  const pathname = currentPath.split('?')[0];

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
