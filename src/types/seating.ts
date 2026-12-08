export type TableTag = 'estandar' | 'vip' | 'familia' | 'honor';

export type StatusFilter = 'todas' | 'libres' | 'ocupadas' | 'sobrantes' | 'vip';

export type ActiveView = 'croquis' | 'invitados' | 'resumen' | 'control';

export interface ControlPanelConfig {
  passwordHash: string;
  passwordSalt: string;
  reservationsLocked: boolean;
  editRequiresAdmin: boolean;
  eventNotice: string;
  updatedAt: number;
}

export interface TableBooking {
  guestName: string;
  guestsCount: number;
  tag: TableTag;
  notes: string;
}

export interface TableAssignment {
  guestName: string;
  guestsCount: number;
  tag: TableTag;
  notes: string;
  reservations: TableBooking[];
  updatedAt: number;
}

export type AssignmentsMap = Record<string, TableAssignment>;

export type SalonTableShape = 'round' | 'rect-h' | 'rect-v' | 'testera';

export interface SalonTableDefinition {
  tableId: string;
  code: string;
  label: string;
  sectionId: number;
  sectionName: string;
  tableNumber: number;
  shape: SalonTableShape;
  capacity: number;
}

export interface ToldoConfig {
  id: number;
  name: string;
  type: 'mesas' | 'pista';
  mesas?: number;
  personas?: number;
  subtitle?: string;
}

export interface TableSelection {
  tableId: string;
  toldoId: number;
  toldoName: string;
  tableNumber: number;
  tableLabel?: string;
  capacity?: number;
}

export const SEATS_PER_TABLE = 10;
export const DEFAULT_SEATS_PER_TABLE = SEATS_PER_TABLE;
export const MIN_SEATS_PER_TABLE = 1;
export const MAX_SEATS_PER_TABLE = 20;
export const MAX_GUEST_NAME_LENGTH = 140;
export const MAX_COMBINED_GUEST_NAME_LENGTH = 2400;
export const MAX_NOTES_LENGTH = 400;
export const MAX_COMBINED_NOTES_LENGTH = 2400;
export const MAX_EVENT_NOTICE_LENGTH = 180;

export const SALON_TABLES: SalonTableDefinition[] = [
  {
    tableId: 'testera-a',
    code: 'A',
    label: 'Testera A',
    sectionId: 1,
    sectionName: 'SALÓN PRINCIPAL',
    tableNumber: 0,
    shape: 'testera',
    capacity: 11,
  },
  {
    tableId: 'mesa-b',
    code: 'B',
    label: 'Mesa B',
    sectionId: 1,
    sectionName: 'SALÓN PRINCIPAL',
    tableNumber: -1,
    shape: 'rect-h',
    capacity: 11,
  },
  { tableId: 'mesa-1', code: '1', label: 'Mesa 1', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 1, shape: 'round', capacity: 10 },
  { tableId: 'mesa-2', code: '2', label: 'Mesa 2', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 2, shape: 'round', capacity: 10 },
  { tableId: 'mesa-3', code: '3', label: 'Mesa 3', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 3, shape: 'round', capacity: 10 },
  { tableId: 'mesa-4', code: '4', label: 'Mesa 4', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 4, shape: 'rect-h', capacity: 10 },
  { tableId: 'mesa-5', code: '5', label: 'Mesa 5', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 5, shape: 'round', capacity: 10 },
  { tableId: 'mesa-6', code: '6', label: 'Mesa 6', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 6, shape: 'round', capacity: 10 },
  { tableId: 'mesa-7', code: '7', label: 'Mesa 7', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 7, shape: 'rect-h', capacity: 10 },
  { tableId: 'mesa-8', code: '8', label: 'Mesa 8', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 8, shape: 'round', capacity: 10 },
  { tableId: 'mesa-9', code: '9', label: 'Mesa 9', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 9, shape: 'round', capacity: 10 },
  { tableId: 'mesa-10', code: '10', label: 'Mesa 10', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 10, shape: 'round', capacity: 10 },
  { tableId: 'mesa-11', code: '11', label: 'Mesa 11', sectionId: 1, sectionName: 'SALÓN PRINCIPAL', tableNumber: 11, shape: 'rect-h', capacity: 10 },
  { tableId: 'mesa-12', code: '12', label: 'Mesa 12', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 12, shape: 'rect-v', capacity: 10 },
  { tableId: 'mesa-13', code: '13', label: 'Mesa 13', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 13, shape: 'rect-v', capacity: 10 },
  { tableId: 'mesa-14', code: '14', label: 'Mesa 14', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 14, shape: 'round', capacity: 10 },
  { tableId: 'mesa-15', code: '15', label: 'Mesa 15', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 15, shape: 'round', capacity: 10 },
  { tableId: 'mesa-16', code: '16', label: 'Mesa 16', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 16, shape: 'rect-v', capacity: 10 },
  { tableId: 'mesa-17', code: '17', label: 'Mesa 17', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 17, shape: 'rect-v', capacity: 10 },
  { tableId: 'mesa-18', code: '18', label: 'Mesa 18', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 18, shape: 'round', capacity: 11 },
  { tableId: 'mesa-19', code: '19', label: 'Mesa 19', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 19, shape: 'round', capacity: 10 },
  { tableId: 'mesa-20', code: '20', label: 'Mesa 20', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 20, shape: 'rect-v', capacity: 10 },
  { tableId: 'mesa-21', code: '21', label: 'Mesa 21', sectionId: 2, sectionName: 'ANEXO DERECHO', tableNumber: 21, shape: 'rect-v', capacity: 10 },
];

export const SALON_TABLE_MAP: Record<string, SalonTableDefinition> = Object.fromEntries(
  SALON_TABLES.map((t) => [t.tableId, t])
);

export const VALID_TABLE_ID_REGEX = /^(testera-a|mesa-b|mesa-(?:[1-9]|1\d|2[01]))$/;
export const VALID_TOLDO_IDS = new Set([1, 2]);

export function getTableDefinition(tableId: string): SalonTableDefinition | undefined {
  return SALON_TABLE_MAP[tableId];
}

export function getTableCapacity(
  tableId: string,
  customCapacities?: Record<string, number>
): number {
  const base = SALON_TABLE_MAP[tableId]?.capacity ?? SEATS_PER_TABLE;
  const custom = customCapacities?.[tableId];
  if (typeof custom === 'number' && Number.isFinite(custom)) {
    return Math.min(MAX_SEATS_PER_TABLE, Math.max(MIN_SEATS_PER_TABLE, Math.round(custom)));
  }
  return base;
}

export function getTableDisplayName(tableId: string): string {
  return SALON_TABLE_MAP[tableId]?.label ?? tableId;
}

const TAG_PRIORITY: Record<TableTag, number> = {
  honor: 4,
  vip: 3,
  familia: 2,
  estandar: 1,
};

export function getRemainingSeats(
  occupiedSeats: number,
  capacity = SEATS_PER_TABLE
): number {
  const clamped = Math.min(
    capacity,
    Math.max(0, Math.round(occupiedSeats))
  );
  return capacity - clamped;
}

export function formatRemainingSeats(remaining: number): string {
  if (remaining <= 0) return 'Mesa completa';
  if (remaining === 1) return 'Sobra 1 silla';
  return `Sobran ${remaining} sillas`;
}

export function toReservationUpper(value: string): string {
  return value.toLocaleUpperCase('es-ES');
}

export function getTableBookings(assignment?: TableAssignment): TableBooking[] {
  if (!assignment) return [];
  if (
    Array.isArray(assignment.reservations) &&
    assignment.reservations.length > 0
  ) {
    return assignment.reservations.map((b) => ({
      ...b,
      guestName: toReservationUpper(b.guestName),
      notes: toReservationUpper(b.notes),
    }));
  }
  return [
    {
      guestName: toReservationUpper(assignment.guestName),
      guestsCount: assignment.guestsCount,
      tag: assignment.tag,
      notes: toReservationUpper(assignment.notes),
    },
  ];
}

export function hasVipOrHonorBooking(assignment?: TableAssignment): boolean {
  if (!assignment) return false;
  if (assignment.tag === 'vip' || assignment.tag === 'honor') return true;
  return getTableBookings(assignment).some(
    (b) => b.tag === 'vip' || b.tag === 'honor'
  );
}

export function summarizeBookings(
  bookings: TableBooking[],
  maxSeats = MAX_SEATS_PER_TABLE
): {
  guestName: string;
  guestsCount: number;
  tag: TableTag;
  notes: string;
  reservations: TableBooking[];
} {
  const cleaned = bookings
    .map((b) => ({
      guestName: toReservationUpper(b.guestName.trim()).slice(
        0,
        MAX_GUEST_NAME_LENGTH
      ),
      guestsCount: Math.min(
        maxSeats,
        Math.max(MIN_SEATS_PER_TABLE, Math.round(b.guestsCount))
      ),
      tag: b.tag,
      notes: toReservationUpper(b.notes.trim()).slice(0, MAX_NOTES_LENGTH),
    }))
    .filter((b) => b.guestName.length > 0);

  const totalSeats = cleaned.reduce((sum, b) => sum + b.guestsCount, 0);
  const combinedName = toReservationUpper(
    cleaned.map((b) => b.guestName).join(' + ')
  ).slice(0, MAX_COMBINED_GUEST_NAME_LENGTH);

  let primaryTag: TableTag = 'estandar';
  for (const b of cleaned) {
    if (TAG_PRIORITY[b.tag] > TAG_PRIORITY[primaryTag]) {
      primaryTag = b.tag;
    }
  }

  const combinedNotes = toReservationUpper(
    cleaned.length === 1
      ? cleaned[0].notes
      : cleaned
          .filter((b) => b.notes.length > 0)
          .map((b) => `${b.guestName}: ${b.notes}`)
          .join(' | ')
  ).slice(0, MAX_COMBINED_NOTES_LENGTH);

  return {
    guestName: combinedName,
    guestsCount: totalSeats,
    tag: primaryTag,
    notes: combinedNotes,
    reservations: cleaned,
  };
}

export function formatSharedOccupantsSummary(
  assignment: TableAssignment
): string {
  const bookings = getTableBookings(assignment);
  if (bookings.length <= 1) return assignment.guestName;
  return bookings
    .map((b) => `${b.guestName} (${b.guestsCount})`)
    .join(' + ');
}

export const TAG_LABELS: Record<TableTag, string> = {
  estandar: 'Estándar',
  vip: 'VIP',
  familia: 'Familia',
  honor: 'Mesa de Honor',
};

const mainHallTables = SALON_TABLES.filter((t) => t.sectionId === 1);
const annexTables = SALON_TABLES.filter((t) => t.sectionId === 2);

export const TOLDOS_CONFIG: ToldoConfig[] = [
  {
    id: 1,
    name: 'SALÓN PRINCIPAL',
    type: 'mesas',
    mesas: mainHallTables.length,
    personas: mainHallTables.reduce((acc, t) => acc + t.capacity, 0),
    subtitle: 'Testera A, Mesa B y Mesas 1 a 11',
  },
  {
    id: 4,
    name: 'PISTA DE BAILE',
    type: 'pista',
    subtitle: 'Pista central · Conjunto musical',
  },
  {
    id: 2,
    name: 'ANEXO DERECHO',
    type: 'mesas',
    mesas: annexTables.length,
    personas: annexTables.reduce((acc, t) => acc + t.capacity, 0),
    subtitle: 'Mesas 12 a 21 · Sector Ingreso',
  },
];

export const SEATING_TOLDOS = TOLDOS_CONFIG.filter((t) => t.type === 'mesas');

export const TOTAL_TABLES = SALON_TABLES.length;

export const TOTAL_CAPACITY = SALON_TABLES.reduce(
  (acc, t) => acc + t.capacity,
  0
);

export function buildTableId(toldoId: number, tableNumber: number): string {
  if (toldoId === 1 && tableNumber === 0) return 'testera-a';
  if (toldoId === 1 && tableNumber === -1) return 'mesa-b';
  return `mesa-${tableNumber}`;
}

export function parseTableId(
  tableId: string
): { toldoId: number; tableNumber: number } | null {
  const def = SALON_TABLE_MAP[tableId];
  if (!def) return null;
  return {
    toldoId: def.sectionId,
    tableNumber: def.tableNumber,
  };
}
