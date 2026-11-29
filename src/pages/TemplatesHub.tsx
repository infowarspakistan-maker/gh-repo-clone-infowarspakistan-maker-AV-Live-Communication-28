import React, { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  Check,
  CheckSquare,
  ClipboardCheck,
  Copy,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  Printer,
  RotateCcw,
  Square,
} from 'lucide-react';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/Breadcrumbs';
import {
  TEMPLATE_BLUEPRINTS,
  TemplateBlueprint,
  getTemplateBySlug,
} from '../lib/programmatic-seo-catalog';
import {
  buildFallbackProductFromGmcMeta,
  getProductHref,
  resolveProductPricing,
} from '../lib/gmc-feed';
import { useCurrency } from '../contexts/CurrencyContext';

function escapeCsvCell(value: string): string {
  const safe = String(value ?? '');
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function RecommendedHardwareStrip({ skus, heading }: { skus: string[]; heading: string }) {
  const { formatPrice } = useCurrency();

  const items = useMemo(
    () =>
      skus
        .map((slug) => buildFallbackProductFromGmcMeta(slug))
        .filter((item): item is Record<string, any> => Boolean(item)),
    [skus]
  );

  if (items.length === 0) return null;

  return (
    <section className="mt-12" aria-labelledby="recommended-hardware-heading">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Verified In-Stock Hardware · Official Pakistan Warranty
          </p>
          <h2 id="recommended-hardware-heading" className="text-2xl font-bold text-[#1A2B4C] mt-1">
            {heading}
          </h2>
        </div>
        <Link
          to="/shop"
          className="text-sm font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1.5 min-h-[44px]"
        >
          Browse Full Hardware Catalog
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {items.map((product) => {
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
                  width={360}
                  height={225}
                  loading="lazy"
                  className="max-h-40 w-auto object-contain"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs font-medium text-slate-500">
                  {product.brand || 'Enterprise AV'} · {product.sku || product.mpn || 'Authorized Stock'}
                </p>
                <h3 className="text-base font-bold text-[#1A2B4C] mt-1 leading-snug">
                  <Link to={href} className="hover:text-[#0088A8] transition-colors">
                    {product.name}
                  </Link>
                </h3>
                <p className="text-sm text-slate-600 mt-2 line-clamp-2 flex-1">
                  {product.shortSummary || product.highlight || product.description}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="font-mono tabular-nums text-base font-bold text-[#1A2B4C]">
                    {pricing.effectivePrice > 0 ? formatPrice(pricing.effectivePrice) : 'Request Quote'}
                  </span>
                  <Link
                    to={href}
                    className="text-xs font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
                  >
                    View Specs
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function TemplateDetailView({ blueprint }: { blueprint: TemplateBlueprint }) {
  const allItems = useMemo(
    () => blueprint.phases.flatMap((phase) => phase.items),
    [blueprint]
  );
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const completedCount = useMemo(
    () => allItems.filter((item) => checkedIds[item.id]).length,
    [allItems, checkedIds]
  );
  const progressPct = allItems.length > 0 ? Math.round((completedCount / allItems.length) * 100) : 0;

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const checkAll = () => {
    const next: Record<string, boolean> = {};
    allItems.forEach((item) => {
      next[item.id] = true;
    });
    setCheckedIds(next);
  };

  const resetAll = () => setCheckedIds({});

  const handleDownloadCsv = () => {
    const headers = ['Phase', 'Timing', 'Cue Code', 'Task', 'Owner', 'Technical Spec', 'Status'];
    const rows = blueprint.phases.flatMap((phase) =>
      phase.items.map((item) => [
        phase.title,
        phase.timing,
        item.cue,
        item.task,
        item.owner,
        item.spec,
        checkedIds[item.id] ? 'DONE' : 'PENDING',
      ])
    );
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\r\n');
    triggerFileDownload(`${blueprint.slug}-avlive.csv`, csv, 'text/csv;charset=utf-8;');
  };

  const handleCopyPlainText = async () => {
    const lines: string[] = [
      `${blueprint.title} — AV Live Communications (https://avlive.com.pk/templates/${blueprint.slug})`,
      `Audience: ${blueprint.audience} | Scope: ${blueprint.durationOrCapacity}`,
      '',
    ];
    blueprint.phases.forEach((phase, idx) => {
      lines.push(`PHASE ${idx + 1}: ${phase.title} (${phase.timing})`);
      phase.items.forEach((item) => {
        const mark = checkedIds[item.id] ? '[x]' : '[ ]';
        lines.push(`  ${mark} [${item.cue}] ${item.task} — Owner: ${item.owner} (${item.spec})`);
      });
      lines.push('');
    });
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      triggerFileDownload(`${blueprint.slug}-avlive.txt`, lines.join('\n'), 'text/plain;charset=utf-8;');
    }
  };

  const canonicalUrl = `https://avlive.com.pk/templates/${blueprint.slug}`;
  const siblingTemplates = TEMPLATE_BLUEPRINTS.filter((t) => t.slug !== blueprint.slug).slice(0, 4);

  const jsonLdGraph: Record<string, any>[] = [
    {
      '@type': 'HowTo',
      '@id': `${canonicalUrl}#howto`,
      name: blueprint.title,
      description: blueprint.metaDescription,
      image: `https://avlive.com.pk${blueprint.image}`,
      step: blueprint.phases.map((phase, pIndex) => ({
        '@type': 'HowToSection',
        position: pIndex + 1,
        name: `${phase.title} (${phase.timing})`,
        itemListElement: phase.items.map((item, iIndex) => ({
          '@type': 'HowToStep',
          position: iIndex + 1,
          name: `${item.cue}: ${item.owner}`,
          text: `${item.task} (${item.spec})`,
        })),
      })),
    },
    {
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: blueprint.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
        { '@type': 'ListItem', position: 2, name: 'Templates & Checklists', item: 'https://avlive.com.pk/templates' },
        { '@type': 'ListItem', position: 3, name: blueprint.title, item: canonicalUrl },
      ],
    },
  ];

  if (blueprint.eventSample) {
    jsonLdGraph.push({
      '@type': 'Event',
      '@id': `${canonicalUrl}#event-blueprint`,
      name: blueprint.eventSample.name,
      description: blueprint.eventSample.description,
      eventAttendanceMode: blueprint.eventSample.attendanceMode,
      eventStatus: 'https://schema.org/EventScheduled',
      startDate: '2026-12-15T09:00:00+05:00',
      endDate: '2026-12-15T18:00:00+05:00',
      image: [`https://avlive.com.pk${blueprint.image}`],
      location: {
        '@type': 'Place',
        name: blueprint.eventSample.typicalVenue,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Lahore, Karachi & Islamabad',
          addressCountry: 'PK',
        },
      },
      organizer: {
        '@type': 'Organization',
        name: 'AV Live Communications',
        url: 'https://avlive.com.pk',
      },
    });
  }

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <SEO
        title={blueprint.seoTitle}
        description={blueprint.metaDescription}
        image={`https://avlive.com.pk${blueprint.image}`}
        imageAlt={blueprint.imageAlt}
        url={canonicalUrl}
        type="article"
        schema={{ '@context': 'https://schema.org', '@graph': jsonLdGraph }}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
          <Breadcrumbs
            items={[
              { label: 'Templates & Checklists', path: '/templates' },
              { label: blueprint.title },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mt-4">
            <div className="lg:col-span-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0088A8]">
                {blueprint.categoryLabel} · {blueprint.durationOrCapacity}
              </p>
              <h1 className="text-3xl md:text-4xl font-bold text-[#1A2B4C] tracking-tight mt-2 leading-tight">
                {blueprint.title}
              </h1>
              <p className="text-base text-slate-600 mt-3 leading-relaxed">
                {blueprint.subtitle}
              </p>

              <div className="mt-5 bg-slate-50 border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Engineering Summary · Designed For {blueprint.audience}
                </p>
                <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                  {blueprint.answerFirstSummary}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 print:hidden">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#00B4D8] hover:bg-[#0096B4] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Download CSV Cue Sheet
                </button>
                <button
                  type="button"
                  onClick={handleCopyPlainText}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-white border border-slate-300 hover:border-[#1A2B4C] text-[#1A2B4C] text-sm font-semibold transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied Checklist' : 'Copy Plain Text'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-white border border-slate-300 hover:border-[#1A2B4C] text-[#1A2B4C] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Sheet
                </button>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/10]">
                <img
                  src={blueprint.image}
                  alt={blueprint.imageAlt}
                  width={640}
                  height={400}
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="mt-3 bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Checklist Readiness
                  </p>
                  <p className="font-mono tabular-nums text-lg font-bold text-[#1A2B4C] mt-0.5">
                    {completedCount}/{allItems.length} Tasks ({progressPct}%)
                  </p>
                </div>
                <div className="flex items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={checkAll}
                    className="px-3 py-2 min-h-[44px] text-xs font-semibold rounded-lg border border-slate-200 hover:border-[#00B4D8] text-slate-700 cursor-pointer"
                  >
                    Check All
                  </button>
                  <button
                    type="button"
                    onClick={resetAll}
                    aria-label="Reset checklist progress"
                    className="p-2.5 min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 hover:border-slate-400 text-slate-600 inline-flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <section aria-labelledby="interactive-checklist-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <h2 id="interactive-checklist-heading" className="text-2xl font-bold text-[#1A2B4C]">
                Interactive Execution Checklist & Cue Sheet
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Click any task to track pre-event or installation sign-off, then export your current state to CSV.
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs font-semibold text-slate-500">
              {blueprint.phases.length} Phases · {allItems.length} Action Items
            </span>
          </div>

          <div className="space-y-6">
            {blueprint.phases.map((phase, phaseIdx) => (
              <div
                key={phase.title}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#1A2B4C]">
                    Phase {phaseIdx + 1}: {phase.title}
                  </h3>
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-600">
                    Window: {phase.timing}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {phase.items.map((item) => {
                    const isChecked = Boolean(checkedIds[item.id]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleItem(item.id)}
                        className={`w-full text-left px-5 py-4 flex items-start gap-3.5 hover:bg-slate-50 transition-colors cursor-pointer ${
                          isChecked ? 'bg-slate-50/70' : 'bg-white'
                        }`}
                      >
                        <span className="mt-0.5 text-[#0088A8] shrink-0">
                          {isChecked ? (
                            <CheckSquare className="w-5 h-5" />
                          ) : (
                            <Square className="w-5 h-5 text-slate-400" />
                          )}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="font-mono tabular-nums font-bold text-[#1A2B4C]">
                              {item.cue}
                            </span>
                            <span>·</span>
                            <span className="font-semibold text-slate-700">{item.owner}</span>
                            <span>·</span>
                            <span>{item.spec}</span>
                          </div>
                          <p
                            className={`text-sm mt-1 leading-relaxed ${
                              isChecked ? 'line-through text-slate-400' : 'text-slate-800 font-medium'
                            }`}
                          >
                            {item.task}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12" aria-labelledby="reference-table-heading">
          <h2 id="reference-table-heading" className="text-2xl font-bold text-[#1A2B4C] mb-4">
            {blueprint.referenceTable.caption}
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {blueprint.referenceTable.headers.map((header) => (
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
                {blueprint.referenceTable.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-3.5 px-5 ${
                          cIdx === 0
                            ? 'font-semibold text-[#1A2B4C]'
                            : /Rs\.|Mbps|Hz|ft|m\b/i.test(cell)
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

        <RecommendedHardwareStrip
          skus={blueprint.recommendedSkus}
          heading="Recommended Hardware & Equipment for This Blueprint"
        />

        <section className="mt-12 bg-[#1A2B4C] text-white rounded-2xl p-7 md:p-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#00B4D8]">
              Turnkey Execution · Lahore · Karachi · Islamabad
            </p>
            <h2 className="text-2xl font-bold mt-1">
              Estimate Your Budget or Design This Room in 3D
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Combine this technical checklist with our interactive PKR Budget & Bandwidth Calculator or inspect our core{' '}
              <Link to={blueprint.parentPillarPath} className="underline text-white hover:text-[#00B4D8]">
                {blueprint.parentPillarLabel}
              </Link>{' '}
              engineering services.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/calculators"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#00B4D8] hover:bg-[#0096B4] text-white text-sm font-semibold transition-colors"
            >
              <Calculator className="w-4 h-4" />
              Open PKR & Bandwidth Calculator
            </Link>
            <Link
              to="/room-designer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors"
            >
              Launch 3D Room Designer
            </Link>
          </div>
        </section>

        {blueprint.faqs.length > 0 && (
          <section className="mt-12" aria-labelledby="template-faqs-heading">
            <h2 id="template-faqs-heading" className="text-2xl font-bold text-[#1A2B4C] mb-5">
              Frequently Asked Engineering Questions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {blueprint.faqs.map((faq) => (
                <div key={faq.q} className="bg-white border border-slate-200 rounded-xl p-5">
                  <h3 className="text-base font-bold text-[#1A2B4C]">{faq.q}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-12" aria-labelledby="more-templates-heading">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 id="more-templates-heading" className="text-xl font-bold text-[#1A2B4C]">
              More Event & Boardroom Blueprints
            </h2>
            <Link
              to="/templates"
              className="text-sm font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
            >
              View All {TEMPLATE_BLUEPRINTS.length} Templates
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {siblingTemplates.map((tpl) => (
              <Link
                key={tpl.slug}
                to={`/templates/${tpl.slug}`}
                className="bg-white border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 flex flex-col justify-between transition-colors"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-500">{tpl.categoryLabel}</p>
                  <h3 className="text-sm font-bold text-[#1A2B4C] mt-1 leading-snug">{tpl.title}</h3>
                </div>
                <span className="text-xs font-semibold text-[#0088A8] mt-3 inline-flex items-center gap-1">
                  Open Blueprint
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

export function TemplatesHub() {
  const { slug } = useParams<{ slug?: string }>();
  const [filter, setFilter] = useState<'all' | 'event-template' | 'boardroom-checklist'>('all');

  if (slug) {
    const matched = getTemplateBySlug(slug);
    if (!matched) {
      return <Navigate to="/templates" replace />;
    }
    return <TemplateDetailView blueprint={matched} />;
  }

  const visibleTemplates =
    filter === 'all'
      ? TEMPLATE_BLUEPRINTS
      : TEMPLATE_BLUEPRINTS.filter((t) => t.category === filter);

  const hubFaqs = [
    {
      q: 'Are AV Live corporate event templates and boardroom checklists free to download?',
      a: 'Yes. Every corporate AGM run-of-show, hybrid conference broadcast checklist, and boardroom AV installation specification can be used interactively in your browser, exported to CSV, copied as plain text, or printed at no cost.',
    },
    {
      q: 'Are these templates tailored to venues and network conditions in Pakistan?',
      a: 'Yes. All PKR production ranges, fiber upload guidelines (PTCL, StormFiber, Nayatel, Transworld), and ballroom load-in schedules reflect real deployments across Lahore, Karachi, and Islamabad.',
    },
  ];

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <SEO
        title="Corporate Event Templates & Boardroom AV Checklists | AV Live"
        description="Free interactive corporate AGM run-of-show templates, hybrid conference AV checklists, and Zoom/Teams boardroom setup blueprints engineered for Pakistan."
        url="https://avlive.com.pk/templates"
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': 'https://avlive.com.pk/templates#collection',
              name: 'Corporate Event Agenda Templates & Boardroom AV Checklists',
              url: 'https://avlive.com.pk/templates',
              description:
                'Interactive downloadable checklists and technical run-of-show blueprints for corporate AGMs, hybrid conferences, product launches, and Zoom/Teams boardrooms.',
            },
            {
              '@type': 'ItemList',
              itemListElement: TEMPLATE_BLUEPRINTS.map((t, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: t.title,
                url: `https://avlive.com.pk/templates/${t.slug}`,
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
                { '@type': 'ListItem', position: 2, name: 'Templates & Checklists', item: 'https://avlive.com.pk/templates' },
              ],
            },
          ],
        }}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
          <Breadcrumbs items={[{ label: 'Templates & Checklists' }]} />
          <div className="max-w-3xl mt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0088A8]">
              Engineering Playbooks · CSV & Print Ready
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-[#1A2B4C] tracking-tight mt-2">
              Corporate Event Templates & Boardroom AV Checklists
            </h1>
            <p className="text-base text-slate-600 mt-3 leading-relaxed">
              Field-tested run-of-show cue sheets, hybrid broadcast preflight lists, and acoustic room deployment checklists built from 1,000+ enterprise installations and summits across Pakistan.
            </p>
          </div>

          <div className="mt-6 inline-flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
            {[
              { key: 'all' as const, label: `All Blueprints (${TEMPLATE_BLUEPRINTS.length})` },
              {
                key: 'event-template' as const,
                label: `Corporate Event Agendas (${TEMPLATE_BLUEPRINTS.filter((t) => t.category === 'event-template').length})`,
              },
              {
                key: 'boardroom-checklist' as const,
                label: `Boardroom AV Checklists (${TEMPLATE_BLUEPRINTS.filter((t) => t.category === 'boardroom-checklist').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-4 py-2 min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  filter === tab.key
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
        <section aria-labelledby="templates-grid-heading">
          <h2 id="templates-grid-heading" className="text-xl font-bold text-[#1A2B4C] mb-5">
            Select a Technical Blueprint to Run or Export
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {visibleTemplates.map((tpl) => {
              const totalTasks = tpl.phases.reduce((acc, p) => acc + p.items.length, 0);
              return (
                <article
                  key={tpl.slug}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#00B4D8] transition-colors"
                >
                  <div className="aspect-[16/10] bg-slate-100 border-b border-slate-100 overflow-hidden">
                    <img
                      src={tpl.image}
                      alt={tpl.imageAlt}
                      width={480}
                      height={300}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <p className="text-xs font-semibold text-slate-500">
                      {tpl.categoryLabel} · <span className="font-mono tabular-nums">{totalTasks} Tasks</span>
                    </p>
                    <h3 className="text-base font-bold text-[#1A2B4C] mt-1.5 leading-snug">
                      <Link to={`/templates/${tpl.slug}`} className="hover:text-[#0088A8] transition-colors">
                        {tpl.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">
                      {tpl.subtitle}
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> CSV + Print
                      </span>
                      <Link
                        to={`/templates/${tpl.slug}`}
                        className="text-xs font-semibold text-[#0088A8] hover:text-[#1A2B4C] inline-flex items-center gap-1 min-h-[44px]"
                      >
                        Open Checklist
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-14 bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Related Tools</p>
              <h2 className="text-xl font-bold text-[#1A2B4C] mt-1">
                Complete Planning Ecosystem
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                Pair your technical checklist with live PKR budget estimation, platform compatibility guides, and side-by-side hardware comparisons.
              </p>
            </div>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link
                to="/calculators"
                className="border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 bg-slate-50/70 transition-colors"
              >
                <Calculator className="w-5 h-5 text-[#0088A8]" />
                <h3 className="text-sm font-bold text-[#1A2B4C] mt-2">PKR & Bandwidth Calculators</h3>
                <p className="text-xs text-slate-600 mt-1">Estimate boardroom AV, event production, and fiber Mbps.</p>
              </Link>
              <Link
                to="/integrations"
                className="border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 bg-slate-50/70 transition-colors"
              >
                <LayoutGrid className="w-5 h-5 text-[#0088A8]" />
                <h3 className="text-sm font-bold text-[#1A2B4C] mt-2">Platform Integrations</h3>
                <p className="text-xs text-slate-600 mt-1">Zoom, Teams, Webex, Google Meet, 3CX & vMix directories.</p>
              </Link>
              <Link
                to="/room-designer"
                className="border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 bg-slate-50/70 transition-colors"
              >
                <ClipboardCheck className="w-5 h-5 text-[#0088A8]" />
                <h3 className="text-sm font-bold text-[#1A2B4C] mt-2">3D Room Designer</h3>
                <p className="text-xs text-slate-600 mt-1">Visualize camera FOV, seating depth, and screen size.</p>
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="hub-faq-heading">
          <h2 id="hub-faq-heading" className="text-xl font-bold text-[#1A2B4C] mb-4">
            Common Questions About AV Live Blueprints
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

export default TemplatesHub;
