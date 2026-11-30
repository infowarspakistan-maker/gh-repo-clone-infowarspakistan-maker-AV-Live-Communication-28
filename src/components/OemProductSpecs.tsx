import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Cpu,
  HardDrive,
  Package,
  Cloud,
  ArrowRight,
  AlertCircle,
  Maximize2,
  Mic,
  Monitor,
  Users,
} from 'lucide-react';
import { OemSpecProfile } from '../lib/oem-specs-catalog';

interface OemProductSpecsProps {
  profile: OemSpecProfile;
  productName: string;
}

type SpecTab = 'optics' | 'io' | 'box' | 'cloud';

export const OemProductSpecs: React.FC<OemProductSpecsProps> = ({ profile, productName }) => {
  const [activeTab, setActiveTab] = useState<SpecTab>('optics');

  return (
    <section
      aria-label={`${productName} OEM Engineering Specifications`}
      className="mt-10 border-t border-slate-200 pt-10"
    >
      {/* Header & Architecture Summary */}
      <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-[#007799]">
            {profile.brand} · {profile.modelFamily}
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#1A2B4C] sm:text-3xl">
            Engineering Specifications &amp; Room-Fit Guide
          </h2>
        </div>
        <p className="text-sm text-slate-600">
          {profile.architecture.deploymentMode}
        </p>
      </div>

      {/* 1. Room-Fit & Certification Strip */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-[#F8FAFC] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Users className="h-4 w-4 text-[#007799]" />
            <span>Room Capacity</span>
          </div>
          <p className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#1A2B4C]">
            {profile.roomFit.seating}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">{profile.roomFit.tierLabel}</p>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Maximize2 className="h-4 w-4 text-[#007799]" />
            <span>Recommended Dimensions</span>
          </div>
          <p className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#1A2B4C]">
            {profile.roomFit.dimensionsFt}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">{profile.roomFit.tableShape}</p>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Mic className="h-4 w-4 text-[#007799]" />
            <span>Voice Pickup Range</span>
          </div>
          <p className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#1A2B4C]">
            {profile.roomFit.micThrowMeters}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Calibrated for glass &amp; boardrooms</p>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Monitor className="h-4 w-4 text-[#007799]" />
            <span>Display Architecture</span>
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[#1A2B4C]">
            {profile.roomFit.displaySupport}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {profile.architecture.certifiedPlatforms.join(' · ')}
          </p>
        </div>
      </div>

      {/* 2. Honest Engineer Decision Guidance (Best When vs. Avoid When) */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1A2B4C]">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>When this system is the right fit</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {profile.architecture.bestWhen}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1A2B4C]">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <span>When to step up or choose another model</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {profile.architecture.avoidWhen}
          </p>
        </div>
      </div>

      {/* 3. Segmented Engineering Tabs */}
      <div className="mt-8 rounded-lg border border-slate-200 bg-white">
        <div
          role="tablist"
          aria-label="OEM technical specification sections"
          className="flex flex-wrap border-b border-slate-200 bg-[#F8FAFC] px-2 pt-2"
        >
          {(
            [
              { id: 'optics', label: 'Optics, Audio & AI Suite', icon: Cpu },
              { id: 'io', label: 'Rear I/O & Connectivity', icon: HardDrive },
              { id: 'box', label: "What's in the Box", icon: Package },
              { id: 'cloud', label: 'IT Cloud Management & SLA', icon: Cloud },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-[#00B4D8] bg-white text-[#1A2B4C]'
                    : 'border-transparent text-slate-600 hover:text-[#1A2B4C]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-6">
          {/* Tab 1: Optics, Audio & AI */}
          <div className={activeTab === 'optics' ? 'block' : 'hidden'}>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div>
                <h3 className="text-base font-semibold text-[#1A2B4C]">
                  Camera Optics &amp; Acoustic Hardware
                </h3>
                <dl className="mt-4 divide-y divide-slate-100 border-t border-slate-200 text-sm">
                  <div className="grid grid-cols-3 gap-3 py-3">
                    <dt className="font-medium text-slate-500">Camera Sensor</dt>
                    <dd className="col-span-2 text-slate-800">{profile.opticsAndAudio.cameraSensor}</dd>
                  </div>
                  <div className="grid grid-cols-3 gap-3 py-3">
                    <dt className="font-medium text-slate-500">Field of View</dt>
                    <dd className="col-span-2 font-mono text-xs sm:text-sm tabular-nums text-slate-800">
                      {profile.opticsAndAudio.fieldOfView}
                    </dd>
                  </div>
                  <div className="grid grid-cols-3 gap-3 py-3">
                    <dt className="font-medium text-slate-500">Zoom Capability</dt>
                    <dd className="col-span-2 text-slate-800">{profile.opticsAndAudio.zoomSpec}</dd>
                  </div>
                  <div className="grid grid-cols-3 gap-3 py-3">
                    <dt className="font-medium text-slate-500">Microphone Array</dt>
                    <dd className="col-span-2 text-slate-800">{profile.opticsAndAudio.micArray}</dd>
                  </div>
                  <div className="grid grid-cols-3 gap-3 py-3">
                    <dt className="font-medium text-slate-500">Speaker Output</dt>
                    <dd className="col-span-2 text-slate-800">{profile.opticsAndAudio.speakers}</dd>
                  </div>
                </dl>
              </div>

              <div>
                <h3 className="text-base font-semibold text-[#1A2B4C]">
                  Built-In AI Video &amp; Audio Intelligence
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  {profile.architecture.interopSummary}
                </p>
                <div className="mt-4 space-y-3">
                  {profile.opticsAndAudio.aiSuite.map((item) => (
                    <div
                      key={item.name}
                      className="rounded-md border border-slate-200 bg-[#F8FAFC] p-4"
                    >
                      <p className="text-sm font-semibold text-[#1A2B4C]">{item.name}</p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.benefit}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Tab 2: Rear I/O & Connectivity */}
          <div className={activeTab === 'io' ? 'block' : 'hidden'}>
            <h3 className="text-base font-semibold text-[#1A2B4C]">
              Physical Ports, Interfaces &amp; Network Wiring
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">Interface / Port</th>
                    <th className="px-4 py-3">Technical Standard</th>
                    <th className="px-4 py-3">Deployment Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {profile.rearIoPorts.map((row) => (
                    <tr key={row.port}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#1A2B4C] sm:text-sm">
                        {row.port}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 sm:text-sm">
                        {row.spec}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{row.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tab 3: In the Box BoM */}
          <div className={activeTab === 'box' ? 'block' : 'hidden'}>
            <h3 className="text-base font-semibold text-[#1A2B4C]">
              Factory Procurement Checklist (In the Box)
            </h3>
            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {profile.inTheBox.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-[#F8FAFC] p-3.5 text-sm text-slate-700"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#007799]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Tab 4: Cloud Management & SLA */}
          <div className={activeTab === 'cloud' ? 'block' : 'hidden'}>
            <h3 className="text-base font-semibold text-[#1A2B4C]">
              IT Fleet Management: {profile.cloudManagement.platform}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {profile.cloudManagement.capabilities.map((cap) => (
                <li key={cap} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#007799]" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-md border border-slate-200 bg-[#F8FAFC] p-4 text-sm text-slate-700">
              <strong className="font-semibold text-[#1A2B4C]">AV Live Local Support &amp; Compliance: </strong>
              {profile.cloudManagement.localSlaNote}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Sibling Model Comparison Bar */}
      <div className="mt-6 rounded-lg border border-slate-200 bg-[#F8FAFC] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Direct Model Comparison</p>
            <h3 className="mt-0.5 text-lg font-semibold text-[#1A2B4C]">
              Comparing this unit against {profile.siblingComparison.compareWithName}
            </h3>
          </div>
          <Link
            to={`/product/${profile.siblingComparison.compareWithSlug}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1A2B4C] bg-white px-4 py-2 text-sm font-semibold text-[#1A2B4C] transition-colors hover:bg-[#1A2B4C] hover:text-white"
          >
            <span>View {profile.siblingComparison.compareWithName}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          {profile.siblingComparison.keyDifference}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-md border border-slate-200 bg-white p-3.5 text-sm">
            <span className="font-semibold text-[#1A2B4C]">Choose this model if: </span>
            <span className="text-slate-600">{profile.siblingComparison.chooseThisIf}</span>
          </div>
          <div className="rounded-md border border-slate-200 bg-white p-3.5 text-sm">
            <span className="font-semibold text-[#1A2B4C]">
              Choose {profile.siblingComparison.compareWithName} if:{' '}
            </span>
            <span className="text-slate-600">{profile.siblingComparison.chooseSiblingIf}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OemProductSpecs;
