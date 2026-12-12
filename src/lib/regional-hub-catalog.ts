export type RegionalHubKey = 'islamabad' | 'lahore';

export type HardwareRoomTier = 'huddle' | 'medium' | 'executive' | 'auditorium';
export type HardwareAvailabilityCode = 'same-day' | 'demo-ready' | 'next-day';

export interface RegionalHardwareItem {
  slug: string;
  name: string;
  brand: string;
  mpn: string;
  roomTier: HardwareRoomTier;
  roomCapacity: string;
  pricePkr: number;
  regularPricePkr?: number;
  availabilityCode: HardwareAvailabilityCode;
  availabilityLabel: string;
  warehouseMarker: string;
  dispatchWindow: string;
  platformSupport: string;
  procurementNote: string;
}

export interface RegionalCaseStudyCard {
  title: string;
  district: string;
  sector: string;
  image: string;
  imageAlt: string;
  headlineMetric: string;
  summary: string;
  hardwareStack: Array<{ label: string; href: string }>;
  detailHref?: string;
}

export interface RegionalCapabilityItem {
  number: string;
  title: string;
  outcome: string;
  detail: string;
  span: 'wide' | 'narrow';
}

export interface RegionalOfficeEntity {
  id: string;
  name: string;
  shortCity: 'Islamabad' | 'Lahore';
  areaLabel: string;
  streetAddress: string;
  addressLocality: string;
  addressRegion: string;
  postalCode: string;
  addressCountry: 'PK';
  latitude: number;
  longitude: number;
  telephonePrimary: string;
  telephoneSecondary: string;
  email: string;
  openingHoursDisplay: string;
  openingHoursSchema: string;
  coveredDistricts: string[];
  dispatchSla: string;
  facilityNote: string;
  officeImage: string;
  officeImageAlt: string;
}

export interface RegionalHubProfile {
  key: RegionalHubKey;
  slug: string;
  canonicalUrl: string;
  title: string;
  description: string;
  keywords: string;
  heroKicker: string;
  heroHeading: string;
  heroSubheading: string;
  heroImage: string;
  heroImageAlt: string;
  heroCaption: string;
  primaryCtaText: string;
  primaryCtaAnchor: string;
  answerFirstVerdict: string;
  office: RegionalOfficeEntity;
  capabilities: RegionalCapabilityItem[];
  hardwareAvailability: RegionalHardwareItem[];
  localCaseStudies: RegionalCaseStudyCard[];
  districtPricingTable: {
    caption: string;
    headers: string[];
    rows: string[][];
  };
  faqs: Array<{ question: string; answer: string }>;
  siblingHub: { label: string; path: string; summary: string };
  relatedLinks: Array<{ href: string; label: string }>;
}

export interface MonthlyDemandPoint {
  month: string;
  islamabad: number;
  lahore: number;
  punjabCorridor: number;
  note: string;
}

export interface SectorDemandPoint {
  sector: string;
  islamabad: number;
  lahore: number;
  driver: string;
}

export interface HardwareTierPoint {
  tier: string;
  islamabad: number;
  lahore: number;
  budgetRange: string;
  topModels: string;
}

/**
 * Grounded 2025–2026 Pakistan regional video conferencing demand index (0–100 relative search & B2B RFP momentum)
 * synthesizing Google Trends regional interest across Islamabad Capital Territory, Lahore, and Greater Punjab.
 */
export const REGIONAL_MARKET_INSIGHTS = {
  periodLabel: 'Dec 2025 – Nov 2026',
  sourceNote:
    'Indexed 0–100 relative search & enterprise tender momentum synthesized from Google Trends Pakistan regional interest (ICT & Punjab) and AV Live B2B BoQ demand across federal EPADS, corporate, and university sectors.',
  summaryMetrics: [
    {
      label: 'Islamabad Peak Index',
      value: '96 / 100',
      context: 'Q2 & Q4 federal EPADS / PPRA procurement cycles'
    },
    {
      label: 'Lahore Peak Index',
      value: '100 / 100',
      context: 'Gulberg, DHA, Arfa STP & HEC campus rollouts'
    },
    {
      label: 'YoY Regional Lift',
      value: '+38%',
      context: 'Combined ICT & Punjab enterprise boardroom demand'
    },
    {
      label: 'Top Platform Split',
      value: '54% Teams · 34% Zoom',
      context: '12% encrypted on-premises Cisco/Poly SIP & H.323'
    }
  ],
  monthlyTrend: [
    { month: 'Dec', islamabad: 68, lahore: 74, punjabCorridor: 48, note: 'Year-end corporate capex approvals' },
    { month: 'Jan', islamabad: 72, lahore: 81, punjabCorridor: 52, note: 'Q1 corporate HQ & IT park boardroom upgrades' },
    { month: 'Feb', islamabad: 79, lahore: 85, punjabCorridor: 56, note: 'Spring summit & hybrid townhall bookings' },
    { month: 'Mar', islamabad: 84, lahore: 88, punjabCorridor: 61, note: 'Federal ministry EPADS technical bid window' },
    { month: 'Apr', islamabad: 88, lahore: 84, punjabCorridor: 64, note: 'Diplomatic & multilateral forum season in ICT' },
    { month: 'May', islamabad: 95, lahore: 89, punjabCorridor: 69, note: 'Pre-FY close PPRA tender execution surge' },
    { month: 'Jun', islamabad: 96, lahore: 91, punjabCorridor: 72, note: 'Fiscal year-end government & HEC disbursements' },
    { month: 'Jul', islamabad: 76, lahore: 83, punjabCorridor: 60, note: 'New fiscal year planning & site surveys' },
    { month: 'Aug', islamabad: 81, lahore: 90, punjabCorridor: 66, note: 'HEC fall semester smart-classroom rollouts' },
    { month: 'Sep', islamabad: 87, lahore: 94, punjabCorridor: 71, note: 'Corporate Q3 multi-branch boardroom expansion' },
    { month: 'Oct', islamabad: 92, lahore: 97, punjabCorridor: 76, note: 'Peak trade expo, AGM & industrial buyer calls' },
    { month: 'Nov', islamabad: 94, lahore: 100, punjabCorridor: 81, note: 'Highest combined Islamabad & Lahore VC search demand' }
  ] as MonthlyDemandPoint[],
  sectorDemand: [
    {
      sector: 'Federal & EPADS / PPRA',
      islamabad: 42,
      lahore: 14,
      driver: 'Ministries, regulators & encrypted SIP/H.323 codecs'
    },
    {
      sector: 'Corporate & Banking HQs',
      islamabad: 19,
      lahore: 33,
      driver: 'Gulberg, DHA, Blue Area & multi-branch MTR rooms'
    },
    {
      sector: 'IT Parks & Software Houses',
      islamabad: 14,
      lahore: 24,
      driver: 'Arfa STP, Johar Town & I-8 agile huddle bars'
    },
    {
      sector: 'Diplomatic & Multilateral',
      islamabad: 16,
      lahore: 4,
      driver: 'Embassy & UN hybrid forums with interpretation'
    },
    {
      sector: 'HEC Universities & Medical',
      islamabad: 9,
      lahore: 15,
      driver: 'Hybrid lecture halls & clinical telemedicine bridges'
    },
    {
      sector: 'Industrial & Export Hubs',
      islamabad: 0,
      lahore: 10,
      driver: 'Sundar, Faisalabad & Sialkot buyer demo rooms'
    }
  ] as SectorDemandPoint[],
  hardwareTiers: [
    {
      tier: 'Huddle USB Bars (2–6 Pax)',
      islamabad: 18,
      lahore: 26,
      budgetRange: 'Rs. 175k – Rs. 320k',
      topModels: 'Poly Studio USB, Logitech Rally Bar Mini'
    },
    {
      tier: 'Medium 4K Bars (6–14 Pax)',
      islamabad: 34,
      lahore: 41,
      budgetRange: 'Rs. 399k – Rs. 1.2M',
      topModels: 'Poly Studio X50+TC8, Rally Bar, Cisco Room Bar'
    },
    {
      tier: 'Executive Dual-Lens (14–28 Pax)',
      islamabad: 31,
      lahore: 23,
      budgetRange: 'Rs. 1.2M – Rs. 2.2M',
      topModels: 'Poly Studio X72, Polycom Group 500, Room Kit EQ'
    },
    {
      tier: 'Auditorium & Council (30+ Pax)',
      islamabad: 17,
      lahore: 10,
      budgetRange: 'Rs. 1.5M – Rs. 3.9M+',
      topModels: 'Cisco Room Kit Pro, Poly G7500 + Delegate Mics'
    }
  ] as HardwareTierPoint[]
};

export const REGIONAL_HUB_PROFILES: Record<RegionalHubKey, RegionalHubProfile> = {
  islamabad: {
    key: 'islamabad',
    slug: 'video-conference-in-islamabad',
    canonicalUrl: 'https://avlive.com.pk/video-conference-in-islamabad',
    title: 'Video Conference in Islamabad | Boardroom AV & EPADS | AV Live',
    description:
      'Enterprise video conference systems in Islamabad & Rawalpindi. HP Poly, Cisco Webex, Logitech Rally Bar & EPADS/PPRA boardrooms with Blue Area site surveys.',
    keywords:
      'video conference in islamabad, video conferencing system in islamabad, video conferencing solutions islamabad, boardroom setup islamabad, video conferencing equipment rental islamabad, EPADS PPRA video conferencing tender, Cisco Webex Islamabad, Poly Studio X72 Islamabad, Logitech Rally Bar Islamabad, Rawalpindi boardroom AV',
    heroKicker: 'Islamabad & Rawalpindi Regional Performance Hub · Blue Area Office',
    heroHeading: 'Video Conference in Islamabad & Rawalpindi',
    heroSubheading:
      'Engineered from Blue Area, Jinnah Avenue for federal ministries, Diplomatic Enclave missions, multilateral agencies, and corporate headquarters—with EPADS/PPRA tender compliance, OEM Manufacturer Authorization Letters (MAL), and verified Twin Cities hardware dispatch.',
    heroImage: '/images/projects/vissonic-delegate-boardroom.webp',
    heroImageAlt:
      'Executive ministry and diplomatic video conferencing boardroom with VISSONIC delegate microphones deployed by AV Live in Islamabad',
    heroCaption: 'Diplomatic & ministerial council boardroom integration · Islamabad',
    primaryCtaText: 'Book Blue Area Site Survey',
    primaryCtaAnchor: '#regional-survey-form',
    answerFirstVerdict:
      'In Islamabad and Rawalpindi, turnkey enterprise video conferencing systems start at Rs. 175,000 for USB huddle bars (Poly Studio USB / Logitech Rally Bar Mini), Rs. 399,000 to Rs. 1,452,500 for medium Microsoft Teams and Zoom boardrooms (Poly Studio X50+TC8, Logitech Rally Bar, Cisco Room Bar, Poly Studio X52 8D8K2AA), and Rs. 1,459,000 to Rs. 2,800,000+ for Red Zone federal ministry codecs (Poly G7500, Poly Studio X72 A4LZ8AA, Cisco Room Kit EQ/Pro) with full EPADS/PPRA Single Stage–Two Envelope bid support.',
    office: {
      id: 'https://avlive.com.pk/#office-islamabad',
      name: 'AV Live Communications — Islamabad Regional Performance Hub',
      shortCity: 'Islamabad',
      areaLabel: 'Islamabad Capital Territory & Rawalpindi',
      streetAddress: 'Blue Area, Jinnah Avenue',
      addressLocality: 'Islamabad',
      addressRegion: 'Islamabad Capital Territory',
      postalCode: '44000',
      addressCountry: 'PK',
      latitude: 33.7104,
      longitude: 73.0561,
      telephonePrimary: '+92-321-4256263',
      telephoneSecondary: '+92-339-0000921',
      email: 'sales@avlive.com.pk',
      openingHoursDisplay: 'Mon – Sat · 09:30 AM – 07:00 PM PKT',
      openingHoursSchema: 'Mo-Sa 09:30-19:00',
      coveredDistricts: [
        'Blue Area (Jinnah Ave)',
        'Red Zone & Constitution Ave',
        'Diplomatic Enclave (G-5)',
        'F-6, F-7 & F-8 Sectors',
        'I-8, I-9 & G-9 Tech Zones',
        'Rawalpindi, Chaklala & DHA ISB'
      ],
      dispatchSla: '15-Minute Engineering Callback · 4-Hour Twin Cities On-Site SLA',
      facilityNote:
        'Security-cleared engineering crew available for ministry, embassy, UN, and defense facility clearances with live demo kits dispatched directly from Blue Area.',
      officeImage: '/images/projects/world-bank-president-stage.webp',
      officeImageAlt:
        'World Bank and multilateral diplomatic forum audio-visual bridge executed by AV Live in Islamabad'
    },
    capabilities: [
      {
        number: '01.',
        title: 'EPADS & PPRA Federal Tender Engineering',
        outcome: 'Compliant Single Stage–Two Envelope technical & financial packages within 24 hours',
        detail:
          'Active FBR NTN/STRN registration, direct OEM Manufacturer Authorization Letters (MAL) for HP Poly, Cisco, Logitech, and Bosch, plus serialized hardware warranty certificates built for federal procurement audits.',
        span: 'wide'
      },
      {
        number: '02.',
        title: 'Encrypted SIP/H.323 & Air-Gapped Codecs',
        outcome: 'AES-256 on-premises & hybrid interoperability for sensitive briefing rooms',
        detail:
          'Commission Cisco Room Kit EQ/Pro, Polycom Group 500, and Poly G7500 codecs integrated with VISSONIC and Bosch digital delegate microphones for zero-leak diplomatic and defense calls.',
        span: 'narrow'
      },
      {
        number: '03.',
        title: 'Complimentary Blue Area RT60 Acoustic Surveys',
        outcome: 'Measured camera sightlines, glass-wall reverberation & VLAN QoS audit before quoting',
        detail:
          'Our Islamabad engineers inspect table length, ambient HVAC noise, and dual-display mounting heights across F-sectors, G-5, and Rawalpindi before locking your Bill of Quantities.',
        span: 'narrow'
      },
      {
        number: '04.',
        title: 'Diplomatic Summit Rental & 4-Hour Hot-Swap SLA',
        outcome: 'Rapid-deploy Poly/Logitech flypacks at Serena, Marriott & Jinnah Convention Centre',
        detail:
          'Short-term hybrid bridging kits from Rs. 45,000/day with standby broadcast engineers, backed by Twin Cities loaner swap inventory for annual maintenance (AMC) clients.',
        span: 'wide'
      }
    ],
    hardwareAvailability: [
      {
        slug: 'cisco-room-kit-eq-pakistan',
        name: 'Cisco Room Kit EQ (Quad Camera + Codec EQ)',
        brand: 'Cisco',
        mpn: 'CS-KIT-EQ-K9',
        roomTier: 'executive',
        roomCapacity: '16–28 Seats · Ministry & Diplomatic',
        pricePkr: 2200000,
        regularPricePkr: 3800000,
        availabilityCode: 'same-day',
        availabilityLabel: 'In Regional Stock · EPADS Ready',
        warehouseMarker: 'Islamabad Priority Allocation · 24h Commissioning',
        dispatchWindow: '24–48h Turnkey Install',
        platformSupport: 'Webex · Native Teams Rooms · H.323/SIP',
        procurementNote: 'OEM MAL & FBR GST Invoice Included'
      },
      {
        slug: 'poly-studio-x72-pakistan',
        name: 'HP Poly Studio X72 Dual-4K Boardroom Bar',
        brand: 'HP Poly',
        mpn: 'A4LZ8AA',
        roomTier: 'executive',
        roomCapacity: '14–24 Seats · Dual 20MP Lenses',
        pricePkr: 2282500,
        regularPricePkr: 2282500,
        availabilityCode: 'demo-ready',
        availabilityLabel: 'Blue Area Demo Unit Available',
        warehouseMarker: 'Islamabad Demo Kit · Same-Week Install',
        dispatchWindow: '24h Site Demo / 48h Install',
        platformSupport: 'Native Teams Rooms · Zoom Rooms · BYOD',
        procurementNote: 'DirectorAI + NoiseBlockAI'
      },
      {
        slug: 'polycom-realpresence-group-500-pakistan',
        name: 'Polycom RealPresence Group 500 (12x PTZ)',
        brand: 'Polycom',
        mpn: '7200-64550-001',
        roomTier: 'executive',
        roomCapacity: '14–26 Seats · Legacy H.323/SIP Standard',
        pricePkr: 515000,
        regularPricePkr: 650000,
        availabilityCode: 'same-day',
        availabilityLabel: 'Ready in Regional Stock',
        warehouseMarker: 'Twin Cities Same-Day Dispatch',
        dispatchWindow: 'Same-Day Delivery',
        platformSupport: 'Encrypted SIP / H.323 · MCU Bridge Ready',
        procurementNote: 'Federal & Public Sector Standard'
      },
      {
        slug: 'cisco-room-bar-pakistan',
        name: 'Cisco Room Bar (CS-BAR-T-K9)',
        brand: 'Cisco',
        mpn: 'CS-BAR-T-K9',
        roomTier: 'medium',
        roomCapacity: '6–12 Seats · Blue Area Offices',
        pricePkr: 749210,
        regularPricePkr: 777010,
        availabilityCode: 'next-day',
        availabilityLabel: '24h Islamabad Dispatch',
        warehouseMarker: 'Serialized Stock · Lahore-to-ISB Overnight',
        dispatchWindow: '24h Delivery & Setup',
        platformSupport: 'Webex · Native Microsoft Teams Rooms',
        procurementNote: 'Zero-Touch Control Hub Ready'
      },
      {
        slug: 'logitech-rally-bar-pakistan',
        name: 'Logitech Rally Bar (Motorized 15x HD PTZ)',
        brand: 'Logitech',
        mpn: '960-001308',
        roomTier: 'medium',
        roomCapacity: '8–16 Seats · Corporate Boardrooms',
        pricePkr: 425000,
        regularPricePkr: 450000,
        availabilityCode: 'same-day',
        availabilityLabel: 'In Local Stock · Ready Now',
        warehouseMarker: 'Blue Area & Rawalpindi Same-Day Dispatch',
        dispatchWindow: 'Same-Day Dispatch',
        platformSupport: 'Zoom Rooms · Teams Rooms · USB Mode',
        procurementNote: 'Expandable to 4 Table Mic Pods'
      },
      {
        slug: 'poly-studio-x50-tc8-special-offer-pakistan',
        name: 'Poly Studio X50 4K + TC8 Touch Bundle',
        brand: 'HP Poly',
        mpn: '2215-86399-001',
        roomTier: 'medium',
        roomCapacity: '6–12 Seats · All-in-One Value Bundle',
        pricePkr: 399000,
        regularPricePkr: 850000,
        availabilityCode: 'same-day',
        availabilityLabel: 'Ready Stock · Free ISB Delivery',
        warehouseMarker: 'Promotional Corporate Bundle (Save 53%)',
        dispatchWindow: '24h Delivery & Commissioning',
        platformSupport: 'Native Zoom · Teams · Dual HDMI Out',
        procurementNote: 'Includes 8-Inch PoE TC8 Controller'
      },
      {
        slug: 'poly-studio-usb-video-bar-pakistan',
        name: 'Poly Studio USB 4K Huddle Video Bar',
        brand: 'HP Poly',
        mpn: '7200-85830-012',
        roomTier: 'huddle',
        roomCapacity: '2–6 Seats · Executive Cabins & Huddles',
        pricePkr: 175000,
        regularPricePkr: 185000,
        availabilityCode: 'same-day',
        availabilityLabel: 'In Local Stock · Ready Now',
        warehouseMarker: 'Blue Area Same-Day Pickup / Courier',
        dispatchWindow: 'Same-Day Dispatch',
        platformSupport: 'Plug-and-Play USB · Teams, Zoom & Meet',
        procurementNote: '120° FOV + Acoustic Fence'
      },
      {
        slug: 'cisco-room-kit-pro-pakistan',
        name: 'Cisco Webex Room Kit Pro (Quad Camera Bundle)',
        brand: 'Cisco',
        mpn: 'CS-KITPRO-K9',
        roomTier: 'auditorium',
        roomCapacity: '30–120+ Seats · Townhalls & Auditoriums',
        pricePkr: 2800000,
        regularPricePkr: 5300000,
        availabilityCode: 'next-day',
        availabilityLabel: 'Project Stock · Tender Ready',
        warehouseMarker: 'Custom Auditorium DSP + Delegate Mic Integration',
        dispatchWindow: '48–72h Engineered Rollout',
        platformSupport: 'Webex · Teams · 6x HDMI / SDI Inputs',
        procurementNote: 'Multi-Camera + Ceiling Mic Array'
      }
    ],
    localCaseStudies: [
      {
        title: 'World Bank & Meta Executive Policy Summit — Diplomatic Hybrid Bridge',
        district: 'Serena Hotel & Diplomatic Enclave, Islamabad',
        sector: 'Multilateral & Diplomatic',
        image: '/images/projects/world-bank-president-stage.webp',
        imageAlt:
          'World Bank and Meta diplomatic summit ballroom stage with encrypted video conferencing bridge in Islamabad',
        headlineMetric: '450+ Diplomatic Delegates · AES-256 Encrypted Bridge · 0ms Audio Echo',
        summary:
          'Unified ISO 4043 simultaneous interpretation booths, Bosch digital delegate gooseneck microphones, fold-flat podium teleprompters, and encrypted executive Zoom/SRT links connecting Islamabad to Washington, D.C. and Singapore headquarters.',
        hardwareStack: [
          { label: 'Bosch Conference Audio', href: '/product/bosch-paviro-pva-4cr12-pakistan' },
          { label: 'Fold-Flat Teleprompter', href: '/podium-teleprompter' },
          { label: 'Diplomatic Interpretation AV', href: '/simultaneous-interpretation-exhibition-av' }
        ],
        detailHref: '/case-studies/world-bank-meta-executive-summit-islamabad'
      },
      {
        title: 'Federal Sector Council Boardroom — VISSONIC Delegate & Dual-4K Telepresence',
        district: 'Red Zone & Blue Area, Islamabad',
        sector: 'Public Sector & Regulatory',
        image: '/images/projects/vissonic-delegate-boardroom.webp',
        imageAlt:
          'VISSONIC digital delegate council boardroom with automatic camera tracking deployed by AV Live in Islamabad',
        headlineMetric: '28-Seat Council Table · Auto-PTZ Speaker Recall · Encrypted H.323/SIP',
        summary:
          'Commissioned a 28-seat ministerial roundtable pairing digital chairman/delegate gooseneck microphones with optical PTZ speaker tracking, concealed floor-box power/HDMI cabling, and dual-mode SIP + Microsoft Teams Room bridging.',
        hardwareStack: [
          { label: 'Cisco Room Kit EQ', href: '/product/cisco-room-kit-eq-pakistan' },
          { label: 'Polycom Group 500', href: '/product/polycom-realpresence-group-500-pakistan' },
          { label: 'EPADS & PPRA Pricing', href: '/programs/government-education-pricing' }
        ]
      }
    ],
    districtPricingTable: {
      caption: '2026 Islamabad & Rawalpindi Video Conferencing Price & Sector Matrix (PKR)',
      headers: [
        'Islamabad / Rawalpindi Sector',
        'Recommended Video Conference Stack',
        'Procurement & Compliance Spec',
        'Reference Budget (PKR)'
      ],
      rows: [
        [
          'Blue Area, F-6, F-7 & G-8 Corporate Offices',
          'Poly Studio USB / X50+TC8 or Logitech Rally Bar (6–14 Pax)',
          'Native Microsoft Teams Rooms & Zoom Rooms · Same-Day Demo',
          'Rs. 175,000 – Rs. 750,000'
        ],
        [
          'Red Zone & Federal Ministries (EPADS/PPRA)',
          'Cisco Room Kit EQ/Plus, Polycom Group 500 or Poly G7500',
          'Encrypted SIP/H.323, FBR Active NTN/GST, OEM MAL & Warranty',
          'Rs. 515,000 – Rs. 2,800,000'
        ],
        [
          'Diplomatic Enclave, UN & Multilateral Agencies',
          'Dual-Lens Poly Studio X72 + Bosch/VISSONIC Delegate Mics',
          'AES-256 Encryption, ISO 4043 Interpretation & Cleared Crew',
          'Rs. 1,450,000 – Rs. 3,900,000'
        ],
        [
          'Rawalpindi, Chaklala & Defense Command Rooms',
          'Cisco Room Kit Pro + Dual 12x Optical PTZ + Ceiling Array',
          'Air-Gapped On-Premises SIP/H.323, 24/7 Hot-Swap SLA & AMC',
          'Rs. 1,900,000 – Rs. 4,500,000+'
        ],
        [
          'Serena, Marriott & Jinnah Convention Rentals',
          'Poly Studio X70 / Logitech Rally Bar Flypack + Standby Crew',
          'Daily Diplomatic Summit & Policy Forum Hybrid Bridge Rental',
          'Rs. 45,000 – Rs. 145,000 / Day'
        ]
      ]
    },
    faqs: [
      {
        question: 'How much does a boardroom video conferencing system cost in Islamabad in 2026?',
        answer:
          'Small 2–6 person huddle rooms in Blue Area or F-sectors start at Rs. 175,000 to Rs. 295,000 (Poly Studio USB, Logitech Rally Bar Mini). Medium 8–14 seat rooms range from Rs. 399,000 to Rs. 1,452,500 (Poly Studio X50+TC8, Logitech Rally Bar, Cisco Room Bar, Poly Studio X52), while 16–30 seat ministerial and diplomatic boardrooms range from Rs. 1,459,000 to Rs. 3,900,000+.'
      },
      {
        question: 'Does AV Live support EPADS and PPRA federal government tenders in Islamabad?',
        answer:
          'Yes. AV Live Communications is an FBR active taxpayer (NTN/STRN) supplying complete EPADS and PPRA Single Stage–Two Envelope technical proposals, compliant BoQs, Manufacturer Authorization Letters (MAL) for HP Poly, Cisco, Logitech, and Bosch, plus serialized official warranties.'
      },
      {
        question: 'Can you schedule a free on-site boardroom survey in Blue Area, G-5, or Rawalpindi?',
        answer:
          'Yes. Call 0321 425 6263 or 0339 0000 921 for a 15-minute engineering response and complimentary room measurement covering display viewing distances, glass-wall acoustic reverberation, network VLAN QoS, and table/ceiling microphone placement.'
      },
      {
        question: 'Do you rent video conferencing kits for short-term summits at Serena or Marriott Islamabad?',
        answer:
          'Yes. Our Islamabad hub deploys daily and weekly Poly, Logitech Rally Bar, and multi-camera hybrid Zoom/Teams bridging kits starting at Rs. 45,000/day with a dedicated on-site AV engineer.'
      }
    ],
    siblingHub: {
      label: 'Explore Lahore Regional Performance Hub',
      path: '/video-conference-in-lahore',
      summary: 'Johar Town Block N Experience Center, live hardware demos & same-day Lahore warehouse dispatch.'
    },
    relatedLinks: [
      { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan (National Pillar)' },
      { href: '/video-conference-in-lahore', label: 'Video Conference in Lahore (Johar Town HQ)' },
      { href: '/video-conference-in-punjab', label: 'Video Conference Across Punjab Cities' },
      { href: '/islamabad', label: 'AV Live Islamabad Event & AV Rental Hub' },
      { href: '/programs/government-education-pricing', label: 'EPADS, PPRA & Diplomatic Tender Desk' },
      { href: '/product/cisco-room-kit-eq-pakistan', label: 'Cisco Room Kit EQ (Federal & Diplomatic Spec)' },
      { href: '/product/poly-studio-x72-pakistan', label: 'HP Poly Studio X72 Dual-4K Boardroom Bar' },
      { href: '/video-conference-equipment-rental', label: 'Daily Video Conference Kit Rental Islamabad' },
      { href: '/room-designer', label: '3D Boardroom & Display Layout Designer' }
    ]
  },

  lahore: {
    key: 'lahore',
    slug: 'video-conference-in-lahore',
    canonicalUrl: 'https://avlive.com.pk/video-conference-in-lahore',
    title: 'Video Conference in Lahore | Poly, Cisco & Logitech | AV Live',
    description:
      'Video conferencing systems in Lahore with Johar Town Experience Center demos. Official HP Poly, Logitech Rally Bar, Cisco & Horion IFPs with same-day setup.',
    keywords:
      'video conference in lahore, video conferencing system in lahore, video conferencing equipment lahore, boardroom setup lahore, video conferencing system price in lahore, video conferencing equipment rental lahore, Poly Studio X52 Lahore, Logitech Rally Bar price Lahore, Horion interactive panel Lahore, Johar Town Gulberg DHA AV',
    heroKicker: 'Lahore Head Office & Experience Center · Johar Town Block N',
    heroHeading: 'Video Conference in Lahore: Live Demos & Turnkey Boardrooms',
    heroSubheading:
      'Compare live HP Poly, Logitech Rally Bar, Cisco Webex, and Horion 4K Interactive Flat Panels side-by-side at our Johar Town Block N Experience Center—backed by local warehouse stock, same-day dispatch across Gulberg, DHA, and Arfa STP, and in-house Lahore repair & SLA engineers.',
    heroImage: '/images/projects/multicity-teams-boardrooms.webp',
    heroImageAlt:
      'Multi-room Microsoft Teams and Zoom video conferencing boardroom deployment engineered by AV Live in Lahore',
    heroCaption: 'Enterprise multi-room Microsoft Teams & Zoom boardrooms · Lahore',
    primaryCtaText: 'Book Johar Town Live Demo',
    primaryCtaAnchor: '#regional-survey-form',
    answerFirstVerdict:
      'In Lahore, genuine enterprise video conferencing hardware stocked directly at AV Live’s Johar Town Block N warehouse starts at Rs. 175,000 for USB huddle bars (Poly Studio USB / Logitech Rally Bar Mini), Rs. 399,000 for the promotional Poly Studio X50 + TC8 touch bundle, Rs. 425,000 to Rs. 1,452,500 for medium boardrooms (Logitech Rally Bar, Cisco Room Bar, Poly Studio X52 8D8K2AA), and Rs. 2,200,000 to Rs. 2,800,000 for dual-lens C-suite rooms (Poly Studio X72 A4LZ8AA, Cisco Room Kit Plus/Pro) with same-day Lahore dispatch.',
    office: {
      id: 'https://avlive.com.pk/#office-lahore',
      name: 'AV Live Communications — Lahore Head Office & Experience Center',
      shortCity: 'Lahore',
      areaLabel: 'Greater Lahore & Central Punjab',
      streetAddress: 'Johar Town Block N',
      addressLocality: 'Lahore',
      addressRegion: 'Punjab',
      postalCode: '54782',
      addressCountry: 'PK',
      latitude: 31.4697,
      longitude: 74.2728,
      telephonePrimary: '+92-321-4256263',
      telephoneSecondary: '+92-339-0000921',
      email: 'sales@avlive.com.pk',
      openingHoursDisplay: 'Mon – Sat · 09:30 AM – 07:00 PM PKT',
      openingHoursSchema: 'Mo-Sa 09:30-19:00',
      coveredDistricts: [
        'Johar Town & Model Town',
        'Gulberg & Main Boulevard',
        'DHA Phases 1–8 & Cantt',
        'Arfa Software Technology Park',
        'Mall Road & Banking Corridor',
        'Sundar & Quaid-e-Azam Estates'
      ],
      dispatchSla: '15-Minute Callback SLA · Same-Day Warehouse Dispatch & 4-Hour Repair Swap',
      facilityNote:
        'Main national inventory warehouse, hands-on Poly/Logitech/Cisco/Horion live demo rooms, and dedicated boardroom camera repair & RMA calibration bench.',
      officeImage: '/images/projects/corporate-convention-hybrid-keynote-hall.webp',
      officeImageAlt:
        'Multi-campus hybrid university and corporate conference AV setup engineered by AV Live in Lahore'
    },
    capabilities: [
      {
        number: '01.',
        title: 'Johar Town Hands-On Comparison Experience Center',
        outcome: 'Test 4K AI speaker framing, NoiseBlockAI & Horion smart boards before signing a PO',
        detail:
          'Walk into our Johar Town Block N showroom to run live Zoom and Microsoft Teams test calls across Poly Studio X50/X52/X72, Logitech Rally Bar, Cisco Room Bar, and 65"–86" interactive displays.',
        span: 'wide'
      },
      {
        number: '02.',
        title: 'Same-Day Warehouse Stock & Rapid Commissioning',
        outcome: '24–48 hour installation across Gulberg, DHA, Arfa STP & industrial estates',
        detail:
          'Because serialized hardware sits in our local Lahore buffer warehouse, corporate teams avoid 4-week import wait times and receive concealed cabling, mounting, and VLAN QoS tuning immediately.',
        span: 'narrow'
      },
      {
        number: '03.',
        title: 'HEC Smart Classrooms & Interactive Display Integration',
        outcome: 'Zero-echo hybrid lecture halls with Horion 4K IFPs & optical auto-tracking PTZ',
        detail:
          'Trusted by Lahore universities and corporate academies for multi-campus video bridging, ceiling beamforming mic arrays, and one-cable USB-C BYOD faculty lecterns.',
        span: 'narrow'
      },
      {
        number: '04.',
        title: 'Dedicated Lahore Repair Bench & 4-Hour Hot-Swap AMC',
        outcome: 'In-house PTZ diagnostics, firmware recovery & loaner swap codecs in Lahore',
        detail:
          'Protect existing Polycom Group 500, Logitech Rally, and Cisco boardrooms with preventive quarterly calibration, genuine spare parts, and guaranteed 4-hour Lahore on-site recovery.',
        span: 'wide'
      }
    ],
    hardwareAvailability: [
      {
        slug: 'poly-studio-x50-tc8-special-offer-pakistan',
        name: 'Poly Studio X50 4K + TC8 Touch Controller Deal',
        brand: 'HP Poly',
        mpn: '2215-86399-001',
        roomTier: 'medium',
        roomCapacity: '6–12 Seats · Flagship Lahore Deal',
        pricePkr: 399000,
        regularPricePkr: 850000,
        availabilityCode: 'demo-ready',
        availabilityLabel: 'In Johar Town Stock · Live Demo Ready',
        warehouseMarker: 'Lahore Warehouse Direct · Save 53%',
        dispatchWindow: 'Same-Day Lahore Delivery',
        platformSupport: 'Native Zoom · Teams Rooms · Dual 4K Display',
        procurementNote: 'Free Delivery + 8-Inch TC8 Controller'
      },
      {
        slug: 'logitech-rally-bar-pakistan',
        name: 'Logitech Rally Bar (15x HD Motorized PTZ)',
        brand: 'Logitech',
        mpn: '960-001308',
        roomTier: 'medium',
        roomCapacity: '8–16 Seats · Gulberg & DHA Standard',
        pricePkr: 425000,
        regularPricePkr: 450000,
        availabilityCode: 'demo-ready',
        availabilityLabel: 'In Johar Town Stock · Live Demo Ready',
        warehouseMarker: 'Lahore Warehouse · Same-Day Install Slot',
        dispatchWindow: 'Same-Day Dispatch',
        platformSupport: 'Zoom Rooms · Teams Rooms · USB BYOD',
        procurementNote: 'RightSight 2 AI + 4 Mic Pod Expansion'
      },
      {
        slug: 'poly-studio-x52-pakistan',
        name: 'HP Poly Studio X52 All-in-One 4K Video Bar',
        brand: 'HP Poly',
        mpn: '8D8K2AA',
        roomTier: 'medium',
        roomCapacity: '8–14 Seats · 20MP 95° FOV AI Bar',
        pricePkr: 1452500,
        regularPricePkr: 1452500,
        availabilityCode: 'same-day',
        availabilityLabel: 'In Johar Town Warehouse',
        warehouseMarker: 'Serialized Lahore Stock · Instant Swap',
        dispatchWindow: 'Same-Day / 24h Install',
        platformSupport: 'Native Teams · Zoom · Poly Lens Cloud',
        procurementNote: 'Official HP Poly Pakistan Warranty'
      },
      {
        slug: 'poly-studio-x72-pakistan',
        name: 'HP Poly Studio X72 Dual-4K Large Boardroom Bar',
        brand: 'HP Poly',
        mpn: 'A4LZ8AA',
        roomTier: 'executive',
        roomCapacity: '16–28 Seats · C-Suite Boardrooms',
        pricePkr: 2282500,
        regularPricePkr: 2282500,
        availabilityCode: 'demo-ready',
        availabilityLabel: 'Johar Town Demo & Stock Ready',
        warehouseMarker: 'Lahore HQ Warehouse · Dual 20MP Optics',
        dispatchWindow: '24–48h Turnkey Setup',
        platformSupport: 'Native Microsoft Teams · Zoom Rooms',
        procurementNote: 'Dual 70° Telephoto + 120° Wide Sensors'
      },
      {
        slug: 'horion-k6a-bundle-special-offer',
        name: 'Horion K6A 65" 4K Interactive Flat Panel Bundle',
        brand: 'Horion',
        mpn: 'HRN-K6A-65-BUNDLE',
        roomTier: 'medium',
        roomCapacity: '6–16 Seats · Smart Board + Wireless Cast',
        pricePkr: 415000,
        regularPricePkr: 450000,
        availabilityCode: 'demo-ready',
        availabilityLabel: 'Live on Johar Town Demo Wall',
        warehouseMarker: 'Lahore Stock · Mobile Trolley / Wall Mount',
        dispatchWindow: 'Same-Day Lahore Delivery',
        platformSupport: '4K Touch Whiteboard · Teams / Zoom Ready',
        procurementNote: 'Pairs with Poly & Logitech Bars'
      },
      {
        slug: 'logitech-rally-bar-mini-pakistan',
        name: 'Logitech Rally Bar Mini (Huddle & Agile Rooms)',
        brand: 'Logitech',
        mpn: '960-001336',
        roomTier: 'huddle',
        roomCapacity: '2–6 Seats · Arfa STP & IT Parks',
        pricePkr: 295000,
        regularPricePkr: 320000,
        availabilityCode: 'same-day',
        availabilityLabel: 'In Johar Town Stock',
        warehouseMarker: 'Same-Day Dispatch for IT Parks & Startups',
        dispatchWindow: 'Same-Day Dispatch',
        platformSupport: 'Native Zoom · Teams · Single-Cable USB',
        procurementNote: '120° Ultra-Wide FOV + 6-Mic Array'
      },
      {
        slug: 'poly-studio-usb-video-bar-pakistan',
        name: 'Poly Studio USB 4K Video Bar',
        brand: 'HP Poly',
        mpn: '7200-85830-012',
        roomTier: 'huddle',
        roomCapacity: '2–6 Seats · Executive Cabins',
        pricePkr: 175000,
        regularPricePkr: 185000,
        availabilityCode: 'same-day',
        availabilityLabel: 'In Johar Town Stock · Ready Now',
        warehouseMarker: 'Lahore Counter Pickup or Same-Day Rider',
        dispatchWindow: 'Same-Day Delivery',
        platformSupport: 'Universal USB · Zoom, Teams, Meet & Webex',
        procurementNote: 'Acoustic Fence + Auto Speaker Tracking'
      },
      {
        slug: 'cisco-room-kit-plus-pakistan',
        name: 'Cisco Room Kit Plus (Quad Camera + Codec Plus)',
        brand: 'Cisco',
        mpn: 'CS-KITPLPTZ4K-K9',
        roomTier: 'auditorium',
        roomCapacity: '18–35+ Seats · Banking & Multi-Site HQs',
        pricePkr: 2200000,
        regularPricePkr: 3200000,
        availabilityCode: 'next-day',
        availabilityLabel: 'Ready Stock · 24h Pre-Staging',
        warehouseMarker: 'Johar Town Lab Pre-Configured Before Site Visit',
        dispatchWindow: '24–48h Engineered Install',
        platformSupport: 'Webex · Native Teams · Dual-Screen 4K',
        procurementNote: 'Includes Full RT60 Acoustic Calibration'
      }
    ],
    localCaseStudies: [
      {
        title: 'Multi-Campus Hybrid University Conference — 5 Synchronized Lahore Halls',
        district: 'Main Auditorium & 4 Satellite Campuses, Lahore',
        sector: 'Higher Education (HEC)',
        image: '/images/projects/corporate-convention-hybrid-keynote-hall.webp',
        imageAlt:
          'Multi-campus hybrid university conference hall with P2.6 SMD LED wall and live video bridge in Lahore',
        headlineMetric: '1,400+ Delegates · 5 Synchronized Campuses · 0ms Audio Echo',
        summary:
          'Engineered a five-campus academic video conference linking 900 auditorium attendees with 500 remote faculty and overseas keynote professors over Mix-Minus digital audio, dual-ISP failover, and 4K SDI broadcast switching.',
        hardwareStack: [
          { label: 'Poly Studio X72 Bridge', href: '/product/poly-studio-x72-pakistan' },
          { label: 'Hybrid Event Production', href: '/services/hybrid-events' },
          { label: 'VC Equipment Rental', href: '/video-conference-equipment-rental' }
        ],
        detailHref: '/case-studies/multi-campus-hybrid-university-conference-lahore'
      },
      {
        title: 'Enterprise Multi-Room Teams & Zoom Boardroom Rollout — Corporate HQ',
        district: 'Gulberg, DHA & Johar Town, Lahore',
        sector: 'Corporate & Banking HQ',
        image: '/images/projects/multicity-teams-boardrooms.webp',
        imageAlt:
          'Corporate Microsoft Teams and Zoom boardroom installations commissioned by AV Live in Lahore',
        headlineMetric: '12 Standardized Rooms · 48h Rollout · Centralized Cloud Monitoring',
        summary:
          'Standardized executive boardrooms, medium meeting rooms, and huddle spaces with Poly Studio X52/X72, Logitech Rally Bars, and Horion 4K interactive panels enrolled into cloud monitoring with 4-hour Johar Town SLA coverage.',
        hardwareStack: [
          { label: 'Logitech Rally Bar', href: '/product/logitech-rally-bar-pakistan' },
          { label: 'Horion K6A 4K Panel', href: '/product/horion-k6a-bundle-special-offer' },
          { label: 'Boardroom Repair & SLA', href: '/video-conference-repair-sla' }
        ]
      }
    ],
    districtPricingTable: {
      caption: '2026 Lahore Video Conferencing Hardware & District Deployment Matrix (Direct Warehouse PKR)',
      headers: [
        'Lahore Commercial Zone',
        'Primary Room & Platform Requirement',
        'Ready-Stock Hardware Stack (Johar Town)',
        'Direct Lahore Price (PKR)'
      ],
      rows: [
        [
          'Gulberg, Main Blvd & Mall Road HQs',
          '8–16 Seat Microsoft Teams Rooms & Zoom Rooms Boardrooms',
          'Logitech Rally Bar, Poly Studio X50+TC8 or Poly Studio X52',
          'Rs. 399,000 – Rs. 1,452,500'
        ],
        [
          'Arfa STP, Johar Town & IT Parks',
          '4–10 Seat Agile Standup & Client Demo Rooms (BYOD + MTR)',
          'Poly Studio USB, Logitech Rally Bar Mini or X50+TC8 Deal',
          'Rs. 175,000 – Rs. 425,000'
        ],
        [
          'DHA, Model Town & C-Suite Offices',
          '16–28 Seat Dual-Display Executive Boardrooms & Smart Boards',
          'Poly Studio X72, Cisco Room Kit Plus + Horion K6A 4K IFP',
          'Rs. 2,200,000 – Rs. 2,800,000'
        ],
        [
          'HEC Universities (LUMS, UET, PU, UMT)',
          'Hybrid Smart Classrooms & Multi-Campus Lecture Capture',
          '12x–20x Auto-Tracking 4K PTZ, Ceiling Mics & Horion K6A',
          'Rs. 415,000 – Rs. 1,850,000'
        ],
        [
          'Sundar, Kot Lakhpat & Quaid-e-Azam Estates',
          'Factory-to-Head-Office Boardrooms & Daily VC Kit Rentals',
          'Logitech Rally Bar / Polycom Group 500 or Daily Rental Kit',
          'Rs. 35,000/Day Rent or Rs. 425,000+'
        ]
      ]
    },
    faqs: [
      {
        question: 'Can we test Poly Studio X52, Poly X72, and Logitech Rally Bar live in Lahore before purchasing?',
        answer:
          'Yes. Visit AV Live’s Experience Center in Johar Town Block N, Lahore to compare 4K AI camera framing, NoiseBlockAI acoustic suppression, Horion 4K interactive panels, and one-touch Zoom/Teams room controllers side-by-side before finalizing your Bill of Quantities.'
      },
      {
        question: 'How fast can AV Live install a conference room video system in Gulberg, DHA, or Johar Town?',
        answer:
          'Because we hold serialized buffer inventory directly in Lahore, standard USB and all-in-one video bar installations (Poly Studio X50/X52/X72, Logitech Rally Bar) are delivered and commissioned within 24 to 48 hours of PO confirmation.'
      },
      {
        question: 'Do you integrate video conferencing with 65-inch to 86-inch interactive smart boards in Lahore?',
        answer:
          'Yes. We supply and mount commercial Samsung Crystal UHD (65"–85") and Horion 4K Interactive Flat Panels alongside Poly, Logitech, and Cisco video bars with concealed HDMI/USB-C table cubbies and wireless BYOD sharing.'
      },
      {
        question: 'Do you repair existing Polycom Group 500, Logitech Rally, or Cisco boardroom units in Lahore?',
        answer:
          'Yes. Our Johar Town repair and SLA lab performs camera PTZ diagnostics, firmware recovery, power/codec replacements, and annual maintenance contracts (AMC) with loaner hot-swap units.'
      }
    ],
    siblingHub: {
      label: 'Explore Islamabad Regional Performance Hub',
      path: '/video-conference-in-islamabad',
      summary: 'Blue Area office, EPADS/PPRA federal tender compliance, Diplomatic Enclave & Rawalpindi coverage.'
    },
    relatedLinks: [
      { href: '/video-conference-in-pakistan', label: 'Video Conference in Pakistan (National Pillar)' },
      { href: '/video-conference-in-islamabad', label: 'Video Conference in Islamabad & Rawalpindi' },
      { href: '/video-conference-in-punjab', label: 'Video Conference Across Punjab Industrial Corridor' },
      { href: '/lahore', label: 'AV Live Lahore Corporate Event & AV Hub' },
      { href: '/product/poly-studio-x50-tc8-special-offer-pakistan', label: 'Poly Studio X50 + TC8 Lahore Deal (Rs. 399k)' },
      { href: '/product/logitech-rally-bar-pakistan', label: 'Logitech Rally Bar Price in Lahore' },
      { href: '/product/horion-k6a-bundle-special-offer', label: 'Horion 4K Interactive Flat Panel Bundle' },
      { href: '/video-conference-repair-sla', label: 'Lahore Boardroom Repair & 4-Hour SLA Center' },
      { href: '/room-designer', label: '3D Conference Room Designer & BoM Calculator' }
    ]
  }
};

/**
 * Generates enriched city-specific LocalBusiness + GeoCoordinates + OpeningHours + Service + OfferCatalog + FAQPage + BreadcrumbList JSON-LD
 * mirrored identically across Wave-1 Express SSR and Wave-2 React hydration.
 */
export function buildRegionalHubJsonLd(key: RegionalHubKey) {
  const hub = REGIONAL_HUB_PROFILES[key];
  const o = hub.office;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        '@id': o.id,
        name: o.name,
        url: hub.canonicalUrl,
        image: `https://avlive.com.pk${hub.heroImage}`,
        telephone: [o.telephonePrimary, o.telephoneSecondary],
        email: o.email,
        priceRange: 'PKR 175,000 - PKR 4,500,000',
        parentOrganization: { '@id': 'https://avlive.com.pk/#organization' },
        address: {
          '@type': 'PostalAddress',
          streetAddress: o.streetAddress,
          addressLocality: o.addressLocality,
          addressRegion: o.addressRegion,
          postalCode: o.postalCode,
          addressCountry: o.addressCountry
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: o.latitude,
          longitude: o.longitude
        },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '09:30',
            closes: '19:00'
          }
        ],
        areaServed: [o.shortCity, ...o.coveredDistricts]
      },
      {
        '@type': 'Service',
        '@id': `${hub.canonicalUrl}#service`,
        name: hub.heroHeading,
        serviceType: `Enterprise Video Conferencing & Boardroom AV Integration in ${o.shortCity}`,
        description: hub.answerFirstVerdict,
        provider: { '@id': o.id },
        areaServed: [o.shortCity, o.addressRegion, ...o.coveredDistricts],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: `${o.shortCity} Ready-Stock Video Conferencing Hardware`,
          itemListElement: hub.hardwareAvailability.map((sku) => ({
            '@type': 'Offer',
            url: `https://avlive.com.pk/product/${sku.slug}`,
            priceCurrency: 'PKR',
            price: String(sku.pricePkr),
            availability: 'https://schema.org/InStock',
            itemOffered: {
              '@type': 'Product',
              name: sku.name,
              sku: sku.mpn,
              brand: { '@type': 'Brand', name: sku.brand }
            }
          }))
        }
      },
      {
        '@type': 'FAQPage',
        '@id': `${hub.canonicalUrl}#faq`,
        mainEntity: hub.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer
          }
        }))
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${hub.canonicalUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://avlive.com.pk' },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Video Conference in Pakistan',
            item: 'https://avlive.com.pk/video-conference-in-pakistan'
          },
          { '@type': 'ListItem', position: 3, name: hub.heroHeading, item: hub.canonicalUrl }
        ]
      }
    ]
  };
}
