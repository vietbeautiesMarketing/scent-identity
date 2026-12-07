import { useMemo } from 'react';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import { MAIN_FAMILIES, WHEEL_SUBFAMILIES, WHEEL_SUBFAMILY_MAP } from '../../../data/wheelConfig';
import { FormulaDrop, WheelSubfamily } from '../../../types/fragrance';

interface FragranceWheelSVGProps {
  drops: FormulaDrop[];
  selectedSubfamily?: WheelSubfamily | null;
  onSelectSubfamily?: (sub: WheelSubfamily | null) => void;
  size?: number;
  interactive?: boolean;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createWedgePath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
) {
  const p1 = polarToCartesian(cx, cy, outerR, startDeg);
  const p2 = polarToCartesian(cx, cy, outerR, endDeg);
  const p3 = polarToCartesian(cx, cy, innerR, endDeg);
  const p4 = polarToCartesian(cx, cy, innerR, startDeg);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function FragranceWheelSVG({
  drops,
  selectedSubfamily = null,
  onSelectSubfamily,
  size = 240,
  interactive = true,
}: FragranceWheelSVGProps) {
  const cx = 150;
  const cy = 150;

  const activeSegments = useMemo(() => {
    const map = new Map<number, { color: string; count: number; label: string }>();
    for (const d of drops) {
      const note = SCENT_NOTE_MAP[d.noteId];
      if (!note || d.drops <= 0) continue;
      const meta = WHEEL_SUBFAMILY_MAP[note.subfamily];
      map.set(meta.segmentIndex, {
        color: meta.colorHex,
        count: (map.get(meta.segmentIndex)?.count ?? 0) + d.drops,
        label: meta.labelVi,
      });
    }
    return Array.from(map.entries()).map(([segmentIndex, info]) => {
      const centerAngle = segmentIndex * 30;
      const pos = polarToCartesian(cx, cy, 78, centerAngle);
      return { segmentIndex, ...info, ...pos };
    });
  }, [drops]);

  const chordPolygonPoints = useMemo(() => {
    if (activeSegments.length < 2) return '';
    return activeSegments
      .sort((a, b) => a.segmentIndex - b.segmentIndex)
      .map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`)
      .join(' ');
  }, [activeSegments]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 300 300"
      className="select-none overflow-visible"
      aria-label="Vòng tròn mùi hương 12 nhánh"
    >
      {/* Outer 4 Main Family Halo Ring */}
      {MAIN_FAMILIES.map((fam, idx) => {
        const startDeg = idx * 90 - 15;
        const endDeg = startDeg + 90;
        const midDeg = startDeg + 45;
        const labelPos = polarToCartesian(cx, cy, 136, midDeg);
        return (
          <g key={fam.id}>
            <path
              d={createWedgePath(cx, cy, 122, 142, startDeg, endDeg)}
              fill={fam.pastelBgHex}
              stroke="#FFFFFF"
              strokeWidth={2.5}
            />
            <text
              x={labelPos.x}
              y={labelPos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="10"
              fontWeight="800"
              fill="#1E1B2E"
            >
              {fam.emoji} {fam.labelVi}
            </text>
          </g>
        );
      })}

      {/* 12 Subfamily Wedges */}
      {WHEEL_SUBFAMILIES.map((sub) => {
        const startDeg = sub.segmentIndex * 30 - 15;
        const endDeg = startDeg + 30;
        const isFiltered = selectedSubfamily === sub.id;
        const hasDrop = activeSegments.some((s) => s.segmentIndex === sub.segmentIndex);

        return (
          <g
            key={sub.id}
            className={interactive ? 'cursor-pointer transition-opacity hover:opacity-90' : ''}
            onClick={() => {
              if (!interactive || !onSelectSubfamily) return;
              onSelectSubfamily(isFiltered ? null : sub.id);
            }}
          >
            <path
              d={createWedgePath(cx, cy, 62, 118, startDeg, endDeg)}
              fill={hasDrop || isFiltered ? sub.colorHex : sub.pastelHex}
              stroke={isFiltered ? '#1E1B2E' : '#FFFFFF'}
              strokeWidth={isFiltered ? 2.5 : 2}
              opacity={selectedSubfamily && !isFiltered && !hasDrop ? 0.52 : 1}
            />
            <title>
              {sub.labelVi} ({sub.labelEn}) — {sub.descriptionVi}
            </title>
          </g>
        );
      })}

      {/* Inner Studio Circle */}
      <circle cx={cx} cy={cy} r={60} fill="#FFFDF9" stroke="#F3ECE1" strokeWidth={2} />

      {/* Geometric Harmony Chord Connecting Selected Notes */}
      {activeSegments.length >= 2 && (
        <polygon
          points={chordPolygonPoints}
          fill="rgba(244, 114, 182, 0.16)"
          stroke="#EC4899"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      )}

      {/* Active Segment Nodes */}
      {activeSegments.map((seg) => (
        <g key={seg.segmentIndex}>
          <circle cx={seg.x} cy={seg.y} r={8.5} fill="#FFFFFF" stroke="#1E1B2E" strokeWidth={2} />
          <circle cx={seg.x} cy={seg.y} r={4.5} fill={seg.color} />
        </g>
      ))}

      {/* Center Readout */}
      <text
        x={cx}
        y={cy - 6}
        textAnchor="middle"
        fontSize="11"
        fontWeight="800"
        fill="#1E1B2E"
      >
        {activeSegments.length > 0 ? `${activeSegments.length} Nhánh` : 'Vòng Tròn'}
      </text>
      <text
        x={cx}
        y={cy + 11}
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="600"
        fill="#6E6782"
      >
        {activeSegments.length > 0 ? 'Mùi Hương' : '12 Nhánh'}
      </text>
    </svg>
  );
}
