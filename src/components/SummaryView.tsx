import { Lock, Trash2 } from 'lucide-react';
import { ToldoStats } from '../hooks/useSeatingStore';

interface SummaryViewProps {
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
  canResetAll?: boolean;
  saving?: boolean;
  onJumpToToldo: (toldoId: number) => void;
  onRequestReset: () => void;
  onOpenControlPanel?: () => void;
}

export function SummaryView({
  toldoStats,
  totals,
  canResetAll = true,
  saving = false,
  onJumpToToldo,
  onRequestReset,
  onOpenControlPanel,
}: SummaryViewProps) {
  return (
    <div>
      <section className="gala-panel-relief rounded-2xl px-5 py-5 sm:px-7 sm:py-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gala-text-relief tracking-tight">
            Resumen por Sector
          </h1>
          <p className="mt-2 text-sm text-[#CBE2D6]">
            Ocupación global:{' '}
            <span className="font-mono tabular-nums font-bold gala-text-phosphor-green">
              {totals.occupancyRate}%
            </span>{' '}
            <span aria-hidden="true" className="text-[#4BF4FF] mx-1">
              ·
            </span>{' '}
            <span className="font-mono tabular-nums gala-text-phosphor-gold font-bold">
              {totals.freeTables}
            </span>{' '}
            mesas disponibles de{' '}
            <span className="font-mono tabular-nums gala-text-phosphor-cyan font-bold">
              {totals.totalTables}
            </span>
          </p>
        </div>

        {canResetAll ? (
          <button
            type="button"
            disabled={totals.occupiedTables === 0 || saving}
            onClick={onRequestReset}
            className="gala-btn-3d inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-[#FF85A6] bg-[#2D121A] border border-[#FF5C8A]/45 hover:bg-[#3E1824] disabled:opacity-40 disabled:cursor-not-allowed rounded-xl whitespace-nowrap shrink-0 no-print"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Limpiar todas las asignaciones</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenControlPanel}
            className="gala-btn-gold-3d inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 no-print"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Gestionar desde Panel de Control</span>
          </button>
        )}
      </section>

      <div className="mt-6 gala-panel-relief rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#121B17] border-b border-[#4DFFA6]/30 text-xs font-bold text-[#B4CBC0]">
                <th className="py-3.5 px-5 whitespace-nowrap">Sector</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  Mesas ocupadas
                </th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  Disponibles
                </th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  Sillas ocupadas
                </th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  Sillas sobrantes
                </th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  Honor / VIP
                </th>
                <th className="py-3.5 px-5 whitespace-nowrap w-56">
                  Ocupación
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#4DFFA6]/15 text-sm">
              {toldoStats.map((stat) => (
                <tr
                  key={stat.toldoId}
                  onClick={() => onJumpToToldo(stat.toldoId)}
                  className="hover:bg-[#17261F]/80 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-5 font-bold text-[#F4FBF7] whitespace-nowrap">
                    {stat.toldoName}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums gala-text-phosphor-green font-bold whitespace-nowrap">
                    {stat.occupiedTables} / {stat.totalTables}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#4BF4FF] font-semibold whitespace-nowrap">
                    {stat.freeTables}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#F2FBF6] whitespace-nowrap">
                    {stat.assignedGuests.toLocaleString('es-ES')} /{' '}
                    {stat.capacity.toLocaleString('es-ES')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums gala-text-phosphor-gold font-bold whitespace-nowrap">
                    {stat.spareSeatsInReserved.toLocaleString('es-ES')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#CBE2D6] whitespace-nowrap">
                    {stat.vipTables}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2.5 gala-well-inset rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#18B87E] via-[#4DFFA6] to-[#F4FF57] shadow-[0_0_10px_rgba(77,255,166,0.75)] transition-all duration-200"
                          style={{ width: `${stat.occupancyRate}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-xs font-bold gala-text-phosphor-green w-9 text-right">
                        {stat.occupancyRate}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#111915] border-t border-[#4DFFA6]/35 text-sm font-bold text-[#F2FBF6]">
                <td className="py-3.5 px-5 whitespace-nowrap gala-text-relief">
                  Total Salón Dorado (23 mesas)
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums gala-text-phosphor-green whitespace-nowrap">
                  {totals.occupiedTables} / {totals.totalTables}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#4BF4FF] whitespace-nowrap">
                  {totals.freeTables}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                  {totals.assignedGuests.toLocaleString('es-ES')} /{' '}
                  {totals.totalCapacity.toLocaleString('es-ES')}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums gala-text-phosphor-gold whitespace-nowrap">
                  {totals.spareSeatsInReserved.toLocaleString('es-ES')}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#CBE2D6] whitespace-nowrap">
                  {totals.vipTables}
                </td>
                <td className="py-3.5 px-5 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2.5 gala-well-inset rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#18B87E] via-[#4DFFA6] to-[#F4FF57] shadow-[0_0_10px_rgba(77,255,166,0.75)]"
                        style={{ width: `${totals.occupancyRate}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-xs font-bold gala-text-phosphor-gold w-9 text-right">
                      {totals.occupancyRate}%
                    </span>
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <p className="mt-4 text-xs text-[#D4E8DD] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
        Haz clic en cualquier fila para enfocar directamente ese sector en el
        croquis del Salón Dorado.
      </p>
    </div>
  );
}
