import { useEffect, useRef, useState } from 'react';
import { Lock, Upload } from 'lucide-react';
import {
  ActiveView,
  StatusFilter,
  TableSelection,
  getTableDisplayName,
} from './types/seating';
import { useSeatingStore } from './hooks/useSeatingStore';
import { useControlPanel } from './hooks/useControlPanel';
import {
  exportToBackupJSON,
  exportToCSV,
  exportToStandaloneHTML,
} from './utils/exporters';
import { TopBar } from './components/TopBar';
import { CroquisView } from './components/CroquisView';
import { GuestsListView } from './components/GuestsListView';
import { SummaryView } from './components/SummaryView';
import { ControlPanelView } from './components/ControlPanelView';
import { AssignmentModal } from './components/AssignmentModal';
import { ConfirmResetModal } from './components/ConfirmResetModal';
import { SourceCodeModal } from './components/SourceCodeModal';
import { ToastBanner } from './components/ToastBanner';

export default function App() {
  const {
    assignments,
    tableCapacities,
    toldoStats,
    totals,
    loading,
    saving,
    toast,
    importableLocalCount,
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
  } = useSeatingStore();

  const {
    configLoading,
    isConfigured,
    isAdminUnlocked,
    savingConfig,
    reservationsLocked,
    editRequiresAdmin,
    eventNotice,
    setupPassword,
    unlockWithPassword,
    lockPanel,
    updateSettings,
    changePassword,
  } = useControlPanel(showToast);

  const [activeView, setActiveView] = useState<ActiveView>('croquis');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todas');
  const [selectedTable, setSelectedTable] = useState<TableSelection | null>(
    null
  );
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [bgError, setBgError] = useState(false);
  const bgVideoRef = useRef<HTMLVideoElement>(null);
  const [pendingFocusToldoId, setPendingFocusToldoId] = useState<number | null>(
    null
  );
  const [isCroquisFullscreen, setIsCroquisFullscreen] = useState(false);

  useEffect(() => {
    const video = bgVideoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }, []);

  const handleExportHTML = async () => {
    await exportToStandaloneHTML(assignments, tableCapacities);
    showToast('Descargado archivo HTML único (plano-de-gala-salon-dorado.html)');
  };

  const handleExportCSV = () => {
    exportToCSV(assignments, tableCapacities);
    showToast('Exportado listado CSV (distribucion-mesas-salon-dorado.csv)');
  };

  const handleExportBackupJSON = () => {
    exportToBackupJSON(assignments);
    showToast('Descargado respaldo JSON (respaldo-salon-dorado.json)');
  };

  const handlePrint = () => {
    if (activeView !== 'croquis') {
      setActiveView('croquis');
      window.setTimeout(() => window.print(), 220);
    } else {
      window.print();
    }
  };

  const handleJumpToToldo = (toldoId: number) => {
    setPendingFocusToldoId(toldoId);
    setActiveView('croquis');
  };

  const selectedExisting = selectedTable
    ? assignments[selectedTable.tableId]
    : undefined;

  const isHonorDirectEditable =
    selectedTable?.tableId === 'testera-a' ||
    selectedTable?.tableId === 'mesa-b';
  const canAddBooking =
    isAdminUnlocked || !reservationsLocked || isHonorDirectEditable;
  const canEditExisting =
    isAdminUnlocked || !editRequiresAdmin || isHonorDirectEditable;

  const addLockReason = !canAddBooking
    ? 'Las reservas nuevas están cerradas temporalmente por la organización. Solo el Panel de Control puede asignar o completar mesas.'
    : null;
  const editLockReason = !canEditExisting
    ? 'Las reservas ya existentes están protegidas. Desbloquea el Panel de Control con contraseña para editar o quitar reservas previas.'
    : null;

  const canResetAll = !editRequiresAdmin || isAdminUnlocked;

  const selectedLabel = selectedTable
    ? selectedTable.tableLabel ?? getTableDisplayName(selectedTable.tableId)
    : '';

  return (
    <div className="relative min-h-screen bg-[#0B0F0D] print:bg-white text-[#F2FBF6] flex flex-col">
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 overflow-hidden pointer-events-none no-print bg-[#0A0907]"
      >
        {!bgError ? (
          <video
            ref={bgVideoRef}
            src="/assets/aistudio/Creating_institutional_app_video__d54c0d08_c0b1453a.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            onError={() => setBgError(true)}
            className="w-full h-full object-cover object-[50%_42%] scale-[1.04] opacity-78 sepia-[0.18] saturate-[0.82] contrast-[1.06] brightness-[0.88]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#16130E] via-[#0F0D0A] to-[#1A150D]" />
        )}
        <div className="absolute inset-0 bg-[#120F0A]/20" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0907]/52 via-[#0E0B07]/16 to-[#070604]/55" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,180,94,0.05)_0%,rgba(10,9,7,0.30)_78%,rgba(6,5,4,0.62)_100%)]" />
      </div>

      {!(activeView === 'croquis' && isCroquisFullscreen) && (
        <TopBar
          activeView={activeView}
          onChangeView={setActiveView}
          onExportHTML={handleExportHTML}
          onExportCSV={handleExportCSV}
          onPrint={handlePrint}
          onOpenSourceExport={() => setSourceModalOpen(true)}
        />
      )}

      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8 print:max-w-none print:p-0 print:m-0">
        {!(activeView === 'croquis' && isCroquisFullscreen) && isAdminUnlocked && activeView !== 'control' && (
          <div className="mb-4 gala-panel-relief rounded-xl px-4 py-2.5 text-xs text-[#F2FBF6] flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-bold gala-text-phosphor-green">
                Panel de Control activo
              </span>
              <span aria-hidden="true" className="text-[#4BF4FF]">
                ·
              </span>
              <span className="text-[#D4E8DD]">
                Edición y liberación de mesas habilitadas en esta sesión
              </span>
            </div>
            <button
              type="button"
              onClick={lockPanel}
              className="gala-btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F4FF57] bg-[#16201C] hover:bg-[#1E2C26] border border-[#F4FF57]/55 rounded-lg whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5 text-[#F4FF57]" aria-hidden="true" />
              <span>Bloquear</span>
            </button>
          </div>
        )}

        {!(activeView === 'croquis' && isCroquisFullscreen) && eventNotice && activeView !== 'control' && (
          <div className="mb-4 gala-panel-relief rounded-xl px-4 py-3 text-xs sm:text-sm text-[#F2FBF6] flex flex-wrap items-center justify-between gap-2 no-print">
            <span className="font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{eventNotice}</span>
            {reservationsLocked && (
              <span className="font-bold gala-text-phosphor-gold whitespace-nowrap">
                Reservas cerradas
              </span>
            )}
          </div>
        )}

        {!(activeView === 'croquis' && isCroquisFullscreen) && importableLocalCount > 0 && (
          <div className="mb-4 gala-panel-relief rounded-xl px-4 py-2.5 text-xs text-[#F2FBF6] flex flex-wrap items-center justify-between gap-3 no-print">
            <span>
              Se encontraron{' '}
              <strong className="font-mono tabular-nums gala-text-phosphor-gold">
                {importableLocalCount}
              </strong>{' '}
              reservas guardadas.
            </span>
            <button
              type="button"
              disabled={saving}
              onClick={() => void importLocalReservations()}
              className="gala-btn-phosphor inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold disabled:opacity-50 rounded-lg whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#F4FF57]" aria-hidden="true" />
              <span>Sincronizar</span>
            </button>
          </div>
        )}

        {loading ? (
          <div className="gala-panel-relief rounded-xl px-6 py-12 text-center">
            <p className="font-display text-2xl font-bold gala-text-relief">
              Cargando croquis...
            </p>
          </div>
        ) : (
          <>
            {activeView === 'croquis' && (
              <CroquisView
                assignments={assignments}
                tableCapacities={tableCapacities}
                toldoStats={toldoStats}
                totals={totals}
                onSelectTable={setSelectedTable}
                onPrint={handlePrint}
                initialFocusToldoId={pendingFocusToldoId}
                onClearInitialFocus={() => setPendingFocusToldoId(null)}
                onFullscreenChange={setIsCroquisFullscreen}
              />
            )}

            {activeView === 'invitados' && (
              <GuestsListView
                assignments={assignments}
                tableCapacities={tableCapacities}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                onSelectTable={setSelectedTable}
                onBackToPlan={() => setActiveView('croquis')}
              />
            )}

            {activeView === 'resumen' && (
              <SummaryView
                toldoStats={toldoStats}
                totals={totals}
                canResetAll={canResetAll}
                saving={saving}
                onJumpToToldo={handleJumpToToldo}
                onRequestReset={() => setConfirmResetOpen(true)}
                onOpenControlPanel={() => setActiveView('control')}
              />
            )}

            {activeView === 'control' && (
              <ControlPanelView
                assignments={assignments}
                tableCapacities={tableCapacities}
                toldoStats={toldoStats}
                totals={totals}
                savingTables={saving}
                configLoading={configLoading}
                isConfigured={isConfigured}
                isAdminUnlocked={isAdminUnlocked}
                savingConfig={savingConfig}
                reservationsLocked={reservationsLocked}
                editRequiresAdmin={editRequiresAdmin}
                eventNotice={eventNotice}
                onSetupPassword={setupPassword}
                onUnlock={unlockWithPassword}
                onLock={lockPanel}
                onUpdateSettings={updateSettings}
                onChangePassword={changePassword}
                onEditTable={setSelectedTable}
                onFreeTable={freeTable}
                onMoveOrSwapTable={moveOrSwapTable}
                onClearToldo={clearToldoAssignments}
                onRequestResetAll={() => setConfirmResetOpen(true)}
                onExportBackupJSON={handleExportBackupJSON}
                onImportBackupJSON={importBackupJson}
                onOpenSourceExport={() => setSourceModalOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {!(activeView === 'croquis' && isCroquisFullscreen) && (
        <footer className="relative z-10 bg-[#080C0A]/88 backdrop-blur-md border-t border-[#4DFFA6]/35 shadow-[0_-10px_28px_-12px_rgba(0,0,0,0.9)] py-5 mt-8 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#CBE2D6]">
            <span className="font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              Plano de Gala · Salón Dorado (Testera A, Mesa B y Mesas 1 a 21)
            </span>
            <span className="font-semibold gala-text-phosphor-gold">
              Promoción DLXXIX de la ECEME · 2026
            </span>
          </div>
        </footer>
      )}

      <AssignmentModal
        selection={selectedTable}
        existing={selectedExisting}
        assignments={assignments}
        tableCapacities={tableCapacities}
        canAddBooking={canAddBooking}
        canEditExisting={canEditExisting}
        addLockReason={addLockReason}
        editLockReason={editLockReason}
        saving={saving}
        onClose={() => setSelectedTable(null)}
        onSelectTable={setSelectedTable}
        onOpenControlPanel={() => setActiveView('control')}
        onSetTableCapacity={async (nextCapacity) => {
          if (!selectedTable || !canEditExisting) {
            return { ok: false, error: 'Requiere desbloquear Panel de Control.' };
          }
          return await setTableCapacity(
            selectedTable.tableId,
            nextCapacity,
            `${selectedTable.toldoName} · ${selectedLabel}`
          );
        }}
        onAddBooking={async (booking) => {
          if (!selectedTable || !canAddBooking) {
            return { ok: false, error: 'Las reservas están bloqueadas.' };
          }
          return await addBookingToTable(
            selectedTable.tableId,
            booking,
            `${selectedTable.toldoName} · ${selectedLabel}`
          );
        }}
        onUpdateBooking={async (index, booking) => {
          if (!selectedTable || !canEditExisting) {
            return { ok: false, error: 'Requiere desbloquear Panel de Control.' };
          }
          return await updateBookingAtIndex(
            selectedTable.tableId,
            index,
            booking,
            `${selectedTable.toldoName} · ${selectedLabel}`
          );
        }}
        onReorderBooking={async (fromIndex, toIndex) => {
          if (!selectedTable || !canEditExisting) return false;
          return await reorderBookingInTable(
            selectedTable.tableId,
            fromIndex,
            toIndex,
            `${selectedTable.toldoName} · ${selectedLabel}`
          );
        }}
        onMoveBookingToTable={async (bookingIndex, targetTableId) => {
          if (!selectedTable || !canEditExisting) {
            return { ok: false, error: 'Requiere desbloquear Panel de Control.' };
          }
          return await moveBookingToTable(
            selectedTable.tableId,
            bookingIndex,
            targetTableId
          );
        }}
        onRemoveBooking={async (index) => {
          if (!selectedTable || !canEditExisting) return;
          const prevCount = selectedExisting?.reservations.length ?? 1;
          await removeBookingAtIndex(
            selectedTable.tableId,
            index,
            `${selectedTable.toldoName} · ${selectedLabel}`
          );
          if (prevCount <= 1) {
            setSelectedTable(null);
          }
        }}
        onFreeAll={async () => {
          if (!selectedTable || !canEditExisting) return;
          await freeTable(
            selectedTable.tableId,
            `${selectedTable.toldoName} · ${selectedLabel}`
          );
          setSelectedTable(null);
        }}
      />

      <ConfirmResetModal
        open={confirmResetOpen}
        occupiedCount={totals.occupiedTables}
        saving={saving}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={async () => {
          if (!canResetAll) return;
          await clearAllAssignments();
          setConfirmResetOpen(false);
        }}
      />

      <SourceCodeModal
        open={sourceModalOpen}
        onClose={() => setSourceModalOpen(false)}
        onNotify={(msg) => showToast(msg)}
      />

      <ToastBanner
        toast={toast}
        onUndo={() => void undoLastRemoval()}
        onDismiss={dismissToast}
      />
    </div>
  );
}
