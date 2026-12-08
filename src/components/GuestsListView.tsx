import { useMemo, useState } from 'react';
import { ArrowUpDown, Search, X } from 'lucide-react';
import {
  AssignmentsMap,
  SALON_TABLES,
  StatusFilter,
  TAG_LABELS,
  TableAssignment,
  TableSelection,
  formatRemainingSeats,
  getRemainingSeats,
  getTableBookings,
  getTableCapacity,
  hasVipOrHonorBooking,
} from '../types/seating';

interface GuestsListViewProps {
  assignments: AssignmentsMap;
  tableCapacities?: Record<string, number>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
  onSelectTable: (selection: TableSelection) => void;
  onBackToPlan: () => void;
}

interface GuestRow {
  tableId: string;
  orderIdx: number;
  toldoId: number;
  toldoName: string;
  tableNumber: number;
  tableLabel: string;
  capacity: number;
  assignment: TableAssignment;
}

type SortKey = 'toldo' | 'guestName' | 'guestsCount' | 'remaining' | 'tag';

export function GuestsListView({
  assignments,
  tableCapacities,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onSelectTable,
  onBackToPlan,
}: GuestsListViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('toldo');
  const [sortAsc, setSortAsc] = useState(true);

  const allAssignedRows = useMemo<GuestRow[]>(() => {
    const rows: GuestRow[] = [];
    SALON_TABLES.forEach((table, orderIdx) => {
      const assignment = assignments[table.tableId];
      if (assignment) {
        rows.push({
          tableId: table.tableId,
          orderIdx,
          toldoId: table.sectionId,
          toldoName: table.sectionName,
          tableNumber: table.tableNumber,
          tableLabel: table.label,
          capacity: getTableCapacity(table.tableId, tableCapacities),
          assignment,
        });
      }
    });
    return rows;
  }, [assignments, tableCapacities]);

  const filteredAndSortedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = allAssignedRows.filter((row) => {
      const isVip = hasVipOrHonorBooking(row.assignment);
      const remaining = getRemainingSeats(
        row.assignment.guestsCount,
        row.capacity
      );
      if (statusFilter === 'vip' && !isVip) return false;
      if (statusFilter === 'sobrantes' && remaining <= 0) return false;
      if (statusFilter === 'libres') return false;

      if (!q) return true;
      const bookings = getTableBookings(row.assignment);
      const haystack = [
        row.toldoName,
        row.tableLabel,
        `mesa ${row.tableNumber}`,
        bookings.length > 1 ? 'compartida' : '',
        row.assignment.guestName,
        ...bookings.flatMap((b) => [b.guestName, TAG_LABELS[b.tag], b.notes]),
        row.assignment.notes,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'toldo') {
        cmp = a.orderIdx - b.orderIdx;
      } else if (sortKey === 'guestName') {
        cmp = a.assignment.guestName.localeCompare(
          b.assignment.guestName,
          'es'
        );
      } else if (sortKey === 'guestsCount') {
        cmp = a.assignment.guestsCount - b.assignment.guestsCount;
      } else if (sortKey === 'remaining') {
        cmp =
          getRemainingSeats(a.assignment.guestsCount, a.capacity) -
          getRemainingSeats(b.assignment.guestsCount, b.capacity);
      } else if (sortKey === 'tag') {
        cmp = TAG_LABELS[a.assignment.tag].localeCompare(
          TAG_LABELS[b.assignment.tag],
          'es'
        );
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [allAssignedRows, searchQuery, statusFilter, sortKey, sortAsc]);

  function toggleSort(nextKey: SortKey) {
    if (sortKey === nextKey) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(nextKey);
      setSortAsc(true);
    }
  }

  const totalGuestsShown = useMemo(
    () =>
      filteredAndSortedRows.reduce(
        (sum, r) => sum + r.assignment.guestsCount,
        0
      ),
    [filteredAndSortedRows]
  );

  const totalSpareShown = useMemo(
    () =>
      filteredAndSortedRows.reduce(
        (sum, r) => sum + getRemainingSeats(r.assignment.guestsCount, r.capacity),
        0
      ),
    [filteredAndSortedRows]
  );

  return (
    <div>
      <section className="gala-panel-relief rounded-2xl px-5 py-5 sm:px-7 sm:py-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gala-text-relief tracking-tight">
            Directorio de Invitados
          </h1>
          <p className="mt-2 text-sm text-[#CBE2D6]">
            <span className="font-mono tabular-nums gala-text-phosphor-green font-bold">
              {filteredAndSortedRows.length}
            </span>{' '}
            {filteredAndSortedRows.length === 1
              ? 'mesa reservada'
              : 'mesas reservadas'}{' '}
            <span aria-hidden="true" className="text-[#4BF4FF] mx-1">
              ·
            </span>{' '}
            <span className="font-mono tabular-nums gala-text-phosphor-cyan font-bold">
              {totalGuestsShown.toLocaleString('es-ES')}
            </span>{' '}
            sillas ocupadas{' '}
            <span aria-hidden="true" className="text-[#4BF4FF] mx-1">
              ·
            </span>{' '}
            <span className="font-mono tabular-nums gala-text-phosphor-gold font-bold">
              {totalSpareShown.toLocaleString('es-ES')}
            </span>{' '}
            sillas sobrantes
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 no-print">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-[#4DFFA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar grado, nombre o mesa..."
              aria-label="Buscar grado, nombre o mesa"
              className="gala-input-relief w-full pl-9 pr-8 py-2 text-sm rounded-xl"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#B4CBC0] hover:text-[#4BF4FF] rounded"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filtrar lista"
            className="gala-well-inset inline-flex p-1 rounded-xl overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => onStatusFilterChange('todas')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                statusFilter !== 'vip' && statusFilter !== 'sobrantes'
                  ? 'bg-gradient-to-b from-[#178B62] to-[#0D5B40] text-[#F4FF57] border border-[#4DFFA6]/75 shadow-[0_0_12px_-3px_rgba(77,255,166,0.55)]'
                  : 'text-[#B4CBC0] hover:text-white'
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => onStatusFilterChange('sobrantes')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                statusFilter === 'sobrantes'
                  ? 'bg-gradient-to-b from-[#178B62] to-[#0D5B40] text-[#F4FF57] border border-[#4DFFA6]/75 shadow-[0_0_12px_-3px_rgba(77,255,166,0.55)]'
                  : 'text-[#B4CBC0] hover:text-white'
              }`}
            >
              Con sobrantes
            </button>
            <button
              type="button"
              onClick={() => onStatusFilterChange('vip')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                statusFilter === 'vip'
                  ? 'bg-gradient-to-b from-[#178B62] to-[#0D5B40] text-[#F4FF57] border border-[#4DFFA6]/75 shadow-[0_0_12px_-3px_rgba(77,255,166,0.55)]'
                  : 'text-[#B4CBC0] hover:text-white'
              }`}
            >
              Solo Honor / VIP
            </button>
          </div>
        </div>
      </section>

      {allAssignedRows.length === 0 ? (
        <div className="mt-6 gala-panel-relief rounded-2xl px-6 py-14 text-center">
          <h2 className="font-display text-2xl font-bold gala-text-relief">
            Aún no hay mesas asignadas
          </h2>
          <p className="mt-2 text-sm text-[#B4CBC0] max-w-md mx-auto">
            Selecciona cualquier mesa en el croquis para registrar invitados.
          </p>
          <button
            type="button"
            onClick={onBackToPlan}
            className="gala-btn-phosphor mt-6 px-5 py-2.5 text-sm font-bold rounded-xl whitespace-nowrap"
          >
            Ir al croquis de mesas
          </button>
        </div>
      ) : filteredAndSortedRows.length === 0 ? (
        <div className="mt-6 gala-panel-relief rounded-2xl px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-bold gala-text-relief">
            Sin coincidencias
          </h2>
          <p className="mt-2 text-sm text-[#B4CBC0]">
            No se encontraron mesas asignadas que coincidan con tu búsqueda o
            filtro.
          </p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onStatusFilterChange('todas');
            }}
            className="gala-btn-gold-3d mt-5 px-4 py-2 text-xs font-bold rounded-xl"
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="mt-6 gala-panel-relief rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#121B17] border-b border-[#4DFFA6]/30 text-xs font-bold text-[#B4CBC0]">
                  <th className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('toldo')}
                      className="inline-flex items-center gap-1.5 hover:text-[#4DFFA6] transition-colors"
                    >
                      Mesa / Sector
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#4BF4FF]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('guestName')}
                      className="inline-flex items-center gap-1.5 hover:text-[#4DFFA6] transition-colors"
                    >
                      Invitados (Grado y Nombre)
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#4BF4FF]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('tag')}
                      className="inline-flex items-center gap-1.5 hover:text-[#4DFFA6] transition-colors"
                    >
                      Etiqueta
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#4BF4FF]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('guestsCount')}
                      className="inline-flex items-center gap-1.5 hover:text-[#4DFFA6] transition-colors ml-auto"
                    >
                      Sillas ocupadas
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#4BF4FF]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('remaining')}
                      className="inline-flex items-center gap-1.5 hover:text-[#4DFFA6] transition-colors ml-auto"
                    >
                      Sillas sobrantes
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#4BF4FF]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap no-print">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#4DFFA6]/15 text-sm">
                {filteredAndSortedRows.map((row) => {
                  const isVip = hasVipOrHonorBooking(row.assignment);
                  const bookings = getTableBookings(row.assignment);
                  const rem = getRemainingSeats(
                    row.assignment.guestsCount,
                    row.capacity
                  );
                  return (
                    <tr
                      key={row.tableId}
                      onClick={() =>
                        onSelectTable({
                          tableId: row.tableId,
                          toldoId: row.toldoId,
                          toldoName: row.toldoName,
                          tableNumber: row.tableNumber,
                          tableLabel: row.tableLabel,
                          capacity: row.capacity,
                        })
                      }
                      className="hover:bg-[#17261F]/80 cursor-pointer transition-colors align-top"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono tabular-nums font-bold gala-text-phosphor-green">
                          {row.tableLabel}
                        </span>
                        <span className="block text-[11px] text-[#B4CBC0]">
                          {row.toldoName}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#F4FBF7] min-w-[260px]">
                        {bookings.length > 1 ? (
                          <div className="space-y-1">
                            {bookings.map((b, idx) => (
                              <div
                                key={`${b.guestName}-${idx}`}
                                className="text-xs sm:text-sm leading-snug"
                              >
                                <span className="font-mono tabular-nums text-xs font-bold gala-text-phosphor-gold mr-1.5">
                                  {idx + 1}.
                                </span>
                                <span className="break-words">{b.guestName}</span>
                                <span className="ml-1.5 font-mono tabular-nums text-xs font-bold gala-text-phosphor-green whitespace-nowrap">
                                  ({b.guestsCount}{' '}
                                  {b.guestsCount === 1 ? 'silla' : 'sillas'})
                                </span>
                                {b.notes && (
                                  <span className="block pl-5 text-[11px] font-normal text-[#B4CBC0] break-words">
                                    {b.notes}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div>
                            <div className="break-words leading-snug">
                              {row.assignment.guestName}
                            </div>
                            {row.assignment.notes && (
                              <div className="text-[11px] font-normal text-[#B4CBC0] break-words mt-0.5">
                                {row.assignment.notes}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold ${
                            isVip ? 'gala-text-phosphor-gold' : 'text-[#4BF4FF]'
                          }`}
                        >
                          {TAG_LABELS[row.assignment.tag]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#F2FBF6] whitespace-nowrap">
                        {row.assignment.guestsCount} / {row.capacity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={
                            rem > 0
                              ? 'font-bold gala-text-phosphor-gold'
                              : 'text-[#8EA99B]'
                          }
                        >
                          {rem > 0 ? formatRemainingSeats(rem) : '0 (Completa)'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                        <span className="text-xs font-bold gala-text-phosphor-cyan hover:underline underline-offset-4">
                          {rem > 0 ? 'Completar / Editar' : 'Ver / Editar'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
