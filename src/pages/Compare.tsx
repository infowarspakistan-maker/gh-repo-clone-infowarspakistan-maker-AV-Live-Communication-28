import React, { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  Check,
  Info,
  Scale,
  SlidersHorizontal,
} from 'lucide-react';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/Breadcrumbs';
import {
  COMPARISON_PAGES,
  ComparisonPageBlueprint,
  getComparisonBySlug,
} from '../lib/programmatic-seo-catalog';
import {
  PRODUCT_GMC_METADATA,
  buildFallbackProductFromGmcMeta,
  getProductHref,
  resolveProductPricing,
} from '../lib/gmc-feed';
import { useCurrency } from '../contexts/CurrencyContext';

type ComparatorCategory = 'video-conferencing' | 'led-tv-displays' | 'ip-phones' | 'projectors';

const CATEGORY_SKU_POOLS: Record<
  ComparatorCategory,
  { label: string; defaultSlugs: [string, string, string]; poolSlugs: string[] }
> = {
  'video-conferencing': {
    label: 'Video Conferencing',
    defaultSlugs: [
      'poly-studio-x50-tc8-special-offer-pakistan',
      'logitech-rally-bar-pakistan',
      'cisco-room-kit-eq-pakistan',
    ],
    poolSlugs: [
      'poly-studio-x50-tc8-special-offer-pakistan',
      'poly-studio-x52-pakistan',
      'poly-studio-x72-pakistan',
      'polycom-realpresence-group-500-pakistan',
      'poly-g7500-pakistan',
      'logitech-rally-bar-pakistan',
      'logitech-rally-bar-mini-pakistan',
      'cisco-room-bar-pakistan',
      'cisco-room-bar-pro-pakistan',
      'cisco-room-kit-plus-pakistan',
      'cisco-room-kit-eq-pakistan',
    ],
  },
  'led-tv-displays': {
    label: 'LED TVs & Displays',
    defaultSlugs: [
      'samsung-du7000-75-inch-4k-crystal-uhd-smart-tv-pakistan',
      'tcl-p6l-75-inch-4k-led-google-tv-pakistan',
      'samsung-du8000-85-inch-4k-crystal-uhd-smart-tv-pakistan',
    ],
    poolSlugs: [
      'samsung-u8000f-55-inch-4k-crystal-uhd-smart-tv-pakistan',
      'samsung-u8000f-65-inch-4k-crystal-uhd-smart-tv-pakistan',
      'samsung-du7000-75-inch-4k-crystal-uhd-smart-tv-pakistan',
      'samsung-du8000-85-inch-4k-crystal-uhd-smart-tv-pakistan',
      'tcl-v6d-55-inch-4k-google-tv-pakistan',
      'tcl-p6l-65-inch-4k-led-google-tv-pakistan',
      'tcl-p6l-75-inch-4k-led-google-tv-pakistan',
      'tcl-p755-75-inch-4k-uhd-google-tv-pakistan',
      'tcl-p79l-65-inch-4k-google-tv-pakistan',
    ],
  },
  'ip-phones': {
    label: 'IP Phones & PBX',
    defaultSlugs: [
      'cisco-8841-ip-phone-pakistan',
      'yealink-sip-t46s-pakistan',
      'poly-vvx-411-pakistan',
    ],
    poolSlugs: [
      'cisco-8841-ip-phone-pakistan',
      'yealink-sip-t46s-pakistan',
      'poly-vvx-411-pakistan',
      'polycom-vvx-250-pakistan',
      'fanvil-x4-ip-phone-pakistan',
      'grandstream-gxp2170-pakistan',
      'grandstream-ucm6308-pakistan',
      '3cx-pro-8-sc-pakistan',
    ],
  },
  projectors: {
    label: 'Projectors',
    defaultSlugs: [
      'epson-lifestudio-flex-plus-pakistan',
      'benq-w4100i-pakistan',
      'sony-bravia-projector-7-pakistan',
    ],
    poolSlugs: [
      'epson-lifestudio-flex-plus-pakistan',
      'benq-w4100i-pakistan',
      'benq-tk705i-pakistan',
      'sony-bravia-projector-7-pakistan',
      'panasonic-pt-vmz82-pakistan',
      'panasonic-pt-rq45k-pakistan',
      'viewsonic-x1-4k-pro-pakistan',
      'optoma-gt4000uhd-pakistan',
    ],
  },
};

function parseSpecsMap(raw?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw) return out;
  raw
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((entry) => {
      const idx = entry.indexOf(':');
      if (idx > 0) {
        const key = entry.slice(0, idx).trim();
        const val = entry.slice(idx + 1).trim();
        if (key && val) out[key] = val;
      }
    });
  return out;
}

function ComparisonDetailView({ page }: { page: ComparisonPageBlueprint }) {
  const { formatPrice } = useCurrency();
  const canonicalUrl = `https://avlive.com.pk/compare/${page.slug}`;

  const recommendedProducts = useMemo(
    () =>
      page.recommendedSkus
        .map((sku) => buildFallbackProductFromGmcMeta(sku))
        .filter((item): item is Record<string, any> => Boolean(item)),
    [page.recommendedSkus]
  );

  const otherComparisons = COMPARISON_PAGES.filter((c) => c.slug !== page.slug);

  const schemaGraph: Record<string, any>[] = [
    {
      '@type': 'ItemList',
      '@id': `${canonicalUrl}#comparison`,
      name: page.headline,
      description: page.metaDescription,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: page.optionAName },
        { '@type': 'ListItem', position: 2, name: page.optionBName },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: page.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
        { '@type': 'ListItem', position: 2, name: 'Compare Hardware & Solutions', item: 'https://avlive.com.pk/compare' },
        { '@type': 'ListItem', position: 3, name: `${page.optionAName} vs ${page.optionBName}`, item: canonicalUrl },
      ],
    },
  ];

  recommendedProducts.slice(0, 2).forEach((prod) => {
    const pricing = resolveProductPricing(prod);
    if (pricing.effectivePrice > 0) {
      schemaGraph.push({
        '@type': 'Product',
        name: prod.name,
        brand: { '@type': 'Brand', name: prod.brand || 'AV Live' },
        mpn: prod.mpn || prod.sku,
        url: `https://avlive.com.pk${getProductHref(prod, prod.slug || prod.id)}`,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'PKR',
          price: pricing.effectivePrice,
          availability: 'https://schema.org/InStock',
        },
      });
    }
  });

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <SEO
        title={page.seoTitle}
        description={page.metaDescription}
        image={`https://avlive.com.pk${page.image}`}
        imageAlt={page.imageAlt}
        url={canonicalUrl}
        type="article"
        schema={{ '@context': 'https://schema.org', '@graph': schemaGraph }}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
          <Breadcrumbs
            items={[
              { label: 'Compare', path: '/compare' },
              { label: `${page.optionAName} vs ${page.optionBName}` },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mt-4">
            <div className="lg:col-span-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0088A8]">
                {page.typeLabel} · Unbiased Engineering Analysis
              </p>
              <h1 className="text-3xl md:text-4xl font-bold text-[#1A2B4C] tracking-tight mt-2 leading-tight">
                {page.headline}
              </h1>
              <p className="text-base text-slate-600 mt-3 leading-relaxed">
                {page.subtitle}
              </p>

              <div className="mt-5 bg-slate-50 border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Direct Engineering Verdict
                </p>
                <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                  {page.answerFirstSummary}
                </p>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/10]">
                <img
                  src={page.image}
                  alt={page.imageAlt}
                  width={640}
                  height={400}
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <section aria-labelledby="decision-matrix-heading">
          <h2 id="decision-matrix-heading" className="text-2xl font-bold text-[#1A2B4C] mb-5">
            Decision Guide: When to Choose Each Option
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-lg font-bold text-[#1A2B4C]">
                Choose {page.optionAName} If...
              </h3>
              <ul className="mt-4 space-y-3">
                {page.chooseAIf.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <Check className="w-4 h-4 text-[#0088A8] mt-0.5 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-lg font-bold text-[#1A2B4C]">
                Choose {page.optionBName} If...
              </h3>
              <ul className="mt-4 space-y-3">
                {page.chooseBIf.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <Check className="w-4 h-4 text-slate-600 mt-0.5 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="side-by-side-table-heading">
          <h2 id="side-by-side-table-heading" className="text-2xl font-bold text-[#1A2B4C] mb-4">
            {page.comparisonTable.caption}
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {page.comparisonTable.headers.map((header) => (
                    <th
                      key={header}
                      className="py-3.5 px-5 text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {page.comparisonTable.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-3.5 px-5 ${
                          cIdx === 0
                            ? 'font-semibold text-[#1A2B4C]'
                            : /Rs\.|%/.test(cell)
                              ? 'font-mono tabular-nums text-slate-700'
                              : 'text-slate-700'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {recommendedProducts.length > 0 && (
          <section className="mt-12" aria-labelledby="compare-skus-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Verified In-Stock Models · Live Pakistan Pricing
                </p>
                <h2 id="compare-skus-heading" className="text-2xl font-bold text-[#1A2B4C] mt-1">
                  Compare Real Models Referenced Above
                </h2>
              </div>
              <Link
                to={page.parentPillarPath}
                className="text-sm font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
              >
                Explore {page.parentPillarLabel}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {recommendedProducts.map((product) => {
                const pricing = resolveProductPricing(product);
                const href = getProductHref(product, product.slug || product.id);
                const imgSrc =
                  (Array.isArray(product.images) && product.images[0]) ||
                  product.image ||
                  '/images/video-conference/boardroom-hero.webp';
                return (
                  <article
                    key={product.slug || product.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#00B4D8] transition-colors"
                  >
                    <div className="bg-slate-50 border-b border-slate-100 aspect-[16/10] flex items-center justify-center p-4">
                      <img
                        src={imgSrc}
                        alt={product.imageAltText || `${product.name} in Pakistan`}
                        width={320}
                        height={200}
                        loading="lazy"
                        className="max-h-36 w-auto object-contain"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <p className="text-xs font-medium text-slate-500">
                        {product.brand} · {product.mpn || product.sku || 'Official Stock'}
                      </p>
                      <h3 className="text-sm font-bold text-[#1A2B4C] mt-1 leading-snug">
                        <Link to={href} className="hover:text-[#0088A8]">
                          {product.name}
                        </Link>
                      </h3>
                      <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="font-mono tabular-nums text-sm font-bold text-[#1A2B4C]">
                          {pricing.effectivePrice > 0 ? formatPrice(pricing.effectivePrice) : 'Get Quote'}
                        </span>
                        <Link
                          to={href}
                          className="text-xs font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
                        >
                          Specs
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <section className="mt-12 bg-[#1A2B4C] text-white rounded-2xl p-7 md:p-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold">
              Still Deciding Between {page.optionAName} and {page.optionBName}?
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Run your room dimensions through our PKR Budget Calculator or book a live side-by-side demo with our AV engineers in Lahore, Karachi, or Islamabad.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/calculators"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#00B4D8] hover:bg-[#0096B4] text-white text-sm font-semibold transition-colors"
            >
              <Calculator className="w-4 h-4" />
              Open PKR Calculator
            </Link>
            <Link
              to="/room-designer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors"
            >
              Launch 3D Room Designer
            </Link>
          </div>
        </section>

        {page.faqs.length > 0 && (
          <section className="mt-12" aria-labelledby="compare-detail-faqs">
            <h2 id="compare-detail-faqs" className="text-2xl font-bold text-[#1A2B4C] mb-5">
              Buyer Evaluation FAQs
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {page.faqs.map((faq) => (
                <div key={faq.q} className="bg-white border border-slate-200 rounded-xl p-5">
                  <h3 className="text-base font-bold text-[#1A2B4C]">{faq.q}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-12" aria-labelledby="other-comparisons-heading">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 id="other-comparisons-heading" className="text-xl font-bold text-[#1A2B4C]">
              More Brand & Production Comparisons
            </h2>
            <Link
              to="/compare"
              className="text-sm font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
            >
              Open Interactive SKU Matrix
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {otherComparisons.map((c) => (
              <Link
                key={c.slug}
                to={`/compare/${c.slug}`}
                className="bg-white border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 flex flex-col justify-between transition-colors"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-500">{c.typeLabel}</p>
                  <h3 className="text-sm font-bold text-[#1A2B4C] mt-1 leading-snug">
                    {c.optionAName} vs {c.optionBName}
                  </h3>
                </div>
                <span className="text-xs font-semibold text-[#0088A8] mt-3 inline-flex items-center gap-1">
                  Compare
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function Compare() {
  const { slug } = useParams<{ slug?: string }>();
  const { formatPrice } = useCurrency();
  const [category, setCategory] = useState<ComparatorCategory>('video-conferencing');
  const [selectedByCat, setSelectedByCat] = useState<Record<ComparatorCategory, [string, string, string]>>({
    'video-conferencing': CATEGORY_SKU_POOLS['video-conferencing'].defaultSlugs,
    'led-tv-displays': CATEGORY_SKU_POOLS['led-tv-displays'].defaultSlugs,
    'ip-phones': CATEGORY_SKU_POOLS['ip-phones'].defaultSlugs,
    projectors: CATEGORY_SKU_POOLS.projectors.defaultSlugs,
  });

  if (slug) {
    const matched = getComparisonBySlug(slug);
    if (!matched) {
      return <Navigate to="/compare" replace />;
    }
    return <ComparisonDetailView page={matched} />;
  }

  const activePool = CATEGORY_SKU_POOLS[category].poolSlugs.filter((s) => Boolean(PRODUCT_GMC_METADATA[s]));
  const selectedSlugs = selectedByCat[category];

  const selectedProducts = useMemo(
    () =>
      selectedSlugs.map((s) => {
        const product = buildFallbackProductFromGmcMeta(s);
        const meta = PRODUCT_GMC_METADATA[s];
        const specs = parseSpecsMap(meta?.defaultSpecs || product?.specs);
        return { slug: s, product, meta, specs };
      }),
    [selectedSlugs]
  );

  const specKeys = useMemo(() => {
    const set = new Set<string>();
    selectedProducts.forEach((p) => {
      Object.keys(p.specs).forEach((k) => set.add(k));
    });
    return Array.from(set).slice(0, 7);
  }, [selectedProducts]);

  const handleSlotChange = (slotIdx: 0 | 1 | 2, nextSlug: string) => {
    setSelectedByCat((prev) => {
      const next = [...prev[category]] as [string, string, string];
      next[slotIdx] = nextSlug;
      return { ...prev, [category]: next };
    });
  };

  const hubFaqs = [
    {
      q: 'Can I compare any 3 models side by side across Poly, Cisco, Logitech, Samsung, and TCL?',
      a: 'Yes. Select a hardware category above and use the three column dropdown selectors to compare live PKR pricing, MPN identifiers, optics, audio range, and warranty terms directly from our Pakistan catalog.',
    },
    {
      q: 'Why does AV Live publish honest brand-vs-brand and event agency comparisons?',
      a: 'Enterprise IT managers and corporate procurement officers want clear engineering trade-offs rather than generic marketing claims. Our comparisons highlight exact scenarios where each brand or production model wins.',
    },
  ];

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <SEO
        title="Compare Video Conferencing, LED TVs & Event Agencies | AV Live"
        description="Interactive side-by-side hardware comparison matrix for Poly, Cisco, Logitech, Samsung, and TCL in Pakistan, plus unbiased brand and corporate event agency evaluations."
        url="https://avlive.com.pk/compare"
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              '@id': 'https://avlive.com.pk/compare#app',
              name: 'AV Live Enterprise Hardware Side-by-Side Comparison Matrix',
              url: 'https://avlive.com.pk/compare',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'All',
              description:
                'Compare live PKR pricing, MPNs, camera optics, microphone pickup range, and display specs across Poly, Cisco, Logitech, Yealink, Samsung, and TCL hardware.',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' },
            },
            {
              '@type': 'ItemList',
              name: 'Hardware Brand & Event Production Comparison Guides',
              itemListElement: COMPARISON_PAGES.map((c, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: c.headline,
                url: `https://avlive.com.pk/compare/${c.slug}`,
              })),
            },
            {
              '@type': 'FAQPage',
              mainEntity: hubFaqs.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                { '@type': 'ListItem', position: 2, name: 'Compare Hardware & Solutions', item: 'https://avlive.com.pk/compare' },
              ],
            },
          ],
        }}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-9">
          <Breadcrumbs items={[{ label: 'Compare Hardware & Solutions' }]} />
          <div className="max-w-3xl mt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0088A8]">
              Live Catalog Matrix · 6 In-Depth Buyer Evaluations
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-[#1A2B4C] tracking-tight mt-2">
              Compare Enterprise AV Hardware & Event Production Models
            </h1>
            <p className="text-base text-slate-600 mt-3 leading-relaxed">
              Swap up to three live in-stock models side by side across Video Conferencing, LED TVs & Displays, IP Phones, and Projectors—or read our engineering verdicts on leading brands and agencies in Pakistan.
            </p>
          </div>

          <div className="mt-6 inline-flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
            {(Object.keys(CATEGORY_SKU_POOLS) as ComparatorCategory[]).map((catKey) => (
              <button
                key={catKey}
                type="button"
                onClick={() => setCategory(catKey)}
                className={`px-4 py-2 min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  category === catKey
                    ? 'bg-[#1A2B4C] text-white'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {CATEGORY_SKU_POOLS[catKey].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <section aria-labelledby="live-matrix-heading">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 id="live-matrix-heading" className="text-xl font-bold text-[#1A2B4C] flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-[#0088A8]" />
              Interactive 3-Model Specification & PKR Price Matrix
            </h2>
            <span className="text-xs text-slate-500">
              Select any model in columns 1–3 to compare live catalog specs
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[760px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 align-top">
                  <th className="py-5 px-5 w-1/5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Specification
                  </th>
                  {([0, 1, 2] as const).map((slotIdx) => {
                    const entry = selectedProducts[slotIdx];
                    const prod = entry?.product;
                    const imgSrc =
                      (Array.isArray(prod?.images) && prod.images[0]) ||
                      prod?.image ||
                      '/images/video-conference/boardroom-hero.webp';
                    return (
                      <th key={slotIdx} className="py-5 px-5 w-[26.6%]">
                        <label htmlFor={`slot-${slotIdx}`} className="sr-only">
                          Select model for column {slotIdx + 1}
                        </label>
                        <select
                          id={`slot-${slotIdx}`}
                          value={selectedSlugs[slotIdx]}
                          onChange={(e) => handleSlotChange(slotIdx, e.target.value)}
                          className="w-full px-3 py-2 min-h-[42px] rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#1A2B4C]"
                        >
                          {activePool.map((poolSlug) => {
                            const optionProd = buildFallbackProductFromGmcMeta(poolSlug);
                            return (
                              <option key={poolSlug} value={poolSlug}>
                                {optionProd?.name || poolSlug}
                              </option>
                            );
                          })}
                        </select>
                        {prod && (
                          <div className="mt-3 flex flex-col items-start">
                            <div className="w-full aspect-[16/10] bg-white border border-slate-100 rounded-lg flex items-center justify-center p-2">
                              <img
                                src={imgSrc}
                                alt={prod.imageAltText || prod.name}
                                width={220}
                                height={138}
                                loading="lazy"
                                className="max-h-24 w-auto object-contain"
                              />
                            </div>
                            <Link
                              to={getProductHref(prod, prod.slug || prod.id)}
                              className="text-sm font-bold text-[#1A2B4C] hover:text-[#0088A8] mt-2 leading-snug"
                            >
                              {prod.name}
                            </Link>
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-[#1A2B4C] bg-slate-50/50">
                    Live Price
                  </td>
                  {selectedProducts.map((entry, idx) => {
                    const pricing = resolveProductPricing(entry.product);
                    return (
                      <td key={idx} className="py-3.5 px-5 font-mono tabular-nums font-bold text-[#0088A8]">
                        {pricing.effectivePrice > 0 ? formatPrice(pricing.effectivePrice) : 'Request Quote'}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-[#1A2B4C] bg-slate-50/50">
                    Brand & MPN
                  </td>
                  {selectedProducts.map((entry, idx) => (
                    <td key={idx} className="py-3.5 px-5 text-slate-700 font-mono text-xs">
                      {entry.meta?.brand || entry.product?.brand || 'Enterprise'} · {entry.meta?.mpn || entry.product?.sku || 'Verified'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-[#1A2B4C] bg-slate-50/50">
                    Key Highlight
                  </td>
                  {selectedProducts.map((entry, idx) => (
                    <td key={idx} className="py-3.5 px-5 text-slate-700">
                      {entry.meta?.highlight || entry.product?.shortSummary || 'Authorized Pakistan hardware'}
                    </td>
                  ))}
                </tr>
                {specKeys.map((key) => (
                  <tr key={key}>
                    <td className="py-3.5 px-5 font-semibold text-[#1A2B4C] bg-slate-50/50">
                      {key}
                    </td>
                    {selectedProducts.map((entry, idx) => (
                      <td key={idx} className="py-3.5 px-5 text-slate-700">
                        {entry.specs[key] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="py-4 px-5 font-semibold text-[#1A2B4C] bg-slate-50/50">
                    Product Page
                  </td>
                  {selectedProducts.map((entry, idx) => (
                    <td key={idx} className="py-4 px-5">
                      {entry.product && (
                        <Link
                          to={getProductHref(entry.product, entry.product.slug || entry.product.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0088A8] hover:text-[#1A2B4C] min-h-[44px]"
                        >
                          Inspect Full Specs
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-14" aria-labelledby="dedicated-comparisons-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Deep-Dive Buyer Guides · Hardware & Event Agencies
              </p>
              <h2 id="dedicated-comparisons-heading" className="text-2xl font-bold text-[#1A2B4C] mt-1">
                Brand vs. Brand & Production Model Comparisons
              </h2>
            </div>
            <Link
              to="/calculators"
              className="text-sm font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
            >
              Estimate PKR Budget
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {COMPARISON_PAGES.map((c) => (
              <article
                key={c.slug}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#00B4D8] transition-colors"
              >
                <div className="aspect-[16/9] bg-slate-100 border-b border-slate-100 overflow-hidden">
                  <img
                    src={c.image}
                    alt={c.imageAlt}
                    width={540}
                    height={304}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-[#0088A8]" />
                    {c.typeLabel}
                  </p>
                  <h3 className="text-base font-bold text-[#1A2B4C] mt-1.5 leading-snug">
                    <Link to={`/compare/${c.slug}`} className="hover:text-[#0088A8] transition-colors">
                      {c.headline}
                    </Link>
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">
                    {c.subtitle}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">
                      {c.optionAName} vs. {c.optionBName}
                    </span>
                    <Link
                      to={`/compare/${c.slug}`}
                      className="text-xs font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px] shrink-0"
                    >
                      Read Verdict
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-14 bg-[#1A2B4C] rounded-2xl p-7 md:p-9 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-white">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Info className="w-5 h-5 text-[#00B4D8]" />
              Need a Custom Procurement Matrix?
            </h2>
            <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
              Our pre-sales engineers prepare comparative technical bids (3-vendor matrices) for Pakistani banks, universities, and corporate procurement committees.
            </p>
          </div>
          <Link
            to="/programs/quote"
            className="bg-[#00B4D8] hover:bg-[#0096B4] text-white px-6 py-3 min-h-[44px] rounded-lg font-semibold text-sm transition-colors whitespace-nowrap inline-flex items-center justify-center"
          >
            Request Custom Matrix
          </Link>
        </section>

        <section className="mt-12" aria-labelledby="compare-hub-faqs">
          <h2 id="compare-hub-faqs" className="text-xl font-bold text-[#1A2B4C] mb-4">
            Hardware & Vendor Comparison FAQs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {hubFaqs.map((faq) => (
              <div key={faq.q} className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="text-base font-bold text-[#1A2B4C]">{faq.q}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default Compare;
