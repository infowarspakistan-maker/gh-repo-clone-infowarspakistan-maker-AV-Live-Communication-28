import React from 'react';
import {
  MeasurementUnit,
  ROOM_ENDPOINTS,
  RoomDesignerState,
  RoomEngineeringReport,
  formatDim,
} from '../lib/room-designer-catalog';
import { RoomOverlayFlags } from './ConferenceRoom3DCanvas';

interface ConferenceRoom2DPlanProps {
  state: RoomDesignerState;
  report: RoomEngineeringReport;
  overlays: RoomOverlayFlags;
  unit: MeasurementUnit;
}

const TABLE_FILL: Record<RoomDesignerState['tableFinish'], string> = {
  oak: '#d8b080',
  walnut: '#734d34',
  birch: '#efe1c9',
  charcoal: '#383e4a',
};

function buildSectorPath(
  cx: number,
  cy: number,
  radius: number,
  sectorDeg: number
): string {
  const halfRad = ((Math.min(358, sectorDeg) / 2) * Math.PI) / 180;
  // Forward in SVG plan is +Y
  const x1 = cx - Math.sin(halfRad) * radius;
  const y1 = cy + Math.cos(halfRad) * radius;
  const x2 = cx + Math.sin(halfRad) * radius;
  const y2 = cy + Math.cos(halfRad) * radius;
  const largeArc = sectorDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 0 ${x2} ${y2} Z`;
}

function buildArcPath(cx: number, cy: number, radius: number, sectorDeg: number): string {
  const halfRad = ((Math.min(358, sectorDeg) / 2) * Math.PI) / 180;
  const x1 = cx - Math.sin(halfRad) * radius;
  const y1 = cy + Math.cos(halfRad) * radius;
  const x2 = cx + Math.sin(halfRad) * radius;
  const y2 = cy + Math.cos(halfRad) * radius;
  const largeArc = sectorDeg > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 0 ${x2} ${y2}`;
}

export const ConferenceRoom2DPlan: React.FC<ConferenceRoom2DPlanProps> = ({
  state,
  report,
  overlays,
  unit,
}) => {
  const endpoint =
    ROOM_ENDPOINTS.find((e) => e.slug === state.endpointSlug) || ROOM_ENDPOINTS[3];

  const pad = 1.15;
  const vbW = state.roomWidthM + pad * 2;
  const vbH = state.roomLengthM + pad * 2;
  const toX = (roomX: number) => pad + state.roomWidthM / 2 + roomX;
  const toY = (roomZ: number) => pad + roomZ;

  const roomLeft = pad;
  const roomTop = pad;
  const roomW = state.roomWidthM;
  const roomH = state.roomLengthM;

  const tStart = state.tableOffsetFromWallM;
  const tMidZ = tStart + state.tableLengthM / 2;

  // Wide & Dual-Lens Telephoto FOV wedge geometry
  const halfHfovRad = ((endpoint.hfovDeg / 2) * Math.PI) / 180;
  const fovReach = Math.min(state.roomLengthM - 0.1, endpoint.maxOpticalDistanceM);
  const halfSpread = Math.tan(halfHfovRad) * fovReach;

  const teleHalfSpread =
    endpoint.dualLens && endpoint.teleHfovDeg
      ? Math.tan(((endpoint.teleHfovDeg / 2) * Math.PI) / 180) * fovReach
      : 0;

  // Viewing corridor arc path helper
  const minD = report.minViewingDistM;
  const maxD = Math.min(state.roomLengthM - 0.1, report.maxViewingDistM);
  const startAngle = -Math.PI * 0.32;
  const endAngle = Math.PI * 0.32;

  const polarPoint = (dist: number, ang: number) => ({
    x: toX(Math.sin(ang) * dist),
    y: toY(0.1 + Math.cos(ang) * dist),
  });

  const minP1 = polarPoint(minD, startAngle);
  const minP2 = polarPoint(minD, endAngle);
  const maxP1 = polarPoint(maxD, startAngle);
  const maxP2 = polarPoint(maxD, endAngle);
  const viewingPath =
    maxD > minD
      ? `M ${minP1.x} ${minP1.y} L ${maxP1.x} ${maxP1.y} A ${maxD} ${maxD} 0 0 0 ${maxP2.x} ${maxP2.y} L ${minP2.x} ${minP2.y} A ${minD} ${minD} 0 0 1 ${minP1.x} ${minP1.y} Z`
      : '';

  // Loudspeaker SPL iso-distance arcs (78 dB / 72 dB / 68 dB SPL)
  const splIsobars = [78, 72, 68]
    .map((db) => ({
      db,
      dist: Math.pow(10, (endpoint.speakerSplAt1mDb - db) / 20),
    }))
    .filter((b) => b.dist > 0.7 && b.dist < state.roomLengthM - 0.15);

  return (
    <div className="w-full h-full bg-[#f8fafc] flex flex-col items-center justify-between p-3 overflow-hidden">
      <div className="flex-1 w-full min-h-0 flex items-center justify-center">
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full h-full max-h-full"
          role="img"
          aria-label={`2D architectural CAD blueprint of ${formatDim(state.roomWidthM, unit)} by ${formatDim(
            state.roomLengthM,
            unit
          )} conference room with ${endpoint.hfovDeg}° HFOV and RT60 ${report.rt60Seconds}s acoustics`}
        >
          <defs>
            <pattern id="cadGrid" width="0.5" height="0.5" patternUnits="userSpaceOnUse">
              <path d="M 0.5 0 L 0 0 0 0.5" fill="none" stroke="#e2e8f0" strokeWidth="0.02" />
            </pattern>
            <clipPath id="roomClip">
              <rect x={roomLeft} y={roomTop} width={roomW} height={roomH} />
            </clipPath>
          </defs>

          {/* CAD Floor Fill & 0.5m Engineering Grid */}
          <rect x={roomLeft} y={roomTop} width={roomW} height={roomH} fill="#ffffff" />
          <rect x={roomLeft} y={roomTop} width={roomW} height={roomH} fill="url(#cadGrid)" />

          {/* Clipped Interior Optical & Acoustic Overlays */}
          <g clipPath="url(#roomClip)">
            {/* AVIXA Viewing Corridor */}
            {overlays.showViewingZone && viewingPath && (
              <path
                d={viewingPath}
                fill="rgba(99, 102, 241, 0.08)"
                stroke="rgba(99, 102, 241, 0.42)"
                strokeWidth="0.022"
                strokeDasharray="0.08 0.06"
              />
            )}

            {/* Wide Camera HFOV Cone */}
            {overlays.showCameraFov && (
              <>
                <polygon
                  points={`${toX(0)},${toY(report.cameraMountZ)} ${toX(-halfSpread)},${toY(
                    report.cameraMountZ + fovReach
                  )} ${toX(halfSpread)},${toY(report.cameraMountZ + fovReach)}`}
                  fill="rgba(0, 180, 216, 0.13)"
                  stroke="#0284c7"
                  strokeWidth="0.028"
                />
                {/* Dual-Lens Telephoto Narrow High-Detail Cone */}
                {endpoint.dualLens && teleHalfSpread > 0 && (
                  <polygon
                    points={`${toX(0)},${toY(report.cameraMountZ)} ${toX(-teleHalfSpread)},${toY(
                      report.cameraMountZ + fovReach
                    )} ${toX(teleHalfSpread)},${toY(report.cameraMountZ + fovReach)}`}
                    fill="rgba(99, 102, 241, 0.13)"
                    stroke="#4f46e5"
                    strokeWidth="0.024"
                    strokeDasharray="0.12 0.06"
                  />
                )}
              </>
            )}

            {/* Calibrated Multi-Zone dB Microphone Gain Contours */}
            {overlays.showMicZones &&
              report.micNodes.map((mn) => {
                const isDirectional = mn.type === 'bar' && mn.beamSectorDeg < 350;
                return (
                  <g key={mn.id}>
                    {/* Extended AGC Usable Zone (12-18 dB SNR) */}
                    {isDirectional ? (
                      <path
                        d={buildSectorPath(toX(mn.x), toY(mn.z), mn.extendedRadiusM, mn.beamSectorDeg)}
                        fill="rgba(245, 158, 11, 0.08)"
                        stroke="#d97706"
                        strokeWidth="0.022"
                        strokeDasharray="0.09 0.06"
                      />
                    ) : (
                      <circle
                        cx={toX(mn.x)}
                        cy={toY(mn.z)}
                        r={mn.extendedRadiusM}
                        fill="rgba(245, 158, 11, 0.07)"
                        stroke="#d97706"
                        strokeWidth="0.022"
                        strokeDasharray="0.09 0.06"
                      />
                    )}

                    {/* Optimal Direct-Voice Zone (>= 18 dB SNR) */}
                    {isDirectional ? (
                      <path
                        d={buildSectorPath(toX(mn.x), toY(mn.z), mn.optimalRadiusM, mn.beamSectorDeg)}
                        fill="rgba(16, 185, 129, 0.11)"
                        stroke="#059669"
                        strokeWidth="0.026"
                      />
                    ) : (
                      <circle
                        cx={toX(mn.x)}
                        cy={toY(mn.z)}
                        r={mn.optimalRadiusM}
                        fill="rgba(16, 185, 129, 0.11)"
                        stroke="#059669"
                        strokeWidth="0.026"
                      />
                    )}
                  </g>
                );
              })}

            {/* Loudspeaker SPL Isobars */}
            {overlays.showSpeakerSpl &&
              splIsobars.map((iso) => (
                <g key={iso.db}>
                  <path
                    d={buildArcPath(toX(0), toY(report.cameraMountZ), iso.dist, endpoint.speakerDispersionDeg)}
                    fill="none"
                    stroke="#7c3aed"
                    strokeWidth="0.024"
                    strokeDasharray="0.06 0.05"
                    opacity={iso.db === 78 ? 0.78 : iso.db === 72 ? 0.58 : 0.42}
                  />
                  <text
                    x={toX(0)}
                    y={toY(report.cameraMountZ + iso.dist) - 0.06}
                    textAnchor="middle"
                    fontSize="0.13"
                    fontWeight="700"
                    fill="#6d28d9"
                  >
                    {iso.db} dB SPL
                  </text>
                </g>
              ))}
          </g>

          {/* Outer Architectural Walls */}
          <rect
            x={roomLeft}
            y={roomTop}
            width={roomW}
            height={roomH}
            fill="none"
            stroke="#1a2b4c"
            strokeWidth="0.1"
          />

          {/* Right Glazed Partition Indicator */}
          <line
            x1={roomLeft + roomW}
            y1={roomTop + 0.15}
            x2={roomLeft + roomW}
            y2={roomTop + roomH - 0.15}
            stroke="#38bdf8"
            strokeWidth="0.05"
          />

          {/* Display Wall Screens */}
          {state.displayMode === 'dual' ? (
            <>
              <rect
                x={toX(-report.displayWidthM / 2)}
                y={toY(0.05)}
                width={(report.displayWidthM - 0.06) / 2}
                height="0.08"
                fill="#00b4d8"
              />
              <rect
                x={toX(0.03)}
                y={toY(0.05)}
                width={(report.displayWidthM - 0.06) / 2}
                height="0.08"
                fill="#00b4d8"
              />
            </>
          ) : (
            <rect
              x={toX(-report.displayWidthM / 2)}
              y={toY(0.05)}
              width={report.displayWidthM}
              height="0.09"
              fill={state.displayMode === 'smd-wall' ? '#f26522' : '#00b4d8'}
            />
          )}

          {/* OEM Hardware Footprint scaled to true chassisWidthM */}
          <rect
            x={toX(-Math.min(1.1, Math.max(0.36, endpoint.chassisWidthM)) / 2)}
            y={toY(0.14)}
            width={Math.min(1.1, Math.max(0.36, endpoint.chassisWidthM))}
            height="0.095"
            rx="0.03"
            fill="#0f172a"
          />
          <circle cx={toX(0)} cy={toY(0.188)} r="0.032" fill="#00b4d8" />

          {/* Conference Table Shape */}
          {state.tableShape === 'oval' ? (
            <ellipse
              cx={toX(0)}
              cy={toY(tMidZ)}
              rx={state.tableWidthM / 2}
              ry={state.tableLengthM / 2}
              fill={TABLE_FILL[state.tableFinish]}
              stroke="#334155"
              strokeWidth="0.03"
            />
          ) : state.tableShape === 'boat' ? (
            <path
              d={`M ${toX(-state.tableWidthM * 0.36)} ${toY(tStart)} Q ${toX(0)} ${toY(
                tStart - 0.08
              )} ${toX(state.tableWidthM * 0.36)} ${toY(tStart)} Q ${toX(state.tableWidthM * 0.54)} ${toY(
                tMidZ
              )} ${toX(state.tableWidthM * 0.36)} ${toY(tStart + state.tableLengthM)} Q ${toX(0)} ${toY(
                tStart + state.tableLengthM + 0.08
              )} ${toX(-state.tableWidthM * 0.36)} ${toY(tStart + state.tableLengthM)} Q ${toX(
                -state.tableWidthM * 0.54
              )} ${toY(tMidZ)} ${toX(-state.tableWidthM * 0.36)} ${toY(tStart)} Z`}
              fill={TABLE_FILL[state.tableFinish]}
              stroke="#334155"
              strokeWidth="0.03"
            />
          ) : state.tableShape === 'u-shape' ? (
            (() => {
              const hw = state.tableWidthM / 2;
              const armT = Math.min(0.85, state.tableWidthM * 0.26);
              const bridgeT = Math.min(0.9, state.tableLengthM * 0.24);
              const zEnd = tStart + state.tableLengthM;
              return (
                <path
                  d={`M ${toX(-hw)} ${toY(tStart)} L ${toX(-hw + armT)} ${toY(tStart)} L ${toX(
                    -hw + armT
                  )} ${toY(zEnd - bridgeT)} L ${toX(hw - armT)} ${toY(zEnd - bridgeT)} L ${toX(
                    hw - armT
                  )} ${toY(tStart)} L ${toX(hw)} ${toY(tStart)} L ${toX(hw)} ${toY(zEnd)} L ${toX(
                    -hw
                  )} ${toY(zEnd)} Z`}
                  fill={TABLE_FILL[state.tableFinish]}
                  stroke="#334155"
                  strokeWidth="0.03"
                />
              );
            })()
          ) : state.tableShape === 'classroom' ? (
            (() => {
              const rowCount = state.seats >= 18 ? 3 : state.seats >= 8 ? 2 : 1;
              const rowSpacing = Math.max(1.25, state.tableLengthM / Math.max(rowCount, 1));
              const deskW = Math.max(1.8, state.tableWidthM - 0.3);
              return Array.from({ length: rowCount }).map((_, r) => (
                <rect
                  key={r}
                  x={toX(-deskW / 2)}
                  y={toY(tStart + r * rowSpacing - 0.16)}
                  width={deskW}
                  height="0.62"
                  rx="0.05"
                  fill={TABLE_FILL[state.tableFinish]}
                  stroke="#334155"
                  strokeWidth="0.025"
                />
              ));
            })()
          ) : (
            <rect
              x={toX(-state.tableWidthM / 2)}
              y={toY(tStart)}
              width={state.tableWidthM}
              height={state.tableLengthM}
              rx="0.12"
              fill={TABLE_FILL[state.tableFinish]}
              stroke="#334155"
              strokeWidth="0.03"
            />
          )}

          {/* Placed Expansion Mic Pods & Ceiling Array */}
          {report.micNodes
            .filter((m) => m.type !== 'bar')
            .map((mn) => (
              <g key={mn.id}>
                {mn.type === 'table-pod' ? (
                  <circle
                    cx={toX(mn.x)}
                    cy={toY(mn.z)}
                    r="0.085"
                    fill="#0f172a"
                    stroke="#10b981"
                    strokeWidth="0.025"
                  />
                ) : (
                  <rect
                    x={toX(mn.x) - 0.28}
                    y={toY(mn.z) - 0.28}
                    width="0.56"
                    height="0.56"
                    fill="rgba(16, 185, 129, 0.08)"
                    stroke="#059669"
                    strokeWidth="0.03"
                    strokeDasharray="0.06 0.04"
                  />
                )}
              </g>
            ))}

          {/* Seats with FOV/Mic Coverage Ring + Per-Seat dB SNR Telemetry */}
          {report.seatPoints.map((s) => {
            const fillCol = !overlays.showSeatStatus
              ? '#334155'
              : s.status === 'optimal'
              ? '#10b981'
              : s.status === 'edge'
              ? '#f59e0b'
              : '#ef4444';
            return (
              <g key={s.index} transform={`translate(${toX(s.x)}, ${toY(s.z)})`}>
                <circle r="0.24" fill={fillCol} fillOpacity="0.22" stroke={fillCol} strokeWidth="0.025" />
                <circle r="0.125" fill="#1a2b4c" />
                <text y="0.042" textAnchor="middle" fontSize="0.115" fontWeight="700" fill="#ffffff">
                  {s.index}
                </text>
                {overlays.showMicZones && (
                  <text
                    y="0.35"
                    textAnchor="middle"
                    fontSize="0.1"
                    fontWeight="700"
                    fill={s.micGainTier === 'optimal' ? '#047857' : s.micGainTier === 'usable' ? '#b45309' : '#dc2626'}
                  >
                    +{Math.round(s.snrMarginDb)}dB
                  </text>
                )}
              </g>
            );
          })}

          {/* Architectural CAD Dimension Callouts */}
          <line
            x1={roomLeft}
            y1={roomTop - 0.35}
            x2={roomLeft + roomW}
            y2={roomTop - 0.35}
            stroke="#475569"
            strokeWidth="0.02"
          />
          <line x1={roomLeft} y1={roomTop - 0.48} x2={roomLeft} y2={roomTop - 0.22} stroke="#475569" strokeWidth="0.02" />
          <line
            x1={roomLeft + roomW}
            y1={roomTop - 0.48}
            x2={roomLeft + roomW}
            y2={roomTop - 0.22}
            stroke="#475569"
            strokeWidth="0.02"
          />
          <text
            x={roomLeft + roomW / 2}
            y={roomTop - 0.5}
            textAnchor="middle"
            fontSize="0.21"
            fontWeight="700"
            fill="#1a2b4c"
          >
            Width: {formatDim(state.roomWidthM, unit)} · {endpoint.hfovDeg}° HFOV × {endpoint.vfovDeg}° VFOV
          </text>

          <line
            x1={roomLeft - 0.35}
            y1={roomTop}
            x2={roomLeft - 0.35}
            y2={roomTop + roomH}
            stroke="#475569"
            strokeWidth="0.02"
          />
          <text
            x={roomLeft - 0.48}
            y={roomTop + roomH / 2}
            textAnchor="middle"
            fontSize="0.21"
            fontWeight="700"
            fill="#1a2b4c"
            transform={`rotate(-90 ${roomLeft - 0.48} ${roomTop + roomH / 2})`}
          >
            Depth: {formatDim(state.roomLengthM, unit)}
          </text>

          {/* Front Display Clearance Line */}
          <line
            x1={toX(0)}
            y1={toY(0.15)}
            x2={toX(0)}
            y2={toY(tStart)}
            stroke="#0284c7"
            strokeWidth="0.02"
            strokeDasharray="0.05 0.05"
          />
          <text x={toX(0.14)} y={toY(tStart * 0.55)} fontSize="0.16" fontWeight="700" fill="#0284c7">
            {formatDim(report.frontClearanceM, unit)}
          </text>
        </svg>
      </div>

      {/* Compact CAD Acoustic & Optical Legend Strip */}
      <div className="w-full max-w-2xl flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 border-t border-slate-200 text-[11px] text-slate-600 tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#00b4d8]/30 border border-[#0284c7]" />
          Wide FOV ({endpoint.hfovDeg}°)
        </span>
        {endpoint.dualLens && endpoint.teleHfovDeg && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-indigo-500/25 border border-indigo-600" />
            Tele ({endpoint.teleHfovDeg}°)
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/25 border border-emerald-600" />
          Optimal Mic (≥18 dB)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/20 border border-amber-600" />
          AGC Edge (12–18 dB)
        </span>
        <span className="font-semibold text-[#1A2B4C]">
          RT60: {report.rt60Seconds}s · Min SNR: +{report.minSeatSnrDb} dB · Far SPL: {report.furthestSeatSplDb} dB
        </span>
      </div>
    </div>
  );
};
