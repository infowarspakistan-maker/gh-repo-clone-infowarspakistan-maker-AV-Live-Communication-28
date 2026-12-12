/**
 * Verified HP Poly Enterprise, Cisco Catalyst, Netgear AV Line & Vaddio Catalog
 * Deduplicated against the 32-item authoritative PKR price list (31 unique SKUs):
 * - 2 existing flagship SKUs updated in-place in gmc-feed.ts:
 *     1. 8D8K2AA  -> poly-studio-x52-pakistan (PKR 1,452,500)
 *     5. A4LZ8AA  -> poly-studio-x72-pakistan (PKR 2,282,500)
 * - 1 source-list duplicate SKU resolved:
 *     #13 A02F9AA#ABB (Poly Studio G62 PoE+ Adapter, PKR 10,375) preserved as official G62 SKU;
 *     #24 (mistakenly tagged A02F9AA#ABB for Studio E60 55V/30W 802.3at PoE+ Kit at PKR 20,336)
 *     merged into #31 85X03AA#ABB (Poly 802.3at PoE+ Mid-Span Power Kit at PKR 20,335).
 * - 29 net-new unique SKUs defined below for GMC, Wave-1 SSR, Sitemap, Room Designer & Firestore sync.
 */

export interface PolyEnterpriseCatalogEntry {
  gmcId: string;
  slug: string;
  mpn: string;
  altSkus?: string[];
  brand: 'HP Poly' | 'Cisco' | 'Netgear' | 'Vaddio';
  title: string;
  color: string;
  availability: 'in_stock';
  condition: 'new';
  identifierExists: 'no';
  isBundle: 'yes' | 'no';
  shippingWeight: string;
  shippingLength: string;
  shippingWidth: string;
  shippingHeight: string;
  returnPolicyLabel: string;
  googleProductCategory: string;
  productType: string;
  customLabel0: string;
  customLabel1: string;
  customLabel2: string;
  customLabel3: string;
  customLabel4: string;
  regularPrice: number;
  salePrice: number;
  categorySlugs: string[];
  images: string[];
  highlight: string;
  shortSummary: string;
  gmcDescription: string;
  defaultSpecs: string;
  defaultDescription: string;
  seoMetaDescription: string;
  seoTags: string;
  imageAltText: string;
}

/**
 * Authoritative SKU + PKR updates for existing storefront & Firestore products
 * matched directly from the provided source price list.
 */
export const AUTHORITATIVE_EXISTING_SKU_UPDATES: Record<
  string,
  {
    mpn: string;
    legacyMpns: string[];
    regularPrice: number;
    salePrice: number;
    legacyPrices: number[];
    sourceNote: string;
  }
> = {
  'poly-studio-x52-pakistan': {
    mpn: '8D8K2AA',
    legacyMpns: ['7200-87620-001', '842T9AA'],
    regularPrice: 1452500,
    salePrice: 1452500,
    legacyPrices: [1200000, 1690000],
    sourceNote:
      'Poly Studio X52 (8D8K2AA): 4K video bar - camera (5x EPTZ auto-tracking), codec, stereo speakerphone, wireless presentation, display clamp.',
  },
  'poly-studio-x72-pakistan': {
    mpn: 'A4LZ8AA',
    legacyMpns: ['STUDIO-X72'],
    regularPrice: 2282500,
    salePrice: 2282500,
    legacyPrices: [1900000, 2000000],
    sourceNote: 'Poly Studio X72 (A4LZ8AA): Video bar - integrated dual 4K cameras.',
  },
};

function buildPolyEnterpriseItem(params: {
  slug: string;
  mpn: string;
  altSkus?: string[];
  brand: 'HP Poly' | 'Cisco' | 'Netgear' | 'Vaddio';
  title: string;
  color: string;
  price: number;
  categorySlugs: string[];
  googleProductCategory: string;
  productType: string;
  customLabel1: string;
  customLabel2: string;
  customLabel3: string;
  weight: string;
  dims: [string, string, string];
  images: string[];
  highlight: string;
  shortSummary: string;
  specs: string[];
  description: string;
  seoMeta: string;
  seoTags: string;
  imageAlt: string;
  isBundle?: 'yes' | 'no';
}): PolyEnterpriseCatalogEntry {
  const cleanGmcId = params.mpn.replace(/[^A-Za-z0-9\-_]/g, '-');
  return {
    gmcId: cleanGmcId,
    slug: params.slug,
    mpn: params.mpn,
    altSkus: params.altSkus,
    brand: params.brand,
    title: params.title,
    color: params.color,
    availability: 'in_stock',
    condition: 'new',
    identifierExists: 'no',
    isBundle: params.isBundle || 'no',
    shippingWeight: params.weight,
    shippingLength: params.dims[0],
    shippingWidth: params.dims[1],
    shippingHeight: params.dims[2],
    returnPolicyLabel: 'b2b-30-day',
    googleProductCategory: params.googleProductCategory,
    productType: params.productType,
    customLabel0: params.brand,
    customLabel1: params.customLabel1,
    customLabel2: params.customLabel2,
    customLabel3: params.customLabel3,
    customLabel4: 'Pakistan-Stock',
    regularPrice: params.price,
    salePrice: params.price,
    categorySlugs: params.categorySlugs,
    images: params.images,
    highlight: params.highlight,
    shortSummary: params.shortSummary,
    gmcDescription: params.description,
    defaultSpecs: params.specs.join(';'),
    defaultDescription: params.description,
    seoMetaDescription: params.seoMeta,
    seoTags: params.seoTags,
    imageAltText: params.imageAlt,
  };
}

const POLY_IMG = [
  'https://avlive.com.pk/images/products/poly-x70-studio.jpg',
  'https://avlive.com.pk/images/products/poly-x70-boardroom.jpg',
  'https://avlive.com.pk/images/video-conference/boardroom-hero.webp',
];
const POLY_CODEC_IMG = [
  'https://avlive.com.pk/images/products/poly-x70-boardroom.jpg',
  'https://avlive.com.pk/images/video-conference/boardroom-hero.webp',
];
const POLY_CAM_IMG = [
  'https://avlive.com.pk/images/products/polycom-group-500-eagleeye-iv.jpg',
  'https://avlive.com.pk/images/products/poly-x70-studio.jpg',
];
const POLY_TOUCH_IMG = [
  'https://avlive.com.pk/images/products/poly-studio-x50-tc8.jpg',
  'https://avlive.com.pk/images/video-conference/boardroom-hero.webp',
];
const POLY_PHONE_IMG = [
  'https://avlive.com.pk/images/products/poly-vvx-411-main.jpg',
  'https://avlive.com.pk/images/products/poly-vvx-411-ports.jpg',
];
const CISCO_NET_IMG = [
  'https://avlive.com.pk/images/products/cisco-room-kit-studio.jpg',
  'https://avlive.com.pk/images/video-conference/boardroom-hero.webp',
];

const VC_CAT = 'Electronics > Communications > Telephony > Video Conferencing';
const ACC_CAT = 'Electronics > Communications > Telephony > Video Conferencing';
const NET_CAT = 'Electronics > Networking > Switches';
const PHONE_CAT = 'Electronics > Communications > Telephony > Conference Phones';
const MIC_CAT = 'Electronics > Audio > Audio Components > Microphones';

export const POLY_ENTERPRISE_CATALOG_ITEMS: PolyEnterpriseCatalogEntry[] = [
  // --- Core Codecs, Smart Cameras, Touch Controllers, Audio & Switches ---
  buildPolyEnterpriseItem({
    slug: 'poly-studio-g62-base-codec-pakistan',
    mpn: 'A01KCAA',
    brand: 'HP Poly',
    title: 'Poly Studio G62 Modular Video Conferencing Base Codec (A01KCAA)',
    color: 'Black',
    price: 913000,
    categorySlugs: ['video-conferencing', 'boardroom-codecs', 'large-room'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Modular Room Codecs',
    customLabel1: 'Video-Conferencing',
    customLabel2: 'Large-Room',
    customLabel3: 'Modular-Codec',
    weight: '2.20 kg',
    dims: ['34 cm', '24 cm', '10 cm'],
    images: POLY_CODEC_IMG,
    highlight: 'Modular HP Poly Studio G62 base codec with magnetic mounting plate, HDMI & Ethernet cables for large customizable boardrooms',
    shortSummary: 'Poly Studio G62 Base Codec (A01KCAA) with mounting plate, HDMI and Ethernet cables — PoE+ powered modular compute engine for large conference rooms in Pakistan.',
    specs: [
      'Model & SKU:Poly Studio G62 Base Codec (MPN: A01KCAA)',
      'Included Hardware:G62 modular base codec, magnetic mounting plate, HDMI cable, and Ethernet cable',
      'Power Architecture:PoE+ (802.3at) or PoE++ (802.3bt 65W) single-cable power option (A02F9AA#ABB / B5NH6AA#ABB)',
      'Ecosystem Compatibility:Pairs with Poly Studio E70, Studio E60, Studio A2 Bridge/Mics, Poly TC10, and Shure/Biamp/Q-SYS DSPs',
      'Supported Platforms:Native Microsoft Teams Rooms on Android, Zoom Rooms, Poly VideoOS & USB Device Mode',
      'Room Capacity:Large Boardrooms, Training Rooms & Divisible Spaces (14 to 40+ Seats)',
      'Warranty:1-Year Official HP Poly Pakistan Warranty (Optional Poly+ Elite 3-Year Support U86WKPV)',
    ],
    description:
      'Poly Studio G62 Modular Video Conferencing Base Codec (A01KCAA) in Pakistan at PKR 913,000. Includes the G62 base codec, mounting plate, HDMI and Ethernet cables for seamless integration with Poly Studio E70/E60 cameras, Poly TC10 touch controllers, and IP/Dante audio systems across Lahore, Karachi, and Islamabad.',
    seoMeta: 'Buy Poly Studio G62 Base Codec (A01KCAA) in Pakistan for PKR 913,000. Modular boardroom codec with mounting plate & HDMI/Ethernet cables by AV Live.',
    seoTags: 'Poly Studio G62 Pakistan, A01KCAA price Pakistan, Poly G62 codec, modular video conferencing codec Lahore Islamabad Karachi',
    imageAlt: 'HP Poly Studio G62 modular video conferencing base codec A01KCAA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-e70-smart-camera-pakistan',
    mpn: '842F8AA',
    brand: 'HP Poly',
    title: 'Poly Studio E70 Dual-Lens 4K Auto-Tracking Smart Camera (842F8AA)',
    color: 'White',
    price: 1328000,
    categorySlugs: ['video-conferencing', 'ptz-cameras', 'large-room'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Smart Cameras',
    customLabel1: 'Video-Conferencing',
    customLabel2: 'Large-Room',
    customLabel3: 'Dual-Lens-Camera',
    weight: '2.10 kg',
    dims: ['39 cm', '16 cm', '14 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Dual 20MP 4K UltraHD lenses (120° wide + 70° telephoto) with Poly DirectorAI speaker tracking and motorized privacy shutter',
    shortSummary: 'Poly Studio E70 (842F8AA) dual-lens 4K auto-tracking smart camera for large meeting rooms, Poly Studio G62/G7500 codecs, and Microsoft Teams/Zoom Rooms.',
    specs: [
      'Model & SKU:Poly Studio E70 Smart Camera (MPN: 842F8AA)',
      'Dual Camera Array:Two 20MP 4K UHD sensors with 120° wide-angle and 70° narrow telephoto lenses',
      'AI Framing:Poly DirectorAI automated speaker tracking, group framing, and people framing up to 7.6m (25 ft)',
      'Privacy & Optics:Integrated motorized electronic privacy shutter and seamless dual-lens switching',
      'Connectivity & Power:USB-C + Gigabit Ethernet (IP LLN / PoE+) or optional 12V 60W PSU (875K6AA)',
      'Mount Compatibility:Optional Display Clamp (875K8AA), VESA Mount (875K7AA), or Vaddio Wall Mount (535-2000-252)',
      'Warranty:1-Year Official HP Poly Warranty (Optional Poly+ Elite 3-Year Support E87090312)',
    ],
    description:
      'Poly Studio E70 Dual-Lens 4K Auto-Tracking Smart Camera (842F8AA) in Pakistan at PKR 1,328,000. Equipped with twin 20MP 4K sensors (120° wide and 70° telephoto) and Poly DirectorAI framing for crystal-clear executive boardroom coverage with Poly G62, G7500, and PC-based MTR/Zoom systems.',
    seoMeta: 'Buy Poly Studio E70 4K Dual-Lens Smart Camera (842F8AA) in Pakistan for PKR 1,328,000. Auto-tracking 20MP boardroom camera from AV Live.',
    seoTags: 'Poly Studio E70 Pakistan, 842F8AA price Pakistan, dual lens 4K conference camera, HP Poly smart camera',
    imageAlt: 'HP Poly Studio E70 dual-lens 4K auto-tracking smart camera 842F8AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-e60-4k-mptz-camera-pakistan',
    mpn: '9W1A6AA',
    brand: 'HP Poly',
    title: 'Poly Studio E60 4K MPTZ Smart Camera with 12x Optical Zoom (9W1A6AA)',
    color: 'Black',
    price: 892250,
    categorySlugs: ['video-conferencing', 'ptz-cameras', 'large-room'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Optical PTZ Cameras',
    customLabel1: 'Video-Conferencing',
    customLabel2: 'Large-Room',
    customLabel3: 'Optical-PTZ',
    weight: '2.45 kg',
    dims: ['28 cm', '24 cm', '22 cm'],
    images: POLY_CAM_IMG,
    highlight: '4K mechanical pan-tilt-zoom (MPTZ) camera with true 12x optical zoom and AI presenter tracking for large rooms & lecture halls',
    shortSummary: 'Poly Studio E60 (9W1A6AA) 4K MPTZ smart camera featuring 12x true optical zoom and Poly DirectorAI presenter/group tracking for long boardrooms and classrooms.',
    specs: [
      'Model & SKU:Poly Studio E60 4K MPTZ Smart Camera (MPN: 9W1A6AA)',
      'Optical Zoom:True 12x optical mechanical pan-tilt-zoom (MPTZ) 4K UltraHD lens',
      'AI Camera Modes:Poly DirectorAI Presenter Tracking, Group Framing & multi-zone presets',
      'Power Options:802.3at PoE+ (via switch or 85X03AA#ABB mid-span injector) or 12V DC adapter (9W1A9AA#ABB)',
      'Mounting Options:Optional Wall Bracket (89L88AA) and Inverted Ceiling Mount (9W1A8AA)',
      'Deployment:Large Boardrooms, Executive Auditoriums, Training Rooms & University Lecture Halls',
      'Warranty:1-Year Official HP Poly Warranty (Optional Poly+ Elite 3-Year Support U86M5PV)',
    ],
    description:
      'Poly Studio E60 4K MPTZ Smart Camera with 12x Optical Zoom (9W1A6AA) in Pakistan at PKR 892,250. Delivers true 12x lossless optical zoom, mechanical pan-tilt-zoom precision, and Poly DirectorAI presenter tracking for deep boardrooms, government briefing halls, and hybrid universities.',
    seoMeta: 'Buy Poly Studio E60 4K 12x Optical Zoom MPTZ Camera (9W1A6AA) in Pakistan for PKR 892,250. Presenter tracking PTZ camera by AV Live.',
    seoTags: 'Poly Studio E60 Pakistan, 9W1A6AA price Pakistan, 12x optical zoom conference camera, Poly MPTZ camera',
    imageAlt: 'HP Poly Studio E60 4K 12x optical zoom MPTZ smart camera 9W1A6AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-tc10-touch-controller-pakistan',
    mpn: '875J5AA#AC3',
    altSkus: ['875J5AA'],
    brand: 'HP Poly',
    title: 'Poly TC10 10-Inch White PoE Touch Controller & Room Scheduler (875J5AA#AC3)',
    color: 'White',
    price: 332000,
    categorySlugs: ['touch-panels', 'video-conferencing'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Touch Controllers',
    customLabel1: 'Touch-Panels',
    customLabel2: 'Room-Controller',
    customLabel3: 'PoE-Touch',
    weight: '1.65 kg',
    dims: ['31 cm', '22 cm', '11 cm'],
    images: POLY_TOUCH_IMG,
    highlight: '10.1-inch high-resolution white PoE touch controller & outside-the-room scheduler with multicolor LED status bars',
    shortSummary: 'Poly TC10 White PoE Touch Controller (875J5AA#AC3) for one-touch Zoom Rooms & Microsoft Teams Rooms control on Poly Studio X32, X52, X72, G62, and G7500.',
    specs: [
      'Model & SKU:Poly TC10 Touch Controller — White (MPN: 875J5AA#AC3)',
      'Display:10.1-inch IPS multi-touch capacitive panel (1280 × 800) with anti-smudge coating',
      'Dual Mode Operation:In-room meeting controller OR outside-the-room Microsoft Teams / Zoom room scheduling panel',
      'Status Indicators:Integrated side multicolor LED bars showing room availability at a glance',
      'Connectivity:Single-cable RJ-45 Gigabit Ethernet with IEEE 802.3af PoE power',
      'Compatibility:Poly Studio X32, X52, X72, Studio G62, and Poly G7500 video systems',
      'Warranty:1-Year Official HP Poly Warranty (Optional Poly+ Elite 3-Year Support E37760312)',
    ],
    description:
      'Poly TC10 10-Inch White PoE Touch Controller (875J5AA#AC3) in Pakistan at PKR 332,000. Simplifies one-touch meeting join, camera framing control, and room scheduling over a single PoE Ethernet cable for Poly Studio X52, X72, G62, and G7500 rooms.',
    seoMeta: 'Buy Poly TC10 White PoE Touch Controller (875J5AA#AC3) in Pakistan for PKR 332,000. 10-inch Zoom & Teams touch console from AV Live.',
    seoTags: 'Poly TC10 Pakistan, 875J5AA#AC3 price Pakistan, Poly touch controller, Zoom Teams room scheduler',
    imageAlt: 'HP Poly TC10 10-inch white PoE touch controller 875J5AA#AC3',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-trio-c60-ip-conference-phone-pakistan',
    mpn: '849B6AA',
    brand: 'HP Poly',
    title: 'Poly Trio C60 Smart IP Conference Phone for Microsoft Teams (849B6AA)',
    color: 'Black',
    price: 348185,
    categorySlugs: ['speakerphones', 'ip-phones', 'voip-phone-systems'],
    googleProductCategory: PHONE_CAT,
    productType: 'Conference Phones > Enterprise IP Conference Phones',
    customLabel1: 'Audio-Conferencing',
    customLabel2: 'Conference-Phone',
    customLabel3: 'Teams-Certified',
    weight: '2.10 kg',
    dims: ['43 cm', '38 cm', '11 cm'],
    images: POLY_PHONE_IMG,
    highlight: 'Flagship Microsoft Teams smart IP conference phone with 360° 20ft mic pickup, Wi-Fi/Bluetooth, NoiseBlockAI & 5" color touchscreen',
    shortSummary: 'Poly Trio C60 (849B6AA) EMEA/regional IP conference phone for Microsoft Teams with Wi-Fi, Bluetooth, PoE+, and 20-foot NoiseBlockAI 360° pickup.',
    specs: [
      'Model & SKU:Poly Trio C60 IP Conference Phone — EMEA/Regional (MPN: 849B6AA)',
      'Audio Pickup:3-element MEMS 360° beamforming microphone array up to 6.1m (20 ft) with Poly NoiseBlockAI',
      'Interface:5-inch capacitive color touchscreen + tactile illuminated mute buttons on each leg',
      'Connectivity:Dual Gigabit Ethernet (802.3at PoE+), Dual-Band Wi-Fi 802.11ac, Bluetooth 5.0, USB',
      'UC Interoperability:Native Microsoft Teams, Zoom Phone, Open SIP & Poly Video system audio controller',
      'Optional Power:Compatible with 85X03AA#ABB 802.3at PoE+ Mid-Span Power Kit',
      'Warranty:1-Year Official HP Poly Warranty (Optional Poly+ Elite 3-Year Support U86VBPP)',
    ],
    description:
      'Poly Trio C60 Smart IP Conference Phone for Microsoft Teams (849B6AA) in Pakistan at PKR 348,185. Delivers signature Poly acoustic clarity, 20-foot 360-degree voice pickup, NoiseBlockAI filtering, Wi-Fi/Bluetooth pairing, and Gigabit PoE+ for executive boardrooms.',
    seoMeta: 'Buy Poly Trio C60 IP Conference Phone (849B6AA) in Pakistan for PKR 348,185. Teams-certified Wi-Fi/Bluetooth conference phone by AV Live.',
    seoTags: 'Poly Trio C60 Pakistan, 849B6AA price Pakistan, IP conference phone Microsoft Teams, Polycom conference phone',
    imageAlt: 'HP Poly Trio C60 smart IP conference phone for Microsoft Teams 849B6AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-a2-table-microphone-pakistan',
    mpn: 'B22X6AA',
    brand: 'HP Poly',
    title: 'Poly Studio A2 Table Microphone — Black with Mounting Plate (B22X6AA)',
    color: 'Black',
    price: 150645,
    categorySlugs: ['speakerphones', 'video-conferencing', 'large-room'],
    googleProductCategory: MIC_CAT,
    productType: 'Video Conferencing > Expansion Microphones',
    customLabel1: 'Audio-Expansion',
    customLabel2: 'Table-Microphone',
    customLabel3: 'Large-Room',
    weight: '0.65 kg',
    dims: ['18 cm', '18 cm', '8 cm'],
    images: POLY_IMG,
    highlight: 'Next-generation low-profile black table expansion microphone with magnetic mounting plate and 360° voice pickup',
    shortSummary: 'Poly Studio A2 Table Microphone (B22X6AA) in black with magnetic mounting plate — daisy-chainable table pickup for Poly Studio X52, X72, and G62 rooms.',
    specs: [
      'Model & SKU:Poly Studio A2 Table Microphone — Black (MPN: B22X6AA)',
      'Included Hardware:Studio A2 table microphone, magnetic table mounting plate & cable routing channel',
      'Acoustic Pickup:360-degree multi-element beamforming voice capture with tactile mute button & LED ring',
      'Expansion Architecture:Daisy-chains cleanly via Poly Studio A2 Audio Bridge (B22X2AA#AC3)',
      'Compatibility:Poly Studio G62, Studio X52, Studio X72, and Studio V52/V72 rooms',
      'Warranty:1-Year Official HP Poly Pakistan Warranty',
    ],
    description:
      'Poly Studio A2 Table Microphone (B22X6AA) in Pakistan at PKR 150,645. Low-profile black conference table expansion microphone with magnetic mounting plate engineered to extend crisp 360° voice capture across long Poly Studio X52, X72, and G62 boardroom tables.',
    seoMeta: 'Buy Poly Studio A2 Table Microphone (B22X6AA) in Pakistan for PKR 150,645. Expansion boardroom mic with mounting plate from AV Live.',
    seoTags: 'Poly Studio A2 Table Microphone Pakistan, B22X6AA price Pakistan, Poly expansion mic, conference room table microphone',
    imageAlt: 'HP Poly Studio A2 black conference table microphone with mounting plate B22X6AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-a2-audio-bridge-pakistan',
    mpn: 'B22X2AA#AC3',
    altSkus: ['B22X2AA'],
    brand: 'HP Poly',
    title: 'Poly Studio A2 Audio Bridge with Cat6A & Mic Extension Cable (B22X2AA#AC3)',
    color: 'Black',
    price: 186750,
    categorySlugs: ['speakerphones', 'video-conferencing', 'large-room'],
    googleProductCategory: MIC_CAT,
    productType: 'Video Conferencing > Audio Bridges',
    customLabel1: 'Audio-Expansion',
    customLabel2: 'Audio-Bridge',
    customLabel3: 'Large-Room',
    weight: '0.85 kg',
    dims: ['22 cm', '16 cm', '8 cm'],
    images: POLY_CODEC_IMG,
    highlight: 'Multi-channel IP audio bridge linking up to 8 Poly Studio A2 table microphones over a single Cat6A cable',
    shortSummary: 'Poly Studio A2 Audio Bridge (B22X2AA#AC3) with Cat6A and microphone extension cable — connects Studio A2 table microphones to Poly Studio G62, X52, and X72.',
    specs: [
      'Model & SKU:Poly Studio A2 Audio Bridge (MPN: B22X2AA#AC3)',
      'Included Accessories:Studio A2 Audio Bridge, shielded Cat6A cable, and microphone extension cable',
      'Channel Capacity:Supports multi-pod Poly Studio A2 table microphone arrays across large boardroom tables',
      'Cabling:Clean under-table PoE/Cat6A structured wiring back to Poly codec Link-Local Network',
      'Compatibility:Poly Studio G62 (A01KCAA), Studio X72 (A4LZ8AA), and Studio X52 (8D8K2AA)',
      'Warranty:1-Year Official HP Poly Pakistan Warranty',
    ],
    description:
      'Poly Studio A2 Audio Bridge (B22X2AA#AC3) in Pakistan at PKR 186,750. Supplied with Cat6A and microphone extension cabling to seamlessly bridge multiple Poly Studio A2 table microphones to Poly Studio G62, X52, and X72 video conferencing rooms.',
    seoMeta: 'Buy Poly Studio A2 Audio Bridge (B22X2AA#AC3) in Pakistan for PKR 186,750. Includes Cat6A & mic extension cable from AV Live.',
    seoTags: 'Poly Studio A2 Audio Bridge Pakistan, B22X2AA#AC3 price Pakistan, Poly audio bridge Cat6A',
    imageAlt: 'HP Poly Studio A2 Audio Bridge with Cat6A cable B22X2AA#AC3',
  }),

  buildPolyEnterpriseItem({
    slug: 'cisco-catalyst-1200-8fp-e-2g-poe-switch-pakistan',
    mpn: 'C1200-8FP-E-2G',
    brand: 'Cisco',
    title: 'Cisco Catalyst 1200-8FP-E-2G 8-Port Gigabit Full PoE+ Managed Switch (120W)',
    color: 'Silver',
    price: 125000,
    categorySlugs: ['video-conferencing', 'boardroom-codecs', 'voip-phone-systems'],
    googleProductCategory: NET_CAT,
    productType: 'Networking > PoE+ Managed Switches',
    customLabel1: 'AV-Networking',
    customLabel2: 'PoE-Switch',
    customLabel3: 'Cisco-Catalyst',
    weight: '2.40 kg',
    dims: ['34 cm', '26 cm', '10 cm'],
    images: CISCO_NET_IMG,
    highlight: '8-Port Gigabit Full PoE+ (120W budget) Layer 2 managed switch with 2x 1G SFP/Copper combo uplinks for AV & VoIP racks',
    shortSummary: 'Cisco Catalyst 1200-8FP-E-2G managed switch with 8 Gigabit Full PoE+ ports (120W total power budget) and 2x 1G SFP/Copper combo uplinks for boardroom AV and IP telephony.',
    specs: [
      'Model & SKU:Cisco Catalyst 1200-8FP-E-2G (MPN: C1200-8FP-E-2G)',
      'Ports:8x 10/100/1000 Gigabit Ethernet Full PoE+ ports + 2x 1G SFP/Copper combo uplinks',
      'PoE Budget:120W total IEEE 802.3af/at PoE+ budget powering Poly TC10, E60/E70, IP phones & APs',
      'Management:Layer 2/3 static routing, QoS DSCP voice/video prioritization, VLANs & Cisco Business Dashboard',
      'Form Factor:Compact silent fanless/low-noise boardroom credenza or rack deployment',
      'Warranty:1-Year Official Cisco Pakistan Warranty & AV Live VLAN Configuration Support',
    ],
    description:
      'Cisco Catalyst 1200-8FP-E-2G 8-Port Gigabit Full PoE+ Managed Switch in Pakistan at PKR 125,000. Delivers a full 120W PoE+ budget across 8 Gigabit ports plus 2x 1G SFP/Copper uplinks with QoS prioritization for Poly/Cisco video conferencing endpoints and VoIP phones.',
    seoMeta: 'Buy Cisco Catalyst 1200-8FP-E-2G 8-Port PoE+ Switch in Pakistan for PKR 125,000. 120W PoE+ managed switch with 2x SFP uplinks by AV Live.',
    seoTags: 'Cisco Catalyst 1200-8FP-E-2G Pakistan, C1200-8FP-E-2G price Pakistan, 8 port PoE+ managed switch Cisco',
    imageAlt: 'Cisco Catalyst 1200-8FP-E-2G 8-port Gigabit Full PoE+ managed switch',
  }),

  buildPolyEnterpriseItem({
    slug: 'netgear-m4250-9g1f-poe-av-switch-pakistan',
    mpn: 'GSM4210PD-100NAS',
    altSkus: ['GSM4210PD', 'M4250-9G1F-POE+'],
    brand: 'Netgear',
    title: 'Netgear M4250-9G1F-PoE+ (GSM4210PD) 8-Port 110W AV Line Managed Switch',
    color: 'Black',
    price: 280000,
    categorySlugs: ['video-conferencing', 'boardroom-codecs', 'large-room'],
    googleProductCategory: NET_CAT,
    productType: 'Networking > Pro-AV Managed Switches',
    customLabel1: 'AV-Networking',
    customLabel2: 'AV-Line-Switch',
    customLabel3: 'LLN-Dante-NDI',
    weight: '2.65 kg',
    dims: ['36 cm', '28 cm', '11 cm'],
    images: CISCO_NET_IMG,
    highlight: 'Purpose-built Netgear AV Line 8-Port PoE+ (110W) managed switch with AV UI profiles for isolated Poly LLN cameras, Dante & NDI',
    shortSummary: 'Netgear M4250-9G1F-PoE+ (GSM4210PD-100NAS) 8-Port PoE+ (110W) 230V AV Line Managed Switch engineered for isolated Link-Local Network (LLN) camera & Dante audio fabrics.',
    specs: [
      'Model & SKU:Netgear M4250-9G1F-PoE+ AV Line Switch (MPN: GSM4210PD-100NAS)',
      'Ports:8x 1G PoE+ ports (110W budget) + 1x 1G RJ-45 + 1x 1G SFP uplink',
      'Pro-AV Profiles:Pre-configured AV OS profiles for Poly LLN camera networks, Dante, Q-SYS, NDI4/5, AES67 & Shure',
      'Power & Acoustics:230V regional PSU with ultra-quiet thermal control for in-room credenza or behind-display mounting',
      'Mounting:VESA/under-table/rack-mountable desktop AV chassis',
      'Warranty:Official Netgear AV Line Warranty & AV Live Pro-AV Network Commissioning',
    ],
    description:
      'Netgear M4250-9G1F-PoE+ (GSM4210PD-100NAS) 8-Port PoE+ (110W) AV Line Managed Switch in Pakistan at PKR 280,000. Engineered specifically for isolated Poly Link-Local Network (LLN) camera ecosystems (Studio E70/E60/G62), Dante/AES67 audio arrays, and zero-drop Pro-AV installations.',
    seoMeta: 'Buy Netgear M4250-9G1F-PoE+ (GSM4210PD-100NAS) AV Switch in Pakistan for PKR 280,000. 8-Port 110W PoE+ switch for LLN cameras & Dante.',
    seoTags: 'Netgear M4250 Pakistan, GSM4210PD-100NAS price Pakistan, AV Line PoE+ switch, LLN camera switch Dante',
    imageAlt: 'Netgear M4250-9G1F-PoE+ GSM4210PD 8-port PoE+ AV Line managed switch',
  }),

  // --- Official Mounts, Brackets, Clamps & Power Accessories (13 Deduplicated SKUs) ---
  buildPolyEnterpriseItem({
    slug: 'poly-studio-x52-vesa-mounting-kit-pakistan',
    mpn: '875L9AA',
    brand: 'HP Poly',
    title: 'Poly Studio X52 VESA Mounting Kit (875L9AA)',
    color: 'Black',
    price: 99600,
    categorySlugs: ['video-conferencing'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Mounting Kits',
    customLabel1: 'AV-Accessories',
    customLabel2: 'VESA-Mount',
    customLabel3: 'Studio-X52',
    weight: '1.80 kg',
    dims: ['55 cm', '22 cm', '8 cm'],
    images: POLY_IMG,
    highlight: 'Official HP Poly VESA mounting kit for rigid above/below display installation of Studio X52',
    shortSummary: 'Official HP Poly Studio X52 VESA Mounting Kit (875L9AA) enabling secure display-frame mounting on mobile carts and wall-mounted boardroom screens.',
    specs: [
      'Model & SKU:Poly Studio X52 VESA Mounting Kit (MPN: 875L9AA)',
      'Compatibility:Poly Studio X52 (8D8K2AA) & Studio V52 video bars',
      'Installation:Attaches directly to rear commercial display VESA bolt pattern above or below screen',
      'Use Case:Mobile conference carts, glass-wall stands, and recessed wall displays',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Official HP Poly Studio X52 VESA Mounting Kit (875L9AA) in Pakistan at PKR 99,600. Mounts the Poly Studio X52 cleanly to display VESA brackets on executive boardroom walls or mobile AV carts.',
    seoMeta: 'Buy Poly Studio X52 VESA Mounting Kit (875L9AA) in Pakistan for PKR 99,600. Genuine HP Poly VESA bracket supplied by AV Live.',
    seoTags: 'Poly Studio X52 VESA mount Pakistan, 875L9AA price Pakistan, HP Poly mounting kit',
    imageAlt: 'HP Poly Studio X52 VESA mounting kit 875L9AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-x52-wall-mounting-kit-pakistan',
    mpn: '875L8AA',
    brand: 'HP Poly',
    title: 'Poly Studio X52 Wall Mounting Kit — Bracket & Hinge Plate (875L8AA)',
    color: 'Black',
    price: 51875,
    categorySlugs: ['video-conferencing'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Mounting Kits',
    customLabel1: 'AV-Accessories',
    customLabel2: 'Wall-Mount',
    customLabel3: 'Studio-X52',
    weight: '0.95 kg',
    dims: ['32 cm', '14 cm', '8 cm'],
    images: POLY_IMG,
    highlight: 'Official wall mounting kit (bracket, hinge plate & hardware screws) for flush Poly Studio X52 boardroom installation',
    shortSummary: 'Poly Studio X52 Wall Mounting Kit (875L8AA) including precision wall bracket, tilt hinge plate, and mounting screws for clean boardroom placement.',
    specs: [
      'Model & SKU:Poly Studio X52 Wall Mounting Kit (MPN: 875L8AA)',
      'Included Components:Heavy-gauge wall bracket, tilt-adjustable hinge plate, and mounting screws',
      'Compatibility:Poly Studio X52 (8D8K2AA)',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly Studio X52 Wall Mounting Kit (875L8AA) in Pakistan at PKR 51,875. Includes genuine HP Poly wall bracket, hinge plate, and fastener kit for flush wall placement below or above boardroom displays.',
    seoMeta: 'Buy Poly Studio X52 Wall Mounting Kit (875L8AA) in Pakistan for PKR 51,875. Bracket, hinge plate & screws from AV Live.',
    seoTags: 'Poly Studio X52 wall mount Pakistan, 875L8AA price Pakistan, HP Poly wall bracket',
    imageAlt: 'HP Poly Studio X52 wall mounting bracket and hinge plate 875L8AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-x70-x72-vesa-mounting-kit-pakistan',
    mpn: '875L2AA',
    brand: 'HP Poly',
    title: 'Poly Studio X70 / X72 VESA Mounting Kit (875L2AA)',
    color: 'Black',
    price: 161850,
    categorySlugs: ['video-conferencing', 'large-room'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Mounting Kits',
    customLabel1: 'AV-Accessories',
    customLabel2: 'VESA-Mount',
    customLabel3: 'Studio-X72',
    weight: '2.50 kg',
    dims: ['64 cm', '24 cm', '10 cm'],
    images: POLY_IMG,
    highlight: 'Heavy-duty HP Poly VESA mounting assembly for Poly Studio X70 and Studio X72 dual-lens video bars',
    shortSummary: 'Poly Studio X70 / X72 VESA Mounting Kit (875L2AA) for secure VESA display mounting on 65"–98" single or dual displays and mobile boardroom trolleys.',
    specs: [
      'Model & SKU:Poly Studio X70 / X72 VESA Mounting Kit (MPN: 875L2AA)',
      'Compatibility:Poly Studio X72 (A4LZ8AA) and Poly Studio X70 video bars',
      'Construction:Reinforced steel VESA interface supporting large 65"–98" commercial screens',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly Studio X70 / X72 VESA Mounting Kit (875L2AA) in Pakistan at PKR 161,850. Official heavy-duty HP Poly VESA mount kit engineered for secure display-attached installation of Poly Studio X72 and X70 dual-4K bars.',
    seoMeta: 'Buy Poly Studio X70/X72 VESA Mounting Kit (875L2AA) in Pakistan for PKR 161,850. Official HP Poly display VESA bracket by AV Live.',
    seoTags: 'Poly Studio X72 VESA mount Pakistan, 875L2AA price Pakistan, Poly X70 VESA kit',
    imageAlt: 'HP Poly Studio X70 and X72 VESA mounting kit 875L2AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-poe-plus-plus-65w-injector-g62-pakistan',
    mpn: 'B5NH6AA#ABB',
    altSkus: ['B5NH6AA'],
    brand: 'HP Poly',
    title: 'Poly PoE++ 65W 2.5G Power Injector with Cat6A Cable for G62 (B5NH6AA#ABB)',
    color: 'Black',
    price: 20335,
    categorySlugs: ['video-conferencing', 'boardroom-codecs'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Power Accessories',
    customLabel1: 'AV-Accessories',
    customLabel2: 'PoE-Injector',
    customLabel3: 'Studio-G62',
    weight: '0.75 kg',
    dims: ['24 cm', '14 cm', '8 cm'],
    images: POLY_CODEC_IMG,
    highlight: '65W IEEE 802.3bt PoE++ 2.5G mid-span injector with Cat6A cable and 230V 50Hz regional cord for Poly Studio G62',
    shortSummary: 'Poly PoE++ 65W 2.5G Injector (B5NH6AA#ABB) with Cat6A cable (230V 50Hz regional variant) delivering full high-power PoE++ to Poly Studio G62 and peripherals.',
    specs: [
      'Model & SKU:Poly PoE++ 65W 2.5G Injector (MPN: B5NH6AA#ABB)',
      'Power Output:65W IEEE 802.3bt PoE++ supporting 2.5Gbps Ethernet data throughput',
      'Included Cable:Shielded Cat6A Ethernet patch cable + 230V 50Hz Pakistan/EMEA power cord',
      'Compatibility:Poly Studio G62 Base Codec (A01KCAA) powering codec + connected PoE peripherals',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly PoE++ 65W 2.5G Power Injector with Cat6A Cable (B5NH6AA#ABB) in Pakistan at PKR 20,335. 230V 50Hz regional PoE++ injector supplying full 65W single-cable power and 2.5G data for Poly Studio G62 boardroom codecs.',
    seoMeta: 'Buy Poly PoE++ 65W 2.5G Injector for G62 (B5NH6AA#ABB) in Pakistan for PKR 20,335. Includes Cat6A cable & 230V cord from AV Live.',
    seoTags: 'Poly PoE++ 65W injector Pakistan, B5NH6AA#ABB price Pakistan, Poly G62 power injector',
    imageAlt: 'HP Poly PoE++ 65W 2.5G power injector for Studio G62 B5NH6AA#ABB',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-g62-poe-plus-adapter-pakistan',
    mpn: 'A02F9AA#ABB',
    altSkus: ['A02F9AA'],
    brand: 'HP Poly',
    title: 'Poly Studio G62 PoE+ Adapter & Cable Kit — 230V EMEA/UK (A02F9AA#ABB)',
    color: 'Black',
    price: 10375,
    categorySlugs: ['video-conferencing', 'boardroom-codecs'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Power Accessories',
    customLabel1: 'AV-Accessories',
    customLabel2: 'PoE-Adapter',
    customLabel3: 'Studio-G62',
    weight: '0.60 kg',
    dims: ['22 cm', '13 cm', '7 cm'],
    images: POLY_CODEC_IMG,
    highlight: 'Official HP Poly Studio G62 30W PoE+ adapter and Ethernet cable kit (EMEA/UK 230V 50Hz)',
    shortSummary: 'Poly Studio G62 PoE+ Adapter & Cable Kit (A02F9AA#ABB) — EMEA/UK 230V 50Hz regional power kit for standard PoE+ Studio G62 installations.',
    specs: [
      'Model & SKU:Poly Studio G62 PoE+ Adapter & Cable Kit (MPN: A02F9AA#ABB)',
      'Power Standard:IEEE 802.3at PoE+ (30W) adapter with regional EMEA/UK 230V 50Hz AC cord',
      'Included Kit:PoE+ power injector adapter + Ethernet cable kit',
      'Compatibility:Designed specifically for Poly Studio G62 Base Codec (A01KCAA)',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly Studio G62 PoE+ Adapter & Cable Kit (A02F9AA#ABB) in Pakistan at PKR 10,375. Official HP Poly EMEA/UK 230V 50Hz PoE+ power adapter and cable kit for powering the Poly Studio G62 modular video conferencing codec.',
    seoMeta: 'Buy Poly Studio G62 PoE+ Adapter & Cable Kit (A02F9AA#ABB) in Pakistan for PKR 10,375. Genuine 230V HP Poly power kit by AV Live.',
    seoTags: 'Poly G62 PoE+ adapter Pakistan, A02F9AA#ABB price Pakistan, HP Poly G62 power kit',
    imageAlt: 'HP Poly Studio G62 PoE+ adapter and cable kit A02F9AA#ABB',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-e70-power-supply-pakistan',
    mpn: '875K6AA',
    brand: 'HP Poly',
    title: 'Poly Studio E70 12V 5A 60W Power Supply with IEC C13 Cord (875K6AA)',
    color: 'Black',
    price: 16185,
    categorySlugs: ['video-conferencing', 'ptz-cameras'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Power Accessories',
    customLabel1: 'AV-Accessories',
    customLabel2: 'Power-Supply',
    customLabel3: 'Studio-E70',
    weight: '0.55 kg',
    dims: ['20 cm', '12 cm', '7 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Official 12V 5A 60W external AC power supply with regional IEC C13 cord for Poly Studio E70 camera',
    shortSummary: 'Poly Studio E70 Power Supply (875K6AA) — 12V 5A 60W external AC adapter with regional IEC C13 cord for non-PoE Studio E70 camera setups.',
    specs: [
      'Model & SKU:Poly Studio E70 Power Supply (MPN: 875K6AA)',
      'Electrical Rating:12V DC, 5A, 60W regulated output with regional 230V IEC C13 power cord',
      'Compatibility:Poly Studio E70 Dual-Lens 4K Smart Camera (842F8AA)',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly Studio E70 12V 5A 60W Power Supply (875K6AA) in Pakistan at PKR 16,185. Official HP Poly external AC power supply with regional IEC C13 cord for USB-only or non-PoE Poly Studio E70 deployments.',
    seoMeta: 'Buy Poly Studio E70 12V 60W Power Supply (875K6AA) in Pakistan for PKR 16,185. Genuine HP Poly E70 PSU with IEC C13 cord.',
    seoTags: 'Poly Studio E70 power supply Pakistan, 875K6AA price Pakistan, E70 12V 60W adapter',
    imageAlt: 'HP Poly Studio E70 12V 60W power supply 875K6AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-e70-display-clamp-pakistan',
    mpn: '875K8AA',
    brand: 'HP Poly',
    title: 'Poly Studio E70 Display Clamp Mount (875K8AA)',
    color: 'Black',
    price: 52290,
    categorySlugs: ['video-conferencing', 'ptz-cameras'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Mounting Kits',
    customLabel1: 'AV-Accessories',
    customLabel2: 'Display-Clamp',
    customLabel3: 'Studio-E70',
    weight: '0.80 kg',
    dims: ['26 cm', '15 cm', '9 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Official top-of-display clamp mount for clean zero-drill positioning of Poly Studio E70 camera',
    shortSummary: 'Poly Studio E70 Display Clamp (875K8AA) securely positions the Poly Studio E70 dual-lens 4K camera atop flat-panel boardroom displays.',
    specs: [
      'Model & SKU:Poly Studio E70 Display Clamp (MPN: 875K8AA)',
      'Compatibility:Poly Studio E70 Dual-Lens 4K Smart Camera (842F8AA)',
      'Mounting Style:Adjustable protective top-bezel clamp requiring zero wall drilling',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly Studio E70 Display Clamp (875K8AA) in Pakistan at PKR 52,290. Genuine HP Poly top-bezel clamp mount engineered for fast, zero-drill placement of the Poly Studio E70 camera on commercial boardroom displays.',
    seoMeta: 'Buy Poly Studio E70 Display Clamp (875K8AA) in Pakistan for PKR 52,290. Genuine HP Poly top-of-screen camera mount by AV Live.',
    seoTags: 'Poly Studio E70 display clamp Pakistan, 875K8AA price Pakistan, E70 camera mount',
    imageAlt: 'HP Poly Studio E70 display clamp mount 875K8AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-e70-vesa-mount-pakistan',
    mpn: '875K7AA',
    brand: 'HP Poly',
    title: 'Poly Studio E70 VESA Mount Kit (875K7AA)',
    color: 'Black',
    price: 20750,
    categorySlugs: ['video-conferencing', 'ptz-cameras'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Mounting Kits',
    customLabel1: 'AV-Accessories',
    customLabel2: 'VESA-Mount',
    customLabel3: 'Studio-E70',
    weight: '0.90 kg',
    dims: ['30 cm', '16 cm', '8 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Official HP Poly VESA mount bracket for attaching Poly Studio E70 directly to display VESA frames',
    shortSummary: 'Poly Studio E70 VESA Mount (875K7AA) mounts the Studio E70 smart camera directly to screen VESA mounts for carts and dual-display stands.',
    specs: [
      'Model & SKU:Poly Studio E70 VESA Mount (MPN: 875K7AA)',
      'Compatibility:Poly Studio E70 Smart Camera (842F8AA)',
      'Application:Ideal for dual-display credenza stands, AV carts, and recessed wall screens',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly Studio E70 VESA Mount (875K7AA) in Pakistan at PKR 20,750. Official HP Poly VESA bracket providing rigid display-frame alignment for the Poly Studio E70 dual-lens 4K camera.',
    seoMeta: 'Buy Poly Studio E70 VESA Mount (875K7AA) in Pakistan for PKR 20,750. Official HP Poly VESA camera bracket from AV Live.',
    seoTags: 'Poly Studio E70 VESA mount Pakistan, 875K7AA price Pakistan, E70 VESA bracket',
    imageAlt: 'HP Poly Studio E70 VESA mount bracket 875K7AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-e60-camera-mounting-bracket-pakistan',
    mpn: '89L88AA',
    brand: 'HP Poly',
    title: 'Poly Studio E60 Wall / Camera Mounting Bracket (89L88AA)',
    color: 'Black',
    price: 22850,
    categorySlugs: ['video-conferencing', 'ptz-cameras'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Mounting Kits',
    customLabel1: 'AV-Accessories',
    customLabel2: 'Wall-Mount',
    customLabel3: 'Studio-E60',
    weight: '0.85 kg',
    dims: ['24 cm', '18 cm', '12 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Official HP Poly wall & camera mounting bracket engineered for Poly Studio E60 12x MPTZ smart camera',
    shortSummary: 'Poly Studio E60 Camera Mounting Bracket (89L88AA) — rigid steel wall shelf bracket for eye-level installation of Poly Studio E60.',
    specs: [
      'Model & SKU:Poly Studio E60 Camera Mounting Bracket (MPN: 89L88AA)',
      'Compatibility:Poly Studio E60 4K 12x MPTZ Smart Camera (9W1A6AA)',
      'Installation:Rigid wall-mount camera shelf with integrated cable pass-through',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly Studio E60 Camera Mounting Bracket (89L88AA) in Pakistan at PKR 22,850. Official HP Poly wall mounting shelf bracket engineered for vibration-free installation of the Poly Studio E60 12x optical zoom camera.',
    seoMeta: 'Buy Poly Studio E60 Wall Mounting Bracket (89L88AA) in Pakistan for PKR 22,850. Genuine HP Poly PTZ wall mount from AV Live.',
    seoTags: 'Poly Studio E60 wall mount Pakistan, 89L88AA price Pakistan, E60 mounting bracket',
    imageAlt: 'HP Poly Studio E60 wall camera mounting bracket 89L88AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-e60-ceiling-mount-pakistan',
    mpn: '9W1A8AA',
    brand: 'HP Poly',
    title: 'Poly Studio E60 Inverted Ceiling Mount Kit (9W1A8AA)',
    color: 'Black',
    price: 41500,
    categorySlugs: ['video-conferencing', 'ptz-cameras'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Mounting Kits',
    customLabel1: 'AV-Accessories',
    customLabel2: 'Ceiling-Mount',
    customLabel3: 'Studio-E60',
    weight: '1.15 kg',
    dims: ['25 cm', '22 cm', '15 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Official HP Poly inverted ceiling mount kit for overhead Poly Studio E60 PTZ placement in auditoriums & classrooms',
    shortSummary: 'Poly Studio E60 Ceiling Mount (9W1A8AA) enables inverted overhead mounting of the Studio E60 12x MPTZ camera in lecture halls, boardrooms, and training centers.',
    specs: [
      'Model & SKU:Poly Studio E60 Ceiling Mount (MPN: 9W1A8AA)',
      'Compatibility:Poly Studio E60 4K 12x MPTZ Smart Camera (9W1A6AA)',
      'Orientation:Supports inverted ceiling mounting with automatic image-flip alignment',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly Studio E60 Ceiling Mount (9W1A8AA) in Pakistan at PKR 41,500. Official HP Poly overhead ceiling mount kit designed for inverted Studio E60 PTZ camera installations in auditoriums and large training rooms.',
    seoMeta: 'Buy Poly Studio E60 Ceiling Mount (9W1A8AA) in Pakistan for PKR 41,500. Genuine HP Poly overhead PTZ mount by AV Live.',
    seoTags: 'Poly Studio E60 ceiling mount Pakistan, 9W1A8AA price Pakistan, E60 overhead mount',
    imageAlt: 'HP Poly Studio E60 inverted ceiling mount kit 9W1A8AA',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-studio-e60-power-adapter-pakistan',
    mpn: '9W1A9AA#ABB',
    altSkus: ['9W1A9AA'],
    brand: 'HP Poly',
    title: 'Poly Studio E60 12V DC Power Adapter — 230V 50Hz (9W1A9AA#ABB)',
    color: 'Black',
    price: 11000,
    categorySlugs: ['video-conferencing', 'ptz-cameras'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Power Accessories',
    customLabel1: 'AV-Accessories',
    customLabel2: 'Power-Supply',
    customLabel3: 'Studio-E60',
    weight: '0.45 kg',
    dims: ['18 cm', '11 cm', '6 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Official HP Poly 12V DC external power adapter (230V 50Hz regional variant) for Studio E60 MPTZ camera',
    shortSummary: 'Poly Studio E60 Power Accessory (9W1A9AA#ABB) — genuine 12V DC power adapter (230V 50Hz regional variant) for non-PoE Studio E60 camera setups.',
    specs: [
      'Model & SKU:Poly Studio E60 12V DC Power Adapter (MPN: 9W1A9AA#ABB)',
      'Input / Output:230V 50Hz regional AC input to regulated 12V DC camera power',
      'Compatibility:Poly Studio E60 4K 12x MPTZ Smart Camera (9W1A6AA)',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly Studio E60 12V DC Power Adapter (9W1A9AA#ABB) in Pakistan at PKR 11,000. Genuine 230V 50Hz regional AC-to-12V DC power supply for Poly Studio E60 PTZ smart camera installations.',
    seoMeta: 'Buy Poly Studio E60 12V DC Power Adapter (9W1A9AA#ABB) in Pakistan for PKR 11,000. Genuine 230V HP Poly power kit from AV Live.',
    seoTags: 'Poly Studio E60 power adapter Pakistan, 9W1A9AA#ABB price Pakistan, E60 12V DC PSU',
    imageAlt: 'HP Poly Studio E60 12V DC power adapter 9W1A9AA#ABB',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-poe-plus-8023at-midspan-power-kit-pakistan',
    mpn: '85X03AA#ABB',
    altSkus: ['85X03AA'],
    brand: 'HP Poly',
    title: 'Poly 802.3at PoE+ Mid-Span Power Kit (55V/30W) for Studio E60 & Trio C60 (85X03AA#ABB)',
    color: 'Black',
    price: 20335,
    categorySlugs: ['video-conferencing', 'speakerphones', 'ptz-cameras'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Power Accessories',
    customLabel1: 'AV-Accessories',
    customLabel2: 'PoE-Injector',
    customLabel3: 'PoE-Plus-8023at',
    weight: '0.68 kg',
    dims: ['23 cm', '14 cm', '7 cm'],
    images: POLY_PHONE_IMG,
    highlight: 'Official 55V/30W IEEE 802.3at PoE+ mid-span injector kit (230V regional variant) for Poly Trio C60, Studio E60 & PoE+ endpoints',
    shortSummary: 'Poly 802.3at PoE+ Mid-Span Power Kit (85X03AA#ABB) — 55V/30W 230V regional injector kit powering Poly Trio C60 conference phones and Studio E60 PoE+ cameras where switch PoE+ is unavailable.',
    specs: [
      'Model & SKU:Poly 802.3at PoE+ Mid-Span Power Kit (MPN: 85X03AA#ABB)',
      'Power Standard:55V / 30W IEEE 802.3at Type 2 Class 4 PoE+ mid-span injector (230V 50Hz regional variant)',
      'Compatibility:Poly Trio C60 (849B6AA), Poly Studio E60 (9W1A6AA), and standard 802.3at PoE+ endpoints',
      'Included Kit:Mid-span PoE+ injector, regional AC power cord, and Ethernet patch cable',
      'Warranty:1-Year Official HP Poly Accessory Warranty',
    ],
    description:
      'Poly 802.3at PoE+ Mid-Span Power Kit (85X03AA#ABB) in Pakistan at PKR 20,335. Delivers regulated 55V/30W IEEE 802.3at PoE+ power over Ethernet for Poly Trio C60 conference phones and Poly Studio E60 smart cameras in non-PoE network rooms.',
    seoMeta: 'Buy Poly 802.3at PoE+ Mid-Span Power Kit (85X03AA#ABB) in Pakistan for PKR 20,335. 55V/30W PoE+ injector for Studio E60 & Trio C60.',
    seoTags: 'Poly PoE+ power kit Pakistan, 85X03AA#ABB price Pakistan, 802.3at mid-span injector, Studio E60 Trio C60 PoE kit',
    imageAlt: 'HP Poly 802.3at PoE+ mid-span power injector kit 85X03AA#ABB',
  }),

  buildPolyEnterpriseItem({
    slug: 'vaddio-thin-profile-wall-mount-poly-e70-pakistan',
    mpn: '535-2000-252',
    brand: 'Vaddio',
    title: 'Vaddio Thin-Profile Wall Mount for Poly Studio E70 (535-2000-252)',
    color: 'Black',
    price: 31540,
    categorySlugs: ['video-conferencing', 'ptz-cameras'],
    googleProductCategory: ACC_CAT,
    productType: 'Video Conferencing > Camera Wall Mounts',
    customLabel1: 'AV-Accessories',
    customLabel2: 'Wall-Mount',
    customLabel3: 'Vaddio-E70',
    weight: '1.20 kg',
    dims: ['34 cm', '16 cm', '10 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Heavy-gauge architectural thin-profile wall mount purpose-engineered by Vaddio for the Poly Studio E70 camera',
    shortSummary: 'Vaddio Thin-Profile Wall Mount (535-2000-252) designed specifically for flush architectural mounting of the HP Poly Studio E70 4K camera.',
    specs: [
      'Model & SKU:Vaddio Thin-Profile Wall Mount (MPN: 535-2000-252)',
      'Compatibility:Custom-drilled mounting footprint for Poly Studio E70 (842F8AA)',
      'Design:Low-profile powder-coated steel bracket with concealed drywall/gang-box cable pass-through',
      'Warranty:Official Vaddio / Legrand AV Hardware Warranty',
    ],
    description:
      'Vaddio Thin-Profile Wall Mount for Poly Studio E70 (535-2000-252) in Pakistan at PKR 31,540. Precision-engineered steel architectural mount delivering clean flush wall placement and hidden cabling for Poly Studio E70 boardroom cameras.',
    seoMeta: 'Buy Vaddio Thin-Profile Wall Mount for Poly Studio E70 (535-2000-252) in Pakistan for PKR 31,540. Supplied by AV Live.',
    seoTags: 'Vaddio 535-2000-252 Pakistan, Poly Studio E70 wall mount, Vaddio thin profile mount',
    imageAlt: 'Vaddio thin-profile wall mount for Poly Studio E70 535-2000-252',
  }),

  // --- Poly+ Elite 3-Year Support Service Plans (7 SKUs) ---
  buildPolyEnterpriseItem({
    slug: 'poly-plus-elite-3-year-support-studio-x52-pakistan',
    mpn: 'E87620312',
    brand: 'HP Poly',
    title: 'Poly+ Elite 3-Year Support Service for Studio X52 (E87620312)',
    color: 'Black',
    price: 468535,
    categorySlugs: ['video-conferencing'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Support & Maintenance Contracts',
    customLabel1: 'Poly-Support',
    customLabel2: '3-Year-Elite',
    customLabel3: 'Studio-X52',
    weight: '0.10 kg',
    dims: ['21 cm', '15 cm', '1 cm'],
    images: POLY_IMG,
    highlight: 'Official 3-Year HP Poly+ Elite support contract with 24/7 priority engineering & advance hardware replacement for Studio X52',
    shortSummary: 'Poly+ Elite 3-Year Support Service (E87620312) for HP Poly Studio X52 — 24/7 global tech support, advance RMA replacement, and Poly Lens premium insights.',
    specs: [
      'Service SKU:Poly+ Elite 3-Year Support — Studio X52 (MPN: E87620312)',
      'Coverage Term:36 Months (3 Years) official HP Poly Enterprise Support',
      'Covered Hardware:Poly Studio X52 All-in-One 4K Video Bar (8D8K2AA)',
      'SLA Benefits:24/7 priority engineer access, advance hardware replacement, software upgrades & Poly Lens premium features',
      'Procurement:Includes official HP Poly service certificate & FBR GST invoice for corporate/PPRA tenders',
    ],
    description:
      'Poly+ Elite 3-Year Support Service for Poly Studio X52 (E87620312) in Pakistan at PKR 468,535. Provides 36 months of 24/7 priority HP Poly technical support, advance hardware replacement, firmware upgrades, and enterprise Poly Lens management.',
    seoMeta: 'Buy Poly+ Elite 3-Year Support for Studio X52 (E87620312) in Pakistan for PKR 468,535. Official 3-year HP Poly warranty & SLA.',
    seoTags: 'Poly+ Elite X52 Pakistan, E87620312 price Pakistan, Poly Studio X52 3 year support',
    imageAlt: 'HP Poly+ Elite 3-Year Support Service for Poly Studio X52 E87620312',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-plus-elite-3-year-support-studio-x72-pakistan',
    mpn: 'U99PFPV',
    brand: 'HP Poly',
    title: 'Poly+ Elite 3-Year Support Service for Studio X72 (U99PFPV)',
    color: 'Black',
    price: 911335,
    categorySlugs: ['video-conferencing', 'large-room'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Support & Maintenance Contracts',
    customLabel1: 'Poly-Support',
    customLabel2: '3-Year-Elite',
    customLabel3: 'Studio-X72',
    weight: '0.10 kg',
    dims: ['21 cm', '15 cm', '1 cm'],
    images: POLY_IMG,
    highlight: 'Official 3-Year HP Poly+ Elite support contract with 24/7 priority SLA & advance hardware replacement for Studio X72',
    shortSummary: 'Poly+ Elite 3-Year Support Service (U99PFPV) for HP Poly Studio X72 — 36-month enterprise coverage with advance replacement and priority technical support.',
    specs: [
      'Service SKU:Poly+ Elite 3-Year Support — Studio X72 (MPN: U99PFPV)',
      'Coverage Term:36 Months (3 Years) official HP Poly Enterprise Support',
      'Covered Hardware:Poly Studio X72 Dual-Lens 4K Video Bar (A4LZ8AA)',
      'SLA Benefits:24/7 priority engineer access, advance hardware replacement, firmware releases & Poly Lens premium telemetry',
      'Procurement:Official HP Poly digital entitlement + FBR GST invoice for banking & government tenders',
    ],
    description:
      'Poly+ Elite 3-Year Support Service for Poly Studio X72 (U99PFPV) in Pakistan at PKR 911,335. Protects large executive boardrooms with 3 years of 24/7 HP Poly priority engineering support, advance RMA hardware swap, and Poly Lens cloud tools.',
    seoMeta: 'Buy Poly+ Elite 3-Year Support for Studio X72 (U99PFPV) in Pakistan for PKR 911,335. Official 3-year HP Poly enterprise contract.',
    seoTags: 'Poly+ Elite X72 Pakistan, U99PFPV price Pakistan, Poly Studio X72 3 year support',
    imageAlt: 'HP Poly+ Elite 3-Year Support Service for Poly Studio X72 U99PFPV',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-plus-elite-3-year-support-g62-pakistan',
    mpn: 'U86WKPV',
    brand: 'HP Poly',
    title: 'Poly+ Elite 3-Year Support Service for Studio G62 Codec (U86WKPV)',
    color: 'Black',
    price: 394250,
    categorySlugs: ['video-conferencing', 'boardroom-codecs'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Support & Maintenance Contracts',
    customLabel1: 'Poly-Support',
    customLabel2: '3-Year-Elite',
    customLabel3: 'Studio-G62',
    weight: '0.10 kg',
    dims: ['21 cm', '15 cm', '1 cm'],
    images: POLY_CODEC_IMG,
    highlight: 'Official 3-Year HP Poly+ Elite support contract for Poly Studio G62 modular video conferencing codec',
    shortSummary: 'Poly+ Elite 3-Year Support Service (U86WKPV) for HP Poly Studio G62 codec (A01KCAA) with 24/7 support, advance replacement, and firmware updates.',
    specs: [
      'Service SKU:Poly+ Elite 3-Year Support — Studio G62 (MPN: U86WKPV)',
      'Coverage Term:36 Months (3 Years) official HP Poly Enterprise Support',
      'Covered Hardware:Poly Studio G62 Modular Base Codec (A01KCAA)',
      'SLA Benefits:24/7 priority support, advance hardware replacement & Poly Lens premium fleet analytics',
    ],
    description:
      'Poly+ Elite 3-Year Support Service for Poly Studio G62 Codec (U86WKPV) in Pakistan at PKR 394,250. Delivers 3 years of 24/7 HP Poly priority technical support and advance hardware replacement for mission-critical G62 rooms.',
    seoMeta: 'Buy Poly+ Elite 3-Year Support for Studio G62 (U86WKPV) in Pakistan for PKR 394,250. Official 3-year HP Poly support plan.',
    seoTags: 'Poly+ Elite G62 Pakistan, U86WKPV price Pakistan, Poly G62 3 year support',
    imageAlt: 'HP Poly+ Elite 3-Year Support Service for Poly Studio G62 U86WKPV',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-plus-elite-3-year-support-studio-e70-pakistan',
    mpn: 'E87090312',
    brand: 'HP Poly',
    title: 'Poly+ Elite 3-Year Support Service for Studio E70 Camera (E87090312)',
    color: 'White',
    price: 747000,
    categorySlugs: ['video-conferencing', 'ptz-cameras'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Support & Maintenance Contracts',
    customLabel1: 'Poly-Support',
    customLabel2: '3-Year-Elite',
    customLabel3: 'Studio-E70',
    weight: '0.10 kg',
    dims: ['21 cm', '15 cm', '1 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Official 3-Year HP Poly+ Elite support service for Poly Studio E70 dual-lens 4K smart camera',
    shortSummary: 'Poly+ Elite 3-Year Support Service (E87090312) for HP Poly Studio E70 (842F8AA) covering 36 months of advance RMA replacement and 24/7 priority support.',
    specs: [
      'Service SKU:Poly+ Elite 3-Year Support — Studio E70 (MPN: E87090312)',
      'Coverage Term:36 Months (3 Years) official HP Poly Enterprise Support',
      'Covered Hardware:Poly Studio E70 Dual-Lens 4K Smart Camera (842F8AA)',
      'SLA Benefits:24/7 priority technical support, advance camera replacement & Poly DirectorAI software updates',
    ],
    description:
      'Poly+ Elite 3-Year Support Service for Poly Studio E70 (E87090312) in Pakistan at PKR 747,000. Ensures 3 years of uninterrupted boardroom camera uptime with 24/7 HP Poly engineering support and advance hardware replacement.',
    seoMeta: 'Buy Poly+ Elite 3-Year Support for Studio E70 (E87090312) in Pakistan for PKR 747,000. Official HP Poly 3-year service plan.',
    seoTags: 'Poly+ Elite E70 Pakistan, E87090312 price Pakistan, Poly Studio E70 3 year support',
    imageAlt: 'HP Poly+ Elite 3-Year Support Service for Poly Studio E70 E87090312',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-plus-elite-3-year-support-studio-e60-pakistan',
    mpn: 'U86M5PV',
    brand: 'HP Poly',
    title: 'Poly+ Elite 3-Year Support Service for Studio E60 Camera (U86M5PV)',
    color: 'Black',
    price: 290500,
    categorySlugs: ['video-conferencing', 'ptz-cameras'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Support & Maintenance Contracts',
    customLabel1: 'Poly-Support',
    customLabel2: '3-Year-Elite',
    customLabel3: 'Studio-E60',
    weight: '0.10 kg',
    dims: ['21 cm', '15 cm', '1 cm'],
    images: POLY_CAM_IMG,
    highlight: 'Official 3-Year HP Poly+ Elite support service for Poly Studio E60 12x optical zoom MPTZ camera',
    shortSummary: 'Poly+ Elite 3-Year Support Service (U86M5PV) for HP Poly Studio E60 (9W1A6AA) with 36-month advance replacement and priority technical support.',
    specs: [
      'Service SKU:Poly+ Elite 3-Year Support — Studio E60 (MPN: U86M5PV)',
      'Coverage Term:36 Months (3 Years) official HP Poly Enterprise Support',
      'Covered Hardware:Poly Studio E60 4K 12x Optical Zoom MPTZ Smart Camera (9W1A6AA)',
      'SLA Benefits:24/7 priority engineering support, advance hardware replacement & firmware upgrades',
    ],
    description:
      'Poly+ Elite 3-Year Support Service for Poly Studio E60 (U86M5PV) in Pakistan at PKR 290,500. Covers your Studio E60 12x MPTZ camera for 3 full years with 24/7 HP Poly priority support and advance RMA swap.',
    seoMeta: 'Buy Poly+ Elite 3-Year Support for Studio E60 (U86M5PV) in Pakistan for PKR 290,500. Official HP Poly 3-year camera SLA.',
    seoTags: 'Poly+ Elite E60 Pakistan, U86M5PV price Pakistan, Poly Studio E60 3 year support',
    imageAlt: 'HP Poly+ Elite 3-Year Support Service for Poly Studio E60 U86M5PV',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-plus-elite-3-year-support-tc10-pakistan',
    mpn: 'E37760312',
    brand: 'HP Poly',
    title: 'Poly+ Elite 3-Year Support Service for TC10 Touch Controller (E37760312)',
    color: 'White',
    price: 283446,
    categorySlugs: ['touch-panels', 'video-conferencing'],
    googleProductCategory: VC_CAT,
    productType: 'Video Conferencing > Support & Maintenance Contracts',
    customLabel1: 'Poly-Support',
    customLabel2: '3-Year-Elite',
    customLabel3: 'Poly-TC10',
    weight: '0.10 kg',
    dims: ['21 cm', '15 cm', '1 cm'],
    images: POLY_TOUCH_IMG,
    highlight: 'Official 3-Year HP Poly+ Elite support contract for Poly TC10 10-inch PoE touch controller',
    shortSummary: 'Poly+ Elite 3-Year Support Service (E37760312) for HP Poly TC10 touch controller (875J5AA#AC3) with 24/7 support and advance hardware replacement.',
    specs: [
      'Service SKU:Poly+ Elite 3-Year Support — Poly TC10 (MPN: E37760312)',
      'Coverage Term:36 Months (3 Years) official HP Poly Enterprise Support',
      'Covered Hardware:Poly TC10 10-Inch PoE Touch Controller (875J5AA#AC3)',
      'SLA Benefits:24/7 priority support, advance hardware replacement & Poly Lens premium monitoring',
    ],
    description:
      'Poly+ Elite 3-Year Support Service for Poly TC10 Touch Controller (E37760312) in Pakistan at PKR 283,446. Extends full 3-year HP Poly enterprise support and advance hardware replacement to your TC10 touch consoles.',
    seoMeta: 'Buy Poly+ Elite 3-Year Support for TC10 Controller (E37760312) in Pakistan for PKR 283,446. Official 3-year HP Poly SLA.',
    seoTags: 'Poly+ Elite TC10 Pakistan, E37760312 price Pakistan, Poly TC10 3 year support',
    imageAlt: 'HP Poly+ Elite 3-Year Support Service for Poly TC10 E37760312',
  }),

  buildPolyEnterpriseItem({
    slug: 'poly-plus-elite-3-year-support-trio-c60-pakistan',
    mpn: 'U86VBPP',
    brand: 'HP Poly',
    title: 'Poly+ Elite 3-Year Support Service for Trio C60 (U86VBPP)',
    color: 'Black',
    price: 59345,
    categorySlugs: ['speakerphones', 'ip-phones', 'voip-phone-systems'],
    googleProductCategory: PHONE_CAT,
    productType: 'Conference Phones > Support & Maintenance Contracts',
    customLabel1: 'Poly-Support',
    customLabel2: '3-Year-Elite',
    customLabel3: 'Trio-C60',
    weight: '0.10 kg',
    dims: ['21 cm', '15 cm', '1 cm'],
    images: POLY_PHONE_IMG,
    highlight: 'Official 3-Year HP Poly+ Elite support contract for Poly Trio C60 IP conference phone',
    shortSummary: 'Poly+ Elite 3-Year Support Service (U86VBPP) for Poly Trio C60 (849B6AA) delivering 36 months of 24/7 support and advance hardware swap.',
    specs: [
      'Service SKU:Poly+ Elite 3-Year Support — Trio C60 (MPN: U86VBPP)',
      'Coverage Term:36 Months (3 Years) official HP Poly Enterprise Support',
      'Covered Hardware:Poly Trio C60 Smart IP Conference Phone (849B6AA)',
      'SLA Benefits:24/7 priority support, advance hardware replacement & firmware updates',
    ],
    description:
      'Poly+ Elite 3-Year Support Service for Poly Trio C60 (U86VBPP) in Pakistan at PKR 59,345. Official 3-year HP Poly enterprise maintenance plan with advance hardware replacement and 24/7 support.',
    seoMeta: 'Buy Poly+ Elite 3-Year Support for Trio C60 (U86VBPP) in Pakistan for PKR 59,345. Official 3-year HP Poly conference phone SLA.',
    seoTags: 'Poly+ Elite Trio C60 Pakistan, U86VBPP price Pakistan, Poly Trio C60 3 year support',
    imageAlt: 'HP Poly+ Elite 3-Year Support Service for Poly Trio C60 U86VBPP',
  }),
];

export const POLY_ENTERPRISE_GMC_METADATA: Record<
  string,
  Omit<PolyEnterpriseCatalogEntry, 'slug' | 'altSkus'>
> = Object.fromEntries(
  POLY_ENTERPRISE_CATALOG_ITEMS.map(({ slug, altSkus: _alt, ...rest }) => [slug, rest])
);

export const POLY_ENTERPRISE_SKU_TO_CANONICAL_SLUG: Record<string, string> = (() => {
  const map: Record<string, string> = {
    // Authoritative SKU aliases for updated existing SKUs
    '8D8K2AA': 'poly-studio-x52-pakistan',
    '8d8k2aa': 'poly-studio-x52-pakistan',
    '7200-87620-001': 'poly-studio-x52-pakistan',
    'A4LZ8AA': 'poly-studio-x72-pakistan',
    'a4lz8aa': 'poly-studio-x72-pakistan',
  };
  for (const item of POLY_ENTERPRISE_CATALOG_ITEMS) {
    const keys = [item.mpn, item.gmcId, ...(item.altSkus || [])];
    for (const k of keys) {
      if (!k) continue;
      map[k] = item.slug;
      map[k.toLowerCase()] = item.slug;
    }
  }
  return map;
})();

export const POLY_ENTERPRISE_SHIPPING_WEIGHTS: Record<string, string> = Object.fromEntries(
  POLY_ENTERPRISE_CATALOG_ITEMS.map((item) => [item.slug, item.shippingWeight])
);
