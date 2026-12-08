import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  FolderArchive,
  Image as ImageIcon,
  Search,
  X,
} from 'lucide-react';

interface SourceManifestEntry {
  path: string;
  size: number;
  isBinary: boolean;
  previewUrl?: string;
  content?: string;
}

interface SourceManifestPayload {
  projectName: string;
  generatedAt: string;
  zipUrl: string;
  zipSize: number;
  totalFiles: number;
  totalCodeFiles: number;
  totalAssetFiles: number;
  files: SourceManifestEntry[];
}

interface SourceCodeModalProps {
  open: boolean;
  onClose: () => void;
  onNotify?: (message: string) => void;
}

const SOURCE_ZIP_URL = '/plano-de-gala-codigo-completo.zip';
const SOURCE_ZIP_NAME = 'plano-de-gala-codigo-completo.zip';
const SOURCE_MANIFEST_URL = '/plano-de-gala-source-manifest.json';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SourceCodeModal({
  open,
  onClose,
  onNotify,
}: SourceCodeModalProps) {
  const [manifest, setManifest] = useState<SourceManifestPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'todos' | 'codigo' | 'imagenes'>(
    'todos'
  );
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);

  const loadManifest = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(SOURCE_MANIFEST_URL, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Error HTTP ${res.status}`);
      }
      const data = (await res.json()) as SourceManifestPayload;
      setManifest(data);
      if (data.files.length > 0) {
        const preferred =
          data.files.find((f) => f.path === 'src/App.tsx') ??
          data.files.find((f) => !f.isBinary) ??
          data.files[0];
        setSelectedPath((curr) =>
          curr && data.files.some((f) => f.path === curr)
            ? curr
            : preferred.path
        );
      }
    } catch {
      setError(
        'No se pudo cargar el índice de archivos del proyecto. Puedes intentar nuevamente o descargar el ZIP directo.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadManifest();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const filteredFiles = useMemo(() => {
    if (!manifest) return [];
    const q = search.trim().toLowerCase();
    return manifest.files.filter((file) => {
      if (typeFilter === 'codigo' && file.isBinary) return false;
      if (typeFilter === 'imagenes' && !file.isBinary) return false;
      if (!q) return true;
      return file.path.toLowerCase().includes(q);
    });
  }, [manifest, search, typeFilter]);

  const selectedFile = useMemo(
    () =>
      manifest?.files.find((f) => f.path === selectedPath) ??
      filteredFiles[0] ??
      null,
    [manifest, selectedPath, filteredFiles]
  );

  const selectedLines = useMemo(() => {
    if (!selectedFile || selectedFile.isBinary) return [];
    return (selectedFile.content ?? '').split('\n');
  }, [selectedFile]);

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      const res = await fetch(manifest?.zipUrl ?? SOURCE_ZIP_URL, {
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error('No se pudo descargar el paquete ZIP.');
      }
      const blob = await res.blob();
      downloadBlob(blob, SOURCE_ZIP_NAME);
      onNotify?.(`Descargado proyecto completo (${SOURCE_ZIP_NAME})`);
    } catch {
      onNotify?.('No se pudo generar el archivo ZIP del proyecto.');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleDownloadConsolidatedTxt = () => {
    if (!manifest) return;
    const textFiles = manifest.files.filter((f) => !f.isBinary);
    const sections = textFiles.map(
      (f) =>
        `================================================================================\nARCHIVO: ${f.path} (${formatBytes(f.size)})\n================================================================================\n${f.content ?? ''}`
    );
    const header = [
      `PROYECTO: ${manifest.projectName}`,
      `ARCHIVOS DE CÓDIGO INCLUIDOS: ${textFiles.length}`,
      `EXPORTADO: ${new Date().toLocaleString('es-ES')}`,
      '',
    ].join('\n');
    const blob = new Blob([header + '\n' + sections.join('\n\n')], {
      type: 'text/plain;charset=utf-8;',
    });
    downloadBlob(blob, 'codigo-completo-plano-de-gala.txt');
    onNotify?.('Descargado código unificado (codigo-completo-plano-de-gala.txt)');
  };

  const handleCopyFile = async (file: SourceManifestEntry) => {
    if (file.isBinary || typeof file.content !== 'string') return;
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedPath(file.path);
      window.setTimeout(() => {
        setCopiedPath((curr) => (curr === file.path ? null : curr));
      }, 1800);
    } catch {
      onNotify?.('No se pudo copiar al portapapeles.');
    }
  };

  const handleDownloadSingleFile = async (file: SourceManifestEntry) => {
    const baseName = file.path.split('/').pop() || 'archivo.txt';
    if (!file.isBinary && typeof file.content === 'string') {
      const blob = new Blob([file.content], {
        type: 'text/plain;charset=utf-8;',
      });
      downloadBlob(blob, baseName);
      return;
    }
    if (file.previewUrl) {
      try {
        const res = await fetch(file.previewUrl);
        if (!res.ok) return;
        const blob = await res.blob();
        downloadBlob(blob, baseName);
      } catch {
        onNotify?.(`No se pudo descargar ${baseName}.`);
      }
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-2.5 sm:p-5 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="source-code-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#0A0907]/75 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative w-full max-w-6xl h-[90vh] gala-panel-relief rounded-2xl flex flex-col overflow-hidden text-[#F2FBF6]">
        <div className="shrink-0 bg-[#111915]/95 border-b border-[#4DFFA6]/30 px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="source-code-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold gala-text-relief leading-tight"
            >
              Extraer código completo
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#B4CBC0]">
              {manifest ? (
                <>
                  <span className="font-mono tabular-nums font-bold gala-text-phosphor-green">
                    {manifest.totalFiles} archivos
                  </span>
                  <span aria-hidden="true" className="text-[#4BF4FF]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums">
                    {manifest.totalCodeFiles} de código
                  </span>
                  <span aria-hidden="true" className="text-[#4BF4FF]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums">
                    {manifest.totalAssetFiles} imágenes
                  </span>
                  <span aria-hidden="true" className="text-[#4BF4FF]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums font-bold gala-text-phosphor-gold">
                    ZIP {formatBytes(manifest.zipSize)}
                  </span>
                </>
              ) : (
                <span>
                  Proyecto React + TypeScript + Vite + Zustand listo para
                  ejecutar
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={downloadingZip}
              onClick={() => void handleDownloadZip()}
              className="gala-btn-phosphor inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold disabled:opacity-60 rounded-lg whitespace-nowrap"
            >
              <FolderArchive
                className="w-4 h-4 text-[#F4FF57]"
                aria-hidden="true"
              />
              <span>
                {downloadingZip
                  ? 'Preparando ZIP...'
                  : 'Descargar proyecto (.zip)'}
              </span>
            </button>

            <button
              type="button"
              disabled={!manifest}
              onClick={handleDownloadConsolidatedTxt}
              className="gala-btn-gold-3d inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold disabled:opacity-45 rounded-lg whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Todo en .txt</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar extractor de código"
              className="gala-btn-3d p-2 text-[#B4CBC0] hover:text-[#4BF4FF] bg-[#16201B] border border-[#4DFFA6]/25 rounded-lg"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          <aside className="w-full md:w-80 shrink-0 bg-[#0B100E] border-b md:border-b-0 md:border-r border-[#4DFFA6]/25 flex flex-col max-h-[34vh] md:max-h-none">
            <div className="p-3 border-b border-[#4DFFA6]/20 space-y-2">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#4DFFA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar archivos..."
                  aria-label="Filtrar archivos del proyecto"
                  className="gala-input-relief w-full pl-8 pr-3 py-1.5 text-xs rounded-lg"
                />
              </div>

              <div
                role="group"
                aria-label="Filtrar tipo de archivo"
                className="gala-well-inset grid grid-cols-3 p-0.5 rounded-lg text-[11px]"
              >
                {(
                  [
                    { id: 'todos', label: 'Todos' },
                    { id: 'codigo', label: 'Código' },
                    { id: 'imagenes', label: 'Imágenes' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTypeFilter(opt.id)}
                    className={`py-1 font-semibold rounded-md transition-colors whitespace-nowrap ${
                      typeFilter === opt.id
                        ? 'bg-[#172821] text-[#4DFFA6] border border-[#4DFFA6]/45 shadow-xs'
                        : 'text-[#B4CBC0] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {loading && (
                <p className="px-3 py-6 text-xs text-[#B4CBC0] text-center">
                  Cargando archivos del proyecto...
                </p>
              )}

              {!loading && error && (
                <div className="p-3 text-xs text-[#FF85A6] space-y-2">
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={() => void loadManifest()}
                    className="gala-btn-3d px-3 py-1.5 text-xs font-semibold text-white bg-[#17231E] border border-[#4DFFA6]/35 rounded-lg"
                  >
                    Reintentar
                  </button>
                </div>
              )}

              {!loading && !error && filteredFiles.length === 0 && (
                <p className="px-3 py-6 text-xs text-[#B4CBC0] text-center">
                  No se encontraron archivos con ese filtro.
                </p>
              )}

              {!loading &&
                !error &&
                filteredFiles.map((file) => {
                  const isActive = selectedFile?.path === file.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${
                        isActive
                          ? 'bg-[#127D59] text-white border border-[#4DFFA6]/65 shadow-[0_0_12px_-4px_rgba(77,255,166,0.5)]'
                          : 'text-[#D8ECE1] hover:bg-[#17221D]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {file.isBinary ? (
                          <ImageIcon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-[#F4FF57]' : 'text-[#F4FF57]/80'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <FileCode2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-[#4DFFA6]' : 'text-[#4DFFA6]/80'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <span className="font-mono text-[11px] truncate">
                          {file.path}
                        </span>
                      </span>
                      <span
                        className={`font-mono tabular-nums text-[10px] shrink-0 ${
                          isActive ? 'text-[#F4FF57]' : 'text-[#8EA99B]'
                        }`}
                      >
                        {formatBytes(file.size)}
                      </span>
                    </button>
                  );
                })}
            </div>
          </aside>

          <section className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#111312] text-[#F3EFE6]">
            {selectedFile ? (
              <>
                <div className="shrink-0 bg-[#181B19] border-b border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                    <span className="font-mono text-xs font-semibold text-[#F1D68A] truncate">
                      {selectedFile.path}
                    </span>
                    <span aria-hidden="true" className="text-white/30">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-[#F3EFE6]/70">
                      {formatBytes(selectedFile.size)}
                    </span>
                    {!selectedFile.isBinary && (
                      <>
                        <span aria-hidden="true" className="text-white/30">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-[#F3EFE6]/70">
                          {selectedLines.length} líneas
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!selectedFile.isBinary && (
                      <button
                        type="button"
                        onClick={() => void handleCopyFile(selectedFile)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#FBF9F5] bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {copiedPath === selectedFile.path ? (
                          <>
                            <Check
                              className="w-3.5 h-3.5 text-[#8EE0C2]"
                              aria-hidden="true"
                            />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy
                              className="w-3.5 h-3.5 text-[#F1D68A]"
                              aria-hidden="true"
                            />
                            <span>Copiar archivo</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleDownloadSingleFile(selectedFile)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#FBF9F5] bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Download
                        className="w-3.5 h-3.5 text-[#F1D68A]"
                        aria-hidden="true"
                      />
                      <span>Descargar</span>
                    </button>
                  </div>
                </div>

                {selectedFile.isBinary ? (
                  <div className="flex-1 overflow-auto p-6 flex flex-col items-center justify-center gap-4">
                    {selectedFile.previewUrl ? (
                      <img
                        src={selectedFile.previewUrl}
                        alt={selectedFile.path}
                        referrerPolicy="no-referrer"
                        className="max-w-full max-h-[55vh] rounded-lg border border-[#D4B45E]/40 shadow-xl object-contain bg-black/40"
                      />
                    ) : (
                      <p className="text-xs text-[#F3EFE6]/70">
                        Archivo binario incluido en el paquete ZIP.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed">
                    <table className="w-full border-collapse">
                      <tbody>
                        {selectedLines.map((line, index) => (
                          <tr key={index} className="hover:bg-white/5">
                            <td className="select-none pr-4 text-right align-top text-[#F3EFE6]/35 tabular-nums w-10">
                              {index + 1}
                            </td>
                            <td className="whitespace-pre text-[#F3EFE6]/92">
                              {line || ' '}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-6 text-xs text-[#F3EFE6]/65">
                Selecciona un archivo de la lista para ver o copiar su código.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
