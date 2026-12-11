import { Eye, X } from "lucide-react";
import { useState } from "react";
import type { EventSectionAvailability, SeatItem } from "../../types/domain";

const ZONE_DISTANCE_STYLE: Record<
  string,
  { scale: number; perspectiveY: number; caption: string }
> = {
  VIP: {
    scale: 1.08,
    perspectiveY: 0,
    caption: "Front-row immersion directly beneath the stage lighting rig.",
  },
  Premium: {
    scale: 0.88,
    perspectiveY: -8,
    caption: "Balanced acoustic sweet spot with full elevated stage symmetry.",
  },
  General: {
    scale: 0.72,
    perspectiveY: -16,
    caption: "Elevated panoramic balcony view overlooking the entire auditorium.",
  },
};

export function SeatSightlinePreview({
  stageLabel,
  layoutType,
  sections,
  activeSeat,
  onClose,
}: {
  stageLabel: string;
  layoutType: string;
  sections: EventSectionAvailability[];
  activeSeat: SeatItem | null;
  onClose: () => void;
}) {
  const [selectedZone, setSelectedZone] = useState<string>(
    activeSeat?.zoneType ?? sections[0]?.zoneType ?? "VIP"
  );

  const effectiveZone = activeSeat?.zoneType ?? selectedZone;
  const cfg =
    ZONE_DISTANCE_STYLE[effectiveZone] ?? ZONE_DISTANCE_STYLE.Premium;
  const isComedy = layoutType === "comedy_club";

  return (
    <div
      className="rounded-2xl border border-[#8B5CF6]/40 bg-[#0B0F1A]/95 p-4 shadow-2xl"
      role="region"
      aria-label="Seat stage sightline preview"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#8B5CF6]" />
          <div>
            <p className="font-display text-xs font-bold text-[#F8FAFC]">
              Stage Sightline Preview —{" "}
              <span className="text-[#FF6B00]">
                {activeSeat ? `${activeSeat.label} (${activeSeat.sectionName})` : effectiveZone}
              </span>
            </p>
            <p className="text-[11px] text-slate-400">{cfg.caption}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!activeSeat &&
            sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedZone(sec.zoneType)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  effectiveZone === sec.zoneType
                    ? "bg-[#FF6B00] text-white"
                    : "border border-slate-700 bg-[#1E293B] text-slate-300 hover:text-white"
                }`}
              >
                {sec.name}
              </button>
            ))}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sightline preview"
            className="rounded-lg border border-slate-700 bg-[#1E293B] p-1 text-slate-300 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-slate-800 bg-[#070A12]">
        <svg viewBox="0 0 600 220" className="h-44 w-full" aria-hidden="true">
          <defs>
            <radialGradient id="previewSpot" cx="50%" cy="22%" r="65%">
              <stop offset="0%" stopColor={isComedy ? "#EC4899" : "#8B5CF6"} stopOpacity="0.45" />
              <stop offset="55%" stopColor="#FF6B00" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#070A12" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="600" height="220" fill="#070A12" />
          <rect width="600" height="220" fill="url(#previewSpot)" />

          {/*Perspective auditorium beams */}
          <line x1="0" y1="20" x2="170" y2="115" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="600" y1="20" x2="430" y2="115" stroke="#1E293B" strokeWidth="1.5" />

          <g
            transform={`translate(300 ${112 + cfg.perspectiveY}) scale(${cfg.scale}) translate(-300 -112)`}
          >
            {/* Proscenium Stage */}
            <polygon
              points="155,70 445,70 480,145 120,145"
              fill="#1E293B"
              stroke="#FF6B00"
              strokeWidth="2"
            />
            <polygon
              points="155,70 445,70 445,82 155,82"
              fill="#EC4899"
              opacity="0.35"
            />
            {/* Stage Lighting Truss */}
            <line x1="170" y1="36" x2="430" y2="36" stroke="#475569" strokeWidth="4" />
            <circle cx="220" cy="36" r="5" fill="#FF6B00" />
            <circle cx="300" cy="36" r="6" fill="#EC4899" />
            <circle cx="380" cy="36" r="5" fill="#8B5CF6" />

            {/* Concert rig vs Comedy mic */}
            {isComedy ? (
              <g>
                <line x1="300" y1="78" x2="300" y2="122" stroke="#E2E8F0" strokeWidth="3" />
                <ellipse cx="300" cy="74" rx="5" ry="7" fill="#F8FAFC" />
                <ellipse cx="300" cy="124" rx="14" ry="4" fill="#94A3B8" />
              </g>
            ) : (
              <g opacity="0.85">
                <rect x="190" y="84" width="220" height="36" rx="4" fill="#0B0F1A" stroke="#8B5CF6" />
                <polygon points="220,36 250,125 190,125" fill="#FF6B00" opacity="0.16" />
                <polygon points="300,36 335,125 265,125" fill="#EC4899" opacity="0.16" />
                <polygon points="380,36 410,125 350,125" fill="#8B5CF6" opacity="0.16" />
              </g>
            )}

            <text
              x="300"
              y="138"
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize="11"
              fontWeight="700"
              letterSpacing="3"
            >
              {stageLabel}
            </text>
          </g>

          {/* Foreground audience silhouettes based on tier depth */}
          {effectiveZone !== "VIP" ? (
            <g opacity="0.7" fill="#0F172A">
              <circle cx="110" cy="205" r="18" />
              <circle cx="170" cy="212" r="20" />
              <circle cx="240" cy="208" r="17" />
              <circle cx="360" cy="208" r="17" />
              <circle cx="430" cy="212" r="20" />
              <circle cx="490" cy="205" r="18" />
            </g>
          ) : null}
        </svg>
      </div>
    </div>
  );
}
