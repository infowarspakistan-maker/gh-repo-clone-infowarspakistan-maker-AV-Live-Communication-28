import { PRODUCT_GMC_METADATA, getProductHref } from './gmc-feed';

export type RoomPresetId =
  | 'focus'
  | 'small'
  | 'medium'
  | 'large'
  | 'executive'
  | 'auditorium';

export type TableShape =
  | 'rectangle'
  | 'boat'
  | 'oval'
  | 'u-shape'
  | 'classroom';

export type TableFinish = 'oak' | 'walnut' | 'birch' | 'charcoal';

export type WallAcousticStyle =
  | 'slatted-wood'
  | 'matte-plaster'
  | 'glass-partition';

export type RoomThemeMode = 'studio' | 'daylight' | 'broadcast';

export type DisplayMode = 'single' | 'dual' | 'smd-wall';
export type DisplaySizeInches = 55 | 65 | 75 | 86 | 98;
export type SmdPitch = 'P2.5' | 'P2.9' | 'P3.9';
export type MeasurementUnit = 'm' | 'ft';

export type OemHardwareProfile =
  | 'poly-usb'
  | 'poly-x32'
  | 'poly-x52'
  | 'poly-x72'
  | 'poly-g7500'
  | 'poly-group500'
  | 'cisco-room-bar'
  | 'cisco-room-kit'
  | 'cisco-quad-plus'
  | 'cisco-quad-eq'
  | 'logitech-rally-mini'
  | 'logitech-rally-bar'
  | 'horion-k6a';

export type OemControllerProfile = 'poly-tc10' | 'cisco-navigator' | 'logitech-tap' | 'none';
export type OemMicPodProfile = 'poly-ip-mic' | 'cisco-table-mic' | 'logitech-rally-pod' | 'poly-tri-mic';

export interface RoomEndpointDevice {
  slug: string;
  name: string;
  brand: 'HP Poly' | 'Cisco' | 'Logitech' | 'Horion';
  mpn: string;
  tier: 'Huddle' | 'Medium' | 'Large' | 'Auditorium';
  formFactor: 'video-bar' | 'dual-lens-bar' | 'quad-cam-kit' | 'modular-ptz' | 'smart-board';
  /** Horizontal FOV in degrees (backward-compatible alias for hfovDeg) */
  fovDeg: number;
  /** True horizontal optical FOV (degrees) from OEM datasheet */
  hfovDeg: number;
  /** True vertical optical FOV (degrees) from OEM datasheet */
  vfovDeg: number;
  /** Diagonal optical FOV (degrees) from OEM datasheet */
  dfovDeg: number;
  /** Dual-lens or multi-sensor telephoto crossover support */
  dualLens: boolean;
  /** Narrow telephoto horizontal FOV (degrees) when dualLens is true */
  teleHfovDeg?: number;
  /** Narrow telephoto vertical FOV (degrees) when dualLens is true */
  teleVfovDeg?: number;
  opticalZoomLabel: string;
  mountType: 'below' | 'above' | 'integrated-top' | 'shelf-ptz';
  minFocusDistM: number;
  maxOpticalDistanceM: number;
  /** Extended usable mic pickup reach (m) — backward-compatible alias */
  micPickupM: number;
  /** High-SNR optimal direct voice pickup radius (m, >= 18 dB SNR) */
  micOptimalRangeM: number;
  /** Extended AGC usable pickup radius (m, 12-18 dB SNR) */
  micExtendedRangeM: number;
  /** Forward beamforming pickup sector (degrees; 360 for tabletop-primary systems) */
  micBeamSectorDeg: number;
  /** Integrated or paired speaker acoustic output at 1m (dB SPL) */
  speakerSplAt1mDb: number;
  /** Horizontal speaker dispersion angle (degrees) */
  speakerDispersionDeg: number;
  noiseSuppressionTech: string;
  /** Real physical OEM chassis dimensions in meters */
  chassisWidthM: number;
  chassisHeightM: number;
  chassisDepthM: number;
  hardwareProfile: OemHardwareProfile;
  controllerProfile: OemControllerProfile;
  micPodProfile: OemMicPodProfile;
  maxExpansionMics: number;
  supportsDualDisplay: boolean;
  supportsCeilingMic: boolean;
  includesTouchController: boolean;
  summary: string;
  platforms: string;
  unitPricePkr: number;
  image: string;
}

export interface RoomPresetTemplate {
  id: RoomPresetId;
  code: string;
  label: string;
  capacityLabel: string;
  roomWidthM: number;
  roomLengthM: number;
  ceilingHeightM: number;
  tableShape: TableShape;
  tableLengthM: number;
  tableWidthM: number;
  tableOffsetFromWallM: number;
  seats: number;
  displayMode: DisplayMode;
  displaySizeInches: DisplaySizeInches;
  smdWidthM: number;
  smdHeightM: number;
  smdPitch: SmdPitch;
  endpointSlug: string;
  expansionMics: number;
  includeCeilingMic: boolean;
  includeTouchController: boolean;
  tableFinish: TableFinish;
  wallStyle: WallAcousticStyle;
  description: string;
}

export interface RoomDesignerState {
  presetId: RoomPresetId;
  roomWidthM: number;
  roomLengthM: number;
  ceilingHeightM: number;
  tableShape: TableShape;
  tableLengthM: number;
  tableWidthM: number;
  tableOffsetFromWallM: number;
  seats: number;
  displayMode: DisplayMode;
  displaySizeInches: DisplaySizeInches;
  smdWidthM: number;
  smdHeightM: number;
  smdPitch: SmdPitch;
  endpointSlug: string;
  expansionMics: number;
  includeCeilingMic: boolean;
  includeTouchController: boolean;
  includeInstallationKit: boolean;
  includeAcousticPanels: boolean;
  tableFinish: TableFinish;
  wallStyle: WallAcousticStyle;
}

export interface SeatPoint {
  index: number;
  x: number; // meters relative to room center (X = width)
  z: number; // meters relative to front display wall (Z = 0 at display wall, +Z into room)
  angleRad: number; // chair facing direction
  distanceFromCamM: number;
  angleFromCamDeg: number;
  verticalAngleDeg: number;
  inHorizontalFov: boolean;
  inVerticalFov: boolean;
  inCameraFov: boolean;
  inTelephotoZone: boolean;
  nearWallBlindSpot: boolean;
  inOptimalRange: boolean;
  inMicPickup: boolean;
  snrMarginDb: number;
  micGainTier: 'optimal' | 'usable' | 'weak';
  capturedBy: 'bar' | 'table-pod' | 'ceiling-array';
  nearestMicDistM: number;
  playbackSplDb: number;
  status: 'optimal' | 'edge' | 'out';
}

export interface MicNode {
  id: string;
  label: string;
  type: 'bar' | 'table-pod' | 'ceiling-array';
  x: number;
  z: number;
  mountHeightM: number;
  /** Extended usable radius (backward-compatible alias) */
  radiusM: number;
  /** High-SNR optimal direct voice contour radius (>= 18 dB SNR) */
  optimalRadiusM: number;
  /** Extended AGC contour radius (12-18 dB SNR) */
  extendedRadiusM: number;
  /** Pickup pattern sector in degrees (e.g. 120° bar beamforming vs 360° omni pod) */
  beamSectorDeg: number;
}

export interface BomLineItem {
  id: string;
  slug?: string;
  href?: string;
  name: string;
  brand: string;
  mpn: string;
  category: 'Codec & Camera' | 'Display System' | 'Microphones & Control' | 'Engineering & Mounts';
  qty: number;
  unitPricePkr: number;
  lineTotalPkr: number;
}

export interface RoomEngineeringReport {
  areaSqM: number;
  areaSqFt: number;
  roomVolumeM3: number;
  displayWidthM: number;
  displayHeightM: number;
  displayCenterY: number;
  cameraMountY: number;
  cameraMountZ: number;
  cameraTiltDeg: number;
  minViewingDistM: number;
  maxViewingDistM: number;
  furthestSeatDistM: number;
  nearestSeatDistM: number;
  frontClearanceM: number;
  rearClearanceM: number;
  sideClearanceM: number;
  walkwayStatus: 'pass' | 'tight';
  cameraFovStatus: 'pass' | 'partial' | 'warning';
  micCoverageStatus: 'pass' | 'partial' | 'warning';
  displaySizingStatus: 'pass' | 'oversized' | 'undersized';
  seatsInFovCount: number;
  seatsInMicCount: number;
  optimalMicSeatsCount: number;
  usableMicSeatsCount: number;
  weakMicSeatsCount: number;
  nearWallBlindCount: number;
  telephotoSeatsCount: number;
  fovCoveragePct: number;
  micCoveragePct: number;
  rt60Seconds: number;
  rt60Status: 'optimal' | 'acceptable' | 'reverberant';
  avgAbsorptionAlpha: number;
  minSeatSnrDb: number;
  avgSeatSnrDb: number;
  furthestSeatSplDb: number;
  splStatus: 'pass' | 'marginal' | 'low';
  acousticRecommendation: string;
  readinessScore: number;
  recommendedExpansionMics: number;
  seatPoints: SeatPoint[];
  micNodes: MicNode[];
  smdStats: {
    cols: number;
    rows: number;
    totalCabinets: number;
    weightKg: number;
    nativeResX: number;
    nativeResY: number;
    pricePerCabinetPkr: number;
    powerPeakWatts: number;
    aspectRatioLabel: string;
  };
  bomItems: BomLineItem[];
  totalPkr: number;
}

const getMetaPrice = (slug: string, fallback: number): number => {
  const meta = PRODUCT_GMC_METADATA[slug];
  if (!meta) return fallback;
  return meta.salePrice || meta.regularPrice || fallback;
};

const getMetaImage = (slug: string, fallback: string): string => {
  const meta = PRODUCT_GMC_METADATA[slug];
  return meta?.images?.[0] || fallback;
};

export const ROOM_ENDPOINTS: RoomEndpointDevice[] = [
  {
    slug: 'poly-studio-usb-video-bar-pakistan',
    name: 'Poly Studio USB Video Bar',
    brand: 'HP Poly',
    mpn: '7200-85830-012',
    tier: 'Huddle',
    formFactor: 'video-bar',
    fovDeg: 110,
    hfovDeg: 110,
    vfovDeg: 68,
    dfovDeg: 120,
    dualLens: false,
    opticalZoomLabel: '5× EPTZ Digital · DirectorAI',
    mountType: 'below',
    minFocusDistM: 0.7,
    maxOpticalDistanceM: 4.8,
    micPickupM: 4.57,
    micOptimalRangeM: 3.3,
    micExtendedRangeM: 4.57,
    micBeamSectorDeg: 120,
    speakerSplAt1mDb: 90,
    speakerDispersionDeg: 115,
    noiseSuppressionTech: 'Poly NoiseBlockAI + Acoustic Fence',
    chassisWidthM: 0.70,
    chassisHeightM: 0.105,
    chassisDepthM: 0.07,
    hardwareProfile: 'poly-usb',
    controllerProfile: 'none',
    micPodProfile: 'poly-ip-mic',
    maxExpansionMics: 1,
    supportsDualDisplay: false,
    supportsCeilingMic: false,
    includesTouchController: false,
    summary: '4K 110° HFOV (120° DFOV) USB bar with 6-mic Acoustic Fence & 90 dB stereo speakers.',
    platforms: 'USB BYOD · Teams · Zoom · Meet',
    unitPricePkr: getMetaPrice('poly-studio-usb-video-bar-pakistan', 248000),
    image: getMetaImage('poly-studio-usb-video-bar-pakistan', '/images/video-conference/huddle-space.webp'),
  },
  {
    slug: 'poly-studio-x32-pakistan',
    name: 'HP Poly Studio X32',
    brand: 'HP Poly',
    mpn: 'A3SV5AA',
    tier: 'Huddle',
    formFactor: 'video-bar',
    fovDeg: 120,
    hfovDeg: 120,
    vfovDeg: 74,
    dfovDeg: 132,
    dualLens: false,
    opticalZoomLabel: '5× Digital · 20MP 4K Gen-2',
    mountType: 'below',
    minFocusDistM: 0.65,
    maxOpticalDistanceM: 5.0,
    micPickupM: 4.6,
    micOptimalRangeM: 3.4,
    micExtendedRangeM: 4.6,
    micBeamSectorDeg: 125,
    speakerSplAt1mDb: 86,
    speakerDispersionDeg: 115,
    noiseSuppressionTech: 'Poly NoiseBlockAI + Acoustic Fence',
    chassisWidthM: 0.577,
    chassisHeightM: 0.081,
    chassisDepthM: 0.077,
    hardwareProfile: 'poly-x32',
    controllerProfile: 'poly-tc10',
    micPodProfile: 'poly-ip-mic',
    maxExpansionMics: 1,
    supportsDualDisplay: true,
    supportsCeilingMic: false,
    includesTouchController: false,
    summary: 'Gen-2 20MP 120° HFOV all-in-one VideoOS bar engineered for tight focus & huddle spaces.',
    platforms: 'Native Teams · Zoom · SIP/H.323',
    unitPricePkr: getMetaPrice('poly-studio-x32-pakistan', 495000),
    image: getMetaImage('poly-studio-x32-pakistan', '/images/video-conference/huddle-space.webp'),
  },
  {
    slug: 'logitech-rally-bar-mini-pakistan',
    name: 'Logitech Rally Bar Mini',
    brand: 'Logitech',
    mpn: '960-001336',
    tier: 'Huddle',
    formFactor: 'video-bar',
    fovDeg: 113,
    hfovDeg: 113,
    vfovDeg: 80.7,
    dfovDeg: 120,
    dualLens: false,
    opticalZoomLabel: '4× HD Digital Motorized PTZ + AI Viewfinder',
    mountType: 'below',
    minFocusDistM: 0.7,
    maxOpticalDistanceM: 5.2,
    micPickupM: 4.5,
    micOptimalRangeM: 3.3,
    micExtendedRangeM: 4.5,
    micBeamSectorDeg: 120,
    speakerSplAt1mDb: 85,
    speakerDispersionDeg: 115,
    noiseSuppressionTech: 'Logitech RightSound AI Voice Leveling',
    chassisWidthM: 0.719,
    chassisHeightM: 0.091,
    chassisDepthM: 0.101,
    hardwareProfile: 'logitech-rally-mini',
    controllerProfile: 'logitech-tap',
    micPodProfile: 'logitech-rally-pod',
    maxExpansionMics: 2,
    supportsDualDisplay: true,
    supportsCeilingMic: false,
    includesTouchController: false,
    summary: 'Motorized PTZ 113° HFOV 4K bar with secondary AI Viewfinder & 6× MEMS beamforming mics.',
    platforms: 'CollabOS · Teams · Zoom · USB',
    unitPricePkr: getMetaPrice('logitech-rally-bar-mini-pakistan', 635000),
    image: getMetaImage('logitech-rally-bar-mini-pakistan', '/images/video-conference/huddle-space.webp'),
  },
  {
    slug: 'poly-studio-x52-pakistan',
    name: 'HP Poly Studio X52',
    brand: 'HP Poly',
    mpn: '7200-87620-001',
    tier: 'Medium',
    formFactor: 'video-bar',
    fovDeg: 95,
    hfovDeg: 95,
    vfovDeg: 61,
    dfovDeg: 110,
    dualLens: false,
    opticalZoomLabel: '5× Digital · 20MP Low-Distortion 4K',
    mountType: 'below',
    minFocusDistM: 0.85,
    maxOpticalDistanceM: 7.2,
    micPickupM: 6.09,
    micOptimalRangeM: 4.4,
    micExtendedRangeM: 6.09,
    micBeamSectorDeg: 120,
    speakerSplAt1mDb: 88,
    speakerDispersionDeg: 115,
    noiseSuppressionTech: 'Poly NoiseBlockAI + Acoustic Fence',
    chassisWidthM: 0.769,
    chassisHeightM: 0.115,
    chassisDepthM: 0.103,
    hardwareProfile: 'poly-x52',
    controllerProfile: 'poly-tc10',
    micPodProfile: 'poly-ip-mic',
    maxExpansionMics: 2,
    supportsDualDisplay: true,
    supportsCeilingMic: false,
    includesTouchController: false,
    summary: '20MP 4K UltraHD Gen-2 bar with 95° HFOV low-distortion lens & 2×20W chamber speakers.',
    platforms: 'Native Teams · Zoom · Webex · SIP',
    unitPricePkr: getMetaPrice('poly-studio-x52-pakistan', 765000),
    image: getMetaImage('poly-studio-x52-pakistan', '/images/video-conference/boardroom-hero.webp'),
  },
  {
    slug: 'cisco-room-bar-pakistan',
    name: 'Cisco Room Bar + Navigator',
    brand: 'Cisco',
    mpn: 'CS-BAR-NR-K9',
    tier: 'Medium',
    formFactor: 'video-bar',
    fovDeg: 120,
    hfovDeg: 120,
    vfovDeg: 74,
    dfovDeg: 132,
    dualLens: false,
    opticalZoomLabel: '5× Digital · 12MP Cisco Frames AI',
    mountType: 'below',
    minFocusDistM: 0.7,
    maxOpticalDistanceM: 6.5,
    micPickupM: 5.0,
    micOptimalRangeM: 3.6,
    micExtendedRangeM: 5.0,
    micBeamSectorDeg: 120,
    speakerSplAt1mDb: 86,
    speakerDispersionDeg: 115,
    noiseSuppressionTech: 'Cisco BabbleLabs AI Noise Removal',
    chassisWidthM: 0.538,
    chassisHeightM: 0.082,
    chassisDepthM: 0.072,
    hardwareProfile: 'cisco-room-bar',
    controllerProfile: 'cisco-navigator',
    micPodProfile: 'cisco-table-mic',
    maxExpansionMics: 2,
    supportsDualDisplay: true,
    supportsCeilingMic: false,
    includesTouchController: true,
    summary: '120° HFOV dual-OS RoomOS / native MTR bar bundled with 10.1" Cisco Room Navigator.',
    platforms: 'Cisco Webex · Teams · Zoom · USB-C',
    unitPricePkr: getMetaPrice('cisco-room-bar-pakistan', 895000),
    image: getMetaImage('cisco-room-bar-pakistan', '/images/products/cisco-room-kit-studio.jpg'),
  },
  {
    slug: 'logitech-rally-bar-pakistan',
    name: 'Logitech Rally Bar',
    brand: 'Logitech',
    mpn: '960-001308',
    tier: 'Medium',
    formFactor: 'video-bar',
    fovDeg: 82.1,
    hfovDeg: 82.1,
    vfovDeg: 52.2,
    dfovDeg: 90,
    dualLens: true,
    teleHfovDeg: 42,
    teleVfovDeg: 26,
    opticalZoomLabel: '5× True Optical PTZ (15× Total) + AI Viewfinder',
    mountType: 'below',
    minFocusDistM: 0.9,
    maxOpticalDistanceM: 8.8,
    micPickupM: 7.0,
    micOptimalRangeM: 4.8,
    micExtendedRangeM: 7.0,
    micBeamSectorDeg: 120,
    speakerSplAt1mDb: 90,
    speakerDispersionDeg: 120,
    noiseSuppressionTech: 'Logitech RightSound AI + Anti-Vibration Enclosure',
    chassisWidthM: 0.910,
    chassisHeightM: 0.164,
    chassisDepthM: 0.130,
    hardwareProfile: 'logitech-rally-bar',
    controllerProfile: 'logitech-tap',
    micPodProfile: 'logitech-rally-pod',
    maxExpansionMics: 4,
    supportsDualDisplay: true,
    supportsCeilingMic: true,
    includesTouchController: false,
    summary: '82.1° HFOV motorized 5× optical PTZ bar with dual 70mm drivers & up to 4 Rally Mic Pods.',
    platforms: 'CollabOS · Teams · Zoom · BYOD',
    unitPricePkr: getMetaPrice('logitech-rally-bar-pakistan', 865000),
    image: getMetaImage('logitech-rally-bar-pakistan', '/images/video-conference/boardroom-hero.webp'),
  },
  {
    slug: 'cisco-room-kit-pakistan',
    name: 'Cisco Room Kit',
    brand: 'Cisco',
    mpn: 'CS-KIT-K9',
    tier: 'Medium',
    formFactor: 'video-bar',
    fovDeg: 83,
    hfovDeg: 83,
    vfovDeg: 51.5,
    dfovDeg: 92,
    dualLens: false,
    opticalZoomLabel: '3× Digital · 15.1MP 5K Sensor',
    mountType: 'below',
    minFocusDistM: 0.9,
    maxOpticalDistanceM: 8.0,
    micPickupM: 5.5,
    micOptimalRangeM: 4.0,
    micExtendedRangeM: 5.5,
    micBeamSectorDeg: 115,
    speakerSplAt1mDb: 87,
    speakerDispersionDeg: 115,
    noiseSuppressionTech: 'Cisco BabbleLabs + Best Overview',
    chassisWidthM: 0.700,
    chassisHeightM: 0.106,
    chassisDepthM: 0.088,
    hardwareProfile: 'cisco-room-kit',
    controllerProfile: 'cisco-navigator',
    micPodProfile: 'cisco-table-mic',
    maxExpansionMics: 2,
    supportsDualDisplay: true,
    supportsCeilingMic: false,
    includesTouchController: true,
    summary: '5K UltraHD 83° HFOV × 51.5° VFOV integrated bar with 6-driver directional speaker array.',
    platforms: 'Webex · Teams · SIP · H.323',
    unitPricePkr: getMetaPrice('cisco-room-kit-pakistan', 1190000),
    image: getMetaImage('cisco-room-kit-pakistan', '/images/products/cisco-room-kit-studio.jpg'),
  },
  {
    slug: 'horion-k6a-bundle-special-offer',
    name: 'Horion 65" K6A 4K Smart Board',
    brand: 'Horion',
    mpn: 'HRN-K6A-65-BUNDLE',
    tier: 'Medium',
    formFactor: 'smart-board',
    fovDeg: 104,
    hfovDeg: 104,
    vfovDeg: 64,
    dfovDeg: 116,
    dualLens: false,
    opticalZoomLabel: '48MP Top AI Auto-Framing Camera',
    mountType: 'integrated-top',
    minFocusDistM: 0.9,
    maxOpticalDistanceM: 7.5,
    micPickupM: 8.0,
    micOptimalRangeM: 5.2,
    micExtendedRangeM: 8.0,
    micBeamSectorDeg: 120,
    speakerSplAt1mDb: 86,
    speakerDispersionDeg: 115,
    noiseSuppressionTech: '8-Mic Far-Field AEC / AGC / ANS',
    chassisWidthM: 1.488,
    chassisHeightM: 0.897,
    chassisDepthM: 0.088,
    hardwareProfile: 'horion-k6a',
    controllerProfile: 'none',
    micPodProfile: 'poly-ip-mic',
    maxExpansionMics: 1,
    supportsDualDisplay: false,
    supportsCeilingMic: false,
    includesTouchController: true,
    summary: '65" 4K touch panel with integrated top 48MP 104° AI camera, 8-mic array & 45W 2.1 audio.',
    platforms: 'Android 13 + Windows OPS · Zoom · Teams',
    unitPricePkr: getMetaPrice('horion-k6a-bundle-special-offer', 645000),
    image: getMetaImage('horion-k6a-bundle-special-offer', '/images/video-conference/boardroom-hero.webp'),
  },
  {
    slug: 'poly-studio-x72-pakistan',
    name: 'HP Poly Studio X72 Dual-4K Bar',
    brand: 'HP Poly',
    mpn: 'A4LZ8AA',
    tier: 'Large',
    formFactor: 'dual-lens-bar',
    fovDeg: 120,
    hfovDeg: 120,
    vfovDeg: 74,
    dfovDeg: 132,
    dualLens: true,
    teleHfovDeg: 70,
    teleVfovDeg: 43,
    opticalZoomLabel: 'Dual 20MP (120° Wide + 70° Tele · 7.3×)',
    mountType: 'below',
    minFocusDistM: 0.75,
    maxOpticalDistanceM: 10.5,
    micPickupM: 7.62,
    micOptimalRangeM: 5.4,
    micExtendedRangeM: 7.62,
    micBeamSectorDeg: 125,
    speakerSplAt1mDb: 90,
    speakerDispersionDeg: 120,
    noiseSuppressionTech: 'Poly DirectorAI Dual-Lens + Acoustic Fence',
    chassisWidthM: 0.840,
    chassisHeightM: 0.135,
    chassisDepthM: 0.117,
    hardwareProfile: 'poly-x72',
    controllerProfile: 'poly-tc10',
    micPodProfile: 'poly-ip-mic',
    maxExpansionMics: 3,
    supportsDualDisplay: true,
    supportsCeilingMic: true,
    includesTouchController: false,
    summary: 'Dual 20MP 120° wide + 70° telephoto lenses with two-way stereo drivers for 12–24 seats.',
    platforms: 'Native Teams · Zoom · SIP · H.323',
    unitPricePkr: getMetaPrice('poly-studio-x72-pakistan', 1165000),
    image: getMetaImage('poly-studio-x72-pakistan', '/images/products/poly-x70-studio.jpg'),
  },
  {
    slug: 'polycom-realpresence-group-500-pakistan',
    name: 'Polycom RealPresence Group 500',
    brand: 'HP Poly',
    mpn: '7200-64550-001',
    tier: 'Large',
    formFactor: 'modular-ptz',
    fovDeg: 72,
    hfovDeg: 72,
    vfovDeg: 44.5,
    dfovDeg: 80,
    dualLens: true,
    teleHfovDeg: 28,
    teleVfovDeg: 16,
    opticalZoomLabel: 'EagleEye IV 12× True Optical PTZ',
    mountType: 'shelf-ptz',
    minFocusDistM: 1.0,
    maxOpticalDistanceM: 12.5,
    micPickupM: 6.0,
    micOptimalRangeM: 4.2,
    micExtendedRangeM: 6.0,
    micBeamSectorDeg: 360,
    speakerSplAt1mDb: 86,
    speakerDispersionDeg: 110,
    noiseSuppressionTech: 'Polycom Acoustic Clarity + NoiseBlock + LPR',
    chassisWidthM: 0.288,
    chassisHeightM: 0.030,
    chassisDepthM: 0.122,
    hardwareProfile: 'poly-group500',
    controllerProfile: 'poly-tc10',
    micPodProfile: 'poly-tri-mic',
    maxExpansionMics: 4,
    supportsDualDisplay: true,
    supportsCeilingMic: true,
    includesTouchController: false,
    summary: 'Sovereign SIP/H.323 hardware codec + EagleEye IV 12× optical PTZ & 360° mic arrays.',
    platforms: 'On-Premises SIP / H.323 · AES-256',
    unitPricePkr: getMetaPrice('polycom-realpresence-group-500-pakistan', 745000),
    image: getMetaImage('polycom-realpresence-group-500-pakistan', '/images/products/polycom-group-500-eagleeye-iv.jpg'),
  },
  {
    slug: 'cisco-room-kit-plus-pakistan',
    name: 'Cisco Room Kit Plus (Quad Camera)',
    brand: 'Cisco',
    mpn: 'CS-KITPLPTZ4K-K9',
    tier: 'Large',
    formFactor: 'quad-cam-kit',
    fovDeg: 83,
    hfovDeg: 83,
    vfovDeg: 51.5,
    dfovDeg: 92,
    dualLens: true,
    teleHfovDeg: 50,
    teleVfovDeg: 30,
    opticalZoomLabel: 'Quad Camera (4× 20MP Wide + 3× Tele · 5×)',
    mountType: 'below',
    minFocusDistM: 0.9,
    maxOpticalDistanceM: 12.5,
    micPickupM: 7.5,
    micOptimalRangeM: 5.2,
    micExtendedRangeM: 7.5,
    micBeamSectorDeg: 120,
    speakerSplAt1mDb: 91,
    speakerDispersionDeg: 120,
    noiseSuppressionTech: 'Cisco SpeakerTrack + BabbleLabs AI',
    chassisWidthM: 0.950,
    chassisHeightM: 0.120,
    chassisDepthM: 0.103,
    hardwareProfile: 'cisco-quad-plus',
    controllerProfile: 'cisco-navigator',
    micPodProfile: 'cisco-table-mic',
    maxExpansionMics: 4,
    supportsDualDisplay: true,
    supportsCeilingMic: true,
    includesTouchController: true,
    summary: '950mm Quad Camera 83° wide + 50° telephoto array, 6-driver audio bar & Codec Plus.',
    platforms: 'Webex · Teams Interop · SIP/H.323',
    unitPricePkr: getMetaPrice('cisco-room-kit-plus-pakistan', 1780000),
    image: getMetaImage('cisco-room-kit-plus-pakistan', '/images/products/cisco-room-kit-eq.webp'),
  },
  {
    slug: 'poly-g7500-pakistan',
    name: 'HP Poly G7500 Modular 4K Codec',
    brand: 'HP Poly',
    mpn: '7200-87310-001',
    tier: 'Auditorium',
    formFactor: 'modular-ptz',
    fovDeg: 120,
    hfovDeg: 120,
    vfovDeg: 74,
    dfovDeg: 132,
    dualLens: true,
    teleHfovDeg: 70,
    teleVfovDeg: 43,
    opticalZoomLabel: 'Modular Studio E70 Dual-20MP / 12× PTZ',
    mountType: 'shelf-ptz',
    minFocusDistM: 0.85,
    maxOpticalDistanceM: 16.0,
    micPickupM: 8.5,
    micOptimalRangeM: 6.0,
    micExtendedRangeM: 8.5,
    micBeamSectorDeg: 125,
    speakerSplAt1mDb: 92,
    speakerDispersionDeg: 125,
    noiseSuppressionTech: 'Poly DirectorAI Multi-Cam + Dante/Biamp DSP',
    chassisWidthM: 0.349,
    chassisHeightM: 0.038,
    chassisDepthM: 0.140,
    hardwareProfile: 'poly-g7500',
    controllerProfile: 'poly-tc10',
    micPodProfile: 'poly-ip-mic',
    maxExpansionMics: 4,
    supportsDualDisplay: true,
    supportsCeilingMic: true,
    includesTouchController: false,
    summary: 'Rack-ready modular 4K codec with PoE+ IP mics, dual-lens E70 optics & Dante ceiling DSP.',
    platforms: 'Teams · Zoom · Native H.323 / SIP',
    unitPricePkr: getMetaPrice('poly-g7500-pakistan', 1420000),
    image: getMetaImage('poly-g7500-pakistan', '/images/products/poly-x70-boardroom.jpg'),
  },
  {
    slug: 'cisco-room-kit-eq-pakistan',
    name: 'Cisco Room Kit EQ + Quad Camera',
    brand: 'Cisco',
    mpn: 'CS-KIT-EQ-C-K9',
    tier: 'Auditorium',
    formFactor: 'quad-cam-kit',
    fovDeg: 83,
    hfovDeg: 83,
    vfovDeg: 51.5,
    dfovDeg: 92,
    dualLens: true,
    teleHfovDeg: 50,
    teleVfovDeg: 30,
    opticalZoomLabel: 'NVIDIA AI Quad Camera (4× 20MP · 5× Tele)',
    mountType: 'below',
    minFocusDistM: 0.9,
    maxOpticalDistanceM: 18.0,
    micPickupM: 9.0,
    micOptimalRangeM: 6.2,
    micExtendedRangeM: 9.0,
    micBeamSectorDeg: 125,
    speakerSplAt1mDb: 93,
    speakerDispersionDeg: 125,
    noiseSuppressionTech: 'Cisco Cross-View AI + AES67 / BabbleLabs',
    chassisWidthM: 0.950,
    chassisHeightM: 0.120,
    chassisDepthM: 0.103,
    hardwareProfile: 'cisco-quad-eq',
    controllerProfile: 'cisco-navigator',
    micPodProfile: 'cisco-table-mic',
    maxExpansionMics: 4,
    supportsDualDisplay: true,
    supportsCeilingMic: true,
    includesTouchController: true,
    summary: 'Flagship NVIDIA Codec EQ + 4×20MP Quad Camera supporting triple 4K, SMD walls & AES67.',
    platforms: 'Webex · Native Teams · SIP/H.323',
    unitPricePkr: getMetaPrice('cisco-room-kit-eq-pakistan', 2620000),
    image: getMetaImage('cisco-room-kit-eq-pakistan', '/images/products/cisco-room-kit-eq.webp'),
  },
];

export const ROOM_PRESETS: RoomPresetTemplate[] = [
  {
    id: 'focus',
    code: 'focus/1',
    label: 'Focus Huddle',
    capacityLabel: '2–4 Seats',
    roomWidthM: 3.4,
    roomLengthM: 3.8,
    ceilingHeightM: 2.8,
    tableShape: 'oval',
    tableLengthM: 1.5,
    tableWidthM: 1.0,
    tableOffsetFromWallM: 1.15,
    seats: 4,
    displayMode: 'single',
    displaySizeInches: 55,
    smdWidthM: 2.5,
    smdHeightM: 1.5,
    smdPitch: 'P2.5',
    endpointSlug: 'poly-studio-usb-video-bar-pakistan',
    expansionMics: 0,
    includeCeilingMic: false,
    includeTouchController: false,
    tableFinish: 'birch',
    wallStyle: 'glass-partition',
    description: 'Compact booth or 4-person huddle pod with 110° HFOV wide-angle camera optics.',
  },
  {
    id: 'small',
    code: 'smallroom/1',
    label: 'Small Room',
    capacityLabel: '4–6 Seats',
    roomWidthM: 4.2,
    roomLengthM: 4.8,
    ceilingHeightM: 2.9,
    tableShape: 'boat',
    tableLengthM: 2.2,
    tableWidthM: 1.1,
    tableOffsetFromWallM: 1.25,
    seats: 6,
    displayMode: 'single',
    displaySizeInches: 65,
    smdWidthM: 3.0,
    smdHeightM: 2.0,
    smdPitch: 'P2.5',
    endpointSlug: 'poly-studio-x32-pakistan',
    expansionMics: 0,
    includeCeilingMic: false,
    includeTouchController: true,
    tableFinish: 'oak',
    wallStyle: 'slatted-wood',
    description: 'Everyday 6-person meeting space with all-in-one appliance bar and 65" 4K display.',
  },
  {
    id: 'medium',
    code: 'mediumroom/1',
    label: 'Medium Room',
    capacityLabel: '8–12 Seats',
    roomWidthM: 5.2,
    roomLengthM: 6.4,
    ceilingHeightM: 3.0,
    tableShape: 'boat',
    tableLengthM: 3.4,
    tableWidthM: 1.35,
    tableOffsetFromWallM: 1.35,
    seats: 10,
    displayMode: 'dual',
    displaySizeInches: 75,
    smdWidthM: 3.5,
    smdHeightM: 2.0,
    smdPitch: 'P2.5',
    endpointSlug: 'poly-studio-x52-pakistan',
    expansionMics: 1,
    includeCeilingMic: false,
    includeTouchController: true,
    tableFinish: 'oak',
    wallStyle: 'slatted-wood',
    description: 'Standard 10-seat enterprise conference room with dual 75" 4K screens & DirectorAI.',
  },
  {
    id: 'large',
    code: 'largeroom/1',
    label: 'Large Boardroom',
    capacityLabel: '14–18 Seats',
    roomWidthM: 6.5,
    roomLengthM: 8.6,
    ceilingHeightM: 3.2,
    tableShape: 'boat',
    tableLengthM: 5.2,
    tableWidthM: 1.65,
    tableOffsetFromWallM: 1.5,
    seats: 16,
    displayMode: 'dual',
    displaySizeInches: 86,
    smdWidthM: 4.5,
    smdHeightM: 2.5,
    smdPitch: 'P2.5',
    endpointSlug: 'poly-studio-x72-pakistan',
    expansionMics: 2,
    includeCeilingMic: false,
    includeTouchController: true,
    tableFinish: 'walnut',
    wallStyle: 'slatted-wood',
    description: 'Dual-lens optical boardroom engineered for 16 seats with dual 86" displays.',
  },
  {
    id: 'executive',
    code: 'boardroom/1',
    label: 'U-Shape Executive',
    capacityLabel: '16–24 Seats',
    roomWidthM: 8.0,
    roomLengthM: 10.2,
    ceilingHeightM: 3.6,
    tableShape: 'u-shape',
    tableLengthM: 6.2,
    tableWidthM: 3.8,
    tableOffsetFromWallM: 1.7,
    seats: 18,
    displayMode: 'smd-wall',
    displaySizeInches: 98,
    smdWidthM: 4.5,
    smdHeightM: 2.5,
    smdPitch: 'P2.5',
    endpointSlug: 'cisco-room-kit-plus-pakistan',
    expansionMics: 3,
    includeCeilingMic: true,
    includeTouchController: true,
    tableFinish: 'walnut',
    wallStyle: 'slatted-wood',
    description: 'C-suite U-shape boardroom with seamless 4.5×2.5m P2.5 SMD wall & Quad Camera.',
  },
  {
    id: 'auditorium',
    code: 'auditorium/1',
    label: 'Auditorium / Hall',
    capacityLabel: '24–36 Seats',
    roomWidthM: 10.5,
    roomLengthM: 13.0,
    ceilingHeightM: 4.5,
    tableShape: 'classroom',
    tableLengthM: 8.0,
    tableWidthM: 5.6,
    tableOffsetFromWallM: 2.3,
    seats: 24,
    displayMode: 'smd-wall',
    displaySizeInches: 98,
    smdWidthM: 6.0,
    smdHeightM: 3.5,
    smdPitch: 'P2.9',
    endpointSlug: 'cisco-room-kit-eq-pakistan',
    expansionMics: 4,
    includeCeilingMic: true,
    includeTouchController: true,
    tableFinish: 'charcoal',
    wallStyle: 'matte-plaster',
    description: 'Divisible training hall & townhall auditorium with 6×3.5m P2.9 SMD LED wall.',
  },
];

// Reference PKR unit prices grounded to AV Live institutional estimates
export const DISPLAY_PRICES_PKR: Record<DisplaySizeInches, number> = {
  55: 235000,
  65: 345000,
  75: 560000,
  86: 840000,
  98: 1650000,
};

export const SMD_PRICE_PER_CABINET_PKR: Record<SmdPitch, number> = {
  'P2.5': 145000,
  'P2.9': 125000,
  'P3.9': 105000,
};

export const ACCESSORY_PRICES_PKR = {
  tableExpansionMic: 78000,
  ceilingBeamformingArray: 245000,
  touchController: 118000,
  dualDisplayMountKit: 85000,
  singleDisplayMountKit: 42000,
  smdProcessorAndTrussKit: 285000,
  turnkeyInstallAndCabling: 95000,
  acousticWallTreatmentPerSqM: 14500,
};

export function createInitialRoomState(presetId: RoomPresetId = 'medium'): RoomDesignerState {
  const preset = ROOM_PRESETS.find((p) => p.id === presetId) || ROOM_PRESETS[2];
  return {
    presetId: preset.id,
    roomWidthM: preset.roomWidthM,
    roomLengthM: preset.roomLengthM,
    ceilingHeightM: preset.ceilingHeightM,
    tableShape: preset.tableShape,
    tableLengthM: preset.tableLengthM,
    tableWidthM: preset.tableWidthM,
    tableOffsetFromWallM: preset.tableOffsetFromWallM,
    seats: preset.seats,
    displayMode: preset.displayMode,
    displaySizeInches: preset.displaySizeInches,
    smdWidthM: preset.smdWidthM,
    smdHeightM: preset.smdHeightM,
    smdPitch: preset.smdPitch,
    endpointSlug: preset.endpointSlug,
    expansionMics: preset.expansionMics,
    includeCeilingMic: preset.includeCeilingMic,
    includeTouchController: preset.includeTouchController,
    includeInstallationKit: true,
    includeAcousticPanels: preset.wallStyle === 'glass-partition',
    tableFinish: preset.tableFinish,
    wallStyle: preset.wallStyle,
  };
}

export function getDisplayPhysicalSizeM(
  displayMode: DisplayMode,
  displaySizeInches: DisplaySizeInches,
  smdWidthM: number,
  smdHeightM: number
): { widthM: number; heightM: number } {
  if (displayMode === 'smd-wall') {
    const cols = Math.max(2, Math.ceil(smdWidthM / 0.5));
    const rows = Math.max(2, Math.ceil(smdHeightM / 0.5));
    return {
      widthM: cols * 0.5,
      heightM: rows * 0.5,
    };
  }
  // 16:9 commercial panel physical bounds (+ slim bezel)
  const diagM = displaySizeInches * 0.0254;
  const singleW = diagM * (16 / Math.sqrt(16 * 16 + 9 * 9));
  const singleH = diagM * (9 / Math.sqrt(16 * 16 + 9 * 9));
  return {
    widthM: displayMode === 'dual' ? singleW * 2 + 0.06 : singleW,
    heightM: singleH,
  };
}

function generateSeatCoordinates(state: RoomDesignerState): { x: number; z: number; angleRad: number }[] {
  const { tableShape, tableLengthM, tableWidthM, tableOffsetFromWallM, seats } = state;
  const zStart = tableOffsetFromWallM;
  const zEnd = zStart + tableLengthM;
  const zMid = zStart + tableLengthM / 2;
  const coords: { x: number; z: number; angleRad: number }[] = [];

  if (tableShape === 'classroom') {
    const rowCount = seats >= 18 ? 3 : seats >= 8 ? 2 : 1;
    const perRow = Math.ceil(seats / rowCount);
    const rowSpacing = Math.max(1.25, tableLengthM / Math.max(rowCount, 1));
    for (let i = 0; i < seats; i++) {
      const r = Math.floor(i / perRow);
      const col = i % perRow;
      const countInThisRow = r === rowCount - 1 ? seats - r * perRow : perRow;
      const spanX = Math.max(1.4, tableWidthM - 0.5);
      const x = countInThisRow === 1 ? 0 : -spanX / 2 + (col / (countInThisRow - 1)) * spanX;
      const z = zStart + r * rowSpacing + 0.55;
      coords.push({ x, z, angleRad: Math.PI }); // facing display wall (-Z)
    }
    return coords;
  }

  if (tableShape === 'u-shape') {
    const backSeats = Math.max(2, Math.round(seats * 0.28));
    const rem = Math.max(0, seats - backSeats);
    const leftSeats = Math.ceil(rem / 2);
    const rightSeats = rem - leftSeats;

    const spanX = Math.max(1.0, tableWidthM - 1.1);
    for (let i = 0; i < backSeats; i++) {
      const x = backSeats === 1 ? 0 : -spanX / 2 + (i / (backSeats - 1)) * spanX;
      coords.push({ x, z: zEnd + 0.38, angleRad: Math.PI });
    }
    const armOffset = tableWidthM / 2 + 0.36;
    const armLen = Math.max(1.2, tableLengthM - 0.8);
    for (let i = 0; i < leftSeats; i++) {
      const z = zStart + 0.45 + ((i + 0.5) / Math.max(leftSeats, 1)) * armLen;
      coords.push({ x: -armOffset, z, angleRad: Math.PI / 2 });
    }
    for (let i = 0; i < rightSeats; i++) {
      const z = zStart + 0.45 + ((i + 0.5) / Math.max(rightSeats, 1)) * armLen;
      coords.push({ x: armOffset, z, angleRad: -Math.PI / 2 });
    }
    return coords;
  }

  if (tableShape === 'oval' && seats <= 6 && tableLengthM <= 2.2) {
    const rx = tableWidthM / 2 + 0.36;
    const rz = tableLengthM / 2 + 0.36;
    for (let i = 0; i < seats; i++) {
      const frac = seats === 1 ? 0.5 : i / (seats - 1);
      const theta = (0.22 + frac * 1.56) * Math.PI;
      const x = Math.sin(theta) * rx;
      const z = zMid - Math.cos(theta) * rz;
      const angleRad = Math.atan2(-x, zMid - z);
      coords.push({ x, z, angleRad });
    }
    return coords;
  }

  const hasFarHeadSeat = seats >= 5;
  const sideTotal = hasFarHeadSeat ? seats - 1 : seats;
  const leftCount = Math.ceil(sideTotal / 2);
  const rightCount = sideTotal - leftCount;
  const usableLen = Math.max(0.9, tableLengthM - 0.65);

  const getFlankX = (zPos: number) => {
    if (tableShape === 'boat') {
      const norm = (zPos - zMid) / Math.max(tableLengthM / 2, 0.5);
      return (tableWidthM / 2) * (1 - 0.14 * norm * norm) + 0.36;
    }
    if (tableShape === 'oval') {
      const norm = (zPos - zMid) / Math.max(tableLengthM / 2, 0.5);
      return (tableWidthM / 2) * Math.sqrt(Math.max(0.45, 1 - 0.55 * norm * norm)) + 0.36;
    }
    return tableWidthM / 2 + 0.36;
  };

  for (let i = 0; i < leftCount; i++) {
    const z = zStart + 0.32 + ((i + 0.5) / Math.max(leftCount, 1)) * usableLen;
    coords.push({ x: -getFlankX(z), z, angleRad: Math.PI / 2 });
  }
  for (let i = 0; i < rightCount; i++) {
    const z = zStart + 0.32 + ((i + 0.5) / Math.max(rightCount, 1)) * usableLen;
    coords.push({ x: getFlankX(z), z, angleRad: -Math.PI / 2 });
  }
  if (hasFarHeadSeat) {
    coords.push({ x: 0, z: zEnd + 0.38, angleRad: Math.PI });
  }

  return coords;
}

/**
 * Sabine Reverberation Time (RT60 = 0.161 * V / A) calibrated to architectural surface absorption
 */
function computeSabineRt60(state: RoomDesignerState): {
  roomVolumeM3: number;
  rt60Seconds: number;
  rt60Status: 'optimal' | 'acceptable' | 'reverberant';
  avgAbsorptionAlpha: number;
} {
  const W = state.roomWidthM;
  const L = state.roomLengthM;
  const H = state.ceilingHeightM;
  const V = W * L * H;

  const sFloor = W * L;
  const sCeil = W * L;
  const sFront = W * H;
  const sBack = W * H;
  const sLeft = L * H;
  const sRight = L * H;

  const alphaFloor = 0.28; // commercial loop-pile carpet tiles
  const alphaCeil = 0.48; // acoustic drop ceiling tile / soffit

  const alphaFront =
    state.wallStyle === 'slatted-wood' ? 0.46 : state.wallStyle === 'matte-plaster' ? 0.08 : 0.05;
  const alphaBack =
    state.wallStyle === 'slatted-wood' ? 0.16 : state.wallStyle === 'matte-plaster' ? 0.07 : 0.05;
  const alphaLeftBase =
    state.wallStyle === 'slatted-wood' ? 0.24 : state.wallStyle === 'matte-plaster' ? 0.08 : 0.05;
  const alphaRight = 0.04; // full glazed glass partition

  // Optional NRC 0.85 acoustic wall panels applied across 38% of left + rear wall area
  const panelArea = state.includeAcousticPanels ? (sLeft + sBack) * 0.38 : 0;
  const panelAddedSabins = panelArea * (0.85 - alphaLeftBase);

  // Furniture + seated occupant absorption (Sabins in m^2)
  const occupantSabins = state.seats * 0.38;
  const tableSabins = state.tableLengthM * state.tableWidthM * 0.12;

  const totalSurfaceArea = sFloor + sCeil + sFront + sBack + sLeft + sRight;
  const totalSabins =
    sFloor * alphaFloor +
    sCeil * alphaCeil +
    sFront * alphaFront +
    sBack * alphaBack +
    sLeft * alphaLeftBase +
    sRight * alphaRight +
    panelAddedSabins +
    occupantSabins +
    tableSabins;

  const avgAbsorptionAlpha = Math.min(0.85, totalSabins / Math.max(1, totalSurfaceArea));
  const rawRt60 = (0.161 * V) / Math.max(2.5, totalSabins);
  const rt60Seconds = Number(Math.max(0.22, Math.min(1.45, rawRt60)).toFixed(2));
  const rt60Status: 'optimal' | 'acceptable' | 'reverberant' =
    rt60Seconds <= 0.52 ? 'optimal' : rt60Seconds <= 0.7 ? 'acceptable' : 'reverberant';

  return {
    roomVolumeM3: Number(V.toFixed(1)),
    rt60Seconds,
    rt60Status,
    avgAbsorptionAlpha: Number(avgAbsorptionAlpha.toFixed(2)),
  };
}

export function computeRoomEngineering(state: RoomDesignerState): RoomEngineeringReport {
  const endpoint =
    ROOM_ENDPOINTS.find((e) => e.slug === state.endpointSlug) || ROOM_ENDPOINTS[3];

  const { widthM: displayWidthM, heightM: displayHeightM } = getDisplayPhysicalSizeM(
    state.displayMode,
    state.displaySizeInches,
    state.smdWidthM,
    state.smdHeightM
  );
  const displayCenterY =
    state.displayMode === 'smd-wall'
      ? Math.max(0.9 + displayHeightM / 2, Math.min(state.ceilingHeightM - displayHeightM / 2 - 0.15, 2.0))
      : 1.48;

  // True physical camera lens position & gentle pitch angle toward seated head height (1.15m)
  const cameraMountZ = 0.16;
  const cameraMountY =
    endpoint.mountType === 'integrated-top'
      ? Number((displayCenterY + displayHeightM / 2 + 0.045).toFixed(2))
      : endpoint.mountType === 'above'
      ? Number((displayCenterY + displayHeightM / 2 + 0.08).toFixed(2))
      : Number(Math.max(0.88, displayCenterY - displayHeightM / 2 - 0.095).toFixed(2));

  const midTableZ = Math.max(1.4, state.tableOffsetFromWallM + state.tableLengthM * 0.5);
  const seatedHeadY = 1.15;
  const naturalTiltDeg =
    (Math.atan2(seatedHeadY - cameraMountY, Math.max(1.2, midTableZ - cameraMountZ)) * 180) / Math.PI;
  const cameraTiltDeg = Number(Math.max(-14, Math.min(8, naturalTiltDeg)).toFixed(1));

  // Sabine RT60 room acoustics
  const { roomVolumeM3, rt60Seconds, rt60Status, avgAbsorptionAlpha } = computeSabineRt60(state);
  const reverbSnrPenaltyDb = Math.max(0, (rt60Seconds - 0.5) * 14);

  // Mic nodes (main bar + optional expansion table pods + optional ceiling beamforming tile)
  const micNodes: MicNode[] = [
    {
      id: 'bar-main',
      label: `${endpoint.name} Built-in Array`,
      type: 'bar',
      x: 0,
      z: cameraMountZ,
      mountHeightM: cameraMountY,
      radiusM: endpoint.micExtendedRangeM,
      optimalRadiusM: endpoint.micOptimalRangeM,
      extendedRadiusM: endpoint.micExtendedRangeM,
      beamSectorDeg: endpoint.micBeamSectorDeg,
    },
  ];

  const activePods = Math.min(state.expansionMics, endpoint.maxExpansionMics);
  if (activePods > 0) {
    const tStart = state.tableOffsetFromWallM + 0.7;
    const tEnd = state.tableOffsetFromWallM + state.tableLengthM - 0.55;
    for (let i = 0; i < activePods; i++) {
      const frac = activePods === 1 ? 0.62 : (i + 0.5) / activePods;
      const podZ = tStart + frac * Math.max(0.8, tEnd - tStart);
      micNodes.push({
        id: `pod-${i + 1}`,
        label: `Table Expansion Mic #${i + 1}`,
        type: 'table-pod',
        x: 0,
        z: podZ,
        mountHeightM: 0.78,
        radiusM: 3.1,
        optimalRadiusM: 2.15,
        extendedRadiusM: 3.1,
        beamSectorDeg: 360,
      });
    }
  }

  if (state.includeCeilingMic && endpoint.supportsCeilingMic) {
    const centerZ = state.tableOffsetFromWallM + state.tableLengthM * 0.55;
    const tileY = Math.min(state.ceilingHeightM - 0.14, 3.05);
    // Higher ceiling slightly reduces horizontal pickup radius due to vertical distance
    const heightDrop = Math.max(0, tileY - 2.6) * 0.55;
    const ceilOpt = Math.max(2.6, Number((3.9 - heightDrop).toFixed(2)));
    const ceilExt = Math.max(3.6, Number((5.2 - heightDrop).toFixed(2)));
    micNodes.push({
      id: 'ceiling-array-1',
      label: 'Ceiling Beamforming Mic Tile',
      type: 'ceiling-array',
      x: 0,
      z: centerZ,
      mountHeightM: tileY,
      radiusM: ceilExt,
      optimalRadiusM: ceilOpt,
      extendedRadiusM: ceilExt,
      beamSectorDeg: 360,
    });
  }

  // Evaluate each seat against true 3D camera frustum + inverse-square dB mic SNR + speaker SPL
  const halfHfovDeg = endpoint.hfovDeg / 2;
  const halfVfovDeg = endpoint.vfovDeg / 2;
  const rawSeats = generateSeatCoordinates(state);
  let nearestSeatDistM = Infinity;
  let furthestSeatDistM = 0;
  let minSeatSnrDb = Infinity;
  let snrSum = 0;
  let furthestSeatSplDb = 95;

  const seatPoints: SeatPoint[] = rawSeats.map((pt, idx) => {
    const dz = Math.max(0.2, pt.z - cameraMountZ);
    const dx = Math.abs(pt.x);
    const dy = seatedHeadY - cameraMountY;
    const dist = Math.hypot(dx, dz);
    const hAngleDeg = (Math.atan2(dx, dz) * 180) / Math.PI;
    const rawVertDeg = (Math.atan2(dy, dz) * 180) / Math.PI;
    const relVertDeg = rawVertDeg - cameraTiltDeg;

    const inHorizontalFov = hAngleDeg <= halfHfovDeg;
    const inVerticalFov = Math.abs(relVertDeg) <= halfVfovDeg;
    const nearWallBlindSpot = !inVerticalFov && dz < 1.85;
    const inCameraFov = inHorizontalFov && inVerticalFov;
    const inOptimalRange = dist >= endpoint.minFocusDistM && dist <= endpoint.maxOpticalDistanceM;
    const inTelephotoZone =
      Boolean(endpoint.dualLens && endpoint.teleHfovDeg) &&
      hAngleDeg <= (endpoint.teleHfovDeg || 50) / 2 &&
      dz >= 2.4 &&
      dist <= endpoint.maxOpticalDistanceM;

    // Evaluate SNR across all active microphone nodes (pick strongest capture source)
    let bestSnrDb = -10;
    let bestSource: 'bar' | 'table-pod' | 'ceiling-array' = 'bar';
    let bestMicDist = dist;

    micNodes.forEach((mn) => {
      const mDx = pt.x - mn.x;
      const mDz = pt.z - mn.z;
      const mDy = seatedHeadY - mn.mountHeightM;
      const horizDist = Math.hypot(mDx, mDz);
      const dist3d = Math.hypot(mDx, mDy, mDz);

      // Calibrated acoustic SNR model anchored to each mic's optimal (18 dB) & extended (12 dB) radius
      let dirPenaltyDb = 0;
      if (mn.type === 'bar' && mn.beamSectorDeg < 350) {
        const barOffAxis = (Math.atan2(Math.abs(mDx), Math.max(0.15, mDz)) * 180) / Math.PI;
        const halfSector = mn.beamSectorDeg / 2;
        if (barOffAxis > halfSector) {
          dirPenaltyDb = Math.min(12, (barOffAxis - halfSector) * 0.45);
        }
      }

      // Speech SPL falls 6 dB per doubling of distance; normalize so dist = optimalRadiusM gives ~18 dB SNR in optimal room
      const effectiveRefRadius = Math.max(1.2, mn.optimalRadiusM);
      const effectiveDist = mn.type === 'ceiling-array' ? Math.max(1.0, dist3d * 0.88) : Math.max(0.65, horizDist);
      const snrDb = 18.4 - 20 * Math.log10(effectiveDist / effectiveRefRadius) - dirPenaltyDb - reverbSnrPenaltyDb;

      if (snrDb > bestSnrDb) {
        bestSnrDb = snrDb;
        bestSource = mn.type;
        bestMicDist = dist3d;
      }
    });

    const snrMarginDb = Number(Math.max(0, Math.min(34, bestSnrDb)).toFixed(1));
    const micGainTier: 'optimal' | 'usable' | 'weak' =
      snrMarginDb >= 17.5 ? 'optimal' : snrMarginDb >= 12.0 ? 'usable' : 'weak';
    const inMicPickup = micGainTier !== 'weak';

    // Loudspeaker SPL at seat (direct inverse-square + subtle room reverberant field)
    const offAxisSpkPenalty =
      hAngleDeg > endpoint.speakerDispersionDeg / 2
        ? Math.min(7, (hAngleDeg - endpoint.speakerDispersionDeg / 2) * 0.25)
        : 0;
    const directSpl = endpoint.speakerSplAt1mDb - 20 * Math.log10(Math.max(1, dist)) - offAxisSpkPenalty;
    const reverbSupportSpl = endpoint.speakerSplAt1mDb - 17.5 + (rt60Seconds - 0.45) * 4;
    const combinedSpl = 10 * Math.log10(Math.pow(10, directSpl / 10) + Math.pow(10, reverbSupportSpl / 10));
    const playbackSplDb = Number(Math.max(58, Math.min(92, combinedSpl)).toFixed(1));

    nearestSeatDistM = Math.min(nearestSeatDistM, dist);
    if (dist > furthestSeatDistM) {
      furthestSeatDistM = dist;
      furthestSeatSplDb = playbackSplDb;
    }
    minSeatSnrDb = Math.min(minSeatSnrDb, snrMarginDb);
    snrSum += snrMarginDb;

    let status: 'optimal' | 'edge' | 'out' = 'optimal';
    if (!inCameraFov || micGainTier === 'weak') {
      status = !inCameraFov ? 'out' : 'edge';
    } else if (micGainTier === 'usable' || !inOptimalRange) {
      status = 'edge';
    }

    return {
      index: idx + 1,
      x: pt.x,
      z: pt.z,
      angleRad: pt.angleRad,
      distanceFromCamM: Number(dist.toFixed(2)),
      angleFromCamDeg: Number(hAngleDeg.toFixed(1)),
      verticalAngleDeg: Number(relVertDeg.toFixed(1)),
      inHorizontalFov,
      inVerticalFov,
      inCameraFov,
      inTelephotoZone,
      nearWallBlindSpot,
      inOptimalRange,
      inMicPickup,
      snrMarginDb,
      micGainTier,
      capturedBy: bestSource,
      nearestMicDistM: Number(bestMicDist.toFixed(2)),
      playbackSplDb,
      status,
    };
  });

  if (!Number.isFinite(nearestSeatDistM)) nearestSeatDistM = 1.5;
  if (!Number.isFinite(minSeatSnrDb)) minSeatSnrDb = 18;

  const seatsInFovCount = seatPoints.filter((s) => s.inCameraFov).length;
  const seatsInMicCount = seatPoints.filter((s) => s.inMicPickup).length;
  const optimalMicSeatsCount = seatPoints.filter((s) => s.micGainTier === 'optimal').length;
  const usableMicSeatsCount = seatPoints.filter((s) => s.micGainTier === 'usable').length;
  const weakMicSeatsCount = seatPoints.filter((s) => s.micGainTier === 'weak').length;
  const nearWallBlindCount = seatPoints.filter((s) => s.nearWallBlindSpot).length;
  const telephotoSeatsCount = seatPoints.filter((s) => s.inTelephotoZone).length;

  const fovCoveragePct = seatPoints.length ? Math.round((seatsInFovCount / seatPoints.length) * 100) : 100;
  const micCoveragePct = seatPoints.length ? Math.round((seatsInMicCount / seatPoints.length) * 100) : 100;
  const avgSeatSnrDb = seatPoints.length ? Number((snrSum / seatPoints.length).toFixed(1)) : 20;

  // AVIXA DISCAS / 4-6-8 Rule
  const minViewingDistM = Math.max(1.2, Number((displayHeightM * 1.5).toFixed(2)));
  const maxViewingDistM = Number((displayHeightM * 6.0).toFixed(2));
  const displaySizingStatus: RoomEngineeringReport['displaySizingStatus'] =
    furthestSeatDistM > maxViewingDistM + 0.3
      ? 'undersized'
      : nearestSeatDistM < minViewingDistM - 0.2
      ? 'oversized'
      : 'pass';

  // Walkways & clearances
  const frontClearanceM = Number(state.tableOffsetFromWallM.toFixed(2));
  const rearClearanceM = Number(
    (state.roomLengthM - (state.tableOffsetFromWallM + state.tableLengthM + 0.55)).toFixed(2)
  );
  const sideClearanceM = Number(((state.roomWidthM - (state.tableWidthM + 1.1)) / 2).toFixed(2));
  const walkwayStatus: 'pass' | 'tight' =
    frontClearanceM >= 0.9 && rearClearanceM >= 0.7 && sideClearanceM >= 0.6 ? 'pass' : 'tight';

  const cameraFovStatus: RoomEngineeringReport['cameraFovStatus'] =
    fovCoveragePct === 100 && furthestSeatDistM <= endpoint.maxOpticalDistanceM
      ? 'pass'
      : fovCoveragePct >= 80
      ? 'partial'
      : 'warning';

  const micCoverageStatus: RoomEngineeringReport['micCoverageStatus'] =
    weakMicSeatsCount === 0 && minSeatSnrDb >= 15
      ? 'pass'
      : micCoveragePct >= 75
      ? 'partial'
      : 'warning';

  const splStatus: RoomEngineeringReport['splStatus'] =
    furthestSeatSplDb >= 71.5 ? 'pass' : furthestSeatSplDb >= 67 ? 'marginal' : 'low';

  // Recommended expansion pods based on furthest seat vs bar mic pickup
  const recommendedExpansionMics =
    weakMicSeatsCount === 0 && furthestSeatDistM <= endpoint.micOptimalRangeM + 0.9
      ? 0
      : Math.min(
          endpoint.maxExpansionMics,
          Math.max(
            weakMicSeatsCount > 0 ? Math.min(endpoint.maxExpansionMics, activePods + 1) : 0,
            Math.ceil((furthestSeatDistM - endpoint.micOptimalRangeM) / 2.1)
          )
        );

  let acousticRecommendation = 'Broadcast-clear acoustic profile: SNR ≥ 18 dB and RT60 within AVIXA executive target.';
  if (rt60Status === 'reverberant' && !state.includeAcousticPanels) {
    acousticRecommendation = `High room echo (RT60 ${rt60Seconds}s). Enable NRC 0.85 Acoustic Wall Panels to reduce reflections below 0.55s.`;
  } else if (weakMicSeatsCount > 0 && activePods < endpoint.maxExpansionMics) {
    acousticRecommendation = `${weakMicSeatsCount} back-row seat(s) below 12 dB SNR. Add ${Math.max(
      1,
      recommendedExpansionMics - activePods
    )} expansion table mic pod(s) or a ceiling array.`;
  } else if (nearWallBlindCount > 0) {
    acousticRecommendation = `${nearWallBlindCount} front seat(s) sit inside the near-wall vertical camera blind spot. Increase table offset by 0.3–0.5m.`;
  } else if (splStatus === 'low') {
    acousticRecommendation = `Far-seat playback drops to ${furthestSeatSplDb} dB SPL. Consider external ceiling reinforcement speakers or a dual-driver bar.`;
  }

  // Readiness Score (weighted optical + acoustic + sightline + ergonomics)
  const rt60Bonus = rt60Status === 'optimal' ? 12 : rt60Status === 'acceptable' ? 7 : 2;
  const score = Math.min(
    100,
    Math.round(
      fovCoveragePct * 0.3 +
        micCoveragePct * 0.3 +
        rt60Bonus +
        (displaySizingStatus === 'pass' ? 18 : 9) +
        (walkwayStatus === 'pass' ? 10 : 4)
    )
  );

  // SMD LED Cabinet Math (strictly 500x500mm block rules)
  const smdCols = Math.max(2, Math.ceil(state.smdWidthM / 0.5));
  const smdRows = Math.max(2, Math.ceil(state.smdHeightM / 0.5));
  const totalCabinets = smdCols * smdRows;
  const pxPerBlock = state.smdPitch === 'P2.5' ? 200 : state.smdPitch === 'P2.9' ? 172 : 128;
  const pricePerCab = SMD_PRICE_PER_CABINET_PKR[state.smdPitch];

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const div = gcd(smdCols, smdRows);

  const smdStats = {
    cols: smdCols,
    rows: smdRows,
    totalCabinets,
    weightKg: totalCabinets * 7.5,
    nativeResX: smdCols * pxPerBlock,
    nativeResY: smdRows * pxPerBlock,
    pricePerCabinetPkr: pricePerCab,
    powerPeakWatts: totalCabinets * 145,
    aspectRatioLabel: `${smdCols / div}:${smdRows / div}`,
  };

  // Build itemized Bill of Materials
  const bomItems: BomLineItem[] = [
    {
      id: `endpoint-${endpoint.slug}`,
      slug: endpoint.slug,
      href: getProductHref({ slug: endpoint.slug }, endpoint.slug),
      name: endpoint.name,
      brand: endpoint.brand,
      mpn: endpoint.mpn,
      category: 'Codec & Camera',
      qty: 1,
      unitPricePkr: endpoint.unitPricePkr,
      lineTotalPkr: endpoint.unitPricePkr,
    },
  ];

  if (state.displayMode === 'smd-wall') {
    const wallPrice = totalCabinets * pricePerCab;
    bomItems.push({
      id: `smd-wall-${state.smdPitch}-${smdCols}x${smdRows}`,
      name: `${smdCols * 0.5}m × ${smdRows * 0.5}m Seamless ${state.smdPitch} SMD LED Wall (${totalCabinets} × 500×500mm Cabinets)`,
      brand: 'AV Live SMD',
      mpn: `AVL-${state.smdPitch}-${smdCols}X${smdRows}`,
      category: 'Display System',
      qty: totalCabinets,
      unitPricePkr: pricePerCab,
      lineTotalPkr: wallPrice,
    });
    bomItems.push({
      id: 'smd-novastar-processor',
      name: 'NovaStar 4K Sending Controller + Precision Steel Wall Frame',
      brand: 'NovaStar / AV Live',
      mpn: 'NV-4K-TRUSS',
      category: 'Engineering & Mounts',
      qty: 1,
      unitPricePkr: ACCESSORY_PRICES_PKR.smdProcessorAndTrussKit,
      lineTotalPkr: ACCESSORY_PRICES_PKR.smdProcessorAndTrussKit,
    });
  } else if (endpoint.formFactor !== 'smart-board' || state.displayMode === 'dual') {
    const qtyDisplays = state.displayMode === 'dual' ? 2 : 1;
    const panelUnit = DISPLAY_PRICES_PKR[state.displaySizeInches];
    bomItems.push({
      id: `commercial-display-${state.displaySizeInches}`,
      name: `${state.displaySizeInches}" Commercial 4K UHD Non-Glare Display`,
      brand: 'Commercial 4K',
      mpn: `AV-DISP-${state.displaySizeInches}UHD`,
      category: 'Display System',
      qty: qtyDisplays,
      unitPricePkr: panelUnit,
      lineTotalPkr: panelUnit * qtyDisplays,
    });

    const mountCost =
      qtyDisplays === 2
        ? ACCESSORY_PRICES_PKR.dualDisplayMountKit
        : ACCESSORY_PRICES_PKR.singleDisplayMountKit;
    bomItems.push({
      id: `display-mount-${qtyDisplays}`,
      name:
        qtyDisplays === 2
          ? 'Dual-Screen Heavy Duty Cantilever Wall Mount & Camera Shelf'
          : 'Heavy-Duty Tilt Wall Mount & Bar Bracket',
      brand: 'AV Live Hardware',
      mpn: qtyDisplays === 2 ? 'AVL-MNT-DUAL' : 'AVL-MNT-SINGLE',
      category: 'Engineering & Mounts',
      qty: 1,
      unitPricePkr: mountCost,
      lineTotalPkr: mountCost,
    });
  }

  if (activePods > 0) {
    bomItems.push({
      id: 'expansion-table-mics',
      name: `${endpoint.brand} Digital Expansion Table Microphone Pod`,
      brand: endpoint.brand,
      mpn: `${endpoint.brand.toUpperCase().replace(/\s+/g, '')}-MIC-POD`,
      category: 'Microphones & Control',
      qty: activePods,
      unitPricePkr: ACCESSORY_PRICES_PKR.tableExpansionMic,
      lineTotalPkr: ACCESSORY_PRICES_PKR.tableExpansionMic * activePods,
    });
  }

  if (state.includeCeilingMic && endpoint.supportsCeilingMic) {
    bomItems.push({
      id: 'ceiling-beamforming-mic',
      name: 'Dante PoE+ Ceiling Beamforming Microphone Array Tile',
      brand: 'Shure / Poly',
      mpn: 'CEIL-MXA-ARRAY',
      category: 'Microphones & Control',
      qty: 1,
      unitPricePkr: ACCESSORY_PRICES_PKR.ceilingBeamformingArray,
      lineTotalPkr: ACCESSORY_PRICES_PKR.ceilingBeamformingArray,
    });
  }

  if (state.includeTouchController && !endpoint.includesTouchController) {
    bomItems.push({
      id: 'tabletop-touch-controller',
      name:
        endpoint.brand === 'Logitech'
          ? 'Logitech Tap IP PoE Meeting Controller'
          : 'Poly TC10 10.1" PoE Tabletop Touch Console',
      brand: endpoint.brand,
      mpn: endpoint.brand === 'Logitech' ? '952-000088' : '2200-37760-001',
      category: 'Microphones & Control',
      qty: 1,
      unitPricePkr: ACCESSORY_PRICES_PKR.touchController,
      lineTotalPkr: ACCESSORY_PRICES_PKR.touchController,
    });
  }

  if (state.includeAcousticPanels) {
    const acousticSqM = Math.max(4, Math.round(state.roomLengthM * 0.9));
    bomItems.push({
      id: 'acoustic-wall-treatment',
      name: `NRC 0.85 Architectural Acoustic Slatted Panels (${acousticSqM} m²)`,
      brand: 'AV Live Acoustics',
      mpn: 'AVL-ACOUSTIC-SLAT',
      category: 'Engineering & Mounts',
      qty: acousticSqM,
      unitPricePkr: ACCESSORY_PRICES_PKR.acousticWallTreatmentPerSqM,
      lineTotalPkr: ACCESSORY_PRICES_PKR.acousticWallTreatmentPerSqM * acousticSqM,
    });
  }

  if (state.includeInstallationKit) {
    bomItems.push({
      id: 'turnkey-integration-cabling',
      name: 'Concealed Cat6A/HDMI-2.1 Cabling, Floor Box & Certified Commissioning',
      brand: 'AV Live Engineering',
      mpn: 'AVL-TURNKEY-SLA',
      category: 'Engineering & Mounts',
      qty: 1,
      unitPricePkr: ACCESSORY_PRICES_PKR.turnkeyInstallAndCabling,
      lineTotalPkr: ACCESSORY_PRICES_PKR.turnkeyInstallAndCabling,
    });
  }

  const totalPkr = bomItems.reduce((sum, item) => sum + item.lineTotalPkr, 0);

  return {
    areaSqM: Number((state.roomWidthM * state.roomLengthM).toFixed(1)),
    areaSqFt: Math.round(state.roomWidthM * state.roomLengthM * 10.7639),
    roomVolumeM3,
    displayWidthM: Number(displayWidthM.toFixed(2)),
    displayHeightM: Number(displayHeightM.toFixed(2)),
    displayCenterY,
    cameraMountY,
    cameraMountZ,
    cameraTiltDeg,
    minViewingDistM,
    maxViewingDistM,
    furthestSeatDistM: Number(furthestSeatDistM.toFixed(2)),
    nearestSeatDistM: Number(nearestSeatDistM.toFixed(2)),
    frontClearanceM,
    rearClearanceM,
    sideClearanceM,
    walkwayStatus,
    cameraFovStatus,
    micCoverageStatus,
    displaySizingStatus,
    seatsInFovCount,
    seatsInMicCount,
    optimalMicSeatsCount,
    usableMicSeatsCount,
    weakMicSeatsCount,
    nearWallBlindCount,
    telephotoSeatsCount,
    fovCoveragePct,
    micCoveragePct,
    rt60Seconds,
    rt60Status,
    avgAbsorptionAlpha,
    minSeatSnrDb: Number(minSeatSnrDb.toFixed(1)),
    avgSeatSnrDb,
    furthestSeatSplDb: Number(furthestSeatSplDb.toFixed(1)),
    splStatus,
    acousticRecommendation,
    readinessScore: score,
    recommendedExpansionMics,
    seatPoints,
    micNodes,
    smdStats,
    bomItems,
    totalPkr,
  };
}

export function formatDim(meters: number, unit: MeasurementUnit): string {
  if (unit === 'ft') {
    const totalInches = Math.round(meters * 39.3701);
    const ft = Math.floor(totalInches / 12);
    const inch = totalInches % 12;
    return `${ft}' ${inch}"`;
  }
  return `${meters.toFixed(1)} m`;
}
