import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileCode2,
  FileSpreadsheet,
  FolderArchive,
  Printer,
} from 'lucide-react';
import { ActiveView } from '../types/seating';

interface TopBarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  onExportHTML: () => void;
  onExportCSV: () => void;
  onPrint: () => void;
  onOpenSourceExport: () => void;
}

const BANNER_IMAGE_SRC = '/assets/aistudio/image_2e94d0ae.png';
const BRAND_IMAGE_SRC = '/assets/aistudio/image_c75914c9.png';

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'croquis', label: 'Croquis' },
  { id: 'invitados', label: 'Invitados' },
  { id: 'resumen', label: 'Resumen' },
  { id: 'control', label: 'Control' },
];

export function TopBar({
  activeView,
  onChangeView,
  onExportHTML,
  onExportCSV,
  onPrint,
  onOpenSourceExport,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [brandImgError, setBrandImgError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 bg-[#080C0A] border-b border-[#4DFFA6]/45 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.9),0_2px_20px_-6px_rgba(77,255,166,0.22)] no-print">
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none"
      >
        {!imgError ? (
          <>
            <img
              src={BANNER_IMAGE_SRC}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 w-full h-full object-cover object-center opacity-30 blur-[2px] scale-105"
            />
            <div className="relative max-w-7xl mx-auto h-full">
              <img
                src={BANNER_IMAGE_SRC}
                alt="Acto de Egreso — Escuela de Comando y Estado Mayor del Ejército"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover object-[center_46%] opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0A] via-transparent to-[#0A0B0A]" />
            </div>
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0A] via-[#1B170E] to-[#0A0B0A]" />
        )}

        <div className="absolute inset-0 bg-gradient-to-r from-[#080C0A]/92 via-[#080C0A]/60 to-[#080C0A]/92" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#080C0A]/70 via-[#080C0A]/30 to-[#080C0A]/80" />
        <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#4DFFA6]/75 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 h-20 sm:h-24 flex items-center justify-between gap-6 sm:gap-8">
        <button
          type="button"
          onClick={() => onChangeView('croquis')}
          aria-label="Acto de Egreso — Ir al croquis"
          className="flex items-center shrink-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4B45E] transition-transform duration-150 hover:scale-[1.02]"
        >
          {!brandImgError ? (
            <span className="block h-14 w-[72px] sm:h-[76px] sm:w-[98px] overflow-hidden rounded-xl border border-[#4DFFA6]/65 bg-[#0B100D] shadow-[inset_0_1px_0_rgba(180,255,220,0.35),0_6px_18px_rgba(0,0,0,0.85),0_0_16px_-4px_rgba(77,255,166,0.35)]">
              <img
                src={BRAND_IMAGE_SRC}
                alt="Escuela de Comando y Estado Mayor del Ejército — Acto de Egreso"
                referrerPolicy="no-referrer"
                onError={() => setBrandImgError(true)}
                className="w-full h-full object-cover object-center scale-[1.22]"
              />
            </span>
          ) : (
            <span className="font-display text-2xl sm:text-[30px] font-bold tracking-wide gala-text-relief whitespace-nowrap">
              Plano de Gala
            </span>
          )}
        </button>

        <nav
          aria-label="Vistas principales"
          className="flex items-center gap-4 sm:gap-7 min-w-0 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative py-2.5 text-xs sm:text-sm font-bold tracking-wide whitespace-nowrap shrink-0 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4DFFA6] rounded ${
                  isActive
                    ? 'gala-text-phosphor-gold'
                    : 'text-[#E8F5EE]/90 hover:text-[#4DFFA6] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#4DFFA6] via-[#F4FF57] to-[#4BF4FF] shadow-[0_0_12px_rgba(77,255,166,0.85)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="gala-btn-phosphor inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080C0A] focus-visible:ring-[#4DFFA6]"
          >
            <Download className="w-4 h-4 shrink-0 text-[#F4FF57]" aria-hidden="true" />
            <span>Exportar</span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                menuOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="gala-panel-relief absolute right-0 mt-2.5 w-68 rounded-2xl py-2 z-40"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExportHTML();
                }}
                className="w-full px-4 py-2.5 text-left hover:bg-[#4DFFA6]/10 transition-colors flex items-start gap-3"
              >
                <FileCode2
                  className="w-4 h-4 text-[#4DFFA6] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-sm font-semibold text-[#F2FBF6] whitespace-nowrap">
                    Descargar HTML único
                  </div>
                  <div className="text-xs text-[#B4CBC0] mt-0.5">
                    Archivo independiente con tus mesas actuales
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExportCSV();
                }}
                className="w-full px-4 py-2.5 text-left hover:bg-[#4DFFA6]/10 transition-colors flex items-start gap-3"
              >
                <FileSpreadsheet
                  className="w-4 h-4 text-[#F4FF57] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-sm font-semibold text-[#F2FBF6] whitespace-nowrap">
                    Exportar CSV (Excel)
                  </div>
                  <div className="text-xs text-[#B4CBC0] mt-0.5">
                    Listado completo de las 23 mesas
                  </div>
                </div>
              </button>

              <div className="my-1 border-t border-[#4DFFA6]/20" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onPrint();
                }}
                className="w-full px-4 py-2.5 text-left hover:bg-[#4DFFA6]/10 transition-colors flex items-start gap-3"
              >
                <Printer
                  className="w-4 h-4 text-[#4BF4FF] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-sm font-semibold text-[#F2FBF6] whitespace-nowrap">
                    Imprimir croquis
                  </div>
                  <div className="text-xs text-[#B4CBC0] mt-0.5">
                    Croquis con nombres, ocupación y totales
                  </div>
                </div>
              </button>

              <div className="my-1 border-t border-[#4DFFA6]/20" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSourceExport();
                }}
                className="w-full px-4 py-2.5 text-left hover:bg-[#4DFFA6]/10 transition-colors flex items-start gap-3"
              >
                <FolderArchive
                  className="w-4 h-4 text-[#4DFFA6] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-sm font-semibold text-[#F2FBF6] whitespace-nowrap">
                    Extraer código completo
                  </div>
                  <div className="text-xs text-[#B4CBC0] mt-0.5">
                    Proyecto en .zip y visor de archivos
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
