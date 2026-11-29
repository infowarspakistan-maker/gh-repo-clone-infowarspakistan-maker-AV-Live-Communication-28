export interface OfficeEntity {
  id: string;
  city: string;
  name: string;
  streetAddress: string;
  addressLocality: string;
  addressRegion: string;
  postalCode: string;
  telephonePrimary: string;
  telephoneSecondary: string;
  venues: string[];
  responseSla: string;
}

export interface CaseStudyRecord {
  slug: string;
  title: string;
  shortTitle: string;
  city: 'Lahore' | 'Islamabad' | 'Karachi';
  venue: string;
  vertical: 'Hybrid Events' | 'Diplomatic & Executive' | 'Expo & Broadcast';
  clientSummary: string;
  datePublished: string;
  image: string;
  imageAlt: string;
  headlineMetric: string;
  metrics: Array<{ label: string; value: string }>;
  answerFirstSummary: string;
  challenge: string;
  engineeringSolution: string[];
  outcomes: string[];
  deployedStack: Array<{ label: string; href: string }>;
  relatedPillarLinks: Array<{ label: string; href: string }>;
}

export interface NewCommercialPageSpec {
  slug: string;
  title: string;
  description: string;
  keywords: string;
  heroHeading: string;
  heroSubheading: string;
  pillar: 'Event Management' | 'Video Conferencing';
  primaryCtaText: string;
  primaryCtaLink: string;
  locationCta: string;
  answerFirstVerdict: string;
  schemaType: 'Service' | 'Product' | 'Article';
  priceLowPkr: number;
  priceHighPkr: number;
  comparisonTable: {
    caption: string;
    headers: string[];
    rows: string[][];
  };
  features: string[];
  faqs: Array<{ question: string; answer: string }>;
  ssrLinks: Array<{ href: string; label: string }>;
  image: string;
  imageAlt: string;
}

export const AV_LIVE_OFFICES: OfficeEntity[] = [
  {
    id: 'https://avlive.com.pk/#office-lahore',
    city: 'Lahore',
    name: 'AV Live Communications — Lahore Head Office & Experience Center',
    streetAddress: 'Johar Town Block N',
    addressLocality: 'Lahore',
    addressRegion: 'Punjab',
    postalCode: '54782',
    telephonePrimary: '+92-321-4256263',
    telephoneSecondary: '+92-339-0000921',
    venues: ['Expo Center Lahore', 'Pearl-Continental Lahore', 'Nishat Hotel Emporium', 'Faletti’s Hotel', 'Avari Lahore'],
    responseSla: '15-Minute Remote SLA · Same-Day Dispatch across Gulberg, DHA & Johar Town'
  },
  {
    id: 'https://avlive.com.pk/#office-karachi',
    city: 'Karachi',
    name: 'AV Live Communications — Karachi Regional Office',
    streetAddress: 'CTC Building, Clifton',
    addressLocality: 'Karachi',
    addressRegion: 'Sindh',
    postalCode: '75600',
    telephonePrimary: '+92-321-4256263',
    telephoneSecondary: '+92-339-0000921',
    venues: ['Expo Center Karachi', 'Pearl-Continental Karachi', 'Mövenpick Hotel', 'Marriott Karachi', 'Avari Towers'],
    responseSla: '15-Minute Remote SLA · Dedicated Clifton, Shahrah-e-Faisal & I.I. Chundrigar Engineers'
  },
  {
    id: 'https://avlive.com.pk/#office-islamabad',
    city: 'Islamabad',
    name: 'AV Live Communications — Islamabad Diplomatic & Corporate Office',
    streetAddress: 'Blue Area, Jinnah Avenue',
    addressLocality: 'Islamabad',
    addressRegion: 'Islamabad Capital Territory',
    postalCode: '44000',
    telephonePrimary: '+92-321-4256263',
    telephoneSecondary: '+92-339-0000921',
    venues: ['Jinnah Convention Center', 'Serena Hotel Islamabad', 'Marriott Islamabad', 'Pak-China Friendship Centre', 'Diplomatic Enclave'],
    responseSla: '15-Minute Remote SLA · Security-Cleared Crews for Ministries, Embassies & UN Summits'
  }
];

export const CASE_STUDIES_CATALOG: CaseStudyRecord[] = [
  {
    slug: 'multi-campus-hybrid-university-conference-lahore',
    title: 'Multi-Campus Hybrid University Conference in Lahore — 4K Video Bridge & SMD Broadcast',
    shortTitle: 'Multi-Campus Hybrid University Conference (Lahore)',
    city: 'Lahore',
    venue: 'Main Auditorium & 4 Satellite Campuses, Lahore',
    vertical: 'Hybrid Events',
    clientSummary: 'Higher Education Institution (HEC Accredited University)',
    datePublished: '2026-03-18',
    image: '/images/projects/corporate-convention-hybrid-keynote-hall.webp',
    imageAlt: 'Multi-campus hybrid university conference stage with P2.6 SMD LED wall and live broadcast control in Lahore',
    headlineMetric: '1,400+ Delegates · 5 Synchronized Campuses · 0ms Audio Echo',
    metrics: [
      { label: 'Total Attendance', value: '1,400+ In-Person & Online' },
      { label: 'Synchronized Venues', value: '5 Campuses + International Keynotes' },
      { label: 'Main Stage Visuals', value: '24ft × 10ft P2.6 3840Hz SMD Wall' },
      { label: 'Stream Uptime', value: '100% Dual-ISP Bonded Failover' }
    ],
    answerFirstSummary:
      'AV Live Communications engineered a five-campus hybrid academic conference in Lahore linking 900 auditorium attendees with 500 remote faculty and overseas keynote speakers across Zoom and YouTube with zero acoustic feedback, P2.6 fine-pitch SMD stage visuals, and dual-ISP redundant SDI switching.',
    challenge:
      'Previous attempts by conventional audio vendors caused severe acoustic echo whenever overseas keynote professors interacted with live student microphones across five remote lecture halls, while low-refresh LED screens produced moiré flicker on recorded broadcast feeds.',
    engineeringSolution: [
      'Deployed a 24ft × 10ft indoor P2.6 3840Hz broadcast-grade SMD LED backdrop driven by dual redundant Novastar 4K scalers.',
      'Engineered a Mix-Minus digital audio matrix isolating auditorium PA loudspeakers from Zoom/Teams return feeds for 100% echo-free two-way Q&A.',
      'Staged 3× 4K SDI broadcast cameras routed through an ATEM / vMix live switching desk with clean lower-thirds, speaker timers, and picture-in-picture slide overlays.',
      'Installed dual-ISP fiber plus 4G/5G bonded failover encoding with simultaneous local ProRes ISO master recording.'
    ],
    outcomes: [
      'Zero dropped frames across 16 hours of continuous multi-track plenary and panel sessions.',
      'Instant two-way Q&A between remote international speakers in London/Dubai and five Pakistani university campuses.',
      'Delivered broadcast-ready archive recordings within 24 hours of closing remarks.'
    ],
    deployedStack: [
      { label: 'SMD LED Screen Wall Rental (P2.6)', href: '/smd-led-screen-wall-rental-pakistan' },
      { label: 'Hybrid Event Production & Broadcast', href: '/services/hybrid-events' },
      { label: 'Video Conference Equipment Rental', href: '/video-conference-equipment-rental' },
      { label: 'Poly Studio X72 Boardroom Bridge', href: '/product/poly-studio-x72-pakistan' }
    ],
    relatedPillarLinks: [
      { label: 'Event Management & AV Rental Lahore', href: '/lahore' },
      { label: 'Hybrid Event Production Services', href: '/services/hybrid-events' },
      { label: 'AV Equipment Rental Pakistan', href: '/av-equipment-rental' }
    ]
  },
  {
    slug: 'world-bank-meta-executive-summit-islamabad',
    title: 'World Bank & Meta Executive Policy Summit in Islamabad — Interpretation & Hybrid AV',
    shortTitle: 'World Bank & Meta Summit (Islamabad)',
    city: 'Islamabad',
    venue: 'Serena Hotel & Diplomatic Enclave, Islamabad',
    vertical: 'Diplomatic & Executive',
    clientSummary: 'Multilateral Development & Global Technology Delegations',
    datePublished: '2026-04-22',
    image: '/images/projects/world-bank-president-stage.webp',
    imageAlt: 'World Bank and Meta executive summit ballroom stage with curved SMD LED wall and delegate microphones in Islamabad',
    headlineMetric: '450+ Diplomatic Delegates · AES-256 Encrypted Bridge · ISO 4043 Booths',
    metrics: [
      { label: 'Delegation Scope', value: '450+ Ministers, Envoys & Policy Leads' },
      { label: 'Translation Channels', value: 'Bosch IR Simultaneous Interpretation' },
      { label: 'Stage & Confidence', value: 'P2.5 SMD Backdrop + Fold-Flat Prompter' },
      { label: 'Security & Compliance', value: 'AES-256 Encrypted Stream + PPRA Docs' }
    ],
    answerFirstSummary:
      'AV Live delivered full diplomatic production for high-level World Bank and Meta executive forums in Islamabad—unifying ISO 4043 simultaneous interpretation booths, Bosch digital delegate gooseneck microphones, fold-flat podium teleprompters, and AES-256 encrypted global executive webcasting.',
    challenge:
      'High-security multilateral forums require interference-free multilingual interpretation, unobstructed stage sightlines for diplomatic protocol photography, and encrypted low-latency executive dial-ins to Washington, D.C. and Singapore headquarters without public-internet instability.',
    engineeringSolution: [
      'Commissioned ISO 4043 dual-interpreter soundproof booths paired with Bosch Integrus digital IR transmitters and 300+ multilingual delegate headsets.',
      'Integrated AV Live’s stealth fold-flat podium teleprompter so keynote dignitaries maintained natural eye contact without bulky glass stands blocking press lenses.',
      'Deployed Bosch digital conference gooseneck microphones with automatic camera preset recall on 4K optical PTZ cameras.',
      'Configured redundant point-to-point encrypted SRT/Zoom executive bridges with dedicated standby AV engineers on site throughout rehearsals and live sessions.'
    ],
    outcomes: [
      '100% protocol-compliant execution praised by visiting international security and communications leads.',
      'Seamless multilingual audio routing simultaneously feeding in-room infrared headsets and remote international Zoom channels.',
      'Zero technical interruptions across multi-day plenary, ministerial roundtable, and press briefing tracks.'
    ],
    deployedStack: [
      { label: 'Simultaneous Interpretation & Diplomatic AV', href: '/simultaneous-interpretation-exhibition-av' },
      { label: 'AV Live Fold-Flat Podium Teleprompter', href: '/podium-teleprompter' },
      { label: 'Bosch PAVIRO & Conference Audio', href: '/product/bosch-paviro-pva-4cr12-pakistan' },
      { label: 'Islamabad Event & Diplomatic AV Hub', href: '/islamabad' }
    ],
    relatedPillarLinks: [
      { label: 'Event Equipment Rental & Production Islamabad', href: '/islamabad' },
      { label: 'Simultaneous Interpretation & Expo AV', href: '/simultaneous-interpretation-exhibition-av' },
      { label: 'Event Management in Pakistan', href: '/event-management-in-pakistan' }
    ]
  },
  {
    slug: 'f-plus-cricket-launch-expo-center-lahore',
    title: 'F-Plus Cricket Product Launch at Expo Center Lahore — Curved SMD Wall & Line-Array Arena',
    shortTitle: 'F-Plus Cricket Launch at Expo Center Lahore',
    city: 'Lahore',
    venue: 'Expo Center Lahore (Johar Town)',
    vertical: 'Expo & Broadcast',
    clientSummary: 'National Consumer Brand & Sports Activation Launch',
    datePublished: '2026-05-14',
    image: '/images/projects/novo-nordisk-arena-wide-stage.webp',
    imageAlt: 'Large-format curved SMD LED wall, concert line-array sound, and DMX lighting truss at Expo Center Lahore',
    headlineMetric: '2,200+ Attendees · 48ft Curved SMD LED Wall · 4-Cam Live Broadcast',
    metrics: [
      { label: 'Venue Capacity', value: '2,200+ Trade, Media & Celebrity Guests' },
      { label: 'Visual Stage Canvas', value: '48ft × 14ft Curved P2.6 SMD LED Wall' },
      { label: 'Audio & Lighting', value: 'Concert Line-Array PA + 48 DMX Fixtures' },
      { label: 'Load-In Window', value: '14-Hour Overnight Build from Johar Town HQ' }
    ],
    answerFirstSummary:
      'Deployed from AV Live’s Johar Town warehouse minutes from Expo Center Lahore, our production crew built a 48-foot curved P2.6 SMD LED launch arena with concert line-array audio, synchronized DMX intelligent lighting, 3D hologram product reveals, and 4-camera national social live streaming.',
    challenge:
      'High-profile sports and consumer launches at Expo Center Lahore face tight 14-hour hall load-in windows, reflective exhibition hall acoustics, and intense broadcast lighting demands where standard outdoor LED cabinets flicker on national television and mobile cameras.',
    engineeringSolution: [
      'Rigged a 48ft × 14ft concave P2.6 3840Hz fine-pitch SMD LED main stage flanked by twin vertical IMAG screens for back-row visibility.',
      'Tuned a dual-hang concert line-array PA system with ground-stacked subwoofers and time-aligned delay fills to eliminate exhibition hall slap-back echo.',
      'Programmed 48 moving-head beam, wash, and strobe DMX fixtures synchronized with timecoded reveal cues and a center-stage 3D hologram launch pod.',
      'Switched 4× 4K SDI broadcast cameras with jib and wireless handheld roaming feeds directly to national YouTube and Facebook Live streams.'
    ],
    outcomes: [
      'Completed full truss rigging, LED calibration, sound check, and rehearsal 3 hours ahead of doors opening.',
      'Broadcast-grade zero-flicker visuals captured cleanly across national sports media and 45,000+ concurrent online viewers.',
      'Saved the brand 35% versus multi-vendor agencies by consolidating LED, audio, lighting, hologram, and broadcast under AV Live’s in-house fleet.'
    ],
    deployedStack: [
      { label: 'SMD LED Screen Wall Rental Pakistan', href: '/smd-led-screen-wall-rental-pakistan' },
      { label: 'Line-Array Sound & Stage Lighting Rental', href: '/line-array-sound-stage-lighting-rental' },
      { label: '3D Hologram Display Stages', href: '/3d-hologram' },
      { label: 'Event Management in Pakistan', href: '/event-management-in-pakistan' }
    ],
    relatedPillarLinks: [
      { label: 'Event Management & AV Rental Lahore', href: '/lahore' },
      { label: 'SMD LED Screen Wall Rental Pakistan', href: '/smd-led-screen-wall-rental-pakistan' },
      { label: 'Line-Array Sound & Lighting Rental', href: '/line-array-sound-stage-lighting-rental' }
    ]
  }
];

export const NEW_COMMERCIAL_PAGES: Record<string, NewCommercialPageSpec> = {
  'smd-led-screen-wall-rental-pakistan': {
    slug: 'smd-led-screen-wall-rental-pakistan',
    title: 'SMD LED Screen Wall Rental Pakistan (P2.6 / P3.9) | AV Live',
    description: 'Rent P2.6 indoor & P3.9 outdoor SMD LED video walls in Lahore, Karachi & Islamabad. Transparent PKR/sq.ft rates, 3840Hz broadcast refresh & truss rigging.',
    keywords: 'smd led screen rental pakistan, smd screen price in pakistan per sq ft, p2.6 indoor led wall rental, stage backdrop led screen rental lahore, p3.9 outdoor smd rental karachi islamabad, AV Live',
    heroHeading: 'SMD LED Screen Wall Rental in Pakistan (P2.6 Indoor & P3.9 Outdoor)',
    heroSubheading: 'Warehouse-direct P2.6 fine-pitch indoor and P3.9 weatherproof outdoor SMD LED video walls with 3840Hz zero-flicker refresh rates, Novastar 4K processors, structural aluminum trussing, and standby LED engineers across Lahore, Karachi, and Islamabad.',
    pillar: 'Event Management',
    primaryCtaText: 'Request SMD LED Wall BoQ (PKR)',
    primaryCtaLink: '/event-quote',
    locationCta: 'In-House P2.6 & P3.9 Cabinets Stocked in Lahore (Johar Town), Karachi (Clifton) & Islamabad',
    answerFirstVerdict:
      'AV Live Communications rents broadcast-grade 3840Hz SMD LED screen walls across Pakistan from Rs. 350 to Rs. 650 per sq.ft per day—covering P2.6 ultra-sharp indoor ballroom/curved stage walls and P3.9 high-brightness IP65 outdoor screens, complete with Novastar 4K video processors, aluminum truss rigging, power distribution, and on-site LED technicians.',
    schemaType: 'Product',
    priceLowPkr: 95000,
    priceHighPkr: 1450000,
    comparisonTable: {
      caption: '2026 SMD LED Screen Wall Rental Rate Card in Pakistan (Per Sq.Ft & Turnkey Stage Tiers)',
      headers: ['SMD LED Pitch & Environment', 'Recommended Viewing Distance', 'Refresh Rate & Brightness', 'Reference PKR Rate (Per Sq.Ft / Day)'],
      rows: [
        ['P2.6 Indoor Fine-Pitch (Ballroom / TV)', '2.5 m – 30 m (8 ft – 100 ft)', '3840Hz Broadcast · 1,000 Nits · Curved Ready', 'Rs. 500 – Rs. 650 / sq.ft'],
        ['P2.9 / P3.9 Indoor Corporate Stage', '3.5 m – 45 m (12 ft – 150 ft)', '3840Hz Zero-Moiré · 1,200 Nits', 'Rs. 380 – Rs. 480 / sq.ft'],
        ['P3.9 Outdoor IP65 Weatherproof', '4.0 m – 60 m (13 ft – 200 ft)', '3840Hz · 5,000+ Nits Daylight Visible', 'Rs. 450 – Rs. 600 / sq.ft'],
        ['Complete 20ft × 10ft P2.6 Stage Bundle', '200 sq.ft Main Backdrop + Novastar + Truss', 'Includes Load-In, Calibration & Operator', 'Rs. 135,000 – Rs. 195,000 / Day']
      ]
    },
    features: [
      'True 3840Hz High-Refresh Cabinets — Zero Scan-Lines or Flicker on 4K Broadcast & Phone Cameras',
      'Concave & Convex Curved Stage Configurations for Expo Center Lahore, Karachi & Hotel Ballrooms',
      'Dual-Redundant Novastar 4K Scalers with Seamless HDMI, 12G-SDI & Live IMAG Camera Switching',
      'Heavy-Duty Certified Aluminum Box Truss Rigging, Ground-Stack Ballast & Clean Stage Masking',
      'Warehouse-Direct PKR Pricing Saving 30%–40% Over Sub-Renting Event Agencies'
    ],
    faqs: [
      {
        question: 'How much does SMD LED screen rental cost per sq.ft in Pakistan?',
        answer: 'In 2026, broadcast-grade P3.9 indoor SMD LED walls rent for Rs. 380–Rs. 480 per sq.ft/day, while ultra-sharp P2.6 indoor curved-ready walls rent for Rs. 500–Rs. 650 per sq.ft/day, including Novastar 4K processing, cabling, and on-site technicians.'
      },
      {
        question: 'Should we choose P2.6 or P3.9 SMD LED for a corporate conference or hotel ballroom?',
        answer: 'Choose P2.6 indoor cabinets whenever front-row seats are within 8–15 feet of the stage or when live 4K cameras are filming speakers against the backdrop. Choose P3.9 for larger exhibition halls, concerts, or daylight outdoor venues where audiences stand 13+ feet back.'
      },
      {
        question: 'Does AV Live supply aluminum trussing, video processors, and standby engineers with SMD rentals?',
        answer: 'Yes. Every turnkey SMD LED wall package includes certified ground-support or flown aluminum trussing, Novastar video processors, redundant power/data cabling, overnight load-in, and a dedicated LED engineer throughout your event.'
      },
      {
        question: 'Can you deploy multi-screen widescreen or curved SMD LED stages at Expo Center Lahore and Karachi?',
        answer: 'Yes. Our in-house inventory includes over 2,000 sq.ft of batch-matched P2.6 and P3.9 cabinets enabling 48ft+ widescreen curved stages, flanking IMAG side screens, and exhibition pavilion fascia banners.'
      }
    ],
    ssrLinks: [
      { href: '/guides/smd-led-wall-rental-cost-pakistan', label: '2026 SMD LED Wall Rental Cost Guide (Per Sq.Ft PKR)' },
      { href: '/av-equipment-rental', label: 'Complete AV Equipment Rental Hub Pakistan' },
      { href: '/line-array-sound-stage-lighting-rental', label: 'Line-Array Concert Sound & Stage Lighting Rental' },
      { href: '/case-studies/f-plus-cricket-launch-expo-center-lahore', label: 'Case Study: 48ft Curved SMD Wall at Expo Center Lahore' },
      { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
      { href: '/room-designer', label: '3D Stage & LED Wall Visualizer' }
    ],
    image: '/images/projects/ballroom-smd-stage.webp',
    imageAlt: 'P2.6 indoor broadcast-grade SMD LED video wall stage deployed by AV Live in Pakistan'
  },
  'line-array-sound-stage-lighting-rental': {
    slug: 'line-array-sound-stage-lighting-rental',
    title: 'Line-Array Sound & Stage Lighting Rental Pakistan | AV Live',
    description: 'Concert line-array PA sound, Shure and Bosch wireless mics, plus DMX stage lighting rentals for galas and expos in Lahore, Karachi, and Islamabad.',
    keywords: 'line array sound rental pakistan, concert sound system rental lahore, corporate stage lighting rental karachi islamabad, dmx truss lighting pakistan, event audio rental pkr, AV Live',
    heroHeading: 'Concert Line-Array Sound & Intelligent Stage Lighting Rental in Pakistan',
    heroSubheading: 'Deliver crystal-clear speech intelligibility for 200-seat corporate conferences or high-SPL concert headroom for 5,000+ outdoor arena audiences—paired with programmable DMX moving-head beam/wash rigs and certified acoustic sound engineers.',
    pillar: 'Event Management',
    primaryCtaText: 'Book Sound & Lighting Package (PKR)',
    primaryCtaLink: '/event-quote',
    locationCta: 'In-House Line-Array PA & DMX Lighting Fleets in Lahore, Karachi & Islamabad',
    answerFirstVerdict:
      'AV Live Communications supplies turnkey line-array PA sound systems, digital FOH mixing consoles, Shure/Sennheiser/Bosch wireless and gooseneck microphones, and programmable DMX stage lighting across Lahore, Karachi, and Islamabad starting from Rs. 85,000/day for corporate hotel ballrooms up to Rs. 950,000+ for multi-hang concert and expo arenas.',
    schemaType: 'Service',
    priceLowPkr: 85000,
    priceHighPkr: 950000,
    comparisonTable: {
      caption: '2026 Line-Array Audio & Intelligent DMX Lighting Rental Packages in Pakistan (PKR)',
      headers: ['Production Scale & Venue', 'Audio & Microphone Rig', 'DMX Stage Lighting & Truss', 'Reference Daily Rate (PKR)'],
      rows: [
        ['Corporate Ballroom Conference (100–300 Pax)', '4–6 Top Active PA + 2 Subs + Digital Console + 6 Wireless Mics', '16× LED PAR Wash + 4 Warm Stage Fresnels + T-Bar', 'Rs. 85,000 – Rs. 165,000 / Day'],
        ['Executive Gala / Product Launch (300–800 Pax)', '8–12 Box Dual Line-Array + 4×18" Subs + Shure UHF + Delays', '24× Moving-Head Sharpy/Wash + Follow Spot + Goalpost Truss', 'Rs. 220,000 – Rs. 420,000 / Day'],
        ['Mega Expo / Concert Arena (1,000–5,000+ Pax)', '16–24 Box Flown Line-Array + 12 Subs + Monitor Wedges + FOH', '48+ Intelligent DMX Fixtures + Haze + GrandMA/Avolites Desk', 'Rs. 520,000 – Rs. 950,000+ / Day']
      ]
    },
    features: [
      'Time-Aligned Line-Array Dispersion Engineered for Reflective Hotel Ballrooms & Expo Halls',
      'Digital FOH Consoles with Dedicated Mix-Minus Broadcast Feeds for Hybrid Live Streaming',
      'Genuine Shure, Sennheiser & Bosch UHF Wireless Handheld, Lapel & Podium Gooseneck Microphones',
      'Programmable DMX512 Moving-Head Beams, Soft Warm-White Broadcast Key Lights & Architectural Uplighting',
      'Certified Rigging Crew, Silent Power Cabling & Full Pre-Event Soundcheck with Acoustic Tuning'
    ],
    faqs: [
      {
        question: 'How much does corporate sound and stage lighting rental cost in Lahore, Karachi, or Islamabad?',
        answer: 'Turnkey hotel ballroom packages (PA speakers, digital mixer, wireless mics, and warm broadcast stage wash lighting) start at Rs. 85,000–Rs. 165,000/day, while full line-array and intelligent DMX truss rigs for 500–2,000 guests range from Rs. 220,000 to Rs. 650,000/day.'
      },
      {
        question: 'Do you provide flicker-free warm broadcast lighting for cameras and corporate keynotes?',
        answer: 'Yes. Alongside dynamic DMX beams and brand-color uplighting, we rig high-CRI 3200K–5600K LED Fresnel front key lights so speakers look sharp and natural on 4K live streams and photography.'
      },
      {
        question: 'Can your FOH sound desk supply a clean zero-echo audio feed for Zoom or YouTube live streaming?',
        answer: 'Yes. Every AV Live digital mixing console outputs an isolated, properly compressed broadcast bus and Mix-Minus return path so online audiences hear studio-grade audio without room echo.'
      },
      {
        question: 'Do you bundle line-array sound and lighting with SMD LED walls and 3D hologram stages?',
        answer: 'Yes. Bundling SMD LED screens, concert line-array PA, DMX lighting, and broadcast switching under one AV Live contract eliminates vendor finger-pointing and cuts total production costs by 25%–35%.'
      }
    ],
    ssrLinks: [
      { href: '/smd-led-screen-wall-rental-pakistan', label: 'SMD LED Screen Wall Rental (P2.6 / P3.9)' },
      { href: '/av-equipment-rental', label: 'All-In-One AV Equipment Rental Pakistan' },
      { href: '/3d-hologram', label: '3D Hologram Stage & Projection Mapping' },
      { href: '/case-studies/f-plus-cricket-launch-expo-center-lahore', label: 'Case Study: Expo Center Lahore Arena Sound & Lighting' },
      { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
      { href: '/room-designer', label: '3D Event Stage Designer' }
    ],
    image: '/images/projects/pharma-symposium-dmx-smd-stage.webp',
    imageAlt: 'Corporate stage DMX intelligent lighting truss and line-array sound setup in Pakistan'
  },
  'agm-shareholder-meeting-live-streaming': {
    slug: 'agm-shareholder-meeting-live-streaming',
    title: 'SECP Hybrid AGM & Shareholder Live Streaming Pakistan | AV Live',
    description: 'SECP-compliant hybrid AGM and corporate townhall live streaming in Pakistan with bonded dual-ISP failover, SDI backup, and Mix-Minus Q&A.',
    keywords: 'agm live streaming services pakistan, hybrid agm management company, corporate townhall webcast pakistan, virtual shareholder meeting setup, secp compliant agm live stream, AV Live',
    heroHeading: 'SECP-Compliant Hybrid AGM & Shareholder Meeting Live Streaming in Pakistan',
    heroSubheading: 'Engineered for listed PSX companies, commercial banks, insurance groups, and corporate secretaries requiring zero-downtime hybrid Annual General Meetings (AGMs), EOGMs, and multi-branch townhalls with bonded internet failover and verifiable master recording.',
    pillar: 'Event Management',
    primaryCtaText: 'Request Hybrid AGM Technical Proposal',
    primaryCtaLink: '/event-quote',
    locationCta: 'Proven AGM Broadcast Crews in Karachi (I.I. Chundrigar), Lahore (Gulberg) & Islamabad',
    answerFirstVerdict:
      'AV Live Communications delivers SECP-compliant hybrid AGM and EOGM live streaming across Pakistan from Rs. 185,000 to Rs. 580,000—integrating multi-camera 4K SDI switching, Bosch chairman/board microphones, Mix-Minus shareholder Q&A audio over Zoom/Webex, dual-ISP fiber + 4G/5G bonded failover routers, UPS power backup, and archival ISO master recording.',
    schemaType: 'Service',
    priceLowPkr: 185000,
    priceHighPkr: 580000,
    comparisonTable: {
      caption: '2026 SECP Hybrid AGM & Corporate Townhall Broadcast Packages in Pakistan (PKR)',
      headers: ['AGM / Townhall Tier', 'Camera, Audio & Switching Stack', 'Redundancy & SECP Deliverables', 'Reference Package (PKR)'],
      rows: [
        ['Boardroom Hybrid AGM / EOGM', '2× 4K PTZ Cameras + ATEM Switcher + Bosch Table Mics + Zoom Bridge', 'Dual-ISP 4G/5G Failover + Local Master Recording + Standby Engineer', 'Rs. 185,000 – Rs. 285,000'],
        ['Hotel Ballroom PSX Listed AGM', '3× 4K SDI Cameras + P2.6 SMD Backdrop + Fold-Flat Teleprompter + Mix-Minus', 'Bonded Internet + Dual Encoders + UPS Backup + E-Voting Slide Overlay', 'Rs. 340,000 – Rs. 580,000'],
        ['Multi-City Corporate Townhall (LHR/KHI/ISB)', 'Synchronized 3-City Studio Uplinks + Live Two-Way Executive Panels', 'Dedicated Control Desk per City + AES-256 Private Stream Portal', 'Rs. 650,000 – Rs. 1,450,000']
      ]
    },
    features: [
      'Full SECP Hybrid AGM Technical Compliance — Verified Shareholder Verification & Clean Archive Recording',
      'Triple-Layer Redundancy: Primary Venue Fiber + Bonded Multi-SIM 4G/5G Failover + Dual Hardware Encoders',
      'Zero-Echo Mix-Minus Audio Routing Between Head-Table Chairman Mics & Remote Shareholders on Zoom/Teams',
      'Pure Sine-Wave Online UPS Backing Up Cameras, Switchers, Audio DSP & Streaming Routers Against Power Dips',
      'Live Financial Presentation Picture-in-Picture (PiP), Voting Resolution Slates & On-Site Pre-AGM Rehearsal'
    ],
    faqs: [
      {
        question: 'Do you provide backup generators, UPS power, and bonded internet for hybrid AGMs in Pakistan?',
        answer: 'Yes. Every hybrid AGM kit runs through online UPS battery backup so hotel power changeovers never interrupt the broadcast, paired with a bonded multi-carrier 4G/5G failover router backing up the venue fiber line.'
      },
      {
        question: 'Can remote shareholders ask live audio/video questions during our SECP hybrid AGM without echo?',
        answer: 'Yes. Our broadcast audio engineers configure dedicated Mix-Minus routing so remote shareholders on Zoom or Teams are heard clearly in the hotel ballroom while speaking with the Board Chairman with zero acoustic feedback.'
      },
      {
        question: 'How does AV Live handle confidential financial slides and shareholder access control?',
        answer: 'We configure password/waiting-room verification with your Company Secretary or share registrar (CDC/THK), display crisp 1080p/4K financial decks via hardware capture, and deliver encrypted local master recordings immediately after adjournment.'
      },
      {
        question: 'How far in advance do your engineers set up and rehearse before a listed company AGM?',
        answer: 'For hotel ballroom AGMs in Karachi, Lahore, or Islamabad, our team completes physical load-in the evening prior and conducts a full signal, audio, internet failover, and Chairman rehearsal at least 2 hours before start time.'
      }
    ],
    ssrLinks: [
      { href: '/services/hybrid-events', label: 'Hybrid Event Production & Broadcast Signal Flow' },
      { href: '/virtual-event-platform-pakistan', label: 'Virtual & Hybrid Event Platform Pakistan' },
      { href: '/live-streaming-services', label: 'Multi-Camera Live Streaming Services' },
      { href: '/karachi', label: 'Karachi Banking & Listed Corporate AGM Production' },
      { href: '/video-conference-equipment-rental', label: 'Boardroom Video Conference Equipment Rental' },
      { href: '/room-designer', label: '3D Stage & Ballroom Layout Designer' }
    ],
    image: '/images/projects/broadcast-switcher-foh-desk.webp',
    imageAlt: 'ATEM and vMix multi-camera broadcast switching desk for SECP hybrid AGM live streaming in Pakistan'
  },
  'live-surgery-medical-conference-broadcast': {
    slug: 'live-surgery-medical-conference-broadcast',
    title: 'Live Surgery & Medical Conference Broadcast Pakistan | AV Live',
    description: 'Ultra-low-latency 4K hospital-to-auditorium live surgery broadcast & two-way medical conference AV across Lahore, Karachi & Islamabad.',
    keywords: 'live surgery broadcast pakistan, medical conference live streaming, operating theater to auditorium av setup, two-way surgical webcast, cme medical congress av pakistan, AV Live',
    heroHeading: 'Live Surgery & Medical Conference 4K Broadcast Solutions in Pakistan',
    heroSubheading: 'Engineered for surgical societies, teaching hospitals, cardiology/gastroenterology congresses, and pharmaceutical CME symposiums requiring sterile operating-theater 4K endoscopic capture, sub-second two-way surgeon Q&A, and encrypted multi-city distribution.',
    pillar: 'Event Management',
    primaryCtaText: 'Book Medical Broadcast Engineering Audit',
    primaryCtaLink: '/event-quote',
    locationCta: 'Proven Medical Congress Crew Across Lahore, Karachi & Islamabad Teaching Hospitals',
    answerFirstVerdict:
      'AV Live Communications engineers hospital-to-auditorium live surgery broadcasts across Pakistan from Rs. 240,000 to Rs. 750,000—capturing lossless 4K/1080p60 12G-SDI feeds directly from laparoscopic, endoscopic, C-arm, and operating-microscope towers with sub-second SRT transmission to hotel auditoriums for real-time two-way surgeon-to-moderator Q&A.',
    schemaType: 'Service',
    priceLowPkr: 240000,
    priceHighPkr: 750000,
    comparisonTable: {
      caption: '2026 Live Surgery & Medical CME Congress Broadcast Packages in Pakistan (PKR)',
      headers: ['Medical Broadcast Architecture', 'OT Capture & Transmission Spec', 'Auditorium Display & Two-Way Audio', 'Reference Package (PKR)'],
      rows: [
        ['In-Hospital OT to Auditorium (Fiber / SDI)', 'Direct 12G-SDI Endoscope/Microscope Tap + Overhead 4K PTZ', 'Zero-Latency Fiber Link + Sterile Wireless Surgeon Headset', 'Rs. 240,000 – Rs. 390,000 / Day'],
        ['Hospital OT to 5-Star Hotel Congress Hall', 'Dual-Feed Clinical Scope + Room Cam via Encrypted SRT Bonded Link', 'Sub-Second Two-Way Panel Q&A + P2.6 SMD LED Medical Grade Wall', 'Rs. 380,000 – Rs. 680,000 / Day'],
        ['Multi-Center International Surgical Congress', '2–4 Simultaneous Operating Theaters + Overseas Faculty Panel', 'Multi-Track Switching + Encrypted CME Portal + Full 4K Archive', 'Rs. 750,000 – Rs. 1,650,000']
      ]
    },
    features: [
      'Direct Clean SDI / DVI / HDMI Capture from Karl Storz, Olympus, Stryker & Zeiss Clinical Towers',
      'Sub-Second Encrypted SRT Transmission Over Dual-ISP Fiber + Bonded 4G/5G Backup',
      'Sterile-Protocol Operating Theater Wireless Headsets for Real-Time Surgeon & Panel Dialogue',
      'Picture-in-Picture Quad Layouts Showing Endoscopic Feed, Vitals Monitor & Overhead Surgeon View',
      'Proven Execution for Pakistan Society of Gastroenterology (PSG), PPS, Ferozsons, Novo Nordisk & Servier'
    ],
    faqs: [
      {
        question: 'How do you connect hospital operating theater medical towers to a hotel conference hall without delay?',
        answer: 'We tap clean 1080p60/4K SDI or DVI outputs directly from laparoscopic, endoscopic, or microscope processors into hardware SRT encoders over dedicated fiber backed by bonded 4G/5G modems—achieving sub-second latency for natural two-way surgeon Q&A.'
      },
      {
        question: 'Do your engineers follow hospital sterile operating theater protocols?',
        answer: 'Yes. All video encoding and audio intercom racks are staged outside the sterile field using medical-grade isolated cabling, while the operating surgeon wears a lightweight sterilized wireless lapel or ear-set mic for hands-free dialogue.'
      },
      {
        question: 'Can the auditorium see both the laparoscopic feed and the surgeon’s hand/room angle simultaneously?',
        answer: 'Yes. Our broadcast switchers composite dual or triple views (clinical scope feed + overhead 4K PTZ camera + patient vitals/fluoroscopy feed) onto a high-contrast P2.6 SMD LED wall so delegates miss zero anatomical detail.'
      },
      {
        question: 'Can you stream live medical conferences securely only to verified doctors and pharma delegates?',
        answer: 'Yes. We protect clinical broadcasts using AES-256 encrypted streams, passcode/registration-gated viewing portals, and HIPAA/patient-privacy anonymized video slates.'
      }
    ],
    ssrLinks: [
      { href: '/services/hybrid-events', label: 'Hybrid Event & Medical Congress Production' },
      { href: '/smd-led-screen-wall-rental-pakistan', label: 'High-Contrast P2.6 SMD LED Walls for Clinical Imaging' },
      { href: '/agm-shareholder-meeting-live-streaming', label: 'High-Redundancy Corporate & AGM Webcasting' },
      { href: '/live-streaming-services', label: 'Multi-Camera Live Streaming Services Pakistan' },
      { href: '/event-management-in-pakistan', label: 'Event Management in Pakistan Pillar' },
      { href: '/room-designer', label: '3D Auditorium AV & Display Planner' }
    ],
    image: '/images/projects/psg-gastroenterology-congress.webp',
    imageAlt: 'Live medical conference and clinical broadcast auditorium setup by AV Live in Pakistan'
  }
};

export const SMD_COST_GUIDE_SPEC = {
  slug: 'smd-led-wall-rental-cost-pakistan',
  path: '/guides/smd-led-wall-rental-cost-pakistan',
  title: 'SMD LED Wall Rental Cost in Pakistan (2026 PKR/Sq.Ft Guide) | AV Live',
  description: '2026 SMD LED wall rental cost in Pakistan per sq.ft: P2.6 indoor vs P3.9 outdoor PKR rates, viewing distance guide, trussing & processor breakdown.',
  h1: 'SMD LED Wall Rental Cost in Pakistan (2026 Per-Sq.Ft PKR & Pixel Pitch Guide)',
  publishedIso: '2026-05-20',
  image: '/images/projects/ballroom-smd-stage.webp',
  imageAlt: '2026 SMD LED wall rental cost guide and P2.6 indoor stage deployment in Pakistan',
  answerFirstVerdict:
    'In 2026, commercial SMD LED video wall rentals in Pakistan cost Rs. 350 to Rs. 650 per sq.ft per day depending on pixel pitch, indoor vs. IP65 outdoor rating, refresh rate (1920Hz vs. 3840Hz broadcast-grade), and structural truss requirements. A standard 20ft × 10ft (200 sq.ft) P2.6 corporate ballroom stage wall costs Rs. 135,000 to Rs. 195,000/day turnkey with Novastar 4K processing and an on-site engineer.',
  rateRows: [
    ['P2.6 Indoor Fine-Pitch (3840Hz)', '8 ft – 100 ft', 'Corporate Conferences, TV Studios, Curved Stages', 'Rs. 500 – Rs. 650 / sq.ft'],
    ['P2.9 / P3.9 Indoor Standard (3840Hz)', '12 ft – 150 ft', 'Hotel Galas, Expo Booths, Wedding/Corporate Backdrops', 'Rs. 380 – Rs. 480 / sq.ft'],
    ['P3.9 Outdoor IP65 Daylight (5000 Nits)', '13 ft – 200 ft', 'Outdoor Concerts, Sports Screenings, Public Summits', 'Rs. 450 – Rs. 600 / sq.ft'],
    ['P4.8 Outdoor Economy Screen', '16 ft – 250 ft', 'Large Perimeter & Festival Viewing Screens', 'Rs. 350 – Rs. 430 / sq.ft']
  ],
  stagePackageRows: [
    ['Small Ballroom (12ft × 8ft = 96 sq.ft)', 'P2.6 Indoor', '100–200 Guests', 'Rs. 85,000 – Rs. 115,000 / Day'],
    ['Standard Corporate Stage (20ft × 10ft = 200 sq.ft)', 'P2.6 Indoor', '250–500 Guests', 'Rs. 135,000 – Rs. 195,000 / Day'],
    ['Widescreen / Curved Plenary (32ft × 12ft = 384 sq.ft)', 'P2.6 Curved', '600–1,200 Guests', 'Rs. 240,000 – Rs. 360,000 / Day'],
    ['Expo Arena Mega Wall (48ft × 14ft = 672 sq.ft)', 'P2.6 / P3.9', '1,500–3,000+ Guests', 'Rs. 390,000 – Rs. 620,000 / Day']
  ],
  faqs: [
    {
      question: 'Why do two vendors quote wildly different per-sq-ft prices for SMD LED walls in Pakistan?',
      answer: 'Cheap Rs. 200–250/sq.ft quotes typically use aged 1920Hz P4/P5 panels with mismatched color batches and dark flicker lines on cameras, plus hidden extra fees for aluminum trussing, Novastar processors, and transport. Always verify 3840Hz refresh rate and all-inclusive turnkey delivery.'
    },
    {
      question: 'How do I calculate the right SMD LED screen size for my hotel ballroom or exhibition hall?',
      answer: 'As an engineering rule, screen height should be at least 1/6th of the distance to the back row of delegates, and pixel pitch in millimeters roughly equals the minimum comfortable viewing distance in meters (e.g., P2.6 ≈ 2.6 meters / 8.5 feet).'
    },
    {
      question: 'Are multi-day exhibition discounts available for 3-day expos at Expo Center Lahore or Karachi?',
      answer: 'Yes. Because load-in, truss rigging, and calibration happen on Day 1, AV Live offers 30%–45% discounted daily rates on Days 2 and 3 for multi-day trade shows and medical congresses.'
    },
    {
      question: 'Does the PKR rental rate include FBR GST invoicing for corporate procurement?',
      answer: 'AV Live quotes transparently in PKR with separate line items for equipment rental, rigging/logistics, standby engineering, and applicable FBR/PRA/SRB sales tax documentation.'
    }
  ]
};

export const BLUEPRINT_SINGLE_HOP_301_ALIASES: Record<string, string> = {
  '/video-conferencing-solutions-pakistan': '/video-conference-in-pakistan',
  '/poly-video-conferencing-pakistan': '/brands/poly',
  '/cisco-webex-room-systems-pakistan': '/brands/cisco',
  '/logitech-video-conferencing-pakistan': '/brands/logitech',
  '/horion-interactive-flat-panels-pakistan': '/brands/horion',
  '/boardroom-huddle-auditorium-av-setup': '/video-conference',
  '/av-equipment-rental-pakistan': '/av-equipment-rental',
  '/video-conferencing-equipment-rental': '/video-conference-equipment-rental',
  '/3d-hologram-stage-projection-mapping-rental': '/3d-hologram',
  '/hybrid-event-management-pakistan': '/services/hybrid-events',
  '/esports-tournament-arena-production': '/esports',
  '/locations': '/lahore',
  '/locations/event-management-av-rental-lahore': '/lahore',
  '/locations/event-management-av-rental-karachi': '/karachi',
  '/locations/event-management-av-rental-islamabad': '/islamabad',
  '/guides/video-conferencing-systems-price-pakistan': '/blog/video-conferencing-solutions-pakistan-2026-buyers-guide',
  '/guides/poly-studio-x52-vs-logitech-rally-bar': '/compare/poly-vs-logitech-pakistan'
};

export function buildDualOfficeLocalBusinessGraph() {
  return [
    {
      '@type': 'Organization',
      '@id': 'https://avlive.com.pk/#organization',
      name: 'AV Live Communications',
      alternateName: 'AV Live Communications (Pvt) Ltd',
      url: 'https://avlive.com.pk',
      logo: 'https://avlive.com.pk/logo.png',
      foundingDate: '2011',
      telephone: '+92-321-4256263',
      contactPoint: [
        {
          '@type': 'ContactPoint',
          telephone: '+92-321-4256263',
          contactType: 'sales',
          areaServed: 'PK',
          availableLanguage: ['en', 'ur']
        },
        {
          '@type': 'ContactPoint',
          telephone: '+92-339-0000921',
          contactType: 'customer service',
          areaServed: 'PK',
          availableLanguage: ['en', 'ur']
        }
      ],
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Johar Town Block N',
        addressLocality: 'Lahore',
        addressRegion: 'Punjab',
        postalCode: '54782',
        addressCountry: 'PK'
      }
    },
    ...AV_LIVE_OFFICES.map((office) => ({
      '@type': 'LocalBusiness',
      '@id': office.id,
      name: office.name,
      url: `https://avlive.com.pk/${office.city.toLowerCase()}`,
      image: 'https://avlive.com.pk/og-image.jpg',
      telephone: [office.telephonePrimary, office.telephoneSecondary],
      priceRange: 'PKR 35,000 - PKR 4,500,000',
      parentOrganization: { '@id': 'https://avlive.com.pk/#organization' },
      address: {
        '@type': 'PostalAddress',
        streetAddress: office.streetAddress,
        addressLocality: office.addressLocality,
        addressRegion: office.addressRegion,
        postalCode: office.postalCode,
        addressCountry: 'PK'
      },
      areaServed: [office.city, 'Pakistan']
    }))
  ];
}

export function getCaseStudyBySlug(slug: string): CaseStudyRecord | undefined {
  const clean = (slug || '').trim().toLowerCase();
  return CASE_STUDIES_CATALOG.find((item) => item.slug === clean);
}

