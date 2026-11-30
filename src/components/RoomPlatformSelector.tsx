import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Box, CheckCircle2, Layers } from 'lucide-react';
import {
  PlatformKey,
  ROOM_SELECTOR_CATALOG,
  RoomTierKey,
} from '../lib/oem-specs-catalog';
import { useCurrency } from '../contexts/CurrencyContext';

interface RoomPlatformSelectorProps {
  brandFilter?: 'HP Poly' | 'Cisco' | 'Logitech' | 'Horion';
  defaultPlatform?: PlatformKey | 'all';
  defaultRoomTier?: RoomTierKey;
  heading?: string;
  subheading?: string;
}

const ROOM_TIERS: { key: RoomTierKey; label: string; sizeHint: string }[] = [
  { key: 'huddle', label: 'Huddle Room', sizeHint: '2–6 People' },
  { key: 'medium', label: 'Medium Room', sizeHint: '6–14 People' },
  { key: 'boardroom', label: 'Executive Boardroom', sizeHint: '12–24 People' },
  { key: 'auditorium', label: 'Auditorium & Hall', sizeHint: '30–200+ People' },
  { key: 'desk', label: 'Executive Desk', sizeHint: '1–2 People' },
];

const PLATFORMS: { key: PlatformKey | 'all'; label: string }[] = [
  { key: 'all', label: 'All Platforms' },
  { key: 'teams', label: 'Microsoft Teams' },
  { key: 'zoom', label: 'Zoom Rooms' },
  { key: 'webex', label: 'Cisco Webex' },
  { key: 'byod', label: 'USB-C BYOD' },
];

export const RoomPlatformSelector: React.FC<RoomPlatformSelectorProps> = ({
  brandFilter,
  defaultPlatform = 'all',
  defaultRoomTier = 'medium',
  heading = 'Match Your Room Size & Platform to Certified Hardware',
  subheading = 'Select your room geometry and meeting platform to compare verified systems, optical specs, and realistic PKR budgets.',
}) => {
  const [selectedRoom, setSelectedRoom] = useState<RoomTierKey>(defaultRoomTier);
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformKey | 'all'>(defaultPlatform);
  const { formatPrice } = useCurrency();

  const availableRooms = useMemo(() => {
    if (!brandFilter) return ROOM_TIERS;
    const tiers = new Set(
      ROOM_SELECTOR_CATALOG.filter((item) => item.brand === brandFilter).map((item) => item.roomTier)
    );
    return ROOM_TIERS.filter((t) => tiers.has(t.key));
  }, [brandFilter]);

  const effectiveRoom = useMemo(() => {
    if (availableRooms.some((r) => r.key === selectedRoom)) return selectedRoom;
    return availableRooms[0]?.key || 'medium';
  }, [availableRooms, selectedRoom]);

  const matchedSystems = useMemo(() => {
    return ROOM_SELECTOR_CATALOG.filter((item) => {
      if (brandFilter && item.brand !== brandFilter) return false;
      if (item.roomTier !== effectiveRoom) return false;
      if (selectedPlatform !== 'all' && !item.platforms.includes(selectedPlatform)) return false;
      return true;
    });
  }, [brandFilter, effectiveRoom, selectedPlatform]);

  return (
    <section
      aria-label="Interactive Room Size and Platform Hardware Selector"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-8"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#007799]">
            Guided System Engineering · Space → Platform → Certified Kit
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#1A2B4C] sm:text-3xl">
            {heading}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{subheading}</p>
        </div>
        <Link
          to="/room-designer"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#1A2B4C] transition-colors hover:border-[#00B4D8] hover:bg-white"
        >
          <Box className="h-4 w-4 text-[#007799]" />
          <span>Open 3D Room Designer</span>
        </Link>
      </div>

      {/* Step 1 & Step 2 Controls */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold text-slate-500">
            1. Select Room Geometry
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            {availableRooms.map((tier) => {
              const active = effectiveRoom === tier.key;
              return (
                <button
                  key={tier.key}
                  type="button"
                  onClick={() => setSelectedRoom(tier.key)}
                  className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#1A2B4C] bg-[#1A2B4C] text-white'
                      : 'border-slate-200 bg-[#F8FAFC] text-[#1A2B4C] hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <span className="block text-xs font-semibold sm:text-sm">{tier.label}</span>
                  <span
                    className={`mt-0.5 block font-mono text-xs tabular-nums ${
                      active ? 'text-cyan-200' : 'text-slate-500'
                    }`}
                  >
                    {tier.sizeHint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <p className="text-xs font-semibold text-slate-500">
            2. Filter by Meeting Platform
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {PLATFORMS.map((plat) => {
              const active = selectedPlatform === plat.key;
              return (
                <button
                  key={plat.key}
                  type="button"
                  onClick={() => setSelectedPlatform(plat.key)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? 'border-[#00B4D8] bg-[#00B4D8] text-[#0F172A]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {plat.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Step 3 Results */}
      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            3. Verified Certified Hardware ({matchedSystems.length} matching{' '}
            {matchedSystems.length === 1 ? 'model' : 'models'})
          </span>
          <span className="hidden sm:inline">
            Ex-GST hardware benchmarks · Official warranty &amp; FBR invoicing
          </span>
        </div>

        {matchedSystems.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-6 text-center text-sm text-slate-600">
            No {brandFilter ? `${brandFilter} ` : ''}hardware matches that exact platform filter for this room tier. Try selecting <strong>All Platforms</strong> or a neighboring room tier.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {matchedSystems.map((item) => (
              <div
                key={item.slug}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-[#F8FAFC] p-5 transition-colors hover:border-[#00B4D8] hover:bg-white"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-[#007799]">
                      {item.brand} · {item.seating}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-semibold text-[#1A2B4C]">
                    <Link to={`/product/${item.slug}`} className="hover:text-[#007799]">
                      {item.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    {item.architectureBadge}
                  </p>

                  <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-xs text-slate-700">
                    <p className="flex items-center gap-2">
                      <Layers className="h-3.5 w-3.5 shrink-0 text-[#007799]" />
                      <span>{item.opticsSummary}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#007799]" />
                      <span>Mic Range: {item.micRange}</span>
                    </p>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    {item.annualLicenseNote}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
                  <div>
                    <span className="block text-xs text-slate-500">Reference Price</span>
                    <span className="font-mono text-base font-bold tabular-nums text-[#1A2B4C]">
                      {formatPrice(item.pricePkr)}
                    </span>
                  </div>
                  <Link
                    to={`/product/${item.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A2B4C] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#007799]"
                  >
                    <span>Full Specs</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default RoomPlatformSelector;
