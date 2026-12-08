import { useEffect, useState } from 'react';
import {
  SALON_TABLES,
  SalonTableShape,
  SEATS_PER_TABLE,
  toReservationUpper,
} from '../types/seating';

export type TableShape = SalonTableShape;

export const CROQUIS_IMAGE_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-12-07_at_20.43.51_5ba22747.jpeg';
export const CROQUIS_IMAGE_WIDTH = 1280;
export const CROQUIS_IMAGE_HEIGHT = 961;
export const CROQUIS_ASPECT = CROQUIS_IMAGE_WIDTH / CROQUIS_IMAGE_HEIGHT;

let cachedLandscapeUrl: string | null = null;
let cachedLandscapePromise: Promise<string> | null = null;

export function loadRotatedLandscapeCroquis(): Promise<string> {
  if (cachedLandscapeUrl) {
    return Promise.resolve(cachedLandscapeUrl);
  }
  if (cachedLandscapePromise) {
    return cachedLandscapePromise;
  }

  cachedLandscapePromise = new Promise<string>((resolve, reject) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      reject(new Error('No browser canvas environment'));
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = CROQUIS_IMAGE_WIDTH;
        canvas.height = CROQUIS_IMAGE_HEIGHT;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(
          img,
          -CROQUIS_IMAGE_HEIGHT / 2,
          -CROQUIS_IMAGE_WIDTH / 2,
          CROQUIS_IMAGE_HEIGHT,
          CROQUIS_IMAGE_WIDTH
        );
        ctx.restore();

        // Cubrir el texto rotado "Pista de Baile" reflejando madera vertical limpia adyacente
        const patchY = 242;
        const patchH = 174;
        const leftAxisX = 615;
        const rightAxisX = 845;
        const leftSampleW = 130;
        const rightSampleW = 95;
        const rightFillW = 125;

        const leftTile = document.createElement('canvas');
        leftTile.width = leftSampleW;
        leftTile.height = patchH;
        const lCtx = leftTile.getContext('2d');
        if (lCtx) {
          lCtx.translate(leftSampleW, 0);
          lCtx.scale(-1, 1);
          lCtx.drawImage(
            canvas,
            leftAxisX - leftSampleW,
            patchY,
            leftSampleW,
            patchH,
            0,
            0,
            leftSampleW,
            patchH
          );
          ctx.drawImage(leftTile, leftAxisX, patchY);
        }

        const rightTile = document.createElement('canvas');
        rightTile.width = rightFillW;
        rightTile.height = patchH;
        const rCtx = rightTile.getContext('2d');
        if (rCtx) {
          rCtx.save();
          rCtx.translate(rightFillW, 0);
          rCtx.scale(-1, 1);
          rCtx.drawImage(
            canvas,
            rightAxisX,
            patchY,
            rightSampleW,
            patchH,
            0,
            0,
            rightFillW,
            patchH
          );
          rCtx.restore();

          rCtx.globalCompositeOperation = 'destination-in';
          const mask = rCtx.createLinearGradient(0, 0, rightFillW, 0);
          mask.addColorStop(0, 'rgba(0,0,0,0)');
          mask.addColorStop(0.24, 'rgba(0,0,0,1)');
          mask.addColorStop(1, 'rgba(0,0,0,1)');
          rCtx.fillStyle = mask;
          rCtx.fillRect(0, 0, rightFillW, patchH);

          ctx.drawImage(rightTile, rightAxisX - rightFillW, patchY);
        }

        // Limpiar números y letras rotados del croquis base (A, B, 1..21, Ingreso y Conjunto Musical)
        // para redibujarlos derechos encima mediante CroquisStaticLabels.
        const imgData = ctx.getImageData(
          0,
          0,
          CROQUIS_IMAGE_WIDTH,
          CROQUIS_IMAGE_HEIGHT
        );

        for (const lbl of CROQUIS_FLOOR_LABELS) {
          inpaintRegion(
            imgData.data,
            CROQUIS_IMAGE_WIDTH,
            CROQUIS_IMAGE_HEIGHT,
            lbl.x0,
            lbl.y0,
            lbl.x1,
            lbl.y1,
            (r, g, b) => {
              const lum = (r + g + b) / 3;
              const sat = Math.max(r, g, b) - Math.min(r, g, b);
              // Tinta gris/negra del número/letra sobre piso claro (evita tocar hojas verdes)
              return lum < 162 && sat < 45;
            },
            1
          );
        }

        // Limpiar "Ingreso" + flecha verde rotada
        inpaintRegion(
          imgData.data,
          CROQUIS_IMAGE_WIDTH,
          CROQUIS_IMAGE_HEIGHT,
          474,
          852,
          538,
          944,
          (r, g, b) => r < 222 || g < 210 || b < 192,
          1
        );

        // Limpiar "Conjunto Musical" blanco rotado sobre el fondo púrpura del escenario
        inpaintRegion(
          imgData.data,
          CROQUIS_IMAGE_WIDTH,
          CROQUIS_IMAGE_HEIGHT,
          1146,
          272,
          1202,
          394,
          (r, g, b) => (r + g + b) / 3 > 92,
          1
        );

        ctx.putImageData(imgData, 0, 0);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
        cachedLandscapeUrl = dataUrl;
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load croquis base image'));
    };

    img.src = CROQUIS_IMAGE_SRC;
  });

  return cachedLandscapePromise;
}

export interface CroquisFloorLabel {
  label: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  xPct: number;
  yPct: number;
}

export const CROQUIS_FLOOR_LABELS: CroquisFloorLabel[] = [
  { label: 'A', x0: 124, y0: 482, x1: 163, y1: 516 },
  { label: 'B', x0: 349, y0: 169, x1: 385, y1: 197 },
  { label: '1', x0: 319, y0: 511, x1: 355, y1: 530 },
  { label: '2', x0: 470, y0: 72, x1: 506, y1: 97 },
  { label: '3', x0: 562, y0: 451, x1: 598, y1: 476 },
  { label: '4', x0: 598, y0: 166, x1: 632, y1: 192 },
  { label: '5', x0: 728, y0: 452, x1: 764, y1: 476 },
  { label: '6', x0: 724, y0: 76, x1: 760, y1: 101 },
  { label: '7', x0: 853, y0: 169, x1: 888, y1: 193 },
  { label: '8', x0: 904, y0: 453, x1: 941, y1: 478 },
  { label: '9', x0: 975, y0: 74, x1: 1011, y1: 99 },
  { label: '10', x0: 1050, y0: 491, x1: 1086, y1: 537 },
  { label: '11', x0: 1200, y0: 101, x1: 1237, y1: 141 },
  { label: '13', x0: 1158, y0: 642, x1: 1193, y1: 685 },
  { label: '12', x0: 1153, y0: 765, x1: 1189, y1: 814 },
  { label: '19', x0: 1022, y0: 641, x1: 1059, y1: 686 },
  { label: '18', x0: 1018, y0: 767, x1: 1055, y1: 812 },
  { label: '17', x0: 895, y0: 645, x1: 931, y1: 690 },
  { label: '16', x0: 893, y0: 768, x1: 929, y1: 814 },
  { label: '15', x0: 755, y0: 637, x1: 792, y1: 683 },
  { label: '14', x0: 761, y0: 773, x1: 797, y1: 818 },
  { label: '21', x0: 627, y0: 639, x1: 663, y1: 685 },
  { label: '20', x0: 628, y0: 778, x1: 664, y1: 824 },
].map((item) => ({
  ...item,
  xPct: Number((((item.x0 + item.x1) / 2 / CROQUIS_IMAGE_WIDTH) * 100).toFixed(2)),
  yPct: Number((((item.y0 + item.y1) / 2 / CROQUIS_IMAGE_HEIGHT) * 100).toFixed(2)),
}));

function inpaintRegion(
  data: Uint8ClampedArray,
  imgW: number,
  imgH: number,
  rx0: number,
  ry0: number,
  rx1: number,
  ry1: number,
  isTarget: (r: number, g: number, b: number) => boolean,
  dilatePx = 1
) {
  const x0 = Math.max(2, rx0);
  const y0 = Math.max(2, ry0);
  const x1 = Math.min(imgW - 3, rx1);
  const y1 = Math.min(imgH - 3, ry1);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  if (w <= 0 || h <= 0) return;

  const baseMask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = ((y0 + y) * imgW + (x0 + x)) * 4;
      if (isTarget(data[idx], data[idx + 1], data[idx + 2])) {
        baseMask[y * w + x] = 1;
      }
    }
  }

  const mask = new Uint8Array(baseMask);
  if (dilatePx > 0) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!baseMask[y * w + x]) continue;
        for (let dy = -dilatePx; dy <= dilatePx; dy++) {
          for (let dx = -dilatePx; dx <= dilatePx; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
              mask[ny * w + nx] = 1;
            }
          }
        }
      }
    }
  }

  const isCleanGlobal = (gx: number, gy: number): boolean => {
    if (gx < 0 || gx >= imgW || gy < 0 || gy >= imgH) return false;
    if (gx >= x0 && gx <= x1 && gy >= y0 && gy <= y1) {
      return mask[(gy - y0) * w + (gx - x0)] === 0;
    }
    const idx = (gy * imgW + gx) * 4;
    return !isTarget(data[idx], data[idx + 1], data[idx + 2]);
  };

  const outR = new Float32Array(w * h);
  const outG = new Float32Array(w * h);
  const outB = new Float32Array(w * h);

  const dirs: [number, number, number][] = [
    [-1, 0, 1.35],
    [1, 0, 1.35],
    [0, -1, 1.0],
    [0, 1, 1.0],
  ];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const mIdx = y * w + x;
      if (!mask[mIdx]) continue;

      const gx = x0 + x;
      const gy = y0 + y;
      let sumW = 0;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;

      for (const [dx, dy, dirBias] of dirs) {
        for (let step = 1; step <= 28; step++) {
          const sx = gx + dx * step;
          const sy = gy + dy * step;
          if (isCleanGlobal(sx, sy)) {
            const idx = (sy * imgW + sx) * 4;
            const weight = dirBias / step;
            sumW += weight;
            sumR += data[idx] * weight;
            sumG += data[idx + 1] * weight;
            sumB += data[idx + 2] * weight;
            break;
          }
        }
      }

      if (sumW > 0) {
        outR[mIdx] = sumR / sumW;
        outG[mIdx] = sumG / sumW;
        outB[mIdx] = sumB / sumW;
      } else {
        const idx = (gy * imgW + gx) * 4;
        outR[mIdx] = data[idx];
        outG[mIdx] = data[idx + 1];
        outB[mIdx] = data[idx + 2];
      }
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const mIdx = y * w + x;
      if (!mask[mIdx]) continue;
      const idx = ((y0 + y) * imgW + (x0 + x)) * 4;
      data[idx] = Math.round(outR[mIdx]);
      data[idx + 1] = Math.round(outG[mIdx]);
      data[idx + 2] = Math.round(outB[mIdx]);
    }
  }
}

export function useHorizontalCroquisSrc() {
  const [rotatedSrc, setRotatedSrc] = useState<string | null>(
    cachedLandscapeUrl
  );
  const [hasError, setHasError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    if (cachedLandscapeUrl) {
      setRotatedSrc(cachedLandscapeUrl);
      return;
    }
    loadRotatedLandscapeCroquis()
      .then((url) => {
        if (active) {
          setRotatedSrc(url);
          setHasError(false);
        }
      })
      .catch(() => {
        if (active) {
          setHasError(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    src: rotatedSrc,
    hasError,
    markError: () => setHasError(true),
  };
}

export interface TableLayoutSlot {
  tableId: string;
  code: string;
  label: string;
  sectionId: number;
  sectionName: string;
  tableNumber: number;
  shape: SalonTableShape;
  capacity: number;
  xPct: number;
  yPct: number;
}

export interface SalonFocusZone {
  id: number;
  label: string;
  xPct: number;
  yPct: number;
  zoom: number;
}

export const SALON_FOCUS_ZONES: SalonFocusZone[] = [
  { id: 1, label: 'Salón Principal (A, B, 1–11)', xPct: 48, yPct: 33, zoom: 145 },
  { id: 4, label: 'Pista y Conjunto Musical', xPct: 64, yPct: 34, zoom: 165 },
  { id: 2, label: 'Anexo (12–21)', xPct: 66, yPct: 76, zoom: 165 },
];

// Coordenadas transformadas por rotación de 90° en sentido horario:
// Testera A a la izquierda, Conjunto Musical a la derecha, Anexo en franja inferior.
const COORDINATES_BY_TABLE_ID: Record<string, { xPct: number; yPct: number }> = {
  // Cabecera izquierda (Testera A vertical)
  'testera-a': { xPct: 11.5, yPct: 31.8 },

  // Fila superior del Salón Principal (B, 2, 4, 6, 7, 9, 11)
  'mesa-b': { xPct: 27.9, yPct: 12.3 },
  'mesa-2': { xPct: 37.8, yPct: 16.0 },
  'mesa-4': { xPct: 47.7, yPct: 12.3 },
  'mesa-6': { xPct: 57.4, yPct: 16.0 },
  'mesa-7': { xPct: 67.4, yPct: 12.3 },
  'mesa-9': { xPct: 77.7, yPct: 16.0 },
  'mesa-11': { xPct: 89.2, yPct: 12.3 },

  // Fila central debajo de la pista de baile (1, 3, 5, 8, 10)
  'mesa-1': { xPct: 30.8, yPct: 54.4 },
  'mesa-3': { xPct: 44.8, yPct: 53.2 },
  'mesa-5': { xPct: 58.2, yPct: 53.2 },
  'mesa-8': { xPct: 73.2, yPct: 53.2 },
  'mesa-10': { xPct: 88.2, yPct: 53.1 },

  // Anexo (Mesas 12 a 21 en franja inferior: 21/20 a la izquierda, 13/12 a la derecha)
  'mesa-21': { xPct: 44.8, yPct: 69.5 },
  'mesa-15': { xPct: 55.7, yPct: 69.6 },
  'mesa-17': { xPct: 66.2, yPct: 69.5 },
  'mesa-19': { xPct: 76.8, yPct: 69.6 },
  'mesa-13': { xPct: 87.8, yPct: 69.5 },

  'mesa-20': { xPct: 44.8, yPct: 82.2 },
  'mesa-14': { xPct: 55.7, yPct: 82.2 },
  'mesa-16': { xPct: 66.2, yPct: 82.2 },
  'mesa-18': { xPct: 76.8, yPct: 82.2 },
  'mesa-12': { xPct: 87.8, yPct: 82.2 },
};

export const TABLE_SLOTS: TableLayoutSlot[] = SALON_TABLES.map((t) => {
  const coords = COORDINATES_BY_TABLE_ID[t.tableId] ?? { xPct: 50, yPct: 50 };
  return {
    ...t,
    xPct: coords.xPct,
    yPct: coords.yPct,
  };
});

export function getRoundChairs(chairCount = SEATS_PER_TABLE) {
  return Array.from({ length: chairCount }, (_, idx) => {
    const angleDeg = idx * (360 / chairCount) - 90;
    const rad = (angleDeg * Math.PI) / 180;
    return {
      chairNum: idx + 1,
      cx: Number((40 + 33 * Math.cos(rad)).toFixed(1)),
      cy: Number((40 + 33 * Math.sin(rad)).toFixed(1)),
      rot: angleDeg + 90,
    };
  });
}

export const ROUND_CHAIRS = getRoundChairs(SEATS_PER_TABLE);

export function getRectHChairs(chairCount = SEATS_PER_TABLE) {
  if (chairCount <= 10) {
    return [
      { chairNum: 1, x: 20, y: 2, w: 12, h: 7 },
      { chairNum: 2, x: 38, y: 2, w: 12, h: 7 },
      { chairNum: 3, x: 56, y: 2, w: 12, h: 7 },
      { chairNum: 4, x: 74, y: 2, w: 12, h: 7 },
      { chairNum: 5, x: 96, y: 21, w: 7, h: 12 },
      { chairNum: 6, x: 74, y: 45, w: 12, h: 7 },
      { chairNum: 7, x: 56, y: 45, w: 12, h: 7 },
      { chairNum: 8, x: 38, y: 45, w: 12, h: 7 },
      { chairNum: 9, x: 20, y: 45, w: 12, h: 7 },
      { chairNum: 10, x: 3, y: 21, w: 7, h: 12 },
    ];
  }

  if (chairCount === 11) {
    return [
      { chairNum: 1, x: 14, y: 2, w: 11, h: 7 },
      { chairNum: 2, x: 30, y: 2, w: 11, h: 7 },
      { chairNum: 3, x: 46, y: 2, w: 11, h: 7 },
      { chairNum: 4, x: 62, y: 2, w: 11, h: 7 },
      { chairNum: 5, x: 78, y: 2, w: 11, h: 7 },
      { chairNum: 6, x: 96, y: 21, w: 7, h: 12 },
      { chairNum: 7, x: 74, y: 45, w: 12, h: 7 },
      { chairNum: 8, x: 56, y: 45, w: 12, h: 7 },
      { chairNum: 9, x: 38, y: 45, w: 12, h: 7 },
      { chairNum: 10, x: 20, y: 45, w: 12, h: 7 },
      { chairNum: 11, x: 3, y: 21, w: 7, h: 12 },
    ];
  }

  const sideSlots = Math.max(2, chairCount - 2);
  const topCount = Math.ceil(sideSlots / 2);
  const bottomCount = sideSlots - topCount;
  const chairs: { chairNum: number; x: number; y: number; w: number; h: number }[] = [];
  let num = 1;

  const topSpan = 76;
  const topStep = topSpan / Math.max(1, topCount - 1);
  const topW = Math.max(6, Math.min(11, Math.floor(topSpan / topCount) - 3));
  for (let i = 0; i < topCount; i++) {
    const cx = topCount === 1 ? 53 : 15 + i * topStep;
    chairs.push({ chairNum: num++, x: Number((cx - topW / 2).toFixed(1)), y: 2, w: topW, h: 7 });
  }

  chairs.push({ chairNum: num++, x: 96, y: 21, w: 7, h: 12 });

  const botSpan = 76;
  const botStep = botSpan / Math.max(1, bottomCount - 1);
  const botW = Math.max(6, Math.min(11, Math.floor(botSpan / Math.max(1, bottomCount)) - 3));
  for (let i = bottomCount - 1; i >= 0; i--) {
    const cx = bottomCount === 1 ? 53 : 15 + i * botStep;
    chairs.push({ chairNum: num++, x: Number((cx - botW / 2).toFixed(1)), y: 45, w: botW, h: 7 });
  }

  chairs.push({ chairNum: num++, x: 3, y: 21, w: 7, h: 12 });
  return chairs;
}

export const RECT_H_CHAIRS = getRectHChairs(SEATS_PER_TABLE);

export function getRectVChairs(chairCount = SEATS_PER_TABLE) {
  if (chairCount <= 10) {
    return [
      { chairNum: 1, x: 2, y: 18, w: 7, h: 12 },
      { chairNum: 2, x: 2, y: 36, w: 7, h: 12 },
      { chairNum: 3, x: 2, y: 54, w: 7, h: 12 },
      { chairNum: 4, x: 2, y: 72, w: 7, h: 12 },
      { chairNum: 5, x: 21, y: 3, w: 12, h: 7 },
      { chairNum: 6, x: 45, y: 18, w: 7, h: 12 },
      { chairNum: 7, x: 45, y: 36, w: 7, h: 12 },
      { chairNum: 8, x: 45, y: 54, w: 7, h: 12 },
      { chairNum: 9, x: 45, y: 72, w: 7, h: 12 },
      { chairNum: 10, x: 21, y: 96, w: 12, h: 7 },
    ];
  }

  const sideSlots = Math.max(2, chairCount - 2);
  const leftCount = Math.ceil(sideSlots / 2);
  const rightCount = sideSlots - leftCount;
  const chairs: { chairNum: number; x: number; y: number; w: number; h: number }[] = [];
  let num = 1;

  const leftSpan = 68;
  const leftStep = leftSpan / Math.max(1, leftCount - 1);
  const leftH = Math.max(6, Math.min(11, Math.floor(leftSpan / leftCount) - 3));
  for (let i = 0; i < leftCount; i++) {
    const cy = leftCount === 1 ? 53 : 19 + i * leftStep;
    chairs.push({ chairNum: num++, x: 2, y: Number((cy - leftH / 2).toFixed(1)), w: 7, h: leftH });
  }

  chairs.push({ chairNum: num++, x: 21, y: 3, w: 12, h: 7 });

  const rightSpan = 68;
  const rightStep = rightSpan / Math.max(1, rightCount - 1);
  const rightH = Math.max(6, Math.min(11, Math.floor(rightSpan / Math.max(1, rightCount)) - 3));
  for (let i = 0; i < rightCount; i++) {
    const cy = rightCount === 1 ? 53 : 19 + i * rightStep;
    chairs.push({ chairNum: num++, x: 45, y: Number((cy - rightH / 2).toFixed(1)), w: 7, h: rightH });
  }

  chairs.push({ chairNum: num++, x: 21, y: 96, w: 12, h: 7 });
  return chairs;
}

export function getTesteraVChairs(chairCount = 11) {
  const safeCount = Math.max(1, Math.min(20, Math.round(chairCount)));
  if (safeCount === 11) {
    return Array.from({ length: 11 }, (_, idx) => ({
      chairNum: idx + 1,
      x: 4,
      y: 16 + idx * 21,
      w: 11,
      h: 14,
    }));
  }

  const startY = 14;
  const endY = 246;
  const usable = endY - startY;
  const step = safeCount > 1 ? usable / safeCount : usable;
  const h = Math.max(6, Math.min(14, Math.floor(step - 3)));
  return Array.from({ length: safeCount }, (_, idx) => ({
    chairNum: idx + 1,
    x: 4,
    y: Number((startY + idx * step + (step - h) / 2).toFixed(1)),
    w: 11,
    h,
  }));
}

export const TESTERA_V_CHAIRS = getTesteraVChairs(11);

export function getShortTableLabel(name: string, maxLen = 11): string {
  const trimmed = toReservationUpper(name.trim());
  if (trimmed.length <= maxLen) return trimmed;
  const parts = trimmed.split(/\s+/);
  if (parts.length > 1 && parts[0] === 'FAMILIA' && parts[1]) {
    const candidate = `FAM. ${parts[1]}`;
    return candidate.length <= maxLen
      ? candidate
      : `${candidate.slice(0, maxLen - 1)}…`;
  }
  return `${trimmed.slice(0, maxLen - 1)}…`;
}
