import {
  MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Crosshair,
  Hand,
  ListOrdered,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AssignmentsMap,
  SALON_TABLE_MAP,
  TAG_LABELS,
  TableAssignment,
  TableSelection,
  formatRemainingSeats,
  formatSharedOccupantsSummary,
  getRemainingSeats,
  getTableBookings,
  getTableCapacity,
  hasVipOrHonorBooking,
} from '../types/seating';
import { ToldoStats } from '../hooks/useSeatingStore';
import {
  CROQUIS_ASPECT,
  SALON_FOCUS_ZONES,
  TABLE_SLOTS,
  TableShape,
  getRectHChairs,
  getRectVChairs,
  getRoundChairs,
  getShortTableLabel,
  getTesteraVChairs,
  useHorizontalCroquisSrc,
} from '../utils/croquisLayout';
import { CroquisPrintReport } from './CroquisPrintReport';
import { CroquisStaticLabels } from './CroquisStaticLabels';

interface CroquisViewProps {
  assignments: AssignmentsMap;
  tableCapacities?: Record<string, number>;
  toldoStats: ToldoStats[];
  totals: {
    totalTables: number;
    occupiedTables: number;
    freeTables: number;
    assignedGuests: number;
    spareSeatsInReserved: number;
    totalCapacity: number;
    vipTables: number;
    occupancyRate: number;
  };
  onSelectTable: (selection: TableSelection) => void;
  onPrint?: () => void;
  initialFocusToldoId?: number | null;
  onClearInitialFocus?: () => void;
  onFullscreenChange?: (isFullscreen: boolean) => void;
}

type CroquisFilter =
  | 'todas'
  | 'ocupadas'
  | 'libres'
  | 'sobrantes'
  | 'vip'
  | 'limpio';

type ShapeFilter = 'todas' | 'round' | 'rect';

const MIN_ZOOM = 100;
const MAX_ZOOM = 250;
const ZOOM_STEP = 30;
const DEFAULT_INLINE_ZOOM = 115;

function RoundCroquisTable({
  code,
  capacity,
  entry,
  zoom,
}: {
  code: string;
  capacity: number;
  entry?: TableAssignment;
  zoom: number;
}) {
  const isOccupied = Boolean(entry);
  const occupiedCount = entry?.guestsCount ?? 0;
  const isVipOrHonor = hasVipOrHonorBooking(entry);
  const chairs = useMemo(() => getRoundChairs(capacity), [capacity]);

  return (
    <svg
      viewBox="0 0 80 80"
      className="w-full h-full overflow-visible drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
      aria-hidden="true"
    >
      {chairs.map((chair) => {
        const filled = isOccupied && chair.chairNum <= occupiedCount;
        return (
          <rect
            key={chair.chairNum}
            x={chair.cx - 4.3}
            y={chair.cy - 2.7}
            width="8.6"
            height="5.4"
            rx="2.2"
            transform={`rotate(${chair.rot} ${chair.cx} ${chair.cy})`}
            fill={
              filled
                ? isVipOrHonor
                  ? '#F4FF57'
                  : '#2DFF9E'
                : isOccupied
                  ? '#FFFFFF'
                  : 'rgba(255,255,255,0.96)'
            }
            stroke={
              filled
                ? isVipOrHonor
                  ? '#4E5707'
                  : '#064729'
                : '#2391A6'
            }
            strokeWidth="1.25"
          />
        );
      })}

      {/* 3D Relief base shadow */}
      <circle
        cx="40"
        cy="42.4"
        r="26.5"
        fill="rgba(4,12,8,0.82)"
      />
      <circle
        cx="40"
        cy="40"
        r="26.5"
        fill={isOccupied ? '#0B6345' : '#FFFFFF'}
        stroke={
          isOccupied ? (isVipOrHonor ? '#F4FF57' : '#4DFFA6') : '#38C8E0'
        }
        strokeWidth={isOccupied ? 2.8 : 2.3}
      />
      {/* Top specular inner highlight */}
      <circle
        cx="40"
        cy="40"
        r="23.6"
        fill="none"
        stroke={
          isOccupied ? 'rgba(210,255,234,0.34)' : 'rgba(56,200,224,0.28)'
        }
        strokeWidth="1"
      />
      {isOccupied && isVipOrHonor && (
        <circle
          cx="40"
          cy="40"
          r="21.5"
          fill="none"
          stroke="#F4FF57"
          strokeWidth="0.95"
          strokeDasharray="3 2"
        />
      )}

      <text
        x="40"
        y={isOccupied ? '31.5' : '40'}
        dominantBaseline="central"
        textAnchor="middle"
        fill={isOccupied ? '#FFFFFF' : '#0B1611'}
        stroke={isOccupied ? '#042619' : 'none'}
        strokeWidth={isOccupied ? '2.4' : '0'}
        paintOrder="stroke fill"
        fontSize={isOccupied ? '23' : '28'}
        fontWeight="800"
        fontFamily="IBM Plex Mono, monospace"
      >
        {code}
      </text>
      {isOccupied && entry && (
        <text
          x="40"
          y="53"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#F4FF57"
          stroke="#042115"
          strokeWidth="1.8"
          paintOrder="stroke fill"
          fontSize={zoom >= 155 ? '8.5' : '11'}
          fontWeight="700"
          fontFamily="IBM Plex Mono, monospace"
        >
          {zoom >= 155
            ? getShortTableLabel(entry.guestName, 9)
            : `${entry.guestsCount}/${capacity}`}
        </text>
      )}
    </svg>
  );
}

function RectHorizontalCroquisTable({
  code,
  capacity,
  entry,
  zoom,
}: {
  code: string;
  capacity: number;
  entry?: TableAssignment;
  zoom: number;
}) {
  const isOccupied = Boolean(entry);
  const occupiedCount = entry?.guestsCount ?? 0;
  const isVipOrHonor = hasVipOrHonorBooking(entry);
  const chairs = useMemo(() => getRectHChairs(capacity), [capacity]);

  return (
    <svg
      viewBox="0 0 106 54"
      className="w-full h-full overflow-visible drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
      aria-hidden="true"
    >
      {chairs.map((chair) => {
        const filled = isOccupied && chair.chairNum <= occupiedCount;
        return (
          <rect
            key={chair.chairNum}
            x={chair.x}
            y={chair.y}
            width={chair.w}
            height={chair.h}
            rx="2.2"
            fill={
              filled
                ? isVipOrHonor
                  ? '#F4FF57'
                  : '#2DFF9E'
                : isOccupied
                  ? '#FFFFFF'
                  : 'rgba(255,255,255,0.96)'
            }
            stroke={
              filled
                ? isVipOrHonor
                  ? '#4E5707'
                  : '#064729'
                : '#2391A6'
            }
            strokeWidth="1.25"
          />
        );
      })}

      <rect
        x="11.5"
        y="12.7"
        width="83"
        height="33"
        rx="6"
        fill="rgba(4,12,8,0.82)"
      />
      <rect
        x="11.5"
        y="10.5"
        width="83"
        height="33"
        rx="6"
        fill={isOccupied ? '#0B6345' : '#FFFFFF'}
        stroke={
          isOccupied ? (isVipOrHonor ? '#F4FF57' : '#4DFFA6') : '#38C8E0'
        }
        strokeWidth={isOccupied ? 2.6 : 2.2}
      />
      <rect
        x="13.5"
        y="12.5"
        width="79"
        height="29"
        rx="4.5"
        fill="none"
        stroke={
          isOccupied ? 'rgba(210,255,234,0.32)' : 'rgba(56,200,224,0.28)'
        }
        strokeWidth="0.95"
      />
      {isOccupied && isVipOrHonor && (
        <rect
          x="15"
          y="14"
          width="76"
          height="26"
          rx="3.8"
          fill="none"
          stroke="#F4FF57"
          strokeWidth="0.95"
          strokeDasharray="3 2"
        />
      )}

      <text
        x="53"
        y={isOccupied ? '21' : '27'}
        dominantBaseline="central"
        textAnchor="middle"
        fill={isOccupied ? '#FFFFFF' : '#0B1611'}
        stroke={isOccupied ? '#042619' : 'none'}
        strokeWidth={isOccupied ? '2.2' : '0'}
        paintOrder="stroke fill"
        fontSize={isOccupied ? '20' : '25'}
        fontWeight="800"
        fontFamily="IBM Plex Mono, monospace"
      >
        {code}
      </text>
      {isOccupied && entry && (
        <text
          x="53"
          y="36.5"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#F4FF57"
          stroke="#042115"
          strokeWidth="1.8"
          paintOrder="stroke fill"
          fontSize={zoom >= 145 ? '8.8' : '11'}
          fontWeight="700"
          fontFamily={
            zoom >= 145
              ? 'Plus Jakarta Sans, sans-serif'
              : 'IBM Plex Mono, monospace'
          }
        >
          {zoom >= 145
            ? `${getShortTableLabel(entry.guestName, 11)} (${entry.guestsCount}/${capacity})`
            : `${entry.guestsCount}/${capacity}`}
        </text>
      )}
    </svg>
  );
}

function RectVerticalCroquisTable({
  code,
  capacity,
  entry,
}: {
  code: string;
  capacity: number;
  entry?: TableAssignment;
}) {
  const isOccupied = Boolean(entry);
  const occupiedCount = entry?.guestsCount ?? 0;
  const isVipOrHonor = hasVipOrHonorBooking(entry);
  const chairs = useMemo(() => getRectVChairs(capacity), [capacity]);

  return (
    <svg
      viewBox="0 0 54 106"
      className="w-full h-full overflow-visible drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
      aria-hidden="true"
    >
      {chairs.map((chair) => {
        const filled = isOccupied && chair.chairNum <= occupiedCount;
        return (
          <rect
            key={chair.chairNum}
            x={chair.x}
            y={chair.y}
            width={chair.w}
            height={chair.h}
            rx="2.2"
            fill={
              filled
                ? isVipOrHonor
                  ? '#F4FF57'
                  : '#2DFF9E'
                : isOccupied
                  ? '#FFFFFF'
                  : 'rgba(255,255,255,0.96)'
            }
            stroke={
              filled
                ? isVipOrHonor
                  ? '#4E5707'
                  : '#064729'
                : '#2391A6'
            }
            strokeWidth="1.25"
          />
        );
      })}

      <rect
        x="10.5"
        y="13.7"
        width="33"
        height="83"
        rx="6"
        fill="rgba(4,12,8,0.82)"
      />
      <rect
        x="10.5"
        y="11.5"
        width="33"
        height="83"
        rx="6"
        fill={isOccupied ? '#0B6345' : '#FFFFFF'}
        stroke={
          isOccupied ? (isVipOrHonor ? '#F4FF57' : '#4DFFA6') : '#38C8E0'
        }
        strokeWidth={isOccupied ? 2.6 : 2.2}
      />
      <rect
        x="12.5"
        y="13.5"
        width="29"
        height="79"
        rx="4.5"
        fill="none"
        stroke={
          isOccupied ? 'rgba(210,255,234,0.32)' : 'rgba(56,200,224,0.28)'
        }
        strokeWidth="0.95"
      />
      {isOccupied && isVipOrHonor && (
        <rect
          x="14"
          y="15"
          width="26"
          height="76"
          rx="3.8"
          fill="none"
          stroke="#F4FF57"
          strokeWidth="0.95"
          strokeDasharray="3 2"
        />
      )}

      <text
        x="27"
        y={isOccupied ? '44' : '53'}
        dominantBaseline="central"
        textAnchor="middle"
        fill={isOccupied ? '#FFFFFF' : '#0B1611'}
        stroke={isOccupied ? '#042619' : 'none'}
        strokeWidth={isOccupied ? '2.2' : '0'}
        paintOrder="stroke fill"
        fontSize={isOccupied ? '19' : '24'}
        fontWeight="800"
        fontFamily="IBM Plex Mono, monospace"
      >
        {code}
      </text>
      {isOccupied && entry && (
        <text
          x="27"
          y="67"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#F4FF57"
          stroke="#042115"
          strokeWidth="1.8"
          paintOrder="stroke fill"
          fontSize="10.5"
          fontWeight="700"
          fontFamily="IBM Plex Mono, monospace"
        >
          {entry.guestsCount}/{capacity}
        </text>
      )}
    </svg>
  );
}

function TesteraCroquisTable({
  capacity,
  entry,
}: {
  capacity: number;
  entry?: TableAssignment;
}) {
  const isOccupied = Boolean(entry);
  const occupiedCount = entry?.guestsCount ?? 0;
  const chairs = useMemo(() => getTesteraVChairs(capacity), [capacity]);

  return (
    <svg
      viewBox="0 0 76 260"
      className="w-full h-full overflow-visible drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)]"
      aria-hidden="true"
    >
      {chairs.map((chair) => {
        const filled = isOccupied && chair.chairNum <= occupiedCount;
        return (
          <rect
            key={chair.chairNum}
            x={chair.x}
            y={chair.y}
            width={chair.w}
            height={chair.h}
            rx="2.6"
            fill={filled ? '#F4FF57' : '#FFFFFF'}
            stroke={filled ? '#4E5707' : '#2391A6'}
            strokeWidth="1.25"
          />
        );
      })}

      <rect
        x="20"
        y="10.5"
        width="50"
        height="244"
        rx="7"
        fill="rgba(4,12,8,0.85)"
      />
      <rect
        x="20"
        y="8"
        width="50"
        height="244"
        rx="7"
        fill={isOccupied ? '#0B6345' : '#FFFFFF'}
        stroke={isOccupied ? '#F4FF57' : '#38C8E0'}
        strokeWidth="2.8"
      />
      <rect
        x="24"
        y="12"
        width="42"
        height="236"
        rx="5"
        fill="none"
        stroke={isOccupied ? '#4DFFA6' : '#38C8E0'}
        strokeWidth="1"
        strokeDasharray="4 2.5"
      />

      <text
        x="37"
        y="130"
        transform="rotate(-90 37 130)"
        dominantBaseline="central"
        textAnchor="middle"
        fill={isOccupied ? '#FFFFFF' : '#0B1611'}
        stroke={isOccupied ? '#042619' : 'none'}
        strokeWidth={isOccupied ? '2.2' : '0'}
        paintOrder="stroke fill"
        fontSize="15.5"
        fontWeight="700"
        fontFamily="Cormorant Garamond, Georgia, serif"
      >
        TESTERA A · MESA DE HONOR
      </text>
      <text
        x="54"
        y="130"
        transform="rotate(-90 54 130)"
        dominantBaseline="central"
        textAnchor="middle"
        fill={isOccupied ? '#F4FF57' : '#3E574D'}
        stroke={isOccupied ? '#042115' : 'none'}
        strokeWidth={isOccupied ? '1.8' : '0'}
        paintOrder="stroke fill"
        fontSize="11.5"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        {isOccupied && entry
          ? `${entry.guestsCount}/${capacity} personas ocupadas`
          : `Disponible (0/${capacity})`}
      </text>
    </svg>
  );
}

export function CroquisView({
  assignments,
  tableCapacities,
  toldoStats,
  totals,
  onSelectTable,
  onPrint,
  initialFocusToldoId,
  onClearInitialFocus,
  onFullscreenChange,
}: CroquisViewProps) {
  const [filter, setFilter] = useState<CroquisFilter>('todas');
  const [shapeFilter, setShapeFilter] = useState<ShapeFilter>('todas');
  const [zoom, setZoom] = useState<number>(DEFAULT_INLINE_ZOOM);
  const [fullscreenZoom, setFullscreenZoom] = useState<number>(100);
  const [expanded, setExpanded] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredTableId, setHoveredTableId] = useState<string | null>(null);
  const [focusedZoneId, setFocusedZoneId] = useState<number | null>(null);
  const {
    src: horizontalCroquisSrc,
    hasError: imgError,
    markError: markImgError,
  } = useHorizontalCroquisSrc();
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [inlineStageSize, setInlineStageSize] = useState<{
    width: number;
    viewportHeight: number;
  }>(() => ({
    width: typeof window !== 'undefined' ? Math.min(1580, window.innerWidth - 48) : 1380,
    viewportHeight: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));
  const [fullscreenStageSize, setFullscreenStageSize] = useState<{
    width: number;
    height: number;
  }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? Math.max(320, window.innerHeight - 64) : 760,
  }));

  const inlineScrollRef = useRef<HTMLDivElement>(null);
  const fullscreenScrollRef = useRef<HTMLDivElement>(null);
  const enteredNativeFsRef = useRef<boolean>(false);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });

  const openFullscreen = () => {
    setFullscreenZoom(100);
    setFocusedZoneId(null);
    setExpanded(true);
    if (
      typeof document !== 'undefined' &&
      document.documentElement?.requestFullscreen &&
      !document.fullscreenElement
    ) {
      document.documentElement
        .requestFullscreen()
        .then(() => {
          enteredNativeFsRef.current = true;
        })
        .catch(() => {
          enteredNativeFsRef.current = false;
        });
    }
  };

  useEffect(() => {
    onFullscreenChange?.(expanded);
  }, [expanded, onFullscreenChange]);

  useEffect(() => {
    return () => {
      onFullscreenChange?.(false);
    };
  }, [onFullscreenChange]);

  const closeFullscreen = () => {
    setExpanded(false);
    if (
      typeof document !== 'undefined' &&
      document.fullscreenElement &&
      enteredNativeFsRef.current
    ) {
      enteredNativeFsRef.current = false;
      document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const el = inlineScrollRef.current;
    if (!el) return;
    const update = () => {
      setInlineStageSize({
        width: el.clientWidth,
        viewportHeight: window.innerHeight,
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const el = fullscreenScrollRef.current;
    if (!el) return;
    const update = () => {
      setFullscreenStageSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      const modalOpen = Boolean(
        document.querySelector(
          '[aria-labelledby="assignment-modal-title"], [aria-labelledby="reset-modal-title"]'
        )
      );
      if (!modalOpen) {
        closeFullscreen();
      }
    }
    function handleNativeFullscreenChange() {
      if (enteredNativeFsRef.current && !document.fullscreenElement) {
        enteredNativeFsRef.current = false;
        setExpanded(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleNativeFullscreenChange);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener(
        'fullscreenchange',
        handleNativeFullscreenChange
      );
    };
  }, [expanded]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const markers = useMemo(() => {
    const list: {
      tableId: string;
      code: string;
      label: string;
      toldoId: number;
      toldoName: string;
      tableNumber: number;
      shape: TableShape;
      capacity: number;
      xPct: number;
      yPct: number;
      isOccupied: boolean;
      matchesFilter: boolean;
      matchesQuery: boolean;
    }[] = [];

    for (const slot of TABLE_SLOTS) {
      const slotCapacity = getTableCapacity(slot.tableId, tableCapacities);
      const entry = assignments[slot.tableId];
      const isOccupied = Boolean(entry);
      const hasSpare =
        isOccupied && getRemainingSeats(entry!.guestsCount, slotCapacity) > 0;
      const isVip = hasVipOrHonorBooking(entry);

      let matchesFilter = true;
      if (filter === 'ocupadas') matchesFilter = isOccupied;
      else if (filter === 'libres') matchesFilter = !isOccupied;
      else if (filter === 'sobrantes') matchesFilter = hasSpare;
      else if (filter === 'vip') matchesFilter = isVip;

      if (shapeFilter === 'round' && slot.shape !== 'round') {
        matchesFilter = false;
      } else if (shapeFilter === 'rect' && slot.shape === 'round') {
        matchesFilter = false;
      }

      let matchesQuery = true;
      if (trimmedQuery) {
        const bookings = getTableBookings(entry);
        const hay = [
          slot.sectionName,
          slot.label,
          slot.code,
          `m${slot.code}`,
          `mesa ${slot.code}`,
          slot.shape === 'round' ? 'redonda' : 'rectangular',
          bookings.length > 1 ? 'compartida' : '',
          entry ? entry.guestName : 'libre',
          ...bookings.flatMap((b) => [b.guestName, TAG_LABELS[b.tag], b.notes]),
          entry ? entry.notes : '',
        ]
          .join(' ')
          .toLowerCase();
        matchesQuery = hay.includes(trimmedQuery);
      }

      list.push({
        tableId: slot.tableId,
        code: slot.code,
        label: slot.label,
        toldoId: slot.sectionId,
        toldoName: slot.sectionName,
        tableNumber: slot.tableNumber,
        shape: slot.shape,
        capacity: slotCapacity,
        xPct: slot.xPct,
        yPct: slot.yPct,
        isOccupied,
        matchesFilter,
        matchesQuery,
      });
    }

    return list;
  }, [assignments, filter, shapeFilter, tableCapacities, trimmedQuery]);

  const matchingSearchMarkers = useMemo(
    () => markers.filter((m) => trimmedQuery && m.matchesQuery && m.matchesFilter),
    [markers, trimmedQuery]
  );

  const hoveredMarker = useMemo(
    () => markers.find((m) => m.tableId === hoveredTableId) ?? null,
    [hoveredTableId, markers]
  );
  const hoveredAssignment = hoveredMarker
    ? assignments[hoveredMarker.tableId]
    : undefined;

  const activeZoom = expanded ? fullscreenZoom : zoom;
  const setActiveZoom = (updater: number | ((prev: number) => number)) => {
    if (expanded) {
      setFullscreenZoom(updater);
    } else {
      setZoom(updater);
    }
  };

  const getActiveContainer = () =>
    expanded ? fullscreenScrollRef.current : inlineScrollRef.current;

  const zoomIn = () =>
    setActiveZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP));
  const zoomOut = () =>
    setActiveZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP));
  const resetView = () => {
    setActiveZoom(100);
    setFocusedZoneId(null);
    const el = getActiveContainer();
    if (el) {
      el.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
    }
  };

  const focusPoint = (xPct: number, yPct: number, targetZoom = 165) => {
    setActiveZoom(targetZoom);
    window.setTimeout(() => {
      const el = getActiveContainer();
      if (!el) return;
      const targetLeft = Math.max(
        0,
        (el.scrollWidth * xPct) / 100 - el.clientWidth / 2
      );
      const targetTop = Math.max(
        0,
        (el.scrollHeight * yPct) / 100 - el.clientHeight / 2
      );
      el.scrollTo({ left: targetLeft, top: targetTop, behavior: 'smooth' });
    }, 60);
  };

  const handleFocusZone = (zoneId: number) => {
    setFocusedZoneId(zoneId);
    const zone = SALON_FOCUS_ZONES.find((z) => z.id === zoneId);
    if (!zone) return;
    focusPoint(zone.xPct, zone.yPct, zone.zoom);
  };

  useEffect(() => {
    if (initialFocusToldoId == null) return;
    handleFocusZone(initialFocusToldoId);
    onClearInitialFocus?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFocusToldoId]);

  const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = e.currentTarget;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
  };

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    if (!state.moved && Math.hypot(dx, dy) > 6) {
      state.moved = true;
      setIsDragging(true);
    }
    if (state.moved) {
      e.currentTarget.scrollLeft = state.scrollLeft - dx;
      e.currentTarget.scrollTop = state.scrollTop - dy;
    }
  };

  const endDrag = () => {
    dragStateRef.current.active = false;
    if (isDragging) {
      window.setTimeout(() => setIsDragging(false), 40);
    }
  };

  const renderCroquisCanvas = (isFullscreen: boolean) => {
    const currentZoom = isFullscreen ? fullscreenZoom : zoom;

    let canvasWidthPx: number;
    if (isFullscreen) {
      const padX = fullscreenStageSize.width < 640 ? 8 : 16;
      const padY = fullscreenStageSize.height < 640 ? 8 : 16;
      const availW = Math.max(240, fullscreenStageSize.width - padX);
      const availH = Math.max(180, fullscreenStageSize.height - padY);
      const fitWidth = Math.floor(Math.min(availW, availH * CROQUIS_ASPECT));
      canvasWidthPx = Math.round((fitWidth * currentZoom) / 100);
    } else {
      const padX = inlineStageSize.width < 640 ? 12 : 24;
      const availW = Math.max(280, inlineStageSize.width - padX);
      const fitWidth = Math.floor(availW);
      canvasWidthPx = Math.round((fitWidth * currentZoom) / 100);
    }

    return (
      <div
        ref={isFullscreen ? fullscreenScrollRef : inlineScrollRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={endDrag}
        onMouseLeave={endDrag}
        className={`flex overflow-auto rounded-2xl border border-[#4DFFA6]/50 shadow-[0_24px_56px_-14px_rgba(0,0,0,0.94),0_0_32px_-12px_rgba(77,255,166,0.28)] ${
          currentZoom > 100 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
        } ${
          isFullscreen
            ? 'flex-1 min-h-0 w-full p-1 sm:p-2 bg-[#080E0B]/35'
            : 'max-h-[88vh] p-2 sm:p-3 bg-[#0C1410]/78'
        }`}
      >
        <div
          className="m-auto shrink-0 transition-[width] duration-200 ease-out"
          style={{
            width: `${canvasWidthPx}px`,
          }}
        >
          <div className="relative w-full aspect-[1280/961] rounded-lg overflow-hidden bg-[#EFE7DB] shadow-inner select-none">
            {!imgError && horizontalCroquisSrc ? (
              <img
                src={horizontalCroquisSrc}
                alt="Croquis horizontal del Salón Dorado — Testera A a la izquierda, Pista de Baile, Conjunto Musical a la derecha y Mesas 1 a 21"
                referrerPolicy="no-referrer"
                onError={markImgError}
                className="w-full h-full object-fill block"
                draggable={false}
              />
            ) : !imgError ? (
              <div className="w-full h-full flex items-center justify-center bg-[#EFE7DB] text-sm text-[#5C635E]">
                Preparando vista horizontal del croquis...
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#F3EFE6] text-sm text-[#5C635E]">
                No se pudo cargar la imagen del croquis.
              </div>
            )}

            {!imgError && horizontalCroquisSrc && <CroquisStaticLabels />}

            {/* Interactive Table Markers over Testera A, Mesa B & Mesas 1–21 */}
            {filter !== 'limpio' &&
              markers.map((marker) => {
                const entry = assignments[marker.tableId];
                const isDimmedByFilter = !marker.matchesFilter;
                const isDimmedBySearch =
                  Boolean(trimmedQuery) && !marker.matchesQuery;
                const isDimmed = isDimmedByFilter || isDimmedBySearch;
                const isSpotlight =
                  Boolean(trimmedQuery) &&
                  marker.matchesQuery &&
                  marker.matchesFilter;
                const isHovered = hoveredTableId === marker.tableId;

                if (filter === 'ocupadas' && !marker.isOccupied) return null;
                if (filter === 'libres' && marker.isOccupied) return null;
                if (filter === 'sobrantes' && isDimmedByFilter) return null;
                if (filter === 'vip' && isDimmedByFilter) return null;

                let sizeClass = 'w-[5.5%] aspect-square rounded-full';
                if (marker.shape === 'rect-h') {
                  sizeClass = 'w-[8.8%] aspect-[106/54] rounded-md';
                } else if (marker.shape === 'rect-v') {
                  sizeClass = 'w-[4.5%] aspect-[54/106] rounded-md';
                } else if (marker.shape === 'testera') {
                  sizeClass = 'w-[7.6%] aspect-[76/260] rounded-lg';
                }

                return (
                  <button
                    key={marker.tableId}
                    type="button"
                    onClick={() => {
                      if (dragStateRef.current.moved) return;
                      onSelectTable({
                        tableId: marker.tableId,
                        toldoId: marker.toldoId,
                        toldoName: marker.toldoName,
                        tableNumber: marker.tableNumber,
                        tableLabel: marker.label,
                        capacity: marker.capacity,
                      });
                    }}
                    onMouseEnter={() => setHoveredTableId(marker.tableId)}
                    onMouseLeave={() =>
                      setHoveredTableId((curr) =>
                        curr === marker.tableId ? null : curr
                      )
                    }
                    onFocus={() => setHoveredTableId(marker.tableId)}
                    onBlur={() =>
                      setHoveredTableId((curr) =>
                        curr === marker.tableId ? null : curr
                      )
                    }
                    aria-label={
                      entry
                        ? `${marker.label} (${marker.toldoName}), reservada para ${entry.guestName}, ${entry.guestsCount} de ${marker.capacity} sillas ocupadas`
                        : `${marker.label} (${marker.toldoName}), disponible (${marker.capacity} sillas)`
                    }
                    style={{
                      left: `${marker.xPct}%`,
                      top: `${marker.yPct}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B4E] ${sizeClass} ${
                      isDimmed
                        ? 'opacity-18 scale-92'
                        : isHovered
                          ? 'scale-114 z-30'
                          : marker.isOccupied
                            ? 'z-10 hover:scale-110'
                            : 'z-10 hover:scale-108'
                    } ${
                      isSpotlight
                        ? 'ring-2 ring-[#F4FF57] ring-offset-2 ring-offset-[#080C0A] shadow-[0_0_20px_rgba(244,255,87,0.75)] z-30 scale-112'
                        : ''
                    }`}
                  >
                    {marker.shape === 'round' ? (
                      <RoundCroquisTable
                        code={marker.code}
                        capacity={marker.capacity}
                        entry={entry}
                        zoom={currentZoom}
                      />
                    ) : marker.shape === 'rect-h' ? (
                      <RectHorizontalCroquisTable
                        code={marker.code}
                        capacity={marker.capacity}
                        entry={entry}
                        zoom={currentZoom}
                      />
                    ) : marker.shape === 'rect-v' ? (
                      <RectVerticalCroquisTable
                        code={marker.code}
                        capacity={marker.capacity}
                        entry={entry}
                      />
                    ) : (
                      <TesteraCroquisTable
                        capacity={marker.capacity}
                        entry={entry}
                      />
                    )}
                  </button>
                );
              })}

            {/* Dynamic Floating Tooltip anchored near hovered table */}
            {filter !== 'limpio' &&
              hoveredMarker &&
              (() => {
                const hoveredBookings = hoveredAssignment
                  ? getTableBookings(hoveredAssignment)
                  : [];
                const isTallTooltip = hoveredBookings.length > 5;
                const openDownward = hoveredMarker.yPct < 38;
                const anchorLeftPct =
                  hoveredMarker.xPct < 22
                    ? Math.max(26, hoveredMarker.xPct + 16)
                    : Math.min(76, Math.max(24, hoveredMarker.xPct));

                const tooltipPosStyle = isTallTooltip
                  ? hoveredMarker.yPct > 65
                    ? { left: `${anchorLeftPct}%`, bottom: '4%' }
                    : { left: `${anchorLeftPct}%`, top: '4%' }
                  : {
                      left: `${anchorLeftPct}%`,
                      top: openDownward
                        ? `${hoveredMarker.yPct + 7}%`
                        : `${hoveredMarker.yPct - 7}%`,
                    };

                const verticalTranslate = isTallTooltip
                  ? 'translate-y-0'
                  : openDownward
                    ? 'translate-y-0'
                    : '-translate-y-full';

                return (
                  <div
                    style={tooltipPosStyle}
                    className={`pointer-events-none absolute -translate-x-1/2 z-40 w-80 sm:w-[440px] max-w-[92vw] gala-panel-relief text-[#F2FBF6] rounded-xl px-3.5 py-2.5 ${verticalTranslate}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums gala-text-phosphor-gold">
                      <span>
                        {hoveredMarker.label} · {hoveredMarker.toldoName}
                      </span>
                      <span className="text-[#4BF4FF]">
                        {hoveredMarker.shape === 'round'
                          ? 'Redonda'
                          : hoveredMarker.shape === 'testera'
                            ? 'Testera'
                            : 'Rectangular'}
                      </span>
                    </div>
                    {hoveredAssignment ? (
                      <>
                        {hoveredBookings.length > 1 ? (
                          <div className="mt-1.5 space-y-1">
                            {hoveredBookings.map((b, idx) => (
                              <div
                                key={`${b.guestName}-${idx}`}
                                className="flex items-baseline justify-between gap-2 text-[11px] leading-snug"
                              >
                                <span className="font-semibold text-white whitespace-normal break-words">
                                  <span className="font-mono gala-text-phosphor-gold mr-1">
                                    {idx + 1}.
                                  </span>
                                  {b.guestName}
                                </span>
                                <span className="font-mono tabular-nums font-bold gala-text-phosphor-green shrink-0 whitespace-nowrap">
                                  {b.guestsCount} s.
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1 text-xs font-bold text-white whitespace-normal break-words leading-snug">
                            {hoveredAssignment.guestName}
                          </p>
                        )}
                        <p className="mt-1.5 text-[11px] font-mono tabular-nums font-bold gala-text-phosphor-green">
                          {hoveredAssignment.guestsCount}/
                          {hoveredMarker.capacity} sillas ocup. ·{' '}
                          <span className="gala-text-phosphor-gold">
                            {formatRemainingSeats(
                              getRemainingSeats(
                                hoveredAssignment.guestsCount,
                                hoveredMarker.capacity
                              )
                            )}
                          </span>
                        </p>
                      </>
                    ) : (
                      <p className="mt-1 text-xs text-[#D4E8DD]">
                        Disponible ({hoveredMarker.capacity} sillas libres) ·
                        Haz clic para reservar
                      </p>
                    )}
                  </div>
                );
              })()}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="print:hidden">
        <div className={expanded ? 'hidden' : ''}>
          <section className="gala-panel-relief rounded-2xl px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold gala-text-relief tracking-tight">
                Croquis General del Salón Dorado
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#CBE2D6]">
                <span className="font-mono tabular-nums font-bold gala-text-phosphor-green">
                  {totals.occupiedTables} / {totals.totalTables}
                </span>
                <span>mesas ocupadas</span>
                <span aria-hidden="true" className="text-[#4BF4FF]">
                  ·
                </span>
                <span className="font-mono tabular-nums font-bold gala-text-phosphor-cyan">
                  {totals.assignedGuests.toLocaleString('es-ES')} /{' '}
                  {totals.totalCapacity.toLocaleString('es-ES')}
                </span>
                <span>sillas ocupadas</span>
                <span aria-hidden="true" className="text-[#4BF4FF]">
                  ·
                </span>
                <span className="font-mono tabular-nums font-bold gala-text-phosphor-gold">
                  {totals.spareSeatsInReserved.toLocaleString('es-ES')}
                </span>
                <span>sobrantes</span>
                <span aria-hidden="true" className="text-[#4BF4FF]">
                  ·
                </span>
                <span className="text-[#E6F4EC] font-medium">Testera A, Mesa B y Mesas 1 a 21</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 no-print">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="w-4 h-4 text-[#4DFFA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ubicar grado, invitado o mesa..."
                  aria-label="Ubicar grado, invitado o mesa en el croquis"
                  className="gala-input-relief w-full pl-9 pr-8 py-2 text-sm rounded-xl"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#B4CBC0] hover:text-[#4BF4FF]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {matchingSearchMarkers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const first = matchingSearchMarkers[0];
                    setFocusedZoneId(first.toldoId);
                    focusPoint(first.xPct, first.yPct, 185);
                  }}
                  className="gala-btn-3d inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#4BF4FF] bg-[#132224] hover:bg-[#192F32] border border-[#4BF4FF]/60 rounded-xl whitespace-nowrap shrink-0"
                >
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Centrar ({matchingSearchMarkers.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const testera = SALON_TABLE_MAP['testera-a'];
                  if (!testera) return;
                  onSelectTable({
                    tableId: testera.tableId,
                    toldoId: testera.sectionId,
                    toldoName: testera.sectionName,
                    tableNumber: testera.tableNumber,
                    tableLabel: testera.label,
                    capacity: getTableCapacity(testera.tableId, tableCapacities),
                  });
                }}
                className="gala-btn-gold-3d inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0"
              >
                <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Recorrer desde Testera</span>
              </button>

              {onPrint && (
                <button
                  type="button"
                  onClick={onPrint}
                  className="gala-btn-3d inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#F2FBF6] bg-[#18241E] hover:bg-[#21322A] border border-[#4DFFA6]/35 rounded-xl whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5 text-[#4BF4FF]" aria-hidden="true" />
                  <span>Imprimir</span>
                </button>
              )}

              <button
                type="button"
                onClick={openFullscreen}
                className="gala-btn-phosphor inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#F4FF57]" aria-hidden="true" />
                <span>Pantalla completa</span>
              </button>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#4DFFA6]/20 flex flex-wrap items-center justify-between gap-3 text-xs no-print">
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                role="group"
                aria-label="Filtrar mesas en el croquis"
                className="gala-well-inset inline-flex p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full"
              >
                {(
                  [
                    { id: 'todas', label: 'Todas' },
                    { id: 'ocupadas', label: `Ocupadas (${totals.occupiedTables})` },
                    { id: 'libres', label: `Libres (${totals.freeTables})` },
                    { id: 'sobrantes', label: 'Con sobrantes' },
                    { id: 'vip', label: 'Honor / VIP' },
                    { id: 'limpio', label: 'Solo croquis' },
                  ] as { id: CroquisFilter; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilter(opt.id)}
                    className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                      filter === opt.id
                        ? 'bg-gradient-to-b from-[#178B62] to-[#0D5B40] text-[#F4FF57] border border-[#4DFFA6]/75 shadow-[0_0_12px_-3px_rgba(77,255,166,0.55)]'
                        : 'text-[#B4CBC0] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {filter !== 'limpio' && (
                <div
                  role="group"
                  aria-label="Filtrar por forma de mesa"
                  className="gala-well-inset inline-flex p-1 rounded-xl"
                >
                  {(
                    [
                      { id: 'todas', label: 'Ambas formas' },
                      { id: 'round', label: 'Redondas' },
                      { id: 'rect', label: 'Rectangulares' },
                    ] as { id: ShapeFilter; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setShapeFilter(opt.id)}
                      className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                        shapeFilter === opt.id
                          ? 'bg-[#172821] text-[#4BF4FF] border border-[#4BF4FF]/60 shadow-[0_0_10px_-3px_rgba(75,244,255,0.45)]'
                          : 'text-[#B4CBC0] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="gala-well-inset inline-flex items-center gap-1.5 p-1 rounded-xl">
              <button
                type="button"
                onClick={zoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Alejar croquis"
                className="p-1.5 text-[#F2FBF6] hover:bg-[#192821] hover:text-[#4BF4FF] disabled:opacity-30 rounded-lg transition-colors"
              >
                <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <input
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={10}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="Nivel de zoom del croquis"
                className="w-20 sm:w-24 accent-[#4DFFA6] cursor-pointer"
              />
              <span className="font-mono tabular-nums text-xs font-bold gala-text-phosphor-cyan min-w-[40px] text-center">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={zoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Acercar croquis"
                className="p-1.5 text-[#F2FBF6] hover:bg-[#192821] hover:text-[#4BF4FF] disabled:opacity-30 rounded-lg transition-colors"
              >
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {(zoom !== 100 || focusedZoneId !== null) && (
                <button
                  type="button"
                  onClick={resetView}
                  aria-label="Restablecer vista al 100%"
                  className="p-1.5 text-[#B4CBC0] hover:text-[#F4FF57] hover:bg-[#192821] rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-[#4DFFA6]/20 flex flex-wrap items-center justify-between gap-3 text-xs no-print">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <span className="text-[#B4CBC0] font-semibold mr-1 shrink-0">Enfocar zona:</span>
              {SALON_FOCUS_ZONES.map((zone) => {
                const isFocused = focusedZoneId === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => handleFocusZone(zone.id)}
                    className={`gala-btn-3d px-2.5 py-1 rounded-lg font-bold whitespace-nowrap shrink-0 border ${
                      isFocused
                        ? 'bg-gradient-to-b from-[#179065] to-[#0D5F43] text-[#F4FF57] border-[#4DFFA6] shadow-[0_0_12px_-3px_rgba(77,255,166,0.55)]'
                        : 'bg-[#141E19] text-[#D8ECE1] border-[#4DFFA6]/25 hover:border-[#4BF4FF]/60 hover:text-white'
                    }`}
                  >
                    {zone.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3.5 text-[#CBE2D6]">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-full bg-[#0B6345] border-2 border-[#4DFFA6] shadow-[0_0_8px_rgba(77,255,166,0.65)]"
                />
                Redonda ocup.
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="w-4 h-2.5 rounded-[3px] bg-[#0B6345] border-2 border-[#4DFFA6] shadow-[0_0_8px_rgba(77,255,166,0.65)]"
                />
                Rectangular ocup.
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-full bg-white border-2 border-[#38C8E0]"
                />
                Libre
              </span>
            </div>
          </div>
        </section>

        <div className="mt-4 gala-panel-relief rounded-xl px-4 py-2.5 text-xs text-[#F2FBF6] flex flex-wrap items-center justify-between gap-2 min-h-[44px] no-print">
          {hoveredMarker ? (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-mono tabular-nums font-bold gala-text-phosphor-gold">
                {hoveredMarker.label} · {hoveredMarker.toldoName}
              </span>
              <span aria-hidden="true" className="text-[#4BF4FF]">
                ·
              </span>
              {hoveredAssignment ? (
                <>
                  <span className="font-bold text-white whitespace-normal break-words leading-snug">
                    {formatSharedOccupantsSummary(hoveredAssignment)}
                  </span>
                  <span aria-hidden="true" className="text-[#4BF4FF]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums font-bold gala-text-phosphor-green">
                    {hoveredAssignment.guestsCount}/{hoveredMarker.capacity} sillas
                  </span>
                  <span aria-hidden="true" className="text-[#4BF4FF]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums font-bold gala-text-phosphor-gold">
                    {formatRemainingSeats(
                      getRemainingSeats(
                        hoveredAssignment.guestsCount,
                        hoveredMarker.capacity
                      )
                    )}
                  </span>
                </>
              ) : (
                <span className="text-[#D4E8DD]">
                  Disponible ({hoveredMarker.capacity} sillas) · Haz clic para
                  reservar
                </span>
              )}
            </div>
          ) : (
            <span className="text-[#D4E8DD]">
              Haz clic en cualquier mesa (Testera A, Mesa B o Mesas 1 a 21) para
              ver su nómina de invitados, editar o agregar reservas.
            </span>
          )}

          {zoom > 100 && (
            <span className="inline-flex items-center gap-1.5 font-semibold gala-text-phosphor-cyan whitespace-nowrap shrink-0">
              <Hand className="w-3.5 h-3.5" aria-hidden="true" />
              Arrastra para desplazar
            </span>
          )}
        </div>

        <div className="mt-4 w-[calc(100vw-2rem)] sm:w-[calc(100vw-4rem)] max-w-[1600px] relative left-1/2 -translate-x-1/2">
          {renderCroquisCanvas(false)}
        </div>
        </div>

        {expanded && (
          <div
            className="fixed inset-0 z-50 bg-[#050807]/38 backdrop-blur-[2px] p-2 sm:p-3 flex flex-col gap-2 no-print"
            role="dialog"
            aria-modal="true"
            aria-label="Croquis del Salón Dorado en pantalla completa"
          >
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 gala-panel-relief rounded-xl px-3.5 py-2 text-xs text-[#F2FBF6]">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                <span className="font-display text-base sm:text-lg font-bold gala-text-relief whitespace-nowrap">
                  Croquis Completo del Salón Dorado
                </span>
                <span aria-hidden="true" className="text-[#4BF4FF]">
                  ·
                </span>
                <span className="font-mono tabular-nums gala-text-phosphor-green font-bold whitespace-nowrap">
                  {totals.occupiedTables}/{totals.totalTables} ocupadas
                </span>
                {hoveredMarker && (
                  <>
                    <span aria-hidden="true" className="text-[#4BF4FF]">
                      ·
                    </span>
                    <span className="font-mono tabular-nums font-bold gala-text-phosphor-gold whitespace-normal break-words leading-snug">
                      {hoveredMarker.label}:{' '}
                      {hoveredAssignment
                        ? `${formatSharedOccupantsSummary(hoveredAssignment)} (${hoveredAssignment.guestsCount}/${hoveredMarker.capacity})`
                        : 'Disponible'}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {fullscreenZoom !== 100 && (
                  <button
                    type="button"
                    onClick={resetView}
                    className="gala-btn-gold-3d inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ver todo</span>
                  </button>
                )}

                <div className="gala-well-inset inline-flex items-center gap-1 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={zoomOut}
                    disabled={fullscreenZoom <= MIN_ZOOM}
                    aria-label="Alejar"
                    className="p-1.5 text-white hover:bg-[#192821] hover:text-[#4BF4FF] disabled:opacity-30 rounded"
                  >
                    <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span className="px-2 font-mono tabular-nums text-xs font-bold gala-text-phosphor-cyan min-w-[44px] text-center">
                    {fullscreenZoom}%
                  </span>
                  <button
                    type="button"
                    onClick={zoomIn}
                    disabled={fullscreenZoom >= MAX_ZOOM}
                    aria-label="Acercar"
                    className="p-1.5 text-white hover:bg-[#192821] hover:text-[#4BF4FF] disabled:opacity-30 rounded"
                  >
                    <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={closeFullscreen}
                  className="gala-btn-phosphor inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-[#F4FF57]" aria-hidden="true" />
                  <span>Cerrar pantalla completa</span>
                </button>
              </div>
            </div>

            {renderCroquisCanvas(true)}
          </div>
        )}
      </div>

      <CroquisPrintReport
        assignments={assignments}
        tableCapacities={tableCapacities}
        toldoStats={toldoStats}
        totals={totals}
      />
    </>
  );
}
