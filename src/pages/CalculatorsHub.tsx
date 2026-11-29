import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Calculator,
  Calendar,
  Download,
  FileSpreadsheet,
  MessageSquare,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/Breadcrumbs';
import {
  buildFallbackProductFromGmcMeta,
  getProductHref,
  resolveProductPricing,
} from '../lib/gmc-feed';
import { useCurrency } from '../contexts/CurrencyContext';

type ToolMode = 'budget' | 'bandwidth';
type BudgetScope = 'boardroom' | 'event';
type HardwareTier = 'value' | 'enterprise' | 'flagship';
type PlatformChoice = 'zoom' | 'teams' | 'webex' | 'meet';
type DisplayChoice = 'single-65' | 'single-75' | 'dual-75' | 'single-85' | 'horion-75';
type ResolutionChoice = '720p' | '1080p' | '4k';
type IspChoice = 'ptcl' | 'stormfiber' | 'nayatel' | 'transworld';

interface BomLineItem {
  category: string;
  item: string;
  spec: string;
  lowPkr: number;
  highPkr: number;
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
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

const ISP_GUIDANCE: Record<
  IspChoice,
  { name: string; fiberProfile: string; recommendedPlan: string; note: string }
> = {
  ptcl: {
    name: 'PTCL Corporate Fiber / Flash Fiber',
    fiberProfile: 'Nationwide footprint (Lahore, Karachi, Islamabad & regional cities)',
    recommendedPlan: 'PTCL Corporate CIR Dedicated Fiber (Symmetric Upload) or 100+ Mbps Flash Fiber',
    note: 'Request static IP and symmetrical upload SLA for executive boardrooms and hybrid hotel uplinks.',
  },
  stormfiber: {
    name: 'StormFiber Business FTTH',
    fiberProfile: 'Metro FTTH across Lahore, Karachi, Islamabad, Faisalabad & Multan',
    recommendedPlan: 'StormFiber Business 100–250 Mbps Dedicated VLAN',
    note: 'Place video conferencing appliances on an isolated PoE VLAN separate from office guest Wi-Fi.',
  },
  nayatel: {
    name: 'Nayatel Fiber (Islamabad / Rawalpindi / Faisalabad)',
    fiberProfile: 'Low-latency FTTH with direct peering for diplomatic & federal offices',
    recommendedPlan: 'Nayatel Business CIR / 100 Mbps Symmetric with Dual-Path Backup',
    note: 'Ideal jitter profile (<15ms) for Cisco Webex, Zoom Rooms, and SIP VoIP trunks.',
  },
  transworld: {
    name: 'Transworld Enterprise Fiber (TW1)',
    fiberProfile: 'Submarine cable direct international peering for multinational HQs',
    recommendedPlan: 'Transworld Dedicated Enterprise CIR (50–200 Mbps Symmetric)',
    note: 'Preferred for cross-border boardrooms connecting to EU, UK, UAE, and US offices.',
  },
};

const CALCULATOR_FAQS = [
  {
    q: 'How accurate are the PKR estimates in the AV Live Boardroom & Event Calculator?',
    a: 'All line items reflect current 2026 Pakistan market rates for authorized Poly, Cisco, Logitech, Samsung, and TCL hardware as well as AV Live’s own in-house P2.5 SMD LED, line-array sound, and broadcast fleet—accurate within ±12% prior to on-site survey.',
  },
  {
    q: 'Why does the Bandwidth Calculator add 30% QoS headroom on top of raw video bitrates?',
    a: 'Video conferencing and RTMP live streams suffer packet loss and frozen frames during bitrate spikes when links exceed 70% utilization. Reserving 30% headroom on a dedicated AV VLAN guarantees smooth 1080p/4K calls.',
  },
  {
    q: 'Can I share my generated PKR Bill of Materials (BoM) for official corporate procurement?',
    a: 'Yes. You can download your itemized BoM as a CSV spreadsheet for internal budgeting or send the pre-filled summary directly to our Lahore, Karachi, and Islamabad engineering desk for a stamped FBR GST/NTN quotation.',
  },
  {
    q: 'What upload speed do I need for a Zoom or Teams hybrid corporate event in Pakistan?',
    a: 'A single 1080p60 hybrid stream with two-way Zoom/Teams speakers requires 18–25 Mbps sustained upload; we strongly advise provisioning a 30–50 Mbps dedicated wired uplink plus a bonded 4G/5G failover modem.',
  },
];

export function CalculatorsHub() {
  const { formatPrice, formatExactPkr } = useCurrency();
  const [toolMode, setToolMode] = useState<ToolMode>('budget');
  const [budgetScope, setBudgetScope] = useState<BudgetScope>('boardroom');

  // Boardroom estimator state
  const [seats, setSeats] = useState<number>(12);
  const [platform, setPlatform] = useState<PlatformChoice>('teams');
  const [displayChoice, setDisplayChoice] = useState<DisplayChoice>('single-75');
  const [tier, setTier] = useState<HardwareTier>('enterprise');
  const [includeAcoustics, setIncludeAcoustics] = useState<boolean>(true);
  const [includeInstallation, setIncludeInstallation] = useState<boolean>(true);

  // Event estimator state
  const [guests, setGuests] = useState<number>(250);
  const [eventDays, setEventDays] = useState<number>(1);
  const [includeSmd, setIncludeSmd] = useState<boolean>(true);
  const [includeHybridStream, setIncludeHybridStream] = useState<boolean>(true);
  const [includeInterpretation, setIncludeInterpretation] = useState<boolean>(false);
  const [includeHologram, setIncludeHologram] = useState<boolean>(false);

  // Bandwidth calculator state
  const [concurrentRooms, setConcurrentRooms] = useState<number>(3);
  const [resolution, setResolution] = useState<ResolutionChoice>('1080p');
  const [screenShareActive, setScreenShareActive] = useState<boolean>(true);
  const [rtmpStreams, setRtmpStreams] = useState<number>(1);
  const [voipCalls, setVoipCalls] = useState<number>(10);
  const [ispChoice, setIspChoice] = useState<IspChoice>('stormfiber');

  // Boardroom BoM computation
  const boardroomCalculation = useMemo(() => {
    const lines: BomLineItem[] = [];

    // 1. Video conferencing codec/bar based on seats + tier
    let vcItem = 'Poly Studio X50 + TC8 Bundle';
    let vcSpec = 'All-in-One 4K Native Zoom/Teams Bar (6–12 Seats)';
    let vcLow = 399000;
    let vcHigh = 450000;
    const skuHints: string[] = [];

    if (seats <= 6) {
      if (tier === 'value') {
        vcItem = 'Poly Studio USB / Logitech Rally Bar Mini';
        vcSpec = '4K Huddle Video Bar + Beamforming Mics';
        vcLow = 285000;
        vcHigh = 420000;
        skuHints.push('logitech-rally-bar-mini-pakistan', 'poly-studio-usb-video-bar-pakistan');
      } else if (tier === 'enterprise') {
        vcItem = 'Poly Studio X50 + TC8 / Cisco Room Bar';
        vcSpec = 'Native Appliance Bar + PoE Touch Controller';
        vcLow = 399000;
        vcHigh = 680000;
        skuHints.push('poly-studio-x50-tc8-special-offer-pakistan', 'cisco-room-bar-pakistan');
      } else {
        vcItem = 'Cisco Room Bar Pro / Poly Studio X52';
        vcSpec = 'Dual-Lens 4K AI Framing + Touch Console';
        vcLow = 780000;
        vcHigh = 1050000;
        skuHints.push('poly-studio-x52-pakistan', 'cisco-room-bar-pro-pakistan');
      }
    } else if (seats <= 14) {
      if (tier === 'value') {
        vcItem = 'Poly Studio X50 + TC8 Promotional Bundle';
        vcSpec = '4K Mid-Room Appliance + 8" PoE Touch Panel';
        vcLow = 399000;
        vcHigh = 480000;
        skuHints.push('poly-studio-x50-tc8-special-offer-pakistan');
      } else if (tier === 'enterprise') {
        vcItem = 'HP Poly Studio X52 / Logitech Rally Bar + Tap IP';
        vcSpec = '20MP/15x Optical 4K + Expansion Mic Ready';
        vcLow = 760000;
        vcHigh = 1050000;
        skuHints.push('poly-studio-x52-pakistan', 'logitech-rally-bar-pakistan');
      } else {
        vcItem = 'Cisco Room Kit Plus / Cisco Room Bar Pro';
        vcSpec = '5K Quad Camera Speaker Track + Room Navigator';
        vcLow = 1450000;
        vcHigh = 2100000;
        skuHints.push('cisco-room-kit-plus-pakistan', 'cisco-room-bar-pro-pakistan');
      }
    } else {
      if (tier === 'value') {
        vcItem = 'Polycom RealPresence Group 500 + Expansion Mics';
        vcSpec = '12x Optical EagleEye IV + Dual Table Microphones';
        vcLow = 685000;
        vcHigh = 920000;
        skuHints.push('polycom-realpresence-group-500-pakistan', 'poly-g7500-pakistan');
      } else if (tier === 'enterprise') {
        vcItem = 'HP Poly Studio X72 / Poly G7500 + Ceiling Audio';
        vcSpec = 'Dual-Lens 4K Large Boardroom Appliance + DSP';
        vcLow = 1350000;
        vcHigh = 1850000;
        skuHints.push('poly-studio-x72-pakistan', 'poly-g7500-pakistan');
      } else {
        vcItem = 'Cisco Room Kit EQ / Cisco Webex Codec Pro';
        vcSpec = 'Flagship 5K Quad Camera + Triple Display + Dante DSP';
        vcLow = 2350000;
        vcHigh = 3450000;
        skuHints.push('cisco-room-kit-eq-pakistan', 'cisco-webex-codec-pro-pakistan');
      }
    }

    lines.push({
      category: 'Video Conferencing Core',
      item: vcItem,
      spec: `${vcSpec} (${platform.toUpperCase()} Ready)`,
      lowPkr: vcLow,
      highPkr: vcHigh,
    });

    // 2. Display system
    const displayMap: Record<DisplayChoice, { item: string; spec: string; low: number; high: number; sku: string }> = {
      'single-65': {
        item: '65" 4K Commercial LED Display (Samsung U8000F / TCL P6L)',
        spec: 'Single 4K60 Boardroom Screen + Heavy-Duty Mount',
        low: 186000,
        high: 235000,
        sku: 'samsung-u8000f-65-inch-4k-crystal-uhd-smart-tv-pakistan',
      },
      'single-75': {
        item: '75" 4K Commercial LED Display (Samsung DU7000 / TCL P6L)',
        spec: 'Single 75" 4K UHD Display + Articulating Wall Mount',
        low: 268500,
        high: 335000,
        sku: 'samsung-du7000-75-inch-4k-crystal-uhd-smart-tv-pakistan',
      },
      'dual-75': {
        item: 'Dual 75" 4K Boardroom Displays (People + Content)',
        spec: '2x 75" 4K Displays + Dual Synchronized HDMI Cabling',
        low: 537000,
        high: 660000,
        sku: 'tcl-p6l-75-inch-4k-led-google-tv-pakistan',
      },
      'single-85': {
        item: '85" Samsung Crystal UHD DU8000 Executive Display',
        spec: 'Ultra-Slim 85" 4K Boardroom Panel + Commercial Bracket',
        low: 445000,
        high: 520000,
        sku: 'samsung-du8000-85-inch-4k-crystal-uhd-smart-tv-pakistan',
      },
      'horion-75': {
        item: 'Horion K6A 75" 4K Interactive Touch Board Bundle',
        spec: '4K Interactive Whiteboard + Built-in Camera & Mobile Stand',
        low: 620000,
        high: 760000,
        sku: 'horion-k6a-bundle-special-offer',
      },
    };
    const disp = displayMap[displayChoice];
    skuHints.push(disp.sku);
    lines.push({
      category: 'Primary Display System',
      item: disp.item,
      spec: disp.spec,
      lowPkr: disp.low,
      highPkr: disp.high,
    });

    // 3. Acoustic & audio expansion
    if (includeAcoustics) {
      const acousticLow = seats <= 8 ? 85000 : seats <= 16 ? 165000 : 340000;
      const acousticHigh = seats <= 8 ? 140000 : seats <= 16 ? 280000 : 580000;
      lines.push({
        category: 'Acoustic Treatment & Expansion Mics',
        item: seats > 14 ? 'Ceiling/Table Expansion Mics + Acoustic Wall Panels' : 'Expansion Mic Pod + Glass-Wall Acoustic Panels',
        spec: 'Target RT60 < 0.5s for crisp AI voice pickup',
        lowPkr: acousticLow,
        highPkr: acousticHigh,
      });
    }

    // 4. Structured cabling, commissioning & SLA
    if (includeInstallation) {
      const instLow = seats <= 10 ? 55000 : 95000;
      const instHigh = seats <= 10 ? 95000 : 165000;
      lines.push({
        category: 'Turnkey Commissioning & 1-Year SLA',
        item: 'Cat6A / Fiber HDMI Cabling, VLAN QoS Tuning & Staff Training',
        spec: 'Lahore, Karachi & Islamabad On-Site Engineering',
        lowPkr: instLow,
        highPkr: instHigh,
      });
    }

    const totalLow = lines.reduce((sum, l) => sum + l.lowPkr, 0);
    const totalHigh = lines.reduce((sum, l) => sum + l.highPkr, 0);
    return { lines, totalLow, totalHigh, skuHints: [...new Set(skuHints)].slice(0, 3) };
  }, [seats, platform, displayChoice, tier, includeAcoustics, includeInstallation]);

  // Event production BoM computation
  const eventCalculation = useMemo(() => {
    const lines: BomLineItem[] = [];
    const dayMultiplier = 1 + (eventDays - 1) * 0.65;

    // 1. Sound & Stage Audio
    const audioLow = Math.round((guests <= 150 ? 95000 : guests <= 400 ? 185000 : 340000) * dayMultiplier);
    const audioHigh = Math.round((guests <= 150 ? 150000 : guests <= 400 ? 290000 : 520000) * dayMultiplier);
    lines.push({
      category: 'Concert PA & Conference Microphones',
      item: guests > 300 ? 'Line-Array PA Stack + Shure/Bosch Wireless & Podium Mics' : 'Dual Active PA + Shure Wireless + Digital Console',
      spec: `${guests} Guests · Calibrated FOH Audio Engineer (${eventDays} Day${eventDays > 1 ? 's' : ''})`,
      lowPkr: audioLow,
      highPkr: audioHigh,
    });

    // 2. SMD LED Wall
    if (includeSmd) {
      const sqFt = guests <= 150 ? 96 : guests <= 400 ? 180 : 320;
      const smdLow = Math.round(sqFt * 1400 * dayMultiplier);
      const smdHigh = Math.round(sqFt * 2100 * dayMultiplier);
      lines.push({
        category: 'P2.5 3840Hz SMD LED Stage Backdrop',
        item: `In-House P2.5 Indoor SMD LED Wall (~${sqFt} sq.ft) + Novastar Backup`,
        spec: 'Flicker-free on 4K cameras · Includes aluminum trussing & tech',
        lowPkr: smdLow,
        highPkr: smdHigh,
      });
    }

    // 3. Multi-Cam Hybrid Streaming
    if (includeHybridStream) {
      const streamLow = Math.round((guests <= 200 ? 110000 : 185000) * dayMultiplier);
      const streamHigh = Math.round((guests <= 200 ? 175000 : 295000) * dayMultiplier);
      lines.push({
        category: 'Hybrid Broadcast & Live Streaming',
        item: 'Multi-Cam 4K SDI Switching + vMix GFX + Mix-Minus Zoom/Teams Bridge',
        spec: 'Dual SSD recording + bonded 4G/5G failover uplink',
        lowPkr: streamLow,
        highPkr: streamHigh,
      });
    }

    // 4. Simultaneous Interpretation
    if (includeInterpretation) {
      const interpLow = Math.round((140000 + guests * 450) * dayMultiplier);
      const interpHigh = Math.round((210000 + guests * 700) * dayMultiplier);
      lines.push({
        category: 'Simultaneous Interpretation',
        item: 'Bosch Infrared (IR) Interpretation Booths + Delegate Headsets',
        spec: '2-Language Diplomatic ISO Setup · Encrypted IR distribution',
        lowPkr: interpLow,
        highPkr: interpHigh,
      });
    }

    // 5. 3D Hologram Stage Reveal
    if (includeHologram) {
      const holoLow = Math.round(320000 * dayMultiplier);
      const holoHigh = Math.round(580000 * dayMultiplier);
      lines.push({
        category: '3D Hologram Reveal Production',
        item: '3D HoloGauze Mesh + High-Lumen Laser Projector + Custom Reveal GFX',
        spec: 'Synchronized with DMX stage lighting blackout cues',
        lowPkr: holoLow,
        highPkr: holoHigh,
      });
    }

    // 6. Lighting & Stage Management
    const lightLow = Math.round((guests <= 150 ? 65000 : guests <= 400 ? 125000 : 240000) * dayMultiplier);
    const lightHigh = Math.round((guests <= 150 ? 110000 : guests <= 400 ? 210000 : 390000) * dayMultiplier);
    lines.push({
      category: 'DMX Stage Lighting & Show Calling',
      item: 'Warm Key-Light Wash + DMX Moving Heads + Podium Teleprompter',
      spec: 'Broadcast color-balanced lighting + dedicated show caller',
      lowPkr: lightLow,
      highPkr: lightHigh,
    });

    const totalLow = lines.reduce((sum, l) => sum + l.lowPkr, 0);
    const totalHigh = lines.reduce((sum, l) => sum + l.highPkr, 0);
    return {
      lines,
      totalLow,
      totalHigh,
      skuHints: [
        'panasonic-pt-rq45k-pakistan',
        'podium-prompter-17-compact-pakistan',
        'bosch-paviro-pva-4cr12-pakistan',
      ],
    };
  }, [guests, eventDays, includeSmd, includeHybridStream, includeInterpretation, includeHologram]);

  const activeBudget = budgetScope === 'boardroom' ? boardroomCalculation : eventCalculation;

  const recommendedSkus = useMemo(
    () =>
      activeBudget.skuHints
        .map((slug) => buildFallbackProductFromGmcMeta(slug))
        .filter((item): item is Record<string, any> => Boolean(item)),
    [activeBudget.skuHints]
  );

  // Bandwidth calculation
  const bandwidthMetrics = useMemo(() => {
    const perRoomDown = resolution === '720p' ? 2.5 : resolution === '1080p' ? 4.2 : 8.5;
    const perRoomUp = resolution === '720p' ? 2.0 : resolution === '1080p' ? 3.8 : 7.5;
    const shareUp = screenShareActive ? 1.5 : 0;
    const shareDown = screenShareActive ? 1.5 : 0;
    const rtmpUp = rtmpStreams * (resolution === '4k' ? 18 : 7.5);
    const voipMbps = voipCalls * 0.1;

    const rawDown = concurrentRooms * (perRoomDown + shareDown) + voipMbps;
    const rawUp = concurrentRooms * (perRoomUp + shareUp) + rtmpUp + voipMbps;

    const recommendedDown = Math.ceil(rawDown * 1.3);
    const recommendedUp = Math.ceil(rawUp * 1.3);
    const symmetricCir = Math.max(20, Math.ceil(Math.max(recommendedDown, recommendedUp) / 10) * 10);

    return {
      rawDown: Number(rawDown.toFixed(1)),
      rawUp: Number(rawUp.toFixed(1)),
      recommendedDown,
      recommendedUp,
      symmetricCir,
    };
  }, [concurrentRooms, resolution, screenShareActive, rtmpStreams, voipCalls]);

  const handleExportBudgetCsv = () => {
    const headers = ['Category', 'Recommended Item', 'Specification', 'Low Estimate (PKR)', 'High Estimate (PKR)'];
    const rows = activeBudget.lines.map((l) => [
      l.category,
      l.item,
      l.spec,
      String(l.lowPkr),
      String(l.highPkr),
    ]);
    rows.push(['TOTAL ESTIMATE', budgetScope === 'boardroom' ? `${seats}-Seat Boardroom` : `${guests}-Guest Event (${eventDays}d)`, 'Excl. applicable taxes', String(activeBudget.totalLow), String(activeBudget.totalHigh)]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
    ].join('\r\n');
    downloadTextFile(`avlive-${budgetScope}-budget-bom.csv`, csv, 'text/csv;charset=utf-8;');
  };

  const handleExportBandwidthSpec = () => {
    const isp = ISP_GUIDANCE[ispChoice];
    const lines = [
      'AV LIVE COMMUNICATIONS — VIDEO CONFERENCING & HYBRID STREAM NETWORK SPEC',
      'Generated at https://avlive.com.pk/calculators',
      '------------------------------------------------------------------------',
      `Concurrent Rooms: ${concurrentRooms} | Target Resolution: ${resolution.toUpperCase()}`,
      `Screen Share Active: ${screenShareActive ? 'Yes' : 'No'} | Simultaneous RTMP Broadcasts: ${rtmpStreams} | Concurrent VoIP Calls: ${voipCalls}`,
      '',
      `Raw Download Load: ${bandwidthMetrics.rawDown} Mbps`,
      `Raw Upload Load: ${bandwidthMetrics.rawUp} Mbps`,
      `Recommended Download (incl. 30% QoS headroom): ${bandwidthMetrics.recommendedDown} Mbps`,
      `Recommended Upload (incl. 30% QoS headroom): ${bandwidthMetrics.recommendedUp} Mbps`,
      `Recommended Dedicated Symmetric Fiber CIR: ${bandwidthMetrics.symmetricCir} Mbps`,
      '',
      `Selected Pakistan ISP Reference: ${isp.name}`,
      `Recommended Tier: ${isp.recommendedPlan}`,
      `Engineering Note: ${isp.note}`,
      '',
      'REQUIRED QOS & VLAN BASELINE:',
      '- Voice / SIP Signaling: DSCP EF (46) | Latency < 100ms | Jitter < 20ms | Loss < 0.5%',
      '- Video Conferencing RTP: DSCP AF41 (34) | Latency < 150ms | Jitter < 30ms | Loss < 1%',
      '- Ports: TCP 443 + UDP 3478-3481 (Teams) + UDP 8801-8802 (Zoom) + UDP 9000 (Webex)',
    ];
    downloadTextFile('avlive-network-bandwidth-spec.txt', lines.join('\n'), 'text/plain;charset=utf-8;');
  };

  const whatsappSummary = encodeURIComponent(
    toolMode === 'budget'
      ? `Assalam-o-Alaikum AV Live, I used the PKR Budget Calculator for a ${
          budgetScope === 'boardroom'
            ? `${seats}-seat ${platform.toUpperCase()} boardroom (${tier} tier)`
            : `${guests}-guest corporate event (${eventDays} day)`
        }. Estimated range: ${formatExactPkr(activeBudget.totalLow)} - ${formatExactPkr(activeBudget.totalHigh)}. Please share an official FBR GST quotation.`
      : `Assalam-o-Alaikum AV Live, I calculated a ${bandwidthMetrics.symmetricCir} Mbps symmetric fiber requirement for ${concurrentRooms} concurrent ${resolution.toUpperCase()} rooms and ${rtmpStreams} live stream(s). Please assist with AV hardware & network planning.`
  );

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <SEO
        title="PKR Boardroom Budget & Video Bandwidth Calculator | AV Live"
        description="Free interactive PKR cost estimator for conference rooms and corporate events in Pakistan, plus a real-time Zoom, Teams, and hybrid streaming Mbps bandwidth calculator."
        url="https://avlive.com.pk/calculators"
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              '@id': 'https://avlive.com.pk/calculators#app',
              name: 'AV Live Pakistan PKR Budget & Video Bandwidth Calculator',
              url: 'https://avlive.com.pk/calculators',
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'All',
              description:
                'Interactive PKR cost estimator for boardroom video conferencing and corporate event production, paired with a Zoom/Teams/RTMP fiber bandwidth calculator.',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' },
              provider: {
                '@type': 'Organization',
                name: 'AV Live Communications',
                url: 'https://avlive.com.pk',
              },
            },
            {
              '@type': 'FAQPage',
              mainEntity: CALCULATOR_FAQS.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
                { '@type': 'ListItem', position: 2, name: 'PKR & Bandwidth Calculators', item: 'https://avlive.com.pk/calculators' },
              ],
            },
          ],
        }}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-9">
          <Breadcrumbs items={[{ label: 'PKR & Bandwidth Calculators' }]} />
          <div className="max-w-3xl mt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0088A8]">
              Self-Service Engineering Tools · 2026 Pakistan Rate Card
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-[#1A2B4C] tracking-tight mt-2">
              Boardroom PKR Budget & Video Bandwidth Calculators
            </h1>
            <p className="text-base text-slate-600 mt-3 leading-relaxed">
              Generate an instant itemized Bill of Materials in PKR for conference rooms or corporate events, or calculate exact symmetric fiber upload Mbps for Zoom, Microsoft Teams, Webex, and hybrid live streams.
            </p>
          </div>

          <div className="mt-6 inline-flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setToolMode('budget')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                toolMode === 'budget' ? 'bg-[#1A2B4C] text-white' : 'text-slate-700 hover:bg-white'
              }`}
            >
              <Calculator className="w-4 h-4" />
              PKR Boardroom & Event Budget Estimator
            </button>
            <button
              type="button"
              onClick={() => setToolMode('bandwidth')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                toolMode === 'bandwidth' ? 'bg-[#1A2B4C] text-white' : 'text-slate-700 hover:bg-white'
              }`}
            >
              <Wifi className="w-4 h-4" />
              Video Conference & Stream Bandwidth Calculator
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        {toolMode === 'budget' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#1A2B4C]">1. Select Project Type</h2>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <button
                    type="button"
                    onClick={() => setBudgetScope('boardroom')}
                    className={`p-3.5 min-h-[48px] rounded-xl border text-left transition-colors cursor-pointer ${
                      budgetScope === 'boardroom'
                        ? 'border-[#00B4D8] bg-[#00B4D8]/5 text-[#1A2B4C]'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-[#0088A8]" />
                    <span className="block text-sm font-bold mt-1.5">Boardroom AV Build</span>
                    <span className="block text-xs text-slate-500">Permanent CAPEX</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBudgetScope('event')}
                    className={`p-3.5 min-h-[48px] rounded-xl border text-left transition-colors cursor-pointer ${
                      budgetScope === 'event'
                        ? 'border-[#00B4D8] bg-[#00B4D8]/5 text-[#1A2B4C]'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Calendar className="w-4 h-4 text-[#0088A8]" />
                    <span className="block text-sm font-bold mt-1.5">Corporate Event</span>
                    <span className="block text-xs text-slate-500">SMD, PA & Hybrid</span>
                  </button>
                </div>
              </div>

              {budgetScope === 'boardroom' ? (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="seats-slider" className="text-sm font-semibold text-[#1A2B4C]">
                        Boardroom Seating Capacity
                      </label>
                      <span className="font-mono tabular-nums text-sm font-bold text-[#0088A8]">
                        {seats} Seats
                      </span>
                    </div>
                    <input
                      id="seats-slider"
                      type="range"
                      min={4}
                      max={30}
                      step={2}
                      value={seats}
                      onChange={(e) => setSeats(Number(e.target.value))}
                      className="w-full mt-2 accent-[#00B4D8] cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1 font-mono tabular-nums">
                      <span>4 (Huddle)</span>
                      <span>12 (Mid-Room)</span>
                      <span>30 (Executive)</span>
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-[#1A2B4C] mb-2">
                      Primary Conferencing Platform
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'teams' as const, label: 'Microsoft Teams' },
                        { id: 'zoom' as const, label: 'Zoom Rooms' },
                        { id: 'webex' as const, label: 'Cisco Webex' },
                        { id: 'meet' as const, label: 'Google Meet' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPlatform(p.id)}
                          className={`px-3 py-2.5 min-h-[44px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            platform === p.id
                              ? 'border-[#00B4D8] bg-[#1A2B4C] text-white'
                              : 'border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="display-select" className="block text-sm font-semibold text-[#1A2B4C] mb-2">
                      Display Configuration
                    </label>
                    <select
                      id="display-select"
                      value={displayChoice}
                      onChange={(e) => setDisplayChoice(e.target.value as DisplayChoice)}
                      className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm text-[#1A2B4C] bg-white"
                    >
                      <option value="single-65">Single 65&quot; 4K Display (Samsung / TCL)</option>
                      <option value="single-75">Single 75&quot; 4K Display (Samsung / TCL)</option>
                      <option value="dual-75">Dual 75&quot; 4K Displays (People + Content)</option>
                      <option value="single-85">Single 85&quot; Samsung DU8000 Executive 4K</option>
                      <option value="horion-75">Horion 75&quot; 4K Interactive Touch Board</option>
                    </select>
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-[#1A2B4C] mb-2">
                      Hardware Performance Tier
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'value' as const, label: 'Value' },
                        { id: 'enterprise' as const, label: 'Enterprise' },
                        { id: 'flagship' as const, label: 'C-Suite' },
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTier(t.id)}
                          className={`px-3 py-2.5 min-h-[44px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            tier === t.id
                              ? 'border-[#00B4D8] bg-[#1A2B4C] text-white'
                              : 'border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={includeAcoustics}
                        onChange={(e) => setIncludeAcoustics(e.target.checked)}
                        className="w-4 h-4 accent-[#00B4D8]"
                      />
                      Include Acoustic Wall Treatment & Expansion Mics
                    </label>
                    <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={includeInstallation}
                        onChange={(e) => setIncludeInstallation(e.target.checked)}
                        className="w-4 h-4 accent-[#00B4D8]"
                      />
                      Include Structured Cabling, VLAN Tuning & 1-Yr SLA
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="guests-slider" className="text-sm font-semibold text-[#1A2B4C]">
                        Expected In-Person Guests
                      </label>
                      <span className="font-mono tabular-nums text-sm font-bold text-[#0088A8]">
                        {guests} Guests
                      </span>
                    </div>
                    <input
                      id="guests-slider"
                      type="range"
                      min={50}
                      max={1000}
                      step={50}
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full mt-2 accent-[#00B4D8] cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1 font-mono tabular-nums">
                      <span>50 (AGM)</span>
                      <span>300 (Ballroom)</span>
                      <span>1,000 (Arena)</span>
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-[#1A2B4C] mb-2">
                      Event Duration
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[1, 2, 3].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setEventDays(d)}
                          className={`px-3 py-2.5 min-h-[44px] rounded-lg border text-xs font-semibold font-mono tabular-nums transition-colors cursor-pointer ${
                            eventDays === d
                              ? 'border-[#00B4D8] bg-[#1A2B4C] text-white'
                              : 'border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {d} Day{d > 1 ? 's' : ''}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={includeSmd}
                        onChange={(e) => setIncludeSmd(e.target.checked)}
                        className="w-4 h-4 accent-[#00B4D8]"
                      />
                      In-House P2.5 3840Hz SMD LED Stage Backdrop
                    </label>
                    <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={includeHybridStream}
                        onChange={(e) => setIncludeHybridStream(e.target.checked)}
                        className="w-4 h-4 accent-[#00B4D8]"
                      />
                      Multi-Cam 4K SDI & Hybrid Zoom/Teams Live Broadcast
                    </label>
                    <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={includeInterpretation}
                        onChange={(e) => setIncludeInterpretation(e.target.checked)}
                        className="w-4 h-4 accent-[#00B4D8]"
                      />
                      Bosch Simultaneous Interpretation Booths & IR Headsets
                    </label>
                    <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={includeHologram}
                        onChange={(e) => setIncludeHologram(e.target.checked)}
                        className="w-4 h-4 accent-[#00B4D8]"
                      />
                      3D HoloGauze Product Reveal & Laser Projection
                    </label>
                  </div>
                </>
              )}
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="bg-[#1A2B4C] text-white rounded-2xl p-6 md:p-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#00B4D8]">
                  Estimated Turnkey Investment ({budgetScope === 'boardroom' ? `${seats}-Seat Boardroom` : `${guests}-Guest Corporate Event · ${eventDays}d`})
                </p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold mt-2">
                  {formatPrice(activeBudget.totalLow)} – {formatPrice(activeBudget.totalHigh)}
                </p>
                <p className="text-xs text-slate-300 mt-1.5">
                  Direct warehouse pricing · Official FBR GST / NTN corporate invoice available · Zero third-party sub-rental markups.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportBudgetCsv}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#00B4D8] hover:bg-[#0096B4] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    Download CSV BoM
                  </button>
                  <a
                    href={`https://wa.me/923004000018?text=${whatsappSummary}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-white text-[#1A2B4C] hover:bg-slate-100 text-sm font-semibold transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Send BoM on WhatsApp
                  </a>
                  <Link
                    to="/programs/quote"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors"
                  >
                    Request Formal Quote
                  </Link>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#1A2B4C]">
                    Itemized Technical Bill of Materials (BoM)
                  </h2>
                  <span className="font-mono tabular-nums text-xs text-slate-500">
                    {activeBudget.lines.length} Line Items
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-5">Scope & Hardware</th>
                        <th className="py-3 px-5 text-right">Reference Range</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeBudget.lines.map((line) => (
                        <tr key={line.category}>
                          <td className="py-3.5 px-5">
                            <p className="text-xs font-semibold text-[#0088A8]">{line.category}</p>
                            <p className="font-semibold text-[#1A2B4C] mt-0.5">{line.item}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{line.spec}</p>
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap font-mono tabular-nums font-semibold text-[#1A2B4C]">
                            {formatPrice(line.lowPkr)} – {formatPrice(line.highPkr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {recommendedSkus.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold text-[#1A2B4C] mb-3">
                    Matching In-Stock Hardware for Your Estimate
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {recommendedSkus.map((product) => {
                      const pricing = resolveProductPricing(product);
                      const href = getProductHref(product, product.slug || product.id);
                      const imgSrc =
                        (Array.isArray(product.images) && product.images[0]) ||
                        product.image ||
                        '/images/video-conference/boardroom-hero.webp';
                      return (
                        <Link
                          key={product.slug || product.id}
                          to={href}
                          className="bg-white border border-slate-200 hover:border-[#00B4D8] rounded-xl p-4 flex flex-col transition-colors"
                        >
                          <div className="aspect-[16/10] bg-slate-50 rounded-lg flex items-center justify-center p-2 mb-3">
                            <img
                              src={imgSrc}
                              alt={product.imageAltText || product.name}
                              width={240}
                              height={150}
                              loading="lazy"
                              className="max-h-24 w-auto object-contain"
                            />
                          </div>
                          <h3 className="text-xs font-bold text-[#1A2B4C] line-clamp-2">
                            {product.name}
                          </h3>
                          <span className="font-mono tabular-nums text-xs font-bold text-[#0088A8] mt-2">
                            {pricing.effectivePrice > 0 ? formatPrice(pricing.effectivePrice) : 'Request Quote'}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <h2 className="text-lg font-bold text-[#1A2B4C]">Network & Stream Parameters</h2>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="rooms-slider" className="text-sm font-semibold text-[#1A2B4C]">
                    Simultaneous Active Conference Rooms
                  </label>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#0088A8]">
                    {concurrentRooms} Room{concurrentRooms > 1 ? 's' : ''}
                  </span>
                </div>
                <input
                  id="rooms-slider"
                  type="range"
                  min={1}
                  max={25}
                  step={1}
                  value={concurrentRooms}
                  onChange={(e) => setConcurrentRooms(Number(e.target.value))}
                  className="w-full mt-2 accent-[#00B4D8] cursor-pointer"
                />
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#1A2B4C] mb-2">
                  Target Call Video Resolution
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['720p', '1080p', '4k'] as const).map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => setResolution(res)}
                      className={`px-3 py-2.5 min-h-[44px] rounded-lg border text-xs font-mono font-bold uppercase cursor-pointer ${
                        resolution === res
                          ? 'border-[#00B4D8] bg-[#1A2B4C] text-white'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {res}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="rtmp-slider" className="text-sm font-semibold text-[#1A2B4C]">
                    Simultaneous RTMP / YouTube / Hybrid Broadcasts
                  </label>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#0088A8]">
                    {rtmpStreams} Feed{rtmpStreams !== 1 ? 's' : ''}
                  </span>
                </div>
                <input
                  id="rtmp-slider"
                  type="range"
                  min={0}
                  max={4}
                  step={1}
                  value={rtmpStreams}
                  onChange={(e) => setRtmpStreams(Number(e.target.value))}
                  className="w-full mt-2 accent-[#00B4D8] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="voip-slider" className="text-sm font-semibold text-[#1A2B4C]">
                    Concurrent Enterprise VoIP / SIP Calls
                  </label>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#0088A8]">
                    {voipCalls} Calls
                  </span>
                </div>
                <input
                  id="voip-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={voipCalls}
                  onChange={(e) => setVoipCalls(Number(e.target.value))}
                  className="w-full mt-2 accent-[#00B4D8] cursor-pointer"
                />
              </div>

              <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={screenShareActive}
                  onChange={(e) => setScreenShareActive(e.target.checked)}
                  className="w-4 h-4 accent-[#00B4D8]"
                />
                Include Dual-Screen 1080p Content Sharing (+1.5 Mbps/room)
              </label>

              <div>
                <label htmlFor="isp-select" className="block text-sm font-semibold text-[#1A2B4C] mb-2">
                  Pakistan Corporate ISP Benchmark
                </label>
                <select
                  id="isp-select"
                  value={ispChoice}
                  onChange={(e) => setIspChoice(e.target.value as IspChoice)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm text-[#1A2B4C] bg-white"
                >
                  <option value="stormfiber">StormFiber Business FTTH</option>
                  <option value="ptcl">PTCL Corporate Fiber / Flash Fiber</option>
                  <option value="nayatel">Nayatel Business Fiber</option>
                  <option value="transworld">Transworld Dedicated Enterprise (TW1)</option>
                </select>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="bg-[#1A2B4C] text-white rounded-2xl p-6 md:p-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#00B4D8]">
                  Recommended Dedicated Symmetric Fiber CIR (Includes 30% QoS Headroom)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                  <div className="bg-white/10 border border-white/15 rounded-xl p-4">
                    <p className="text-xs text-slate-300">Symmetric CIR Target</p>
                    <p className="font-mono tabular-nums text-2xl font-bold text-[#00B4D8] mt-1">
                      {bandwidthMetrics.symmetricCir} Mbps
                    </p>
                  </div>
                  <div className="bg-white/10 border border-white/15 rounded-xl p-4">
                    <p className="text-xs text-slate-300">Sustained Upload (+30%)</p>
                    <p className="font-mono tabular-nums text-2xl font-bold mt-1">
                      {bandwidthMetrics.recommendedUp} Mbps
                    </p>
                    <p className="text-xs text-slate-400 font-mono tabular-nums">Raw: {bandwidthMetrics.rawUp} Mbps</p>
                  </div>
                  <div className="bg-white/10 border border-white/15 rounded-xl p-4">
                    <p className="text-xs text-slate-300">Sustained Download (+30%)</p>
                    <p className="font-mono tabular-nums text-2xl font-bold mt-1">
                      {bandwidthMetrics.recommendedDown} Mbps
                    </p>
                    <p className="text-xs text-slate-400 font-mono tabular-nums">Raw: {bandwidthMetrics.rawDown} Mbps</p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportBandwidthSpec}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#00B4D8] hover:bg-[#0096B4] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Download Network Spec (.txt)
                  </button>
                  <a
                    href={`https://wa.me/923004000018?text=${whatsappSummary}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-white text-[#1A2B4C] hover:bg-slate-100 text-sm font-semibold transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Consult Network Engineer
                  </a>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <h2 className="text-base font-bold text-[#1A2B4C] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0088A8]" />
                  Pakistan ISP & VLAN Readiness Note: {ISP_GUIDANCE[ispChoice].name}
                </h2>
                <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                  <strong>Recommended Tier:</strong> {ISP_GUIDANCE[ispChoice].recommendedPlan}. {ISP_GUIDANCE[ispChoice].note}
                </p>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-y border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
                        <th className="py-3 px-4">Traffic Class</th>
                        <th className="py-3 px-4">DSCP QoS Tag</th>
                        <th className="py-3 px-4">Max Latency / Jitter</th>
                        <th className="py-3 px-4">Key Firewall Ports</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-3 px-4 font-semibold text-[#1A2B4C]">Voice & SIP Trunks</td>
                        <td className="py-3 px-4 font-mono tabular-nums">EF (46)</td>
                        <td className="py-3 px-4 font-mono tabular-nums">&lt;100ms / &lt;20ms</td>
                        <td className="py-3 px-4 font-mono text-xs">UDP 5060–5061, 10000–20000</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold text-[#1A2B4C]">Zoom / Teams / Webex RTP</td>
                        <td className="py-3 px-4 font-mono tabular-nums">AF41 (34)</td>
                        <td className="py-3 px-4 font-mono tabular-nums">&lt;150ms / &lt;30ms</td>
                        <td className="py-3 px-4 font-mono text-xs">UDP 3478–3481, 8801–8802, 9000</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold text-[#1A2B4C]">Hybrid RTMP / SRT Broadcast</td>
                        <td className="py-3 px-4 font-mono tabular-nums">AF31 (26)</td>
                        <td className="py-3 px-4 font-mono tabular-nums">0% Packet Drop</td>
                        <td className="py-3 px-4 font-mono text-xs">TCP 1935, 443 + Cellular Failover</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        <section className="mt-14 bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#1A2B4C]">
                Continue Planning Your Deployment
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Validate camera angles in 3D, download checklists, or review certified brand comparisons.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/room-designer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 hover:border-[#00B4D8] text-sm font-semibold text-[#1A2B4C]"
              >
                3D Room Designer
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/templates"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 hover:border-[#00B4D8] text-sm font-semibold text-[#1A2B4C]"
              >
                Event & AV Checklists
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/integrations"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 hover:border-[#00B4D8] text-sm font-semibold text-[#1A2B4C]"
              >
                Platform Integrations
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/video-conference-in-pakistan"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 hover:border-[#00B4D8] text-sm font-semibold text-[#1A2B4C]"
              >
                Video Conference Pillar
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="calc-faq-heading">
          <h2 id="calc-faq-heading" className="text-2xl font-bold text-[#1A2B4C] mb-5">
            Calculator & Budgeting FAQs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CALCULATOR_FAQS.map((faq) => (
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

export default CalculatorsHub;
