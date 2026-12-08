import { CROQUIS_FLOOR_LABELS } from '../utils/croquisLayout';

export function CroquisStaticLabels() {
  return (
    <>
      {/* Pista de Baile horizontal sobre el piso de madera */}
      <svg
        viewBox="0 0 320 90"
        aria-hidden="true"
        style={{ left: '56.2%', top: '34.2%' }}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[25%] aspect-[320/90] z-[5] select-none overflow-visible"
      >
        <text
          x="160"
          y="48"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#1C140C"
          stroke="#F7E6CA"
          strokeWidth="4.5"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          fontSize="44"
          fontWeight="700"
          fontStyle="italic"
          fontFamily="Cormorant Garamond, Georgia, serif"
        >
          Pista de Baile
        </text>
      </svg>

      {/* Conjunto Musical en posición vertical/derecha sobre el escenario */}
      <svg
        viewBox="0 0 96 52"
        aria-hidden="true"
        style={{ left: '91.7%', top: '34.6%' }}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[5.8%] aspect-[96/52] z-[5] select-none overflow-visible"
      >
        <text
          x="48"
          y="18"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="18"
          fontWeight="600"
          fontFamily="Cormorant Garamond, Georgia, serif"
        >
          Conjunto
        </text>
        <text
          x="48"
          y="37"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="18"
          fontWeight="600"
          fontFamily="Cormorant Garamond, Georgia, serif"
        >
          Musical
        </text>
      </svg>

      {/* Ingreso derecho con flecha apuntando hacia la puerta */}
      <svg
        viewBox="0 0 96 60"
        aria-hidden="true"
        style={{ left: '39.5%', top: '93.2%' }}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[5.6%] aspect-[96/60] z-[5] select-none overflow-visible"
      >
        <path
          d="M48 25 L48 8 M48 8 L41 16 M48 8 L55 16"
          fill="none"
          stroke="#15803D"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="48"
          y="42"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#1A1510"
          fontSize="20"
          fontWeight="600"
          fontFamily="Cormorant Garamond, Georgia, serif"
        >
          Ingreso
        </text>
      </svg>

      {/* Números (1-21) y letras (A, B) de referencia en posición derecha/vertical */}
      {CROQUIS_FLOOR_LABELS.map((item) => (
        <svg
          key={`floor-label-${item.label}`}
          viewBox="0 0 44 34"
          aria-hidden="true"
          style={{ left: `${item.xPct}%`, top: `${item.yPct}%` }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[3.3%] aspect-[44/34] z-[5] select-none overflow-visible"
        >
          <text
            x="22"
            y="17"
            dominantBaseline="central"
            textAnchor="middle"
            fill="#14110E"
            stroke="#F4E5D6"
            strokeWidth="3"
            paintOrder="stroke fill"
            strokeLinejoin="round"
            fontSize="25"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {item.label}
          </text>
        </svg>
      ))}
    </>
  );
}
