import { useEffect } from 'react';

export interface PageSeoConfig {
  title: string;
  description: string;
  image?: string;
  ogType?: 'website' | 'product';
  robots?: string;
  canonicalPath?: string;
  jsonLd?: Record<string, unknown>;
}

function setMetaTag(
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  let el = document.querySelector<HTMLMetaElement>(
    `meta[${attrName}="${attrValue}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(url: string): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function setJsonLdScript(data: Record<string, unknown>): void {
  let script = document.getElementById(
    'doubleone-ld-json'
  ) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'doubleone-ld-json';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function resolveAbsoluteUrl(pathOrUrl: string): string {
  if (!pathOrUrl) {
    return `${window.location.origin}/src/assets/images/hero_streetwear_campaign_1796044281872.jpg`;
  }
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${window.location.origin}${normalized}`;
}

export function usePageSeo(config: PageSeoConfig | null): void {
  useEffect(() => {
    if (!config) return;

    const canonicalUrl = `${window.location.origin}${
      config.canonicalPath ?? window.location.pathname
    }`;
    const imageUrl = resolveAbsoluteUrl(
      config.image ||
        '/src/assets/images/hero_streetwear_campaign_1796044281872.jpg'
    );

    document.title = config.title;
    setCanonicalLink(canonicalUrl);

    setMetaTag('name', 'description', config.description);
    setMetaTag('name', 'robots', config.robots || 'index, follow');

    setMetaTag('property', 'og:type', config.ogType || 'website');
    setMetaTag('property', 'og:title', config.title);
    setMetaTag('property', 'og:description', config.description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', imageUrl);

    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', config.title);
    setMetaTag('name', 'twitter:description', config.description);
    setMetaTag('name', 'twitter:image', imageUrl);

    if (config.jsonLd) {
      setJsonLdScript(config.jsonLd);
    }
  }, [config]);
}
