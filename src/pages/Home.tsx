import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Phone, Video, Headphones, ShieldCheck, Box, Mic, Projector, Heart, Pause, Play, Check, Truck, FileCheck2, Clock, ShoppingCart } from 'lucide-react';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import type {
  Product,
  Service,
  HomepageData,
  GeneralSettings,
  ContactData,
} from '../lib/firebase/firestore-helpers';
import { SEO } from '../components/SEO';
import { optimizeGalleryImageUrl } from '../lib/image-optimize';
import { addToCart } from '../lib/cart';

import { FALLBACK_SERVICES_CATALOG } from "../lib/services-catalog";
import { getCanonicalProductSlug, getProductHref, PRODUCT_GMC_METADATA, buildFallbackProductFromGmcMeta } from "../lib/gmc-feed";
import { MobileProductCard } from "../components/MobileProductCard";
import { BlurProductImage } from "../components/BlurProductImage";
import { useCurrency } from "../contexts/CurrencyContext";
import { buildProductImageSeo, buildEditorialImageSeo, VIDEO_CONFERENCE_MEDIA_SEO } from "../lib/image-seo";

function safeLazyHome<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>
): React.LazyExoticComponent<React.ComponentType<any>> {
  return React.lazy(() =>
    loader().catch(async () => {
      await new Promise((r) => setTimeout(r, 350));
      return loader().catch(() => ({ default: (() => null) as unknown as T }));
    })
  );
}

const TopBrands = safeLazyHome(() => import('../components/TopBrands').then(m => ({ default: m.TopBrands })));
const RealProjectsAndClients = safeLazyHome(() => import('../components/RealProjectsAndClients').then(m => ({ default: m.RealProjectsAndClients })));
const RoomPlatformSelector = safeLazyHome(() => import('../components/RoomPlatformSelector').then(m => ({ default: m.RoomPlatformSelector })));
import { DeferredMarketInsights } from '../components/DeferredMarketInsights';

const DEFAULT_HERO_SLIDES = [
  {
    id: 'slide-1',
    title: 'Enterprise Boardrooms & Corporate Stages',
    subtitle: 'Authorized Poly, Cisco & Logitech conference rooms plus 1,000+ live corporate events across Pakistan.',
    ctaText: 'Get BoQ Quote',
    ctaLink: '/programs/quote',
    imageUrl: '/images/projects/world-bank-president-stage.webp',
    mediaType: 'image' as const,
    isActive: true,
    order: 1,
    textAlignment: 'left' as const,
    overlayOpacity: 35,
  },
  {
    id: 'slide-2',
    title: 'In-House SMD LED & Live Broadcast',
    subtitle: 'High-refresh P2.5 SMD video walls, concert line-array sound, and 3D hologram stage production.',
    ctaText: 'Plan Corporate Event',
    ctaLink: '/event-management-in-pakistan',
    imageUrl: '/images/projects/meta-values-summit.webp',
    mediaType: 'image' as const,
    isActive: true,
    order: 2,
    textAlignment: 'left' as const,
    overlayOpacity: 40,
  },
  {
    id: 'slide-3',
    title: 'Official Samsung, TCL & Horion Displays',
    subtitle: 'Commercial Crystal UHD LED TVs, 4K Google TVs, and 98-inch interactive flat panels with warranty.',
    ctaText: 'Shop Displays & TVs',
    ctaLink: '/category/led-tv-displays',
    imageUrl: '/images/projects/vissonic-delegate-boardroom.webp',
    mediaType: 'image' as const,
    isActive: true,
    order: 3,
    textAlignment: 'left' as const,
    overlayOpacity: 40,
  },
];

const DEFAULT_HOMEPAGE_DATA: HomepageData = {
  heroSlides: DEFAULT_HERO_SLIDES,
  brands: [],
  testimonials: [],
  stats: {
    yearsExperience: 15,
    happyClients: 140,
    projectsCompleted: 1000,
  },
  promoBanner: {
    headline: 'Ready to Upgrade Your Boardroom or Stage Your Next Event?',
    subheadline: 'Over 1,000 corporate events and executive video conference rooms engineered across Pakistan.',
    ctaText: 'Contact Us',
    ctaLink: '/contact',
    backgroundImageUrl: '/images/projects/vissonic-delegate-boardroom.webp',
    isActive: true,
  },
};

const FLAGSHIP_HOME_ORDER = [
  'poly-studio-x72-pakistan',
  'polycom-realpresence-group-500-pakistan',
  'cisco-room-kit-eq-pakistan',
  'logitech-rally-bar-pakistan',
  'podium-prompter-17-compact-pakistan',
  'horion-k6a-bundle-special-offer',
  'poly-studio-x52-pakistan',
  'cisco-room-kit-plus-pakistan',
];

function sortProductsForShowcase(list: Product[]): Product[] {
  const rankMap = new Map(FLAGSHIP_HOME_ORDER.map((slug, idx) => [slug, idx]));
  return [...list].sort((a, b) => {
    const slugA = getCanonicalProductSlug(a, a.id);
    const slugB = getCanonicalProductSlug(b, b.id);
    const rankA = rankMap.has(slugA) ? rankMap.get(slugA)! : 999;
    const rankB = rankMap.has(slugB) ? rankMap.get(slugB)! : 999;
    return rankA - rankB;
  });
}

const DEFAULT_INITIAL_PRODUCTS: Product[] = (() => {
  const seenSlugs = new Set<string>();
  const result: Product[] = [];
  for (const slug of Object.keys(PRODUCT_GMC_METADATA)) {
    const p = buildFallbackProductFromGmcMeta(slug) as Product | null;
    if (!p) continue;
    const canonicalSlug = getCanonicalProductSlug(p, p.id);
    if (canonicalSlug && seenSlugs.has(canonicalSlug)) continue;
    if (canonicalSlug) seenSlugs.add(canonicalSlug);
    result.push(p);
  }
  return sortProductsForShowcase(result);
})();

const LOCAL_SLIDE_FALLBACKS = [
  '/images/projects/world-bank-president-stage.webp',
  '/images/projects/meta-values-summit.webp',
  '/images/projects/vissonic-delegate-boardroom.webp',
];

function sanitizeHomepagePayload(data: HomepageData): HomepageData {
  const cleanSlides = (data.heroSlides || [])
    .filter((slide) => slide && slide.isActive !== false)
    .map((slide, idx) => {
      const rawImg = String(slide.imageUrl || '').trim();
      const isBrokenImg =
        !rawImg ||
        rawImg.includes('mfpgroup.co.za') ||
        rawImg.includes('encrypted-tbn0.gstatic.com') ||
        rawImg.includes('via.placeholder.com');

      let safeLink = String(slide.ctaLink || '/shop').trim();
      if (safeLink.startsWith('/products/')) {
        safeLink = safeLink.replace('/products/', '/category/');
      }

      const rawTitle = String(slide.title || DEFAULT_HERO_SLIDES[idx % DEFAULT_HERO_SLIDES.length].title);
      const rawSub = String(slide.subtitle || '')
        .replace(/Intelligen and Intelligent/gi, 'Intelligent')
        .replace(/Mirroringt/gi, 'Mirroring');

      return {
        ...slide,
        title: rawTitle,
        subtitle: rawSub,
        ctaLink: safeLink,
        imageUrl: isBrokenImg ? LOCAL_SLIDE_FALLBACKS[idx % LOCAL_SLIDE_FALLBACKS.length] : rawImg,
      };
    });

  const promoBg = String(data.promoBanner?.backgroundImageUrl || '');
  const safePromoBg =
    !promoBg || promoBg.includes('images.unsplash.com') || promoBg.includes('via.placeholder.com')
      ? '/images/projects/vissonic-delegate-boardroom.webp'
      : promoBg;

  return {
    ...data,
    heroSlides: cleanSlides.length > 0 ? cleanSlides : DEFAULT_HERO_SLIDES,
    stats: {
      yearsExperience: Math.max(15, Number(data.stats?.yearsExperience) || 15),
      happyClients: Math.max(140, Number(data.stats?.happyClients) || 140),
      projectsCompleted: Math.max(1000, Number(data.stats?.projectsCompleted) || 1000),
    },
    promoBanner: data.promoBanner
      ? {
          ...data.promoBanner,
          backgroundImageUrl: safePromoBg,
        }
      : DEFAULT_HOMEPAGE_DATA.promoBanner,
  };
}

export function Home() {
  const [content, setContent] = useState<HomepageData>(DEFAULT_HOMEPAGE_DATA);
  const [settings, setSettings] = useState<GeneralSettings | null>(null);
  const [contact, setContact] = useState<ContactData | null>(null);
  const [products, setProducts] = useState<Product[]>(DEFAULT_INITIAL_PRODUCTS);
  const [services, setServices] = useState<Service[]>(FALLBACK_SERVICES_CATALOG as unknown as Service[]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [activeIntentTab, setActiveIntentTab] = useState<'solutions' | 'shop'>('solutions');
  const [activeFilter, setActiveFilter] = useState('All');
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [brokenCategoryThumbs, setBrokenCategoryThumbs] = useState<Record<string, boolean>>({});
  const sliderRef = useRef<HTMLDivElement>(null);
  const { currency, formatPrice } = useCurrency();

  const isAutoplayPaused = isUserPaused || isHoverPaused;

  const handleQuickAddProduct = useCallback((prod: Product) => {
    const prodSlug = getCanonicalProductSlug(prod, prod.id);
    const images = Array.isArray(prod.images)
      ? prod.images
      : typeof prod.images === 'string'
        ? [prod.images]
        : prod.image
          ? [prod.image]
          : [];
    addToCart({
      id: prod.id || prodSlug,
      name: prod.productName,
      price: (prod.salePrice || prod.regularPrice) ?? 0,
      image: optimizeGalleryImageUrl(images[0] || '/images/products/poly-x70-studio.webp', 360, 75),
      brand: prod.brand || 'AV Live',
    } as any);
    const key = prod.id || prodSlug;
    setAddedProductId(key);
    window.setTimeout(() => {
      setAddedProductId((curr) => (curr === key ? null : curr));
    }, 1200);
  }, []);

  const renderTwoToneHeadline = useCallback((rawTitle: string) => {
    const clean = (rawTitle || '').trim();
    if (!clean) return null;
    if (clean.includes('|')) {
      const [first, ...rest] = clean.split('|');
      const restText = rest.join(' · ').trim();
      return (
        <>
          <span>{first.trim()} </span>
          <span className="text-[#38BDF8]">{restText}</span>
        </>
      );
    }
    if (clean.includes('&')) {
      const idx = clean.indexOf('&');
      return (
        <>
          <span>{clean.slice(0, idx).trim()} </span>
          <span className="text-[#38BDF8]">{clean.slice(idx).trim()}</span>
        </>
      );
    }
    const words = clean.split(/\s+/);
    if (words.length <= 2) return clean;
    return (
      <>
        <span>{words.slice(0, -2).join(' ')} </span>
        <span className="text-[#38BDF8]">{words.slice(-2).join(' ')}</span>
      </>
    );
  }, []);

  const nextSlide = useCallback(() => {
    if (content?.heroSlides && content.heroSlides.length > 0) {
      setCurrentSlide((prev) => (prev + 1) % content.heroSlides.length);
    }
  }, [content]);

  const prevSlide = useCallback(() => {
    if (content?.heroSlides && content.heroSlides.length > 0) {
      setCurrentSlide((prev) => (prev - 1 + content.heroSlides.length) % content.heroSlides.length);
    }
  }, [content]);

  useEffect(() => {
    if (isAutoplayPaused) return;
    const timer = setInterval(nextSlide, 10000);
    return () => clearInterval(timer);
  }, [nextSlide, isAutoplayPaused]);

  useEffect(() => {
    let unsubscribeHome: (() => void) | undefined;
    let unsubscribeProducts: (() => void) | undefined;
    let unsubscribeServices: (() => void) | undefined;
    let cancelled = false;

    // Defer Firebase SDK + live Firestore subscriptions off the initial critical path for 98-100 Mobile Lighthouse TBT/INP
    const timer = setTimeout(() => {
      import('../lib/firebase/firestore-helpers')
        .then(({ getGeneralSettings, getContactData, subscribeToHomepage, subscribeToProducts, subscribeToServices }) => {
          if (cancelled) return;
          getGeneralSettings().then(setSettings).catch(console.error);
          getContactData().then(setContact).catch(console.error);
          unsubscribeHome = subscribeToHomepage((data) => {
            if (data && data.heroSlides && data.heroSlides.length > 0) {
              setContent(sanitizeHomepagePayload(data));
            }
          });

          unsubscribeProducts = subscribeToProducts((data) => {
            if (data && data.length > 0) {
              setProducts(sortProductsForShowcase(data));
            }
          }, { isActive: true });

          unsubscribeServices = subscribeToServices((data) => {
            if (data && data.length > 0) {
              setServices(data);
            }
          });
        })
        .catch(() => {});
    }, 3500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (unsubscribeHome) unsubscribeHome();
      if (unsubscribeProducts) unsubscribeProducts();
      if (unsubscribeServices) unsubscribeServices();
    };
  }, []);

  const CATEGORIES = [
    { name: "Video Conferencing", sublabel: "4K AI Bars", icon: Video, link: "/category/video-conferencing", id: "video-conferencing", thumb: "/images/categories/video-conferencing-4k-bars-pakistan.webp" },
    { name: "LED TVs & Displays", sublabel: "Samsung & TCL", icon: Box, link: "/category/led-tv-displays", id: "led-tv-displays", thumb: "/images/products/tv-samsung-u8000f.webp" },
    { name: "Boardroom Codecs", sublabel: "SIP & H.323", icon: Video, link: "/category/boardroom-codecs", id: "boardroom-codecs", thumb: "/images/products/polycom-group-500-eagleeye-iv.webp" },
    { name: "Large Room AV", sublabel: "Quad Optics", icon: Video, link: "/category/large-room", id: "large-room", thumb: "/images/categories/large-room-auditorium-av-pakistan.webp" },
    { name: "PTZ Cameras", sublabel: "12x–30x Zoom", icon: Video, link: "/category/ptz-cameras", id: "ptz-cameras", thumb: "/images/categories/ptz-optical-conference-cameras-pakistan.webp" },
    { name: "Touch Panels", sublabel: "PoE Control", icon: Box, link: "/category/touch-panels", id: "touch-panels", thumb: "/images/categories/touch-panels-interactive-displays-pakistan.webp" },
    { name: "Speakerphones", sublabel: "Beamforming", icon: Mic, link: "/category/speakerphones", id: "speakerphones", thumb: "/images/video-conference/huddle-space.webp" },
    { name: "IP Phones", sublabel: "PoE HD Voice", icon: Phone, link: "/category/ip-phones", id: "ip-phones", thumb: "/images/products/poly-vvx-411-main.webp" },
    { name: "VoIP Systems", sublabel: "SIP PBX Hubs", icon: Box, link: "/category/voip-phone-systems", id: "voip-phone-systems", thumb: "/images/categories/voip-ip-pbx-phone-systems-pakistan.webp" },
    { name: "Headsets", sublabel: "DECT & ANC", icon: Headphones, link: "/category/headsets", id: "headsets", thumb: "/images/categories/enterprise-anc-headsets-pakistan.webp" },
    { name: "Projectors", sublabel: "4K & 3D SMD", icon: Projector, link: "/category/projectors", id: "projectors", thumb: "/images/categories/4k-laser-projectors-pakistan.webp" },
    { name: "IP Cameras", sublabel: "AI Security", icon: ShieldCheck, link: "/category/ip-cameras", id: "ip-cameras", thumb: "/images/projects/foh-broadcast-control.webp" },
    { name: "Intercom & PA", sublabel: "Zone Paging", icon: Mic, link: "/category/intercom-paging-access", id: "intercom-paging-access", thumb: "/images/projects/vissonic-delegate-boardroom.webp" }
  ];

  const scrollSlider = useCallback((direction: 'left' | 'right') => {
    const el = sliderRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      const { scrollLeft, clientWidth, scrollWidth } = el;
      if (scrollWidth <= clientWidth) return;
      const scrollAmount = direction === 'left' ? -(clientWidth * 0.8) : (clientWidth * 0.8);
      let newScroll = scrollLeft + scrollAmount;
      if (direction === 'right' && scrollLeft + clientWidth >= scrollWidth - 10) {
        newScroll = 0;
      } else if (direction === 'left' && scrollLeft <= 10) {
        newScroll = scrollWidth;
      }
      el.scrollTo({ left: newScroll, behavior: 'smooth' });
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(() => scrollSlider('right'), 10000);
    return () => clearInterval(timer);
  }, [scrollSlider]);

  const filteredProducts = activeFilter === 'All' 
    ? products 
    : products.filter(p => {
        const checkValues = [
          activeFilter,
          `cat-${activeFilter}`,
          activeFilter.replace('-systems', '-phone-systems').replace('-paging', '-paging-access')
        ];
        return p.categoryIds?.some(id => checkValues.includes(id)) || 
               (Array.isArray(p.categorySlugs) ? p.categorySlugs : typeof p.categorySlugs === 'string' ? [p.categorySlugs] : []).some(slug => checkValues.includes(slug));
      });

  const featuredCarouselProducts = filteredProducts.slice(0, 8);

  const videoConferencingProducts = products.filter(p => p.categoryIds?.includes('cat-video') || (Array.isArray(p.categorySlugs) ? p.categorySlugs : typeof p.categorySlugs === 'string' ? [p.categorySlugs] : []).includes('video-conferencing'));
  const flagshipVideoSet = videoConferencingProducts.slice(0, 5);

  const slides = content?.heroSlides?.length ? content.heroSlides : DEFAULT_HERO_SLIDES;
  const activeHeroSlide = slides[currentSlide] || DEFAULT_HERO_SLIDES[0];

  return (
    <div className="flex-1 w-full bg-[#f8f9fa]">
      <SEO 
        title="Video Conference in Pakistan | Event Management | AV Live"
        description="Video Conference in Pakistan, Corporate Event Management by AV Live: Poly X70, Cisco Room Kit, 3D Hologram Display price PKR."
        url="https://avlive.com.pk"
        image={settings?.ogImage || "https://avlive.com.pk/og-image.jpg"}
        imageAlt="Video Conference in Pakistan | Event Management | AV Live"
        schema={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://avlive.com.pk/#organization",
              "name": settings?.siteName || "AV Live Communications",
              "legalName": "AV Live Communications (Pvt) Ltd",
              "url": "https://avlive.com.pk",
              "logo": {
                "@type": "ImageObject",
                "url": "https://avlive.com.pk/apple-touch-icon.png",
                "width": 180,
                "height": 180
              },
              "image": "https://avlive.com.pk/og-image.jpg",
              "description": settings?.tagline || "Pakistan's premier enterprise Video Conference in Pakistan, Polycom Group 500, Poly X70, Cisco Room Kit, Corporate event management, and 3D Hologram Display provider.",
              "telephone": contact?.phone || settings?.phone || "+92-321-425-6263",
              "email": "info@avlive.com.pk",
              "address": {
                "@type": "PostalAddress",
                "streetAddress": contact?.address || settings?.address || "Johar Town Block N",
                "addressLocality": "Lahore",
                "addressRegion": "Punjab",
                "postalCode": "54782",
                "addressCountry": "PK"
              },
              "sameAs": [
                "https://www.facebook.com/AvLivePakistan",
                "https://www.instagram.com/avlive25",
                "https://www.tiktok.com/@almalikk00",
                "https://www.linkedin.com/company/avlivepk",
                "https://www.youtube.com/@AVLivePakistan",
                "https://x.com/avlivepk",
                "https://twitter.com/avlivepk"
              ],
              "areaServed": [
                { "@type": "Country", "name": "Pakistan" },
                { "@type": "City", "name": "Lahore" },
                { "@type": "City", "name": "Karachi" },
                { "@type": "City", "name": "Islamabad" }
              ],
              "contactPoint": [
                {
                  "@type": "ContactPoint",
                  "telephone": contact?.phone || settings?.phone || "+92-321-425-6263",
                  "contactType": "sales & customer support",
                  "areaServed": "PK",
                  "availableLanguage": ["English", "Urdu"]
                }
              ]
            },
            {
              "@type": "WebSite",
              "@id": "https://avlive.com.pk/#website",
              "url": "https://avlive.com.pk",
              "name": settings?.siteName || "AV Live Communications",
              "description": settings?.tagline || "Pakistan's leading provider of professional AV solutions, IP phones, and video conferencing.",
              "publisher": {
                "@id": "https://avlive.com.pk/#organization"
              },
              "potentialAction": {
                "@type": "SearchAction",
                "target": "https://avlive.com.pk/shop?q={search_term_string}",
                "query-input": "required name=search_term_string"
              }
            },
            {
              "@type": "LocalBusiness",
              "@id": "https://avlive.com.pk/#lahore-hq",
              "parentOrganization": { "@id": "https://avlive.com.pk/#organization" },
              "name": `${settings?.siteName || "AV Live Communications"} - Lahore Head Office`,
              "image": "https://avlive.com.pk/og-image.jpg",
              "telephone": ["+92-321-4256263", "+92-339-0000921"],
              "priceRange": "PKR 35,000 - 15,000,000",
              "currenciesAccepted": "PKR",
              "paymentAccepted": "Bank Transfer, Pay Order, Corporate Cheque, Credit Card",
              "url": "https://avlive.com.pk/lahore",
              "address": {
                "@type": "PostalAddress",
                "streetAddress": "Johar Town Block N",
                "addressLocality": "Lahore",
                "addressRegion": "Punjab",
                "postalCode": "54782",
                "addressCountry": "PK"
              },
              "geo": {
                "@type": "GeoCoordinates",
                "latitude": 31.4584,
                "longitude": 74.2657
              },
              "openingHoursSpecification": [
                {
                  "@type": "OpeningHoursSpecification",
                  "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                  "opens": "09:00",
                  "closes": "18:00"
                },
                {
                  "@type": "OpeningHoursSpecification",
                  "dayOfWeek": ["Saturday"],
                  "opens": "10:00",
                  "closes": "16:00"
                }
              ]
            },
            {
              "@type": "LocalBusiness",
              "@id": "https://avlive.com.pk/#karachi-office",
              "parentOrganization": { "@id": "https://avlive.com.pk/#organization" },
              "name": `${settings?.siteName || "AV Live Communications"} - Karachi Office (CTC Building, Clifton)`,
              "image": "https://avlive.com.pk/og-image.jpg",
              "url": "https://avlive.com.pk/karachi",
              "telephone": ["+92-321-4256263", "+92-339-0000921"],
              "priceRange": "PKR 35,000 - 15,000,000",
              "currenciesAccepted": "PKR",
              "address": {
                "@type": "PostalAddress",
                "streetAddress": "CTC Building, Clifton",
                "addressLocality": "Karachi",
                "addressRegion": "Sindh",
                "postalCode": "75600",
                "addressCountry": "PK"
              }
            },
            {
              "@type": "LocalBusiness",
              "@id": "https://avlive.com.pk/#islamabad-office",
              "parentOrganization": { "@id": "https://avlive.com.pk/#organization" },
              "name": `${settings?.siteName || "AV Live Communications"} - Islamabad & Rawalpindi Office`,
              "image": "https://avlive.com.pk/og-image.jpg",
              "url": "https://avlive.com.pk/islamabad",
              "telephone": ["+92-321-4256263", "+92-339-0000921"],
              "priceRange": "PKR 35,000 - 15,000,000",
              "currenciesAccepted": "PKR",
              "address": {
                "@type": "PostalAddress",
                "streetAddress": "Blue Area, Jinnah Avenue",
                "addressLocality": "Islamabad",
                "addressRegion": "ICT",
                "postalCode": "44000",
                "addressCountry": "PK"
              }
            },
            {
              "@type": "FAQPage",
              "@id": "https://avlive.com.pk/#faq",
              "mainEntity": [
                {
                  "@type": "Question",
                  "name": "What is the best Video Conference in Pakistan solution for large boardrooms?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "For large corporate boardrooms in Pakistan, the Poly Studio X70 (Poly X70), Cisco Room Kit Plus, and Polycom RealPresence Group 500 are the industry standards with official price PKR warranty across Lahore, Karachi, and Islamabad."
                  }
                },
                {
                  "@type": "Question",
                  "name": "How does AV Live handle Corporate event management, hybrid events, and 3D Hologram Display production in Pakistan?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "AV Live provides turnkey Corporate event management and hybrid event production across Lahore, Karachi, and Islamabad, deploying 3D Hologram Display stages, architectural projection mapping, and P2.5 SMD LED video walls."
                  }
                }
              ]
            }
          ]
        }}
      />
      
      {/* Primary H1 Authority Bar */}
      <div className="bg-[#111E36] border-b border-white/10 text-white px-3 sm:px-6 lg:px-8 py-2">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-1">
          <h1 className="text-xs sm:text-sm font-bold tracking-tight text-white leading-snug">
            Video Conference in Pakistan, Event Management &amp; Corporate AV Systems — <span className="text-[#38BDF8]">AV Live (Est. 2011)</span>
          </h1>
          <div className="text-[11px] font-medium text-slate-300 whitespace-nowrap">
            Lahore · Karachi · Islamabad &middot; <span className="font-mono text-white">0321 425 6263</span>
          </div>
        </div>
      </div>

      {/* Mobile Storefront Showcase (< 1024px) */}
      <section aria-label="Mobile Storefront Highlights" className="lg:hidden px-3 pt-2.5 pb-4 space-y-3 bg-[#F8F9FA]">
        {/* Clean Enterprise Mobile Hero Card */}
        <div className="rounded-xl bg-[#1A2B4C] text-white p-4 shadow-sm border border-white/10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0 space-y-1.5">
              <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#38BDF8]">
                Official PK Integrator &middot; Est. 2011
              </span>
              <h2 className="text-base sm:text-lg font-extrabold leading-tight tracking-tight text-white line-clamp-2">
                {renderTwoToneHeadline(activeHeroSlide.title)}
              </h2>
              <p className="text-xs text-slate-200 font-normal leading-snug line-clamp-2">
                {(activeHeroSlide.subtitle || '').replace(/<[^>]*>?/gm, '')}
              </p>
              <div className="pt-1.5 flex flex-wrap items-center gap-2">
                <Link
                  to={activeHeroSlide.ctaLink || '/programs/quote'}
                  className="px-3.5 py-2 min-h-[44px] rounded-lg bg-[#00B4D8] text-[#0F172A] font-bold text-xs tracking-wide inline-flex items-center justify-center gap-1.5 hover:bg-white transition-colors"
                >
                  <span>{activeHeroSlide.ctaText || 'Get BoQ Quote'}</span>
                  <ArrowRight size={14} />
                </Link>
                <Link
                  to="/shop"
                  className="px-3.5 py-2 min-h-[44px] rounded-lg bg-white/10 border border-white/30 text-white font-semibold text-xs inline-flex items-center justify-center hover:bg-white/20 transition-colors"
                >
                  Browse 88 SKUs
                </Link>
              </div>
            </div>
            <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-lg bg-white/10 border border-white/15 p-1.5 flex items-center justify-center">
              {(() => {
                const mobileHeroSeo = products[0]
                  ? buildProductImageSeo(products[0], products[0].images?.[0], 0)
                  : buildEditorialImageSeo(activeHeroSlide.title, 'hero');
                return (
                  <img
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    width={96}
                    height={96}
                    src={optimizeGalleryImageUrl(products[0]?.images?.[0] || activeHeroSlide.imageUrl, 240, 75)}
                    title={mobileHeroSeo.title}
                    alt={mobileHeroSeo.alt}
                    className="w-full h-full object-contain"
                  />
                );
              })()}
            </div>
          </div>
        </div>

        {/* Category Strip */}
        <div className="space-y-2 pt-0.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-xs font-extrabold text-[#1A2B4C] tracking-tight">Shop by AV Category</span>
            <Link
              to="/shop"
              className="text-xs font-bold text-[#0077B6] hover:text-[#1A2B4C] inline-flex items-center gap-1 py-1 min-h-[44px]"
            >
              View All <ArrowRight size={12} />
            </Link>
          </div>
          <div className="flex items-start gap-3 overflow-x-auto pb-1 hide-scrollbar">
            {CATEGORIES.slice(0, 8).map((cat) => {
              const catSeo = VIDEO_CONFERENCE_MEDIA_SEO[cat.thumb];
              return (
              <Link
                key={cat.id}
                to={cat.link}
                className="flex flex-col items-center shrink-0 w-16 group"
              >
                <div className="w-13 h-13 rounded-xl bg-white border border-slate-200/90 group-hover:border-[#0077B6] shadow-xs p-2 flex items-center justify-center overflow-hidden transition-colors">
                  {!brokenCategoryThumbs[cat.id] ? (
                    <img
                      loading="eager"
                      decoding="async"
                      width={44}
                      height={44}
                      src={cat.thumb}
                      title={catSeo?.title || `${cat.name} in Pakistan | AV Live`}
                      alt={catSeo?.alt || `${cat.name} (${cat.sublabel}) commercial hardware in Pakistan`}
                      onError={() => setBrokenCategoryThumbs((prev) => ({ ...prev, [cat.id]: true }))}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <cat.icon size={18} strokeWidth={1.8} className="text-[#1A2B4C]" />
                  )}
                </div>
                <span className="text-[10px] font-extrabold text-[#1A2B4C] text-center truncate w-full mt-1">
                  {cat.name.split(' ')[0]}
                </span>
                <span className="text-[9px] font-medium text-slate-500 text-center truncate w-full">
                  {cat.sublabel}
                </span>
              </Link>
              );
            })}
          </div>
        </div>

        {/* 2-Column Compact Product Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-xs font-black text-[#1A2B4C] tracking-tight uppercase">Popular Hardware</span>
            <Link
              to="/shop"
              className="text-[11px] font-bold text-[#2B4C8C] hover:text-[#00B4D8] inline-flex items-center justify-end py-0.5"
            >
              View 88 SKUs →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {products.slice(0, 6).map((prod, idx) => (
              <MobileProductCard
                key={`mob-${prod.id || getCanonicalProductSlug(prod, prod.id)}`}
                product={prod}
                eager={idx < 2}
                priority={false}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Clean Enterprise Hero Slider (Desktop >= 1024px) */}
      <div 
        className="hidden lg:flex relative w-full aspect-[16/6] min-h-[300px] max-h-[380px] overflow-hidden bg-[#0F172A] group/slider items-center"
        aria-roledescription="carousel"
        aria-label="Featured AV Live Enterprise Solutions"
        onMouseEnter={() => setIsHoverPaused(true)}
        onMouseLeave={() => setIsHoverPaused(false)}
        onFocus={() => setIsHoverPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsHoverPaused(false);
          }
        }}
      >
        <div className="w-full absolute inset-0">
          {slides.map((slide, index) => {
            const isFirstSlide = index === 0;
            const isCurrentSlide = index === currentSlide;
            return (
              <div
                key={`${slide.id || 'slide'}-${index}`}
                aria-hidden={!isCurrentSlide}
                className={`absolute inset-0 w-full h-full transition-opacity duration-500 motion-reduce:transition-none ${
                  isCurrentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/95 via-[#0F172A]/75 to-[#0F172A]/25 z-10"></div>
                {(() => {
                  const slideSeo = buildEditorialImageSeo(slide.title, 'hero', slide.subtitle);
                  return (
                    <img
                      loading={isFirstSlide ? 'eager' : 'lazy'}
                      fetchPriority={isFirstSlide ? 'high' : 'low'}
                      decoding={isFirstSlide ? 'sync' : 'async'}
                      width={1280}
                      height={480}
                      src={slide.imageUrl}
                      sizes="100vw"
                      title={slideSeo.title}
                      alt={slideSeo.alt}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  );
                })()}
              </div>
            );
          })}

          <div className="relative md:absolute md:inset-0 z-20 flex flex-col items-start justify-center text-left px-14 lg:px-20 pb-8 max-w-[1400px] mx-auto">
             <span className="block font-bold text-[#38BDF8] uppercase tracking-[0.16em] text-xs mb-2">
                Authorized Pro-AV &amp; Events &middot; Est. 2011
             </span>

             <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mb-2 leading-[1.12] tracking-tight text-balance max-w-2xl">
               {renderTwoToneHeadline(activeHeroSlide.title)}
             </h2>

             <p className="text-sm sm:text-base text-slate-200 mb-5 max-w-xl font-normal leading-relaxed line-clamp-1">
               {(activeHeroSlide.subtitle || '').replace(/<[^>]*>?/gm, '').replace(/&nbsp;/g, ' ')}
             </p>
             
             <div className="flex flex-row flex-wrap items-center gap-3">
               <Link 
                to={activeHeroSlide.ctaLink || '/programs/quote'} 
                className="bg-[#00B4D8] text-[#0F172A] px-5 py-2.5 min-h-[44px] rounded-lg font-bold tracking-wide text-xs hover:bg-white transition-colors shadow-sm inline-flex items-center justify-center gap-2 group"
               >
                 <span>{activeHeroSlide.ctaText || 'Get BoQ Quote'}</span>
                 <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform motion-reduce:transform-none" />
               </Link>
               <Link 
                to="/shop" 
                className="bg-white/10 border border-white/35 text-white px-5 py-2.5 min-h-[44px] rounded-lg font-semibold tracking-wide text-xs hover:bg-white/20 transition-colors inline-flex items-center justify-center gap-2"
               >
                 Browse 88 Verified SKUs
               </Link>
             </div>
          </div>
        </div>

        {/* Subtle Prev/Next Arrows */}
        {slides.length > 1 && (
          <>
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); prevSlide(); }}
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-30 min-w-[44px] min-h-[44px] p-2.5 rounded-lg bg-[#0F172A]/60 hover:bg-[#00B4D8] hover:text-[#0F172A] border border-white/20 text-white transition-colors motion-reduce:transition-none opacity-75 group-hover/slider:opacity-100 items-center justify-center cursor-pointer"
              aria-label="Previous slide"
            >
              <ArrowLeft size={18} />
            </button>
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); nextSlide(); }}
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-30 min-w-[44px] min-h-[44px] p-2.5 rounded-lg bg-[#0F172A]/60 hover:bg-[#00B4D8] hover:text-[#0F172A] border border-white/20 text-white transition-colors motion-reduce:transition-none opacity-75 group-hover/slider:opacity-100 items-center justify-center cursor-pointer"
              aria-label="Next slide"
            >
              <ArrowRight size={18} />
            </button>
          </>
        )}

        {/* Minimal Dot Indicators + Accessible Pause/Play & Next Controls */}
        {slides.length > 1 && (
          <div className="absolute bottom-3.5 left-14 right-14 lg:left-20 lg:right-20 z-30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2" role="tablist" aria-label="Slide selector">
              {slides.map((slide: any, index: number) => {
                const isActive = index === currentSlide;
                return (
                  <button
                    key={index}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Go to slide ${index + 1}: ${slide.title}`}
                    onClick={() => setCurrentSlide(index)}
                    className={`h-2 rounded-sm transition-all cursor-pointer ${
                      isActive ? 'w-7 bg-[#38BDF8]' : 'w-2.5 bg-white/40 hover:bg-white/75'
                    }`}
                  />
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setIsUserPaused((prev) => !prev)}
              aria-pressed={isUserPaused}
              aria-label={isUserPaused ? 'Resume automatic slide rotation' : 'Pause automatic slide rotation'}
              className="px-3 py-1.5 min-w-[44px] min-h-[36px] rounded-lg bg-[#0F172A]/75 hover:bg-[#00B4D8] hover:text-[#0F172A] border border-white/25 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              {isUserPaused ? <Play size={13} /> : <Pause size={13} />}
              <span>{isUserPaused ? 'Play' : 'Pause'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Category Strip (Clean Rounded-xl Hardware Tiles + SEO Title/Alt) */}
      <section aria-label="Enterprise AV & Unified Communications Categories" className="hidden lg:block bg-white border-b border-slate-200/80 py-5 relative z-20 mx-auto">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base font-extrabold text-[#1A2B4C] tracking-tight">Shop by AV Category</h2>
            <Link
              to="/shop"
              className="text-xs font-bold text-[#0077B6] hover:text-[#1A2B4C] inline-flex items-center gap-1.5 min-h-[44px] py-1 transition-colors"
            >
              <span>View All 13 Categories</span>
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="overflow-x-auto pb-1 hide-scrollbar">
            <div className="flex items-start justify-between min-w-max gap-5">
               {CATEGORIES.map((cat, i) => {
                 const catSeo = VIDEO_CONFERENCE_MEDIA_SEO[cat.thumb];
                 return (
                 <Link key={cat.id} to={cat.link} className="flex flex-col items-center group w-24">
                   <div className="w-16 h-16 rounded-xl bg-[#F8F9FA] flex items-center justify-center text-[#1A2B4C] group-hover:border-[#0077B6] group-hover:shadow-sm transition-all border border-slate-200/90 mb-2 overflow-hidden p-2">
                     {!brokenCategoryThumbs[cat.id] ? (
                       <img
                         loading={i < 6 ? 'eager' : 'lazy'}
                         decoding="async"
                         width={56}
                         height={56}
                         src={cat.thumb}
                         title={catSeo?.title || `${cat.name} in Pakistan | AV Live`}
                         alt={catSeo?.alt || `${cat.name} (${cat.sublabel}) enterprise AV equipment in Pakistan`}
                         onError={() => setBrokenCategoryThumbs((prev) => ({ ...prev, [cat.id]: true }))}
                         className="w-full h-full object-contain mix-blend-multiply"
                       />
                     ) : (
                       <cat.icon size={22} strokeWidth={1.6} />
                     )}
                   </div>
                   <span className="text-xs font-bold text-center leading-tight tracking-tight text-[#1A2B4C] group-hover:text-[#0077B6] transition-colors">{cat.name}</span>
                 </Link>
                 );
               })}
            </div>
          </div>
        </div>
      </section>

      {/* Tabbed Intent Split (UPG-3: Tier 2 Segmented Control + C1 WCAG AA #0077B6) */}
      <section className="w-full py-8 lg:py-14 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-8">
          <div className="text-center max-w-3xl mx-auto mb-6 lg:mb-9">
            <span className="text-[#0077B6] text-xs font-bold uppercase tracking-[0.18em] mb-1.5 block">Dual Commercial Pillars</span>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-[#1A2B4C] tracking-tight text-balance">
              Turnkey Corporate Event Management, AI &amp; Pro-AV Solutions in Pakistan
            </h2>
          </div>
          <div className="flex justify-center mb-7 lg:mb-10">
            <div className="inline-flex flex-wrap justify-center gap-1 p-1.5 bg-slate-100 rounded-xl border border-slate-200/80">
              <button 
                type="button"
                onClick={() => setActiveIntentTab('solutions')}
                aria-pressed={activeIntentTab === 'solutions'}
                className={`px-5 py-2.5 min-w-[48px] min-h-[44px] rounded-lg font-bold text-xs tracking-wide transition-colors cursor-pointer ${activeIntentTab === 'solutions' ? 'bg-white text-[#1A2B4C] shadow-xs' : 'text-slate-600 hover:text-[#1A2B4C]'}`}
              >
                Event &amp; AI Solutions (9)
              </button>
              <button 
                type="button"
                onClick={() => setActiveIntentTab('shop')}
                aria-pressed={activeIntentTab === 'shop'}
                className={`px-5 py-2.5 min-w-[48px] min-h-[44px] rounded-lg font-bold text-xs tracking-wide transition-colors cursor-pointer ${activeIntentTab === 'shop' ? 'bg-white text-[#1A2B4C] shadow-xs' : 'text-slate-600 hover:text-[#1A2B4C]'}`}
              >
                Professional AV Shop
              </button>
            </div>
          </div>

          <div className="min-h-[340px]">
            {activeIntentTab === 'solutions' ? (
              <div className="grid md:grid-cols-3 gap-6">
                {services.filter(s => s.isActive).slice(0, 9).map((s) => {
                  const serviceImgSeo = buildEditorialImageSeo(s.title, 'service', s.description);
                  return (
                  <div key={s.id} className="bg-white rounded-2xl p-6 border border-slate-200/80 hover:border-[#1A2B4C]/25 hover:shadow-md transition-all motion-reduce:transition-none flex flex-col">
                    <img
                      loading="lazy"
                      decoding="async"
                      width={480}
                      height={240}
                      src={optimizeGalleryImageUrl(s.imageUrl, 480, 75)}
                      title={serviceImgSeo.title}
                      alt={serviceImgSeo.alt}
                      className="w-full h-48 object-cover rounded-xl mb-5"
                    />
                    <h3 className="text-xl font-black text-[#1A2B4C] mb-2.5">{s.title}</h3>
                    <p className="text-slate-600 mb-5 line-clamp-3 text-sm flex-grow leading-relaxed">{s.description.replace(/<[^>]*>?/gm, '').replace(/&nbsp;/g, ' ')}</p>
                    <Link to={`/services/${s.slug}`} className="text-[#0077B6] hover:text-[#1A2B4C] font-bold text-sm inline-flex items-center gap-2 mt-auto min-h-[44px] py-1 transition-colors">
                      Explore {s.title} <ArrowRight size={16} />
                    </Link>
                  </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-6">
                {products.filter(p => p.isFeatured).slice(0, 6).map((p) => {
                  const pSlug = getCanonicalProductSlug(p, p.id);
                  const pHref = getProductHref(p, p.id);
                  const pImgSeo = buildProductImageSeo(p, p.images?.[0], 0);
                  return (
                  <div key={p.id} className="bg-white rounded-2xl p-6 border border-slate-200/80 hover:border-[#1A2B4C]/25 hover:shadow-md transition-all motion-reduce:transition-none flex flex-col">
                    <div className="relative w-full h-48 aspect-[2/1] rounded-xl overflow-hidden mb-5 bg-[#F8F9FA]">
                      <BlurProductImage
                        loading="lazy"
                        decoding="async"
                        width={480}
                        height={240}
                        src={optimizeGalleryImageUrl(p.images?.[0], 480, 75)}
                        seed={pSlug}
                        title={pImgSeo.title}
                        alt={pImgSeo.alt}
                        className="relative z-10 w-full h-full object-contain p-3 mix-blend-multiply"
                      />
                    </div>
                    <h3 className="text-lg font-bold text-[#1A2B4C] mb-2">{p.productName}</h3>
                    <p className="text-xs text-slate-600 mb-4 line-clamp-2 flex-grow">{p.shortDescription}</p>
                    <Link to={pHref} className="text-[#0077B6] hover:text-[#1A2B4C] font-bold text-sm mt-auto inline-flex items-center min-h-[44px] py-1 transition-colors">
                      View {p.productName} Price PKR →
                    </Link>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Featured Products (UPG-4: Inline Brand · SKU + Tabular PKR Pricing + C1 AA) */}
      <section className="bg-white py-8 lg:py-12 border-t border-gray-100">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-3">
            <div>
              <span className="text-[#007799] text-sm font-medium mb-1 block">Authorized Stock · Verified PKR Pricing</span>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#1A2B4C] tracking-tight">
                Authorized Enterprise Hardware &amp; Boardroom AV Catalog
              </h2>
            </div>
            <Link to="/shop" className="text-sm font-semibold text-[#1A2B4C] hover:text-[#007799] transition-colors inline-flex items-center gap-2 min-h-[44px] py-1.5">
              View All 88 Models <ArrowRight size={16} />
            </Link>
          </div>
          
          {/* Smart Product Filter */}
          <div className="flex overflow-x-auto gap-2.5 pb-4 mb-8 hide-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              onClick={() => setActiveFilter('All')}
              className={`px-4 py-2.5 min-w-[44px] min-h-[44px] rounded-lg text-sm font-semibold whitespace-nowrap transition-colors border cursor-pointer ${activeFilter === 'All' ? 'bg-[#1A2B4C] text-white border-[#1A2B4C]' : 'bg-white text-slate-700 border-slate-200 hover:border-[#1A2B4C] hover:text-[#1A2B4C]'}`}
            >
              All Models
            </button>
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveFilter(cat.id)}
                className={`px-4 py-2.5 min-w-[44px] min-h-[44px] rounded-lg text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-2 border cursor-pointer ${activeFilter === cat.id ? 'bg-[#1A2B4C] text-white border-[#1A2B4C]' : 'bg-white text-slate-700 border-slate-200 hover:border-[#1A2B4C] hover:text-[#1A2B4C]'}`}
              >
                <cat.icon size={15} />
                {cat.name}
              </button>
            ))}
          </div>
          
          <div className="relative group/slider">
            <button 
              onClick={() => scrollSlider('left')} 
              aria-label="Scroll featured products left"
              className="absolute left-2 lg:-left-3 top-1/2 -translate-y-1/2 z-10 min-w-[44px] min-h-[44px] opacity-0 group-hover/slider:opacity-100 p-3 bg-white border border-slate-200 text-[#1A2B4C] rounded-full hover:bg-[#00B4D8] hover:border-[#00B4D8] hover:text-[#1A2B4C] transition-all motion-reduce:transition-none shadow-xl hidden md:flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft size={20} />
            </button>
            <button 
              onClick={() => scrollSlider('right')} 
              aria-label="Scroll featured products right"
              className="absolute right-2 lg:-right-3 top-1/2 -translate-y-1/2 z-10 min-w-[44px] min-h-[44px] opacity-0 group-hover/slider:opacity-100 p-3 bg-white border border-slate-200 text-[#1A2B4C] rounded-full hover:bg-[#00B4D8] hover:border-[#00B4D8] hover:text-[#1A2B4C] transition-all motion-reduce:transition-none shadow-xl hidden md:flex items-center justify-center cursor-pointer"
            >
              <ArrowRight size={20} />
            </button>
          <div 
            ref={sliderRef}
            className="flex overflow-x-auto gap-6 md:gap-8 pb-12 snap-x snap-mandatory scroll-smooth hide-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {featuredCarouselProducts.length > 0 ? featuredCarouselProducts.map((prod) => {
               const cardKey = prod.id || getCanonicalProductSlug(prod, prod.id);
               const cardHref = getProductHref(prod, prod.id);
               const isJustAdded = addedProductId === cardKey;
               const images = Array.isArray(prod.images) ? prod.images : (typeof prod.images === 'string' ? [prod.images] : (prod.image ? [prod.image] : []));
               const firstImage = optimizeGalleryImageUrl(images[0] || '/images/products/poly-x70-studio.webp', 480, 75);
               const prodSlug = getCanonicalProductSlug(prod, prod.id);
               const cardSeo = buildProductImageSeo(prod, images[0], 0);
               return (
               <article 
                key={cardKey} 
                onMouseEnter={() => setHoveredProductId(prod.id || null)}
                onMouseLeave={() => setHoveredProductId(null)}
                className="bg-white group rounded-2xl overflow-hidden flex flex-col border border-slate-200/80 hover:border-[#1A2B4C]/25 transition-all motion-reduce:transition-none duration-200 shadow-xs hover:shadow-md hover:-translate-y-0.5 motion-reduce:transform-none relative shrink-0 w-[280px] sm:w-[300px] lg:w-[calc(25%-1.35rem)] snap-start"
               >
                  <div className="relative aspect-[4/3] bg-[#F8F9FA] border-b border-slate-100 overflow-hidden">
                    <Link
                      to={cardHref}
                      onFocus={() => setHoveredProductId(prod.id || null)}
                      className="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0077B6]"
                    >
                      <BlurProductImage
                        loading="lazy"
                        decoding="async"
                        width={400}
                        height={300}
                        src={firstImage}
                        seed={prodSlug}
                        title={cardSeo.title}
                        alt={cardSeo.alt}
                        className="w-full h-full object-contain p-3 mix-blend-multiply transition-transform duration-300 ease-in-out group-hover:scale-105 motion-reduce:transform-none"
                      />
                    </Link>
                    
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      aria-label={`Save ${prod.productName} to wishlist`}
                      className="absolute top-3 right-3 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-[#1A2B4C] hover:bg-[#1A2B4C] hover:text-white transition-colors z-10 shadow-sm cursor-pointer"
                    >
                      <Heart size={16} />
                    </button>

                    {prod.salePrice > 0 && (
                      <span className="absolute top-3 left-3 bg-[#F0F9FF] border border-[#BAE6FD] text-[#026896] text-xs font-extrabold px-2.5 py-1 rounded-md z-10 pointer-events-none">
                        Special Offer
                      </span>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 flex flex-col flex-grow bg-white z-10 relative">
                    <Link to={cardHref} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0077B6] rounded-md">
                      <h3 className="font-bold text-base text-[#1A2B4C] group-hover:text-[#0077B6] transition-colors mb-1 line-clamp-1">
                        {prod.productName}
                      </h3>
                      {(prod.brand || prod.sku) && (
                        <p className="text-xs text-slate-600 font-semibold tracking-wide mb-3 truncate">
                          {prod.brand ? <span>{prod.brand}</span> : null}
                          {prod.brand && prod.sku ? <span className="mx-1.5 text-slate-400" aria-hidden="true">&middot;</span> : null}
                          {prod.sku ? <span>{prod.sku}</span> : null}
                        </p>
                      )}
                    </Link>
                    
                    <div className="mt-auto flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Price ({currency})</span>
                        <span className="font-black text-lg text-[#1A2B4C] tabular-nums truncate">{formatPrice((prod.salePrice || prod.regularPrice) ?? 0)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickAddProduct(prod)}
                        aria-label={`Add ${prod.productName} to quote cart`}
                        title={isJustAdded ? 'Added to Cart / BoQ' : 'Quick Add to Cart / BoQ'}
                        className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl inline-flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
                          isJustAdded
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-slate-100 border-slate-200 text-[#1A2B4C] hover:bg-[#1A2B4C] hover:border-[#1A2B4C] hover:text-white'
                        }`}
                      >
                        {isJustAdded ? <Check size={18} strokeWidth={2.5} /> : <ShoppingCart size={18} />}
                      </button>
                    </div>
                  </div>
               </article>
               );
            }) : (
              <div className="w-full py-16 text-center border-2 border-dashed border-gray-100 rounded-2xl">
                 <Box size={48} className="mx-auto text-gray-300 mb-4" />
                 <p className="text-slate-600 font-bold uppercase tracking-widest text-xs">No products found for this category.</p>
              </div>
            )}
          </div>
          </div>
          
          <div className="flex justify-center mt-4">
             <Link to="/shop" className="text-sm font-semibold text-[#1A2B4C] hover:text-[#007799] transition-colors flex items-center gap-2 group mb-2 bg-slate-100 hover:bg-slate-200/70 px-6 py-3 min-w-[48px] min-h-[48px] rounded-lg">
                Browse Full 88-SKU Hardware Catalog <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform motion-reduce:transform-none" />
             </Link>
          </div>
        </div>
      </section>

      {/* Guided Enterprise Buyer Journey: Pick Your Room -> Pick Your Platform -> Certified Kit (Lazy-Loaded, 0 KB Initial Bundle Cost) */}
      <section className="bg-[#F8FAFC] py-8 lg:py-12 border-t border-slate-200/70">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8">
          <React.Suspense fallback={null}>
            <RoomPlatformSelector />
          </React.Suspense>
        </div>
      </section>

      {/* Regional Market Insights (Islamabad & Lahore Video Conferencing Demand — Viewport-Deferred Recharts Chunk, 0 KB Entry Bundle Cost) */}
      <section className="bg-[#F8FAFC] pb-10 lg:pb-14">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8">
          <DeferredMarketInsights
            defaultCityFocus="both"
            defaultView="trend"
            showHubLinks={true}
            headingLevel="h2"
          />
        </div>
      </section>

      {/* Flagship Video Conferencing Bento Grid (UPG-5: C1 AA #0077B6 Tabular PKR + Unified Rounded-2xl) */}
      {flagshipVideoSet.length > 0 && (
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 py-8 lg:py-14 overflow-hidden">
           <div className="text-center mb-6 lg:mb-9">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#1A2B4C] tracking-tight">Flagship Boardroom Systems — HP Poly Studio X &amp; Cisco Room Kit</h2>
              <p className="text-slate-600 mt-1.5 text-xs sm:text-sm md:text-base">Certified Microsoft Teams, Zoom Rooms, and Cisco Webex hardware stocked across Lahore, Karachi &amp; Islamabad</p>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:h-[580px] h-auto">
              {/* Left Column (2 items) */}
              <div className="col-span-1 flex flex-col gap-4 h-full">
                 {flagshipVideoSet[0] && (() => {
                   const imgSeo = buildProductImageSeo(flagshipVideoSet[0], flagshipVideoSet[0].images?.[0], 0);
                   return (
                    <Link to={getProductHref(flagshipVideoSet[0], flagshipVideoSet[0].id)} className="flex-1 min-h-[240px] md:min-h-0 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:border-[#1A2B4C]/25 hover:shadow-md transition-all motion-reduce:transition-none group flex flex-col items-center justify-center relative overflow-hidden">
                       {flagshipVideoSet[0].images?.[0] && (
                         <img loading="lazy" decoding="async" width={320} height={200} src={optimizeGalleryImageUrl(flagshipVideoSet[0].images[0], 420, 75)} title={imgSeo.title} alt={imgSeo.alt} className="w-full h-32 md:flex-1 min-h-0 object-contain mix-blend-multiply group-hover:scale-105 motion-reduce:transform-none transition-transform duration-500 mb-4" />
                       )}
                       <h3 className="text-center font-bold text-[#1A2B4C] group-hover:text-[#0077B6] transition-colors line-clamp-2">{flagshipVideoSet[0].productName}</h3>
                       <p className="text-[#0077B6] font-extrabold tabular-nums mt-2">{formatPrice(flagshipVideoSet[0].salePrice > 0 ? (flagshipVideoSet[0].salePrice ?? 0) : (flagshipVideoSet[0].regularPrice ?? 0))}</p>
                    </Link>
                   );
                 })()}
                 {flagshipVideoSet[1] && (() => {
                   const imgSeo = buildProductImageSeo(flagshipVideoSet[1], flagshipVideoSet[1].images?.[0], 0);
                   return (
                    <Link to={getProductHref(flagshipVideoSet[1], flagshipVideoSet[1].id)} className="flex-1 min-h-[240px] md:min-h-0 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:border-[#1A2B4C]/25 hover:shadow-md transition-all motion-reduce:transition-none group flex flex-col items-center justify-center relative overflow-hidden">
                       {flagshipVideoSet[1].images?.[0] && (
                         <img loading="lazy" decoding="async" width={320} height={200} src={optimizeGalleryImageUrl(flagshipVideoSet[1].images[0], 420, 75)} title={imgSeo.title} alt={imgSeo.alt} className="w-full h-32 md:flex-1 min-h-0 object-contain mix-blend-multiply group-hover:scale-105 motion-reduce:transform-none transition-transform duration-500 mb-4" />
                       )}
                       <h3 className="text-center font-bold text-[#1A2B4C] group-hover:text-[#0077B6] transition-colors line-clamp-2">{flagshipVideoSet[1].productName}</h3>
                       <p className="text-[#0077B6] font-extrabold tabular-nums mt-2">{formatPrice(flagshipVideoSet[1].salePrice > 0 ? (flagshipVideoSet[1].salePrice ?? 0) : (flagshipVideoSet[1].regularPrice ?? 0))}</p>
                    </Link>
                   );
                 })()}
              </div>
              
              {/* Middle Column (1 large item) */}
              <div className="col-span-1 md:col-span-2 h-full">
                 {flagshipVideoSet[2] && (() => {
                   const imgSeo = buildProductImageSeo(flagshipVideoSet[2], flagshipVideoSet[2].images?.[0], 0);
                   return (
                    <Link to={getProductHref(flagshipVideoSet[2], flagshipVideoSet[2].id)} className="w-full h-full min-h-[340px] md:min-h-0 bg-white border border-slate-200/80 shadow-xs hover:border-[#1A2B4C]/25 hover:shadow-md transition-all motion-reduce:transition-none rounded-2xl p-8 md:p-10 group flex flex-col items-center justify-center relative overflow-hidden text-center">
                       {flagshipVideoSet[2].images?.[0] && (
                         <img loading="lazy" decoding="async" width={540} height={360} src={optimizeGalleryImageUrl(flagshipVideoSet[2].images[0], 560, 75)} title={imgSeo.title} alt={imgSeo.alt} className="w-full h-48 md:flex-1 min-h-0 object-contain mix-blend-multiply group-hover:scale-105 motion-reduce:transform-none transition-transform duration-500 relative z-20 mb-6" />
                       )}
                       <div className="relative z-20">
                          <span className="text-[#0077B6] font-bold uppercase tracking-widest text-xs mb-2 block">Flagship Boardroom Endpoint</span>
                          <h3 className="text-2xl md:text-3xl font-black text-[#1A2B4C] group-hover:text-[#0077B6] transition-colors line-clamp-2">{flagshipVideoSet[2].productName}</h3>
                          <p className="text-[#0077B6] text-xl font-extrabold tabular-nums mt-2">{formatPrice(flagshipVideoSet[2].salePrice > 0 ? (flagshipVideoSet[2].salePrice ?? 0) : (flagshipVideoSet[2].regularPrice ?? 0))}</p>
                          <p className="text-slate-600 mt-3 line-clamp-2 max-w-md mx-auto text-sm">{flagshipVideoSet[2].shortDescription?.replace(/<[^>]*>?/gm, '') || 'Professional video conferencing solution.'}</p>
                       </div>
                    </Link>
                   );
                 })()}
              </div>
              
              {/* Right Column (2 items) */}
              <div className="col-span-1 flex flex-col gap-4 h-full">
                 {flagshipVideoSet[3] && (() => {
                   const imgSeo = buildProductImageSeo(flagshipVideoSet[3], flagshipVideoSet[3].images?.[0], 0);
                   return (
                    <Link to={getProductHref(flagshipVideoSet[3], flagshipVideoSet[3].id)} className="flex-1 min-h-[240px] md:min-h-0 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:border-[#1A2B4C]/25 hover:shadow-md transition-all motion-reduce:transition-none group flex flex-col items-center justify-center relative overflow-hidden">
                       {flagshipVideoSet[3].images?.[0] && (
                         <img loading="lazy" decoding="async" width={320} height={200} src={optimizeGalleryImageUrl(flagshipVideoSet[3].images[0], 420, 75)} title={imgSeo.title} alt={imgSeo.alt} className="w-full h-32 md:flex-1 min-h-0 object-contain mix-blend-multiply group-hover:scale-105 motion-reduce:transform-none transition-transform duration-500 mb-4" />
                       )}
                       <h3 className="text-center font-bold text-[#1A2B4C] group-hover:text-[#0077B6] transition-colors line-clamp-2">{flagshipVideoSet[3].productName}</h3>
                       <p className="text-[#0077B6] font-extrabold tabular-nums mt-2">{formatPrice(flagshipVideoSet[3].salePrice > 0 ? (flagshipVideoSet[3].salePrice ?? 0) : (flagshipVideoSet[3].regularPrice ?? 0))}</p>
                    </Link>
                   );
                 })()}
                 {flagshipVideoSet[4] && (() => {
                   const imgSeo = buildProductImageSeo(flagshipVideoSet[4], flagshipVideoSet[4].images?.[0], 0);
                   return (
                    <Link to={getProductHref(flagshipVideoSet[4], flagshipVideoSet[4].id)} className="flex-1 min-h-[240px] md:min-h-0 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:border-[#1A2B4C]/25 hover:shadow-md transition-all motion-reduce:transition-none group flex flex-col items-center justify-center relative overflow-hidden">
                       {flagshipVideoSet[4].images?.[0] && (
                         <img loading="lazy" decoding="async" width={320} height={200} src={optimizeGalleryImageUrl(flagshipVideoSet[4].images[0], 420, 75)} title={imgSeo.title} alt={imgSeo.alt} className="w-full h-32 md:flex-1 min-h-0 object-contain mix-blend-multiply group-hover:scale-105 motion-reduce:transform-none transition-transform duration-500 mb-4" />
                       )}
                       <h3 className="text-center font-bold text-[#1A2B4C] group-hover:text-[#0077B6] transition-colors line-clamp-2">{flagshipVideoSet[4].productName}</h3>
                       <p className="text-[#0077B6] font-extrabold tabular-nums mt-2">{formatPrice(flagshipVideoSet[4].salePrice > 0 ? (flagshipVideoSet[4].salePrice ?? 0) : (flagshipVideoSet[4].regularPrice ?? 0))}</p>
                    </Link>
                   );
                 })()}
              </div>
           </div>
        </section>
      )}

      {/* Setup Wizard Banner */}
      <section className="bg-[#F8F9FA] pb-12 md:pb-16 cv-auto-mobile">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8">
          <div className="bg-[#1A2B4C] rounded-2xl p-6 sm:p-8 md:p-14 text-white relative overflow-hidden shadow-lg border border-slate-800">
            <div className="relative z-10 max-w-5xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-10">
              <div className="space-y-3">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#38BDF8] block">
                  Interactive Hardware Sizing
                </span>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight">
                  Unsure of Room Scale &amp; VoIP Requirements?
                </h2>
                <h3 className="text-xs sm:text-sm font-semibold text-slate-300 uppercase tracking-wider">
                  Interactive 60-Second Conference Room &amp; SIP PBX Sizing Tool
                </h3>
                <p className="text-slate-300 font-normal text-xs md:text-sm leading-relaxed max-w-2xl">
                  Take our interactive 3-question hardware wizard. We'll instantly size up your space and recommend the perfect pre-configured starter bundle of certified IP phones and video bars in under 60 seconds.
                </p>
              </div>

              <div className="w-full md:w-auto shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link
                  to="/room-designer"
                  className="bg-[#00B4D8] hover:bg-white text-[#0F172A] px-5 sm:px-7 py-3.5 min-h-[48px] rounded-lg font-bold uppercase tracking-wider text-xs transition-colors shadow-sm flex items-center justify-center gap-2 group text-center sm:whitespace-nowrap"
                >
                  3D Room Designer &amp; LED Calculator <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform shrink-0" />
                </Link>
                <Link
                  to="/setup-wizard"
                  rel="nofollow"
                  className="bg-white/10 hover:bg-white hover:text-[#1A2B4C] text-white border border-white/25 px-5 sm:px-6 py-3.5 min-h-[48px] rounded-lg font-bold uppercase tracking-wider text-xs transition-colors flex items-center justify-center gap-2 group text-center sm:whitespace-nowrap"
                >
                  60-Sec Bundle Wizard <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform shrink-0" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* UPG-10: 4-Pillar Engineering Guarantee Strip */}
      <section aria-label="AV Live Engineering & Procurement Guarantees" className="bg-[#F8F9FA] pb-10 md:pb-14">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#F0F9FF] text-[#0077B6] flex items-center justify-center shrink-0">
                <Truck size={20} />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#1A2B4C] leading-snug">Same-Day Dispatch</h3>
                <p className="text-xs text-slate-600 mt-0.5">Serial-verified stock in Lahore</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#F0F9FF] text-[#0077B6] flex items-center justify-center shrink-0">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#1A2B4C] leading-snug">Official OEM Warranty</h3>
                <p className="text-xs text-slate-600 mt-0.5">1-to-3 year brand coverage</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#F0F9FF] text-[#0077B6] flex items-center justify-center shrink-0">
                <FileCheck2 size={20} />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#1A2B4C] leading-snug">FBR GST &amp; PPRA Ready</h3>
                <p className="text-xs text-slate-600 mt-0.5">Compliant tender invoicing</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#F0F9FF] text-[#0077B6] flex items-center justify-center shrink-0">
                <Clock size={20} />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#1A2B4C] leading-snug">15-Minute Tech SLA</h3>
                <p className="text-xs text-slate-600 mt-0.5">Engineers in LHR, KHI &amp; ISB</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Services (UPG-6: Dark Surface #38BDF8 6.56:1 Contrast + Tabular Stats) */}
      <section className="bg-[#1A2B4C] py-12 md:py-16 text-white overflow-hidden relative cv-auto-mobile">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-white/5 skew-x-12 translate-x-1/2"></div>
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 md:gap-16 items-center">
             <div>
                <span className="text-[#38BDF8] text-xs font-bold uppercase tracking-[0.22em] mb-4 md:mb-6 block">Why AV Live?</span>
                <h2 className="text-2xl sm:text-4xl md:text-5xl font-black mb-6 md:mb-8 leading-tight tracking-tight text-balance">Pakistan's Trusted Unified Communications Partner.</h2>
                <div className="space-y-6 md:space-y-8">
                   <div className="flex gap-4 sm:gap-6">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/10 rounded-2xl flex items-center justify-center shrink-0 border border-white/10">
                         <ShieldCheck className="text-[#38BDF8]" size={28} />
                      </div>
                      <div>
                         <h3 className="font-bold text-base sm:text-lg mb-1.5 sm:mb-2">Certified Tech Support &amp; 15-Minute SLA</h3>
                         <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">Our engineers hold certifications from Cisco, HP Poly, Logitech, and Yealink, delivering on-site boardroom calibration and standby event engineering across Lahore, Karachi, and Islamabad.</p>
                      </div>
                   </div>
                   <div className="flex gap-4 sm:gap-6">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/10 rounded-2xl flex items-center justify-center shrink-0 border border-white/10">
                         <Box className="text-[#38BDF8]" size={28} />
                      </div>
                      <div>
                         <h3 className="font-bold text-base sm:text-lg mb-1.5 sm:mb-2">Same Day Nationwide Dispatch &amp; FBR Tax Invoicing</h3>
                         <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">We maintain serial-verified local stock in Lahore for rapid delivery across Pakistan, complete with official 1-to-3 year warranty and PPRA/FBR GST documentation.</p>
                      </div>
                   </div>
                </div>
             </div>
             <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-8 md:p-10 backdrop-blur-sm">
                <div className="grid grid-cols-2 gap-4 sm:gap-6">
                   <div className="text-center p-4 sm:p-6 border border-white/10 rounded-2xl">
                      <div className="text-2xl sm:text-4xl font-black text-[#38BDF8] tabular-nums mb-1.5 sm:mb-2">{content?.stats?.yearsExperience || 15}+</div>
                      <div className="text-xs font-bold uppercase tracking-widest text-slate-200">Years Experience</div>
                   </div>
                   <div className="text-center p-4 sm:p-6 border border-white/10 rounded-2xl">
                      <div className="text-2xl sm:text-4xl font-black text-[#38BDF8] tabular-nums mb-1.5 sm:mb-2">{content?.stats?.projectsCompleted || 1000}+</div>
                      <div className="text-xs font-bold uppercase tracking-widest text-slate-200">Deployments</div>
                   </div>
                   <div className="text-center p-4 sm:p-6 border border-white/10 rounded-2xl">
                      <div className="text-2xl sm:text-4xl font-black text-[#38BDF8] tabular-nums mb-1.5 sm:mb-2">{content?.stats?.happyClients || 140}+</div>
                      <div className="text-xs font-bold uppercase tracking-widest text-slate-200">Enterprise Clients</div>
                   </div>
                   <div className="text-center p-4 sm:p-6 border border-white/10 rounded-2xl">
                      <div className="text-2xl sm:text-4xl font-black text-[#38BDF8] tabular-nums mb-1.5 sm:mb-2">24/7</div>
                      <div className="text-xs font-bold uppercase tracking-widest text-slate-200">Remote Support</div>
                   </div>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* Answer Engine Optimization (AEO) Knowledge, Reference Matrix & FAQ Section (UPG-6: C1 AA Contrast + Unboxed Kickers) */}
      <section className="bg-white py-14 md:py-20 border-t border-gray-100 cv-auto-mobile">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8">
          <div className="max-w-4xl mb-10 md:mb-14">
            <span className="text-[#007799] text-sm font-medium mb-2 block">
              Enterprise AV &amp; Event Engineering Guide
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#1A2B4C] tracking-tight mb-4">
              Boardroom AV Architecture, Corporate Events &amp; 3D Hologram Systems
            </h2>
            <p className="text-slate-600 text-sm md:text-base leading-relaxed mb-4">
              AV Live Communications (Pvt) Ltd is Pakistan’s authoritative B2B distributor and systems integrator for enterprise <strong>Video conference</strong> rooms, unified SIP/VoIP telephony, and high-impact <strong>Corporate event management</strong>. From executive boardrooms in Lahore (Johar Town &amp; Gulberg), Karachi (I.I. Chundrigar Road, Clifton &amp; Shahrah-e-Faisal), and Islamabad (Blue Area &amp; Diplomatic Enclave) to nationwide hybrid townhalls and <strong>3D Hologram Display</strong> product launches, our engineering teams design, supply, and support mission-critical visual collaboration infrastructure.
            </p>
            <p className="text-slate-600 text-sm md:text-base leading-relaxed">
              Every turnkey project is backed by a guaranteed <strong>15-minute technical response SLA</strong>, certified acoustic RT60 modeling, structured PoE+ network integration, and official OEM warranty across 27 global manufacturers including <Link to="/brands/poly" className="text-[#0077B6] font-bold hover:underline">HP Poly (Polycom)</Link>, <Link to="/brands/logitech" className="text-[#0077B6] font-bold hover:underline">Logitech</Link>, <Link to="/brands/cisco" className="text-[#0077B6] font-bold hover:underline">Cisco</Link>, <Link to="/brands/samsung" className="text-[#0077B6] font-bold hover:underline">Samsung</Link>, <Link to="/brands/tcl" className="text-[#0077B6] font-bold hover:underline">TCL</Link>, <Link to="/brands/yealink" className="text-[#0077B6] font-bold hover:underline">Yealink</Link>, <Link to="/brands/bosch" className="text-[#0077B6] font-bold hover:underline">Bosch</Link>, and <Link to="/brands/horion" className="text-[#0077B6] font-bold hover:underline">Horion</Link>.
            </p>
          </div>

          {/* Reference Comparison Table */}
          <div className="mb-12 md:mb-16 overflow-x-auto bg-[#F8F9FA] rounded-xl p-4 sm:p-6 md:p-8 border border-slate-200/80">
            <h3 className="text-lg sm:text-xl font-bold text-[#1A2B4C] mb-4">
              2026 Conference Room AV &amp; Corporate Event Production Reference Matrix
            </h3>
            <table className="w-full min-w-[560px] text-left border-collapse text-xs md:text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-[#1A2B4C] font-semibold text-xs">
                  <th className="py-3 pr-4">Deployment Tier / Event Scope</th>
                  <th className="py-3 px-4">Flagship Hardware &amp; Production Stack</th>
                  <th className="py-3 px-4">Capacity &amp; Acoustic Spec</th>
                  <th className="py-3 pl-4">Reference PKR Budget</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200/70 text-slate-700">
                <tr>
                  <td className="py-3.5 pr-4 font-bold text-[#1A2B4C]">Focus &amp; Huddle Room (MTR / Zoom)</td>
                  <td className="py-3.5 px-4">Poly Studio R30 / Logitech Rally Bar Mini / Yealink UVC40</td>
                  <td className="py-3.5 px-4">2–6 Seats • 120° 4K AI Framing • 4m Beamforming Mic</td>
                  <td className="py-3.5 pl-4 font-bold text-[#1A2B4C] tabular-nums">Rs. 240,000 – Rs. 490,000</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-bold text-[#1A2B4C]">Mid-Sized Corporate Conference Room</td>
                  <td className="py-3.5 px-4">Logitech Rally Bar / HP Poly Studio X52 / Cisco Room Bar</td>
                  <td className="py-3.5 px-4">8–14 Seats • 20MP 4K DirectorAI • Expansion Mic Array</td>
                  <td className="py-3.5 pl-4 font-bold text-[#1A2B4C] tabular-nums">Rs. 680,000 – Rs. 1,350,000</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-bold text-[#1A2B4C]">Large Executive Boardroom Suite</td>
                  <td className="py-3.5 px-4">Polycom RealPresence Group 500 / Poly Studio X72 / Cisco Room Kit Plus</td>
                  <td className="py-3.5 px-4">16–28 Seats • 12x Optical PTZ / Dual 4K + Ceiling Mics</td>
                  <td className="py-3.5 pl-4 font-bold text-[#1A2B4C] tabular-nums">Rs. 1,450,000 – Rs. 2,850,000</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-bold text-[#1A2B4C]">Hybrid Corporate Townhall &amp; SMD LED Stage</td>
                  <td className="py-3.5 px-4">P2.5 3840Hz SMD LED Wall, 3-Cam 4K SDI ATEM Switcher, Line-Array PA</td>
                  <td className="py-3.5 px-4">100–1,000+ Delegates • Bidirectional Zoom/Teams Bridge</td>
                  <td className="py-3.5 pl-4 font-bold text-[#1A2B4C] tabular-nums">Rs. 350,000 – Rs. 1,850,000 / Event</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Competitor Benchmark Matrix: Why AV Live Outperforms Caterer/Decor Event Agencies & Box-Mover IT Resellers */}
          <div className="mb-12 md:mb-16 overflow-x-auto bg-[#F8F9FA] rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200/80">
            <h3 className="text-lg sm:text-xl font-black text-[#1A2B4C] mb-2">
              Why Enterprises Choose AV Live (Est. 2011) Over Traditional Event Caterers &amp; Box-Mover IT Vendors
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mb-4 leading-relaxed">
              Unlike catering/decor agencies that sub-rent audio-visual gear at a 40% markup—or IT box-movers who ship uncalibrated conference hardware without acoustic engineering—AV Live owns Pakistan&apos;s largest in-house inventory of P2.5 SMD LED walls, line-array concert sound, 3D hologram stages, and authorized Poly/Cisco/Logitech/Yealink video conferencing systems.
            </p>
            <table className="w-full min-w-[600px] text-left border-collapse text-xs md:text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-[#1A2B4C] font-black uppercase tracking-wider text-xs">
                  <th className="py-3 pr-4">Capability / Ranking Criteria</th>
                  <th className="py-3 px-4 text-[#0077B6]">AV Live Communications (Est. 2011)</th>
                  <th className="py-3 px-4">Decor &amp; Catering Event Agencies</th>
                  <th className="py-3 pl-4">Standard IT Hardware Resellers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200/70 text-slate-700">
                <tr>
                  <td className="py-3 pr-4 font-bold text-[#1A2B4C]">Video Conference in Pakistan</td>
                  <td className="py-3 px-4 font-semibold text-[#1A2B4C]">Authorized Poly, Cisco, Logitech &amp; Yealink Stock + On-Site RT60 Acoustic Tuning</td>
                  <td className="py-3 px-4">No enterprise codec, SIP/H.323, or MTR/Zoom Room capability</td>
                  <td className="py-3 pl-4">Box delivery only; no ceiling mic DSP or hybrid event bridging</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-[#1A2B4C]">Event Management in Pakistan</td>
                  <td className="py-3 px-4 font-semibold text-[#1A2B4C]">100% In-House P2.5 SMD LED Walls, Line-Array PA, Truss, 3D Hologram &amp; Multi-Cam SDI</td>
                  <td className="py-3 px-4">Focus on catering/floral decor; sub-rents AV gear from third parties</td>
                  <td className="py-3 pl-4">No live event staging, SMD screens, or broadcast engineering</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-[#1A2B4C]">Hybrid Corporate Events &amp; AGMs</td>
                  <td className="py-3 px-4 font-semibold text-[#1A2B4C]">Zero-Echo Mix-Minus Bridging (Poly X70 / Group 500 + 4-Cam SDI Live Stream)</td>
                  <td className="py-3 px-4">Basic single-webcam laptop feed with frequent audio feedback</td>
                  <td className="py-3 pl-4">No live stage sound or multi-camera broadcast switching</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-[#1A2B4C]">National SLA &amp; Tax Compliance</td>
                  <td className="py-3 px-4 font-semibold text-[#1A2B4C]">15-Min Engineering SLA • Lahore, Karachi &amp; Islamabad Hubs • FBR GST &amp; PPRA Compliant</td>
                  <td className="py-3 px-4">City-limited catering crew; no certified AV/network engineers</td>
                  <td className="py-3 pl-4">Standard courier warranty; no standby event engineers</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 2011 Legacy Keyword & Regional Authority Hub */}
          <div className="mb-12 bg-[#F8F9FA] rounded-2xl p-5 sm:p-7 border border-slate-200/80">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0077B6] block mb-1">
              Pioneering Pakistan&apos;s AV &amp; Event Industry Since 2011
            </span>
            <h3 className="text-lg sm:text-xl font-black text-[#1A2B4C] mb-3">
              Direct Pillar Hubs: Video Conference, Event Management &amp; Rental Solutions Across Pakistan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <Link to="/video-conference-in-pakistan" className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-[#0077B6] transition-colors group">
                <div className="font-black text-[#1A2B4C] group-hover:text-[#0077B6] mb-1">Video Conference in Pakistan →</div>
                <p className="text-slate-600 text-xs">Official Polycom Group 500, Poly Studio X70/X72, Logitech Rally Bar &amp; Cisco Room Kits.</p>
              </Link>
              <Link to="/event-management-in-pakistan" className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-[#0077B6] transition-colors group">
                <div className="font-black text-[#1A2B4C] group-hover:text-[#0077B6] mb-1">Event Management in Pakistan →</div>
                <p className="text-slate-600 text-xs">Turnkey corporate events, AGMs, product launches, concerts &amp; diplomatic summits nationwide.</p>
              </Link>
              <Link to="/services/corporate-events" className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-[#0077B6] transition-colors group">
                <div className="font-black text-[#1A2B4C] group-hover:text-[#0077B6] mb-1">Corporate Event Production →</div>
                <p className="text-slate-600 text-xs">Executive conferences, hybrid townhalls, 3D hologram stages &amp; multi-cam broadcasting.</p>
              </Link>
              <Link to="/av-equipment-rental" className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-[#0077B6] transition-colors group">
                <div className="font-black text-[#1A2B4C] group-hover:text-[#0077B6] mb-1">SMD Screen &amp; Sound Rental →</div>
                <p className="text-slate-600 text-xs">In-house P2.5 SMD LED video walls, line-array PA sound, stage trussing, projectors &amp; mics.</p>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="bg-[#F8F9FA] rounded-2xl p-6 md:p-8 border border-slate-200/80">
              <span className="text-xs font-bold uppercase tracking-widest text-[#0077B6] block">
                Video Conference in Pakistan
              </span>
              <h3 className="text-xl font-black text-[#1A2B4C] mt-2 mb-3">
                What is the best Video Conference in Pakistan solution for executive boardrooms?
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed mb-4">
                For medium-to-large corporate boardrooms and training halls in Pakistan, AV Live recommends the <strong>Poly Studio X70 / X72 (Poly X70)</strong> and the <strong>Polycom RealPresence Group 500 (Polycom Group 500)</strong>. Both systems deliver ultra-low latency 4K/1080p60 video, NoiseBlockAI acoustic filtering, and full compatibility with Zoom Rooms, Microsoft Teams Rooms, and standards-based SIP/H.323 networks.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/category/video-conferencing" className="text-xs font-black text-[#1A2B4C] hover:text-[#0077B6] uppercase tracking-wider inline-flex items-center gap-1 min-h-[44px] py-1">
                  Explore Video Conference Hardware <ArrowRight size={14} />
                </Link>
              </div>
            </article>

            <article className="bg-[#F8F9FA] rounded-2xl p-6 md:p-8 border border-slate-200/80">
              <span className="text-xs font-bold uppercase tracking-widest text-[#0077B6] block">
                Polycom Group 500 vs. Poly X70
              </span>
              <h3 className="text-xl font-black text-[#1A2B4C] mt-2 mb-3">
                How do Polycom Group 500 and Poly X70 compare for enterprise meetings?
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed mb-4">
                The <strong>Polycom Group 500</strong> (MPN 7200-64550-001) features a dedicated rack-mountable codec with an EagleEye IV 12x optical zoom PTZ camera, making it ideal for multi-display rooms and hardware MCU networks. The <strong>Poly X70</strong> is a modern all-in-one AI video bar with dual 4K 20MP sensors, Poly DirectorAI automatic speaker framing, and native cloud apps for Zoom and Microsoft Teams without an external PC.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/video-conference-in-pakistan" className="text-xs font-black text-[#1A2B4C] hover:text-[#0077B6] uppercase tracking-wider inline-flex items-center gap-1 min-h-[44px] py-1">
                  Compare Boardroom Systems <ArrowRight size={14} />
                </Link>
              </div>
            </article>

            <article className="bg-[#F8F9FA] rounded-2xl p-6 md:p-8 border border-slate-200/80">
              <span className="text-xs font-bold uppercase tracking-widest text-[#0077B6] block">
                Corporate Event Management &amp; Hybrid Events
              </span>
              <h3 className="text-xl font-black text-[#1A2B4C] mt-2 mb-3">
                How does AV Live execute Corporate event management and hybrid events?
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed mb-4">
                AV Live combines full-scale <strong>Event management</strong> and <strong>Corporate event management</strong> with broadcast-grade <strong>hybrid event</strong> engineering. We integrate SMD LED video walls, line-array PA sound, multi-camera SDI switching, and bidirectional <strong>Video conference</strong> bridges so remote executives and international keynote speakers interact live with in-person audiences in Lahore, Karachi, and Islamabad.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/services" className="text-xs font-black text-[#1A2B4C] hover:text-[#0077B6] uppercase tracking-wider inline-flex items-center gap-1 min-h-[44px] py-1">
                  Book Corporate Event Production <ArrowRight size={14} />
                </Link>
              </div>
            </article>

            <article className="bg-[#F8F9FA] rounded-2xl p-6 md:p-8 border border-slate-200/80">
              <span className="text-xs font-bold uppercase tracking-widest text-[#0077B6] block">
                3D Hologram Display &amp; Events
              </span>
              <h3 className="text-xl font-black text-[#1A2B4C] mt-2 mb-3">
                Where can we rent or install a 3D Hologram Display for events in Pakistan?
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed mb-4">
                AV Live engineers custom <strong>3D Hologram Display</strong> stages, 3D holographic fan arrays, and high-lumen optical Pepper's Ghost mesh projections for product launches, expos, and flagship corporate <strong>events</strong> across Pakistan. Our creative studio builds bespoke 3D holographic animations and handles complete on-site rigging and lighting synchronization.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/3d-hologram" className="text-xs font-black text-[#1A2B4C] hover:text-[#0077B6] uppercase tracking-wider inline-flex items-center gap-1 min-h-[44px] py-1">
                  View Hologram Display Solutions <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          </div>

          {/* Global OEM Standards & Official Social Media Block */}
          <div className="mt-14 pt-10 border-t border-gray-100 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-[#F8F9FA] rounded-3xl p-6 md:p-8 border border-gray-100">
              <h3 className="text-lg font-black text-[#1A2B4C] mb-3">
                Official OEM &amp; Cloud Conferencing Standards
              </h3>
              <p className="text-xs md:text-sm text-gray-600 mb-4 leading-relaxed">
                All AV Live boardroom codecs, SIP endpoints, and UC headsets conform to global enterprise standards from our technology partners:
              </p>
              <div className="flex flex-wrap gap-2.5 text-xs font-bold">
                <a href="https://www.ipphone-warehouse.com/" target="_blank" rel="noopener" className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center bg-white border border-gray-200 rounded-xl text-[#1A2B4C] hover:border-[#0077B6] hover:text-[#0077B6] transition-colors">IP Phone Warehouse</a>
                <a href="https://www.hp.com/" target="_blank" rel="noopener" className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center bg-white border border-gray-200 rounded-xl text-[#1A2B4C] hover:border-[#0077B6] hover:text-[#0077B6] transition-colors">HP.com (Poly)</a>
                <a href="https://www.plantronics.com/" target="_blank" rel="noopener" className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center bg-white border border-gray-200 rounded-xl text-[#1A2B4C] hover:border-[#0077B6] hover:text-[#0077B6] transition-colors">Plantronics.com</a>
                <a href="https://www.cisco.com/" target="_blank" rel="noopener" className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center bg-white border border-gray-200 rounded-xl text-[#1A2B4C] hover:border-[#0077B6] hover:text-[#0077B6] transition-colors">Cisco.com</a>
                <a href="https://zoom.us/" target="_blank" rel="noopener" className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center bg-white border border-gray-200 rounded-xl text-[#1A2B4C] hover:border-[#0077B6] hover:text-[#0077B6] transition-colors">Zoom.us</a>
                <a href="https://www.webex.com/" target="_blank" rel="noopener" className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center bg-white border border-gray-200 rounded-xl text-[#1A2B4C] hover:border-[#0077B6] hover:text-[#0077B6] transition-colors">Webex.com</a>
                <a href="https://www.323.tv/" target="_blank" rel="noopener" className="px-3.5 py-2.5 min-h-[48px] min-w-[48px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center bg-white border border-gray-200 rounded-xl text-[#1A2B4C] hover:border-[#0077B6] hover:text-[#0077B6] transition-colors">323.tv</a>
              </div>
            </div>

            <div className="bg-[#F8F9FA] rounded-3xl p-6 md:p-8 border border-gray-100">
              <h3 className="text-lg font-black text-[#1A2B4C] mb-3">
                Connect with AV Live Communications on Social Media
              </h3>
              <p className="text-xs md:text-sm text-gray-600 mb-4 leading-relaxed">
                Watch live 3D hologram stage reels, boardroom acoustic walkthroughs, and Pakistan corporate event highlights across our official channels:
              </p>
              <div className="flex flex-wrap gap-2.5 text-xs font-bold">
                <a href="https://www.youtube.com/@AVLivePakistan" target="_blank" rel="noopener" className="px-4 py-2.5 min-w-[48px] min-h-[48px] inline-flex items-center justify-center bg-[#1A2B4C] text-white rounded-xl hover:bg-[#00B4D8] hover:text-[#1A2B4C] transition-colors">YouTube (@AVLivePakistan)</a>
                <a href="https://www.instagram.com/avlive25" target="_blank" rel="noopener" className="px-4 py-2.5 min-w-[48px] min-h-[48px] inline-flex items-center justify-center bg-[#1A2B4C] text-white rounded-xl hover:bg-[#00B4D8] hover:text-[#1A2B4C] transition-colors">Instagram (@avlive25)</a>
                <a href="https://www.tiktok.com/@almalikk00" target="_blank" rel="noopener" className="px-4 py-2.5 min-w-[48px] min-h-[48px] inline-flex items-center justify-center bg-[#1A2B4C] text-white rounded-xl hover:bg-[#00B4D8] hover:text-[#1A2B4C] transition-colors">TikTok (@almalikk00)</a>
                <a href="https://x.com/avlivepk" target="_blank" rel="noopener" className="px-4 py-2.5 min-w-[48px] min-h-[48px] inline-flex items-center justify-center bg-[#1A2B4C] text-white rounded-xl hover:bg-[#00B4D8] hover:text-[#1A2B4C] transition-colors">X (Twitter)</a>
                <a href="https://www.linkedin.com/company/avlivepk" target="_blank" rel="noopener" className="px-4 py-2.5 min-w-[48px] min-h-[48px] inline-flex items-center justify-center bg-[#1A2B4C] text-white rounded-xl hover:bg-[#00B4D8] hover:text-[#1A2B4C] transition-colors">LinkedIn Company</a>
                <a href="https://www.facebook.com/AvLivePakistan" target="_blank" rel="noopener" className="px-4 py-2.5 min-w-[48px] min-h-[48px] inline-flex items-center justify-center bg-[#1A2B4C] text-white rounded-xl hover:bg-[#00B4D8] hover:text-[#1A2B4C] transition-colors">Facebook (@AvLivePakistan)</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <React.Suspense fallback={null}>
        <RealProjectsAndClients defaultTab="all" compact={true} />
        <TopBrands />
      </React.Suspense>
    </div>
  );
}
