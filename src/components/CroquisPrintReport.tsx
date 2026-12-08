import { ToldoStats } from '../hooks/useSeatingStore';
import {
  AssignmentsMap,
  SALON_TABLES,
  SEATING_TOLDOS,
  TAG_LABELS,
  TableAssignment,
  formatRemainingSeats,
  formatSharedOccupantsSummary,
  getRemainingSeats,
  getTableBookings,
  getTableCapacity,
  hasVipOrHonorBooking,
} from '../types/seating';
import {
  TABLE_SLOTS,
  getShortTableLabel,
  useHorizontalCroquisSrc,
} from '../utils/croquisLayout';
import { CroquisStaticLabels } from './CroquisStaticLabels';

interface CroquisPrintReportProps {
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
}

function formatPrintDate(date: Date): string {
  return date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getPrintCompactName(entry: TableAssignment, maxLen: number): string {
  const bookings = getTableBookings(entry);
  if (bookings.length <= 1) {
    return getShortTableLabel(entry.guestName, maxLen);
  }
  const suffix = ` +${bookings.length - 1}`;
  return `${getShortTableLabel(bookings[0].guestName, Math.max(6, maxLen - suffix.length))}${suffix}`;
}

export function CroquisPrintReport({
  assignments,
  tableCapacities,
  toldoStats,
  totals,
}: CroquisPrintReportProps) {
  const { src: horizontalCroquisSrc } = useHorizontalCroquisSrc();
  const statsByToldo = new Map<number, ToldoStats>();
  for (const stat of toldoStats) {
    statsByToldo.set(stat.toldoId, stat);
  }

  const printedAt = formatPrintDate(new Date());

  return (
    <div className="hidden print:block text-[#1F2421] bg-white">
      {/* ==================== PAGE 1: VISUAL CROQUIS + GLOBAL TOTALS ==================== */}
      <section className="print-avoid-break">
        <div className="flex items-center justify-between gap-4 pb-2.5 border-b-2 border-[#B59449]">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1F2421] leading-tight">
              Croquis General del Salón Dorado — Promoción DLXXIX ECEME 2026
            </h1>
            <p className="text-[11px] text-[#5C635E]">
              Testera A (11 personas), Mesa B y Mesas 1 a 21 · Pista de baile y
              conjunto musical
            </p>
          </div>

          <div className="text-right text-[10px] text-[#5C635E] shrink-0">
            <div className="font-semibold text-[#1F2421]">
              Reporte Oficial de Distribución
            </div>
            <div className="font-mono tabular-nums mt-0.5">
              Impreso: {printedAt}
            </div>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-5 border border-[#D9CEBC] rounded-lg divide-x divide-[#D9CEBC] bg-[#FBF9F5]">
          <div className="px-3 py-1.5">
            <div className="text-[9.5px] font-medium text-[#5C635E]">
              Mesas ocupadas
            </div>
            <div className="font-mono tabular-nums text-sm font-bold text-[#0F6B4E]">
              {totals.occupiedTables} / {totals.totalTables}{' '}
              <span className="text-[10px] font-semibold text-[#5C635E]">
                ({totals.occupancyRate}%)
              </span>
            </div>
          </div>
          <div className="px-3 py-1.5">
            <div className="text-[9.5px] font-medium text-[#5C635E]">
              Mesas libres
            </div>
            <div className="font-mono tabular-nums text-sm font-bold text-[#1F2421]">
              {totals.freeTables}
            </div>
          </div>
          <div className="px-3 py-1.5">
            <div className="text-[9.5px] font-medium text-[#5C635E]">
              Comensales (sillas ocup.)
            </div>
            <div className="font-mono tabular-nums text-sm font-bold text-[#1F2421]">
              {totals.assignedGuests.toLocaleString('es-ES')} /{' '}
              {totals.totalCapacity.toLocaleString('es-ES')}
            </div>
          </div>
          <div className="px-3 py-1.5">
            <div className="text-[9.5px] font-medium text-[#5C635E]">
              Sillas sobrantes
            </div>
            <div className="font-mono tabular-nums text-sm font-bold text-[#B59449]">
              {totals.spareSeatsInReserved.toLocaleString('es-ES')}
            </div>
          </div>
          <div className="px-3 py-1.5">
            <div className="text-[9.5px] font-medium text-[#5C635E]">
              Mesas Honor / VIP
            </div>
            <div className="font-mono tabular-nums text-sm font-bold text-[#1F2421]">
              {totals.vipTables}
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex justify-center">
          <div className="relative w-full max-w-[196mm] aspect-[1280/961] border border-[#C9A959] rounded-md overflow-hidden bg-[#EFE7DB]">
            {horizontalCroquisSrc && (
              <>
                <img
                  src={horizontalCroquisSrc}
                  alt="Croquis arquitectónico horizontal del Salón Dorado"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-fill block"
                />
                <CroquisStaticLabels />
              </>
            )}

            {TABLE_SLOTS.map((slot) => {
              const slotCapacity = getTableCapacity(slot.tableId, tableCapacities);
              const entry = assignments[slot.tableId];
              const isOccupied = Boolean(entry);
              const isVip = hasVipOrHonorBooking(entry);

              let sizeClass = 'w-[5.5%] aspect-square rounded-full';
              if (slot.shape === 'rect-h') {
                sizeClass = 'w-[8.8%] aspect-[106/54] rounded-[4px]';
              } else if (slot.shape === 'rect-v') {
                sizeClass = 'w-[4.5%] aspect-[54/106] rounded-[4px]';
              } else if (slot.shape === 'testera') {
                sizeClass = 'w-[7.6%] aspect-[76/260] rounded-[5px]';
              }

              return (
                <div
                  key={`print-slot-${slot.tableId}`}
                  style={{
                    left: `${slot.xPct}%`,
                    top: `${slot.yPct}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center leading-none border ${sizeClass} ${
                    isOccupied
                      ? isVip
                        ? 'bg-[#0F6B4E]/95 text-white border-[#F1D68A] border-2 z-20'
                        : 'bg-[#0F6B4E]/95 text-white border-[#D4B45E] border-[1.5px] z-20'
                      : 'bg-white/92 text-[#1F2421] border-[#B59449] z-10'
                  }`}
                >
                  {slot.shape === 'testera' ? (
                    <div className="-rotate-90 flex flex-col items-center justify-center whitespace-nowrap">
                      <span className="font-mono tabular-nums font-bold text-[8.5px] leading-none">
                        TESTERA A
                      </span>
                      {isOccupied && entry && (
                        <span className="font-mono tabular-nums font-semibold text-[7px] text-[#F5E09D] leading-none mt-[2px]">
                          {entry.guestsCount}/{slotCapacity} ocup.
                        </span>
                      )}
                    </div>
                  ) : (
                    <>
                      <span className="font-mono tabular-nums font-bold text-[8.5px] leading-none">
                        {slot.code}
                      </span>
                      {isOccupied && entry && (
                        <span className="font-mono tabular-nums font-semibold text-[7px] text-[#F5E09D] leading-none mt-[1px]">
                          {entry.guestsCount}/{slotCapacity}
                        </span>
                      )}
                      {isOccupied && entry && slot.shape !== 'rect-v' && (
                        <span className="text-[6px] font-semibold text-white/90 truncate max-w-[92%] mt-[1px]">
                          {getPrintCompactName(entry, 12)}
                        </span>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== PAGE 2+: NOMINAL DETAIL PER SECTION ==================== */}
      <section className="print-break-before">
        <div className="flex items-baseline justify-between pb-2 border-b-2 border-[#B59449]">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1F2421]">
              Detalle Nominal de Mesas — Salón Dorado
            </h2>
            <p className="text-[10.5px] text-[#5C635E]">
              Relación completa de las 23 mesas: invitados asignados, asientos
              ocupados y sillas disponibles.
            </p>
          </div>
          <div className="font-mono tabular-nums text-[10px] text-[#5C635E]">
            Total ocupadas:{' '}
            <strong className="text-[#0F6B4E]">
              {totals.occupiedTables}/{totals.totalTables}
            </strong>{' '}
            · Comensales:{' '}
            <strong className="text-[#1F2421]">{totals.assignedGuests}</strong>
          </div>
        </div>

        <div className="mt-3 space-y-3">
          {SEATING_TOLDOS.map((section) => {
            const stat = statsByToldo.get(section.id);
            const sectionTables = SALON_TABLES.filter(
              (t) => t.sectionId === section.id
            );

            return (
              <div
                key={section.id}
                className="border border-[#D9CEBC] rounded-md overflow-hidden"
              >
                <div className="bg-[#F3EFE6] border-b border-[#D9CEBC] px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#1F2421]">
                      {section.name}
                    </span>
                    <span className="text-[#5C635E]">
                      ({section.subtitle})
                    </span>
                  </div>

                  {stat && (
                    <div className="flex items-center gap-3 font-mono tabular-nums text-[10px]">
                      <span className="text-[#0F6B4E] font-semibold">
                        Ocupadas: {stat.occupiedTables}/{stat.totalTables}
                      </span>
                      <span className="text-[#1F2421] font-semibold">
                        Comensales: {stat.assignedGuests}/{stat.capacity}
                      </span>
                      <span className="text-[#8E6D24] font-semibold">
                        Sobrantes: {stat.spareSeatsInReserved}
                      </span>
                    </div>
                  )}
                </div>

                <div className="divide-y divide-[#EFE8DC] bg-white">
                  {sectionTables.map((table) => {
                    const tableCap = getTableCapacity(table.tableId, tableCapacities);
                    const entry = assignments[table.tableId];
                    const remaining = entry
                      ? getRemainingSeats(entry.guestsCount, tableCap)
                      : tableCap;
                    const isVip =
                      entry?.tag === 'vip' || entry?.tag === 'honor';

                    return (
                      <div
                        key={table.tableId}
                        className={`px-3 py-1.5 flex items-start justify-between gap-3 text-[10px] print-avoid-break ${
                          entry ? 'bg-[#F5FBF8]' : 'bg-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span
                              className={`font-mono tabular-nums font-bold shrink-0 ${
                                entry ? 'text-[#0F6B4E]' : 'text-[#7C827E]'
                              }`}
                            >
                              {table.label}
                            </span>
                            {entry ? (
                              <div className="font-semibold text-[#1F2421] break-words leading-snug space-y-0.5">
                                {getTableBookings(entry).length > 1 ? (
                                  getTableBookings(entry).map((b, idx) => (
                                    <div key={`${b.guestName}-${idx}`}>
                                      <span className="font-mono text-[#0F6B4E] mr-1">
                                        {idx + 1}.
                                      </span>
                                      <span>{b.guestName}</span>{' '}
                                      <span className="font-mono text-[9px] text-[#5C635E]">
                                        ({b.guestsCount} {b.guestsCount === 1 ? 'silla' : 'sillas'})
                                      </span>
                                    </div>
                                  ))
                                ) : (
                                  <span>{formatSharedOccupantsSummary(entry)}</span>
                                )}
                              </div>
                            ) : (
                              <span className="italic text-[#8A908C]">
                                Disponible
                              </span>
                            )}
                          </div>
                          {entry && entry.tag !== 'estandar' && (
                            <div className="text-[8.5px] font-semibold text-[#8E6D24]">
                              {TAG_LABELS[entry.tag]}
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0 font-mono tabular-nums leading-tight">
                          {entry ? (
                            <>
                              <div className="font-bold text-[#0F6B4E]">
                                {entry.guestsCount}/{tableCap}
                              </div>
                              <div
                                className={`text-[8.5px] ${
                                  remaining > 0
                                    ? 'text-[#8E6D24] font-semibold'
                                    : 'text-[#5C635E]'
                                }`}
                              >
                                {formatRemainingSeats(remaining)}
                              </div>
                            </>
                          ) : (
                            <div className="text-[#8A908C]">
                              0/{tableCap}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
