import { CROQUIS_FLOOR_LABELS } from '../utils/croquisLayout';

export function CroquisStaticLabels() {
  return (
    <>
      {/* Pista de Baile horizontal sobre el piso de madera */}
      <svg
        viewBox="0 0 320 90"
        aria-hidden="true"
        style={{ left: '56.2%', top: '34.2%' }}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[25%] aspect-[320/90] z-[5] select-none overflow-visible drop-shadow-[0_3px_5px_rgba(0,0,0,0.55)]"
      >
        <text
          x="160"
          y="48"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#121A15"
          stroke="#FFF4DA"
          strokeWidth="5"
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
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[5.8%] aspect-[96/52] z-[5] select-none overflow-visible drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
      >
        <text
          x="48"
          y="18"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#F4FF57"
          stroke="#06120D"
          strokeWidth="3.2"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          fontSize="18"
          fontWeight="700"
          fontFamily="Cormorant Garamond, Georgia, serif"
        >
          Conjunto
        </text>
        <text
          x="48"
          y="37"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#4DFFA6"
          stroke="#06120D"
          strokeWidth="3.2"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          fontSize="18"
          fontWeight="700"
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
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[5.6%] aspect-[96/60] z-[5] select-none overflow-visible drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
      >
        <path
          d="M48 25 L48 8 M48 8 L41 16 M48 8 L55 16"
          fill="none"
          stroke="#063B20"
          strokeWidth="5.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M48 25 L48 8 M48 8 L41 16 M48 8 L55 16"
          fill="none"
          stroke="#2DFF9E"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="48"
          y="42"
          dominantBaseline="central"
          textAnchor="middle"
          fill="#0B1811"
          stroke="#E8FFF3"
          strokeWidth="3.8"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          fontSize="20"
          fontWeight="700"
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
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[3.3%] aspect-[44/34] z-[5] select-none overflow-visible drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)]"
        >
          <text
            x="22"
            y="17"
            dominantBaseline="central"
            textAnchor="middle"
            fill="#0D1611"
            stroke="#FFF8E8"
            strokeWidth="3.6"
            paintOrder="stroke fill"
            strokeLinejoin="round"
            fontSize="25"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {item.label}
          </text>
        </svg>
      ))}
    </>
  );
}
