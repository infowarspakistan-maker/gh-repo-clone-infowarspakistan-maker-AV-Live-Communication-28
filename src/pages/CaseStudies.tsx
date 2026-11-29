import React, { useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Phone } from 'lucide-react';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CASE_STUDIES_CATALOG, buildDualOfficeLocalBusinessGraph } from '../lib/silo-expansion-catalog';

const FILTER_OPTIONS = ['All', 'Lahore', 'Islamabad', 'Hybrid Events', 'Diplomatic & Executive', 'Expo & Broadcast'] as const;

export function CaseStudies() {
  const { caseSlug } = useParams<{ caseSlug?: string }>();
  const [activeFilter, setActiveFilter] = useState<(typeof FILTER_OPTIONS)[number]>('All');

  if (caseSlug) {
    const cleanSlug = caseSlug.toLowerCase().trim();
    const study = CASE_STUDIES_CATALOG.find((c) => c.slug === cleanSlug);
    if (!study) {
      return <Navigate to="/case-studies" replace />;
    }

    const canonicalUrl = `https://avlive.com.pk/case-studies/${study.slug}`;
    const otherStudies = CASE_STUDIES_CATALOG.filter((c) => c.slug !== study.slug);

    return (
      <div className="bg-[#F8F9FA] min-h-screen pb-16">
        <SEO
          title={`${study.shortTitle} | Case Study | AV Live`}
          description={study.answerFirstSummary.slice(0, 158)}
          url={canonicalUrl}
          type="article"
          image={study.image}
          imageAlt={study.imageAlt}
          publishedTime={study.datePublished}
          schema={{
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Article',
                '@id': `${canonicalUrl}#article`,
                headline: study.title,
                description: study.answerFirstSummary,
                image: `https://avlive.com.pk${study.image}`,
                datePublished: study.datePublished,
                dateModified: study.datePublished,
                author: { '@id': 'https://avlive.com.pk/#organization' },
                publisher: { '@id': 'https://avlive.com.pk/#organization' },
                mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                  { '@type': 'ListItem', position: 2, name: 'Case Studies', item: 'https://avlive.com.pk/case-studies' },
                  { '@type': 'ListItem', position: 3, name: study.shortTitle, item: canonicalUrl },
                ],
              },
            ],
          }}
        />

        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2.5">
          <Breadcrumbs
            items={[
              { label: 'Case Studies', path: '/case-studies' },
              { label: study.shortTitle },
            ]}
          />
        </div>

        {/* Compact Navy Case Study Header */}
        <section className="bg-[#1A2B4C] text-white py-8 lg:py-12 px-3 sm:px-6 border-b border-slate-800">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-4">
              <Link
                to="/case-studies"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8] hover:text-white transition-colors w-fit"
              >
                <ArrowLeft size={14} /> Back to All Case Studies
              </Link>
              <div className="text-xs text-slate-300">
                {study.city} · {study.venue} · {study.vertical}
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-white [text-wrap:balance]">
                {study.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                {study.answerFirstSummary}
              </p>
              <div className="pt-1 flex flex-wrap gap-3">
                <Link
                  to="/event-quote"
                  className="bg-[#F26522] hover:bg-[#d95314] text-white text-xs font-semibold px-5 py-2.5 rounded-lg transition-colors whitespace-nowrap"
                >
                  Plan a Similar Deployment
                </Link>
                <a
                  href="tel:+923214256263"
                  className="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Phone size={13} /> 0321 425 6263 · 0339 0000 921
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl overflow-hidden border border-white/15 bg-slate-900">
              <img
                src={study.image}
                alt={study.imageAlt}
                width={800}
                height={450}
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover min-h-[220px]"
              />
            </div>
          </div>
        </section>

        {/* Quantified Deployment KPI Strip */}
        <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {study.metrics.map((m) => (
              <div key={m.label} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500 mb-1">{m.label}</div>
                <div className="text-sm sm:text-base font-bold text-[#1A2B4C] tabular-nums">{m.value}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Detailed Engineering Breakdown */}
        <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#1A2B4C] mb-2">01. Client Requirement &amp; Technical Challenge</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{study.challenge}</p>
              </div>

              <div className="pt-5 border-t border-slate-200">
                <h2 className="text-xl font-bold text-[#1A2B4C] mb-3">02. AV Live Engineering &amp; Staging Execution</h2>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {study.engineeringSolution.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="text-[#00B4D8] shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-5 border-t border-slate-200">
                <h2 className="text-xl font-bold text-[#1A2B4C] mb-3">03. Verified Results &amp; Procurement Outcomes</h2>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {study.outcomes.map((out, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{out}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-base font-bold text-[#1A2B4C]">Deployed Hardware &amp; Production Stack</h2>
              <div className="space-y-2">
                {study.deployedStack.map((item) => (
                  <Link
                    key={item.href}
                    to={item.href}
                    className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-[#00B4D8] text-xs font-semibold text-[#1A2B4C] transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowRight size={14} className="text-[#00B4D8] shrink-0" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-base font-bold text-[#1A2B4C]">Related Regional &amp; Pillar Hubs</h2>
              <div className="space-y-2">
                {study.relatedPillarLinks.map((lnk) => (
                  <Link
                    key={lnk.href}
                    to={lnk.href}
                    className="block text-xs font-semibold text-[#00B4D8] hover:underline py-1"
                  >
                    {lnk.label} →
                  </Link>
                ))}
                <Link to="/room-designer" className="block text-xs font-semibold text-[#00B4D8] hover:underline py-1">
                  3D Conference Room &amp; Stage Designer →
                </Link>
              </div>
            </div>
          </aside>
        </section>

        {/* Other Case Studies */}
        <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-10">
          <h2 className="text-xl font-bold text-[#1A2B4C] mb-4">More Verified Pakistan Deployments</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {otherStudies.map((cs) => (
              <Link
                key={cs.slug}
                to={`/case-studies/${cs.slug}`}
                className="group bg-white rounded-xl border border-slate-200 hover:border-[#00B4D8] p-5 transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-xs text-slate-500 mb-1">{cs.city} · {cs.venue}</div>
                  <h3 className="text-base font-bold text-[#1A2B4C] group-hover:text-[#00B4D8] transition-colors">
                    {cs.shortTitle}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{cs.answerFirstSummary}</p>
                </div>
                <span className="text-xs font-semibold text-[#00B4D8] inline-flex items-center gap-1">
                  Inspect Case Study <ArrowRight size={13} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const filtered = CASE_STUDIES_CATALOG.filter((cs) => {
    if (activeFilter === 'All') return true;
    return cs.city === activeFilter || cs.vertical === activeFilter;
  });

  return (
    <div className="bg-[#F8F9FA] min-h-screen pb-16">
      <SEO
        title="AV & Hybrid Event Case Studies in Pakistan | AV Live"
        description="Verified enterprise AV, hybrid conference, diplomatic summit & SMD LED launch case studies across Lahore, Islamabad & Karachi by AV Live Communications."
        url="https://avlive.com.pk/case-studies"
        image="/images/projects/world-bank-president-stage.webp"
        imageAlt="AV Live Communications Pakistan Enterprise AV and Event Production Case Studies"
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            ...buildDualOfficeLocalBusinessGraph(),
            {
              '@type': 'CollectionPage',
              '@id': 'https://avlive.com.pk/case-studies#collection',
              name: 'AV Live Communications Engineering Case Studies Pakistan',
              url: 'https://avlive.com.pk/case-studies',
              description: 'Proof-of-work hybrid event, diplomatic summit, and SMD LED arena case studies across Lahore, Islamabad, and Karachi.',
            },
            {
              '@type': 'ItemList',
              itemListElement: CASE_STUDIES_CATALOG.map((cs, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: cs.shortTitle,
                url: `https://avlive.com.pk/case-studies/${cs.slug}`,
              })),
            },
          ],
        }}
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2.5">
        <Breadcrumbs items={[{ label: 'Case Studies' }]} />
      </div>

      <section className="bg-[#1A2B4C] text-white py-8 lg:py-12 px-3 sm:px-6 border-b border-slate-800">
        <div className="max-w-7xl mx-auto">
          <p className="text-xs font-semibold text-[#38BDF8] mb-2">
            Verified Proof of Work · Lahore · Islamabad · Karachi · Since 2011
          </p>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight max-w-4xl leading-tight [text-wrap:balance]">
            Enterprise Video Conferencing, Diplomatic Summit &amp; Expo AV Case Studies in Pakistan
          </h1>
          <p className="text-sm sm:text-base text-slate-200 mt-3 max-w-3xl leading-relaxed">
            Inspect documented engineering deployments executed with AV Live’s in-house fleet across Expo Center Lahore, Serena Hotel Islamabad, Pearl-Continental, and leading Pakistani universities and corporations.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl w-fit mb-6">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setActiveFilter(opt)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeFilter === opt
                  ? 'bg-[#1A2B4C] text-white'
                  : 'text-slate-600 hover:text-[#1A2B4C]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {filtered.map((cs) => (
            <Link
              key={cs.slug}
              to={`/case-studies/${cs.slug}`}
              className="group bg-white rounded-2xl border border-slate-200 hover:border-[#00B4D8] overflow-hidden transition-colors flex flex-col"
            >
              <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                <img
                  src={cs.image}
                  alt={cs.imageAlt}
                  width={640}
                  height={360}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 mb-1.5">
                    {cs.city} · {cs.vertical} · {cs.venue}
                  </div>
                  <h2 className="text-lg font-bold text-[#1A2B4C] group-hover:text-[#00B4D8] transition-colors leading-snug">
                    {cs.shortTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    {cs.answerFirstSummary}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="text-xs font-semibold text-[#1A2B4C] tabular-nums">{cs.headlineMetric}</div>
                  <span className="text-xs font-semibold text-[#00B4D8] inline-flex items-center gap-1">
                    Read Engineering Breakdown <ArrowRight size={13} />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
