import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Wrench
} from 'lucide-react';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { DeferredMarketInsights } from '../components/DeferredMarketInsights';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  REGIONAL_HUB_PROFILES,
  buildRegionalHubJsonLd,
  type HardwareAvailabilityCode,
  type HardwareRoomTier,
  type RegionalHubKey
} from '../lib/regional-hub-catalog';

const LazyRoomPlatformSelector = React.lazy(() =>
  import('../components/RoomPlatformSelector').then((m) => ({ default: m.RoomPlatformSelector }))
);

interface RegionalPerformanceHubProps {
  hubKey: RegionalHubKey;
}

const ROOM_TIER_FILTERS: Array<{ id: 'all' | HardwareRoomTier; label: string }> = [
  { id: 'all', label: 'All Rooms' },
  { id: 'huddle', label: 'Huddle (2–6)' },
  { id: 'medium', label: 'Medium (6–14)' },
  { id: 'executive', label: 'Executive (14–28)' },
  { id: 'auditorium', label: 'Auditorium (30+)' }
];

const AVAILABILITY_FILTERS: Array<{ id: 'all' | HardwareAvailabilityCode; label: string }> = [
  { id: 'all', label: 'All Stock' },
  { id: 'same-day', label: 'Same-Day Dispatch' },
  { id: 'demo-ready', label: 'Live Demo Ready' }
];

const ROOM_COUNT_OPTIONS = ['1 Boardroom', '2–5 Rooms', '6+ Rooms / Tender'] as const;

export function RegionalPerformanceHub({ hubKey }: RegionalPerformanceHubProps) {
  const hub = REGIONAL_HUB_PROFILES[hubKey];
  const { formatPrice, currency } = useCurrency();

  const [selectedTier, setSelectedTier] = useState<'all' | HardwareRoomTier>('all');
  const [selectedAvailability, setSelectedAvailability] = useState<'all' | HardwareAvailabilityCode>('all');

  // Survey / Demo booking form state with real client-side validation
  const [contactName, setContactName] = useState('');
  const [organization, setOrganization] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState(hub.office.coveredDistricts[0] || '');
  const [roomCount, setRoomCount] = useState<(typeof ROOM_COUNT_OPTIONS)[number]>('1 Boardroom');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSubmitted, setFormSubmitted] = useState(false);

  const schema = useMemo(() => buildRegionalHubJsonLd(hub.key), [hub.key]);

  const filteredHardware = useMemo(() => {
    return hub.hardwareAvailability.filter((item) => {
      const tierMatch = selectedTier === 'all' || item.roomTier === selectedTier;
      const availMatch =
        selectedAvailability === 'all' ||
        item.availabilityCode === selectedAvailability ||
        (selectedAvailability === 'same-day' && item.availabilityCode === 'demo-ready');
      return tierMatch && availMatch;
    });
  }, [hub.hardwareAvailability, selectedTier, selectedAvailability]);

  const resetFilters = () => {
    setSelectedTier('all');
    setSelectedAvailability('all');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = contactName.trim();
    const cleanedOrg = organization.trim();
    const digitsOnly = phone.replace(/\D/g, '');

    if (cleanedName.length < 2) {
      setFormError('Please enter your full name so our local engineer knows who to ask for.');
      return;
    }
    if (cleanedOrg.length < 2) {
      setFormError('Please enter your organization, ministry, or company name.');
      return;
    }
    if (digitsOnly.length < 10) {
      setFormError('Please enter a valid 10+ digit phone or WhatsApp number (e.g., 0321 425 6263).');
      return;
    }

    setFormError(null);
    setFormSubmitted(true);
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      <SEO
        title={hub.title}
        description={hub.description}
        keywords={hub.keywords}
        url={hub.canonicalUrl}
        image={`https://avlive.com.pk${hub.heroImage}`}
        imageAlt={hub.heroImageAlt}
        schema={schema}
      />

      <Breadcrumbs
        items={[
          { label: 'Video Conference in Pakistan', path: '/video-conference-in-pakistan' },
          { label: hub.heroHeading }
        ]}
      />

      {/* 1. Asymmetric Split Hero (12 cols: 7 text / 5 verified field photo) */}
      <section className="bg-[#0B172A] text-white border-b border-slate-800">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-11 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#38BDF8] tracking-wide mb-3">
                {hub.heroKicker}
              </p>

              <h1
                className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight leading-[1.12] text-white mb-4"
                style={{ textWrap: 'balance' }}
              >
                {hub.heroHeading}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl mb-6">
                {hub.heroSubheading}
              </p>

              {/* Inline unboxed trust strip */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300 mb-7">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} className="text-[#38BDF8] shrink-0" />
                  <span>
                    {hub.office.streetAddress}, {hub.office.addressLocality} ({hub.office.postalCode})
                  </span>
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  &middot;
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                  <span>FBR Active NTN/GST &amp; OEM MAL</span>
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  &middot;
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Clock size={14} className="text-[#38BDF8] shrink-0" />
                  <span>15-Min Engineering Callback</span>
                </span>
              </div>

              {/* Single Primary CTA + Calm Hotline Text Link */}
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={hub.primaryCtaAnchor}
                  className="inline-flex items-center gap-2 bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-sm px-6 py-3.5 min-h-[46px] rounded-lg transition-colors"
                >
                  <span>{hub.primaryCtaText}</span>
                  <ArrowRight size={16} />
                </a>
                <a
                  href="tel:+923214256263"
                  className="inline-flex items-center gap-2 text-slate-200 hover:text-white font-semibold text-sm px-4 py-3 min-h-[46px] rounded-lg border border-slate-700 hover:border-slate-500 transition-colors font-mono tabular-nums"
                >
                  <Phone size={15} className="text-[#38BDF8]" />
                  <span>0321 425 6263</span>
                </a>
              </div>
            </div>

            {/* Right Visual Column: Stretches to match text height on desktop */}
            <div className="lg:col-span-5 flex flex-col">
              <figure className="relative rounded-xl overflow-hidden border border-slate-700/80 bg-slate-900 flex-1 min-h-[240px] sm:min-h-[300px]">
                <img
                  src={hub.heroImage}
                  alt={hub.heroImageAlt}
                  width={960}
                  height={640}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0B172A]/85 via-[#0B172A]/20 to-transparent"
                  aria-hidden="true"
                />
                <figcaption className="absolute bottom-0 inset-x-0 p-4 sm:p-5">
                  <p className="text-xs font-medium text-slate-200">{hub.heroCaption}</p>
                  <p className="text-[11px] font-mono tabular-nums text-slate-300 mt-1">
                    {hub.office.latitude.toFixed(4)}° N, {hub.office.longitude.toFixed(4)}° E &middot;{' '}
                    {hub.office.openingHoursDisplay}
                  </p>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Answer-First Verdict & Regional Office Location Authority Panel */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 lg:pt-10">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold text-[#007799] mb-1.5">
                Direct Engineering Verdict &middot; 2026 Regional Pricing
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight mb-3">
                Turnkey Boardroom &amp; Conference Room Architecture in {hub.office.shortCity}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                {hub.answerFirstVerdict}
              </p>
              <div className="pt-4 border-t border-slate-200">
                <p className="text-xs font-semibold text-[#0F172A] mb-1.5">
                  Direct Field Coverage Zones ({hub.office.areaLabel})
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {hub.office.coveredDistricts.join(' · ')}
                </p>
              </div>
            </div>

            {/* Structured Office Location Card matching LocalBusiness Schema */}
            <div className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-lg p-5 space-y-3.5">
              <div className="flex items-start gap-3">
                <Building2 size={18} className="text-[#007799] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">{hub.office.name}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {hub.office.streetAddress}, {hub.office.addressLocality} {hub.office.postalCode},{' '}
                    {hub.office.addressRegion}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block">Operating Hours</span>
                  <span className="font-semibold text-[#0F172A]">{hub.office.openingHoursDisplay}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Local Engineering Desk</span>
                  <span className="font-mono tabular-nums font-semibold text-[#0F172A]">
                    0321 425 6263 / 0339 0000 921
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-200">
                {hub.office.facilityNote}
              </p>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-3">
                <Link
                  to={hub.siblingHub.path}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007799] hover:text-[#0F172A] transition-colors"
                >
                  <span>{hub.siblingHub.label}</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Asymmetric Bento Capabilities (01. – 04.) */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-12">
        <div className="mb-6">
          <p className="text-xs font-semibold text-[#007799] mb-1">
            Regional Engineering Capabilities
          </p>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#0F172A] tracking-tight">
            Why {hub.office.shortCity} Enterprises Deploy With AV Live
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {hub.capabilities.map((cap) => (
            <article
              key={cap.number}
              className={`${
                cap.span === 'wide' ? 'lg:col-span-7' : 'lg:col-span-5'
              } bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between`}
            >
              <div>
                <div className="flex items-baseline gap-3 mb-2">
                  <span className="font-mono tabular-nums text-sm font-bold text-[#007799]">
                    {cap.number}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
                    {cap.title}
                  </h3>
                </div>
                <p className="text-sm font-medium text-[#0F172A] mb-2">{cap.outcome}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{cap.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. Regional Hardware Availability & Local Dispatch Matrix */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-semibold text-[#007799] mb-1">
                Verified Local Inventory &middot; {hub.office.shortCity} Allocation
              </p>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#0F172A] tracking-tight">
                {hub.office.shortCity} Regional Hardware Availability &amp; Pricing ({currency})
              </h2>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Filter serialized HP Poly, Cisco Webex, Logitech, and Horion boardroom units by room
                size or local warehouse availability.
              </p>
            </div>

            <div className="text-xs font-mono tabular-nums text-slate-600">
              Showing <strong className="text-[#0F172A]">{filteredHardware.length}</strong> of{' '}
              {hub.hardwareAvailability.length} verified regional SKUs
            </div>
          </div>

          {/* Interactive Filters (Segmented Controls, WCAG 44px touch targets) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-5 border-b border-slate-200">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter hardware by room size"
            >
              {ROOM_TIER_FILTERS.map((tier) => {
                const active = selectedTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTier(tier.id)}
                    aria-pressed={active}
                    className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#0F172A] border-[#0F172A] text-white'
                        : 'bg-[#F8FAFC] border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter hardware by dispatch availability"
            >
              {AVAILABILITY_FILTERS.map((avail) => {
                const active = selectedAvailability === avail.id;
                return (
                  <button
                    key={avail.id}
                    type="button"
                    onClick={() => setSelectedAvailability(avail.id)}
                    aria-pressed={active}
                    className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#007799] border-[#007799] text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {avail.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hardware Cards Grid */}
          {filteredHardware.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
              {filteredHardware.map((item) => {
                const isImmediate =
                  item.availabilityCode === 'same-day' || item.availabilityCode === 'demo-ready';
                return (
                  <article
                    key={item.slug}
                    className="bg-[#F8FAFC] border border-slate-200 hover:border-slate-300 rounded-xl p-5 flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 font-mono tabular-nums mb-1.5">
                        {item.brand} &middot; {item.mpn}
                      </p>

                      <h3 className="text-sm sm:text-base font-bold text-[#0F172A] leading-snug mb-2">
                        <Link
                          to={`/product/${item.slug}`}
                          className="hover:text-[#007799] transition-colors"
                        >
                          {item.name}
                        </Link>
                      </h3>

                      <p className="text-xs text-slate-600 mb-3">{item.roomCapacity}</p>

                      {/* Explicit Text + Icon Availability Marker (Never Color-Only, Never Pulsing) */}
                      <div className="pt-3 border-t border-slate-200/80 space-y-1.5 text-xs">
                        <div
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            isImmediate ? 'text-[#15803D]' : 'text-[#B45309]'
                          }`}
                        >
                          {isImmediate ? (
                            <CheckCircle2 size={14} className="shrink-0" />
                          ) : (
                            <Clock size={14} className="shrink-0" />
                          )}
                          <span>{item.availabilityLabel}</span>
                        </div>
                        <p className="text-slate-600">{item.warehouseMarker}</p>
                        <p className="text-slate-500">{item.platformSupport}</p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-slate-200 flex items-end justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-slate-500 block">
                          {item.dispatchWindow}
                        </span>
                        <span className="font-mono tabular-nums text-base sm:text-lg font-bold text-[#0F172A]">
                          {formatPrice(item.pricePkr)}
                        </span>
                        {item.regularPricePkr && item.regularPricePkr > item.pricePkr && (
                          <span className="font-mono tabular-nums text-[11px] text-slate-400 line-through block">
                            {formatPrice(item.regularPricePkr)}
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/product/${item.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#007799] hover:text-[#0F172A] min-h-[36px] shrink-0"
                      >
                        <span>Specs</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[#0F172A] mb-2">
                No {hub.office.shortCity} models match both filters simultaneously.
              </p>
              <p className="text-xs text-slate-600 mb-4">
                Reset filters to view all {hub.hardwareAvailability.length} locally supported systems
                or request a custom BoQ below.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#0F172A] hover:bg-[#007799] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 5. Interactive Recharts Market Insights Widget (Viewport-Deferred Async Chunk) */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-12">
        <DeferredMarketInsights
          defaultCityFocus={hub.key}
          defaultView="trend"
          showHubLinks={false}
          headingLevel="h2"
          contextCityLabel={hub.office.areaLabel}
        />
      </section>

      {/* 6. Verified Local Case Studies (2-Column Proof Grid) */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14">
        <div className="mb-6">
          <p className="text-xs font-semibold text-[#007799] mb-1">
            Verified Field Installations &middot; {hub.office.shortCity}
          </p>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#0F172A] tracking-tight">
            Completed {hub.office.shortCity} Boardroom &amp; Hybrid Conference Case Studies
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {hub.localCaseStudies.map((cs) => (
            <article
              key={cs.title}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/9] w-full bg-slate-100 overflow-hidden border-b border-slate-200">
                <img
                  src={cs.image}
                  alt={cs.imageAlt}
                  width={800}
                  height={450}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1.5">
                    {cs.district} &middot; {cs.sector}
                  </p>
                  <h3 className="text-lg font-bold text-[#0F172A] leading-snug mb-2">{cs.title}</h3>
                  <p className="text-xs font-mono tabular-nums font-semibold text-[#007799] mb-3">
                    {cs.headlineMetric}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">{cs.summary}</p>
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-700">
                    {cs.hardwareStack.map((hw, i) => (
                      <React.Fragment key={hw.href}>
                        <Link to={hw.href} className="hover:text-[#007799] underline-offset-2 hover:underline">
                          {hw.label}
                        </Link>
                        {i < cs.hardwareStack.length - 1 && (
                          <span className="text-slate-300" aria-hidden="true">
                            &middot;
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  {cs.detailHref && (
                    <Link
                      to={cs.detailHref}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#007799] hover:text-[#0F172A] shrink-0"
                    >
                      <span>Full Case Study</span>
                      <ArrowRight size={13} />
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 7. District & Sector PKR Reference Table (AEO / GEO Semantic Table) */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-12">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <p className="text-xs font-semibold text-[#007799] mb-1">
            Commercial Sector &amp; District Pricing Benchmark
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight mb-5">
            {hub.districtPricingTable.caption}
          </h2>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full min-w-[640px] text-left border-collapse text-xs sm:text-sm">
              <caption className="sr-only">{hub.districtPricingTable.caption}</caption>
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-[#0F172A] font-semibold">
                  {hub.districtPricingTable.headers.map((header) => (
                    <th key={header} scope="col" className="py-3 px-4">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {hub.districtPricingTable.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-3 px-4 ${
                          cIdx === 0
                            ? 'font-semibold text-[#0F172A]'
                            : cIdx === row.length - 1
                            ? 'font-mono tabular-nums font-semibold text-[#0F172A] whitespace-nowrap'
                            : ''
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
        </div>
      </section>

      {/* 8. Interactive Room -> Platform Selector */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-12">
        <React.Suspense fallback={null}>
          <LazyRoomPlatformSelector />
        </React.Suspense>
      </section>

      {/* 9. Bidirectional Regional & Hardware Silo Links */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-12">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200">
            <div>
              <p className="text-xs font-semibold text-[#007799] mb-1">
                Connected Regional Hubs &amp; Procurement Tools
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                Explore Related Video Conferencing &amp; AV Resources
              </h2>
            </div>
            <Link
              to="/room-designer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007799] hover:text-[#0F172A]"
            >
              <Sparkles size={14} />
              <span>Open 3D Boardroom Designer</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {hub.relatedLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-xs sm:text-sm font-medium text-[#0F172A] hover:text-[#007799] transition-colors"
              >
                <span>{link.label}</span>
                <ArrowRight size={14} className="shrink-0 text-slate-400" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 10. City-Specific FAQs (Mirrored in FAQPage JSON-LD) */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-12">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <p className="text-xs font-semibold text-[#007799] mb-1">
            Procurement &amp; Deployment FAQs
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight mb-6">
            Frequently Asked Questions — Video Conferencing in {hub.office.shortCity}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hub.faqs.map((faq) => (
              <div
                key={faq.question}
                className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-5"
              >
                <h3 className="text-sm sm:text-base font-bold text-[#0F172A] mb-2">
                  {faq.question}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Validated Regional Site-Survey / Demo Booking Panel */}
      <section
        id="regional-survey-form"
        className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14 scroll-mt-24"
      >
        <div className="bg-[#0B172A] text-white border border-slate-800 rounded-xl p-6 sm:p-9 lg:p-11">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-[#38BDF8] mb-2">
                {hub.office.dispatchSla}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
                Schedule Your {hub.office.shortCity} Site Survey or Live Hardware Demo
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                Receive an engineered Bill of Quantities (BoQ), FBR GST/NTN quotation, and optional
                OEM Manufacturer Authorization Letter (MAL) tailored to your room dimensions.
              </p>

              <div className="space-y-3 text-sm text-slate-200 border-t border-slate-800 pt-5">
                <div className="flex items-start gap-2.5">
                  <MapPin size={16} className="text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>
                    {hub.office.streetAddress}, {hub.office.addressLocality} ({hub.office.postalCode})
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Wrench size={16} className="text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>{hub.office.openingHoursDisplay}</span>
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href="tel:+923214256263"
                    className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2.5 rounded-lg text-sm font-mono tabular-nums font-semibold"
                  >
                    <Phone size={15} className="text-[#38BDF8]" />
                    <span>0321 425 6263</span>
                  </a>
                  <a
                    href="tel:+923390000921"
                    className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2.5 rounded-lg text-sm font-mono tabular-nums font-semibold"
                  >
                    <Phone size={15} className="text-emerald-400" />
                    <span>0339 0000 921</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white text-[#0F172A] rounded-xl p-6 sm:p-7">
              {formSubmitted ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 size={22} className="text-[#15803D] shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-lg font-bold text-[#0F172A]">
                        {hub.office.shortCity} Engineering Request Logged
                      </h3>
                      <p className="text-sm text-slate-600 mt-1">
                        Thank you, <strong>{contactName}</strong> ({organization}). Our{' '}
                        {hub.office.streetAddress} desk has registered your request for{' '}
                        <strong>{roomCount}</strong> in <strong>{district}</strong> and will call{' '}
                        <span className="font-mono tabular-nums font-semibold">{phone}</span> within
                        15 minutes during business hours.
                      </p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      Need immediate tender documentation? Call 0321 425 6263 directly.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFormSubmitted(false);
                        setNotes('');
                      }}
                      className="text-xs font-semibold text-[#007799] hover:text-[#0F172A] cursor-pointer"
                    >
                      Submit Another Room Request
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-[#0F172A]">
                      Request a {hub.office.shortCity} BoQ or On-Site Survey
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Direct routing to our {hub.office.streetAddress} technical engineering team.
                    </p>
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="regional-name"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Full Name *
                      </label>
                      <input
                        id="regional-name"
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="e.g., Bilal Ahmed"
                        className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#007799]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="regional-org"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Organization / Ministry *
                      </label>
                      <input
                        id="regional-org"
                        type="text"
                        required
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="Company or Department"
                        className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#007799]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="regional-phone"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="regional-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="03XX XXXXXXX"
                        className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#007799]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="regional-district"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        {hub.office.shortCity} Zone / Sector
                      </label>
                      <select
                        id="regional-district"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#0F172A] bg-white focus:outline-none focus:border-[#007799]"
                      >
                        {hub.office.coveredDistricts.map((zone) => (
                          <option key={zone} value={zone}>
                            {zone}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Project Scope
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {ROOM_COUNT_OPTIONS.map((option) => {
                        const active = roomCount === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setRoomCount(option)}
                            aria-pressed={active}
                            className={`px-3 py-2.5 min-h-[42px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#0F172A] border-[#0F172A] text-white'
                                : 'bg-[#F8FAFC] border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="regional-notes"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Room Capacity, Platform (Teams / Zoom / SIP) or Tender Reference
                    </label>
                    <textarea
                      id="regional-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g., 16-seat Microsoft Teams boardroom, EPADS tender BoQ, or live demo of Poly Studio X72..."
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#007799]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold py-3.5 min-h-[46px] rounded-lg text-sm transition-colors cursor-pointer"
                  >
                    {hub.primaryCtaText}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
