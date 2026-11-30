/**
 * Isolated OEM Engineering Specification Profiles (HP Poly, Cisco Webex, Logitech, Horion, Yealink)
 *
 * CRITICAL BUNDLE INVARIANT:
 * This module MUST remain strictly lazy-loaded (imported only by ProductDetails, Brand/Integration hubs,
 * and Wave-1 Express SSR in server.ts). NEVER import this file into Home.tsx or gmc-feed.ts so the
 * initial landing bundle remains <= 200 KB gzipped.
 */

export type RoomTierKey = 'huddle' | 'medium' | 'boardroom' | 'auditorium' | 'desk';
export type PlatformKey = 'teams' | 'zoom' | 'webex' | 'byod' | 'sip';

export interface OemAiFeature {
  name: string;
  benefit: string;
}

export interface OemIoPort {
  port: string;
  spec: string;
  purpose: string;
}

export interface OemSpecProfile {
  slug: string;
  brand: 'HP Poly' | 'Cisco' | 'Logitech' | 'Horion' | 'Yealink';
  modelFamily: string;
  roomTierKey: RoomTierKey;
  platforms: PlatformKey[];
  roomFit: {
    tierLabel: string;
    seating: string;
    dimensionsFt: string;
    tableShape: string;
    micThrowMeters: string;
    displaySupport: string;
  };
  architecture: {
    deploymentMode: string;
    certifiedPlatforms: string[];
    interopSummary: string;
    bestWhen: string;
    avoidWhen: string;
  };
  opticsAndAudio: {
    cameraSensor: string;
    fieldOfView: string;
    zoomSpec: string;
    micArray: string;
    speakers: string;
    aiSuite: OemAiFeature[];
  };
  rearIoPorts: OemIoPort[];
  inTheBox: string[];
  cloudManagement: {
    platform: string;
    capabilities: string[];
    localSlaNote: string;
  };
  siblingComparison: {
    compareWithSlug: string;
    compareWithName: string;
    keyDifference: string;
    chooseThisIf: string;
    chooseSiblingIf: string;
  };
}

export const OEM_SPEC_PROFILES: Record<string, OemSpecProfile> = {
  'poly-studio-x32-pakistan': {
    slug: 'poly-studio-x32-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Poly Studio X Series (Gen 2)',
    roomTierKey: 'huddle',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Focus & Huddle Rooms',
      seating: '2–5 People',
      dimensionsFt: '10 × 12 ft (up to 14 ft depth)',
      tableShape: 'Compact square, round, or 4–6 seat huddle table',
      micThrowMeters: '4.57 m (15 ft)',
      displaySupport: 'Single 4K HDMI display (touch optional via TC10)',
    },
    architecture: {
      deploymentMode: 'All-in-One Android Video Appliance + USB-C BYOD',
      certifiedPlatforms: ['Microsoft Teams Rooms on Android', 'Zoom Rooms', 'Google Meet', 'SIP / H.323'],
      interopSummary: 'Runs native Teams Rooms or Zoom Rooms without a dedicated room PC, and switches cleanly into USB-C BYOD mode for ad-hoc guest laptops.',
      bestWhen: 'Standardizing 5–50 compact huddle rooms across corporate floors where IT wants zero-PC cabling and fast PoE+ touch control.',
      avoidWhen: 'Your table extends beyond 14 feet or requires dual displays—step up to Poly Studio X52 for dual-screen 20MP telephoto clarity.',
    },
    opticsAndAudio: {
      cameraSensor: '20 MP 4K UltraHD CMOS sensor',
      fieldOfView: '120° Horizontal / 129° Diagonal wide-angle',
      zoomSpec: '5x digital zoom with lossless 4K cropping',
      micArray: '4-element MEMS beamforming microphone array',
      speakers: 'Acoustic-chamber stereo speakers tuned for vocal intelligibility',
      aiSuite: [
        { name: 'Poly DirectorAI', benefit: 'Automatically frames active speakers, groups, or individual tiles (People Framing) without manual PTZ remotes.' },
        { name: 'Poly NoiseBlockAI', benefit: 'Filters HVAC fan rumble, keyboard clicks, and corridor chatter common in glass-walled offices.' },
        { name: 'Poly Acoustic Fence', benefit: 'Creates a virtual audio perimeter so outside hallway voices never trigger remote speaker switching.' },
      ],
    },
    rearIoPorts: [
      { port: '1× HDMI Out (2.0)', spec: '4K @ 60Hz', purpose: 'Primary room display connection' },
      { port: '1× HDMI In', spec: '4K @ 30Hz', purpose: 'Wired laptop content ingest' },
      { port: '1× USB-C (5Gbps)', spec: 'DP Alt Mode / Device Mode', purpose: 'Single-cable BYOD guest meetings' },
      { port: '2× USB-A', spec: 'USB 3.0', purpose: 'Touch display or peripheral expansion' },
      { port: '1× RJ-45 Ethernet', spec: '10/100/1000 Mbps + PoE+', purpose: 'Network data and TC10 pairing over LAN' },
      { port: 'Wireless', spec: 'Wi-Fi 6 (802.11ax) + Bluetooth 5.0', purpose: 'AirPlay/Miracast sharing & remote management' },
    ],
    inTheBox: [
      'Poly Studio X32 All-in-One 4K Video Bar',
      'Universal wall mount bracket & display clamp hardware',
      'HDMI cable (1.83 m) and Cat5e/6 Ethernet patch cord',
      'Universal power supply with regional cord & privacy lens cover',
    ],
    cloudManagement: {
      platform: 'HP Poly Lens Cloud',
      capabilities: [
        'Zero-touch multi-branch onboarding and automated Poly VideoOS firmware scheduling',
        'Live room health telemetry, peripheral disconnect alerts, and acoustic analytics',
        'Centralized policy templates for Microsoft Teams and Zoom Rooms across branches',
      ],
      localSlaNote: 'Delivered with serial-verified HP Poly warranty, FBR GST invoice, and AV Live 15-minute remote/on-site SLA across Lahore, Karachi & Islamabad.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-studio-x52-pakistan',
      compareWithName: 'Poly Studio X52',
      keyDifference: 'X32 uses a 120° ultra-wide lens for close huddle seating and 1 HDMI out; X52 tightens to a 95° low-distortion lens with 6.09m mic range and dual 4K display output.',
      chooseThisIf: 'People sit within 3–4 feet of the screen and you need compact single-display simplicity.',
      chooseSiblingIf: 'You have 6–12 seats, dual screens, or a 16–20 ft table depth where edge distortion matters.',
    },
  },

  'poly-studio-x50-pakistan': {
    slug: 'poly-studio-x50-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Poly Studio X Series',
    roomTierKey: 'medium',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Small to Medium Conference Rooms',
      seating: '6–10 People',
      dimensionsFt: '14 × 18 ft (up to 20 ft depth)',
      tableShape: 'Standard rectangular or boat-shaped conference table',
      micThrowMeters: '7.62 m (25 ft) beamforming pickup',
      displaySupport: 'Dual 4K HDMI displays (People + Content)',
    },
    architecture: {
      deploymentMode: 'All-in-One Android Video Bar + TC8 Touch Controller',
      certifiedPlatforms: ['Microsoft Teams Rooms', 'Zoom Rooms', 'RingCentral', 'Native SIP / H.323'],
      interopSummary: 'Runs native cloud meeting apps directly on embedded Poly VideoOS—no room PC required—with instant wireless sharing via AirPlay, Miracast, or HDMI.',
      bestWhen: 'Upgrading mid-sized boardrooms that need dual-display layout and 25 ft mic pickup at a proven enterprise price point.',
      avoidWhen: 'You require the newer 20MP 95° zero-distortion optics and Wi-Fi 6 of the Gen-2 Poly Studio X52.',
    },
    opticsAndAudio: {
      cameraSensor: '4K UltraHD EPTZ camera sensor',
      fieldOfView: '120° Diagonal Field of View',
      zoomSpec: '5x digital zoom with automatic speaker tracking',
      micArray: '3× MEMS + 2× 2nd-order beamforming microphones',
      speakers: 'Dual full-range acoustic chamber stereo speakers',
      aiSuite: [
        { name: 'Poly DirectorAI Framing', benefit: 'Smoothly transitions between group framing and active speaker close-ups.' },
        { name: 'NoiseBlockAI + Acoustic Fence', benefit: 'Blocks generator hum, AC drafts, and adjacent meeting room bleed.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out', spec: '4K UltraHD', purpose: 'Dual-display people + shared presentation layout' },
      { port: '1× HDMI In', spec: '1080p/4K', purpose: 'Direct wired laptop content sharing' },
      { port: '1× USB-C + 2× USB-A', spec: 'USB 3.0', purpose: 'Device Mode BYOD & expansion accessories' },
      { port: '1× 3.5mm Line In / Out', spec: 'Analog Audio', purpose: 'Room DSP or external ceiling audio bridge' },
      { port: '1× RJ-45 Gigabit LAN', spec: '10/100/1000 Mbps', purpose: 'Primary enterprise network & TC8 pairing' },
    ],
    inTheBox: [
      'Poly Studio X50 All-in-One 4K Video Bar',
      'Poly TC8 8-inch PoE Touch Controller (bundle)',
      'Wall mount kit, HDMI cable, Cat5e LAN cables & power adapter',
    ],
    cloudManagement: {
      platform: 'HP Poly Lens + Native SIP/H.323 WebUI',
      capabilities: [
        'Centralized firmware updates and room utilization reporting via Poly Lens',
        'One-touch calendar join (OBTP) via Microsoft Exchange / Google Workspace',
        'Local HTTPS WebUI for air-gapped banking or defense networks',
      ],
      localSlaNote: 'In stock in Lahore for same-day dispatch nationwide with FBR GST invoicing and AV Live 15-minute engineering callback.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-studio-x52-pakistan',
      compareWithName: 'Poly Studio X52',
      keyDifference: 'X50 offers strong value with TC8 touch control and 3.5mm audio I/O; X52 upgrades to a sharper 20MP 95° camera, Wi-Fi 6, and TC10 controller ecosystem.',
      chooseThisIf: 'You want maximum PKR value for a 6–10 person dual-display room with a touch console included.',
      chooseSiblingIf: 'You want the sharpest 20MP Gen-2 camera optics and longest multi-year OS lifecycle.',
    },
  },

  'poly-studio-x50-tc8-special-offer-pakistan': {
    slug: 'poly-studio-x50-tc8-special-offer-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Poly Studio X Series (Promotional Bundle)',
    roomTierKey: 'medium',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Medium Conference Rooms (Turnkey Bundle)',
      seating: '6–10 People',
      dimensionsFt: '14 × 18 ft (up to 20 ft depth)',
      tableShape: 'Rectangular 6–10 seat boardroom table',
      micThrowMeters: '7.62 m (25 ft)',
      displaySupport: 'Dual 4K HDMI displays + 8" tabletop TC8 console',
    },
    architecture: {
      deploymentMode: 'All-in-One Android Appliance + TC8 PoE Touch Console',
      certifiedPlatforms: ['Microsoft Teams Rooms', 'Zoom Rooms', 'Google Meet Interop', 'SIP / H.323'],
      interopSummary: 'Complete turnkey boardroom package pairing the dual-screen Studio X50 bar with the tabletop TC8 controller for instant one-touch meeting join.',
      bestWhen: 'Deploying multiple 6–10 person rooms on a strict CapEx budget (PKR 399,000 all-in with free nationwide delivery).',
      avoidWhen: 'Your boardroom exceeds 12 seats or 22 ft length—choose Poly Studio X72 or Poly G7500 instead.',
    },
    opticsAndAudio: {
      cameraSensor: '4K UltraHD EPTZ camera',
      fieldOfView: '120° Diagonal Field of View',
      zoomSpec: '5x digital zoom with intelligent speaker framing',
      micArray: 'Integrated beamforming MEMS microphone array (25 ft pickup)',
      speakers: 'Stereo acoustic-chamber speakers',
      aiSuite: [
        { name: 'Poly DirectorAI', benefit: 'Hands-free speaker tracking and group framing with zero remote juggling.' },
        { name: 'NoiseBlockAI & Acoustic Fence', benefit: 'Isolates meeting voices from hallway and HVAC noise.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out', spec: '4K UltraHD', purpose: 'Dual monitor support (far-end video + slides)' },
      { port: '1× HDMI In', spec: '1080p/4K', purpose: 'Wired laptop content share' },
      { port: '1× USB-C + 2× USB-A', spec: 'USB 3.0', purpose: 'BYOD USB mode and peripheral support' },
      { port: '1× 3.5mm Audio In/Out', spec: 'Line-level', purpose: 'External room audio/DSP connectivity' },
      { port: '1× RJ-45 LAN + TC8 PoE', spec: 'Gigabit Ethernet', purpose: 'IP network & tabletop touch controller link' },
    ],
    inTheBox: [
      'Poly Studio X50 4K All-in-One Video Bar (2215-86399-001)',
      'Poly TC8 8-inch Capacitive Touch Controller',
      'Wall mount bracket, HDMI cable, Ethernet cable & power supply',
      'Free insured nationwide delivery across Pakistan',
    ],
    cloudManagement: {
      platform: 'HP Poly Lens Cloud',
      capabilities: [
        'Remote fleet inventory, firmware updates, and call-quality diagnostics',
        'Seamless switching between Zoom Rooms, Teams Rooms, and Device Mode',
      ],
      localSlaNote: 'Covered by AV Live warranty, free nationwide shipping, and 15-minute SLA deployment support in Lahore, Karachi & Islamabad.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-studio-x52-pakistan',
      compareWithName: 'Poly Studio X52',
      keyDifference: 'This bundle delivers a complete X50 + TC8 room kit at PKR 399,000; the X52 offers Gen-2 20MP 95° optics at a higher enterprise tier.',
      chooseThisIf: 'You want the highest PKR ROI turnkey dual-screen room kit with touch controller included.',
      chooseSiblingIf: 'Your procurement requires the latest 20MP Gen-2 sensor and TC10 room scheduling panel.',
    },
  },

  'poly-studio-x52-pakistan': {
    slug: 'poly-studio-x52-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Poly Studio X Series (Gen 2)',
    roomTierKey: 'medium',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Medium to Medium-Large Conference Rooms',
      seating: '6–12 People',
      dimensionsFt: '15 × 20 ft (up to 22 ft depth)',
      tableShape: 'Rectangular or wide-angle 8–12 seat boardroom table',
      micThrowMeters: '6.09 m (20 ft) built-in (expandable via IP table mic)',
      displaySupport: 'Dual 4K HDMI displays + Poly TC10 10" controller',
    },
    architecture: {
      deploymentMode: 'Gen-2 Android All-in-One Appliance + USB-C Device Mode',
      certifiedPlatforms: ['Microsoft Teams Rooms on Android', 'Zoom Rooms', 'Google Meet', 'RingCentral', 'SIP / H.323'],
      interopSummary: 'Purpose-built Gen-2 appliance eliminating PC maintenance while supporting both native cloud room apps and single-cable USB-C BYOD.',
      bestWhen: 'Outfitting modern corporate 8–12 seat rooms where sharp facial detail at the far end of the table and crisp glass-room acoustics are mandatory.',
      avoidWhen: 'Your boardroom seats 16–24 executives or stretches beyond 25 ft—upgrade to the dual-lens Poly Studio X72.',
    },
    opticsAndAudio: {
      cameraSensor: '20 MP 4K UltraHD sensor engineered for natural perspective',
      fieldOfView: '95° Horizontal / 110° Diagonal (minimal fisheye distortion)',
      zoomSpec: '5x digital zoom retaining crisp HD framing at 20 ft',
      micArray: '2× MEMS + 2× 2nd-order directional beamforming microphones',
      speakers: 'Dual acoustic-chamber stereo speakers (2× 20W RMS output)',
      aiSuite: [
        { name: 'Poly DirectorAI (People, Group & Speaker Framing)', benefit: 'Crops individual remote tiles so far-end participants see every executive clearly, even on long tables.' },
        { name: 'Poly NoiseBlockAI', benefit: 'Suppresses mechanical keyboard clatter, paper shuffling, and AC compressors in real time.' },
        { name: 'Poly Acoustic Fence', benefit: 'Blocks speech from open corridors outside glass boardroom partitions.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out (2.0)', spec: 'Dual 4K @ 60Hz', purpose: 'Simultaneous remote gallery + high-res presentation displays' },
      { port: '1× HDMI In', spec: '4K @ 30Hz', purpose: 'Direct wired laptop ingest' },
      { port: '1× USB-C (5Gbps)', spec: 'USB Device Mode', purpose: 'Instant BYOD connection for visiting laptops' },
      { port: '2× USB-A', spec: 'USB 3.0', purpose: 'Touchscreen or peripheral camera expansion' },
      { port: '1× RJ-45 Gigabit LAN', spec: '10/100/1000 Mbps', purpose: 'Enterprise VLAN & PoE TC10 controller pairing' },
      { port: 'Wireless', spec: 'Wi-Fi 6 (802.11ax) + Bluetooth 5.0', purpose: 'Wireless casting & Poly Lens telemetry' },
    ],
    inTheBox: [
      'Poly Studio X52 All-in-One 4K 20MP Video Bar (7200-87620-001)',
      'Display clamp & wall-mount hardware kit',
      'HDMI cable, Cat5e Ethernet cable, power supply & privacy shutter',
    ],
    cloudManagement: {
      platform: 'HP Poly Lens Cloud',
      capabilities: [
        'Automated firmware rollout, bulk room provisioning, and device health alerts',
        'Environmental & room-occupancy insights when paired with Poly TC10',
        'Unified management across Poly video bars, IP phones, and headsets',
      ],
      localSlaNote: 'Authorized HP Poly stock with official warranty, PPRA/MAL tender documentation, and on-site acoustic calibration in Lahore, Karachi & Islamabad.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-studio-x72-pakistan',
      compareWithName: 'Poly Studio X72',
      keyDifference: 'X52 uses a single 20MP 95° camera for rooms up to 20 ft; X72 adds a dual-lens 2×20MP wide+telephoto camera array and 7.62m mic pickup for large boardrooms.',
      chooseThisIf: 'Your room seats 6–12 people and measures under 20 ft deep.',
      chooseSiblingIf: 'Your room seats 14–24 executives or exceeds 22 ft depth and needs dual-lens telephoto clarity.',
    },
  },

  'poly-studio-x72-pakistan': {
    slug: 'poly-studio-x72-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Poly Studio X Series (Flagship Gen 2)',
    roomTierKey: 'boardroom',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Large Executive Boardrooms',
      seating: '12–24 People',
      dimensionsFt: '20 × 30 ft (up to 32 ft depth)',
      tableShape: 'Long executive boardroom, U-shape, or wide conference table',
      micThrowMeters: '7.62 m (25 ft) built-in + IP Table/Ceiling Mic expansion',
      displaySupport: 'Dual 4K HDMI displays + TC10 Touch Controller',
    },
    architecture: {
      deploymentMode: 'Dual-Lens Flagship Android All-in-One Video Bar',
      certifiedPlatforms: ['Microsoft Teams Rooms on Android', 'Zoom Rooms', 'Google Meet', 'Native SIP / H.323'],
      interopSummary: 'Combines dual 20MP wide+telephoto optics with built-in compute and native expansion mic support—delivering modular-grade clarity in a clean bar form factor.',
      bestWhen: 'Equipping C-suite and bank boardrooms (12–24 seats) where executives sit both 5 ft and 28 ft from the display wall.',
      avoidWhen: 'You need 3+ cameras, ceiling Shure MXA920 Dante DSP, or multi-zone auditorium switching—step up to Poly G7500 or Cisco Room Kit Pro.',
    },
    opticsAndAudio: {
      cameraSensor: 'Dual 20 MP 4K UltraHD sensors (Wide + Telephoto lenses)',
      fieldOfView: '120° Horizontal wide lens + 70° Horizontal narrow telephoto lens',
      zoomSpec: 'Seamless dual-lens optical transition + 7.3x digital zoom',
      micArray: '2× MEMS + 2× 2nd-order beamforming microphones + RJ-45 IP expansion mic port',
      speakers: 'Two-way stereo speakers with aluminum-cone tweeters and tuned bass ports',
      aiSuite: [
        { name: 'Poly DirectorAI Dual-Camera Switching', benefit: 'Automatically hands off between the 120° wide lens (front seats) and 70° telephoto lens (far-end CEO seat) with zero blurry zoom.' },
        { name: 'NoiseBlockAI + Acoustic Fence', benefit: 'Eliminates room echo and background HVAC noise in large marble or glass boardrooms.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out (2.0)', spec: 'Dual 4K @ 60Hz', purpose: 'Dual 75"–85" displays or SMD LED processor feed' },
      { port: '1× HDMI In', spec: '4K @ 30Hz', purpose: 'Wired presentation ingest' },
      { port: '1× USB-C (5Gbps) + 2× USB-A', spec: 'USB 3.0', purpose: 'BYOD Device Mode & external USB camera/DSP' },
      { port: '2× RJ-45 Ethernet', spec: '1× Primary LAN + 1× Link-Local PoE+', purpose: 'Direct dedicated port for Poly IP Expansion Mics / TC10' },
      { port: '1× 3.5mm Line In / Out', spec: 'Analog Audio', purpose: 'External room amplifier or hearing-loop integration' },
    ],
    inTheBox: [
      'Poly Studio X72 Dual-Lens 4K Video Bar (A4LZ8AA)',
      'Heavy-duty wall mount bracket & integrated electronic privacy shutter',
      'HDMI cable, Cat6 Ethernet cable & AC power supply',
    ],
    cloudManagement: {
      platform: 'HP Poly Lens Cloud',
      capabilities: [
        'Enterprise fleet provisioning, remote reboot, and proactive acoustic telemetry',
        'Multi-city branch standardization for banks, pharma, and energy HQs',
      ],
      localSlaNote: 'Backed by official HP Poly warranty, MAL tender authorization, and turnkey boardroom acoustic commissioning across Lahore, Karachi & Islamabad.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-g7500-pakistan',
      compareWithName: 'Poly G7500 Modular Codec',
      keyDifference: 'X72 integrates dual 20MP cameras, speakers, and compute in one bar; G7500 separates the rack-mount codec so you can run multiple E70 cameras and ceiling Dante DSP mics.',
      chooseThisIf: 'You want clean single-bar aesthetics under dual 85" screens for 12–24 seats.',
      chooseSiblingIf: 'You are integrating an auditorium, 30+ seat council room, or custom Shure/Biamp ceiling audio.',
    },
  },

  'poly-studio-v52-pakistan': {
    slug: 'poly-studio-v52-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Poly Studio V Series (USB BYOD)',
    roomTierKey: 'medium',
    platforms: ['byod', 'teams', 'zoom'],
    roomFit: {
      tierLabel: 'Medium BYOD & PC-Based Conference Rooms',
      seating: '6–12 People',
      dimensionsFt: '15 × 20 ft',
      tableShape: 'Rectangular 6–12 seat boardroom table',
      micThrowMeters: '6.09 m (20 ft)',
      displaySupport: 'Driven by connected Windows MTR PC or BYOD laptop',
    },
    architecture: {
      deploymentMode: 'Premium USB Video Bar (BYOD or Windows MTR Compute)',
      certifiedPlatforms: ['Microsoft Teams Certified USB', 'Zoom Certified USB', 'Google Meet', 'Webex App'],
      interopSummary: 'Delivers identical 20MP 95° optics and DirectorAI framing as the Studio X52, purpose-built for organizations standardizing on Windows MTR mini-PCs or laptop BYOD.',
      bestWhen: 'Users jump across Teams, Zoom, Webex, and Google Meet from their own laptops—or IT prefers Windows-based Teams Rooms compute.',
      avoidWhen: 'You want a standalone PC-free Android room appliance—select Poly Studio X52 instead.',
    },
    opticsAndAudio: {
      cameraSensor: '20 MP 4K UltraHD CMOS sensor',
      fieldOfView: '95° Horizontal / 110° Diagonal low-distortion lens',
      zoomSpec: '5x digital zoom with DirectorAI framing',
      micArray: '2× MEMS + 2× 2nd-order beamforming microphones',
      speakers: 'Dual acoustic-chamber stereo speakers (2× 20W RMS)',
      aiSuite: [
        { name: 'Poly DirectorAI', benefit: 'Automatic speaker, group, and people framing processed directly on-bar without burdening laptop CPUs.' },
        { name: 'NoiseBlockAI & Acoustic Fence', benefit: 'Hardware-level noise suppression across every PC meeting client.' },
      ],
    },
    rearIoPorts: [
      { port: '1× USB-C (5Gbps)', spec: 'Host Connection', purpose: 'Single-cable video/audio connection to room PC or laptop' },
      { port: '2× USB-A', spec: 'USB 3.0', purpose: 'Peripheral expansion & touch display hub' },
      { port: '1× RJ-45 Ethernet', spec: 'Gigabit Management Port', purpose: 'Out-of-band Poly Lens cloud management & firmware updates' },
    ],
    inTheBox: [
      'Poly Studio V52 Premium USB Video Bar (A09D4AA)',
      'Display clamp mount, USB-C to USB-A/C cable & power adapter',
      'Detachable magnetic privacy lens cap',
    ],
    cloudManagement: {
      platform: 'HP Poly Lens Cloud (via Ethernet or Poly Lens Desktop)',
      capabilities: [
        'Manage USB room bars over LAN without touching the room PC',
        'Uniform audio/camera presets across Windows MTR and BYOD rooms',
      ],
      localSlaNote: 'Ready stock with FBR GST invoicing and AV Live nationwide installation support.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-studio-x52-pakistan',
      compareWithName: 'Poly Studio X52',
      keyDifference: 'Identical 20MP optics and speakers—V52 is a USB peripheral requiring a laptop or Windows room PC; X52 has built-in Android room compute and HDMI outputs.',
      chooseThisIf: 'You already use Windows MTR mini-PCs or want 100% laptop-agnostic BYOD flexibility at half the cost.',
      chooseSiblingIf: 'You want walk-in one-touch meetings with zero laptops on the conference table.',
    },
  },

  'poly-studio-usb-video-bar-pakistan': {
    slug: 'poly-studio-usb-video-bar-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Poly Studio USB',
    roomTierKey: 'huddle',
    platforms: ['byod', 'teams', 'zoom'],
    roomFit: {
      tierLabel: 'Huddle & Small BYOD Rooms',
      seating: '3–6 People',
      dimensionsFt: '10 × 15 ft',
      tableShape: 'Compact huddle or 6-seat meeting table',
      micThrowMeters: '4.57 m (15 ft)',
      displaySupport: 'Driven via connected laptop or mini-PC',
    },
    architecture: {
      deploymentMode: 'Plug-and-Play USB All-in-One Video Bar',
      certifiedPlatforms: ['Microsoft Teams USB', 'Zoom Certified', 'Google Meet', 'Cisco Webex Desktop'],
      interopSummary: 'Connects via a single USB cable to any Windows or macOS laptop, bringing enterprise Acoustic Fence and speaker tracking to entry-budget rooms.',
      bestWhen: 'Equiping startups, clinics, and branch huddle rooms under PKR 200,000 without monthly room-appliance licenses.',
      avoidWhen: 'You need standalone touch-panel join without bringing a laptop—choose Poly Studio X32 or X50.',
    },
    opticsAndAudio: {
      cameraSensor: '4K UltraHD EPTZ camera',
      fieldOfView: '120° Diagonal wide-angle',
      zoomSpec: '5x digital zoom with automatic group & speaker framing',
      micArray: '6-element beamforming microphone array',
      speakers: 'Stereo speakers (90 dB SPL max output)',
      aiSuite: [
        { name: 'Poly Acoustic Fence', benefit: 'Silences hallway chatter outside open-plan huddle areas.' },
        { name: 'Poly NoiseBlockAI', benefit: 'Automatically mutes non-speech background noises during calls.' },
      ],
    },
    rearIoPorts: [
      { port: '1× USB-C (Host)', spec: 'USB 3.0 / 2.0 compatible', purpose: 'Plug-and-play audio & 4K video to laptop' },
      { port: '1× 3.5mm Aux Audio In', spec: 'Stereo analog', purpose: 'External audio input' },
      { port: '1× Expansion Mic Port', spec: 'Proprietary RJ-11', purpose: 'Optional Poly Studio table expansion mic' },
      { port: 'Wireless', spec: 'Wi-Fi 802.11ac + Bluetooth 4.2', purpose: 'IT Wi-Fi management & mobile Bluetooth speakerphone mode' },
    ],
    inTheBox: [
      'Poly Studio USB Video Bar (7200-85830-012)',
      'Table stand, wall mount kit, remote control & USB-C to USB-A cable (5m)',
    ],
    cloudManagement: {
      platform: 'HP Poly Lens Cloud (Wi-Fi Managed)',
      capabilities: ['Bulk Wi-Fi firmware updates and analytics across branch huddle rooms'],
      localSlaNote: 'In stock at AV Live Lahore with same-day courier across Pakistan and official warranty.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-studio-v52-pakistan',
      compareWithName: 'Poly Studio V52',
      keyDifference: 'Studio USB targets 3–6 seat huddle rooms at entry cost; V52 upgrades to 20MP 95° optics, 20 ft mic throw, and DirectorAI People Framing.',
      chooseThisIf: 'Your budget is under PKR 200K for compact 3–6 seat rooms.',
      chooseSiblingIf: 'You have 6–12 seat tables and want Gen-2 20MP visual fidelity.',
    },
  },

  'poly-g7500-pakistan': {
    slug: 'poly-g7500-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Poly G7500 Modular Codec',
    roomTierKey: 'auditorium',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Large Boardrooms, Council Halls & Auditoriums',
      seating: '16–100+ People',
      dimensionsFt: '25 × 40 ft to Auditorium Scale',
      tableShape: 'Executive boardroom, hollow-square council, or tiered lecture hall',
      micThrowMeters: 'Unlimited via IP Table/Ceiling Mics & Dante/Biamp/Shure DSP',
      displaySupport: 'Dual 4K HDMI displays or SMD LED Wall + Confidence Monitor',
    },
    architecture: {
      deploymentMode: 'Rack-Mount Modular Video Conferencing Codec',
      certifiedPlatforms: ['Microsoft Teams Rooms on Android', 'Zoom Rooms', 'Native SIP / H.323 (Poly VideoOS)', 'USB Device Mode'],
      interopSummary: 'Decouples compute from cameras and audio so AV integrators can pair dual Poly Studio E70 cameras, Shure MXA920 ceiling mics, and Crestron/Extron control.',
      bestWhen: 'Designing custom architectural boardrooms, university lecture halls, or federal ministry command centers with ceiling mics and rack-mounted DSPs.',
      avoidWhen: 'You have a standard 8–16 seat room that does not need an AV rack—Poly Studio X52 or X72 installs faster and costs less.',
    },
    opticsAndAudio: {
      cameraSensor: 'Modular — supports up to 3× Poly Studio E70 (dual 20MP) or EagleEye Director II / PTZ cameras',
      fieldOfView: 'Camera-dependent (70° telephoto + 120° wide with E70, or 12× optical PTZ)',
      zoomSpec: 'Up to 12× optical zoom (PTZ) or dual-20MP AI framing (E70)',
      micArray: 'Supports up to 3× Poly IP Table/Ceiling Mics + USB/3.5mm Shure/Biamp/Q-SYS DSP integration',
      speakers: 'Line-level balanced output into architectural ceiling speakers or line-array PA',
      aiSuite: [
        { name: 'Poly DirectorAI Multi-Camera Intelligence', benefit: 'Coordinates multiple room cameras to track presenters at podiums and executives at the main table.' },
        { name: 'NoiseBlockAI + Acoustic Fence', benefit: 'Hardware DSP filtering layered ahead of third-party room amplifiers.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out (2.0)', spec: '4K @ 60Hz', purpose: 'Dual projection / 85" displays / SMD LED scaler' },
      { port: '1× HDMI In + 1× HDCI Camera', spec: '4K Ingest + PTZ', purpose: 'Wired presentation & optical PTZ camera link' },
      { port: '3× Link-Local PoE+ LLN Ports', spec: 'Dedicated AV-over-IP', purpose: 'Zero-config IP mics, TC10 touch controllers & E70 cameras' },
      { port: '1× USB-C + 3× USB-A', spec: 'USB 3.0', purpose: 'USB DSP (Shure/Biamp/Q-SYS) & multi-camera USB ingest' },
      { port: '3.5mm Line In/Out + RS-232/IP Control', spec: 'Balanced/API', purpose: 'Crestron, Extron, and AMX room automation' },
    ],
    inTheBox: [
      'Poly G7500 4K Modular Codec (7200-87310-001)',
      'Poly IP Table Microphone (configuration-dependent) & Bluetooth remote',
      'HDMI cable, Cat5e LAN cables & rack-ready power kit',
    ],
    cloudManagement: {
      platform: 'HP Poly Lens Cloud + REST API Room Control',
      capabilities: [
        'Full enterprise monitoring alongside Extron/Crestron control panels',
        'Supports air-gapped on-premise H.323/SIP gatekeepers for government & defense',
      ],
      localSlaNote: 'Engineered, cabled, and acoustically calibrated end-to-end by AV Live CTS-aligned teams across Lahore, Karachi & Islamabad.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-kit-pro-pakistan',
      compareWithName: 'Cisco Room Kit Pro',
      keyDifference: 'Poly G7500 excels in native Teams/Zoom Android + Poly IP mic ecosystems; Cisco Room Kit Pro leads in multi-screen (3× HDMI) Webex/MTR + native Macro/Touch automation.',
      chooseThisIf: 'Your enterprise already standardizes on HP Poly / Microsoft Teams / Zoom with PoE IP mics.',
      chooseSiblingIf: 'You run Cisco Webex Control Hub or need 3 simultaneous display outputs and 6 HDMI inputs.',
    },
  },

  'polycom-realpresence-group-500-pakistan': {
    slug: 'polycom-realpresence-group-500-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Polycom RealPresence Group Series',
    roomTierKey: 'boardroom',
    platforms: ['sip', 'teams', 'zoom'],
    roomFit: {
      tierLabel: 'Enterprise SIP / H.323 Conference Rooms',
      seating: '8–16 People',
      dimensionsFt: '16 × 25 ft',
      tableShape: 'Classic rectangular executive boardroom table',
      micThrowMeters: '6.0 m via tabletop RealPresence microphone array (daisy-chainable)',
      displaySupport: 'Dual 1080p60 HDMI displays',
    },
    architecture: {
      deploymentMode: 'Dedicated Hardware SIP / H.323 Codec + Mechanical PTZ Camera',
      certifiedPlatforms: ['Native H.323 / SIP (On-Premise MCU)', 'Zoom CRC Interop', 'Microsoft Teams CVI Interop'],
      interopSummary: 'Battle-tested hardware codec widely deployed across Pakistani banks, military commands, and government ministries operating private H.323/SIP bridges.',
      bestWhen: 'Expanding or replacing endpoints inside an existing Polycom RealPresence / Cisco CUCM / on-premise MCU estate.',
      avoidWhen: 'Building a greenfield cloud Teams/Zoom room—choose Poly Studio X52, X72, or G7500 for native cloud apps and 4K optics.',
    },
    opticsAndAudio: {
      cameraSensor: 'EagleEye IV 1080p60 mechanical PTZ optical camera',
      fieldOfView: '65°–72° Horizontal optical FOV with pan/tilt presets',
      zoomSpec: '4× or 12× true optical mechanical zoom',
      micArray: '360° RealPresence Tabletop Microphone Array (up to 2 daisy-chained)',
      speakers: 'HDMI audio or balanced 3.5mm room sound system',
      aiSuite: [
        { name: 'Polycom Acoustic Clarity & Lost Packet Recovery (LPR)', benefit: 'Maintains clear audio and video even over constrained WAN/MPLS branch links.' },
        { name: 'NoiseBlock', benefit: 'Automatically silences tabletop mic channels during typing or paper shuffling.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out', spec: '1080p @ 60Hz', purpose: 'Dual boardroom displays' },
      { port: '1× HDMI In + 1× VGA In', spec: '1080p Content', purpose: 'Legacy & modern laptop presentation sharing' },
      { port: '1× HDCI Camera Port', spec: 'Power + Video + PTZ Control', purpose: 'EagleEye IV optical PTZ camera' },
      { port: '1× CLink2 Mic Port', spec: 'Daisy-chainable', purpose: 'Tabletop or ceiling microphone arrays' },
      { port: '1× Gigabit Ethernet', spec: '10/100/1000 Mbps', purpose: 'Private MPLS / H.323 / SIP network' },
    ],
    inTheBox: [
      'Polycom RealPresence Group 500 Hardware Codec (7200-64550-001)',
      'EagleEye IV Optical PTZ Camera & HDCI cable',
      'RealPresence Microphone Array, IR remote & power supply',
    ],
    cloudManagement: {
      platform: 'Polycom RealPresence Resource Manager (RPRM) & Local WebUI',
      capabilities: ['Full air-gapped on-premise management with zero cloud dependency'],
      localSlaNote: 'Maintained and stocked by AV Live with spare-part RMA support for Pakistani banks and government networks.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-g7500-pakistan',
      compareWithName: 'Poly G7500 4K Codec',
      keyDifference: 'Group 500 is 1080p60 legacy SIP/H.323; G7500 upgrades to 4K UltraHD, native Android Teams/Zoom apps, and wireless sharing.',
      chooseThisIf: 'Your organization strictly requires compatibility with an existing on-premise H.323/RPRM deployment.',
      chooseSiblingIf: 'You want 4K clarity and native Microsoft Teams or Zoom Rooms without CVI gateway fees.',
    },
  },

  'cisco-room-bar-pakistan': {
    slug: 'cisco-room-bar-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Room Series (Huddle & Small)',
    roomTierKey: 'huddle',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Huddle & Small Collaboration Spaces',
      seating: '3–6 People',
      dimensionsFt: '10 × 14 ft',
      tableShape: 'Compact huddle or 6-seat collaboration table',
      micThrowMeters: '4.5 m (15 ft) beamforming + optional table mic',
      displaySupport: 'Dual 4K HDMI displays + Cisco Room Navigator',
    },
    architecture: {
      deploymentMode: 'Dual-OS RoomOS / Native Microsoft Teams Rooms Appliance',
      certifiedPlatforms: ['Cisco Webex (RoomOS 11)', 'Native Microsoft Teams Rooms', 'Zoom & Google Meet OBTP Interop', 'USB-C BYOD'],
      interopSummary: 'Runs native Cisco RoomOS or certified Microsoft Teams Rooms with One-Button-To-Push (OBTP) calendar join across Webex, Teams, Zoom, and Google Meet.',
      bestWhen: 'Deploying Cisco-managed huddle rooms where IT demands Webex Control Hub telemetry, dual-screen support, and effortless USB-C passthrough.',
      avoidWhen: 'Your room holds 10–16 participants—upgrade to Cisco Room Bar Pro with dual 48MP cameras.',
    },
    opticsAndAudio: {
      cameraSensor: '12 MP 4K UltraHD AI camera sensor',
      fieldOfView: '120° Horizontal wide-angle (covers seats directly beside the display)',
      zoomSpec: '5x digital zoom with intelligent speaker & frames view',
      micArray: '4-element beamforming microphone array',
      speakers: 'Custom-tuned stereo speaker system with acoustic bass reflex',
      aiSuite: [
        { name: 'Cisco People Focus & Frames', benefit: 'Automatically crops each participant into equally proportioned individual video tiles.' },
        { name: 'Cisco AI Noise Removal (BabbleLabs)', benefit: 'Strips background construction, HVAC, and cafe chatter while preserving vocal warmth.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out', spec: '4K @ 60Hz', purpose: 'Dual room display support' },
      { port: '1× HDMI In + 1× USB-C Passthrough', spec: '4K / DP Alt Mode', purpose: 'Wired presentation & single-cable laptop BYOD' },
      { port: '2× RJ-45 Ethernet (1× PoE+)', spec: 'Gigabit LAN + Peripheral PoE', purpose: 'Primary network + direct PoE power for Room Navigator' },
      { port: '1× 3.5mm External Mic Input', spec: 'Analog Mic', purpose: 'Cisco Table Microphone expansion' },
    ],
    inTheBox: [
      'Cisco Room Bar (CS-BAR-T-K9 First Light / Carbon)',
      'Cisco Room Navigator Tabletop Touch Controller (configuration-dependent)',
      'Wall mount bracket, HDMI & Ethernet cables, AC power unit',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub',
      capabilities: [
        'Zero-touch cloud provisioning, automated RoomOS security patching, and live call diagnostics',
        'Real-time room headcount, temperature, humidity, and air-quality metrics via Room Navigator sensors',
        'Unified management across Webex and Microsoft Teams Rooms deployments',
      ],
      localSlaNote: 'Supplied serial-verified with Cisco MAL support, FBR GST billing, and certified AV Live deployment across Lahore, Karachi & Islamabad.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-bar-pro-pakistan',
      compareWithName: 'Cisco Room Bar Pro',
      keyDifference: 'Room Bar uses a single 12MP 120° camera for 3–6 seats; Room Bar Pro doubles up to a dual 48MP camera system with triple-display support for 8–14 seat rooms.',
      chooseThisIf: 'You are outfitting compact 3–6 seat huddle spaces under PKR 800K.',
      chooseSiblingIf: 'You need dual-lens 48MP framing and deeper pickup for medium-to-large conference rooms.',
    },
  },

  'cisco-room-bar-t-c-k9-pakistan': {
    slug: 'cisco-room-bar-t-c-k9-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Room Series (Carbon Black Edition)',
    roomTierKey: 'huddle',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Huddle & Small Rooms (Carbon Black Finish)',
      seating: '3–6 People',
      dimensionsFt: '10 × 14 ft',
      tableShape: 'Dark wood, glass, or executive huddle tables',
      micThrowMeters: '4.5 m (15 ft) beamforming',
      displaySupport: 'Dual 4K HDMI displays + Room Navigator',
    },
    architecture: {
      deploymentMode: 'Dual-OS RoomOS / Native Microsoft Teams Rooms Appliance',
      certifiedPlatforms: ['Cisco Webex (RoomOS 11)', 'Native Microsoft Teams Rooms', 'Zoom & Google Meet Interop', 'USB-C BYOD'],
      interopSummary: 'Identical enterprise engine to CS-BAR-T-K9 in architectural Carbon Black—seamless under dark-bezel OLED/LED commercial displays.',
      bestWhen: 'Matching dark architectural interiors while keeping Webex Control Hub management and native MTR/Webex switching.',
      avoidWhen: 'Your conference room seats more than 8 people—step up to Cisco Room Bar Pro.',
    },
    opticsAndAudio: {
      cameraSensor: '12 MP 4K UltraHD AI camera',
      fieldOfView: '120° Horizontal FOV',
      zoomSpec: '5x digital zoom with Cisco Frames',
      micArray: '4-element beamforming array',
      speakers: 'Stereo integrated directional speakers',
      aiSuite: [
        { name: 'Cisco Frames & Speaker Track', benefit: 'Eliminates empty table dead space by framing seated people cleanly.' },
        { name: 'AI Noise Removal', benefit: 'Filters HVAC, keyboard, and ambient traffic noise.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out', spec: '4K @ 60Hz', purpose: 'Dual display layout' },
      { port: '1× HDMI In + 1× USB-C', spec: '4K / BYOD', purpose: 'Guest laptop camera/mic passthrough' },
      { port: '2× RJ-45 Ethernet (1× PoE+)', spec: 'Gigabit', purpose: 'Corporate network + Room Navigator PoE' },
    ],
    inTheBox: [
      'Cisco Room Bar Carbon Black (CS-BAR-T-C-K9)',
      'Wall mount kit, HDMI cable, Ethernet cable & power adapter',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub',
      capabilities: ['Zero-touch onboarding, environmental room analytics, and remote diagnostics'],
      localSlaNote: 'Authorized Cisco sourcing with FBR GST invoicing and AV Live 15-minute technical callback SLA.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-bar-pro-pakistan',
      compareWithName: 'Cisco Room Bar Pro',
      keyDifference: 'Room Bar covers 3–6 seats with one 12MP camera; Room Bar Pro covers up to 14 seats with dual 48MP cameras and triple HDMI out.',
      chooseThisIf: 'You are standardizing compact huddle rooms with dark bezel displays.',
      chooseSiblingIf: 'You need medium-to-large room range and multi-mic PoE expansion.',
    },
  },

  'cisco-room-bar-pro-pakistan': {
    slug: 'cisco-room-bar-pro-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Room Series (NVIDIA AI Bar)',
    roomTierKey: 'medium',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Medium to Large Conference Rooms',
      seating: '8–14 People',
      dimensionsFt: '16 × 24 ft',
      tableShape: 'Medium-to-long rectangular or boat-shaped executive table',
      micThrowMeters: '6.0 m built-in + up to 3× Cisco Table/Ceiling Mics over PoE',
      displaySupport: 'Up to Triple 4K HDMI displays + Room Navigator',
    },
    architecture: {
      deploymentMode: 'NVIDIA-Powered Dual-Lens RoomOS / Native MTR Video Bar',
      certifiedPlatforms: ['Cisco Webex (RoomOS)', 'Native Microsoft Teams Rooms', 'Zoom & Google Meet OBTP', 'USB-C BYOD'],
      interopSummary: 'Brings Cisco Codec EQ-class NVIDIA AI compute and dual 48MP optics into an integrated bar form factor—supporting triple displays and PoE expansion microphones.',
      bestWhen: 'Deploying flagship 8–14 person boardrooms that want zero-rack installation without giving up dual-lens framing or triple-display expansion.',
      avoidWhen: 'You need 4-camera Quad Camera telephoto reach for a 20+ person boardroom—select Cisco Room Kit EQ.',
    },
    opticsAndAudio: {
      cameraSensor: 'Dual 48 MP 4K UltraHD cameras (Wide 112° + Telephoto 70°)',
      fieldOfView: '112° Horizontal wide lens + 70° Horizontal tele lens',
      zoomSpec: 'Seamless dual-lens optical crossover + 5x zoom',
      micArray: '16-element beamforming microphone array + 3× PoE IP mic inputs',
      speakers: '3-channel stereo + dedicated center vocal speaker (spatial audio)',
      aiSuite: [
        { name: 'Cisco Cinematic Meetings & People Focus', benefit: 'Uses NVIDIA AI compute to smoothly frame distant speakers with broadcast-grade cuts.' },
        { name: 'Spatial Audio & BabbleLabs Noise Removal', benefit: 'Projects voices from the left/center/right matching where the person appears on screen.' },
      ],
    },
    rearIoPorts: [
      { port: '3× HDMI Out', spec: '4K @ 60Hz', purpose: 'Dual or triple display executive wall setup' },
      { port: '2× HDMI In + 1× USB-C Passthrough', spec: '4K Content + BYOD', purpose: 'Dual wired presenters + USB-C laptop mode' },
      { port: '4× RJ-45 Ethernet (3× PoE+)', spec: 'Gigabit + Peripheral PoE', purpose: 'Direct PoE power for Room Navigator & IP microphones' },
      { port: 'USB-A & Audio Line I/O', spec: 'USB 3.0 / Balanced', purpose: 'External DSP or third-party touch screen' },
    ],
    inTheBox: [
      'Cisco Room Bar Pro (CS-BARPRO-K9) Dual-48MP Video Bar',
      'Cisco Room Navigator Touch Controller (included in room kit)',
      'Wall mount, power supply, HDMI & Cat6 patch cables',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub + Microsoft Teams Pro Portal',
      capabilities: [
        'Dual-portal visibility in Control Hub and Teams Pro Management Portal',
        'Built-in workspace occupancy, noise level, and air-quality telemetry',
      ],
      localSlaNote: 'Supplied and commissioned by AV Live across Lahore, Karachi & Islamabad with official Cisco warranty and PPRA/FBR documentation.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-kit-eq-pakistan',
      compareWithName: 'Cisco Room Kit EQ',
      keyDifference: 'Room Bar Pro packages dual 48MP lenses and speakers inside one bar; Room Kit EQ separates the Codec EQ and Quad Camera (4× 20MP) for 14–24 seat boardrooms.',
      chooseThisIf: 'You want clean all-in-one wall mounting for 8–14 seats without a separate codec shelf.',
      chooseSiblingIf: 'You have 14–24 executives or need a rack-mounted Codec EQ with Quad Camera telephoto reach.',
    },
  },

  'cisco-room-kit-pakistan': {
    slug: 'cisco-room-kit-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Webex Room Kit',
    roomTierKey: 'medium',
    platforms: ['webex', 'teams', 'zoom', 'sip'],
    roomFit: {
      tierLabel: 'Small to Medium Conference Rooms',
      seating: '5–8 People',
      dimensionsFt: '12 × 18 ft',
      tableShape: 'Standard 6–8 seat conference table',
      micThrowMeters: '5.0 m integrated + 2× external analog mics',
      displaySupport: 'Dual 4K HDMI displays + Touch 10 / Room Navigator',
    },
    architecture: {
      deploymentMode: 'Integrated RoomOS Video Bar with Enterprise SIP/Webex',
      certifiedPlatforms: ['Cisco Webex', 'SIP / H.323 / CUCM', 'Microsoft Teams CVI & WebRTC', 'Zoom Interop'],
      interopSummary: 'Cisco’s proven small-to-medium integrated room bar widely standardized across multinational banks and telcos in Pakistan.',
      bestWhen: 'Expanding an existing Cisco CUCM / Webex fleet with familiar RoomOS touch controls and zero training overhead.',
      avoidWhen: 'You require native Microsoft Teams Rooms OS (without CVI)—choose Cisco Room Bar or Room Bar Pro.',
    },
    opticsAndAudio: {
      cameraSensor: '5K UltraHD camera sensor (15.1 MP)',
      fieldOfView: '83° Horizontal / 51.5° Vertical',
      zoomSpec: '3x digital zoom with Best Overview & SpeakerTrack',
      micArray: 'Integrated 4-element beamforming array + 2× external mic ports',
      speakers: '6-speaker high-fidelity bar array',
      aiSuite: [
        { name: 'Cisco Best Overview', benefit: 'Automatically frames all seated participants cleanly without manual panning.' },
        { name: 'Automatic Wakeup & People Count', benefit: 'Wakes displays via ultrasound presence detection and logs room utilization.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out', spec: '4K @ 60Hz', purpose: 'Dual room monitors' },
      { port: '2× HDMI In', spec: '4K @ 30Hz', purpose: 'Wired laptop presentation sharing' },
      { port: '2× 3.5mm Mic In', spec: '4-pin mini-jack', purpose: 'Cisco Table Microphone 20 expansion' },
      { port: '1× Gigabit Ethernet', spec: '10/100/1000 Mbps', purpose: 'Enterprise network & CUCM/Webex registration' },
    ],
    inTheBox: [
      'Cisco Webex Room Kit Integrated Bar (CS-KIT-K9)',
      'Wall mount kit, HDMI cables, Ethernet cable & power supply',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub / CUCM On-Premise',
      capabilities: ['Supports both cloud Webex Control Hub and on-premise Cisco Unified Communications Manager'],
      localSlaNote: 'Stocked and supported locally by AV Live with Cisco warranty verification and nationwide installation.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-bar-pro-pakistan',
      compareWithName: 'Cisco Room Bar Pro',
      keyDifference: 'Room Kit is the classic single-camera RoomOS bar; Room Bar Pro adds native Microsoft Teams Rooms OS, USB-C BYOD, and dual 48MP cameras.',
      chooseThisIf: 'You are matching legacy CS-KIT-K9 rooms in a CUCM/Webex environment.',
      chooseSiblingIf: 'You need native Microsoft Teams Rooms, USB-C BYOD, or triple-display expansion.',
    },
  },

  'cisco-room-kit-plus-pakistan': {
    slug: 'cisco-room-kit-plus-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Room Kit Plus (Codec Plus + Quad / PTZ)',
    roomTierKey: 'boardroom',
    platforms: ['webex', 'teams', 'zoom', 'sip'],
    roomFit: {
      tierLabel: 'Medium to Large Boardrooms',
      seating: '10–16 People',
      dimensionsFt: '18 × 28 ft',
      tableShape: 'Executive rectangular 10–16 seat boardroom',
      micThrowMeters: 'Up to 3× Cisco Table or Ceiling Microphones',
      displaySupport: 'Dual 4K HDMI displays + Room Navigator',
    },
    architecture: {
      deploymentMode: 'Separate Codec Plus + High-Definition Camera Bar / PTZ',
      certifiedPlatforms: ['Cisco Webex', 'CUCM On-Premise SIP/H.323', 'Teams & Zoom Interop'],
      interopSummary: 'Separates the rack-mountable Codec Plus from the camera assembly so integrators can deploy clean cable runs and multi-mic pickup across large boardrooms.',
      bestWhen: 'Standardizing 10–16 person executive rooms in banking or energy headquarters running Cisco Webex / CUCM.',
      avoidWhen: 'You need native Microsoft Teams Rooms OS on the device—upgrade to Cisco Room Kit EQ.',
    },
    opticsAndAudio: {
      cameraSensor: 'Quad Camera bar or PTZ 4K optical camera (bundle-dependent)',
      fieldOfView: '83° Horizontal wide + telephoto speaker tracking',
      zoomSpec: '5x zoom (Quad) or 20x optical zoom (PTZ 4K)',
      micArray: 'Supports 3× external Cisco table or ceiling microphones',
      speakers: 'Dedicated high-output speaker bar or external room PA',
      aiSuite: [
        { name: 'Cisco SpeakerTrack 60 / Quad Tracking', benefit: 'Locks onto active speakers instantaneously without distracting panning motion.' },
        { name: 'Ultrasound Proximity Pairing', benefit: 'Enables effortless wireless sharing from Webex laptops and phones.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out', spec: '4K @ 60Hz', purpose: 'Dual 75"–85" boardroom displays' },
      { port: '3× HDMI In', spec: '4K Content + Camera', purpose: 'Camera + dual wired presentation inputs' },
      { port: '3× 3.5mm Mic In + Line Out', spec: 'Analog Audio', purpose: 'Table/ceiling mics & room sound reinforcement' },
      { port: '1× Gigabit LAN + PoE Injector', spec: '10/100/1000 Mbps', purpose: 'Network & Room Navigator control' },
    ],
    inTheBox: [
      'Cisco Webex Codec Plus (CS-KITPLPTZ4K-K9 bundle)',
      'Camera assembly, Room Navigator controller, wall/rack brackets & power supply',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub & CUCM',
      capabilities: ['On-premise CUCM or cloud Control Hub management with custom RoomOS Macros'],
      localSlaNote: 'Commissioned nationwide by AV Live engineers with full FBR GST and OEM compliance paperwork.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-kit-eq-pakistan',
      compareWithName: 'Cisco Room Kit EQ',
      keyDifference: 'Room Kit EQ replaces Codec Plus with the 20× faster NVIDIA-based Codec EQ, native Microsoft Teams Rooms certification, and triple-display support.',
      chooseThisIf: 'You are maintaining parity with existing Codec Plus / PTZ 4K boardrooms.',
      chooseSiblingIf: 'You want future-proof NVIDIA AI framing, native MTR, and USB-C BYOD.',
    },
  },

  'cisco-room-kit-eq-pakistan': {
    slug: 'cisco-room-kit-eq-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Room Kit EQ (Flagship Boardroom AI)',
    roomTierKey: 'boardroom',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Large Executive Boardrooms & Training Rooms',
      seating: '12–24 People',
      dimensionsFt: '20 × 32 ft',
      tableShape: 'Executive boardroom, hollow-square, or wide U-shape table',
      micThrowMeters: 'Quad Camera built-in + up to 4× PoE Cisco Table/Ceiling Mics & Dante/AES67',
      displaySupport: 'Up to Triple 4K HDMI displays + Room Navigator',
    },
    architecture: {
      deploymentMode: 'NVIDIA AI Codec EQ + Quad Camera Modular System',
      certifiedPlatforms: ['Cisco Webex (RoomOS 11)', 'Native Microsoft Teams Rooms', 'Zoom & Google Meet OBTP', 'USB-C BYOD'],
      interopSummary: 'Cisco’s flagship boardroom platform combining an NVIDIA-powered Codec EQ compute engine with a 4-lens Quad Camera bar for effortless dual-OS (RoomOS or native MTR) operation.',
      bestWhen: 'Building flagship C-suite, bank board, or multinational HQ boardrooms (12–24 seats) requiring true multi-camera AI framing and AES67 ceiling audio.',
      avoidWhen: 'You need 6 HDMI inputs and 8 balanced XLR mic inputs for a 200-seat auditorium—select Cisco Room Kit Pro.',
    },
    opticsAndAudio: {
      cameraSensor: 'Cisco Quad Camera (4× 20 MP sensors: 1× wide + 3× telephoto)',
      fieldOfView: '83° Horizontal wide overview + narrow telephoto lenses',
      zoomSpec: '5x optical-grade lens switching with zero pixel degradation at 30 ft',
      micArray: 'Integrated Quad Camera mic array + 3× PoE IP mics + AES67/USB DSP support',
      speakers: 'High-output integrated 6-driver directional speaker system in Quad Camera',
      aiSuite: [
        { name: 'Cisco Cross-View & Cinematic Meetings', benefit: 'Automatically selects the cleanest camera angle so remote attendees never stare at side profiles.' },
        { name: 'People Focus & Multi-Stream', benefit: 'Splits large boardroom tables into balanced individual frames across Teams Front Row and Webex.' },
      ],
    },
    rearIoPorts: [
      { port: '3× HDMI Out', spec: '4K @ 60Hz', purpose: 'Triple 85" displays or dual displays + confidence monitor' },
      { port: '3× HDMI In + 1× USB-C Passthrough', spec: '4K Content + BYOD', purpose: 'Multi-camera ingest, wired presentation & guest BYOD' },
      { port: '4× RJ-45 Ethernet (3× PoE+)', spec: 'Gigabit + AES67/AVoIP', purpose: 'Direct PoE for Quad Camera, Room Navigator & IP ceiling mics' },
      { port: 'USB-A + Balanced Audio I/O', spec: 'USB 3.0 / Line', purpose: 'External Shure/Biamp/Q-SYS DSP bridge' },
    ],
    inTheBox: [
      'Cisco Codec EQ AI Compute Engine (CS-KIT-EQ-K9)',
      'Cisco Quad Camera Bar (4× 20MP lenses + 6 speakers)',
      'Cisco Room Navigator Tabletop Touch Controller & rack/wall mounts',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub + Teams Rooms Pro Portal',
      capabilities: [
        'Enterprise-wide zero-touch provisioning, API macros, and Room Navigator environmental sensors',
        'Supports dual-platform migration between Cisco Webex and native Microsoft Teams Rooms',
      ],
      localSlaNote: 'Turnkey architecture, rack integration, and acoustic commissioning delivered by AV Live engineers across Pakistan.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-kit-pro-pakistan',
      compareWithName: 'Cisco Room Kit Pro',
      keyDifference: 'Room Kit EQ delivers next-gen NVIDIA AI, native MTR, and USB-C BYOD for large boardrooms; Room Kit Pro adds 6 HDMI inputs and 8 balanced XLR inputs for auditoriums.',
      chooseThisIf: 'You are building a modern 12–24 person executive boardroom needing native Teams/Webex and USB-C BYOD.',
      chooseSiblingIf: 'You are outfitting a multi-camera auditorium requiring 6 video inputs and 8 XLR pro-audio channels.',
    },
  },

  'cisco-room-kit-pro-pakistan': {
    slug: 'cisco-room-kit-pro-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Room Kit Pro (Auditorium & Flagship)',
    roomTierKey: 'auditorium',
    platforms: ['webex', 'teams', 'zoom', 'sip'],
    roomFit: {
      tierLabel: 'Flagship Boardrooms, Council Chambers & Auditoriums',
      seating: '20–200+ People',
      dimensionsFt: '30 × 50 ft to Full Auditorium',
      tableShape: 'Tiered auditorium, parliament/council chamber, or 30-seat boardroom',
      micThrowMeters: '8× balanced XLR mic inputs + AES67 / Dante DSP integration',
      displaySupport: 'Triple 4K HDMI displays + SMD LED wall + confidence monitors',
    },
    architecture: {
      deploymentMode: 'Rack-Mount Codec Pro + Quad Camera Broadcast-Grade Integration',
      certifiedPlatforms: ['Cisco Webex (RoomOS 11)', 'Native Microsoft Teams Rooms', 'Zoom & Google Meet OBTP', 'On-Premise SIP/H.323'],
      interopSummary: 'Cisco’s most expandable AV collaboration codec—featuring 6 HDMI/SDI inputs, 3 HDMI outputs, and 8 balanced XLR microphone channels for complex auditoriums.',
      bestWhen: 'Integrating boardrooms or auditoriums with multiple PTZ/Quad cameras, lectern feeds, ceiling arrays, and Crestron/Extron lighting & shade control.',
      avoidWhen: 'You only need a standard 12-person meeting room—Cisco Room Bar Pro or Room Kit EQ offers simpler deployment.',
    },
    opticsAndAudio: {
      cameraSensor: 'Cisco Quad Camera (4× 20MP) + supports additional PTZ 4K / SDI broadcast cameras',
      fieldOfView: '83° wide + telephoto speaker tracking + optional 20x optical PTZ',
      zoomSpec: 'Quad lens framing + up to 20× optical zoom when paired with PTZ 4K',
      micArray: '8× balanced Euroblock/XLR mic inputs (48V phantom) + AES67 IP audio + Quad mic bar',
      speakers: '6× balanced line outputs into auditorium line-array PA or ceiling amplifiers',
      aiSuite: [
        { name: 'Cisco Multi-Camera PresenterTrack & Cross-View', benefit: 'Automatically switches between stage presenter tracking and audience/boardroom Quad Camera framing.' },
        { name: 'RoomOS Custom Macros & UI Extensions', benefit: 'Turns the Room Navigator into a unified touch controller for cameras, blinds, lights, and SMD walls.' },
      ],
    },
    rearIoPorts: [
      { port: '3× HDMI Out', spec: '4K @ 60Hz', purpose: 'Dual main screens / SMD LED wall + presenter confidence monitor' },
      { port: '5× HDMI In + 1× 3G-SDI In', spec: '4K / Broadcast SDI', purpose: 'Multi-camera + lectern + document camera + wireless gateway' },
      { port: '8× Balanced Mic In + 6× Line Out', spec: 'Euroblock / 48V Phantom', purpose: 'Direct pro-audio mixer, podium goosenecks & Shure/Biamp DSP' },
      { port: '5× Ethernet (PoE+ Peripheral Ports)', spec: 'Gigabit + AES67', purpose: 'LAN, Room Navigator, IP mics & AV control processor' },
    ],
    inTheBox: [
      'Cisco Webex Codec Pro (CS-KITPRO-K9) Rack-Mount Unit',
      'Cisco Quad Camera Bar (4× 20MP lenses + 6-driver audio)',
      'Cisco Room Navigator Touch Controller, rack ears, Euroblock connectors & power kit',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub + xAPI / SNMP Enterprise Monitoring',
      capabilities: [
        'Full xAPI programmability for custom AV automation and broadcast routing',
        'Supports air-gapped defense/government on-premise CUCM or cloud Webex Control Hub',
      ],
      localSlaNote: 'Complete CAD rack schematics, structured cabling, and on-site auditorium tuning by AV Live across Pakistan.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-webex-room-kit-pro-p60-pakistan',
      compareWithName: 'Cisco Room Kit Pro P60',
      keyDifference: 'This bundle pairs Codec Pro with the AI Quad Camera for boardrooms; the P60 bundle pairs Codec Pro with the 20× optical Precision 60 PTZ camera for deep lecture halls.',
      chooseThisIf: 'You want automatic AI speaker framing and built-in directional audio for a large boardroom.',
      chooseSiblingIf: 'Your camera sits 40–70 ft away from a stage podium and requires 20× true optical PTZ zoom.',
    },
  },

  'cisco-webex-room-kit-pro-p60-pakistan': {
    slug: 'cisco-webex-room-kit-pro-p60-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Room Kit Pro + Precision 60 PTZ',
    roomTierKey: 'auditorium',
    platforms: ['webex', 'teams', 'zoom', 'sip'],
    roomFit: {
      tierLabel: 'Deep Auditoriums, Lecture Theatres & Stage Halls',
      seating: '40–300+ People',
      dimensionsFt: '40 × 80 ft+ (long camera throw)',
      tableShape: 'Tiered auditorium, stage lectern, or parliamentary hall',
      micThrowMeters: '8× balanced pro-audio inputs + AES67 / Dante ceiling & lectern mics',
      displaySupport: 'Triple 4K HDMI outputs (Dual projection / SMD LED + stage monitor)',
    },
    architecture: {
      deploymentMode: 'Codec Pro Rack Unit + 20× Optical Precision 60 PTZ Camera',
      certifiedPlatforms: ['Cisco Webex', 'Native Microsoft Teams Rooms', 'Zoom Interop', 'SIP / H.323 / CUCM'],
      interopSummary: 'Purpose-built for long-throw auditoriums where a rear-wall camera must deliver razor-sharp close-ups of a stage speaker 60+ feet away.',
      bestWhen: 'Outfitting university lecture halls, medical teaching theatres, and corporate townhall auditoriums.',
      avoidWhen: 'Your room is a 12–20 seat boardroom—Cisco Room Kit EQ with Quad Camera frames seated executives more naturally.',
    },
    opticsAndAudio: {
      cameraSensor: 'Cisco Precision 60 Camera (1080p60 broadcast sensor + low-light lens)',
      fieldOfView: '80° Horizontal wide to narrow stage-lectern close-up',
      zoomSpec: '10× optical + 2× digital = 20× total zoom with whisper-quiet pan/tilt',
      micArray: '8× balanced mic inputs (48V phantom) + AES67 / external DSP',
      speakers: '6× balanced line outputs into auditorium line-array PA',
      aiSuite: [
        { name: 'Cisco PresenterTrack', benefit: 'Automatically follows a lecturer pacing across a stage without a manual camera operator.' },
        { name: 'Multi-Camera Switching', benefit: 'Pairs seamlessly with a second audience-facing camera for townhall Q&A.' },
      ],
    },
    rearIoPorts: [
      { port: '3× HDMI Out', spec: '4K @ 60Hz', purpose: 'Main stage screens + confidence display' },
      { port: '5× HDMI In + 1× 3G-SDI', spec: '4K / Broadcast SDI', purpose: 'Precision 60 camera + extra cameras + presenter laptops' },
      { port: '8× Balanced Mic In + 6× Line Out', spec: 'Euroblock', purpose: 'Lectern, wireless handheld & ceiling DSP integration' },
    ],
    inTheBox: [
      'Cisco Webex Codec Pro (CS-KITPRO-P60-K9)',
      'Cisco Precision 60 20× Zoom PTZ Camera & mounting bracket',
      'Cisco Room Navigator Touch Controller, rack mount & power kits',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub & On-Premise CUCM',
      capabilities: ['Remote camera presets, RoomOS macros, and enterprise SNMP/xAPI alerting'],
      localSlaNote: 'Installed and calibrated across Pakistani universities, hospitals, and corporate auditoriums by AV Live.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-kit-pro-pakistan',
      compareWithName: 'Cisco Room Kit Pro (Quad Camera)',
      keyDifference: 'P60 delivers 20× long-throw optical PTZ for stages; Quad Camera delivers multi-lens AI framing and integrated speakers for boardrooms.',
      chooseThisIf: 'Your camera mounts 35–70 ft back from a stage podium.',
      chooseSiblingIf: 'You are equipping a 16–30 person executive boardroom table.',
    },
  },

  'cisco-webex-codec-eq-pakistan': {
    slug: 'cisco-webex-codec-eq-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Codec EQ (Standalone AI Compute)',
    roomTierKey: 'boardroom',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'Custom-Integrated Large Boardrooms',
      seating: '12–30 People',
      dimensionsFt: '20 × 35 ft+',
      tableShape: 'Architectural boardroom with existing PTZ/Quad cameras & ceiling audio',
      micThrowMeters: '3× PoE IP mic ports + AES67 / USB DSP',
      displaySupport: 'Triple 4K HDMI displays',
    },
    architecture: {
      deploymentMode: 'Standalone NVIDIA-Powered Modular Collaboration Engine',
      certifiedPlatforms: ['Cisco Webex (RoomOS 11)', 'Native Microsoft Teams Rooms', 'Zoom & Google Meet OBTP', 'USB-C BYOD'],
      interopSummary: 'Upgrades legacy Cisco boardrooms to NVIDIA AI compute, native Microsoft Teams Rooms, and triple-screen 4K while reusing existing Quad/PTZ cameras and ceiling audio.',
      bestWhen: 'Modernizing existing Cisco Codec Plus rooms or building custom multi-camera integrations without buying duplicate camera bars.',
      avoidWhen: 'You need a complete camera + touch panel bundle from scratch—order Cisco Room Kit EQ instead.',
    },
    opticsAndAudio: {
      cameraSensor: 'Modular — supports Quad Camera, up to 2× PTZ 4K cameras, or third-party HDMI/USB cameras',
      fieldOfView: 'Determined by paired Cisco PTZ 4K or Quad Camera',
      zoomSpec: 'Camera-dependent (up to 20× optical via PTZ 4K)',
      micArray: 'Supports Cisco IP Table/Ceiling Mics over PoE + Shure/Biamp AES67 DSP',
      speakers: 'Balanced line-out or HDMI ARC/embedded audio to room amplifier',
      aiSuite: [
        { name: '20× NVIDIA AI Compute Engine', benefit: 'Drives multi-camera Cross-View, People Focus, and ultra-clean BabbleLabs noise removal.' },
      ],
    },
    rearIoPorts: [
      { port: '3× HDMI Out', spec: '4K @ 60Hz', purpose: 'Triple display boardroom architecture' },
      { port: '3× HDMI In + 1× USB-C Passthrough', spec: '4K Content + BYOD', purpose: 'Cameras + wired laptops + USB-C guest mode' },
      { port: '4× RJ-45 Ethernet (3× PoE+)', spec: 'Gigabit + AES67', purpose: 'Network + IP cameras/mics/Navigator' },
    ],
    inTheBox: [
      'Cisco Webex Codec EQ Compute Engine (CS-CODEC-EQ-K9)',
      'Wall/rack mounting kit, regional power adapter & patch cables',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub + Teams Rooms Pro Portal',
      capabilities: ['Zero-touch onboarding, dual-platform MTR/RoomOS switching, and xAPI room control'],
      localSlaNote: 'Supplied with official Cisco warranty and AV Live system-integration engineering across Pakistan.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-kit-eq-pakistan',
      compareWithName: 'Cisco Room Kit EQ Complete Kit',
      keyDifference: 'Codec EQ is the standalone rack compute engine; Room Kit EQ bundles Codec EQ + Quad Camera + Room Navigator.',
      chooseThisIf: 'You already own Cisco PTZ 4K / Quad cameras or are specifying custom multi-PTZ cameras separately.',
      chooseSiblingIf: 'You need the full turnkey boardroom camera + codec + controller package.',
    },
  },

  'cisco-webex-codec-pro-pakistan': {
    slug: 'cisco-webex-codec-pro-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Codec Pro (Standalone Rack Codec)',
    roomTierKey: 'auditorium',
    platforms: ['webex', 'teams', 'zoom', 'sip'],
    roomFit: {
      tierLabel: 'Custom Auditoriums, Command Centers & Broadcast Rooms',
      seating: '25–300+ People',
      dimensionsFt: '30 × 60 ft+ (Rack-Mounted AV)',
      tableShape: 'Custom AV rack integration for halls, chambers, and briefing centers',
      micThrowMeters: '8× balanced XLR mic channels + AES67 / Dante DSP',
      displaySupport: 'Triple 4K HDMI outputs',
    },
    architecture: {
      deploymentMode: 'Standalone Pro-AV Rack Codec (6 Video Inputs / 8 XLR Mic Inputs)',
      certifiedPlatforms: ['Cisco Webex', 'Native Microsoft Teams Rooms', 'Zoom Interop', 'On-Premise CUCM/SIP/H.323'],
      interopSummary: 'The core broadcast-grade engine for custom integrators deploying third-party SDI cameras, Shure/Biamp DSPs, and multi-projector/SMD LED auditoriums.',
      bestWhen: 'Building bespoke auditoriums or replacing an aging SX80 codec inside a rack while keeping existing cameras and audio racks.',
      avoidWhen: 'You need a boxed room kit with camera and controller—order Cisco Room Kit Pro or Room Kit Pro P60.',
    },
    opticsAndAudio: {
      cameraSensor: 'Modular — supports up to 4× HDMI/3G-SDI cameras simultaneously',
      fieldOfView: 'Camera-dependent (Quad Camera, PTZ 4K, Precision 60, or broadcast SDI)',
      zoomSpec: 'Supports optical PTZ camera control via Visca/IP',
      micArray: '8× balanced mic inputs with 48V phantom power + 6× balanced line outputs',
      speakers: 'Direct balanced feed to auditorium PA / line-array processors',
      aiSuite: [
        { name: 'RoomOS Broadcast Switching & Macros', benefit: 'Custom multi-camera layouts and automated room control via xAPI.' },
      ],
    },
    rearIoPorts: [
      { port: '3× HDMI Out', spec: '4K @ 60Hz', purpose: 'Triple main/confidence outputs' },
      { port: '5× HDMI In + 1× 3G-SDI', spec: '4K / Broadcast SDI', purpose: 'Multi-camera & AV matrix feeds' },
      { port: '8× Balanced Mic In + 6× Line Out', spec: 'Euroblock', purpose: 'Pro-audio rack integration' },
    ],
    inTheBox: [
      'Cisco Webex Codec Pro Standalone Unit (CS-CODEC-PRO-K9)',
      '1U rack-mount ears, Euroblock audio phoenix connectors & AC cord',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub / CUCM / xAPI',
      capabilities: ['Enterprise fleet monitoring plus full Crestron/Extron/AMX automation'],
      localSlaNote: 'Available for immediate enterprise tender fulfillment with AV Live engineering commissioning.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-webex-codec-eq-pakistan',
      compareWithName: 'Cisco Codec EQ',
      keyDifference: 'Codec Pro maximizes analog XLR audio (8 channels) and SDI/HDMI inputs (6) for auditoriums; Codec EQ delivers newer NVIDIA AI and USB-C BYOD for boardrooms.',
      chooseThisIf: 'Your AV rack requires 3G-SDI, 5+ HDMI inputs, or 8 analog XLR microphone channels.',
      chooseSiblingIf: 'You want NVIDIA AI multi-camera framing and single-cable USB-C BYOD in a corporate boardroom.',
    },
  },

  'cisco-webex-desk-pro-pakistan': {
    slug: 'cisco-webex-desk-pro-pakistan',
    brand: 'Cisco',
    modelFamily: 'Cisco Desk Series (Executive All-in-One)',
    roomTierKey: 'desk',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    roomFit: {
      tierLabel: 'C-Suite Executive Desks & 1–2 Person Focus Booths',
      seating: '1–2 People',
      dimensionsFt: 'Private Executive Office / 6 × 8 ft Focus Pod',
      tableShape: 'CEO / Director desk or solo focus booth',
      micThrowMeters: '2.5 m directional voice-isolation array',
      displaySupport: 'Built-in 27" 4K IPS Touch Display + external HDMI out',
    },
    architecture: {
      deploymentMode: '27" 4K All-in-One Executive Collaboration Display + USB-C Dock',
      certifiedPlatforms: ['Cisco Webex (RoomOS)', 'Native Microsoft Teams Rooms', 'Zoom & Google Meet', 'USB-C Monitor & Laptop Dock'],
      interopSummary: 'Replaces a cluttered monitor, webcam, speakerphone, and whiteboard with one 27" 4K capacitive touch screen that charges your laptop over a single USB-C cable.',
      bestWhen: 'Outfitting CEO, Managing Director, and CFO offices with instant one-touch meetings, digital whiteboarding, and studio-grade lighting/audio.',
      avoidWhen: 'You are equipping a shared 6+ person meeting room—select Cisco Room Bar or Poly Studio X52.',
    },
    opticsAndAudio: {
      cameraSensor: '12 MP 4K UltraHD executive camera (60 fps)',
      fieldOfView: '71° Horizontal natural portrait FOV (flattering eye-level framing)',
      zoomSpec: 'Digital zoom with Best Overview & virtual background hardware acceleration',
      micArray: '8-element directional microphone array',
      speakers: '3.1-channel integrated speaker system with dedicated subwoofer',
      aiSuite: [
        { name: 'Hardware Virtual Backgrounds & Noise Removal', benefit: 'Blurs office background and eliminates outside chatter without draining laptop CPU.' },
        { name: 'Capacitive Stylus Whiteboarding', benefit: 'Annotate shared slides or brainstorm directly on the 27" 4K glass screen.' },
      ],
    },
    rearIoPorts: [
      { port: '1× USB-C (60W PD)', spec: 'Display + Camera + Mic + Charging', purpose: 'Single-cable executive laptop dock' },
      { port: '1× HDMI In + 1× HDMI Out', spec: '4K @ 60Hz', purpose: 'Secondary display or wired video source' },
      { port: '1× Gigabit Ethernet + Wi-Fi', spec: '10/100/1000 Mbps', purpose: 'Dedicated corporate network registration' },
    ],
    inTheBox: [
      'Cisco Webex Desk Pro 27" 4K Touch Unit (CS-DESKPRO-K9)',
      'Magnetic capacitive stylus pen, desk stand, USB-C cable & power supply',
    ],
    cloudManagement: {
      platform: 'Cisco Webex Control Hub',
      capabilities: ['Zero-touch executive desk provisioning and remote troubleshooting'],
      localSlaNote: 'Delivered and set up in C-suite offices across Lahore, Karachi & Islamabad by AV Live.',
    },
    siblingComparison: {
      compareWithSlug: 'cisco-room-bar-pakistan',
      compareWithName: 'Cisco Room Bar',
      keyDifference: 'Desk Pro is a personal 27" 4K touch display + USB-C dock for 1–2 people; Room Bar mounts on a room TV for 3–6 seated participants.',
      chooseThisIf: 'You are upgrading a CEO/Director desk or solo executive cabin.',
      chooseSiblingIf: 'You are outfitting a shared huddle room with a 55"–65" display.',
    },
  },

  'logitech-rally-bar-mini-pakistan': {
    slug: 'logitech-rally-bar-mini-pakistan',
    brand: 'Logitech',
    modelFamily: 'Logitech Rally Bar Series',
    roomTierKey: 'huddle',
    platforms: ['teams', 'zoom', 'byod'],
    roomFit: {
      tierLabel: 'Small & Huddle Conference Rooms',
      seating: '3–6 People',
      dimensionsFt: '10 × 14 ft (up to 15 ft depth)',
      tableShape: 'Compact huddle or 6-seat rectangular/round table',
      micThrowMeters: '4.5 m (15 ft) built-in (expandable up to 2× Rally Mic Pods)',
      displaySupport: 'Dual 4K HDMI displays + Logitech Tap IP',
    },
    architecture: {
      deploymentMode: 'CollabOS Android All-in-One Appliance + USB Mode',
      certifiedPlatforms: ['Microsoft Teams Rooms on Android', 'Zoom Rooms', 'Google Meet', 'USB BYOD Mode'],
      interopSummary: 'Runs Teams Rooms or Zoom Rooms natively on Logitech CollabOS with motorized pan/tilt optics plus a dedicated AI viewfinder camera.',
      bestWhen: 'Equipping huddle and small rooms under PKR 300,000 that still want motorized pan/tilt framing and optional Rally Mic Pod expansion.',
      avoidWhen: 'Your table seats 8–14 people or exceeds 16 ft—upgrade to the full-size Logitech Rally Bar with 5× optical zoom.',
    },
    opticsAndAudio: {
      cameraSensor: '4K motorized PTZ camera + dedicated secondary AI Viewfinder camera',
      fieldOfView: '113° Horizontal / 120° Diagonal wide-angle',
      zoomSpec: '4x HD digital zoom with smooth motorized pan/tilt',
      micArray: '6× omnidirectional MEMS beamforming mics + supports 2× Rally Mic Pods',
      speakers: '1× 70mm woofer + 2× 43mm mid-range acoustic suspension drivers',
      aiSuite: [
        { name: 'RightSight 2 (Grid View & Speaker View)', benefit: 'Dual-camera architecture frames active speakers while keeping full-room awareness.' },
        { name: 'RightSound AI Voice Leveling', benefit: 'Auto-levels soft and loud talkers while suppressing reverberation and fan noise.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out', spec: 'Up to 4K', purpose: 'Dual display setup' },
      { port: '1× HDMI In', spec: '1080p', purpose: 'Wired laptop content share' },
      { port: '1× USB-C + 3× USB-A', spec: 'USB 3.0', purpose: 'BYOD USB mode & Tap/peripheral links' },
      { port: '1× Rally Mic Pod Port + 1× Gigabit LAN', spec: 'Proprietary + RJ-45', purpose: 'Table mic daisy-chain & corporate network' },
    ],
    inTheBox: [
      'Logitech Rally Bar Mini (960-001336 Graphite)',
      'Power supply, AC cord, HDMI cable, USB cable, remote & lens caps',
    ],
    cloudManagement: {
      platform: 'Logitech Sync Cloud Portal',
      capabilities: [
        'Free enterprise monitoring, bulk CollabOS updates, and room occupancy insights',
        'Integrates alongside Microsoft Teams Pro Portal and Zoom Device Management (ZDM)',
      ],
      localSlaNote: 'In stock at AV Live with official 2-year Logitech warranty, FBR GST invoice, and nationwide setup.',
    },
    siblingComparison: {
      compareWithSlug: 'logitech-rally-bar-pakistan',
      compareWithName: 'Logitech Rally Bar',
      keyDifference: 'Rally Bar Mini uses a wide 120° lens + 4× digital zoom for 3–6 seats; full-size Rally Bar upgrades to 5× true optical zoom, 7m mic pickup, and up to 4× Mic Pods.',
      chooseThisIf: 'Your room seats 3–6 people and sits close to the screen.',
      chooseSiblingIf: 'Your room seats 8–14 people and needs true 5× optical zoom clarity.',
    },
  },

  'logitech-rally-bar-pakistan': {
    slug: 'logitech-rally-bar-pakistan',
    brand: 'Logitech',
    modelFamily: 'Logitech Rally Bar Series (Flagship Bar)',
    roomTierKey: 'medium',
    platforms: ['teams', 'zoom', 'byod'],
    roomFit: {
      tierLabel: 'Medium to Large Conference Rooms',
      seating: '6–14 People',
      dimensionsFt: '15 × 24 ft',
      tableShape: 'Rectangular 8–14 seat executive boardroom table',
      micThrowMeters: '7.0 m (23 ft) built-in + up to 4× Rally Mic Pods (extends to 35+ ft)',
      displaySupport: 'Dual 4K HDMI displays + Logitech Tap / Tap IP',
    },
    architecture: {
      deploymentMode: 'CollabOS Android All-in-One Appliance + Motorized 5× Optical PTZ',
      certifiedPlatforms: ['Microsoft Teams Rooms on Android', 'Zoom Rooms', 'Google Meet', 'USB BYOD Mode'],
      interopSummary: 'Combines a rare 5× true optical motorized PTZ lens with a secondary AI viewfinder inside a clean all-in-one bar—running native Teams/Zoom or USB BYOD effortlessly.',
      bestWhen: 'Organizations wanting true 5× optical telephoto sharpness at the far end of a 12-seat table plus scalable Rally Mic Pods at PKR 425,000.',
      avoidWhen: 'You need native Cisco Webex RoomOS + H.323 CUCM registration—choose Cisco Room Bar Pro or Poly Studio X52.',
    },
    opticsAndAudio: {
      cameraSensor: '4K motorized optical PTZ camera + dedicated AI Viewfinder camera',
      fieldOfView: '82.1° Horizontal / 90° Diagonal (zero edge distortion)',
      zoomSpec: '5× true optical zoom (up to 15× total HD zoom)',
      micArray: '6× MEMS beamforming mics + supports up to 4× Rally Mic Pods',
      speakers: 'Dual 70mm ultra-low-distortion acoustic suspension speakers',
      aiSuite: [
        { name: 'RightSight 2 (Speaker View + Grid View)', benefit: 'Pairs optical close-ups of the active speaker with a continuous full-room view.' },
        { name: 'RightSound AI + RightLight WDR', benefit: 'Balances harsh sunlit boardroom windows while eliminating echo and table knocks.' },
      ],
    },
    rearIoPorts: [
      { port: '2× HDMI Out', spec: 'Up to 4K', purpose: 'Dual display layout (remote video + slides)' },
      { port: '1× HDMI In', spec: '1080p', purpose: 'Wired HDMI content sharing' },
      { port: '1× USB-C + 3× USB-A', spec: 'USB 3.0', purpose: 'BYOD USB mode, Logitech Sight & Tap connectivity' },
      { port: '1× Rally Mic Pod Port + Gigabit LAN', spec: 'Daisy-chain + RJ-45', purpose: 'Up to 4× tabletop/ceiling Mic Pods & LAN' },
    ],
    inTheBox: [
      'Logitech Rally Bar (960-001308 Graphite)',
      'Power supply, AC cord, HDMI cable, USB cable, remote control & lens caps',
    ],
    cloudManagement: {
      platform: 'Logitech Sync + Teams Pro / Zoom ZDM',
      capabilities: [
        'Centralized CollabOS firmware, room analytics, and remote diagnostics',
        'Supports Logitech Sight tabletop companion camera for multi-angle boardrooms',
      ],
      localSlaNote: 'In stock for same-day Lahore/Karachi/Islamabad dispatch with official Logitech warranty and AV Live installation.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-studio-x52-pakistan',
      compareWithName: 'Poly Studio X52',
      keyDifference: 'Logitech Rally Bar offers 5× true optical zoom and PKR 425K value; Poly Studio X52 delivers a 20MP Gen-2 digital sensor, Poly Acoustic Fence, and native SIP/H.323.',
      chooseThisIf: 'You prioritize 5× optical zoom, Rally Mic Pod expansion, and lower hardware CapEx.',
      chooseSiblingIf: 'You need native SIP/H.323 calling, Poly Acoustic Fence for glass rooms, or HP Poly Lens unification.',
    },
  },

  'horion-k6a-bundle-special-offer': {
    slug: 'horion-k6a-bundle-special-offer',
    brand: 'Horion',
    modelFamily: 'Horion K6a Interactive Flat Panel Series',
    roomTierKey: 'medium',
    platforms: ['teams', 'zoom', 'byod'],
    roomFit: {
      tierLabel: 'Interactive Smart Boardrooms & Executive Classrooms',
      seating: '6–16 People',
      dimensionsFt: '14 × 24 ft',
      tableShape: 'Executive brainstorming room, seminar room, or hybrid classroom',
      micThrowMeters: '8.0 m built-in 8-array microphone',
      displaySupport: 'Integrated 65" 4K Anti-Glare UHD Touch Display (75" & 86" available)',
    },
    architecture: {
      deploymentMode: 'Dual-OS (Android + Optional Windows OPS PC) 4K Interactive Flat Panel',
      certifiedPlatforms: ['Microsoft Teams App', 'Zoom App', 'Google Meet', 'Wireless Screen Mirroring (4-Way Split)'],
      interopSummary: 'Unifies a 65" 4K anti-glare display, 48MP AI camera, 8-mic array, digital whiteboard, and wireless presenter inside one rolling or wall-mounted smart board.',
      bestWhen: 'Teams want collaborative 4K touch whiteboarding, instant wireless casting, and built-in video conferencing in one all-in-one purchase.',
      avoidWhen: 'Your enterprise IT strictly mandates certified Microsoft Teams Rooms / Cisco Webex RoomOS appliances—pair a Horion/Samsung display with Poly Studio X52 or Cisco Room Bar.',
    },
    opticsAndAudio: {
      cameraSensor: '48 MP integrated ultra-HD conference camera',
      fieldOfView: '104° Wide-angle glass lens',
      zoomSpec: 'AI auto-framing & voice-localization tracking',
      micArray: '8-element far-field microphone array (8m pickup, AEC/AGC/ANS)',
      speakers: '2× 15W stereo + 15W integrated subwoofer (45W total)',
      aiSuite: [
        { name: 'AI Auto-Framing & Sound Source Localization', benefit: 'Automatically zooms toward active speakers during hybrid training sessions.' },
        { name: '20-Point Zero-Bonding IR Touch (1mm Precision)', benefit: 'Paper-like lag-free annotation with QR-code instant whiteboard export.' },
      ],
    },
    rearIoPorts: [
      { port: '3× HDMI In + 1× HDMI Out', spec: '4K @ 60Hz', purpose: 'External Poly/Cisco codecs, laptops & cascade screens' },
      { port: '1× Front Full-Function USB-C (65W PD)', spec: 'Video + Touch + Power', purpose: 'Single-cable laptop projection & touchback control' },
      { port: 'OPS Slot + Dual Gigabit LAN + Wi-Fi 6', spec: '80-Pin Intel OPS', purpose: 'Optional slide-in Windows 11 Pro i5/i7 PC module' },
    ],
    inTheBox: [
      'Horion K6a 65" 4K Interactive Flat Panel (HRN-K6A-65-BUNDLE)',
      'Heavy-duty mobile floor stand OR wall mount bracket',
      '2× magnetic stylus pens, wireless casting dongle, remote & cables',
    ],
    cloudManagement: {
      platform: 'Horion DMS (Device Management System) + Optional Windows Intune via OPS',
      capabilities: ['Remote signage push, multi-classroom app deployment, and power scheduling'],
      localSlaNote: 'Delivered and mounted nationwide by AV Live with local replacement warranty and training.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-studio-x52-pakistan',
      compareWithName: 'Poly Studio X52 (Paired with 75" Display)',
      keyDifference: 'Horion K6a gives you an interactive touch whiteboard + built-in 48MP camera at PKR 415K; Poly X52 + 75" TV gives certified native Teams/Zoom Rooms appliance architecture.',
      chooseThisIf: 'Touch whiteboarding, training annotation, and all-in-one mobility are top priorities.',
      chooseSiblingIf: 'Your IT security policy mandates certified Teams Rooms / Zoom Rooms / Poly Lens endpoints.',
    },
  },

  'poly-vvx-411-pakistan': {
    slug: 'poly-vvx-411-pakistan',
    brand: 'HP Poly',
    modelFamily: 'Poly VVX Business Media Phones',
    roomTierKey: 'desk',
    platforms: ['sip'],
    roomFit: {
      tierLabel: 'Executive Desks, Reception & Enterprise Branch Seats',
      seating: '1 User (12 SIP Lines)',
      dimensionsFt: 'Desktop or Wall-Mount Office Workstation',
      tableShape: 'Executive desk, bank teller, or reception console',
      micThrowMeters: 'Full-duplex HD Voice speakerphone (up to 7 kHz)',
      displaySupport: '3.5" TFT Color LCD (320 × 240)',
    },
    architecture: {
      deploymentMode: '12-Line Gigabit PoE Enterprise SIP Desk Phone',
      certifiedPlatforms: ['3CX IP PBX', 'FreePBX / Asterisk', 'Cisco BroadWorks', 'Grandstream UCM', 'Zoom Phone', 'RingCentral'],
      interopSummary: 'Dual-port Gigabit PoE SIP endpoint allowing a single Cat6 drop to power both the desk phone and pass 1000 Mbps Ethernet to the user’s workstation.',
      bestWhen: 'Deploying reliable 12-line reception, finance, and management phones across multi-branch offices on 3CX, FreePBX, or Zoom Phone.',
      avoidWhen: 'You need built-in Wi-Fi or Bluetooth without dongles—verify PoE Ethernet availability at the desk first.',
    },
    opticsAndAudio: {
      cameraSensor: 'Audio-focused executive IP phone (no camera)',
      fieldOfView: 'N/A — Acoustic handset & full-duplex desk speakerphone',
      zoomSpec: 'N/A',
      micArray: 'Poly HD Voice handset + full-duplex acoustic echo-cancelling speakerphone',
      speakers: 'Wideband speakerphone (up to 7 kHz clarity)',
      aiSuite: [
        { name: 'Poly Acoustic Clarity', benefit: 'Eliminates voice clipping during simultaneous two-way executive calls.' },
        { name: 'Poly Acoustic Fence (Handset/Headset)', benefit: 'Blocks open-office background noise from reaching callers.' },
      ],
    },
    rearIoPorts: [
      { port: '2× RJ-45 Gigabit Ethernet', spec: '10/100/1000 Mbps + IEEE 802.3af PoE', purpose: 'Single-drop LAN + PC passthrough switch' },
      { port: '1× RJ-9 Headset + EHS Support', spec: 'Electronic Hook Switch', purpose: 'Wired/wireless Poly & Jabra enterprise headsets' },
      { port: '1× USB 2.0 Port', spec: 'Host', purpose: 'USB headset or local call recording' },
    ],
    inTheBox: [
      'Poly VVX 411 12-Line Gigabit IP Phone (2200-48450-025)',
      'HD Voice handset, coiled cord, Cat5e LAN cable & adjustable desk stand',
    ],
    cloudManagement: {
      platform: 'HP Poly Lens + Zero-Touch Provisioning (ZTP)',
      capabilities: ['Auto-provisions SIP extensions across hundreds of branch phones from 3CX/FreePBX'],
      localSlaNote: 'Stocked in Lahore for bulk corporate orders with pre-provisioning by AV Live VoIP engineers.',
    },
    siblingComparison: {
      compareWithSlug: 'yealink-sip-t46s-pakistan',
      compareWithName: 'Yealink SIP-T46S',
      keyDifference: 'Poly VVX 411 offers 12 lines, Poly Acoustic Clarity, and Poly Lens management; Yealink SIP-T46S offers a larger 4.3" screen and up to 16 SIP accounts.',
      chooseThisIf: 'Your enterprise standardizes on HP Poly audio and Poly Lens fleet management.',
      chooseSiblingIf: 'You want a 4.3" display and 16 SIP accounts for heavy call-routing desks.',
    },
  },

  'yealink-sip-t46s-pakistan': {
    slug: 'yealink-sip-t46s-pakistan',
    brand: 'Yealink',
    modelFamily: 'Yealink T4S Executive IP Phones',
    roomTierKey: 'desk',
    platforms: ['sip'],
    roomFit: {
      tierLabel: 'Executive Desks & High-Volume Call Routing',
      seating: '1 User (Up to 16 SIP Accounts)',
      dimensionsFt: 'Executive Desk / Operator Console',
      tableShape: 'Management desk or reception station',
      micThrowMeters: 'Optima HD wideband full-duplex speakerphone',
      displaySupport: '4.3" 480×272 Color Backlit LCD',
    },
    architecture: {
      deploymentMode: '16-Line Gigabit PoE SIP Phone with Opus Codec',
      certifiedPlatforms: ['3CX Certified', 'FreePBX / Asterisk', 'Grandstream UCM', 'Zoom Phone', 'Microsoft Teams SIP Gateway'],
      interopSummary: 'High-speed executive SIP phone featuring dual Gigabit PoE ports, Opus wideband audio, and support for up to 6× EXP40 sidecar expansion modules.',
      bestWhen: 'Equipping receptionists, dispatch desks, and managers requiring 16 SIP accounts and 27 programmable BLF keys.',
      avoidWhen: 'You need native Teams touch UI—consider a Teams-native desk phone instead.',
    },
    opticsAndAudio: {
      cameraSensor: 'Audio-focused executive SIP phone',
      fieldOfView: 'N/A',
      zoomSpec: 'N/A',
      micArray: 'Optima HD Voice handset + full-duplex AEC speakerphone',
      speakers: 'Opus wideband acoustic chamber speaker',
      aiSuite: [
        { name: 'Opus Adaptive Codec', benefit: 'Preserves crisp speech quality even on variable Pakistani ISP broadband links.' },
      ],
    },
    rearIoPorts: [
      { port: '2× RJ-45 Gigabit Ethernet', spec: '10/100/1000 Mbps + PoE', purpose: 'Network uplink + desktop PC passthrough' },
      { port: '1× USB 2.0 + 1× RJ-9 Headset + EXT', spec: 'USB / EHS / Sidecar', purpose: 'Bluetooth/Wi-Fi dongles, headsets & EXP40 expansion' },
    ],
    inTheBox: [
      'Yealink SIP-T46S Executive IP Phone',
      'Handset, handset cord, Ethernet cable & dual-angle desk stand',
    ],
    cloudManagement: {
      platform: 'Yealink Device Management Platform (YDMP) / 3CX Auto-Provisioning',
      capabilities: ['Zero-touch RPS redirection for instant branch deployment'],
      localSlaNote: 'Stocked nationwide by AV Live with pre-configured 3CX/FreePBX templates and FBR GST billing.',
    },
    siblingComparison: {
      compareWithSlug: 'poly-vvx-411-pakistan',
      compareWithName: 'Poly VVX 411',
      keyDifference: 'SIP-T46S offers a larger 4.3" LCD and 16 SIP accounts; Poly VVX 411 brings HP Poly Acoustic Fence and Poly Lens ecosystem alignment.',
      chooseThisIf: 'You need 16 SIP lines and high-density BLF speed-dial keys.',
      chooseSiblingIf: 'You prefer HP Poly Acoustic Clarity and unified Poly Lens management.',
    },
  },
};

export function getOemSpecProfile(slug: string): OemSpecProfile | undefined {
  return OEM_SPEC_PROFILES[slug];
}

export interface RoomSelectorRecommendation {
  slug: string;
  name: string;
  brand: string;
  pricePkr: number;
  roomTier: RoomTierKey;
  platforms: PlatformKey[];
  architectureBadge: string;
  seating: string;
  opticsSummary: string;
  micRange: string;
  annualLicenseNote: string;
}

export const ROOM_SELECTOR_CATALOG: RoomSelectorRecommendation[] = [
  {
    slug: 'poly-studio-x32-pakistan',
    name: 'Poly Studio X32',
    brand: 'HP Poly',
    pricePkr: 499000,
    roomTier: 'huddle',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    architectureBadge: 'Android Appliance + USB-C BYOD',
    seating: '2–5 People (10×12 ft)',
    opticsSummary: '20MP 4K · 120° Wide · DirectorAI',
    micRange: '4.57 m (15 ft) + Acoustic Fence',
    annualLicenseNote: 'Teams Rooms Pro (~PKR 135K/yr) or Zoom Rooms (~PKR 140K/yr); PKR 0 in BYOD mode.',
  },
  {
    slug: 'cisco-room-bar-pakistan',
    name: 'Cisco Room Bar (CS-BAR-T-K9)',
    brand: 'Cisco',
    pricePkr: 749210,
    roomTier: 'huddle',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    architectureBadge: 'Dual-OS RoomOS / Native MTR',
    seating: '3–6 People (10×14 ft)',
    opticsSummary: '12MP 4K · 120° Wide · Cisco Frames',
    micRange: '4.5 m (15 ft) + BabbleLabs AI',
    annualLicenseNote: 'Webex Room Registration or Teams Rooms Pro; instant OBTP across Zoom/Meet.',
  },
  {
    slug: 'logitech-rally-bar-mini-pakistan',
    name: 'Logitech Rally Bar Mini',
    brand: 'Logitech',
    pricePkr: 295000,
    roomTier: 'huddle',
    platforms: ['teams', 'zoom', 'byod'],
    architectureBadge: 'CollabOS Appliance + USB Mode',
    seating: '3–6 People (10×14 ft)',
    opticsSummary: '4K Motorized PTZ + AI Viewfinder',
    micRange: '4.5 m (expandable w/ 2× Mic Pods)',
    annualLicenseNote: 'Logitech Sync management included free; standard Teams/Zoom room license applies.',
  },
  {
    slug: 'poly-studio-usb-video-bar-pakistan',
    name: 'Poly Studio USB Video Bar',
    brand: 'HP Poly',
    pricePkr: 175000,
    roomTier: 'huddle',
    platforms: ['byod', 'teams', 'zoom'],
    architectureBadge: 'Plug-and-Play USB BYOD',
    seating: '3–6 People (10×15 ft)',
    opticsSummary: '4K 120° EPTZ · 5× Zoom',
    micRange: '4.57 m (15 ft) + Acoustic Fence',
    annualLicenseNote: 'PKR 0 room software license—uses participant laptop meeting apps.',
  },
  {
    slug: 'poly-studio-x52-pakistan',
    name: 'Poly Studio X52',
    brand: 'HP Poly',
    pricePkr: 1200000,
    roomTier: 'medium',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    architectureBadge: 'Gen-2 Android Appliance + Dual 4K',
    seating: '6–12 People (15×20 ft)',
    opticsSummary: '20MP 4K · 95° Low-Distortion · DirectorAI',
    micRange: '6.09 m (20 ft) + IP Mic expansion',
    annualLicenseNote: 'Teams Rooms Pro or Zoom Rooms native; Poly Lens cloud management included.',
  },
  {
    slug: 'poly-studio-x50-tc8-special-offer-pakistan',
    name: 'Poly Studio X50 + TC8 Bundle',
    brand: 'HP Poly',
    pricePkr: 399000,
    roomTier: 'medium',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    architectureBadge: 'Turnkey Bar + 8" Touch Controller',
    seating: '6–10 People (14×18 ft)',
    opticsSummary: '4K 120° EPTZ · Dual Display',
    micRange: '7.62 m (25 ft) Beamforming',
    annualLicenseNote: 'Special offer bundle (Save 53%); runs Teams, Zoom, SIP, or BYOD.',
  },
  {
    slug: 'logitech-rally-bar-pakistan',
    name: 'Logitech Rally Bar',
    brand: 'Logitech',
    pricePkr: 425000,
    roomTier: 'medium',
    platforms: ['teams', 'zoom', 'byod'],
    architectureBadge: 'CollabOS Appliance + 5× Optical PTZ',
    seating: '6–14 People (15×24 ft)',
    opticsSummary: '4K 5× Optical PTZ + AI Viewfinder',
    micRange: '7.0 m (23 ft) + up to 4× Mic Pods',
    annualLicenseNote: 'Free Logitech Sync cloud portal; compatible with Teams Rooms & Zoom Rooms.',
  },
  {
    slug: 'cisco-room-bar-pro-pakistan',
    name: 'Cisco Room Bar Pro',
    brand: 'Cisco',
    pricePkr: 2349100,
    roomTier: 'medium',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    architectureBadge: 'NVIDIA Dual-48MP RoomOS / MTR',
    seating: '8–14 People (16×24 ft)',
    opticsSummary: 'Dual 48MP (112° Wide + 70° Tele)',
    micRange: '6.0 m + 3× PoE IP Microphones',
    annualLicenseNote: 'Managed in Cisco Webex Control Hub & Teams Pro Portal; triple 4K out.',
  },
  {
    slug: 'horion-k6a-bundle-special-offer',
    name: 'Horion K6a 65" 4K Interactive Panel',
    brand: 'Horion',
    pricePkr: 415000,
    roomTier: 'medium',
    platforms: ['byod', 'teams', 'zoom'],
    architectureBadge: 'All-in-One 65" 4K Touch + 48MP Cam',
    seating: '6–16 People (14×24 ft)',
    opticsSummary: '48MP AI Camera + 20-Point Touch',
    micRange: '8.0 m 8-Array Microphone',
    annualLicenseNote: 'Zero mandatory annual software fee; optional slide-in Windows 11 OPS PC.',
  },
  {
    slug: 'poly-studio-x72-pakistan',
    name: 'Poly Studio X72',
    brand: 'HP Poly',
    pricePkr: 1900000,
    roomTier: 'boardroom',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    architectureBadge: 'Dual-20MP Flagship Android Bar',
    seating: '12–24 People (20×30 ft)',
    opticsSummary: 'Dual 20MP (120° Wide + 70° Tele)',
    micRange: '7.62 m (25 ft) + PoE Expansion Mics',
    annualLicenseNote: 'Native Teams/Zoom Rooms + Poly Lens; eliminates external PC rack complexity.',
  },
  {
    slug: 'cisco-room-kit-eq-pakistan',
    name: 'Cisco Room Kit EQ (Quad Camera)',
    brand: 'Cisco',
    pricePkr: 2200000,
    roomTier: 'boardroom',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    architectureBadge: 'NVIDIA Codec EQ + Quad 20MP Camera',
    seating: '12–24 People (20×32 ft)',
    opticsSummary: 'Quad Camera (4× 20MP) · Cross-View',
    micRange: 'Quad Bar + 3× PoE Mics / AES67 DSP',
    annualLicenseNote: 'Dual-OS Webex RoomOS or native MTR; triple 4K displays + Room Navigator.',
  },
  {
    slug: 'poly-g7500-pakistan',
    name: 'Poly G7500 Modular 4K Codec',
    brand: 'HP Poly',
    pricePkr: 1459000,
    roomTier: 'auditorium',
    platforms: ['teams', 'zoom', 'byod', 'sip'],
    architectureBadge: 'Rack Codec + Multi-Cam + Ceiling DSP',
    seating: '16–100+ People (25×40 ft+)',
    opticsSummary: 'Supports Dual E70 or 12× Optical PTZ',
    micRange: 'Unlimited via IP Mics & Shure/Biamp DSP',
    annualLicenseNote: 'Native Teams/Zoom Android or on-premise H.323/SIP for gov & university halls.',
  },
  {
    slug: 'cisco-room-kit-pro-pakistan',
    name: 'Cisco Room Kit Pro (Quad Camera)',
    brand: 'Cisco',
    pricePkr: 2800000,
    roomTier: 'auditorium',
    platforms: ['webex', 'teams', 'zoom', 'sip'],
    architectureBadge: 'Broadcast Codec Pro + 6 HDMI + 8 XLR',
    seating: '20–200+ People (Auditorium)',
    opticsSummary: 'Quad Camera + Multi-PTZ / 3G-SDI',
    micRange: '8× XLR Phantom + AES67 / Dante DSP',
    annualLicenseNote: 'Full Webex Control Hub / CUCM / native MTR with RoomOS Macros automation.',
  },
  {
    slug: 'cisco-webex-desk-pro-pakistan',
    name: 'Cisco Webex Desk Pro 27" 4K',
    brand: 'Cisco',
    pricePkr: 361122,
    roomTier: 'desk',
    platforms: ['webex', 'teams', 'zoom', 'byod', 'sip'],
    architectureBadge: '27" 4K Touch + 60W USB-C Dock',
    seating: '1–2 People (CEO / Director Desk)',
    opticsSummary: '12MP 4K 60fps · 71° Portrait FOV',
    micRange: '2.5 m 8-Mic Voice Isolation',
    annualLicenseNote: 'Native Webex or Teams Rooms + single-cable USB-C executive laptop hub.',
  },
];

export interface PlatformArchitectureRow {
  criterion: string;
  androidAppliance: string;
  windowsModular: string;
  usbByod: string;
}

export const PLATFORM_ARCHITECTURE_MATRIX: PlatformArchitectureRow[] = [
  {
    criterion: 'Best Room Size',
    androidAppliance: 'Huddle to Large Boardrooms (2–24 seats)',
    windowsModular: 'Executive Boardrooms & Auditoriums (14–200+ seats)',
    usbByod: 'Huddle & Multi-Platform Guest Rooms (2–10 seats)',
  },
  {
    criterion: 'Hardware Footprint',
    androidAppliance: 'All-in-one bar + PoE touch console (zero room PC)',
    windowsModular: 'Rack compute + Quad/PTZ cameras + Shure/Biamp DSP',
    usbByod: 'USB video bar plugged into presenter laptop',
  },
  {
    criterion: 'Security & Maintenance',
    androidAppliance: 'Hardened OS (Poly VideoOS / RoomOS / CollabOS), auto-patched via cloud',
    windowsModular: 'Managed via Intune / Webex Control Hub; supports complex AV macros',
    usbByod: 'Zero room OS licensing; relies on user laptop security',
  },
  {
    criterion: 'Typical Pakistan Hardware CapEx',
    androidAppliance: 'PKR 295,000 – 2,349,100 (Poly X32/X52/X72, Rally Bar, Cisco Room Bar)',
    windowsModular: 'PKR 1,459,000 – 4,500,000+ (Poly G7500, Cisco Room Kit EQ / Pro)',
    usbByod: 'PKR 175,000 – 485,000 (Poly Studio USB, Studio V52, Horion K6a)',
  },
  {
    criterion: 'Annual Room Software License',
    androidAppliance: 'MTR Basic (Free w/ limits) or Pro (~PKR 135K/yr) / Zoom Rooms (~PKR 140K/yr)',
    windowsModular: 'Teams Rooms Pro (~PKR 135K/yr) / Webex Device Reg / Zoom Rooms',
    usbByod: 'PKR 0 room license (uses individual user meeting accounts)',
  },
];
