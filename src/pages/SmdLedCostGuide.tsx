import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SmdLedPixelPitchCalculator } from '../components/EnterpriseWidgets';
import { SMD_COST_GUIDE_SPEC } from '../lib/silo-expansion-catalog';

export function SmdLedCostGuide() {
  const canonicalUrl = `https://avlive.com.pk${SMD_COST_GUIDE_SPEC.path}`;

  return (
    <div className="bg-[#F8F9FA] min-h-screen pb-16">
      <SEO
        title={SMD_COST_GUIDE_SPEC.title}
        description={SMD_COST_GUIDE_SPEC.description}
        url={canonicalUrl}
        type="article"
        image={SMD_COST_GUIDE_SPEC.image}
        imageAlt={SMD_COST_GUIDE_SPEC.imageAlt}
        publishedTime={SMD_COST_GUIDE_SPEC.publishedIso}
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              '@id': `${canonicalUrl}#article`,
              headline: SMD_COST_GUIDE_SPEC.h1,
              description: SMD_COST_GUIDE_SPEC.answerFirstVerdict,
              image: `https://avlive.com.pk${SMD_COST_GUIDE_SPEC.image}`,
              datePublished: SMD_COST_GUIDE_SPEC.publishedIso,
              dateModified: SMD_COST_GUIDE_SPEC.publishedIso,
              author: { '@id': 'https://avlive.com.pk/#organization' },
              publisher: { '@id': 'https://avlive.com.pk/#organization' },
              mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
            },
            {
              '@type': 'FAQPage',
              '@id': `${canonicalUrl}#faq`,
              mainEntity: SMD_COST_GUIDE_SPEC.faqs.map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer },
              })),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                { '@type': 'ListItem', position: 2, name: "Buyer's Guides", item: 'https://avlive.com.pk/guides' },
                { '@type': 'ListItem', position: 3, name: 'SMD LED Wall Rental Cost Pakistan', item: canonicalUrl },
              ],
            },
          ],
        }}
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2.5">
        <Breadcrumbs
          items={[
            { label: "Buyer's Guides", path: '/guides' },
            { label: 'SMD LED Wall Rental Cost Guide (PKR)' },
          ]}
        />
      </div>

      {/* Hero Band */}
      <section className="bg-[#1A2B4C] text-white py-8 lg:py-11 px-3 sm:px-6 border-b border-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-xs font-semibold text-[#38BDF8] mb-2">
            Commercial Buyer’s Guide · Updated 2026 · Lahore · Karachi · Islamabad
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight max-w-4xl leading-tight [text-wrap:balance]">
            {SMD_COST_GUIDE_SPEC.h1}
          </h1>
          <p className="text-sm sm:text-base text-slate-200 mt-3 max-w-3xl leading-relaxed">
            {SMD_COST_GUIDE_SPEC.answerFirstVerdict}
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-5">
            <Link
              to="/smd-led-screen-wall-rental-pakistan"
              className="bg-[#F26522] hover:bg-[#d95314] text-white text-xs font-semibold px-5 py-2.5 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              Book SMD LED Wall Rental <ArrowRight size={14} />
            </Link>
            <a
              href="tel:+923214256263"
              className="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2.5 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Phone size={13} /> 0321 425 6263 · 0339 0000 921
            </a>
          </div>
        </div>
      </section>

      {/* Interactive Calculator */}
      <SmdLedPixelPitchCalculator />

      {/* Rate Per Sq.Ft Table */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7">
          <h2 className="text-xl font-bold text-[#1A2B4C] mb-4">
            1. 2026 Per-Sq.Ft SMD LED Rental Rates in Pakistan (P2.6 vs. P3.9)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 pr-3">Pixel Pitch &amp; Spec</th>
                  <th className="py-2.5 px-3">Optimal Viewing Distance</th>
                  <th className="py-2.5 px-3">Recommended Event Venues</th>
                  <th className="py-2.5 pl-3 text-right">Daily Rate (PKR / Sq.Ft)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {SMD_COST_GUIDE_SPEC.rateRows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-3 pr-3 font-semibold text-[#1A2B4C]">{row[0]}</td>
                    <td className="py-3 px-3 text-slate-600">{row[1]}</td>
                    <td className="py-3 px-3 text-slate-600">{row[2]}</td>
                    <td className="py-3 pl-3 text-right font-bold text-[#1A2B4C]">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Turnkey Stage Package Table */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7">
          <h2 className="text-xl font-bold text-[#1A2B4C] mb-4">
            2. Turnkey Corporate Stage &amp; Expo SMD Wall Budget Benchmarks
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 pr-3">Stage Screen Size</th>
                  <th className="py-2.5 px-3">Recommended Pitch</th>
                  <th className="py-2.5 px-3">Audience Size</th>
                  <th className="py-2.5 pl-3 text-right">Turnkey PKR Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {SMD_COST_GUIDE_SPEC.stagePackageRows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-3 pr-3 font-semibold text-[#1A2B4C]">{row[0]}</td>
                    <td className="py-3 px-3 text-slate-600">{row[1]}</td>
                    <td className="py-3 px-3 text-slate-600">{row[2]}</td>
                    <td className="py-3 pl-3 text-right font-bold text-[#1A2B4C]">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Procurement FAQs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-4">
          <h2 className="text-xl font-bold text-[#1A2B4C]">Frequently Asked Procurement Questions</h2>
          <div className="divide-y divide-slate-200">
            {SMD_COST_GUIDE_SPEC.faqs.map((faq, idx) => (
              <div key={idx} className="py-4 first:pt-0 last:pb-0">
                <h3 className="text-sm sm:text-base font-bold text-[#1A2B4C] mb-1.5">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bidirectional Hub Links */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#1A2B4C]">Related Event Rental &amp; Proof Hubs</h2>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-[#00B4D8]">
              <Link to="/smd-led-screen-wall-rental-pakistan" className="hover:underline">SMD LED Wall Rental Pakistan</Link>
              <Link to="/line-array-sound-stage-lighting-rental" className="hover:underline">Line-Array Sound &amp; Lighting Rental</Link>
              <Link to="/case-studies/f-plus-cricket-launch-expo-center-lahore" className="hover:underline">48ft Curved SMD Case Study (Expo Lahore)</Link>
              <Link to="/av-equipment-rental" className="hover:underline">AV Equipment Rental Configurator</Link>
              <Link to="/room-designer" className="hover:underline">3D Stage &amp; Room Designer</Link>
            </div>
          </div>
          <Link
            to="/event-quote"
            className="bg-[#1A2B4C] hover:bg-[#00B4D8] text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap"
          >
            Request 24-Hour SMD BoQ
          </Link>
        </div>
      </section>
    </div>
  );
}
