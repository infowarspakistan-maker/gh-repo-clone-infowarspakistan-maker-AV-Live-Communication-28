import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { ArrowRight, Table2 } from 'lucide-react';
import { REGIONAL_MARKET_INSIGHTS } from '../lib/regional-hub-catalog';

export type MarketInsightsView = 'trend' | 'sectors' | 'hardware';
export type MarketCityFocus = 'both' | 'islamabad' | 'lahore';

export interface MarketInsightsWidgetProps {
  defaultCityFocus?: MarketCityFocus;
  defaultView?: MarketInsightsView;
  showHubLinks?: boolean;
  headingLevel?: 'h2' | 'h3';
  contextCityLabel?: string;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
  payload?: {
    note?: string;
    driver?: string;
    budgetRange?: string;
    topModels?: string;
  };
}

function MarketTooltip({
  active,
  payload,
  label,
  unit
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  unit: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const meta = payload[0]?.payload;

  return (
    <div className="bg-[#0F172A] text-white border border-slate-700 rounded-lg px-3.5 py-2.5 shadow-lg max-w-[260px]">
      <div className="text-xs font-semibold text-slate-200 mb-1.5 border-b border-slate-700/80 pb-1">
        {label}
      </div>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: entry.color || '#00B4D8' }}
                aria-hidden="true"
              />
              {entry.name}
            </span>
            <span className="font-mono tabular-nums font-semibold text-white">
              {entry.value}
              {unit}
            </span>
          </div>
        ))}
      </div>
      {meta?.note && (
        <p className="mt-2 pt-1.5 border-t border-slate-700/80 text-[11px] text-slate-300 leading-snug">
          {meta.note}
        </p>
      )}
      {meta?.driver && (
        <p className="mt-2 pt-1.5 border-t border-slate-700/80 text-[11px] text-slate-300 leading-snug">
          {meta.driver}
        </p>
      )}
      {meta?.budgetRange && (
        <div className="mt-2 pt-1.5 border-t border-slate-700/80 text-[11px] text-slate-300 leading-snug space-y-0.5">
          <div className="font-mono tabular-nums text-[#38BDF8]">{meta.budgetRange}</div>
          {meta.topModels && <div>{meta.topModels}</div>}
        </div>
      )}
    </div>
  );
}

export function MarketInsightsWidget({
  defaultCityFocus = 'both',
  defaultView = 'trend',
  showHubLinks = false,
  headingLevel = 'h2',
  contextCityLabel
}: MarketInsightsWidgetProps) {
  const [activeView, setActiveView] = useState<MarketInsightsView>(defaultView);
  const [cityFocus, setCityFocus] = useState<MarketCityFocus>(defaultCityFocus);
  const [showDataTable, setShowDataTable] = useState(false);

  const HeadingTag = headingLevel;
  const showIslamabad = cityFocus === 'both' || cityFocus === 'islamabad';
  const showLahore = cityFocus === 'both' || cityFocus === 'lahore';

  return (
    <section
      aria-label="Islamabad and Lahore Video Conferencing Market Insights"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 lg:p-8"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 mb-1.5">
            <span className="text-[#007799] font-semibold">Regional Market Insights</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{REGIONAL_MARKET_INSIGHTS.periodLabel}</span>
            {contextCityLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span>{contextCityLabel}</span>
              </>
            )}
          </div>
          <HeadingTag className="text-xl sm:text-2xl font-bold text-[#1A2B4C] tracking-tight text-balance">
            Islamabad &amp; Lahore Video Conferencing Demand Index
          </HeadingTag>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Track 12-month enterprise search interest, vertical procurement share, and room-tier hardware adoption across Pakistan&apos;s two fastest-growing boardroom markets.
          </p>
        </div>

        {/* Interactive Controls: View Tabs + City Focus */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            role="tablist"
            aria-label="Market Insights chart view"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/80"
          >
            {(
              [
                { id: 'trend', label: '12-Mo Trend' },
                { id: 'sectors', label: 'Sector Share' },
                { id: 'hardware', label: 'Room Tiers' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeView === tab.id}
                onClick={() => setActiveView(tab.id)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007799] ${
                  activeView === tab.id
                    ? 'bg-white text-[#1A2B4C] shadow-xs'
                    : 'text-slate-600 hover:text-[#1A2B4C]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter city focus"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/80"
          >
            {(
              [
                { id: 'both', label: 'Both Cities' },
                { id: 'islamabad', label: 'Islamabad' },
                { id: 'lahore', label: 'Lahore' }
              ] as const
            ).map((city) => (
              <button
                key={city.id}
                type="button"
                aria-pressed={cityFocus === city.id}
                onClick={() => setCityFocus(city.id)}
                className={`px-2.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007799] ${
                  cityFocus === city.id
                    ? 'bg-[#1A2B4C] text-white'
                    : 'text-slate-600 hover:text-[#1A2B4C]'
                }`}
              >
                {city.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quantified Summary Strip (Tabular Numerals, Hairline Dividers, Zero Nested Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 py-4">
        {REGIONAL_MARKET_INSIGHTS.summaryMetrics.map((metric, idx) => (
          <div
            key={metric.label}
            className={`py-2 sm:py-0 ${idx > 0 ? 'sm:pl-5' : ''} ${idx < 3 ? 'sm:pr-5' : ''}`}
          >
            <div className="text-xs font-medium text-slate-500">{metric.label}</div>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#1A2B4C] mt-0.5">
              {metric.value}
            </div>
            <div className="text-xs text-slate-600 mt-0.5 leading-snug">{metric.context}</div>
          </div>
        ))}
      </div>

      {/* Primary Recharts Visualization Canvas (Fixed Height Prevents CLS) */}
      <div className="pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="text-xs font-semibold text-slate-700">
            {activeView === 'trend' &&
              'Relative Search & B2B Inquiry Interest Index (0–100 Scale · Dec 2025 – Nov 2026)'}
            {activeView === 'sectors' &&
              'Enterprise Video Conferencing Procurement Share by Buyer Vertical (% of City Demand)'}
            {activeView === 'hardware' &&
              'Boardroom Hardware & Room-Size Demand Distribution (% of Installations)'}
          </div>
          <button
            type="button"
            onClick={() => setShowDataTable((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007799] hover:text-[#1A2B4C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
          >
            <Table2 size={14} aria-hidden="true" />
            <span>{showDataTable ? 'Hide Data Table' : 'View Accessible Data Table'}</span>
          </button>
        </div>

        <div className="w-full h-[300px] sm:h-[330px]" role="img" aria-label="Recharts regional video conferencing demand chart">
          <ResponsiveContainer width="100%" height="100%">
            {activeView === 'trend' ? (
              <AreaChart
                data={REGIONAL_MARKET_INSIGHTS.monthlyTrend}
                margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="gradLahore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1A2B4C" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1A2B4C" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradIslamabad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#007799" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#007799" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#475569', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#475569', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<MarketTooltip unit=" / 100" />} />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                  iconType="square"
                />
                {showLahore && (
                  <Area
                    type="monotone"
                    dataKey="lahore"
                    name="Lahore (Corporate, IT & HEC)"
                    stroke="#1A2B4C"
                    strokeWidth={2.5}
                    fill="url(#gradLahore)"
                    activeDot={{ r: 5, fill: '#1A2B4C', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                )}
                {showIslamabad && (
                  <Area
                    type="monotone"
                    dataKey="islamabad"
                    name="Islamabad & Rawalpindi (EPADS & Diplomatic)"
                    stroke="#007799"
                    strokeWidth={2.5}
                    fill="url(#gradIslamabad)"
                    activeDot={{ r: 5, fill: '#007799', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                )}
                {cityFocus === 'both' && (
                  <Area
                    type="monotone"
                    dataKey="punjabCorridor"
                    name="Punjab Corridor (Faisalabad, Sialkot, Multan)"
                    stroke="#64748B"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    fillOpacity={0}
                  />
                )}
              </AreaChart>
            ) : activeView === 'sectors' ? (
              <BarChart
                data={REGIONAL_MARKET_INSIGHTS.sectorDemand}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 50]}
                  unit="%"
                  tick={{ fill: '#475569', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="sector"
                  width={158}
                  tick={{ fill: '#1E293B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<MarketTooltip unit="%" />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} iconType="square" />
                {showIslamabad && (
                  <Bar
                    dataKey="islamabad"
                    name="Islamabad & Rawalpindi"
                    fill="#007799"
                    radius={[0, 4, 4, 0]}
                    barSize={cityFocus === 'both' ? 12 : 20}
                  />
                )}
                {showLahore && (
                  <Bar
                    dataKey="lahore"
                    name="Lahore"
                    fill="#1A2B4C"
                    radius={[0, 4, 4, 0]}
                    barSize={cityFocus === 'both' ? 12 : 20}
                  />
                )}
              </BarChart>
            ) : (
              <BarChart
                data={REGIONAL_MARKET_INSIGHTS.hardwareTiers}
                margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="tier"
                  tick={{ fill: '#1E293B', fontSize: 11 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 50]}
                  unit="%"
                  tick={{ fill: '#475569', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<MarketTooltip unit="%" />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} iconType="square" />
                {showIslamabad && (
                  <Bar
                    dataKey="islamabad"
                    name="Islamabad Share (%)"
                    fill="#007799"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={42}
                  />
                )}
                {showLahore && (
                  <Bar
                    dataKey="lahore"
                    name="Lahore Share (%)"
                    fill="#1A2B4C"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={42}
                  />
                )}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Optional Accessible Tabular Fallback */}
        {showDataTable && (
          <div className="mt-5 pt-4 border-t border-slate-200 overflow-x-auto">
            {activeView === 'trend' && (
              <table className="w-full min-w-[540px] text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="py-2 pr-3">Month</th>
                    <th className="py-2 px-3 text-right">Islamabad Index</th>
                    <th className="py-2 px-3 text-right">Lahore Index</th>
                    <th className="py-2 px-3 text-right">Punjab Corridor</th>
                    <th className="py-2 pl-3">Primary Market Driver</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {REGIONAL_MARKET_INSIGHTS.monthlyTrend.map((row) => (
                    <tr key={row.month} className="hover:bg-slate-50">
                      <td className="py-2 pr-3 font-medium text-[#1A2B4C]">{row.month}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{row.islamabad}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{row.lahore}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{row.punjabCorridor}</td>
                      <td className="py-2 pl-3 text-slate-600">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {activeView === 'sectors' && (
              <table className="w-full min-w-[540px] text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="py-2 pr-3">Buyer Vertical</th>
                    <th className="py-2 px-3 text-right">Islamabad (%)</th>
                    <th className="py-2 px-3 text-right">Lahore (%)</th>
                    <th className="py-2 pl-3">Key Procurement Driver</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {REGIONAL_MARKET_INSIGHTS.sectorDemand.map((row) => (
                    <tr key={row.sector} className="hover:bg-slate-50">
                      <td className="py-2 pr-3 font-medium text-[#1A2B4C]">{row.sector}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{row.islamabad}%</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{row.lahore}%</td>
                      <td className="py-2 pl-3 text-slate-600">{row.driver}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {activeView === 'hardware' && (
              <table className="w-full min-w-[540px] text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="py-2 pr-3">Hardware Room Tier</th>
                    <th className="py-2 px-3 text-right">Islamabad (%)</th>
                    <th className="py-2 px-3 text-right">Lahore (%)</th>
                    <th className="py-2 px-3">Typical PKR Budget</th>
                    <th className="py-2 pl-3">Leading Certified Models</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {REGIONAL_MARKET_INSIGHTS.hardwareTiers.map((row) => (
                    <tr key={row.tier} className="hover:bg-slate-50">
                      <td className="py-2 pr-3 font-medium text-[#1A2B4C]">{row.tier}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{row.islamabad}%</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{row.lahore}%</td>
                      <td className="py-2 px-3 font-mono tabular-nums text-[#007799] font-medium">{row.budgetRange}</td>
                      <td className="py-2 pl-3 text-slate-600">{row.topModels}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Methodology Footnote & Optional Direct Regional Hub Navigation */}
        <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <p className="text-xs text-slate-500 leading-relaxed max-w-3xl">
            {REGIONAL_MARKET_INSIGHTS.sourceNote}
          </p>

          {showHubLinks && (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/video-conference-in-islamabad"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#1A2B4C] hover:bg-[#007799] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Islamabad Hub</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link
                to="/video-conference-in-lahore"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white hover:border-[#1A2B4C] text-[#1A2B4C] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Lahore Hub</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link
                to="/video-conference-in-punjab"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#007799] hover:text-[#1A2B4C] transition-colors whitespace-nowrap shrink-0 py-2"
              >
                <span>Punjab Corridor</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default MarketInsightsWidget;
