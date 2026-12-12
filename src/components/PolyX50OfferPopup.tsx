/// <reference types="vite/client" />
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ShoppingBag,
  ArrowRight,
  Truck,
  ShieldCheck,
  Check,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { buildFallbackProductFromGmcMeta } from '../lib/gmc-feed';

export type DealOfferId = 'logitech-rally-plus' | 'poly-x50';

interface DealOfferConfig {
  id: DealOfferId;
  tabLabel: string;
  tabShortLabel: string;
  tabPrice: string;
  tabMeta: string;
  slug: string;
  mpn: string;
  brand: string;
  eyebrowPrimary: string;
  savingsLabel: string;
  fulfillmentBadge: string;
  isPreOrder: boolean;
  deliveryNote: string;
  title: string;
  priceLabelTop: string;
  priceLabelBottom: string;
  salePrice: number;
  regularPrice: number;
  formattedSalePrice: string;
  formattedRegularPrice: string;
  description: string;
  descriptionHighlight: string;
  primaryCtaLabel: string;
  quotePrompt: string;
  quoteSuccessMessage: string;
  warrantyLine: string;
  imageSrc: string;
  cartImageSrc: string;
  imageAlt: string;
  imageTitle: string;
  imageWidth: number;
  imageHeight: number;
  showcaseCaption: string;
  panelBgClass: string;
  stageBgClass: string;
  accentTextClass: string;
  specsRows: { label: string; value: string; emphasize?: boolean }[];
  inquirySubject: string;
  inquiryMessagePrefix: string;
  cartName: string;
}

const DEAL_OFFERS: DealOfferConfig[] = [
  {
    id: 'logitech-rally-plus',
    tabLabel: 'Logitech Rally Plus',
    tabShortLabel: 'Rally Plus',
    tabPrice: 'PKR 675,000',
    tabMeta: 'Pre-Order · 2–4 Wks',
    slug: 'logitech-rally-plus-pre-order-deal-pakistan',
    mpn: '960-001225',
    brand: 'Logitech',
    eyebrowPrimary: 'Pre-Order Boardroom Deal',
    savingsLabel: 'Save 25%',
    fulfillmentBadge: 'Pre-Order · 2–4 Weeks Delivery',
    isPreOrder: true,
    deliveryNote: 'Pre-Order Deal · Estimated delivery time: 2 to 4 weeks across Pakistan.',
    title: 'Logitech Rally Plus 4K Large-Room System',
    priceLabelTop: 'Pre-Order',
    priceLabelBottom: 'Deal',
    salePrice: 675000,
    regularPrice: 895000,
    formattedSalePrice: '675,000',
    formattedRegularPrice: 'PKR 895,000',
    description:
      'Complete modular Ultra-HD 4K video conferencing kit for large boardrooms (14–46 seats): 15x HD zoom PTZ Rally Camera, 2x front-of-room Rally Speakers, 2x Rally Mic Pods, plus Display & Table Hubs —',
    descriptionHighlight: 'available on Pre-Order with 2 to 4 weeks insured delivery across Pakistan.',
    primaryCtaLabel: 'Pre-Order Now — PKR 675,000',
    quotePrompt: 'Or lock a formal FBR GST pre-order proforma invoice in your inbox:',
    quoteSuccessMessage:
      'Pre-order inquiry locked! Our AV specialist will email your PKR 675,000 proforma (2–4 weeks delivery) shortly.',
    warrantyLine:
      'Pre-Order (2–4 weeks delivery) · 2-Year official Logitech warranty & installation support.',
    imageSrc: '/assets/aistudio/rally-family-rally-plus_ae384665.webp',
    cartImageSrc: '/assets/aistudio/rally-family-rally-plus_ae384665.webp',
    imageAlt:
      'Logitech Rally Plus 4K PTZ Camera, Dual Speakers, Dual Mic Pods, Display Hub and Table Hub Pre-Order Deal Pakistan',
    imageTitle: 'Logitech Rally Plus Modular 4K System — Pre-Order PKR 675,000 (2–4 Weeks Delivery)',
    imageWidth: 800,
    imageHeight: 480,
    showcaseCaption: '4K 15x Zoom PTZ Camera · 2 Speakers · 2 Mic Pods · Dual Hubs',
    panelBgClass: 'bg-[#EBF2F7]',
    stageBgClass: 'bg-gradient-to-b from-white via-white to-slate-50/90',
    accentTextClass: 'text-[#0B4F71]',
    specsRows: [
      { label: 'Pre-Order Price', value: 'PKR 675,000', emphasize: true },
      { label: 'Fulfillment', value: 'Pre-Order · 2–4 Weeks', emphasize: true },
      { label: 'In the Box', value: '4K Cam + 2 Speakers + 2 Mics + Hubs' },
    ],
    inquirySubject: 'Logitech Rally Plus Pre-Order Deal Claim (PKR 675,000 • 2–4 Weeks Delivery)',
    inquiryMessagePrefix:
      'Special Offer Popup Pre-Order Claim: Logitech Rally Plus 4K Modular Video Conferencing System (MPN: 960-001225) at PKR 675,000 (Pre-Order, 2 to 4 weeks delivery time across Pakistan).',
    cartName: 'Logitech Rally Plus 4K System (Pre-Order Deal — 2–4 Weeks Delivery)',
  },
  {
    id: 'poly-x50',
    tabLabel: 'Poly Studio X50 + TC8',
    tabShortLabel: 'Poly X50 + TC8',
    tabPrice: 'PKR 399,000',
    tabMeta: 'In Stock · Free Delivery',
    slug: 'poly-studio-x50-tc8-special-offer-pakistan',
    mpn: '2215-86399-001',
    brand: 'HP Poly',
    eyebrowPrimary: 'Limited Conference Room Deal',
    savingsLabel: 'Save 53%',
    fulfillmentBadge: 'Free Delivery in Pakistan',
    isPreOrder: false,
    deliveryNote: 'Ready to ship · Free insured nationwide delivery across Lahore, Karachi & Islamabad.',
    title: 'Poly Studio X50 4K + TC8 Controller',
    priceLabelTop: 'Special',
    priceLabelBottom: 'Offer',
    salePrice: 399000,
    regularPrice: 850000,
    formattedSalePrice: '399,000',
    formattedRegularPrice: 'PKR 850,000',
    description:
      'Upgrade medium-to-large conference rooms with 4K UltraHD DirectorAI auto-framing video, boardroom-filling stereo speakers, the Poly TC8 8" touch controller, and native Zoom & Teams integration —',
    descriptionHighlight: 'including free insured delivery anywhere in Pakistan.',
    primaryCtaLabel: 'Buy Now — PKR 399,000',
    quotePrompt: 'Or claim an official FBR GST corporate bundle quote right in your inbox:',
    quoteSuccessMessage:
      'Offer locked! Our AV specialist will email your PKR 399,000 Poly Studio X50 + TC8 quote shortly.',
    warrantyLine:
      'Official 1-Year HP Poly warranty, free delivery across Pakistan & installation support.',
    imageSrc: '/images/products/poly-studio-x50-tc8-offer.webp',
    cartImageSrc:
      'https://firebasestorage.googleapis.com/v0/b/studio-5367437135-24ac6.firebasestorage.app/o/Products%2Fpoly-studio-x50-png-3cq9.webp?alt=media&token=bc3614ec-64f7-405b-95df-7a793acd7563',
    imageAlt: 'Poly Studio X50 4K Video Bar and Poly TC8 Touch Controller Special Offer Pakistan',
    imageTitle: 'Poly Studio X50 4K Video Bar + Poly TC8 Touch Controller Bundle — PKR 399,000',
    imageWidth: 720,
    imageHeight: 576,
    showcaseCaption: 'All-in-One 4K Video Bar + TC8 Touch Panel · Dual 4K Display Support',
    panelBgClass: 'bg-[#c7f5c7]',
    stageBgClass: 'bg-gradient-to-b from-white via-white to-emerald-50/40',
    accentTextClass: 'text-emerald-800',
    specsRows: [
      { label: 'Bundle Price', value: 'PKR 399,000 (Inc. Delivery)', emphasize: true },
      { label: 'Included Hardware', value: 'Studio X50 Bar + TC8 Panel' },
      { label: 'Nationwide Shipping', value: 'Free (Lahore, KHI, ISB)', emphasize: true },
    ],
    inquirySubject: 'Poly Studio X50 + TC8 Deal Claim (PKR 399,000 • Free Delivery)',
    inquiryMessagePrefix:
      'Special Offer Popup Claim: Poly Studio X50 4K + Poly TC8 Touch Controller Bundle (MPN: 2215-86399-001) at PKR 399,000 including Free Delivery within Pakistan.',
    cartName:
      'Poly Studio X50 4K + TC8 Touch Controller Bundle (Special Offer — Free Delivery Pakistan)',
  },
];

const SESSION_SEEN_KEY = 'avlive_deals_popup_seen_v2';

export function triggerDealOfferPopup(dealId?: DealOfferId) {
  window.dispatchEvent(new CustomEvent('open-poly-x50-offer', { detail: { dealId } }));
}

export function triggerPolyX50OfferPopup(dealId?: DealOfferId) {
  triggerDealOfferPopup(dealId);
}

export function PolyX50OfferPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [email, setEmail] = useState('');
  const [statusDealId, setStatusDealId] = useState<DealOfferId | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [addedDealId, setAddedDealId] = useState<DealOfferId | null>(null);
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const activeDeal = DEAL_OFFERS[activeIndex] || DEAL_OFFERS[0];

  const isAdminOrCheckout =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/cart') ||
    location.pathname.startsWith('/setup-wizard');

  useEffect(() => {
    const win = window as unknown as {
      __avlivePendingDealOpen?: { open: boolean; dealId?: DealOfferId };
    };
    if (win.__avlivePendingDealOpen?.open) {
      const pendingId = win.__avlivePendingDealOpen.dealId;
      delete win.__avlivePendingDealOpen;
      if (pendingId) {
        const idx = DEAL_OFFERS.findIndex((d) => d.id === pendingId);
        if (idx >= 0) setActiveIndex(idx);
      }
      setIsOpen(true);
    }

    const handleOpenEvent = (event: Event) => {
      const customEvent = event as CustomEvent<{ dealId?: DealOfferId } | undefined>;
      const requestedDealId = customEvent?.detail?.dealId;
      if (requestedDealId) {
        const idx = DEAL_OFFERS.findIndex((d) => d.id === requestedDealId);
        if (idx >= 0) setActiveIndex(idx);
      }
      setIsOpen(true);
    };
    window.addEventListener('open-poly-x50-offer', handleOpenEvent);
    return () => {
      window.removeEventListener('open-poly-x50-offer', handleOpenEvent);
    };
  }, []);

  // Auto-open once per browser session after >=10s dwell + interaction/scroll intent
  useEffect(() => {
    if (isAdminOrCheckout) return;
    try {
      const alreadySeen = sessionStorage.getItem(SESSION_SEEN_KEY);
      if (!alreadySeen) {
        let opened = false;
        let dwellReady = false;
        let userInteracted = false;

        const openOnce = () => {
          if (opened) return;
          opened = true;
          cleanup();
          setIsOpen(true);
          try {
            sessionStorage.setItem(SESSION_SEEN_KEY, 'true');
          } catch {
            // ignore storage quota errors
          }
        };

        const onInteract = () => {
          userInteracted = true;
          if (dwellReady) {
            window.setTimeout(openOnce, 800);
          }
        };

        const cleanup = () => {
          window.clearTimeout(dwellTimer);
          window.removeEventListener('scroll', onInteract);
          window.removeEventListener('pointerdown', onInteract);
        };

        window.addEventListener('scroll', onInteract, { once: true, passive: true });
        window.addEventListener('pointerdown', onInteract, { once: true, passive: true });
        const dwellTimer = window.setTimeout(() => {
          dwellReady = true;
          if (userInteracted) {
            openOnce();
          }
        }, 10000);
        return cleanup;
      }
    } catch {
      // ignore sessionStorage restrictions
    }
  }, [isAdminOrCheckout]);

  // Escape & Arrow keyboard navigation + lock background scroll while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % DEAL_OFFERS.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + DEAL_OFFERS.length) % DEAL_OFFERS.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const getDealCartItem = (deal: DealOfferConfig) => {
    const prod = buildFallbackProductFromGmcMeta(deal.slug);
    return {
      id: prod?.id || deal.slug,
      productId: prod?.id || deal.slug,
      slug: deal.slug,
      name: deal.cartName,
      price: deal.salePrice,
      regularPrice: deal.regularPrice,
      image: deal.cartImageSrc,
      sku: deal.mpn,
      brand: deal.brand,
    };
  };

  const handleBuyNow = () => {
    addToCart(getDealCartItem(activeDeal), 1);
    setIsOpen(false);
    navigate('/checkout');
  };

  const handleAddToCartOnly = () => {
    addToCart(getDealCartItem(activeDeal), 1);
    setAddedDealId(activeDeal.id);
    window.setTimeout(() => {
      setAddedDealId((prev) => (prev === activeDeal.id ? null : prev));
    }, 3000);
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;

    const claimedDeal = activeDeal;
    setSubmitting(true);
    setStatusDealId(claimedDeal.id);
    setEmail('');

    try {
      const [{ collection, addDoc, serverTimestamp }, { db }] = await Promise.all([
        import('firebase/firestore'),
        import('../lib/firebase/client'),
      ]);
      await addDoc(collection(db, 'inquiries'), {
        fullName: cleanEmail.split('@')[0].slice(0, 60) || 'Corporate Buyer',
        organization: cleanEmail.split('@')[1]?.slice(0, 80) || 'Enterprise Conference Room Deal',
        email: cleanEmail.slice(0, 120),
        phone: '+92-321-4256263',
        subject: claimedDeal.inquirySubject,
        message: `${claimedDeal.inquiryMessagePrefix} Work Email: ${cleanEmail}.`,
        status: 'new',
        createdAt: serverTimestamp(),
      });
    } catch {
      // Fail-open UI confirmation even if offline
    } finally {
      setSubmitting(false);
    }
  };

  if (isAdminOrCheckout) return null;

  return (
    <>
      {/* Compact Floating Re-Open Deal Launcher */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Active Deals: Logitech Rally Plus Pre-Order PKR 675,000 and Poly Studio X50 + TC8 PKR 399,000"
          className={`fixed ${
            location.pathname.startsWith('/product/')
              ? 'bottom-[136px] lg:bottom-6'
              : 'bottom-[72px] lg:bottom-6'
          } left-3 lg:left-6 z-[85] max-w-[calc(100vw-24px)] inline-flex items-center gap-2 bg-[#141816] hover:bg-[#232b27] text-white border border-white/20 px-3.5 py-2.5 min-h-[44px] rounded-xl font-bold text-xs shadow-[0_10px_28px_rgba(0,0,0,0.32)] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer`}
        >
          <span className="font-mono tabular-nums text-[#93D5FF] font-bold whitespace-nowrap shrink-0">
            2 Deals
          </span>
          <span aria-hidden="true" className="text-white/35 shrink-0">
            ·
          </span>
          <span className="truncate tabular-nums">
            Rally Plus 675k · Poly X50 399k
          </span>
        </button>
      )}

      {/* Fullscreen Responsive Modal Overlay */}
      {isOpen && (
        <div
          id="offerOverlay"
          className="fixed inset-0 z-[120] flex items-center justify-center p-2.5 sm:p-5 lg:p-6"
        >
          {/* Conference Room Environment Backdrop */}
          <div
            aria-hidden="true"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-[#1a2230] bg-[url('/images/video-conference/boardroom-hero.webp')] bg-cover bg-center brightness-45 blur-[3px] scale-[1.03]"
          />
          <div
            aria-hidden="true"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/60"
          />

          {/* Responsive Dialog Container — Pinned Top Switcher + Scroll-Safe Body */}
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="offerTitle"
            className="relative z-10 w-full max-w-[1040px] max-h-[92dvh] flex flex-col bg-white rounded-2xl overflow-hidden shadow-[0_28px_70px_rgba(0,0,0,0.5)] border border-white/15"
          >
            {/* Pinned Top Deal Switcher & Integrated Close Button (Zero Viewport Clipping on Mobile) */}
            <div className="shrink-0 bg-[#0F172A] px-3 py-2.5 sm:px-5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3 border-b border-white/10">
              <div
                role="tablist"
                aria-label="Switch between active conference room deals"
                className="flex-1 min-w-0 grid grid-cols-2 sm:flex sm:items-center gap-1.5"
              >
                {DEAL_OFFERS.map((deal, idx) => {
                  const isSelected = idx === activeIndex;
                  return (
                    <button
                      key={deal.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveIndex(idx)}
                      className={`px-2.5 sm:px-4 py-2 min-h-[44px] rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 min-w-0 ${
                        isSelected
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-slate-300 hover:text-white bg-white/5 sm:bg-transparent hover:bg-white/10'
                      }`}
                    >
                      <span className="sm:hidden truncate">{deal.tabShortLabel}</span>
                      <span className="hidden sm:inline whitespace-nowrap">{deal.tabLabel}</span>
                      <span
                        aria-hidden="true"
                        className={`hidden sm:inline ${isSelected ? 'text-slate-400' : 'text-slate-500'}`}
                      >
                        ·
                      </span>
                      <span className="font-mono tabular-nums font-bold whitespace-nowrap shrink-0">
                        {deal.tabPrice}
                      </span>
                      <span
                        className={`hidden lg:inline text-[11px] font-medium whitespace-nowrap ${
                          isSelected ? 'text-slate-600' : 'text-slate-400'
                        }`}
                      >
                        ({deal.tabMeta})
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev - 1 + DEAL_OFFERS.length) % DEAL_OFFERS.length)
                  }
                  aria-label="Previous deal"
                  className="hidden md:flex w-10 h-10 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="hidden md:inline text-xs font-mono tabular-nums text-slate-400 px-1">
                  {activeIndex + 1}/{DEAL_OFFERS.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % DEAL_OFFERS.length)}
                  aria-label="Next deal"
                  className="hidden md:flex w-10 h-10 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
                <button
                  type="button"
                  id="closePopup"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close active deals popup"
                  title="Close"
                  className="w-[44px] h-[44px] rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer flex items-center justify-center transition-colors ml-0.5 sm:ml-1"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Scrollable Responsive Body — Prominent Image First on Mobile, Expansive 52% Showcase on Desktop */}
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <div className="group grid grid-cols-1 md:grid-cols-[0.96fr_1.04fr] lg:grid-cols-[0.95fr_1.05fr] items-stretch bg-white">
                {/* Prominent Hardware Showcase Panel (Top on Mobile, Large Right Hero Stage on Desktop) */}
                <div
                  className={`order-1 md:order-2 relative ${activeDeal.stageBgClass} flex flex-col items-center justify-between px-4 pt-4 pb-5 sm:px-7 sm:py-7 lg:px-9 lg:py-8 border-b md:border-b-0 md:border-l border-slate-200/80`}
                >
                  {/* Top Hardware Identifier Line */}
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600 mb-3 sm:mb-4">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-slate-900 shrink-0" />
                      <span className="font-mono">MPN: {activeDeal.mpn}</span>
                    </span>
                    <span className={`inline-flex items-center gap-1 font-bold ${activeDeal.accentTextClass}`}>
                      {activeDeal.isPreOrder ? <Clock size={13} /> : <Truck size={13} />}
                      {activeDeal.fulfillmentBadge}
                    </span>
                  </div>

                  {/* Expansive Prominent Product Image Stage */}
                  <Link
                    to={`/product/${activeDeal.slug}`}
                    onClick={() => setIsOpen(false)}
                    className="w-full flex-1 flex items-center justify-center rounded-xl bg-white border border-slate-200/70 p-4 sm:p-6 lg:p-8 shadow-xs min-h-[210px] sm:min-h-[270px] md:min-h-[320px] lg:min-h-[350px]"
                    title={activeDeal.imageTitle}
                  >
                    <img
                      src={activeDeal.imageSrc}
                      alt={activeDeal.imageAlt}
                      title={activeDeal.imageTitle}
                      width={activeDeal.imageWidth}
                      height={activeDeal.imageHeight}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      id="product-img"
                      className={`w-full max-w-[460px] max-h-[210px] sm:max-h-[260px] md:max-h-[320px] lg:max-h-[350px] h-auto object-contain transition-transform duration-300 ${
                        activeDeal.id === 'poly-x50'
                          ? 'group-hover:scale-103 drop-shadow-[0_18px_28px_rgba(0,0,0,0.16)]'
                          : 'group-hover:scale-103 drop-shadow-[0_16px_26px_rgba(15,23,42,0.14)]'
                      }`}
                    />
                  </Link>

                  {/* Clean Hardware Caption & Key Spec Matrix */}
                  <div className="w-full mt-3.5 sm:mt-4">
                    <div className="text-center text-xs font-semibold text-slate-600 mb-3">
                      {activeDeal.showcaseCaption}
                    </div>

                    <div className="w-full border-t border-slate-200 pt-3 text-xs text-[#141816] space-y-1.5">
                      {activeDeal.specsRows.map((row) => (
                        <div key={row.label} className="flex items-center justify-between gap-3">
                          <span className="text-slate-500 font-medium shrink-0">{row.label}</span>
                          <span
                            className={`text-right tabular-nums ${
                              row.emphasize
                                ? `font-bold ${activeDeal.accentTextClass}`
                                : 'font-semibold text-slate-900'
                            }`}
                          >
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Offer Details, Pricing & Actions Panel (Below Image on Mobile, Left Column on Desktop) */}
                <div
                  className={`order-2 md:order-1 relative ${activeDeal.panelBgClass} px-4 py-5 sm:px-7 sm:py-7 lg:px-9 lg:py-8 flex flex-col justify-center transition-colors duration-200`}
                >
                  {/* Clean Unboxed Eyebrow Metadata */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[#141816] mb-2">
                    <span>{activeDeal.eyebrowPrimary}</span>
                    <span aria-hidden="true" className="text-[#141816]/40">
                      ·
                    </span>
                    <span className="font-extrabold">{activeDeal.savingsLabel}</span>
                  </div>

                  {/* Product Title */}
                  <h2
                    id="offerTitle"
                    className="text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-tight text-[#141816] mb-3 leading-snug text-balance"
                  >
                    {activeDeal.title}
                  </h2>

                  {/* Price Block with Tabular Numerals */}
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-3">
                    <div className="flex flex-col text-xs font-bold leading-tight text-[#141816]/80">
                      <span>{activeDeal.priceLabelTop}</span>
                      <span>{activeDeal.priceLabelBottom}</span>
                    </div>
                    <div className="text-3xl sm:text-4xl lg:text-[42px] font-black leading-[0.98] tracking-tight text-[#141816] tabular-nums">
                      <span className="text-base sm:text-lg font-extrabold tracking-normal mr-1">
                        PKR
                      </span>
                      {activeDeal.formattedSalePrice}
                    </div>
                    <div className="text-sm sm:text-base font-bold text-[#b91c1c] line-through decoration-2 tabular-nums">
                      {activeDeal.formattedRegularPrice}
                    </div>
                  </div>

                  {/* Explicit Pre-Order / Fulfillment Callout Strip */}
                  <div className="mb-3.5 py-2.5 px-3 rounded-lg bg-white/85 border border-[#141816]/15 text-xs font-semibold text-[#141816] flex items-center gap-2">
                    {activeDeal.isPreOrder ? (
                      <Clock size={15} className="shrink-0 text-[#0B4F71]" />
                    ) : (
                      <Truck size={15} className="shrink-0 text-emerald-700" />
                    )}
                    <span>{activeDeal.deliveryNote}</span>
                  </div>

                  {/* Offer Description */}
                  <p className="text-sm leading-relaxed text-[#24302c] mb-4">
                    {activeDeal.description}{' '}
                    <strong className="text-[#141816] font-bold">
                      {activeDeal.descriptionHighlight}
                    </strong>
                  </p>

                  {/* Responsive Primary Action Row */}
                  <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 mb-4">
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="w-full sm:w-auto justify-center bg-[#141816] hover:bg-[#28302c] text-white rounded-lg px-5 py-3 min-h-[44px] text-xs font-bold tracking-wide cursor-pointer inline-flex items-center gap-2 shadow-sm transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
                    >
                      <ShoppingBag size={14} /> {activeDeal.primaryCtaLabel}
                    </button>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleAddToCartOnly}
                        className="flex-1 sm:flex-initial justify-center bg-white/95 hover:bg-white text-[#141816] border border-[#141816]/25 rounded-lg px-4 py-3 min-h-[44px] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        {addedDealId === activeDeal.id ? (
                          <>
                            <Check size={14} className="text-emerald-700" /> Added to Cart
                          </>
                        ) : (
                          'Add to Cart'
                        )}
                      </button>

                      <Link
                        to={`/product/${activeDeal.slug}`}
                        onClick={() => setIsOpen(false)}
                        className="text-xs font-bold text-[#141816] underline underline-offset-4 hover:opacity-75 inline-flex items-center gap-1 py-2.5 px-1 whitespace-nowrap"
                      >
                        Full Specs <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-[#141816] mb-2">
                    {activeDeal.quotePrompt}
                  </p>

                  {/* Inline Corporate Quote Form */}
                  <form
                    id="offerForm"
                    onSubmit={handleClaimSubmit}
                    className="flex flex-col sm:flex-row sm:items-end gap-2.5 sm:gap-3 mb-3"
                  >
                    <div className="flex-1">
                      <input
                        type="email"
                        id="emailInput"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Work email address"
                        aria-label={`Work email address for ${activeDeal.title}`}
                        required
                        className="w-full bg-white/60 sm:bg-transparent border border-[#141816]/20 sm:border-0 sm:border-b-[1.5px] sm:border-[#141816]/35 focus:border-[#141816] rounded-lg sm:rounded-none py-2.5 px-3 sm:px-0.5 text-sm font-medium text-[#141816] placeholder:text-[#141816]/60 outline-none transition-colors min-h-[44px]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto bg-[#141816] hover:bg-[#28302c] text-white border-0 rounded-lg px-5 py-2.5 min-h-[44px] text-xs font-bold cursor-pointer whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      {submitting
                        ? 'Locking...'
                        : activeDeal.isPreOrder
                        ? 'Reserve Pre-Order'
                        : 'Claim Offer'}
                    </button>
                  </form>

                  {/* Confirmation Message */}
                  {statusDealId === activeDeal.id && (
                    <div
                      id="statusMsg"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#141816] px-3.5 py-2 rounded-lg w-fit mb-2.5"
                    >
                      <Check size={14} className="shrink-0 text-emerald-400" />
                      <span>{activeDeal.quoteSuccessMessage}</span>
                    </div>
                  )}

                  <p className="text-xs font-medium text-[#2d3831] flex items-center gap-1.5">
                    <ShieldCheck size={14} className="shrink-0 text-[#141816]" />
                    <span>{activeDeal.warrantyLine}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
