import {
  AssignmentsMap,
  SALON_TABLES,
  TAG_LABELS,
  formatSharedOccupantsSummary,
  getRemainingSeats,
  getTableCapacity,
} from '../types/seating';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportToCSV(
  assignments: AssignmentsMap,
  tableCapacities?: Record<string, number>
): void {
  const headers = [
    'Sector',
    'Mesa',
    'Estado',
    'Invitado o Familia',
    'Sillas ocupadas',
    'Capacidad',
    'Sillas sobrantes',
    'Etiqueta',
    'Notas',
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const table of SALON_TABLES) {
    const cap = getTableCapacity(table.tableId, tableCapacities);
    const entry = assignments[table.tableId];
    if (entry) {
      const occupied = Math.min(cap, Math.max(1, entry.guestsCount));
      const remaining = getRemainingSeats(occupied, cap);
      rows.push(
        [
          table.sectionName,
          table.label,
          entry.reservations.length > 1 ? 'Compartida' : 'Reservada',
          formatSharedOccupantsSummary(entry),
          occupied,
          cap,
          remaining,
          TAG_LABELS[entry.tag],
          entry.notes,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    } else {
      rows.push(
        [
          table.sectionName,
          table.label,
          'Libre',
          '',
          0,
          cap,
          cap,
          '',
          '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  const csvContent = '\uFEFF' + rows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerFileDownload(blob, 'distribucion-mesas-salon-dorado.csv');
}

export function exportToBackupJSON(assignments: AssignmentsMap): void {
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    assignments,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerFileDownload(blob, 'respaldo-salon-dorado.json');
}

export async function exportToStandaloneHTML(
  assignments: AssignmentsMap,
  tableCapacities?: Record<string, number>
): Promise<void> {
  const safeInitialData = JSON.stringify(assignments).replace(/</g, '\\u003c');
  const effectiveTables = SALON_TABLES.map((t) => ({
    ...t,
    capacity: getTableCapacity(t.tableId, tableCapacities),
  }));
  const safeTables = JSON.stringify(effectiveTables).replace(/</g, '\\u003c');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Plano de Gala — Salón Dorado (ECEME 2026)</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background-color: #12100C; color: #1F2421; }
    .font-display { font-family: 'Cormorant Garamond', Georgia, serif; }
    .font-mono-tab { font-family: 'IBM Plex Mono', monospace; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body class="min-h-screen antialiased bg-[#12100C] text-[#1F2421] p-4 sm:p-8">
  <main class="max-w-6xl mx-auto space-y-6">
    <section class="bg-[#FBF9F5] border border-[#C9A959] rounded-xl p-6 shadow-xl flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-display text-3xl sm:text-4xl font-bold">Salón Dorado — Distribución de Mesas</h1>
        <p id="summary-line" class="mt-1.5 text-sm text-[#5C635E] font-mono-tab"></p>
      </div>
      <div class="flex items-center gap-3">
        <input id="search-input" type="search" placeholder="Buscar invitado o mesa..." class="px-3.5 py-2 text-sm bg-white border border-[#E4DCCE] rounded-lg w-64" />
        <button onclick="window.print()" class="px-4 py-2 text-xs font-semibold text-white bg-[#0F6B4E] rounded-lg">Imprimir</button>
      </div>
    </section>
    <div id="tables-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>
  </main>
  <script>
    (function () {
      const TABLES = ${safeTables};
      const DATA = ${safeInitialData};
      let query = '';

      function render() {
        const grid = document.getElementById('tables-grid');
        grid.innerHTML = '';
        let occTables = 0, occSeats = 0, totalCap = 0;

        TABLES.forEach(function (t) {
          totalCap += t.capacity;
          const e = DATA[t.tableId];
          if (e) { occTables++; occSeats += e.guestsCount; }
          if (query) {
            const hay = (t.label + ' ' + t.sectionName + ' ' + (e ? e.guestName : 'libre')).toLowerCase();
            if (!hay.includes(query)) return;
          }
          const card = document.createElement('div');
          card.className = 'bg-white border border-[#E4DCCE] rounded-xl p-4 shadow-sm';
          const bookings = (e && e.reservations) ? e.reservations : (e ? [{ guestName: e.guestName, guestsCount: e.guestsCount }] : []);
          card.innerHTML =
            '<div class="flex items-center justify-between border-b border-[#E4DCCE] pb-2 mb-2">' +
              '<div><span class="font-bold text-[#0F6B4E]">' + t.label + '</span> <span class="text-xs text-[#5C635E]">· ' + t.sectionName + '</span></div>' +
              '<span class="font-mono-tab text-xs font-semibold">' + (e ? e.guestsCount : 0) + '/' + t.capacity + '</span>' +
            '</div>' +
            (bookings.length
              ? '<ul class="space-y-1 text-xs">' + bookings.map(function (b) { return '<li class="flex justify-between gap-2"><span>' + b.guestName + '</span><span class="font-mono-tab text-[#0F6B4E]">' + b.guestsCount + ' s.</span></li>'; }).join('') + '</ul>'
              : '<p class="text-xs italic text-[#5C635E]">Disponible (' + t.capacity + ' sillas)</p>');
          grid.appendChild(card);
        });

        document.getElementById('summary-line').textContent =
          occTables + ' / ' + TABLES.length + ' mesas ocupadas · ' + occSeats + ' / ' + totalCap + ' sillas ocupadas';
      }

      document.getElementById('search-input').addEventListener('input', function (ev) {
        query = ev.target.value.trim().toLowerCase();
        render();
      });
      render();
    })();
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  triggerFileDownload(blob, 'plano-de-gala-salon-dorado.html');
}
