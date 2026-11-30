import React, { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Cpu,
  Layers,
  Network,
  Radio,
  Video,
} from 'lucide-react';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/Breadcrumbs';
import {
  INTEGRATION_BLUEPRINTS,
  IntegrationBlueprint,
  getIntegrationBySlug,
} from '../lib/programmatic-seo-catalog';
import {
  buildFallbackProductFromGmcMeta,
  getProductHref,
  resolveProductPricing,
} from '../lib/gmc-feed';
import { useCurrency } from '../contexts/CurrencyContext';
import { PLATFORM_ARCHITECTURE_MATRIX, PlatformKey } from '../lib/oem-specs-catalog';
import { RoomPlatformSelector } from '../components/RoomPlatformSelector';

function IntegrationDetailView({ integration }: { integration: IntegrationBlueprint }) {
  const { formatPrice } = useCurrency();
  const canonicalUrl = `https://avlive.com.pk/integrations/${integration.slug}`;

  const recommendedProducts = useMemo(
    () =>
      integration.recommendedSkus
        .map((sku) => buildFallbackProductFromGmcMeta(sku))
        .filter((item): item is Record<string, any> => Boolean(item)),
    [integration.recommendedSkus]
  );

  const otherIntegrations = INTEGRATION_BLUEPRINTS.filter((i) => i.slug !== integration.slug);

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <SEO
        title={integration.seoTitle}
        description={integration.metaDescription}
        image={`https://avlive.com.pk${integration.image}`}
        imageAlt={integration.imageAlt}
        url={canonicalUrl}
        type="article"
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'SoftwareApplication',
              '@id': `${canonicalUrl}#software`,
              name: `${integration.platformName} Hardware Integration`,
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Zoom Rooms, Microsoft Teams Rooms, Cisco RoomOS, Android, Windows',
              description: integration.metaDescription,
              url: canonicalUrl,
              provider: {
                '@type': 'Organization',
                name: 'AV Live Communications',
                url: 'https://avlive.com.pk',
              },
            },
            {
              '@type': 'HowTo',
              '@id': `${canonicalUrl}#howto`,
              name: `How to Deploy ${integration.platformName} with Certified AV Hardware`,
              description: integration.answerFirstSummary,
              step: integration.setupSteps.map((s, idx) => ({
                '@type': 'HowToStep',
                position: idx + 1,
                name: s.name,
                text: s.text,
              })),
            },
            {
              '@type': 'FAQPage',
              '@id': `${canonicalUrl}#faq`,
              mainEntity: integration.faqs.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                { '@type': 'ListItem', position: 2, name: 'Platform Integrations', item: 'https://avlive.com.pk/integrations' },
                { '@type': 'ListItem', position: 3, name: integration.platformName, item: canonicalUrl },
              ],
            },
          ],
        }}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
          <Breadcrumbs
            items={[
              { label: 'Platform Integrations', path: '/integrations' },
              { label: integration.platformName },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mt-4">
            <div className="lg:col-span-8">
              <p className="text-sm font-medium text-[#007799]">
                {integration.categoryLabel} · {integration.protocolStack}
              </p>
              <h1 className="text-3xl md:text-4xl font-bold text-[#1A2B4C] tracking-tight mt-2 leading-tight">
                {integration.headline}
              </h1>
              <p className="text-base text-slate-600 mt-3 leading-relaxed">
                {integration.subtitle}
              </p>

              <div className="mt-5 bg-slate-50 border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-semibold text-slate-500">
                  Architecture Overview · Verified by AV Live Systems Engineers
                </p>
                <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                  {integration.answerFirstSummary}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/calculators"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#00B4D8] hover:bg-[#0096B4] text-white text-sm font-semibold transition-colors"
                >
                  <Calculator className="w-4 h-4" />
                  Calculate Room Budget & Bandwidth
                </Link>
                <Link
                  to="/programs/quote"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-white border border-slate-300 hover:border-[#1A2B4C] text-[#1A2B4C] text-sm font-semibold transition-colors"
                >
                  Request Certified BoQ
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/10]">
                <img
                  src={integration.image}
                  alt={integration.imageAlt}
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
        <section aria-labelledby="signal-flow-heading">
          <h2 id="signal-flow-heading" className="text-2xl font-bold text-[#1A2B4C] mb-5">
            4-Layer Reference Signal-Flow Architecture
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {integration.signalFlowSteps.map((node) => (
              <div
                key={node.step}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col"
              >
                <span className="font-mono tabular-nums text-xs font-bold text-[#0088A8]">
                  LAYER {node.step}
                </span>
                <h3 className="text-base font-bold text-[#1A2B4C] mt-1.5">{node.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{node.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12" aria-labelledby="compatibility-matrix-heading">
          <h2 id="compatibility-matrix-heading" className="text-2xl font-bold text-[#1A2B4C] mb-4">
            {integration.compatibilityMatrix.caption}
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {integration.compatibilityMatrix.headers.map((header) => (
                    <th
                      key={header}
                      className="py-3.5 px-5 text-xs font-semibold text-slate-600"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {integration.compatibilityMatrix.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-3.5 px-5 ${
                          cIdx === 0 ? 'font-semibold text-[#1A2B4C]' : 'text-slate-700'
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

        {/* Appliance vs. Modular vs. USB-C BYOD Architecture Decision Matrix */}
        <section className="mt-12" aria-labelledby="architecture-matrix-heading">
          <div className="mb-4">
            <p className="text-xs font-semibold text-[#007799]">
              Deployment Architecture &amp; Annual Licensing TCO
            </p>
            <h2 id="architecture-matrix-heading" className="text-2xl font-bold text-[#1A2B4C] mt-1">
              Android All-in-One Appliance vs. Modular Compute vs. USB-C BYOD
            </h2>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5">Decision Criterion</th>
                  <th className="py-3.5 px-5">Android All-in-One Appliance</th>
                  <th className="py-3.5 px-5">Modular Codec / Windows + DSP</th>
                  <th className="py-3.5 px-5">USB-C BYOD Video Bar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PLATFORM_ARCHITECTURE_MATRIX.map((row) => (
                  <tr key={row.criterion} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-semibold text-[#1A2B4C]">{row.criterion}</td>
                    <td className="py-3.5 px-5 text-slate-700">{row.androidAppliance}</td>
                    <td className="py-3.5 px-5 text-slate-700">{row.windowsModular}</td>
                    <td className="py-3.5 px-5 text-slate-700">{row.usbByod}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Interactive Room-Size to Certified Kit Selector */}
        <div className="mt-12">
          <RoomPlatformSelector
            defaultPlatform={
              (integration.slug.includes('teams')
                ? 'teams'
                : integration.slug.includes('zoom')
                ? 'zoom'
                : integration.slug.includes('webex')
                ? 'webex'
                : 'all') as PlatformKey | 'all'
            }
            heading={`Match Your Room Geometry to Certified ${integration.platformName} Hardware`}
            subheading="Filter verified Poly, Cisco, Logitech, and Horion systems by room size, optical framing, and realistic PKR hardware + license budgets."
          />
        </div>

        <section className="mt-12" aria-labelledby="setup-steps-heading">
          <h2 id="setup-steps-heading" className="text-2xl font-bold text-[#1A2B4C] mb-5">
            Step-by-Step Deployment &amp; Network Configuration
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {integration.setupSteps.map((step, idx) => (
              <div key={step.name} className="bg-white border border-slate-200 rounded-xl p-5 flex gap-4">
                <div className="w-8 h-8 rounded-lg bg-[#1A2B4C] text-white font-mono tabular-nums text-xs font-bold flex items-center justify-center shrink-0">
                  0{idx + 1}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1A2B4C]">{step.name}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {recommendedProducts.length > 0 && (
          <section className="mt-12" aria-labelledby="certified-skus-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Authorized Inventory · Verified PKR Pricing
                </p>
                <h2 id="certified-skus-heading" className="text-2xl font-bold text-[#1A2B4C] mt-1">
                  Certified {integration.platformName} Hardware in Stock
                </h2>
              </div>
              <Link
                to={integration.parentPillarPath}
                className="text-sm font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
              >
                Explore {integration.parentPillarLabel}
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
                        {product.brand} · {product.mpn || product.sku || 'In Stock'}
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
              Validate Room Layout & Firewall Readiness Before Procurement
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Use our interactive Bandwidth Calculator to verify fiber upload speeds or open the 3D Room Designer to preview camera framing and display height.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/room-designer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#00B4D8] hover:bg-[#0096B4] text-white text-sm font-semibold transition-colors"
            >
              Launch 3D Room Designer
            </Link>
            <Link
              to="/templates"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors"
            >
              Open Setup Checklists
            </Link>
          </div>
        </section>

        {integration.faqs.length > 0 && (
          <section className="mt-12" aria-labelledby="integration-faq-heading">
            <h2 id="integration-faq-heading" className="text-2xl font-bold text-[#1A2B4C] mb-5">
              {integration.platformName} Deployment FAQs
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {integration.faqs.map((faq) => (
                <div key={faq.q} className="bg-white border border-slate-200 rounded-xl p-5">
                  <h3 className="text-base font-bold text-[#1A2B4C]">{faq.q}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-12" aria-labelledby="other-integrations-heading">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 id="other-integrations-heading" className="text-xl font-bold text-[#1A2B4C]">
              Explore Other Platform Integrations
            </h2>
            <Link
              to="/integrations"
              className="text-sm font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
            >
              All {INTEGRATION_BLUEPRINTS.length} Integrations
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {otherIntegrations.map((item) => (
              <Link
                key={item.slug}
                to={`/integrations/${item.slug}`}
                className="bg-white border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 flex flex-col justify-between transition-colors"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-500">{item.categoryLabel}</p>
                  <h3 className="text-sm font-bold text-[#1A2B4C] mt-1">{item.platformName}</h3>
                </div>
                <span className="text-xs font-semibold text-[#0088A8] mt-3 inline-flex items-center gap-1">
                  View Guide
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

export function IntegrationsDirectory() {
  const { slug } = useParams<{ slug?: string }>();
  const [category, setCategory] = useState<'all' | 'video-conferencing' | 'telephony' | 'broadcast'>('all');

  if (slug) {
    const matched = getIntegrationBySlug(slug);
    if (!matched) {
      return <Navigate to="/integrations" replace />;
    }
    return <IntegrationDetailView integration={matched} />;
  }

  const visible =
    category === 'all'
      ? INTEGRATION_BLUEPRINTS
      : INTEGRATION_BLUEPRINTS.filter((i) => i.category === category);

  const hubFaqs = [
    {
      q: 'Can one conference room work with Zoom, Microsoft Teams, Webex, and Google Meet?',
      a: 'Yes. Modern Poly Studio X-series, Cisco RoomOS, and Logitech Rally Bar systems support native cloud room mode plus Direct Guest Join and single-cable USB-C BYOD passthrough for any visiting laptop.',
    },
    {
      q: 'Does AV Live configure firewall ports, Voice VLANs, and SIP trunks on-site in Pakistan?',
      a: 'Yes. Our certified AV and telephony engineers handle physical installation, VLAN/QoS prioritization, PTCL/Nayatel SIP trunk provisioning, and user training across Lahore, Karachi, and Islamabad.',
    },
  ];

  const getCategoryIcon = (cat: IntegrationBlueprint['category']) => {
    if (cat === 'telephony') return <Network className="w-4 h-4 text-[#0088A8]" />;
    if (cat === 'broadcast') return <Radio className="w-4 h-4 text-[#0088A8]" />;
    return <Video className="w-4 h-4 text-[#0088A8]" />;
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <SEO
        title="Zoom, Teams, Webex & VoIP Hardware Integrations | AV Live"
        description="Official enterprise integration directory connecting Zoom Rooms, Microsoft Teams Rooms, Cisco Webex, Google Meet, 3CX VoIP, and vMix hybrid broadcast hardware in Pakistan."
        url="https://avlive.com.pk/integrations"
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': 'https://avlive.com.pk/integrations#collection',
              name: 'Enterprise Platform & Hardware Integration Directory',
              url: 'https://avlive.com.pk/integrations',
              description:
                'Architecture blueprints and certified hardware compatibility matrices for Zoom Rooms, Microsoft Teams Rooms, Cisco Webex, Google Meet, 3CX/FreePBX VoIP, and hybrid broadcast.',
            },
            {
              '@type': 'ItemList',
              itemListElement: INTEGRATION_BLUEPRINTS.map((item, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: item.headline,
                url: `https://avlive.com.pk/integrations/${item.slug}`,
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
                { '@type': 'ListItem', position: 2, name: 'Platform Integrations', item: 'https://avlive.com.pk/integrations' },
              ],
            },
          ],
        }}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
          <Breadcrumbs items={[{ label: 'Platform Integrations' }]} />
          <div className="max-w-3xl mt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0088A8]">
              Certified Interoperability · Poly · Cisco · Logitech · Yealink · Grandstream
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-[#1A2B4C] tracking-tight mt-2">
              Enterprise Platform & Hardware Integration Directory
            </h1>
            <p className="text-base text-slate-600 mt-3 leading-relaxed">
              Verified signal-flow diagrams, firewall/VLAN checklists, and in-stock certified hardware matrices connecting cloud collaboration platforms to boardrooms, VoIP PBX servers, and hybrid event stages across Pakistan.
            </p>
          </div>

          <div className="mt-6 inline-flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
            {[
              { key: 'all' as const, label: `All Platforms (${INTEGRATION_BLUEPRINTS.length})` },
              { key: 'video-conferencing' as const, label: 'Video Conferencing (4)' },
              { key: 'telephony' as const, label: 'Telephony & VoIP (1)' },
              { key: 'broadcast' as const, label: 'Hybrid Broadcast (1)' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategory(tab.key)}
                className={`px-4 py-2 min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  category === tab.key
                    ? 'bg-[#1A2B4C] text-white'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <section aria-labelledby="integrations-grid-heading">
          <h2 id="integrations-grid-heading" className="text-xl font-bold text-[#1A2B4C] mb-5">
            Select a Platform to Inspect Hardware Compatibility & Setup Guides
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((item) => (
              <article
                key={item.slug}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#00B4D8] transition-colors"
              >
                <div className="aspect-[16/9] bg-slate-100 border-b border-slate-100 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.imageAlt}
                    width={540}
                    height={304}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    {getCategoryIcon(item.category)}
                    <span>{item.categoryLabel}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#1A2B4C] mt-2 leading-snug">
                    <Link to={`/integrations/${item.slug}`} className="hover:text-[#0088A8] transition-colors">
                      {item.platformName}
                    </Link>
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed flex-1">
                    {item.subtitle}
                  </p>
                  <p className="text-xs font-mono text-slate-500 mt-3 pt-3 border-t border-slate-100">
                    {item.protocolStack}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs text-slate-600 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {item.recommendedSkus.length} Verified SKUs
                    </span>
                    <Link
                      to={`/integrations/${item.slug}`}
                      className="text-xs font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
                    >
                      Explore Integration
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-14 bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Engineering Next Steps
              </p>
              <h2 className="text-xl font-bold text-[#1A2B4C] mt-1">
                Compare Brands & Size Your Network
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                Evaluate Poly vs. Logitech vs. Cisco side by side or run a live PKR budget and upload bandwidth calculation.
              </p>
            </div>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link
                to="/compare"
                className="border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 bg-slate-50/70 transition-colors"
              >
                <Layers className="w-5 h-5 text-[#0088A8]" />
                <h3 className="text-sm font-bold text-[#1A2B4C] mt-2">Hardware Comparisons</h3>
                <p className="text-xs text-slate-600 mt-1">Poly vs. Logitech, Cisco vs. Poly, and live SKU matrix.</p>
              </Link>
              <Link
                to="/calculators"
                className="border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 bg-slate-50/70 transition-colors"
              >
                <Calculator className="w-5 h-5 text-[#0088A8]" />
                <h3 className="text-sm font-bold text-[#1A2B4C] mt-2">PKR & Bandwidth Tools</h3>
                <p className="text-xs text-slate-600 mt-1">Calculate Mbps fiber tiers and instant PKR BoM ranges.</p>
              </Link>
              <Link
                to="/templates"
                className="border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 bg-slate-50/70 transition-colors"
              >
                <Cpu className="w-5 h-5 text-[#0088A8]" />
                <h3 className="text-sm font-bold text-[#1A2B4C] mt-2">Deployment Checklists</h3>
                <p className="text-xs text-slate-600 mt-1">Downloadable huddle, boardroom, and broadcast checklists.</p>
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="integrations-faq-heading">
          <h2 id="integrations-faq-heading" className="text-xl font-bold text-[#1A2B4C] mb-4">
            Integration & Interoperability FAQs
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

export default IntegrationsDirectory;
