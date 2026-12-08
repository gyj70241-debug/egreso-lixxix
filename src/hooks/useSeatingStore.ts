import { useCallback, useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { buildPreloadedAssignments } from '../data/preloadedGuests';
import {
  AssignmentsMap,
  DEFAULT_SEATS_PER_TABLE,
  MAX_COMBINED_GUEST_NAME_LENGTH,
  MAX_GUEST_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MIN_SEATS_PER_TABLE,
  SALON_TABLES,
  SEATING_TOLDOS,
  TOTAL_CAPACITY,
  TOTAL_TABLES,
  TableAssignment,
  TableBooking,
  TableTag,
  VALID_TABLE_ID_REGEX,
  VALID_TOLDO_IDS,
  formatRemainingSeats,
  getRemainingSeats,
  getTableBookings,
  getTableCapacity,
  getTableDisplayName,
  hasVipOrHonorBooking,
  parseTableId,
  summarizeBookings,
  toReservationUpper,
} from '../types/seating';

export const SEATING_STORE_VERSION = 2;
const STORAGE_KEY = 'plano_gala_salon_dorado_v2';
const VALID_TAGS: TableTag[] = ['estandar', 'vip', 'familia', 'honor'];

export interface ToastMessage {
  id: number;
  text: string;
  canUndo?: boolean;
}

export interface ToldoStats {
  toldoId: number;
  toldoName: string;
  totalTables: number;
  occupiedTables: number;
  freeTables: number;
  assignedGuests: number;
  spareSeatsInReserved: number;
  capacity: number;
  vipTables: number;
  occupancyRate: number;
}

interface UndoEntry {
  tableId: string;
  assignment: TableAssignment;
}

function sanitizeBooking(raw: unknown, maxSeats: number): TableBooking | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<TableBooking>;
  const guestName =
    typeof obj.guestName === 'string'
      ? toReservationUpper(obj.guestName.trim()).slice(0, MAX_GUEST_NAME_LENGTH)
      : '';
  if (!guestName) return null;
  const rawCount = Number(obj.guestsCount);
  const guestsCount = Number.isFinite(rawCount)
    ? Math.min(maxSeats, Math.max(MIN_SEATS_PER_TABLE, Math.round(rawCount)))
    : DEFAULT_SEATS_PER_TABLE;
  const tag: TableTag =
    typeof obj.tag === 'string' && VALID_TAGS.includes(obj.tag as TableTag)
      ? (obj.tag as TableTag)
      : 'estandar';
  const notes =
    typeof obj.notes === 'string'
      ? toReservationUpper(obj.notes.trim()).slice(0, MAX_NOTES_LENGTH)
      : '';

  return { guestName, guestsCount, tag, notes };
}

function parseDocToAssignment(
  data: Record<string, unknown>,
  maxSeats: number
): TableAssignment | null {
  let bookings: TableBooking[] = [];

  if (Array.isArray(data.reservations) && data.reservations.length > 0) {
    let runningSeats = 0;
    for (const item of data.reservations) {
      const clean = sanitizeBooking(item, maxSeats);
      if (!clean) continue;
      if (runningSeats + clean.guestsCount > maxSeats) continue;
      bookings.push(clean);
      runningSeats += clean.guestsCount;
      if (bookings.length >= maxSeats) break;
    }
  }

  if (bookings.length === 0) {
    const guestName =
      typeof data.guestName === 'string'
        ? toReservationUpper(data.guestName.trim()).slice(
            0,
            MAX_COMBINED_GUEST_NAME_LENGTH
          )
        : '';
    if (!guestName) return null;
    const rawCount = Number(data.guestsCount);
    const guestsCount = Number.isFinite(rawCount)
      ? Math.min(maxSeats, Math.max(MIN_SEATS_PER_TABLE, Math.round(rawCount)))
      : Math.min(maxSeats, DEFAULT_SEATS_PER_TABLE);
    const tag: TableTag =
      typeof data.tag === 'string' && VALID_TAGS.includes(data.tag as TableTag)
        ? (data.tag as TableTag)
        : 'estandar';
    const notes =
      typeof data.notes === 'string'
        ? toReservationUpper(data.notes.trim()).slice(0, MAX_NOTES_LENGTH)
        : '';
    bookings = [{ guestName, guestsCount, tag, notes }];
  }

  const summary = summarizeBookings(bookings, maxSeats);
  if (!summary.guestName || summary.guestsCount < 1) return null;

  return {
    guestName: summary.guestName,
    guestsCount: summary.guestsCount,
    tag: summary.tag,
    notes: summary.notes,
    reservations: summary.reservations,
    updatedAt:
      typeof data.updatedAt === 'number' && Number.isFinite(data.updatedAt)
        ? data.updatedAt
        : Date.now(),
  };
}

function sanitizeAssignmentsMap(raw: unknown): AssignmentsMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: AssignmentsMap = {};

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_TABLE_ID_REGEX.test(key)) continue;
    const cap = getTableCapacity(key);

    if (typeof value === 'string' && value.trim()) {
      const booking: TableBooking = {
        guestName: toReservationUpper(value.trim()).slice(
          0,
          MAX_GUEST_NAME_LENGTH
        ),
        guestsCount: Math.min(cap, DEFAULT_SEATS_PER_TABLE),
        tag: 'estandar',
        notes: '',
      };
      result[key] = {
        ...booking,
        reservations: [booking],
        updatedAt: Date.now(),
      };
      continue;
    }

    if (value && typeof value === 'object') {
      const parsed = parseDocToAssignment(
        value as Record<string, unknown>,
        cap
      );
      if (parsed) {
        result[key] = parsed;
      }
    }
  }

  return result;
}

interface SeatingState {
  assignments: AssignmentsMap;
  seedVersion: number;
  toast: ToastMessage | null;
  undoEntries: UndoEntry[] | null;
  showToast: (text: string, canUndo?: boolean) => void;
  dismissToast: () => void;
  setUndoEntries: (entries: UndoEntry[] | null) => void;
  setAssignments: (next: AssignmentsMap) => void;
}

let toastTimeoutId: number | null = null;

export const useSeatingZustandStore = create<SeatingState>()(
  persist(
    (set) => ({
      assignments: buildPreloadedAssignments(),
      seedVersion: SEATING_STORE_VERSION,
      toast: null,
      undoEntries: null,

      showToast: (text, canUndo = false) => {
        if (toastTimeoutId !== null && typeof window !== 'undefined') {
          window.clearTimeout(toastTimeoutId);
        }
        set({ toast: { id: Date.now(), text, canUndo } });
        if (typeof window !== 'undefined') {
          toastTimeoutId = window.setTimeout(() => {
            set({ toast: null, undoEntries: null });
            toastTimeoutId = null;
          }, 5500);
        }
      },

      dismissToast: () => {
        if (toastTimeoutId !== null && typeof window !== 'undefined') {
          window.clearTimeout(toastTimeoutId);
          toastTimeoutId = null;
        }
        set({ toast: null });
      },

      setUndoEntries: (entries) => set({ undoEntries: entries }),

      setAssignments: (next) => set({ assignments: next }),
    }),
    {
      name: STORAGE_KEY,
      version: SEATING_STORE_VERSION,
      storage: createJSONStorage(() => window.localStorage),
      partialize: (state) => ({
        assignments: state.assignments,
        seedVersion: state.seedVersion,
      }),
      migrate: (_persistedState, version) => {
        // Carga inicial limpia por versión: cualquier estado previo de otra versión
        // se reinicializa limpiamente con la nómina oficial del PDF del Salón Dorado.
        if (version !== SEATING_STORE_VERSION) {
          return {
            assignments: buildPreloadedAssignments(),
            seedVersion: SEATING_STORE_VERSION,
          };
        }
        return _persistedState as {
          assignments: AssignmentsMap;
          seedVersion: number;
        };
      },
    }
  )
);

export function useSeatingStore() {
  const assignments = useSeatingZustandStore((s) => s.assignments);
  const toast = useSeatingZustandStore((s) => s.toast);
  const undoEntries = useSeatingZustandStore((s) => s.undoEntries);
  const showToast = useSeatingZustandStore((s) => s.showToast);
  const dismissToast = useSeatingZustandStore((s) => s.dismissToast);
  const setUndoEntries = useSeatingZustandStore((s) => s.setUndoEntries);
  const setAssignments = useSeatingZustandStore((s) => s.setAssignments);

  useEffect(() => {
    return () => {
      if (toastTimeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(toastTimeoutId);
        toastTimeoutId = null;
      }
    };
  }, []);

  const addBookingToTable = useCallback(
    async (
      tableId: string,
      booking: TableBooking,
      label: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!VALID_TABLE_ID_REGEX.test(tableId)) {
        return { ok: false, error: 'Mesa inválida.' };
      }

      const capacity = getTableCapacity(tableId);
      const cleanBooking = sanitizeBooking(booking, capacity);
      if (!cleanBooking) {
        return { ok: false, error: 'Ingresa un nombre válido.' };
      }

      const existing = assignments[tableId];
      const currentBookings = existing ? getTableBookings(existing) : [];
      const currentTotal = currentBookings.reduce(
        (sum, b) => sum + b.guestsCount,
        0
      );
      const available = capacity - currentTotal;

      if (available <= 0) {
        return {
          ok: false,
          error: `Esta mesa ya fue completada (${capacity}/${capacity} sillas).`,
        };
      }
      if (cleanBooking.guestsCount > available) {
        return {
          ok: false,
          error:
            available === 1
              ? 'Solo queda 1 silla disponible en esta mesa.'
              : `Solo quedan ${available} sillas disponibles en esta mesa.`,
        };
      }

      const nextBookings = [...currentBookings, cleanBooking];
      const summary = summarizeBookings(nextBookings, capacity);
      const wasSharedAddition = Boolean(existing);

      setAssignments({
        ...assignments,
        [tableId]: {
          guestName: summary.guestName,
          guestsCount: summary.guestsCount,
          tag: summary.tag,
          notes: summary.notes,
          reservations: summary.reservations,
          updatedAt: Date.now(),
        },
      });
      setUndoEntries(null);

      const remaining = getRemainingSeats(summary.guestsCount, capacity);
      showToast(
        wasSharedAddition
          ? remaining === 0
            ? `${cleanBooking.guestName} completó ${label} (${capacity}/${capacity} sillas)`
            : `${cleanBooking.guestName} (+${cleanBooking.guestsCount}) sumado a ${label} (${summary.guestsCount}/${capacity} · ${formatRemainingSeats(
                remaining
              ).toLowerCase()})`
          : `${label} reservada para ${cleanBooking.guestName} (${summary.guestsCount}/${capacity} · ${formatRemainingSeats(
              remaining
            ).toLowerCase()})`
      );
      return { ok: true };
    },
    [assignments, setAssignments, setUndoEntries, showToast]
  );

  const updateBookingAtIndex = useCallback(
    async (
      tableId: string,
      bookingIndex: number,
      updatedBooking: TableBooking,
      label: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!VALID_TABLE_ID_REGEX.test(tableId)) {
        return { ok: false, error: 'Mesa inválida.' };
      }
      const existing = assignments[tableId];
      if (!existing) return { ok: false, error: 'La mesa no está reservada.' };

      const capacity = getTableCapacity(tableId);
      const currentBookings = getTableBookings(existing);
      if (bookingIndex < 0 || bookingIndex >= currentBookings.length) {
        return { ok: false, error: 'Reserva no encontrada.' };
      }

      const clean = sanitizeBooking(updatedBooking, capacity);
      if (!clean) {
        return { ok: false, error: 'Ingresa un nombre válido.' };
      }

      const otherSeats = currentBookings.reduce(
        (sum, b, idx) => (idx === bookingIndex ? sum : sum + b.guestsCount),
        0
      );
      if (otherSeats + clean.guestsCount > capacity) {
        const maxAllowed = capacity - otherSeats;
        return {
          ok: false,
          error: `Máximo ${maxAllowed} ${
            maxAllowed === 1 ? 'silla disponible' : 'sillas disponibles'
          } para esta reserva.`,
        };
      }

      const nextBookings = currentBookings.map((b, idx) =>
        idx === bookingIndex ? clean : b
      );
      const summary = summarizeBookings(nextBookings, capacity);

      setAssignments({
        ...assignments,
        [tableId]: {
          guestName: summary.guestName,
          guestsCount: summary.guestsCount,
          tag: summary.tag,
          notes: summary.notes,
          reservations: summary.reservations,
          updatedAt: Date.now(),
        },
      });
      setUndoEntries(null);

      const remaining = getRemainingSeats(summary.guestsCount, capacity);
      showToast(
        `${label} actualizada (${summary.guestsCount}/${capacity} · ${formatRemainingSeats(
          remaining
        ).toLowerCase()})`
      );
      return { ok: true };
    },
    [assignments, setAssignments, setUndoEntries, showToast]
  );

  const removeBookingAtIndex = useCallback(
    async (tableId: string, bookingIndex: number, label: string) => {
      const prev = assignments[tableId];
      if (!prev) return;

      const capacity = getTableCapacity(tableId);
      const currentBookings = getTableBookings(prev);
      if (bookingIndex < 0 || bookingIndex >= currentBookings.length) return;

      const removed = currentBookings[bookingIndex];
      const remainingBookings = currentBookings.filter(
        (_, idx) => idx !== bookingIndex
      );

      if (remainingBookings.length === 0) {
        const next = { ...assignments };
        delete next[tableId];
        setAssignments(next);
        setUndoEntries([{ tableId, assignment: prev }]);
        showToast(`${label} liberada`, true);
      } else {
        const summary = summarizeBookings(remainingBookings, capacity);
        setAssignments({
          ...assignments,
          [tableId]: {
            guestName: summary.guestName,
            guestsCount: summary.guestsCount,
            tag: summary.tag,
            notes: summary.notes,
            reservations: summary.reservations,
            updatedAt: Date.now(),
          },
        });
        setUndoEntries(null);
        showToast(
          `Se quitó a ${removed.guestName} de ${label} (${summary.guestsCount}/${capacity} sillas ocupadas)`
        );
      }
    },
    [assignments, setAssignments, setUndoEntries, showToast]
  );

  const freeTable = useCallback(
    async (tableId: string, label: string) => {
      const prev = assignments[tableId];
      if (!prev) return;

      const next = { ...assignments };
      delete next[tableId];
      setAssignments(next);
      setUndoEntries([{ tableId, assignment: prev }]);
      showToast(`${label} liberada`, true);
    },
    [assignments, setAssignments, setUndoEntries, showToast]
  );

  const clearAllAssignments = useCallback(async () => {
    const entries = Object.entries(assignments);
    if (entries.length === 0) return;

    const undoList: UndoEntry[] = entries.map(([tableId, assignment]) => ({
      tableId,
      assignment,
    }));
    setAssignments({});
    setUndoEntries(undoList);
    showToast('Se liberaron todas las mesas del salón', true);
  }, [assignments, setAssignments, setUndoEntries, showToast]);

  const undoLastRemoval = useCallback(async () => {
    if (!undoEntries || undoEntries.length === 0) return;
    const next = { ...assignments };
    for (const item of undoEntries) {
      if (!next[item.tableId]) {
        next[item.tableId] = item.assignment;
      }
    }
    setAssignments(next);
    setUndoEntries(null);
    showToast('Reserva restaurada');
  }, [assignments, setAssignments, setUndoEntries, showToast, undoEntries]);

  const moveOrSwapTable = useCallback(
    async (sourceTableId: string, targetTableId: string): Promise<boolean> => {
      if (sourceTableId === targetTableId) return false;
      if (
        !VALID_TABLE_ID_REGEX.test(sourceTableId) ||
        !VALID_TABLE_ID_REGEX.test(targetTableId)
      ) {
        return false;
      }

      const sourceEntry = assignments[sourceTableId];
      if (!sourceEntry) return false;

      const targetCap = getTableCapacity(targetTableId);
      const sourceCap = getTableCapacity(sourceTableId);
      const targetEntry = assignments[targetTableId];

      if (sourceEntry.guestsCount > targetCap) {
        showToast(
          `${getTableDisplayName(targetTableId)} admite máximo ${targetCap} sillas.`
        );
        return false;
      }
      if (targetEntry && targetEntry.guestsCount > sourceCap) {
        showToast(
          `${getTableDisplayName(sourceTableId)} admite máximo ${sourceCap} sillas.`
        );
        return false;
      }

      const next = { ...assignments };
      if (targetEntry) {
        next[sourceTableId] = { ...targetEntry, updatedAt: Date.now() };
        next[targetTableId] = { ...sourceEntry, updatedAt: Date.now() };
      } else {
        delete next[sourceTableId];
        next[targetTableId] = { ...sourceEntry, updatedAt: Date.now() };
      }

      setAssignments(next);
      setUndoEntries(null);
      showToast(
        targetEntry
          ? `Se intercambiaron las reservas entre ${getTableDisplayName(sourceTableId)} y ${getTableDisplayName(targetTableId)}`
          : `${sourceEntry.guestName} trasladado a ${getTableDisplayName(targetTableId)}`
      );
      return true;
    },
    [assignments, setAssignments, setUndoEntries, showToast]
  );

  const clearToldoAssignments = useCallback(
    async (toldoId: number, toldoName: string) => {
      if (!VALID_TOLDO_IDS.has(toldoId)) return;

      const next = { ...assignments };
      const undoList: UndoEntry[] = [];

      for (const [tableId, entry] of Object.entries(assignments)) {
        const parsed = parseTableId(tableId);
        if (parsed?.toldoId === toldoId) {
          delete next[tableId];
          undoList.push({ tableId, assignment: entry });
        }
      }

      if (undoList.length === 0) return;

      setAssignments(next);
      setUndoEntries(undoList);
      showToast(
        `Se liberaron ${undoList.length} ${
          undoList.length === 1 ? 'mesa' : 'mesas'
        } de ${toldoName}`,
        true
      );
    },
    [assignments, setAssignments, setUndoEntries, showToast]
  );

  const importBackupJson = useCallback(
    async (raw: unknown): Promise<{ ok: boolean; count: number; error?: string }> => {
      const sourceObj =
        raw &&
        typeof raw === 'object' &&
        'assignments' in raw &&
        (raw as { assignments?: unknown }).assignments &&
        typeof (raw as { assignments?: unknown }).assignments === 'object'
          ? (raw as { assignments: unknown }).assignments
          : raw;

      const sanitized = sanitizeAssignmentsMap(sourceObj);
      const entries = Object.entries(sanitized);
      if (entries.length === 0) {
        return {
          ok: false,
          count: 0,
          error: 'El archivo no contiene reservas válidas para este plano.',
        };
      }

      setAssignments({
        ...assignments,
        ...sanitized,
      });
      setUndoEntries(null);
      showToast(
        entries.length === 1
          ? 'Se restauró 1 reserva desde el respaldo'
          : `Se restauraron ${entries.length} reservas desde el respaldo`
      );
      return { ok: true, count: entries.length };
    },
    [assignments, setAssignments, setUndoEntries, showToast]
  );

  const importLocalReservations = useCallback(async () => {
    // El store Zustand ya opera localmente por versión
  }, []);

  const toldoStats = useMemo<ToldoStats[]>(() => {
    return SEATING_TOLDOS.map((toldo) => {
      const sectionTables = SALON_TABLES.filter(
        (t) => t.sectionId === toldo.id
      );
      const total = sectionTables.length;
      const capacity = sectionTables.reduce((acc, t) => acc + t.capacity, 0);
      let occupiedTables = 0;
      let assignedGuests = 0;
      let spareSeatsInReserved = 0;
      let vipTables = 0;

      for (const table of sectionTables) {
        const entry = assignments[table.tableId];
        if (entry) {
          occupiedTables += 1;
          assignedGuests += entry.guestsCount;
          spareSeatsInReserved += getRemainingSeats(
            entry.guestsCount,
            table.capacity
          );
          if (hasVipOrHonorBooking(entry)) {
            vipTables += 1;
          }
        }
      }

      return {
        toldoId: toldo.id,
        toldoName: toldo.name,
        totalTables: total,
        occupiedTables,
        freeTables: total - occupiedTables,
        assignedGuests,
        spareSeatsInReserved,
        capacity,
        vipTables,
        occupancyRate:
          total > 0 ? Math.round((occupiedTables / total) * 100) : 0,
      };
    });
  }, [assignments]);

  const totals = useMemo(() => {
    let occupiedTables = 0;
    let assignedGuests = 0;
    let spareSeatsInReserved = 0;
    let vipTables = 0;

    for (const stat of toldoStats) {
      occupiedTables += stat.occupiedTables;
      assignedGuests += stat.assignedGuests;
      spareSeatsInReserved += stat.spareSeatsInReserved;
      vipTables += stat.vipTables;
    }

    return {
      totalTables: TOTAL_TABLES,
      occupiedTables,
      freeTables: TOTAL_TABLES - occupiedTables,
      assignedGuests,
      spareSeatsInReserved,
      totalCapacity: TOTAL_CAPACITY,
      vipTables,
      occupancyRate:
        TOTAL_TABLES > 0 ? Math.round((occupiedTables / TOTAL_TABLES) * 100) : 0,
    };
  }, [toldoStats]);

  return {
    assignments,
    toldoStats,
    totals,
    loading: false,
    saving: false,
    toast,
    importableLocalCount: 0,
    showToast,
    dismissToast,
    addBookingToTable,
    updateBookingAtIndex,
    removeBookingAtIndex,
    freeTable,
    clearAllAssignments,
    clearToldoAssignments,
    moveOrSwapTable,
    importBackupJson,
    undoLastRemoval,
    importLocalReservations,
  };
}
