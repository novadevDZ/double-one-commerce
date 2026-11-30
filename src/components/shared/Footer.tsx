import React from 'react';
import { Instagram, MapPin } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';

export function Footer() {
  const { lang, t, navigate, settings } = useStore();

  return (
    <footer className="border-t border-[#EAEAEA] bg-[#111111] text-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
          <div className="md:col-span-5 space-y-4">
            <div className="font-display text-2xl font-extrabold tracking-[0.16em] uppercase">
              {settings?.storeName || 'DOUBLE ONE'}
            </div>
            <p className="text-sm text-neutral-300 max-w-sm leading-relaxed">
              {t.footer.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-400 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {lang === 'ar'
                  ? settings?.locationAr || 'باب الزوار، الجزائر العاصمة'
                  : settings?.locationFr || 'Bab Ezzouar, Alger, Algérie'}
              </span>
              <span aria-hidden="true">·</span>
              <a
                href={settings?.instagramUrl || 'https://instagram.com/double_one.dz'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-white hover:underline"
              >
                <Instagram className="w-3.5 h-3.5" />
                {settings?.instagramHandle || '@double_one.dz'}
              </a>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
              {t.footer.navigation}
            </h4>
            <ul className="space-y-2 text-sm text-neutral-300">
              <li>
                <a
                  href="/shop"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/shop');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.shop}
                </a>
              </li>
              <li>
                <a
                  href="/shop?category=hoodies"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/shop?category=hoodies');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.hoodies}
                </a>
              </li>
              <li>
                <a
                  href="/shop?category=pulls"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/shop?category=pulls');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.pulls}
                </a>
              </li>
              <li>
                <a
                  href="/shop?category=baggy"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/shop?category=baggy');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.nav.baggy}
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
              {t.footer.info}
            </h4>
            <p className="text-xs text-neutral-400 leading-relaxed">
              {t.footer.demoNotice}
            </p>
            <div className="pt-2">
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/admin');
                }}
                className="text-xs font-medium text-neutral-300 underline underline-offset-4 hover:text-white"
              >
                {t.nav.owner}
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
          <span>
            © {new Date().getFullYear()} {t.footer.rights}
          </span>
          <span className="font-mono-tabular">
            {settings?.currency || 'DZD'} · COD
          </span>
        </div>
      </div>
    </footer>
  );
}
