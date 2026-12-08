import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Lock,
  Minus,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AssignmentsMap,
  MAX_GUEST_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_SEATS_PER_TABLE,
  SALON_TABLE_MAP,
  SALON_TABLES,
  TAG_LABELS,
  TableAssignment,
  TableBooking,
  TableSelection,
  TableTag,
  formatRemainingSeats,
  getRemainingSeats,
  getTableBookings,
  getTableCapacity,
  getTableDisplayName,
  toReservationUpper,
} from '../types/seating';

interface AssignmentModalProps {
  selection: TableSelection | null;
  existing?: TableAssignment;
  assignments?: AssignmentsMap;
  tableCapacities?: Record<string, number>;
  canAddBooking: boolean;
  canEditExisting: boolean;
  addLockReason?: string | null;
  editLockReason?: string | null;
  saving?: boolean;
  onClose: () => void;
  onSelectTable?: (selection: TableSelection) => void;
  onOpenControlPanel?: () => void;
  onSetTableCapacity?: (
    nextCapacity: number
  ) => Promise<{ ok: boolean; error?: string }>;
  onAddBooking: (
    booking: TableBooking
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateBooking: (
    index: number,
    booking: TableBooking
  ) => Promise<{ ok: boolean; error?: string }>;
  onReorderBooking?: (fromIndex: number, toIndex: number) => Promise<boolean>;
  onMoveBookingToTable?: (
    bookingIndex: number,
    targetTableId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onRemoveBooking: (index: number) => Promise<void>;
  onFreeAll: () => Promise<void>;
}

const TAG_OPTIONS: TableTag[] = ['estandar', 'vip', 'familia', 'honor'];

export function AssignmentModal({
  selection,
  existing,
  assignments = {},
  tableCapacities,
  canAddBooking,
  canEditExisting,
  addLockReason = null,
  editLockReason = null,
  saving = false,
  onClose,
  onSelectTable,
  onOpenControlPanel,
  onSetTableCapacity,
  onAddBooking,
  onUpdateBooking,
  onReorderBooking,
  onMoveBookingToTable,
  onRemoveBooking,
  onFreeAll,
}: AssignmentModalProps) {
  const capacity = selection
    ? getTableCapacity(selection.tableId, tableCapacities)
    : 10;
  const tableLabel = selection
    ? selection.tableLabel ?? getTableDisplayName(selection.tableId)
    : '';

  const bookings = getTableBookings(existing);
  const currentTotalOccupied = bookings.reduce(
    (sum, b) => sum + b.guestsCount,
    0
  );
  const currentRemaining = getRemainingSeats(currentTotalOccupied, capacity);

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [movingIndex, setMovingIndex] = useState<number | null>(null);
  const [moveTargetId, setMoveTargetId] = useState<string>('mesa-b');
  const [addingBeyondCapacity, setAddingBeyondCapacity] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [selectedChairs, setSelectedChairs] = useState<number | null>(null);
  const [tag, setTag] = useState<TableTag>('estandar');
  const [notes, setNotes] = useState('');
  const [nameError, setNameError] = useState('');
  const [chairsError, setChairsError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const currentTableIdx = useMemo(() => {
    if (!selection) return -1;
    return SALON_TABLES.findIndex((t) => t.tableId === selection.tableId);
  }, [selection]);

  const defaultNextTableId = useMemo(() => {
    if (currentTableIdx >= 0 && currentTableIdx < SALON_TABLES.length - 1) {
      return SALON_TABLES[currentTableIdx + 1].tableId;
    }
    return SALON_TABLES[0]?.tableId ?? 'mesa-b';
  }, [currentTableIdx]);

  useEffect(() => {
    if (!selection) return;
    setEditingIndex(null);
    setMovingIndex(null);
    setMoveTargetId(defaultNextTableId);
    setAddingBeyondCapacity(false);
    setGuestName('');
    setSelectedChairs(null);
    setTag(selection.tableId === 'testera-a' || selection.tableId === 'mesa-b' ? 'honor' : 'estandar');
    setNotes('');
    setNameError('');
    setChairsError('');
    setSubmitError('');

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 25);
    return () => window.clearTimeout(timer);
  }, [selection, defaultNextTableId]);

  useEffect(() => {
    if (editingIndex !== null && editingIndex >= bookings.length) {
      setEditingIndex(null);
      setGuestName('');
      setSelectedChairs(null);
      setTag('estandar');
      setNotes('');
    }
    if (movingIndex !== null && movingIndex >= bookings.length) {
      setMovingIndex(null);
    }
  }, [bookings.length, editingIndex, movingIndex]);

  useEffect(() => {
    if (!selection) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selection, onClose]);

  if (!selection) return null;

  const isOccupied = bookings.length > 0;
  const isEditing = editingIndex !== null && bookings[editingIndex] !== undefined;

  const lockedSeatsFromOthers = isEditing
    ? bookings.reduce(
        (sum, b, idx) => (idx === editingIndex ? sum : sum + b.guestsCount),
        0
      )
    : currentTotalOccupied;

  const baseCapacity = SALON_TABLE_MAP[selection.tableId]?.capacity ?? 10;
  const maxSelectableChairs = Math.max(
    0,
    (isEditing || addingBeyondCapacity ? MAX_SEATS_PER_TABLE : capacity) -
      lockedSeatsFromOthers
  );
  const canIncreaseCapacity = capacity < MAX_SEATS_PER_TABLE;
  const canDecreaseCapacity = capacity > Math.max(baseCapacity, currentTotalOccupied);

  const effectiveSelected =
    selectedChairs !== null
      ? Math.min(maxSelectableChairs, Math.max(1, selectedChairs))
      : null;

  const previewTotalAfter =
    lockedSeatsFromOthers + (effectiveSelected ?? 0);
  const previewCapacityAfter = Math.max(capacity, previewTotalAfter);
  const previewRemainingAfter = Math.max(
    0,
    previewCapacityAfter - previewTotalAfter
  );

  const previewChairs = Array.from(
    { length: previewCapacityAfter },
    (_, idx) => {
      const angleDeg = idx * (360 / previewCapacityAfter) - 90;
      const angleRad = (angleDeg * Math.PI) / 180;
      const cx = Number((88 + 68 * Math.cos(angleRad)).toFixed(2));
      const cy = Number((88 + 68 * Math.sin(angleRad)).toFixed(2));
      return {
        chairNumber: idx + 1,
        cx,
        cy,
        rotation: angleDeg + 90,
      };
    }
  );

  const showForm = isEditing
    ? canEditExisting
    : canAddBooking &&
      (currentRemaining > 0 ||
        (addingBeyondCapacity && currentTotalOccupied < MAX_SEATS_PER_TABLE));

  function startEditingBooking(index: number) {
    if (!canEditExisting || saving) return;
    const target = bookings[index];
    if (!target) return;
    setEditingIndex(index);
    setGuestName(toReservationUpper(target.guestName));
    setSelectedChairs(target.guestsCount);
    setTag(target.tag);
    setNotes(toReservationUpper(target.notes));
    setNameError('');
    setChairsError('');
    setSubmitError('');
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 30);
  }

  function cancelEditingBooking() {
    setEditingIndex(null);
    setGuestName('');
    setSelectedChairs(null);
    setTag('estandar');
    setNotes('');
    setNameError('');
    setChairsError('');
    setSubmitError('');
  }

  function handleSelectChairs(count: number) {
    if (!showForm || saving) return;
    if (count < 1 || count > maxSelectableChairs) return;
    setSelectedChairs(count);
    if (chairsError) setChairsError('');
    if (submitError) setSubmitError('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!showForm || saving) return;

    const trimmed = toReservationUpper(guestName.trim());
    if (!trimmed) {
      setNameError('Ingresa el nombre del invitado o familia.');
      inputRef.current?.focus();
      return;
    }

    if (
      effectiveSelected === null ||
      effectiveSelected < 1 ||
      effectiveSelected > maxSelectableChairs
    ) {
      setChairsError(
        maxSelectableChairs === 1
          ? 'Selecciona 1 silla disponible para completar la mesa.'
          : `Indica cuántas sillas se ocuparán (1 a ${maxSelectableChairs}).`
      );
      return;
    }

    setSubmitError('');
    const payload: TableBooking = {
      guestName: trimmed,
      guestsCount: effectiveSelected,
      tag,
      notes: toReservationUpper(notes.trim()),
    };

    const result = isEditing
      ? await onUpdateBooking(editingIndex, payload)
      : await onAddBooking(payload);

    if (!result.ok) {
      setSubmitError(result.error || 'No se pudo guardar la reserva.');
      return;
    }

    if (isEditing) {
      cancelEditingBooking();
    } else if (addingBeyondCapacity) {
      setAddingBeyondCapacity(false);
      setGuestName('');
      setSelectedChairs(null);
      setNotes('');
    } else {
      onClose();
    }
  }

  function navigateToTableIndex(idx: number) {
    if (!onSelectTable || idx < 0 || idx >= SALON_TABLES.length) return;
    const target = SALON_TABLES[idx];
    onSelectTable({
      tableId: target.tableId,
      toldoId: target.sectionId,
      toldoName: target.sectionName,
      tableNumber: target.tableNumber,
      tableLabel: target.label,
      capacity: getTableCapacity(target.tableId, tableCapacities),
    });
  }

  function startAddingGuest() {
    setEditingIndex(null);
    setMovingIndex(null);
    setAddingBeyondCapacity(true);
    setGuestName('');
    setSelectedChairs(1);
    setTag(
      selection?.tableId === 'testera-a' || selection?.tableId === 'mesa-b'
        ? 'honor'
        : 'estandar'
    );
    setNotes('');
    setNameError('');
    setChairsError('');
    setSubmitError('');
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      inputRef.current?.focus();
    }, 30);
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 no-print overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assignment-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#050807]/72 backdrop-blur-[3px] transition-opacity"
        onClick={onClose}
      />

      <div className="relative gala-panel-relief rounded-2xl w-full max-w-2xl p-5 sm:p-6 my-auto max-h-[92vh] overflow-y-auto text-[#F2FBF6]">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#4DFFA6]/25">
          <div>
            <p className="font-mono tabular-nums text-xs font-semibold gala-text-phosphor-gold">
              {selection.toldoName} · {tableLabel} · {currentTotalOccupied}/
              {capacity} sillas ocupadas
            </p>
            <h2
              id="assignment-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold gala-text-relief mt-0.5"
            >
              {!isOccupied
                ? 'Reservar mesa'
                : currentRemaining > 0
                  ? 'Completar mesa compartida'
                  : 'Detalle de mesa completa'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="gala-btn-3d p-2 -mr-1 -mt-1 text-[#B4CBC0] hover:text-[#4BF4FF] bg-[#16201B] border border-[#4DFFA6]/30 rounded-lg"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {onSelectTable && currentTableIdx >= 0 && (
          <div className="mt-3 flex items-center justify-between gap-2 gala-subpanel-relief rounded-xl px-2.5 py-2 text-xs">
            <button
              type="button"
              disabled={currentTableIdx <= 0}
              onClick={() => navigateToTableIndex(currentTableIdx - 1)}
              className="gala-btn-3d inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold text-[#F2FBF6] bg-[#17231E] hover:bg-[#1E2E27] border border-[#4DFFA6]/30 disabled:opacity-35 whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#4DFFA6]" aria-hidden="true" />
              <span>Anterior</span>
            </button>

            <div className="flex items-center gap-2 min-w-0 justify-center text-center">
              <span className="font-mono tabular-nums font-bold gala-text-phosphor-cyan whitespace-normal break-words">
                {currentTableIdx + 1}/{SALON_TABLES.length} · {tableLabel}
              </span>
              {selection.tableId !== 'testera-a' && (
                <button
                  type="button"
                  onClick={() => navigateToTableIndex(0)}
                  className="text-[11px] font-bold gala-text-phosphor-gold hover:underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  Ir a Testera A
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={currentTableIdx >= SALON_TABLES.length - 1}
              onClick={() => navigateToTableIndex(currentTableIdx + 1)}
              className="gala-btn-3d inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold text-[#F2FBF6] bg-[#17231E] hover:bg-[#1E2E27] border border-[#4DFFA6]/30 disabled:opacity-35 whitespace-nowrap"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#4DFFA6]" aria-hidden="true" />
            </button>
          </div>
        )}

        {isOccupied && (
          <div className="mt-4 gala-subpanel-relief rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-bold text-[#F2FBF6] tracking-wide">
                Invitados en esta mesa ({bookings.length})
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-xs font-bold gala-text-phosphor-green">
                  {currentTotalOccupied}/{capacity} ocup. ·{' '}
                  <span className="gala-text-phosphor-gold">
                    {formatRemainingSeats(currentRemaining)}
                  </span>
                </span>
                {onSetTableCapacity && canEditExisting && (
                  <div className="inline-flex items-center gala-well-inset rounded-lg overflow-hidden">
                    <button
                      type="button"
                      disabled={saving || !canDecreaseCapacity}
                      onClick={() => void onSetTableCapacity(capacity - 1)}
                      title="Reducir 1 silla en esta mesa"
                      aria-label="Reducir 1 silla en esta mesa"
                      className="px-2 py-1.5 text-[#B4CBC0] hover:text-white hover:bg-[#1E2E27] disabled:opacity-30 transition-colors"
                    >
                      <Minus className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={saving || !canIncreaseCapacity}
                      onClick={() => void onSetTableCapacity(capacity + 1)}
                      title="Aumentar 1 silla en esta mesa"
                      aria-label="Aumentar 1 silla en esta mesa"
                      className="px-2 py-1.5 text-[#4DFFA6] hover:bg-[#4DFFA6]/15 disabled:opacity-30 border-l border-[#4DFFA6]/25 transition-colors"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#4DFFA6]/20 gala-well-inset rounded-xl overflow-hidden">
              {bookings.map((item, idx) => {
                const isBeingEdited = editingIndex === idx;
                const isBeingMoved = movingIndex === idx;
                const isVip = item.tag === 'vip' || item.tag === 'honor';
                return (
                  <div
                    key={`${item.guestName}-${idx}`}
                    className={`px-3 py-2.5 text-xs transition-colors ${
                      isBeingEdited || isBeingMoved
                        ? 'bg-[#172821]'
                        : 'bg-[#0C120F]/90 hover:bg-[#131C18]'
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="w-full min-w-0">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="font-mono tabular-nums text-[11px] font-bold gala-text-phosphor-gold shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="text-[13px] font-bold text-[#F6FCF8] whitespace-normal break-words leading-snug">
                            {item.guestName}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] font-bold gala-text-phosphor-green whitespace-nowrap shrink-0">
                            · {item.guestsCount}{' '}
                            {item.guestsCount === 1 ? 'silla' : 'sillas'}
                          </span>
                          {item.tag !== 'estandar' && (
                            <span
                              className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                                isVip ? 'gala-text-phosphor-gold' : 'text-[#4BF4FF]'
                              }`}
                            >
                              · {TAG_LABELS[item.tag]}
                            </span>
                          )}
                        </div>
                        {item.notes && (
                          <p className="text-[11px] text-[#B4CBC0] whitespace-normal break-words leading-relaxed mt-1 pl-4">
                            {item.notes}
                          </p>
                        )}
                      </div>

                      {canEditExisting ? (
                        <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1.5 border-t border-[#4DFFA6]/15">
                          {onReorderBooking && bookings.length > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={saving || idx === 0}
                                onClick={() => void onReorderBooking(idx, idx - 1)}
                                title="Subir un lugar en la mesa"
                                aria-label={`Subir a ${item.guestName}`}
                                className="gala-btn-3d p-1 rounded text-[#CBE2D6] hover:text-[#4BF4FF] bg-[#18241F] border border-[#4DFFA6]/25 disabled:opacity-30"
                              >
                                <ArrowUp className="w-3 h-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={saving || idx === bookings.length - 1}
                                onClick={() => void onReorderBooking(idx, idx + 1)}
                                title="Bajar un lugar en la mesa"
                                aria-label={`Bajar a ${item.guestName}`}
                                className="gala-btn-3d p-1 rounded text-[#CBE2D6] hover:text-[#4BF4FF] bg-[#18241F] border border-[#4DFFA6]/25 disabled:opacity-30"
                              >
                                <ArrowDown className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </>
                          )}
                          {onMoveBookingToTable && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => {
                                if (isBeingMoved) {
                                  setMovingIndex(null);
                                } else {
                                  setEditingIndex(null);
                                  setMovingIndex(idx);
                                  setMoveTargetId(defaultNextTableId);
                                }
                              }}
                              title="Recorrer o pasar a otra mesa"
                              aria-label={`Pasar a ${item.guestName} a otra mesa`}
                              className={`gala-btn-3d inline-flex items-center gap-1 px-2 py-1 rounded font-bold ${
                                isBeingMoved
                                  ? 'bg-[#158A63] text-[#F4FF57] border border-[#4DFFA6]'
                                  : 'text-[#4DFFA6] bg-[#13261F] hover:bg-[#193329] border border-[#4DFFA6]/40'
                              }`}
                            >
                              <ArrowRightLeft className="w-3 h-3" aria-hidden="true" />
                              <span>Pasar</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => {
                              setMovingIndex(null);
                              if (isBeingEdited) {
                                cancelEditingBooking();
                              } else {
                                startEditingBooking(idx);
                              }
                            }}
                            aria-label={`Editar reserva de ${item.guestName}`}
                            className={`gala-btn-3d inline-flex items-center gap-1 px-2 py-1 rounded font-bold ${
                              isBeingEdited
                                ? 'bg-[#158A63] text-[#F4FF57] border border-[#4DFFA6]'
                                : 'text-[#F2FBF6] bg-[#18241F] hover:bg-[#21312A] border border-[#4DFFA6]/30'
                            }`}
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>{isBeingEdited ? 'Editando' : 'Editar'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void onRemoveBooking(idx)}
                            aria-label={`Quitar a ${item.guestName} de esta mesa`}
                            className="gala-btn-3d inline-flex items-center gap-1 px-2 py-1 rounded font-bold text-[#FF85A6] bg-[#2D121A] hover:bg-[#3E1824] border border-[#FF5C8A]/45 disabled:opacity-50"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>Quitar</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end pt-1">
                          <span
                            title="Protegida por contraseña de administrador"
                            className="inline-flex items-center gap-1 text-[11px] text-[#B4CBC0]"
                          >
                            <Lock className="w-3 h-3 text-[#F4FF57]" aria-hidden="true" />
                            <span>Protegida</span>
                          </span>
                        </div>
                      )}
                    </div>

                    {isBeingMoved && onMoveBookingToTable && (
                      <div className="mt-2.5 pt-2.5 border-t border-[#4DFFA6]/25 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#4BF4FF]">
                          Pasar este invitado a:
                        </span>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={moveTargetId}
                            onChange={(e) => setMoveTargetId(e.target.value)}
                            aria-label="Mesa de destino"
                            className="gala-input-relief px-2 py-1 text-[11px] rounded-md"
                          >
                            {SALON_TABLES.filter(
                              (t) => t.tableId !== selection.tableId
                            ).map((t) => {
                              const occ = assignments[t.tableId]?.guestsCount ?? 0;
                              const cap = getTableCapacity(t.tableId, tableCapacities);
                              return (
                                <option key={t.tableId} value={t.tableId}>
                                  {t.label} ({occ}/{cap})
                                </option>
                              );
                            })}
                          </select>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={async () => {
                              const res = await onMoveBookingToTable(idx, moveTargetId);
                              if (res.ok) {
                                setMovingIndex(null);
                              } else if (res.error) {
                                setSubmitError(res.error);
                              }
                            }}
                            className="gala-btn-phosphor px-2.5 py-1 text-[11px] font-bold rounded-md whitespace-nowrap"
                          >
                            Mover
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovingIndex(null)}
                            className="px-2 py-1 text-[11px] font-semibold text-[#B4CBC0] hover:text-white"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!canEditExisting && editLockReason && currentRemaining === 0 && (
              <div className="mt-3 px-3 py-2.5 gala-well-inset rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs text-[#E4F2EB] leading-relaxed">
                  {editLockReason}
                </p>
                {onOpenControlPanel && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenControlPanel();
                    }}
                    className="gala-btn-phosphor px-3 py-1.5 text-xs font-bold rounded-md whitespace-nowrap shrink-0"
                  >
                    Ir a Control
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {!isEditing && !canAddBooking && maxSelectableChairs > 0 && addLockReason && (
          <div className="mt-4 px-3.5 py-3 gala-subpanel-relief rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-xs text-[#E4F2EB] leading-relaxed">
              {addLockReason}
            </p>
            {onOpenControlPanel && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenControlPanel();
                }}
                className="gala-btn-phosphor px-3 py-1.5 text-xs font-bold rounded-md whitespace-nowrap shrink-0"
              >
                Ir a Control
              </button>
            )}
          </div>
        )}

        {isOccupied && currentRemaining === 0 && !isEditing && !addingBeyondCapacity && (
          <div className="mt-4 px-3.5 py-3 gala-subpanel-relief rounded-xl text-xs text-[#E4F2EB] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <strong className="gala-text-phosphor-green">
                Mesa completa ({currentTotalOccupied}/{capacity} sillas).
              </strong>{' '}
              {currentTotalOccupied < MAX_SEATS_PER_TABLE && canAddBooking
                ? 'Puedes aumentar lugares e incorporar más invitados a esta mesa.'
                : 'Se alcanzó la capacidad máxima de esta mesa.'}
            </div>
            {currentTotalOccupied < MAX_SEATS_PER_TABLE && canAddBooking && (
              <button
                type="button"
                onClick={startAddingGuest}
                className="gala-btn-phosphor inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#F4FF57]" aria-hidden="true" />
                <span>Aumentar invitado</span>
              </button>
            )}
          </div>
        )}

        {showForm && (
          <form ref={formRef} onSubmit={handleSubmit} className="mt-4 space-y-4">
            {isOccupied && (
              <div className="flex items-start justify-between gap-2 pt-1">
                <div className="flex items-start gap-1.5 min-w-0 text-xs font-bold gala-text-phosphor-green">
                  <UserPlus className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="break-words leading-snug">
                    {isEditing
                      ? `Editando reserva de ${bookings[editingIndex].guestName}`
                      : addingBeyondCapacity
                        ? `Aumentar invitado en ${tableLabel} (ampliará hasta ${MAX_SEATS_PER_TABLE} sillas)`
                        : `Sumar invitado o acompañante (${maxSelectableChairs} ${
                            maxSelectableChairs === 1
                              ? 'silla libre'
                              : 'sillas libres'
                          })`}
                  </span>
                </div>
                {(isEditing || addingBeyondCapacity) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditing) cancelEditingBooking();
                      else setAddingBeyondCapacity(false);
                    }}
                    className="text-xs font-semibold text-[#4BF4FF] hover:text-white underline underline-offset-2 shrink-0 whitespace-nowrap"
                  >
                    {isEditing ? 'Cancelar edición' : 'Cerrar'}
                  </button>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="modal-guest-name"
                className="block text-xs font-bold text-[#F2FBF6] mb-1.5"
              >
                {isOccupied && !isEditing
                  ? 'Grado y nombre del invitado (EN MAYÚSCULAS)'
                  : 'Nombre del invitado o familia (EN MAYÚSCULAS)'}
              </label>
              <input
                ref={inputRef}
                id="modal-guest-name"
                type="text"
                value={guestName}
                disabled={saving}
                maxLength={MAX_GUEST_NAME_LENGTH}
                onChange={(e) => {
                  setGuestName(toReservationUpper(e.target.value));
                  if (nameError) setNameError('');
                  if (submitError) setSubmitError('');
                }}
                autoComplete="off"
                placeholder="EJ. SR. CNL. DAEN. CARLOS MENDOZA"
                className="gala-input-relief w-full px-3.5 py-2.5 text-sm uppercase rounded-lg disabled:opacity-60 transition-colors"
              />
              {nameError && (
                <p className="mt-1.5 text-xs text-[#FF85A6]" role="alert">
                  {nameError}
                </p>
              )}
            </div>

            <div className="gala-subpanel-relief rounded-xl p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <span className="block text-xs font-bold text-[#F2FBF6]">
                    {isOccupied && !isEditing
                      ? addingBeyondCapacity
                        ? `¿Cuántas sillas agregarás? (1 a ${maxSelectableChairs})`
                        : `¿Cuántas de las ${maxSelectableChairs} sillas libres ocupará?`
                      : `¿Cuántas sillas va a ocupar? (1 a ${maxSelectableChairs})`}
                  </span>
                  <span className="text-xs text-[#B4CBC0]">
                    {isOccupied && !isEditing
                      ? 'En verde fosforescente las ocupadas; en amarillo neón las que sumas'
                      : 'Selecciona el número de sillas o haz clic en el dibujo'}
                  </span>
                </div>
                <div className="font-mono tabular-nums text-xs shrink-0">
                  {effectiveSelected !== null ? (
                    <>
                      <span className="font-bold gala-text-phosphor-green">
                        {previewTotalAfter}/{previewCapacityAfter}
                      </span>
                      <span className="mx-1.5 text-[#4BF4FF]">·</span>
                      <span className="font-bold gala-text-phosphor-gold">
                        {previewRemainingAfter === 0
                          ? previewCapacityAfter > capacity
                            ? `Ampliará a ${previewCapacityAfter}`
                            : 'Mesa llena'
                          : previewRemainingAfter === 1
                            ? 'sobra 1 silla'
                            : `sobran ${previewRemainingAfter}`}
                      </span>
                    </>
                  ) : (
                    <span className="text-[#9AB5A8]">Sin seleccionar</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-36 h-36 shrink-0">
                  <svg
                    viewBox="0 0 176 176"
                    className="w-full h-full drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                    role="img"
                    aria-label={`Vista previa de ${previewCapacityAfter} sillas`}
                  >
                    <circle
                      cx="88"
                      cy="90"
                      r="44"
                      fill="#040806"
                    />
                    <circle
                      cx="88"
                      cy="88"
                      r="44"
                      fill={previewTotalAfter > 0 ? '#0E7854' : '#131B17'}
                      stroke={previewTotalAfter > 0 ? '#4DFFA6' : '#4BF4FF'}
                      strokeWidth="2.6"
                    />
                    <circle
                      cx="88"
                      cy="88"
                      r="39"
                      fill="none"
                      stroke="rgba(255,255,255,0.18)"
                      strokeWidth="1"
                    />
                    <text
                      x="88"
                      y="83"
                      textAnchor="middle"
                      className="font-mono text-[14px] font-bold"
                      fill="#FFFFFF"
                    >
                      {previewTotalAfter} / {previewCapacityAfter}
                    </text>
                    <text
                      x="88"
                      y="100"
                      textAnchor="middle"
                      className="text-[10px] font-semibold"
                      fill={previewTotalAfter > 0 ? '#F4FF57' : '#B4CBC0'}
                    >
                      {effectiveSelected === null
                        ? isOccupied && !isEditing
                          ? `Quedan ${maxSelectableChairs}`
                          : 'Elige sillas'
                        : previewRemainingAfter === 0
                          ? 'Mesa completa'
                          : previewRemainingAfter === 1
                            ? 'Sobra 1 silla'
                            : `Sobran ${previewRemainingAfter}`}
                    </text>

                    {previewChairs.map((chair) => {
                      const isOtherOccupied =
                        chair.chairNumber <= lockedSeatsFromOthers;
                      const isNewSelection =
                        !isOtherOccupied &&
                        effectiveSelected !== null &&
                        chair.chairNumber <=
                          lockedSeatsFromOthers + effectiveSelected;

                      const chairFill = isOtherOccupied
                        ? '#2DFF9E'
                        : isNewSelection
                          ? isOccupied && !isEditing
                            ? '#F4FF57'
                            : '#2DFF9E'
                          : '#18241F';
                      const chairStroke = isOtherOccupied
                        ? '#063E25'
                        : isNewSelection
                          ? isOccupied && !isEditing
                            ? '#5E660A'
                            : '#063E25'
                          : '#4BF4FF';

                      const clickableCount =
                        chair.chairNumber - lockedSeatsFromOthers;
                      const canClickChair =
                        clickableCount >= 1 &&
                        clickableCount <= maxSelectableChairs;

                      return (
                        <g
                          key={chair.chairNumber}
                          transform={`translate(${chair.cx} ${chair.cy}) rotate(${chair.rotation})`}
                          onClick={() => {
                            if (canClickChair) {
                              handleSelectChairs(clickableCount);
                            }
                          }}
                          className={
                            canClickChair ? 'cursor-pointer' : 'cursor-default'
                          }
                        >
                          <rect
                            x="-9"
                            y="-9"
                            width="18"
                            height="5"
                            rx="2.5"
                            fill={chairFill}
                            stroke={chairStroke}
                            strokeWidth="1.4"
                          />
                          <rect
                            x="-7.5"
                            y="-2.5"
                            width="15"
                            height="8.5"
                            rx="3"
                            fill={chairFill}
                            stroke={chairStroke}
                            strokeWidth="1.4"
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="flex-1 w-full">
                  <div
                    role="group"
                    aria-label="Cantidad de sillas a ocupar"
                    className="grid grid-cols-5 gap-2"
                  >
                    {Array.from(
                      { length: maxSelectableChairs },
                      (_, i) => i + 1
                    ).map((num) => {
                      const active = effectiveSelected === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          disabled={saving}
                          onClick={() => handleSelectChairs(num)}
                          className={`gala-btn-3d h-10 rounded-lg font-mono tabular-nums text-sm font-bold border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4DFFA6] disabled:opacity-70 ${
                            active
                              ? 'bg-gradient-to-b from-[#1AA977] to-[#0E6E4D] text-[#F4FF57] border-[#4DFFA6] shadow-[0_0_14px_-2px_rgba(77,255,166,0.65)]'
                              : 'bg-[#111915] text-[#E6F4EC] border-[#4DFFA6]/25 hover:border-[#F4FF57]/70 hover:bg-[#19251F]'
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>

                  {!addingBeyondCapacity &&
                    isOccupied &&
                    !isEditing &&
                    maxSelectableChairs > 1 && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSelectChairs(maxSelectableChairs)}
                        className="gala-btn-gold-3d mt-2.5 w-full py-1.5 px-3 text-xs font-bold rounded-lg"
                      >
                        Completar mesa con las {maxSelectableChairs} sillas
                        restantes
                      </button>
                    )}

                  <p className="mt-2 text-xs text-[#B4CBC0]">
                    {effectiveSelected === null
                      ? `Capacidad total de esta mesa: ${capacity} sillas.`
                      : previewRemainingAfter === 0
                        ? previewCapacityAfter > capacity
                          ? `La mesa ampliará su cupo a ${previewCapacityAfter} sillas (${previewTotalAfter}/${previewCapacityAfter}).`
                          : `La mesa quedará completa al 100% (${previewCapacityAfter} de ${previewCapacityAfter} sillas).`
                        : previewRemainingAfter === 1
                          ? 'Aún quedará 1 silla libre disponible.'
                          : `Aún quedarán ${previewRemainingAfter} sillas libres.`}
                  </p>
                </div>
              </div>

              {chairsError && (
                <p
                  className="mt-2.5 text-xs text-[#FF85A6] font-semibold"
                  role="alert"
                >
                  {chairsError}
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs font-bold text-[#F2FBF6] mb-1.5">
                Etiqueta
              </span>
              <div
                role="group"
                aria-label="Etiqueta de reserva"
                className="gala-well-inset grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl"
              >
                {TAG_OPTIONS.map((option) => {
                  const isSelected = tag === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={saving}
                      onClick={() => setTag(option)}
                      className={`px-2.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap disabled:opacity-70 ${
                        isSelected
                          ? option === 'vip' || option === 'honor'
                            ? 'bg-[#232D12] text-[#F4FF57] border border-[#F4FF57]/60 shadow-[0_0_10px_-3px_rgba(244,255,87,0.45)]'
                            : 'bg-[#132921] text-[#4DFFA6] border border-[#4DFFA6]/60 shadow-[0_0_10px_-3px_rgba(77,255,166,0.45)]'
                          : 'text-[#B4CBC0] hover:text-white'
                      }`}
                    >
                      {TAG_LABELS[option]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-guest-notes"
                className="block text-xs font-bold text-[#F2FBF6] mb-1.5"
              >
                Notas opcionales
              </label>
              <input
                id="modal-guest-notes"
                type="text"
                value={notes}
                disabled={saving}
                maxLength={MAX_NOTES_LENGTH}
                onChange={(e) => setNotes(toReservationUpper(e.target.value))}
                autoComplete="off"
                placeholder="EJ. CON ACOMPAÑANTE / SOLO"
                className="gala-input-relief w-full px-3.5 py-2 text-sm uppercase rounded-lg disabled:opacity-60 transition-colors"
              />
            </div>

            {submitError && (
              <p
                role="alert"
                className="text-xs text-[#FF85A6] bg-[#2D121A] border border-[#FF5C8A]/45 rounded-lg px-3.5 py-2.5"
              >
                {submitError}
              </p>
            )}

            <div className="pt-3 border-t border-[#4DFFA6]/25 flex flex-wrap items-center justify-between gap-2">
              {isOccupied && canEditExisting ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void onFreeAll()}
                  className="gala-btn-3d px-3.5 py-2 text-xs font-bold text-[#FF85A6] bg-[#2D121A] hover:bg-[#3E1824] border border-[#FF5C8A]/45 disabled:opacity-50 rounded-lg whitespace-nowrap"
                >
                  Liberar mesa completa
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="gala-btn-3d px-4 py-2 text-xs font-semibold text-[#CBE2D6] hover:text-white bg-[#17231E] border border-[#4DFFA6]/25 rounded-lg whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="gala-btn-phosphor px-4 py-2 text-xs font-bold disabled:opacity-60 rounded-lg whitespace-nowrap"
                >
                  {saving
                    ? 'Guardando...'
                    : isEditing
                      ? 'Guardar cambios'
                      : isOccupied
                        ? effectiveSelected === maxSelectableChairs
                          ? `Completar mesa (+${effectiveSelected})`
                          : effectiveSelected
                            ? `Sumar a la mesa (+${effectiveSelected})`
                            : 'Sumar a la mesa'
                        : 'Guardar reserva'}
                </button>
              </div>
            </div>
          </form>
        )}

        {!showForm && (
          <div className="mt-5 pt-4 border-t border-[#4DFFA6]/25 flex flex-wrap items-center justify-between gap-2">
            {isOccupied && canEditExisting ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => void onFreeAll()}
                className="gala-btn-3d px-3.5 py-2 text-xs font-bold text-[#FF85A6] bg-[#2D121A] hover:bg-[#3E1824] border border-[#FF5C8A]/45 disabled:opacity-50 rounded-lg whitespace-nowrap"
              >
                Liberar mesa completa
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={onClose}
              className="gala-btn-3d px-4 py-2 text-xs font-semibold text-[#CBE2D6] hover:text-white bg-[#17231E] border border-[#4DFFA6]/25 rounded-lg whitespace-nowrap ml-auto"
            >
              Cerrar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
