import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  MapPin,
  Phone,
  SlidersHorizontal,
  Monitor,
  ShieldCheck,
  Radio,
  Building2,
} from 'lucide-react';
import { AV_LIVE_OFFICES, CASE_STUDIES_CATALOG } from '../lib/silo-expansion-catalog';

/* -------------------------------------------------------------------------- */
/* 1. Room-Size Solution Selector (Huddle · Boardroom · Auditorium)           */
/* -------------------------------------------------------------------------- */
const ROOM_TIERS = {
  huddle: {
    label: 'Huddle Room (4–6 Seats)',
    dimensions: '10ft × 12ft · 4–6 Participants',
    cameraSpec: '120° Wide-Angle 4K Bar + Auto-Framing',
    audioSpec: '4.5m Built-in Beamforming Mic Array',
    displaySpec: '55"–65" 4K Commercial Display / Horion K6a',
    pkrRange: 'PKR 195,000 – 485,000',
    rentalOption: 'PKR 35,000 / Day Short-Term Rental',
    recommendedHardware: [
      { name: 'Poly Studio R30 / USB Bar', href: '/brands/poly' },
      { name: 'Logitech Rally Bar Mini', href: '/brands/logitech' },
      { name: 'Horion 65" 4K Interactive Panel', href: '/brands/horion' },
    ],
  },
  boardroom: {
    label: 'Executive Boardroom (8–18 Seats)',
    dimensions: '18ft × 26ft · 8–18 Participants',
    cameraSpec: 'Dual 4K 20MP Lenses or 12x Optical PTZ',
    audioSpec: 'Expansion Table Mic Pods / Ceiling Array + NoiseBlockAI',
    displaySpec: '75"–85" Samsung 4K UHD or Dual 75" Displays',
    pkrRange: 'PKR 640,000 – 1,650,000',
    rentalOption: 'PKR 55,000 – 110,000 / Day Rental',
    recommendedHardware: [
      { name: 'Poly Studio X50 / X52 + TC8', href: '/product/poly-studio-x50-tc8-special-offer-pakistan' },
      { name: 'Logitech Rally Bar Optical PTZ', href: '/product/logitech-rally-bar-pakistan' },
      { name: 'Cisco Room Kit Plus / EQ', href: '/brands/cisco' },
    ],
  },
  auditorium: {
    label: 'Auditorium & Townhall (25–150+ Seats)',
    dimensions: '35ft × 60ft+ · 25–150+ Delegates',
    cameraSpec: 'Dual/Triple Auto-Tracking 12x–20x Optical PTZ + SDI Switcher',
    audioSpec: 'Bosch CCS 1000D Delegate Mics + Line-Array DSP Mix-Minus',
    displaySpec: 'P2.6 Fine-Pitch SMD LED Video Wall or 4K Laser Projection',
    pkrRange: 'PKR 1,650,000 – 4,800,000+',
    rentalOption: 'PKR 165,000 – 350,000 / Day Turnkey',
    recommendedHardware: [
      { name: 'Polycom RealPresence Group 500', href: '/product/polycom-realpresence-group-500-pakistan' },
      { name: 'Poly Studio X72 Dual-4K', href: '/product/poly-studio-x72-pakistan' },
      { name: 'SMD LED Video Walls (P2.6)', href: '/smd-led-screen-wall-rental-pakistan' },
    ],
  },
} as const;

export function RoomSizeSelectorWidget() {
  const [tierKey, setTierKey] = useState<keyof typeof ROOM_TIERS>('boardroom');
  const tier = ROOM_TIERS[tierKey];

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 lg:pt-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#00B4D8] mb-1">Interactive Room-Size Hardware Selector</p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1A2B4C] tracking-tight">
              Match Your Room Dimensions to Certified Hardware &amp; PKR Budget
            </h2>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit" role="tablist" aria-label="Room size tiers">
            {(Object.keys(ROOM_TIERS) as Array<keyof typeof ROOM_TIERS>).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tierKey === key}
                onClick={() => setTierKey(key)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tierKey === key
                    ? 'bg-[#1A2B4C] text-white'
                    : 'text-slate-600 hover:text-[#1A2B4C]'
                }`}
              >
                {ROOM_TIERS[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-xs text-slate-500 mb-1">Room Footprint &amp; Seating</div>
              <div className="font-semibold text-[#1A2B4C]">{tier.dimensions}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-xs text-slate-500 mb-1">Optics &amp; Camera Tracking</div>
              <div className="font-semibold text-[#1A2B4C]">{tier.cameraSpec}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-xs text-slate-500 mb-1">Acoustic &amp; Microphone Pickup</div>
              <div className="font-semibold text-[#1A2B4C]">{tier.audioSpec}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-xs text-slate-500 mb-1">Display &amp; Presentation Canvas</div>
              <div className="font-semibold text-[#1A2B4C]">{tier.displaySpec}</div>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[#1A2B4C] text-white flex flex-col justify-between gap-4">
            <div>
              <div className="text-xs text-slate-300 mb-1">Turnkey Purchase Estimate</div>
              <div className="text-xl font-bold tabular-nums text-white">{tier.pkrRange}</div>
              <div className="text-xs text-[#38BDF8] mt-1 tabular-nums">Short-term option: {tier.rentalOption}</div>
              <div className="mt-4 pt-3 border-t border-white/15 space-y-1.5">
                <div className="text-xs text-slate-300">Recommended Verified Hardware:</div>
                {tier.recommendedHardware.map((hw) => (
                  <Link
                    key={hw.href}
                    to={hw.href}
                    className="flex items-center justify-between text-xs font-medium text-white hover:text-[#38BDF8] transition-colors py-0.5"
                  >
                    <span>{hw.name}</span>
                    <ArrowRight size={13} />
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/room-designer"
                className="flex-1 bg-[#F26522] hover:bg-[#d95314] text-white text-xs font-semibold px-4 py-2.5 rounded-lg text-center transition-colors whitespace-nowrap"
              >
                Open 3D Room Designer
              </Link>
              <Link
                to="/video-conference-equipment-rental"
                className="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-3.5 py-2.5 rounded-lg text-center transition-colors whitespace-nowrap"
              >
                Rent Instead
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. SMD LED Pixel Pitch & PKR/Sq.Ft Calculator (P2.6 vs P3.9)               */
/* -------------------------------------------------------------------------- */
const SMD_PITCH_PRESETS = {
  'p26-indoor': {
    label: 'P2.6 Indoor Fine-Pitch',
    pitchMm: 2.6,
    rateLow: 500,
    rateHigh: 650,
    pixelsPerFt: 117,
    nits: '1,000 Nits · 3840Hz Broadcast',
    useCase: 'Hotel ballrooms, curved plenary stages, TV & hybrid broadcasts',
  },
  'p39-indoor': {
    label: 'P3.9 Indoor Standard',
    pitchMm: 3.9,
    rateLow: 380,
    rateHigh: 480,
    pixelsPerFt: 78,
    nits: '1,200 Nits · 3840Hz Zero-Flicker',
    useCase: 'Expo booths, large corporate halls, gala dinners',
  },
  'p39-outdoor': {
    label: 'P3.9 Outdoor IP65 Daylight',
    pitchMm: 3.9,
    rateLow: 450,
    rateHigh: 600,
    pixelsPerFt: 78,
    nits: '5,000 Nits · IP65 Weatherproof',
    useCase: 'Outdoor concerts, stadium fan zones, daylight product launches',
  },
} as const;

export function SmdLedPixelPitchCalculator() {
  const [pitchKey, setPitchKey] = useState<keyof typeof SMD_PITCH_PRESETS>('p26-indoor');
  const [widthFt, setWidthFt] = useState(20);
  const [heightFt, setHeightFt] = useState(10);
  const [days, setDays] = useState(1);

  const preset = SMD_PITCH_PRESETS[pitchKey];
  const areaSqFt = widthFt * heightFt;
  const resW = Math.round(widthFt * preset.pixelsPerFt);
  const resH = Math.round(heightFt * preset.pixelsPerFt);
  const minViewMeters = preset.pitchMm.toFixed(1);
  const minViewFeet = Math.round(preset.pitchMm * 3.28);
  const multiDayFactor = days === 1 ? 1 : 1 + (days - 1) * 0.65;
  const estLow = Math.max(85000, Math.round((areaSqFt * preset.rateLow * multiDayFactor) / 5000) * 5000);
  const estHigh = Math.max(115000, Math.round((areaSqFt * preset.rateHigh * multiDayFactor) / 5000) * 5000);

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 lg:pt-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#00B4D8] mb-1">Interactive Viewing-Distance &amp; PKR Rate Estimator</p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1A2B4C] tracking-tight">
              SMD LED Pixel Pitch &amp; Rental Cost Calculator (P2.6 vs. P3.9)
            </h2>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {(Object.keys(SMD_PITCH_PRESETS) as Array<keyof typeof SMD_PITCH_PRESETS>).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setPitchKey(k)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  pitchKey === k ? 'bg-[#1A2B4C] text-white' : 'text-slate-600 hover:text-[#1A2B4C]'
                }`}
              >
                {SMD_PITCH_PRESETS[k].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-stretch">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <div className="flex justify-between text-xs font-semibold text-[#1A2B4C] mb-1.5">
                <label htmlFor="smd-width">Wall Width</label>
                <span className="tabular-nums">{widthFt} ft</span>
              </div>
              <input
                id="smd-width"
                type="range"
                min={8}
                max={60}
                step={2}
                value={widthFt}
                onChange={(e) => setWidthFt(Number(e.target.value))}
                className="w-full accent-[#00B4D8] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#1A2B4C] mb-1.5">
                <label htmlFor="smd-height">Wall Height</label>
                <span className="tabular-nums">{heightFt} ft</span>
              </div>
              <input
                id="smd-height"
                type="range"
                min={6}
                max={20}
                step={2}
                value={heightFt}
                onChange={(e) => setHeightFt(Number(e.target.value))}
                className="w-full accent-[#00B4D8] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#1A2B4C] mb-1.5">
                <label htmlFor="smd-days">Event Duration (35% Multi-Day Discount Applied)</label>
                <span className="tabular-nums">{days} {days === 1 ? 'Day' : 'Days'}</span>
              </div>
              <input
                id="smd-days"
                type="range"
                min={1}
                max={5}
                step={1}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full accent-[#00B4D8] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">Total LED Area</div>
                <div className="text-lg font-bold text-[#1A2B4C] tabular-nums">{areaSqFt} sq.ft</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">Native Resolution</div>
                <div className="text-lg font-bold text-[#1A2B4C] tabular-nums">{resW} × {resH} px</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-1">
                <div className="text-xs text-slate-500">Min. Viewing Distance</div>
                <div className="text-lg font-bold text-[#1A2B4C] tabular-nums">{minViewMeters}m ({minViewFeet} ft)</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-5 rounded-xl bg-[#1A2B4C] text-white flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-[#38BDF8] font-medium">
                <Monitor size={14} />
                <span>{preset.nits}</span>
              </div>
              <div className="text-xs text-slate-300">Estimated Turnkey Rental ({days} {days === 1 ? 'Day' : 'Days'})</div>
              <div className="text-2xl sm:text-3xl font-bold tabular-nums text-white">
                PKR {estLow.toLocaleString()} – {estHigh.toLocaleString()}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Includes {areaSqFt} sq.ft of {preset.label} cabinets, Novastar 4K processor, structural truss support, load-in cabling, and an on-site LED engineer. Ideal for: {preset.useCase}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link
                to="/event-quote"
                className="flex-1 bg-[#F26522] hover:bg-[#d95314] text-white text-xs font-semibold px-4 py-2.5 rounded-lg text-center transition-colors whitespace-nowrap"
              >
                Lock This SMD Rate (PKR BoQ)
              </Link>
              <Link
                to="/guides/smd-led-wall-rental-cost-pakistan"
                className="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-3.5 py-2.5 rounded-lg text-center transition-colors whitespace-nowrap"
              >
                Full Cost Guide
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Embedded AV Equipment Rental Configurator (on /av-equipment-rental)     */
/* -------------------------------------------------------------------------- */
const RENTAL_MODULES = [
  { id: 'smd', label: '20ft × 10ft P2.6 Indoor SMD LED Wall + Novastar', low: 135000, high: 195000 },
  { id: 'sound', label: 'Line-Array PA Sound System + 6 Wireless Mics', low: 95000, high: 165000 },
  { id: 'lighting', label: '24× Intelligent DMX Stage Lighting + Truss', low: 75000, high: 135000 },
  { id: 'vc', label: 'Poly Studio X50 / Logitech Rally Bar VC Bridge', low: 45000, high: 85000 },
  { id: 'hologram', label: '3D Hologram Product Reveal Stage Pod', low: 120000, high: 220000 },
  { id: 'stream', label: '3-Cam 4K SDI Live Streaming + Bonded Failover', low: 145000, high: 240000 },
];

export function AvRentalConfiguratorWidget() {
  const [selected, setSelected] = useState<string[]>(['smd', 'sound']);
  const [days, setDays] = useState(1);

  const toggleItem = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const factor = days === 1 ? 1 : 1 + (days - 1) * 0.65;
  const totalLow = Math.round(
    RENTAL_MODULES.filter((m) => selected.includes(m.id)).reduce((acc, m) => acc + m.low, 0) * factor
  );
  const totalHigh = Math.round(
    RENTAL_MODULES.filter((m) => selected.includes(m.id)).reduce((acc, m) => acc + m.high, 0) * factor
  );

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 lg:pt-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#00B4D8] mb-1">Interactive Turnkey AV Rental Configurator</p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1A2B4C] tracking-tight">
              Build Your Custom Event AV Rental Bundle (PKR)
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1A2B4C]">
            <SlidersHorizontal size={14} className="text-[#00B4D8]" />
            <span>Duration:</span>
            {[1, 2, 3].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  days === d ? 'bg-[#1A2B4C] text-white' : 'bg-slate-100 text-slate-600 hover:text-[#1A2B4C]'
                }`}
              >
                {d} {d === 1 ? 'Day' : 'Days'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {RENTAL_MODULES.map((mod) => {
              const active = selected.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => toggleItem(mod.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                    active ? 'border-[#00B4D8] bg-[#00B4D8]/5' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                      active ? 'bg-[#00B4D8] border-[#00B4D8] text-white' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {active && <Check size={13} />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1A2B4C] leading-snug">{mod.label}</div>
                    <div className="text-xs text-slate-500 mt-1 tabular-nums">
                      PKR {mod.low.toLocaleString()} – {mod.high.toLocaleString()} / Day
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-4 p-5 rounded-xl bg-[#1A2B4C] text-white flex flex-col justify-between gap-4">
            <div>
              <div className="text-xs text-slate-300">Selected Fleet Modules: {selected.length}</div>
              <div className="text-2xl font-bold tabular-nums mt-2">
                {selected.length > 0
                  ? `PKR ${totalLow.toLocaleString()} – ${totalHigh.toLocaleString()}`
                  : 'Select at least 1 module'}
              </div>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                All AV Live bundles include local transport, rigging, sound/video calibration, and standby engineers in Lahore, Karachi, and Islamabad.
              </p>
            </div>
            <div className="space-y-2">
              <Link
                to="/event-quote"
                className="block w-full bg-[#F26522] hover:bg-[#d95314] text-white text-xs font-semibold px-4 py-2.5 rounded-lg text-center transition-colors"
              >
                Get Formal GST Quote in 24 Hours
              </Link>
              <a
                href="tel:+923214256263"
                className="flex items-center justify-center gap-2 w-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors"
              >
                <Phone size={13} /> 0321 425 6263 · 0339 0000 921
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. SECP Hybrid AGM Readiness Checklist                                     */
/* -------------------------------------------------------------------------- */
const SECP_CHECKLIST_ITEMS = [
  {
    id: 'notice',
    title: 'SECP 21-Day Statutory Notice & Shareholder Access Credentials',
    detail: 'Verified Zoom/Webex registration gate synced with CDC/THK share registrar list.',
  },
  {
    id: 'internet',
    title: 'Dual-ISP Fiber + Bonded 4G/5G Failover Internet Uplink',
    detail: 'Hardware bonding eliminates hotel Wi-Fi drops during Chairman address and resolutions.',
  },
  {
    id: 'audio',
    title: 'Zero-Echo Mix-Minus Two-Way Shareholder Q&A Audio Matrix',
    detail: 'Remote shareholders speak live with the Board table without ballroom speaker echo.',
  },
  {
    id: 'recording',
    title: 'Dual SDI Local ProRes/MP4 Master Recording + UPS Power Backup',
    detail: 'Continuous online UPS keeps cameras, switchers, and encoders live through generator handoffs.',
  },
  {
    id: 'rehearsal',
    title: 'T-2 Hour Technical Rehearsal & Financial Deck PiP Verification',
    detail: 'Board slide transitions, e-voting poll overlays, and standby engineer sign-off completed.',
  },
];

export function SecpAgmChecklistWidget() {
  const [checkedIds, setCheckedIds] = useState<string[]>(['notice', 'internet', 'audio']);

  const toggle = (id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const pct = Math.round((checkedIds.length / SECP_CHECKLIST_ITEMS.length) * 100);

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 lg:pt-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#00B4D8] mb-1">Interactive Corporate Secretary Tool</p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1A2B4C] tracking-tight">
              SECP Hybrid AGM Broadcast Compliance Checklist
            </h2>
          </div>
          <div className="text-sm font-bold text-[#1A2B4C] tabular-nums">
            Readiness: {checkedIds.length}/{SECP_CHECKLIST_ITEMS.length} ({pct}%)
          </div>
        </div>

        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-4 mb-5">
          <div
            className="h-full bg-[#00B4D8] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SECP_CHECKLIST_ITEMS.map((item) => {
            const done = checkedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggle(item.id)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                  done ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                    done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                  }`}
                >
                  {done && <Check size={13} />}
                </span>
                <div>
                  <div className="text-sm font-semibold text-[#1A2B4C]">{item.title}</div>
                  <div className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Clean Interactive SVG Technical Signal-Flow & Architecture Diagrams     */
/* -------------------------------------------------------------------------- */
interface DiagramNode {
  id: string;
  label: string;
  sublabel: string;
  spec: string;
}

const DIAGRAM_CONFIGS: Record<
  'cisco' | 'hybrid-broadcast' | 'live-surgery',
  { kicker: string; heading: string; nodes: DiagramNode[] }
> = {
  cisco: {
    kicker: 'Enterprise Cisco Webex Room Architecture',
    heading: 'Cisco Room Kit Pro / EQ Boardroom Signal & Network Topology',
    nodes: [
      { id: 'cam', label: 'Quad / PTZ 4K Camera', sublabel: 'SpeakerTrack 60 / Quad Cam', spec: 'Dual/Quad 5K optical framing automatically tracks active boardroom speakers up to 10m.' },
      { id: 'codec', label: 'Cisco Codec Pro / EQ', sublabel: 'RoomOS · Native MTR / Webex', spec: 'Hardware H.265/SIP/H.323 encryption with triple-screen HDMI outputs and dual-VLAN QoS isolation.' },
      { id: 'audio', label: 'Bosch / Cisco Ceiling Mic', sublabel: 'PoE+ Dante / AES67 DSP', spec: 'Zero-table-clutter directional audio capture with acoustic echo cancellation and 15-min SLA.' },
      { id: 'ctrl', label: 'Cisco Room Navigator', sublabel: 'PoE Touch Control + Displays', spec: 'One-touch Webex, Microsoft Teams Rooms, and Zoom interop on dual 75"–85" 4K displays.' },
    ],
  },
  'hybrid-broadcast': {
    kicker: 'End-to-End Hybrid Broadcast Signal Chain',
    heading: 'ATEM / vMix / NDI + Zoom & Microsoft Teams Live Production Flow',
    nodes: [
      { id: 'stage', label: '4K SDI Cameras & Stage', sublabel: '3–4 Cameras + P2.6 SMD Wall', spec: 'Synchronized 1080p60/4K SDI cameras paired with 3840Hz zero-flicker P2.6 SMD backdrops and slides.' },
      { id: 'switch', label: 'ATEM / vMix / NDI Desk', sublabel: 'Graphics, PiP & ISO Record', spec: 'Real-time hardware switching, speaker lower-thirds, countdown timers, and local ProRes backup.' },
      { id: 'audio', label: 'Mix-Minus Audio Matrix', sublabel: 'Digital FOH + Remote Return', spec: 'Isolates remote Zoom/Teams keynotes from ballroom PA loudspeakers for 100% echo-free Q&A.' },
      { id: 'uplink', label: 'Dual-ISP Bonded Uplink', sublabel: 'Fiber + 4G/5G Failover', spec: 'Simultaneous encrypted RTMPS/SRT streaming to Zoom Events, Teams, YouTube, and branded portals.' },
    ],
  },
  'live-surgery': {
    kicker: 'Ultra-Low-Latency Clinical Broadcast Topology',
    heading: 'Hospital Operating Theater to Auditorium 4K Medical Routing',
    nodes: [
      { id: 'ot', label: 'Clinical Endoscope / Tower', sublabel: '12G-SDI / DVI Clean Tap', spec: 'Direct lossless capture from Karl Storz, Olympus, Stryker, or Zeiss scopes plus overhead 4K PTZ.' },
      { id: 'sterile', label: 'Non-Sterile SRT Encoder', sublabel: 'AES-256 · Sub-Second Latency', spec: 'Hardware encoding staged outside sterile zone over isolated medical cabling + sterile surgeon mic.' },
      { id: 'link', label: 'Dedicated Fiber + 5G Bond', sublabel: 'Point-to-Point Redundancy', spec: 'Sub-800ms encrypted transport from hospital OT to hotel auditorium with automatic failover.' },
      { id: 'hall', label: 'Congress Hall & Panel Q&A', sublabel: 'P2.6 SMD + Two-Way Audio', spec: 'Crisp clinical detail on high-contrast P2.6 SMD wall with real-time moderator-to-surgeon dialogue.' },
    ],
  },
};

export function TechnicalSignalDiagram({
  variant,
  compact = false,
}: {
  variant: 'cisco' | 'hybrid-broadcast' | 'live-surgery';
  compact?: boolean;
}) {
  const cfg = DIAGRAM_CONFIGS[variant];
  const [activeId, setActiveId] = useState(cfg.nodes[0].id);
  const activeNode = cfg.nodes.find((n) => n.id === activeId) || cfg.nodes[0];

  return (
    <div className={compact ? 'bg-white rounded-2xl border border-slate-200 p-5 sm:p-6' : 'max-w-7xl mx-auto px-3 sm:px-6 pt-6 lg:pt-8'}>
      <div className={compact ? '' : 'bg-white rounded-2xl border border-slate-200 p-5 sm:p-7'}>
        <div className="mb-4">
          <p className="text-xs font-semibold text-[#00B4D8] mb-1">{cfg.kicker}</p>
          <h2 className="text-lg sm:text-xl font-bold text-[#1A2B4C] tracking-tight">{cfg.heading}</h2>
        </div>

        <div className="overflow-x-auto pb-2">
          <svg
            viewBox="0 0 880 120"
            className="w-full min-w-[640px] h-auto"
            role="img"
            aria-label={cfg.heading}
          >
            {cfg.nodes.map((node, idx) => {
              const x = 10 + idx * 220;
              const isSelected = node.id === activeId;
              return (
                <g
                  key={node.id}
                  onClick={() => setActiveId(node.id)}
                  className="cursor-pointer"
                >
                  {idx < cfg.nodes.length - 1 && (
                    <g>
                      <line
                        x1={x + 190}
                        y1={60}
                        x2={x + 220}
                        y2={60}
                        stroke="#00B4D8"
                        strokeWidth="2.5"
                      />
                      <polygon
                        points={`${x + 214},54 ${x + 222},60 ${x + 214},66`}
                        fill="#00B4D8"
                      />
                    </g>
                  )}
                  <rect
                    x={x}
                    y={16}
                    width={190}
                    height={88}
                    rx={12}
                    fill={isSelected ? '#1A2B4C' : '#F8FAFC'}
                    stroke={isSelected ? '#00B4D8' : '#CBD5E1'}
                    strokeWidth={isSelected ? 2 : 1.25}
                  />
                  <text
                    x={x + 14}
                    y={44}
                    fill={isSelected ? '#38BDF8' : '#0284C7'}
                    fontSize="10"
                    fontWeight="700"
                  >
                    {`0${idx + 1}. STAGE`}
                  </text>
                  <text
                    x={x + 14}
                    y={66}
                    fill={isSelected ? '#FFFFFF' : '#1A2B4C'}
                    fontSize="13"
                    fontWeight="700"
                  >
                    {node.label}
                  </text>
                  <text
                    x={x + 14}
                    y={86}
                    fill={isSelected ? '#CBD5E1' : '#64748B'}
                    fontSize="10.5"
                    fontWeight="500"
                  >
                    {node.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Radio size={16} className="text-[#00B4D8] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              <span className="font-bold text-[#1A2B4C]">{activeNode.label}:</span> {activeNode.spec}
            </div>
          </div>
          <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">Click any stage above to inspect</span>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Bidirectional Buy-vs-Rent Strip (For Hardware & Brand Hubs)             */
/* -------------------------------------------------------------------------- */
export function BuyVsRentStrip({ brandOrProductName }: { brandOrProductName: string }) {
  return (
    <div className="my-5 p-4 sm:p-5 rounded-xl bg-slate-900 text-white border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-[#38BDF8]">Short-Term Summit or Permanent Installation?</p>
        <p className="text-sm sm:text-base font-bold text-white">
          Need {brandOrProductName} for a 3-day summit, AGM, or board meeting? Rent it with an onsite AV Live engineer.
        </p>
        <p className="text-xs text-slate-300">
          Compare daily/weekly rental kits in Lahore, Karachi &amp; Islamabad against full permanent PKR hardware pricing.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <Link
          to="/video-conference-equipment-rental"
          className="bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap"
        >
          Rent With Onsite Engineer
        </Link>
        <Link
          to="/blog/video-conferencing-solutions-pakistan-2026-buyers-guide"
          className="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap"
        >
          2026 PKR Price Guide
        </Link>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Brand-Specific Engineering Enrichment (Poly, Cisco, Logitech, Horion)   */
/* -------------------------------------------------------------------------- */
export function BrandEngineeringEnrichment({ brandSlug }: { brandSlug: string }) {
  const normalized = brandSlug.toLowerCase();

  if (normalized === 'poly') {
    return (
      <div className="mb-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#00B4D8]">HP Poly Pakistan Procurement Matrix</p>
            <h2 className="text-lg font-bold text-[#1A2B4C]">Poly Studio X52, X72 &amp; G7500 PKR Ranges &amp; Specs</h2>
          </div>
          <Link to="/compare/poly-vs-logitech-pakistan" className="text-xs font-semibold text-[#00B4D8] hover:underline whitespace-nowrap">
            Compare Poly vs. Logitech →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2 pr-3">HP Poly Model</th>
                <th className="py-2 px-3">Room Capacity</th>
                <th className="py-2 px-3">Camera &amp; Audio Architecture</th>
                <th className="py-2 pl-3 text-right">Reference PKR Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Poly Studio X50 + TC8 Bundle</td>
                <td className="py-2.5 px-3 text-slate-600">6–12 Pax Medium</td>
                <td className="py-2.5 px-3 text-slate-600">4K UltraHD · Poly DirectorAI · 8" PoE Touch</td>
                <td className="py-2.5 pl-3 text-right font-bold text-[#1A2B4C]">PKR 399,000</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Poly Studio X52 All-in-One</td>
                <td className="py-2.5 px-3 text-slate-600">8–14 Pax Boardroom</td>
                <td className="py-2.5 px-3 text-slate-600">20MP 4K · 95° FOV · Acoustic Fence + NoiseBlockAI</td>
                <td className="py-2.5 pl-3 text-right font-bold text-[#1A2B4C]">PKR 680,000 – 795,000</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Poly Studio X70 / X72</td>
                <td className="py-2.5 px-3 text-slate-600">16–28 Pax Large Room</td>
                <td className="py-2.5 px-3 text-slate-600">Dual 20MP 4K Lenses (70° + 120°) · Two-Way Stereo</td>
                <td className="py-2.5 pl-3 text-right font-bold text-[#1A2B4C]">PKR 1,150,000 – 1,490,000</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Poly G7500 Modular Codec</td>
                <td className="py-2.5 px-3 text-slate-600">20–50 Pax Auditorium</td>
                <td className="py-2.5 px-3 text-slate-600">4K Modular Codec · IP Mics · H.323/SIP + Teams/Zoom</td>
                <td className="py-2.5 pl-3 text-right font-bold text-[#1A2B4C]">PKR 1,350,000 – 2,250,000</td>
              </tr>
            </tbody>
          </table>
        </div>
        <BuyVsRentStrip brandOrProductName="HP Poly Studio or Group 500" />
      </div>
    );
  }

  if (normalized === 'cisco') {
    return (
      <div className="mb-5 space-y-4">
        <TechnicalSignalDiagram variant="cisco" compact />
        <BuyVsRentStrip brandOrProductName="Cisco Webex Room Kit Pro / EQ" />
      </div>
    );
  }

  if (normalized === 'logitech') {
    return (
      <div className="mb-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#00B4D8]">Procurement Side-by-Side Comparison</p>
            <h2 className="text-lg font-bold text-[#1A2B4C]">Logitech Rally Bar vs. Poly Studio X52 vs. Yealink MeetingBar</h2>
          </div>
          <Link to="/compare/poly-vs-logitech-pakistan" className="text-xs font-semibold text-[#00B4D8] hover:underline whitespace-nowrap">
            Full Poly vs. Logitech Benchmark →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2 pr-3">Evaluation Criteria</th>
                <th className="py-2 px-3">Logitech Rally Bar</th>
                <th className="py-2 px-3">HP Poly Studio X52</th>
                <th className="py-2 pl-3">Yealink A30 / A40</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Optical Zoom</td>
                <td className="py-2.5 px-3 font-semibold text-[#1A2B4C]">5× Optical / 15× HD Motorized PTZ</td>
                <td className="py-2.5 px-3 text-slate-600">5× Digital (20MP Sensor)</td>
                <td className="py-2.5 pl-3 text-slate-600">Digital ePTZ / Dual Lens</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Expansion Microphones</td>
                <td className="py-2.5 px-3 text-slate-600">Up to 4 Rally Mic Pods (Daisy-Chain)</td>
                <td className="py-2.5 px-3 text-slate-600">1–2 Poly IP / Expansion Mics</td>
                <td className="py-2.5 pl-3 text-slate-600">Wireless VCM36-W / VCM35</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Pakistan Reference PKR</td>
                <td className="py-2.5 px-3 font-bold text-[#1A2B4C]">PKR 845,000 – 960,000</td>
                <td className="py-2.5 px-3 font-bold text-[#1A2B4C]">PKR 680,000 – 795,000</td>
                <td className="py-2.5 pl-3 font-bold text-[#1A2B4C]">PKR 590,000 – 740,000</td>
              </tr>
            </tbody>
          </table>
        </div>
        <BuyVsRentStrip brandOrProductName="Logitech Rally Bar or Rally Plus" />
      </div>
    );
  }

  if (normalized === 'horion') {
    return (
      <div className="mb-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="pb-3 border-b border-slate-200">
          <p className="text-xs font-semibold text-[#00B4D8]">Transparent Pakistan Corporate Pricing &amp; Tax Breakdown</p>
          <h2 className="text-lg font-bold text-[#1A2B4C]">Horion K6a 65&quot; &amp; 75&quot; 4K Interactive Flat Panels — PKR + GST/WHT Guide</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2 pr-3">Horion IFP Configuration</th>
                <th className="py-2 px-3">Core Spec (Camera, Touch &amp; OS)</th>
                <th className="py-2 px-3">Tax &amp; Procurement Terms</th>
                <th className="py-2 pl-3 text-right">Reference PKR Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Horion K6a 65&quot; 4K Interactive Display</td>
                <td className="py-2.5 px-3 text-slate-600">4K Zero-Bonding · 20-Point IR Touch · Android + OPS Slot</td>
                <td className="py-2.5 px-3 text-slate-600">Excl. 18% FBR GST · WHT Exempt Certificate</td>
                <td className="py-2.5 pl-3 text-right font-bold text-[#1A2B4C]">PKR 485,000 – 590,000</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Horion K6a 75&quot; 4K + Mobile Trolley</td>
                <td className="py-2.5 px-3 text-slate-600">75&quot; Anti-Glare UHD · 48MP Camera Option · Wireless BYOD</td>
                <td className="py-2.5 px-3 text-slate-600">FBR GST Invoice + Wall Mount or Wheeled Stand</td>
                <td className="py-2.5 pl-3 text-right font-bold text-[#1A2B4C]">PKR 695,000 – 845,000</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-semibold text-[#1A2B4C]">Horion 86&quot; Executive Boardroom Bundle</td>
                <td className="py-2.5 px-3 text-slate-600">86&quot; 4K IFP + Intel i7 OPS PC + Poly/Logitech Bar Mount</td>
                <td className="py-2.5 px-3 text-slate-600">Turnkey Installation &amp; 1-Year Local Warranty</td>
                <td className="py-2.5 pl-3 text-right font-bold text-[#1A2B4C]">PKR 980,000 – 1,290,000</td>
              </tr>
            </tbody>
          </table>
        </div>
        <BuyVsRentStrip brandOrProductName="Horion 65&quot; or 75&quot; Interactive Smart Board" />
      </div>
    );
  }

  return <BuyVsRentStrip brandOrProductName={`${brandSlug.toUpperCase()} AV Hardware`} />;
}

/* -------------------------------------------------------------------------- */
/* 8. City Hub Local Office NAP, Top 3 Pillars & 2 Embedded Case Studies      */
/* -------------------------------------------------------------------------- */
export function CityLocalProofBlock({ city }: { city: 'Lahore' | 'Karachi' | 'Islamabad' }) {
  const office = AV_LIVE_OFFICES.find((o) => o.city === city) || AV_LIVE_OFFICES[0];
  const cityCases = CASE_STUDIES_CATALOG.filter((c) => c.city === city);
  const embeddedCases =
    cityCases.length >= 2
      ? cityCases.slice(0, 2)
      : [...cityCases, ...CASE_STUDIES_CATALOG.filter((c) => c.city !== city)].slice(0, 2);

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 lg:pt-8 space-y-6">
      {/* Verified Local Office NAP & Top 3 Commercial Pillars */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00B4D8]">
            <Building2 size={15} />
            <span>Verified Local Office &amp; Engineering Dispatch — {office.city}</span>
          </div>
          <h2 className="text-xl font-bold text-[#1A2B4C]">{office.name}</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            <strong className="text-[#1A2B4C]">Address:</strong> {office.streetAddress}, {office.addressLocality}, {office.addressRegion} {office.postalCode}, Pakistan
          </p>
          <p className="text-sm text-slate-600">
            <strong className="text-[#1A2B4C]">Direct Hotlines:</strong>{' '}
            <a href="tel:+923214256263" className="font-semibold text-[#00B4D8] hover:underline">0321 425 6263</a>
            {' · '}
            <a href="tel:+923390000921" className="font-semibold text-[#00B4D8] hover:underline">0339 0000 921</a>
          </p>
          <p className="text-xs text-slate-500">
            Active Venue Coverage: {office.venues.join(' · ')}
          </p>
        </div>

        <div className="lg:col-span-6 space-y-2.5">
          <div className="text-xs font-semibold text-slate-500">Top 3 Commercial Rental &amp; Event Pillars in {office.city}</div>
          <div className="grid grid-cols-1 gap-2">
            {[
              { title: 'SMD LED Screen Wall Rental (P2.6 / P3.9)', sub: 'Broadcast-grade 3840Hz LED stages & truss rigging', href: '/smd-led-screen-wall-rental-pakistan' },
              { title: 'AV & Conference Equipment Rental', sub: 'Line-array sound, DMX lighting & daily VC room kits', href: '/av-equipment-rental' },
              { title: 'Hybrid Event & SECP AGM Live Streaming', sub: 'Multi-camera 4K SDI broadcast & bonded internet', href: '/agm-shareholder-meeting-live-streaming' },
            ].map((p) => (
              <Link
                key={p.href}
                to={p.href}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-[#00B4D8] transition-colors flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-[#1A2B4C]">{p.title}</div>
                  <div className="text-xs text-slate-500">{p.sub}</div>
                </div>
                <ArrowRight size={15} className="text-[#00B4D8] shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* 2 Embedded Proof-of-Work Case Studies */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200 mb-5">
          <div>
            <p className="text-xs font-semibold text-[#00B4D8] mb-1">Verified Proof of Work</p>
            <h2 className="text-xl font-bold text-[#1A2B4C]">Featured {office.city} &amp; National Case Studies</h2>
          </div>
          <Link to="/case-studies" className="text-xs font-semibold text-[#00B4D8] hover:underline whitespace-nowrap">
            Explore All Case Studies →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {embeddedCases.map((cs) => (
            <Link
              key={cs.slug}
              to={`/case-studies/${cs.slug}`}
              className="group rounded-xl border border-slate-200 overflow-hidden hover:border-[#00B4D8] transition-colors flex flex-col bg-white"
            >
              <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                <img
                  src={cs.image}
                  alt={cs.imageAlt}
                  width={640}
                  height={360}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 mb-1.5">
                    {cs.city} · {cs.venue}
                  </div>
                  <h3 className="text-base font-bold text-[#1A2B4C] group-hover:text-[#00B4D8] transition-colors leading-snug">
                    {cs.shortTitle}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-2">
                    {cs.answerFirstSummary}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#1A2B4C]">
                  <span className="tabular-nums text-slate-600">{cs.headlineMetric}</span>
                  <span className="text-[#00B4D8] inline-flex items-center gap-1 shrink-0">
                    Read Study <ArrowRight size={13} />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Enterprise Client Proof Bar (1,000+ Events — World Bank, Meta, Nestlé)  */
/* -------------------------------------------------------------------------- */
export function EnterpriseClientProofBar() {
  const clients = [
    'World Bank Group',
    'Meta (Facebook)',
    'Nestlé Pakistan',
    'Lucky Core (ICI)',
    'USAID Pakistan',
    'Novo Nordisk',
    'Jazz & JazzCash',
    'Allied Bank',
  ];

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 lg:pt-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <ShieldCheck size={20} className="text-[#00B4D8] shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1A2B4C]">
                1,000+ Corporate Summits, Diplomatic Forums &amp; Product Launches Since 2011
              </h2>
              <p className="text-xs text-slate-500">
                Direct in-house AV inventory · Zero agency middleman markup · Verified FBR GST/NTN &amp; PPRA vendor
              </p>
            </div>
          </div>
          <Link
            to="/case-studies"
            className="text-xs font-semibold text-[#00B4D8] hover:underline whitespace-nowrap inline-flex items-center gap-1"
          >
            View Engineering Case Studies <ArrowRight size={13} />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
          {clients.map((name) => (
            <div
              key={name}
              className="py-2.5 px-3 rounded-lg bg-slate-50 border border-slate-200/80 text-center text-xs font-semibold text-[#1A2B4C]"
            >
              {name}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
