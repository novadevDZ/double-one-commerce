import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { ProductCard } from './ProductCard.tsx';

export function HomePage() {
  const { lang, t, navigate, categories, products, loading, settings } = useStore();
  const [activeTab, setActiveTab] = useState<'new' | 'best' | 'featured'>('new');

  const filteredProducts = products
    .filter((p) => {
      if (activeTab === 'new') return p.isNewArrival;
      if (activeTab === 'best') return p.isBestSeller;
      return p.isFeatured;
    })
    .slice(0, 6);

  const displayProducts =
    filteredProducts.length > 0 ? filteredProducts : products.slice(0, 6);

  return (
    <main>
      {/* 1. Editorial Hero Section */}
      <section className="border-b border-[#EAEAEA] bg-[#111111] text-white">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 px-6 sm:px-10 lg:px-14 py-14 lg:py-24 flex flex-col justify-between gap-10">
            <div className="space-y-6">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-neutral-400">
                {t.hero.kicker}
              </p>
              <h1
                className="font-display font-extrabold tracking-tight leading-[0.95] text-white"
                style={{
                  fontSize: 'clamp(2.5rem, 5vw, 4.5rem)',
                  textWrap: 'balance',
                }}
              >
                {t.hero.title}
              </h1>
              <p className="text-sm sm:text-base text-neutral-300 max-w-lg leading-relaxed">
                {t.hero.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-white text-[#111111] text-sm font-semibold hover:bg-[#EAEAEA] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/shop?sort=newest')}
                className="inline-flex items-center gap-2 px-5 py-3.5 border border-white/25 text-white text-sm font-medium hover:border-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t.hero.ctaSecondary}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[360px] sm:min-h-[460px] lg:min-h-[600px] bg-[#242424]">
            <img
              src="/src/assets/images/hero_streetwear_campaign_1796044281872.jpg"
              alt="DOUBLE ONE Streetwear Campaign"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:absolute lg:inset-0 object-cover object-center"
            />
          </div>
        </div>
      </section>

      {/* 2. Featured Drops & New Arrivals */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-20 border-b border-[#EAEAEA]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-[#EAEAEA]">
          <div className="flex items-center gap-1 p-1 bg-[#F5F5F3] border border-[#EAEAEA] self-start">
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'new'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#242424] hover:text-[#111111]'
              }`}
            >
              {t.sections.newArrivals}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('best')}
              className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'best'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#242424] hover:text-[#111111]'
              }`}
            >
              {t.sections.bestSellers}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('featured')}
              className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'featured'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#242424] hover:text-[#111111]'
              }`}
            >
              {t.sections.allFeatured}
            </button>
          </div>

          <a
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              navigate('/shop');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            <span>{t.sections.viewAll}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="space-y-3 animate-pulse">
                <div className="aspect-[4/3] bg-[#F5F5F3]" />
                <div className="h-4 w-1/3 bg-[#EAEAEA]" />
                <div className="h-5 w-2/3 bg-[#EAEAEA]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-8">
            {displayProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Shop By Category (8 Instagram Highlights) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-20 border-b border-[#EAEAEA]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
              {t.sections.categoriesTitle}
            </h2>
            <p className="mt-1.5 text-sm text-neutral-500">
              {t.sections.categoriesSubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-s border-[#EAEAEA]">
          {categories.map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/shop?category=${cat.slug}`)}
              className="group text-start p-6 sm:p-8 border-e border-b border-[#EAEAEA] bg-white hover:bg-[#111111] hover:text-white transition-colors duration-200 flex flex-col justify-between min-h-[140px]"
            >
              <span className="font-mono-tabular text-xs text-neutral-400 group-hover:text-neutral-400">
                0{idx + 1}.
              </span>
              <div className="mt-6 flex items-end justify-between gap-2">
                <div>
                  <div className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                    {lang === 'ar' ? cat.nameAr : cat.nameFr}
                  </div>
                  <div className="text-xs text-neutral-500 group-hover:text-neutral-300 mt-1 line-clamp-1">
                    {lang === 'ar' ? cat.descriptionAr : cat.descriptionFr}
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 shrink-0 opacity-40 group-hover:opacity-100 transition-opacity" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Brand Story & @double_one.dz Community Reference */}
      <section className="bg-[#F5F5F3]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">
              {t.sections.storyLabel}
            </p>
            <h2
              className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#111111]"
              style={{ textWrap: 'balance' }}
            >
              {t.sections.storyTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#242424] leading-relaxed max-w-xl">
              {t.sections.storyBody}
            </p>

            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-[#EAEAEA] max-w-lg tabular-nums">
              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
                  13.8K
                </div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  {lang === 'ar' ? 'متابع (مرجع إنستغرام)' : 'Abonnés (réf. IG)'}
                </div>
              </div>
              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
                  222
                </div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  {lang === 'ar' ? 'منشور (مرجع)' : 'Publications (réf.)'}
                </div>
              </div>
              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
                  69
                </div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  {lang === 'ar' ? 'ولاية معلنة' : 'Wilayas annoncées'}
                </div>
              </div>
            </div>

            <p className="text-xs text-neutral-500 border border-[#EAEAEA] bg-white px-4 py-3 max-w-xl">
              {t.sections.demoDisclaimer}
            </p>

            <div className="pt-1">
              <a
                href={settings?.instagramUrl || 'https://instagram.com/double_one.dz'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#111111] text-white text-xs font-semibold hover:bg-[#242424] transition-colors"
              >
                <span>{t.sections.instagramCta}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="aspect-[4/3] bg-white border border-[#EAEAEA] overflow-hidden">
              <img
                src="/src/assets/images/product_oversized_hoodie_1796044282290.jpg"
                alt="DOUBLE ONE Oversized Hoodie"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] bg-white border border-[#EAEAEA] overflow-hidden">
              <img
                src="/src/assets/images/product_baggy_denim_jogger_1796044283718.jpg"
                alt="DOUBLE ONE Baggy Denim"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] bg-white border border-[#EAEAEA] overflow-hidden">
              <img
                src="/src/assets/images/product_zip_up_hoodie_1796044283161.jpg"
                alt="DOUBLE ONE Zip Up"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] bg-white border border-[#EAEAEA] overflow-hidden">
              <img
                src="/src/assets/images/product_oversized_pull_1796044283696.jpg"
                alt="DOUBLE ONE Crewneck Pull"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
