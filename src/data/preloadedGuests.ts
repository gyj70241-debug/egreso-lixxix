import {
  AssignmentsMap,
  TableBooking,
  TableTag,
  getTableCapacity,
  summarizeBookings,
} from '../types/seating';

export interface PdfGuestRecord {
  nro: number;
  grado: string;
  nombres: string;
  asiste: 'CON ESPOSA' | 'SOLO';
  mesaPdf: string;
}

/**
 * Relación nominal completa extraída del PDF:
 * "RELACIÓN NOMINAL DE INVITADOS QUE ASISTEN AL EGRESO DE LA PROMOCIÓN DLXXIX DE LA ECEME. 2026"
 * Registros 1 al 120.
 */
export const PDF_GUEST_RECORDS: PdfGuestRecord[] = [
  // MESA A - B (Registros 1-11, todos CON ESPOSA -> 22 asientos)
  { nro: 1, grado: 'SR. ING.', nombres: 'ERNESTO JUSTINIANO URENDA', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 2, grado: 'SR. GRAL. EJTO.', nombres: 'VÍCTOR HUGO BALDERRAMA QUEZADA', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 3, grado: 'SR. GRAL. FZA. AÉ.', nombres: 'GONZALO RUIZ CISNEROS', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 4, grado: 'SR. ALMTE.', nombres: 'ALBERTO PÍO LOZA MACHACA', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 5, grado: 'SR. V. ALMTE.', nombres: 'ERNESTO ADALID ALFARO PALMA', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 6, grado: 'SR. GRAL. DIV. AÉ.', nombres: 'WILLIAM RICARDO FUNES DELGADILLO', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 7, grado: 'SR. GRAL. DIV.', nombres: 'HÉCTOR ALEJANDRO ALARCÓN ANTEZANA', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 8, grado: 'SR. GRAL. BRIG.', nombres: 'ROSSMER FRANCISCO GUTIÉRREZ LÓPEZ', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 9, grado: 'SR. GRAL. BRIG.', nombres: 'JAVIER ERWIN FERNÁNDEZ REVOLLO', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 10, grado: 'SR. GRAL. DIV.', nombres: 'JHONNY ANTEZANA CÁCERES', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },
  { nro: 11, grado: 'CNL. DAEN.', nombres: 'JOSÉ JHONNY PARDO PARDO', asiste: 'CON ESPOSA', mesaPdf: 'A - B' },

  // MESA 1 (Registros 12-20 -> 10 asientos)
  { nro: 12, grado: 'SR. GRAL. DIV. AÉ.', nombres: 'SERGIO FERNANDO LORA ARAOZ', asiste: 'SOLO', mesaPdf: '1' },
  { nro: 13, grado: 'SR. CNL. DAEN.', nombres: 'ALFREDO MARIO IRRAZABAL GUZMÁN', asiste: 'SOLO', mesaPdf: '1' },
  { nro: 14, grado: 'SR. GRAL. BRIG.', nombres: 'VÍCTOR HUGO SORIA GALVARRO CHAVARRÍA', asiste: 'SOLO', mesaPdf: '1' },
  { nro: 15, grado: 'SR. GRAL. BRIG.', nombres: 'AIBEN VLADIMIR BALDIVIEZO BALDIVIEZO', asiste: 'SOLO', mesaPdf: '1' },
  { nro: 16, grado: 'SR. CNL. DAEN.', nombres: 'DANY TORRICO MONTAÑO', asiste: 'SOLO', mesaPdf: '1' },
  { nro: 17, grado: 'SR. TCNL. DEM.', nombres: 'ARIEL ESCOBAR MOLINA', asiste: 'SOLO', mesaPdf: '1' },
  { nro: 18, grado: 'SR. CNL. DAEN. (SP.)', nombres: 'PACÍFICO ZÚÑIGA', asiste: 'SOLO', mesaPdf: '1' },
  { nro: 19, grado: 'SRA. GRAL. (SP)', nombres: 'GINA ERICKA FÁTIMA REQUE TERÁN GUMUCIO', asiste: 'SOLO', mesaPdf: '1' },
  { nro: 20, grado: 'SR. SOF. MTRE.', nombres: 'ROBERTO RAFAEL CHÁVEZ SEMPÉRTEGUI', asiste: 'CON ESPOSA', mesaPdf: '1' },

  // MESA 2 (Registros 21-25 -> 10 asientos)
  { nro: 21, grado: 'SR. GRAL. BRIG.', nombres: 'MIGUEL GERMÁN HEREDIA MENDIZÁBAL', asiste: 'CON ESPOSA', mesaPdf: '2' },
  { nro: 22, grado: 'SR. GRAL. BRIG.', nombres: 'MARCO ANTONIO CABERO MARTÍNEZ', asiste: 'CON ESPOSA', mesaPdf: '2' },
  { nro: 23, grado: 'SR. GRAL. BRIG.', nombres: 'JUAN JAVIER ZEBALLOS CABALLERO', asiste: 'CON ESPOSA', mesaPdf: '2' },
  { nro: 24, grado: 'SR. GRAL. BRIG.', nombres: 'JOSÉ ANTONIO CAMACHO ARANCIBIA', asiste: 'CON ESPOSA', mesaPdf: '2' },
  { nro: 25, grado: 'SR. GRAL. BRIG.', nombres: 'AMILCAR ÁLVAREZ VACA', asiste: 'CON ESPOSA', mesaPdf: '2' },

  // MESA 3 (Registros 26-30 -> 10 asientos)
  { nro: 26, grado: 'SR. GRAL. BRIG.', nombres: 'BORIS EIVER GUTIÉRREZ NAVA', asiste: 'CON ESPOSA', mesaPdf: '3' },
  { nro: 27, grado: 'SR. GRAL. BRIG.', nombres: 'ROBERTO MIRANDA ROJAS', asiste: 'CON ESPOSA', mesaPdf: '3' },
  { nro: 28, grado: 'SR. GRAL. BRIG.', nombres: 'MIGUEL ÁNGEL CORONADO SANJINÉS', asiste: 'CON ESPOSA', mesaPdf: '3' },
  { nro: 29, grado: 'SR. GRAL. BRIG.', nombres: 'ROBERT NERIO JORDÁN FUNK', asiste: 'CON ESPOSA', mesaPdf: '3' },
  { nro: 30, grado: 'SR. GRAL. BRIG.', nombres: 'EDSON OMAR PEÑARANDA ASTURIZAGA', asiste: 'CON ESPOSA', mesaPdf: '3' },

  // MESA 4 (Registros 31-35 -> 10 asientos)
  { nro: 31, grado: 'SR. CNL. DAEN.', nombres: 'JHORS DOUGLAS ALAVE GUZMÁN', asiste: 'CON ESPOSA', mesaPdf: '4' },
  { nro: 32, grado: 'SR. CNL. DAEN.', nombres: 'MARCO ANTONIO CANDIA PEÑALOZA', asiste: 'CON ESPOSA', mesaPdf: '4' },
  { nro: 33, grado: 'SR. GRAL. BRIG.', nombres: 'FRANZ LUCIO ANDRADE LOZA', asiste: 'CON ESPOSA', mesaPdf: '4' },
  { nro: 34, grado: 'SR. GRAL. BRIG.', nombres: 'EDUARDO GONZALO NOGALES GRAGEDA', asiste: 'CON ESPOSA', mesaPdf: '4' },
  { nro: 35, grado: 'SR. GRAL. BRIG.', nombres: 'MIGUEL GERMÁN HEREDIA MENDIZABAL', asiste: 'CON ESPOSA', mesaPdf: '4' },

  // MESA 5 (Registros 36-40 -> 10 asientos)
  { nro: 36, grado: 'SR. GRAL. BRIG. (SP.)', nombres: 'JOSÉ SOLIZ GEMIO', asiste: 'CON ESPOSA', mesaPdf: '5' },
  { nro: 37, grado: 'SR. GRAL. (SP)', nombres: 'LUIS ALBERTO PACHECO MONTAÑO', asiste: 'CON ESPOSA', mesaPdf: '5' },
  { nro: 38, grado: 'SR. GRAL. (SP)', nombres: 'JUAN CAROS MASSI GUZMÁN', asiste: 'CON ESPOSA', mesaPdf: '5' },
  { nro: 39, grado: 'SR. ALMTE. (SP)', nombres: 'JOSÉ LUIS CABAS VILLEGAS', asiste: 'CON ESPOSA', mesaPdf: '5' },
  { nro: 40, grado: 'SR. GRAL.', nombres: 'JOSÉ LUIS SUAREZ LANDIVAR', asiste: 'CON ESPOSA', mesaPdf: '5' },

  // MESA 6 (Registros 41-45 -> 9 asientos)
  { nro: 41, grado: 'SR. CNL. EB.', nombres: 'CRISTIANO ANDRADE ROCHA', asiste: 'CON ESPOSA', mesaPdf: '6' },
  { nro: 42, grado: 'SR. CNEL. DCEM.', nombres: 'ERICO GUSTAVO MEDINA VERA', asiste: 'CON ESPOSA', mesaPdf: '6' },
  { nro: 43, grado: 'SR. MY. INT. OEMA.', nombres: 'RICARDO DO SANTOS SALES', asiste: 'CON ESPOSA', mesaPdf: '6' },
  { nro: 44, grado: 'SR. TTE. CRL. OEM.', nombres: 'MICHEL JOSEPH LATORRE SOSAYA', asiste: 'SOLO', mesaPdf: '6' },
  { nro: 45, grado: 'SR. TC. OEM.', nombres: 'CRISTIAN JAVIER SILVA', asiste: 'CON ESPOSA', mesaPdf: '6' },

  // MESA 7 (Registros 46-50 -> 10 asientos)
  { nro: 46, grado: 'SR. CNL. DAEN.', nombres: 'JIMMY WILDERH VELARDE CAMACHO', asiste: 'CON ESPOSA', mesaPdf: '7' },
  { nro: 47, grado: 'SR. CNL. DAEN.', nombres: 'FÉLIX EDUARDO HERRERA TORREZ', asiste: 'CON ESPOSA', mesaPdf: '7' },
  { nro: 48, grado: 'SR. CNL. DAEN.', nombres: 'JOSÉ LUIS TABOADA BARRIENTOS', asiste: 'CON ESPOSA', mesaPdf: '7' },
  { nro: 49, grado: 'SR. CNL. DAEN.', nombres: 'RONALD MARCELO FUNES DELGADILLO', asiste: 'CON ESPOSA', mesaPdf: '7' },
  { nro: 50, grado: 'SR. CNL. DAEN.', nombres: 'JULIO CÉSAR ALCÓN GUARACHI', asiste: 'CON ESPOSA', mesaPdf: '7' },

  // MESA 8 (Registros 51-55 -> 10 asientos)
  { nro: 51, grado: 'SR. CAP. NAV. DAEN.', nombres: 'FRANKIE SILVER VILLEGAS SANDOVAL', asiste: 'CON ESPOSA', mesaPdf: '8' },
  { nro: 52, grado: 'SR. CAP. NAV. DAEN.', nombres: 'VÍCTOR HUGO VEGA GARECA', asiste: 'CON ESPOSA', mesaPdf: '8' },
  { nro: 53, grado: 'SR. CNL. DAEN.', nombres: 'JERÓNIMO WILFREDO JORDÁN PANOZO', asiste: 'CON ESPOSA', mesaPdf: '8' },
  { nro: 54, grado: 'SR. CNL. DAEN.', nombres: 'BORIS JUAN VÉLEZ OLAGUIBEL', asiste: 'CON ESPOSA', mesaPdf: '8' },
  { nro: 55, grado: 'SR. CNL. DAEN.', nombres: 'DANNY OSVALDO CUADROS ROJAS', asiste: 'CON ESPOSA', mesaPdf: '8' },

  // MESA 9 (Registros 56-60 -> 10 asientos)
  { nro: 56, grado: 'SR. TCNL. DEM.', nombres: 'PAOLO CÉSAR GARCÍA LLANOS', asiste: 'CON ESPOSA', mesaPdf: '9' },
  { nro: 57, grado: 'SR. TCNL. DEM.', nombres: 'MIGUEL EDUARDO SANTIESTEBAN STROEBEL', asiste: 'CON ESPOSA', mesaPdf: '9' },
  { nro: 58, grado: 'SR. TCNL. DEM.', nombres: 'MARCO ANTONIO PARDO GANDARILLAS', asiste: 'CON ESPOSA', mesaPdf: '9' },
  { nro: 59, grado: 'SR. TCNL. DEM.', nombres: 'STEVENS ABNER FARFÁN TAPIA', asiste: 'CON ESPOSA', mesaPdf: '9' },
  { nro: 60, grado: 'SR. CNL. DAEN.', nombres: 'EDSON YURI SEJAS CRESPO', asiste: 'CON ESPOSA', mesaPdf: '9' },

  // MESA 10 (Registros 61-65 -> 10 asientos)
  { nro: 61, grado: 'SR. TCNL. DEM.', nombres: 'FRANZ JHOVANNY PARRADO CLAROS', asiste: 'CON ESPOSA', mesaPdf: '10' },
  { nro: 62, grado: 'SR. TCNL. DIM.', nombres: 'DAVID TERRAZAS CHÁVEZ', asiste: 'CON ESPOSA', mesaPdf: '10' },
  { nro: 63, grado: 'SR. TCNL. DIM.', nombres: 'JESÚS CALDERÓN BOTELLO', asiste: 'CON ESPOSA', mesaPdf: '10' },
  { nro: 64, grado: 'SR. TCNL. DEM.', nombres: 'RAÚL VILLANUEVA JAITA', asiste: 'CON ESPOSA', mesaPdf: '10' },
  { nro: 65, grado: 'SR. SOF. MTRE.', nombres: 'ELÍAS FLORES LEÓN', asiste: 'CON ESPOSA', mesaPdf: '10' },

  // MESA 11 (Registros 66-70 -> 10 asientos)
  { nro: 66, grado: 'CNL. DAEN.', nombres: 'WILLIAM GUSTAVO BAPTISTA ROCABADO', asiste: 'CON ESPOSA', mesaPdf: '11' },
  { nro: 67, grado: 'CNL. DAEN.', nombres: 'CHRISTIAN YAMIL TAPIA SALINAS', asiste: 'CON ESPOSA', mesaPdf: '11' },
  { nro: 68, grado: 'CNL. DAEN.', nombres: 'JOHANN ANTONIO MONTECINOS ARNÉZ', asiste: 'CON ESPOSA', mesaPdf: '11' },
  { nro: 69, grado: 'CNL. DAEN.', nombres: 'PEDRO RENE WOLFF BALDIVIEZO', asiste: 'CON ESPOSA', mesaPdf: '11' },
  { nro: 70, grado: 'CNL. DAEN.', nombres: 'ROBERTO SERRANO VALERIANO', asiste: 'CON ESPOSA', mesaPdf: '11' },

  // MESA 12 (Registros 71-75 -> 10 asientos)
  { nro: 71, grado: 'CNL. DAEN.', nombres: 'MARCO ANTONIO TORANZO GUZMÁN', asiste: 'CON ESPOSA', mesaPdf: '12' },
  { nro: 72, grado: 'TCNL. DEM.', nombres: 'PEDRO PETER GALVEZ GALVEZ', asiste: 'CON ESPOSA', mesaPdf: '12' },
  { nro: 73, grado: 'TCNL. DEM.', nombres: 'DANIEL ANGULO ANTEZANA', asiste: 'CON ESPOSA', mesaPdf: '12' },
  { nro: 74, grado: 'TCNL. DEM.', nombres: 'VLADIMIR ROJAS CALDERÓN', asiste: 'CON ESPOSA', mesaPdf: '12' },
  { nro: 75, grado: 'TCNL. DEM.', nombres: 'HAROLD SOSSA MONTAÑO', asiste: 'CON ESPOSA', mesaPdf: '12' },

  // MESA 13 (Registros 76-80 -> 10 asientos)
  { nro: 76, grado: 'TCNL. DEM.', nombres: 'GASTÓN JAROL AVILA RIVAS', asiste: 'CON ESPOSA', mesaPdf: '13' },
  { nro: 77, grado: 'TCNL. DEM.', nombres: 'IVAN FUENTES ÁLVAREZ', asiste: 'CON ESPOSA', mesaPdf: '13' },
  { nro: 78, grado: 'TCNL. DEM.', nombres: 'ADRIÁN VILLARROEL VELIZ', asiste: 'CON ESPOSA', mesaPdf: '13' },
  { nro: 79, grado: 'TCNL. DEM.', nombres: 'BLADIMIR SOTO FARFÁN', asiste: 'CON ESPOSA', mesaPdf: '13' },
  { nro: 80, grado: 'TCNL. DEM.', nombres: 'SERGIO HERNÁN MORALES MILLÁN', asiste: 'CON ESPOSA', mesaPdf: '13' },

  // MESA 14 (Registros 81-85 -> 10 asientos)
  { nro: 81, grado: 'TCNL. DEM.', nombres: 'DANILO HÉCTOR AGUIRRE CLAVEL', asiste: 'CON ESPOSA', mesaPdf: '14' },
  { nro: 82, grado: 'MY. DEM.', nombres: 'DEMIS HENRY LINARES ALARCON', asiste: 'CON ESPOSA', mesaPdf: '14' },
  { nro: 83, grado: 'MY. DEM.', nombres: 'MIGUEL ANGEL ZAMBRANA GOMEZ', asiste: 'CON ESPOSA', mesaPdf: '14' },
  { nro: 84, grado: 'MY. DEM.', nombres: 'MARIO PABLO SOTO SÁNCHEZ', asiste: 'CON ESPOSA', mesaPdf: '14' },
  { nro: 85, grado: 'MY. DEM.', nombres: 'ROGER FIDEL PEREIRA CORTEZ', asiste: 'CON ESPOSA', mesaPdf: '14' },

  // MESA 15 (Registros 86-90 -> 9 asientos)
  { nro: 86, grado: 'MY. DEM.', nombres: 'JOSÉ NAPOLEÓN GODA BALCAZAR', asiste: 'CON ESPOSA', mesaPdf: '15' },
  { nro: 87, grado: 'MY. DEM.', nombres: 'ALVARO ARANDIA ENCINAS', asiste: 'CON ESPOSA', mesaPdf: '15' },
  { nro: 88, grado: 'MY. DEM.', nombres: 'BRIAN ROLANDO FERNANDEZ SEJAS', asiste: 'CON ESPOSA', mesaPdf: '15' },
  { nro: 89, grado: 'MY. DEM.', nombres: 'JEANETTE MELISSA SALGUERO LLANOS', asiste: 'SOLO', mesaPdf: '15' },
  { nro: 90, grado: 'MY. DEM.', nombres: 'RAUMI VANYA SIRPA RIVEROS', asiste: 'CON ESPOSA', mesaPdf: '15' },

  // MESA 16 (Registros 91-95 -> 10 asientos)
  { nro: 91, grado: 'MY. DEM.', nombres: 'CHARLES MICHAEL ORTIZ VALENCIA', asiste: 'CON ESPOSA', mesaPdf: '16' },
  { nro: 92, grado: 'MY. DEM.', nombres: 'JUAN MARCELO TORRICO LUIZAGA', asiste: 'CON ESPOSA', mesaPdf: '16' },
  { nro: 93, grado: 'SOF. MY. DEPSS.', nombres: 'MAGNO ADELIO PARI CONDORI', asiste: 'CON ESPOSA', mesaPdf: '16' },
  { nro: 94, grado: 'SOF. MY. DEPSS.', nombres: 'POLICARPIO RENÉ AGUILAR ARNEZ', asiste: 'CON ESPOSA', mesaPdf: '16' },
  { nro: 95, grado: 'SOF. MY. DEPSS.', nombres: 'OSCAR ARCE FERNÁNDEZ', asiste: 'CON ESPOSA', mesaPdf: '16' },

  // MESA 17 (Registros 96-102 -> 10 asientos)
  { nro: 96, grado: 'SOF. 1RO. DEPSS.', nombres: 'JOSÉ LUIS PÉREZ MARTÍNEZ', asiste: 'CON ESPOSA', mesaPdf: '17' },
  { nro: 97, grado: 'SOF. 2DO. DEPSS.', nombres: 'LUIS FLORES MEDINA', asiste: 'SOLO', mesaPdf: '17' },
  { nro: 98, grado: 'SOF. 2DO. DEPSS.', nombres: 'JUAN CARLOS ARANIBAR BALDERRAMA', asiste: 'SOLO', mesaPdf: '17' },
  { nro: 99, grado: 'SOF. 2DO. DEPSS.', nombres: 'ARIEL DELGADILLO POZO', asiste: 'CON ESPOSA', mesaPdf: '17' },
  { nro: 100, grado: 'SOF. 2DO. DEPSS.', nombres: 'ROBERTO CARLOS HUAYHUA PACHECO', asiste: 'SOLO', mesaPdf: '17' },
  { nro: 101, grado: 'SOF. 2DO. DEPSS.', nombres: 'MILTON BALDERRAMA ESCOBAR', asiste: 'SOLO', mesaPdf: '17' },
  { nro: 102, grado: 'SOF. 2DO. DEPSS.', nombres: 'DANIELA SILVIA NINA ESCOBAR', asiste: 'CON ESPOSA', mesaPdf: '17' },

  // MESA 18 (Registros 103-109 -> 11 asientos)
  { nro: 103, grado: 'SOF. 2DO. DEPSS.', nombres: 'ESTHER CAROLINA ALANES LOZANO', asiste: 'CON ESPOSA', mesaPdf: '18' },
  { nro: 104, grado: 'SOF. INCL. INT.', nombres: 'DELBY IVETH MEDINA CASTILLO', asiste: 'CON ESPOSA', mesaPdf: '18' },
  { nro: 105, grado: 'SGTO. 1RO. MOT.', nombres: 'JUAN CARLOS SILLERO QUISPE', asiste: 'CON ESPOSA', mesaPdf: '18' },
  { nro: 106, grado: 'SGTO.1RO.SERV.', nombres: 'MÓNICA NANCY SANABRIA AQUINO', asiste: 'CON ESPOSA', mesaPdf: '18' },
  { nro: 107, grado: 'SGTO.2DO. SERV.', nombres: 'RICHARD JUAN VELASCO MEJÍA', asiste: 'SOLO', mesaPdf: '18' },
  { nro: 108, grado: 'EC. PROF. III', nombres: 'NANCY SORIA TITO', asiste: 'SOLO', mesaPdf: '18' },
  { nro: 109, grado: 'EC. PROF. IV', nombres: 'CLAUDIA MOJICA ALELUYA', asiste: 'SOLO', mesaPdf: '18' },

  // MESA 19 (Registros 110-115 -> 8 asientos)
  { nro: 110, grado: 'EC. PROF. V', nombres: 'MARÍA JHOSELIN PEÑALOZA GUTIÉRREZ', asiste: 'SOLO', mesaPdf: '19' },
  { nro: 111, grado: 'EC. TEC. I', nombres: 'INGRID ROXANA PADILLA DE SAAVEDRA', asiste: 'CON ESPOSA', mesaPdf: '19' },
  { nro: 112, grado: 'EC. TEC. I', nombres: 'IVÁN ROSALES AGUILAR', asiste: 'SOLO', mesaPdf: '19' },
  { nro: 113, grado: 'EC. TEC. I', nombres: 'AIDA VACA MONASTERIO', asiste: 'SOLO', mesaPdf: '19' },
  { nro: 114, grado: 'EC. TEC. II', nombres: 'GEOVANNA H. CASTRO BARRENECHEA', asiste: 'CON ESPOSA', mesaPdf: '19' },
  { nro: 115, grado: 'EC. TÉC. V', nombres: 'MARIO ALEXANDER ACEBEY ARISPE', asiste: 'SOLO', mesaPdf: '19' },

  // MESA 20 (Registros 116-120 -> 7 asientos)
  { nro: 116, grado: 'EC. ADM. I', nombres: 'MARIEL FLORES LÓPEZ', asiste: 'CON ESPOSA', mesaPdf: '20' },
  { nro: 117, grado: 'EC. ADM. I', nombres: 'MARÍA CORAL VILLARROEL CABRERA', asiste: 'SOLO', mesaPdf: '20' },
  { nro: 118, grado: 'EC. ADM. IV', nombres: 'RODRIGO SANTOS CALLISAYA BLANCO', asiste: 'SOLO', mesaPdf: '20' },
  { nro: 119, grado: 'EC. ADM. IV', nombres: 'JUDITH ESTELA BERZAÍN QUIROGA', asiste: 'CON ESPOSA', mesaPdf: '20' },
  { nro: 120, grado: 'EC. APAD. V', nombres: 'SANTIAGO TORRICO FERNÁNDEZ', asiste: 'SOLO', mesaPdf: '20' },
];

function resolveTagForTable(tableId: string): TableTag {
  if (tableId === 'testera-a' || tableId === 'mesa-b') return 'honor';
  return 'estandar';
}

export function buildPreloadedAssignments(): AssignmentsMap {
  const grouped: Record<string, TableBooking[]> = {};
  const TESTERA_A_LIMIT = getTableCapacity('testera-a'); // 11 lugares
  let testeraASeats = 0;

  const pushBooking = (tableId: string, booking: TableBooking) => {
    if (!grouped[tableId]) grouped[tableId] = [];
    grouped[tableId].push(booking);
  };

  for (const record of PDF_GUEST_RECORDS) {
    const fullName = `${record.grado} ${record.nombres}`.trim();
    const seatsNeeded = record.asiste === 'CON ESPOSA' ? 2 : 1;

    if (record.mesaPdf === 'A - B') {
      const remainingInA = TESTERA_A_LIMIT - testeraASeats;
      if (remainingInA >= seatsNeeded) {
        pushBooking('testera-a', {
          guestName: fullName,
          guestsCount: seatsNeeded,
          tag: 'honor',
          notes: record.asiste === 'CON ESPOSA' ? 'CON ACOMPAÑANTE' : 'SOLO',
        });
        testeraASeats += seatsNeeded;
      } else if (remainingInA > 0) {
        // Llena exactamente los 11 lugares de Testera A y traslada el acompañante restante a Mesa B
        pushBooking('testera-a', {
          guestName: fullName,
          guestsCount: remainingInA,
          tag: 'honor',
          notes: 'TITULAR EN TESTERA A (ACOMPAÑANTE EN MESA B)',
        });
        testeraASeats += remainingInA;

        const overflowSeats = seatsNeeded - remainingInA;
        pushBooking('mesa-b', {
          guestName: `ACOMPAÑANTE DE ${fullName}`,
          guestsCount: overflowSeats,
          tag: 'honor',
          notes: 'ASIGNADO A MESA B TRAS COMPLETAR TESTERA A',
        });
      } else {
        pushBooking('mesa-b', {
          guestName: fullName,
          guestsCount: seatsNeeded,
          tag: 'honor',
          notes: record.asiste === 'CON ESPOSA' ? 'CON ACOMPAÑANTE' : 'SOLO',
        });
      }
      continue;
    }

    const tableId = `mesa-${record.mesaPdf}`;
    pushBooking(tableId, {
      guestName: fullName,
      guestsCount: seatsNeeded,
      tag: resolveTagForTable(tableId),
      notes: record.asiste === 'CON ESPOSA' ? 'CON ACOMPAÑANTE' : 'SOLO',
    });
  }

  const now = Date.now();
  const map: AssignmentsMap = {};
  for (const [tableId, bookings] of Object.entries(grouped)) {
    const cap = getTableCapacity(tableId);
    const summary = summarizeBookings(bookings, cap);
    map[tableId] = {
      guestName: summary.guestName,
      guestsCount: summary.guestsCount,
      tag: summary.tag,
      notes: summary.notes,
      reservations: summary.reservations,
      updatedAt: now,
    };
  }

  return map;
}
