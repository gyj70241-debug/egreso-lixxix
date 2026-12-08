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
  MAX_SEATS_PER_TABLE,
  MIN_SEATS_PER_TABLE,
  SALON_TABLE_MAP,
  SALON_TABLES,
  SEATING_TOLDOS,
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

export const SEATING_STORE_VERSION = 8;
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

function sanitizeTableCapacities(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_TABLE_ID_REGEX.test(key)) continue;
    const num = Number(value);
    if (!Number.isFinite(num)) continue;
    const clamped = Math.min(
      MAX_SEATS_PER_TABLE,
      Math.max(MIN_SEATS_PER_TABLE, Math.round(num))
    );
    const baseCap = SALON_TABLE_MAP[key]?.capacity;
    if (baseCap !== undefined && clamped !== baseCap) {
      result[key] = clamped;
    }
  }
  return result;
}

function sanitizeAssignmentsMap(
  raw: unknown,
  customCapacities?: Record<string, number>
): AssignmentsMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: AssignmentsMap = {};

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_TABLE_ID_REGEX.test(key)) continue;
    const cap = Math.max(
      getTableCapacity(key, customCapacities),
      MAX_SEATS_PER_TABLE
    );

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
  tableCapacities: Record<string, number>;
  seedVersion: number;
  toast: ToastMessage | null;
  undoEntries: UndoEntry[] | null;
  showToast: (text: string, canUndo?: boolean) => void;
  dismissToast: () => void;
  setUndoEntries: (entries: UndoEntry[] | null) => void;
  setAssignments: (next: AssignmentsMap) => void;
  setTableCapacities: (next: Record<string, number>) => void;
}

let toastTimeoutId: number | null = null;

export const useSeatingZustandStore = create<SeatingState>()(
  persist(
    (set) => ({
      assignments: buildPreloadedAssignments(),
      tableCapacities: {},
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

      setTableCapacities: (next) => set({ tableCapacities: next }),
    }),
    {
      name: STORAGE_KEY,
      version: SEATING_STORE_VERSION,
      storage: createJSONStorage(() => window.localStorage),
      partialize: (state) => ({
        assignments: state.assignments,
        tableCapacities: state.tableCapacities,
        seedVersion: state.seedVersion,
      }),
      migrate: (_persistedState, version) => {
        if (
          version >= 2 &&
          version <= 7 &&
          _persistedState &&
          typeof _persistedState === 'object' &&
          'assignments' in _persistedState
        ) {
          const nextCapacities = sanitizeTableCapacities(
            (_persistedState as { tableCapacities?: unknown }).tableCapacities
          );
          const nextAssignments = sanitizeAssignmentsMap(
            (_persistedState as { assignments?: unknown }).assignments,
            nextCapacities
          );

          const swapPair = (a: string, b: string) => {
            const valA = nextAssignments[a];
            const valB = nextAssignments[b];
            if (valB) {
              nextAssignments[a] = valB;
            } else {
              delete nextAssignments[a];
            }
            if (valA) {
              nextAssignments[b] = valA;
            } else {
              delete nextAssignments[b];
            }
          };

          if (version === 3) {
            swapPair('mesa-21', 'mesa-13');
            swapPair('mesa-20', 'mesa-12');
          } else if (version === 4) {
            swapPair('mesa-20', 'mesa-12');
          }

          const freshPreloaded = buildPreloadedAssignments();
          if (version < 6 && freshPreloaded['testera-a']) {
            nextAssignments['testera-a'] = freshPreloaded['testera-a'];
          }
          if (version < 7 && freshPreloaded['mesa-b']) {
            nextAssignments['mesa-b'] = freshPreloaded['mesa-b'];
          }

          return {
            assignments: nextAssignments,
            tableCapacities: nextCapacities,
            seedVersion: SEATING_STORE_VERSION,
          };
        }

        if (version !== SEATING_STORE_VERSION) {
          return {
            assignments: buildPreloadedAssignments(),
            tableCapacities: {},
            seedVersion: SEATING_STORE_VERSION,
          };
        }
        return _persistedState as {
          assignments: AssignmentsMap;
          tableCapacities: Record<string, number>;
          seedVersion: number;
        };
      },
    }
  )
);

export function useSeatingStore() {
  const assignments = useSeatingZustandStore((s) => s.assignments);
  const tableCapacities = useSeatingZustandStore((s) => s.tableCapacities);
  const toast = useSeatingZustandStore((s) => s.toast);
  const undoEntries = useSeatingZustandStore((s) => s.undoEntries);
  const showToast = useSeatingZustandStore((s) => s.showToast);
  const dismissToast = useSeatingZustandStore((s) => s.dismissToast);
  const setUndoEntries = useSeatingZustandStore((s) => s.setUndoEntries);
  const setAssignments = useSeatingZustandStore((s) => s.setAssignments);
  const setTableCapacities = useSeatingZustandStore(
    (s) => s.setTableCapacities
  );

  useEffect(() => {
    return () => {
      if (toastTimeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(toastTimeoutId);
        toastTimeoutId = null;
      }
    };
  }, []);

  const setTableCapacity = useCallback(
    async (
      tableId: string,
      nextCapacity: number,
      label?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!VALID_TABLE_ID_REGEX.test(tableId)) {
        return { ok: false, error: 'Mesa inválida.' };
      }
      const existing = assignments[tableId];
      const occupied = existing?.guestsCount ?? 0;
      const minAllowed = Math.max(MIN_SEATS_PER_TABLE, occupied);
      const clamped = Math.min(
        MAX_SEATS_PER_TABLE,
        Math.max(minAllowed, Math.round(nextCapacity))
      );

      if (nextCapacity < occupied) {
        return {
          ok: false,
          error: `Ya hay ${occupied} sillas ocupadas en esta mesa.`,
        };
      }

      const baseCapacity = SALON_TABLE_MAP[tableId]?.capacity ?? DEFAULT_SEATS_PER_TABLE;
      const nextCaps = { ...tableCapacities };
      if (clamped === baseCapacity) {
        delete nextCaps[tableId];
      } else {
        nextCaps[tableId] = clamped;
      }

      setTableCapacities(nextCaps);
      if (label) {
        showToast(`${label}: capacidad ajustada a ${clamped} sillas`);
      }
      return { ok: true };
    },
    [assignments, setTableCapacities, showToast, tableCapacities]
  );

  const addBookingToTable = useCallback(
    async (
      tableId: string,
      booking: TableBooking,
      label: string,
      autoExpandCapacity = true
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!VALID_TABLE_ID_REGEX.test(tableId)) {
        return { ok: false, error: 'Mesa inválida.' };
      }

      const currentCap = getTableCapacity(tableId, tableCapacities);
      const existing = assignments[tableId];
      const currentBookings = existing ? getTableBookings(existing) : [];
      const currentTotal = currentBookings.reduce(
        (sum, b) => sum + b.guestsCount,
        0
      );

      const cleanBooking = sanitizeBooking(booking, MAX_SEATS_PER_TABLE);
      if (!cleanBooking) {
        return { ok: false, error: 'Ingresa un nombre válido.' };
      }

      const requiredTotal = currentTotal + cleanBooking.guestsCount;
      if (requiredTotal > MAX_SEATS_PER_TABLE) {
        const maxCanAdd = Math.max(0, MAX_SEATS_PER_TABLE - currentTotal);
        return {
          ok: false,
          error:
            maxCanAdd === 0
              ? `Se alcanzó el máximo permitido (${MAX_SEATS_PER_TABLE}/${MAX_SEATS_PER_TABLE} sillas).`
              : `Solo se pueden agregar hasta ${maxCanAdd} sillas más (máximo ${MAX_SEATS_PER_TABLE}).`,
        };
      }

      let effectiveCap = currentCap;
      if (requiredTotal > currentCap) {
        if (!autoExpandCapacity) {
          const available = currentCap - currentTotal;
          return {
            ok: false,
            error:
              available <= 0
                ? `Esta mesa ya fue completada (${currentCap}/${currentCap} sillas).`
                : available === 1
                  ? 'Solo queda 1 silla disponible en esta mesa.'
                  : `Solo quedan ${available} sillas disponibles en esta mesa.`,
          };
        }
        effectiveCap = requiredTotal;
        const nextCaps = { ...tableCapacities };
        const baseCap = SALON_TABLE_MAP[tableId]?.capacity ?? DEFAULT_SEATS_PER_TABLE;
        if (effectiveCap === baseCap) {
          delete nextCaps[tableId];
        } else {
          nextCaps[tableId] = effectiveCap;
        }
        setTableCapacities(nextCaps);
      }

      const nextBookings = [...currentBookings, cleanBooking];
      const summary = summarizeBookings(nextBookings, effectiveCap);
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

      const remaining = getRemainingSeats(summary.guestsCount, effectiveCap);
      showToast(
        wasSharedAddition
          ? remaining === 0
            ? `${cleanBooking.guestName} sumado a ${label} (${summary.guestsCount}/${effectiveCap} sillas)`
            : `${cleanBooking.guestName} (+${cleanBooking.guestsCount}) sumado a ${label} (${summary.guestsCount}/${effectiveCap} · ${formatRemainingSeats(
                remaining
              ).toLowerCase()})`
          : `${label} reservada para ${cleanBooking.guestName} (${summary.guestsCount}/${effectiveCap} · ${formatRemainingSeats(
              remaining
            ).toLowerCase()})`
      );
      return { ok: true };
    },
    [
      assignments,
      setAssignments,
      setTableCapacities,
      setUndoEntries,
      showToast,
      tableCapacities,
    ]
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

      const currentCap = getTableCapacity(tableId, tableCapacities);
      const currentBookings = getTableBookings(existing);
      if (bookingIndex < 0 || bookingIndex >= currentBookings.length) {
        return { ok: false, error: 'Reserva no encontrada.' };
      }

      const clean = sanitizeBooking(updatedBooking, MAX_SEATS_PER_TABLE);
      if (!clean) {
        return { ok: false, error: 'Ingresa un nombre válido.' };
      }

      const otherSeats = currentBookings.reduce(
        (sum, b, idx) => (idx === bookingIndex ? sum : sum + b.guestsCount),
        0
      );
      const newTotal = otherSeats + clean.guestsCount;
      if (newTotal > MAX_SEATS_PER_TABLE) {
        const maxAllowed = Math.max(1, MAX_SEATS_PER_TABLE - otherSeats);
        return {
          ok: false,
          error: `Máximo ${maxAllowed} ${
            maxAllowed === 1 ? 'silla disponible' : 'sillas disponibles'
          } para esta reserva.`,
        };
      }

      let effectiveCap = currentCap;
      if (newTotal > currentCap) {
        effectiveCap = newTotal;
        const nextCaps = { ...tableCapacities, [tableId]: effectiveCap };
        setTableCapacities(nextCaps);
      }

      const nextBookings = currentBookings.map((b, idx) =>
        idx === bookingIndex ? clean : b
      );
      const summary = summarizeBookings(nextBookings, effectiveCap);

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

      const remaining = getRemainingSeats(summary.guestsCount, effectiveCap);
      showToast(
        `${label} actualizada (${summary.guestsCount}/${effectiveCap} · ${formatRemainingSeats(
          remaining
        ).toLowerCase()})`
      );
      return { ok: true };
    },
    [
      assignments,
      setAssignments,
      setTableCapacities,
      setUndoEntries,
      showToast,
      tableCapacities,
    ]
  );

  const reorderBookingInTable = useCallback(
    async (
      tableId: string,
      fromIndex: number,
      toIndex: number,
      label: string
    ): Promise<boolean> => {
      const existing = assignments[tableId];
      if (!existing) return false;
      const currentBookings = getTableBookings(existing);
      if (
        fromIndex < 0 ||
        fromIndex >= currentBookings.length ||
        toIndex < 0 ||
        toIndex >= currentBookings.length ||
        fromIndex === toIndex
      ) {
        return false;
      }

      const capacity = getTableCapacity(tableId, tableCapacities);
      const reordered = [...currentBookings];
      const [moved] = reordered.splice(fromIndex, 1);
      reordered.splice(toIndex, 0, moved);
      const summary = summarizeBookings(reordered, capacity);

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
        `${moved.guestName} recorrido al lugar ${toIndex + 1} en ${label}`
      );
      return true;
    },
    [assignments, setAssignments, setUndoEntries, showToast, tableCapacities]
  );

  const moveBookingToTable = useCallback(
    async (
      sourceTableId: string,
      bookingIndex: number,
      targetTableId: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (sourceTableId === targetTableId) {
        return { ok: false, error: 'Selecciona una mesa de destino distinta.' };
      }
      if (
        !VALID_TABLE_ID_REGEX.test(sourceTableId) ||
        !VALID_TABLE_ID_REGEX.test(targetTableId)
      ) {
        return { ok: false, error: 'Mesa inválida.' };
      }

      const sourceEntry = assignments[sourceTableId];
      if (!sourceEntry) return { ok: false, error: 'Mesa de origen vacía.' };
      const sourceBookings = getTableBookings(sourceEntry);
      if (bookingIndex < 0 || bookingIndex >= sourceBookings.length) {
        return { ok: false, error: 'Invitado no encontrado.' };
      }

      const movedBooking = sourceBookings[bookingIndex];
      const targetEntry = assignments[targetTableId];
      const targetBookings = targetEntry ? getTableBookings(targetEntry) : [];
      const targetOccupied = targetBookings.reduce(
        (sum, b) => sum + b.guestsCount,
        0
      );
      const neededTargetSeats = targetOccupied + movedBooking.guestsCount;
      if (neededTargetSeats > MAX_SEATS_PER_TABLE) {
        return {
          ok: false,
          error: `${getTableDisplayName(targetTableId)} alcanzó el máximo de ${MAX_SEATS_PER_TABLE} sillas.`,
        };
      }

      const sourceCap = getTableCapacity(sourceTableId, tableCapacities);
      let targetCap = getTableCapacity(targetTableId, tableCapacities);
      if (neededTargetSeats > targetCap) {
        targetCap = neededTargetSeats;
        const nextCaps = { ...tableCapacities, [targetTableId]: targetCap };
        setTableCapacities(nextCaps);
      }

      const nextAssignments = { ...assignments };
      const remainingSource = sourceBookings.filter(
        (_, idx) => idx !== bookingIndex
      );
      if (remainingSource.length === 0) {
        delete nextAssignments[sourceTableId];
      } else {
        const srcSummary = summarizeBookings(remainingSource, sourceCap);
        nextAssignments[sourceTableId] = {
          guestName: srcSummary.guestName,
          guestsCount: srcSummary.guestsCount,
          tag: srcSummary.tag,
          notes: srcSummary.notes,
          reservations: srcSummary.reservations,
          updatedAt: Date.now(),
        };
      }

      const nextTargetBookings = [...targetBookings, movedBooking];
      const dstSummary = summarizeBookings(nextTargetBookings, targetCap);
      nextAssignments[targetTableId] = {
        guestName: dstSummary.guestName,
        guestsCount: dstSummary.guestsCount,
        tag: dstSummary.tag,
        notes: dstSummary.notes,
        reservations: dstSummary.reservations,
        updatedAt: Date.now(),
      };

      setAssignments(nextAssignments);
      setUndoEntries(null);
      showToast(
        `${movedBooking.guestName} trasladado de ${getTableDisplayName(sourceTableId)} a ${getTableDisplayName(targetTableId)}`
      );
      return { ok: true };
    },
    [
      assignments,
      setAssignments,
      setTableCapacities,
      setUndoEntries,
      showToast,
      tableCapacities,
    ]
  );

  const removeBookingAtIndex = useCallback(
    async (tableId: string, bookingIndex: number, label: string) => {
      const prev = assignments[tableId];
      if (!prev) return;

      const capacity = getTableCapacity(tableId, tableCapacities);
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
    [assignments, setAssignments, setUndoEntries, showToast, tableCapacities]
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

      const targetCap = getTableCapacity(targetTableId, tableCapacities);
      const sourceCap = getTableCapacity(sourceTableId, tableCapacities);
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
    [assignments, setAssignments, setUndoEntries, showToast, tableCapacities]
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
      const capacity = sectionTables.reduce(
        (acc, t) => acc + getTableCapacity(t.tableId, tableCapacities),
        0
      );
      let occupiedTables = 0;
      let assignedGuests = 0;
      let spareSeatsInReserved = 0;
      let vipTables = 0;

      for (const table of sectionTables) {
        const tableCap = getTableCapacity(table.tableId, tableCapacities);
        const entry = assignments[table.tableId];
        if (entry) {
          occupiedTables += 1;
          assignedGuests += entry.guestsCount;
          spareSeatsInReserved += getRemainingSeats(
            entry.guestsCount,
            tableCap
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
  }, [assignments, tableCapacities]);

  const totals = useMemo(() => {
    let occupiedTables = 0;
    let assignedGuests = 0;
    let spareSeatsInReserved = 0;
    let vipTables = 0;
    let totalCapacity = 0;

    for (const stat of toldoStats) {
      occupiedTables += stat.occupiedTables;
      assignedGuests += stat.assignedGuests;
      spareSeatsInReserved += stat.spareSeatsInReserved;
      vipTables += stat.vipTables;
      totalCapacity += stat.capacity;
    }

    const totalTables = SALON_TABLES.length;
    return {
      totalTables,
      occupiedTables,
      freeTables: totalTables - occupiedTables,
      assignedGuests,
      spareSeatsInReserved,
      totalCapacity,
      vipTables,
      occupancyRate:
        totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0,
    };
  }, [toldoStats]);

  return {
    assignments,
    tableCapacities,
    toldoStats,
    totals,
    loading: false,
    saving: false,
    toast,
    importableLocalCount: 0,
    showToast,
    dismissToast,
    setTableCapacity,
    addBookingToTable,
    updateBookingAtIndex,
    reorderBookingInTable,
    moveBookingToTable,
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
