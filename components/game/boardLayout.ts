// Pure geometry for the ranking board: where every slot, the tray and each
// card's resting spot are, for a given board size and player count.
// Cards are absolutely positioned, so dragging is just moving x/y, and a
// drop is "which slot is the card's centre nearest to?".

import { slotRows } from '../../engine/round';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Spot {
  /** centre of the card */
  cx: number;
  cy: number;
  scale: number;
}

const PANEL_W = 206;
const GAP = 24;
const SLOT_GAP = 12;
const SCALE_H = 30;
const PAD = 14;
const HEADER_H = 18;
const TRAY_GAP = 8;
const MAX_TRAY_SCALE = 0.8;
const RATIO = 1.15; // card height / width

export interface BoardLayout {
  card: { w: number; h: number };
  slots: Rect[];
  scaleBar: Rect;
  panel: Rect;
  trayArea: Rect;
  /** Resting spot for the index-th of `count` cards in the tray. Never overlapping. */
  traySpot: (index: number, count: number) => Spot;
}

export function boardLayout(width: number, height: number, count: number): BoardLayout {
  const rows = slotRows(count);
  const cols = rows[0];
  const gridAreaW = Math.max(0, width - PANEL_W - GAP);

  let cardW = Math.min(88, (gridAreaW - (cols - 1) * SLOT_GAP) / cols);
  let cardH = cardW * RATIO;
  const maxH = (height - SCALE_H - 10 - (rows.length - 1) * SLOT_GAP) / rows.length;
  if (cardH > maxH) {
    cardH = maxH;
    cardW = cardH / RATIO;
  }

  const gridW = cols * cardW + (cols - 1) * SLOT_GAP;
  const gridH = rows.length * cardH + (rows.length - 1) * SLOT_GAP;
  const left = (gridAreaW - gridW) / 2;
  const top = (height - (gridH + 10 + SCALE_H)) / 2;

  const slots: Rect[] = [];
  for (let i = 0; i < count; i++) {
    const row = i < rows[0] ? 0 : 1;
    const col = row === 0 ? i : i - rows[0];
    slots.push({ x: left + col * (cardW + SLOT_GAP), y: top + row * (cardH + SLOT_GAP), w: cardW, h: cardH });
  }

  const panel: Rect = { x: width - PANEL_W, y: 0, w: PANEL_W, h: height };
  const trayTop = PAD + HEADER_H + 10;
  const trayArea: Rect = { x: panel.x + PAD, y: trayTop, w: PANEL_W - 2 * PAD, h: height - trayTop - PAD };

  // Pick the column count that lets the cards be biggest without overlapping.
  const trayGrid = (total: number) => {
    let best = { cols: 3, scale: 0 };
    for (const c of [2, 3, 4]) {
      const r = Math.max(1, Math.ceil(total / c));
      const byW = (trayArea.w - (c - 1) * TRAY_GAP) / c / cardW;
      const byH = (trayArea.h - (r - 1) * TRAY_GAP) / r / cardH;
      const scale = Math.min(byW, byH, MAX_TRAY_SCALE);
      if (scale > best.scale + 0.001) best = { cols: c, scale };
    }
    return best;
  };

  const traySpot = (index: number, total: number): Spot => {
    const { cols: c, scale } = trayGrid(total);
    const w = cardW * scale;
    const h = cardH * scale;
    const used = Math.min(c, total);
    const offsetX = (trayArea.w - (used * w + (used - 1) * TRAY_GAP)) / 2; // centre the grid in the tray
    const col = index % c;
    const row = Math.floor(index / c);
    return {
      cx: trayArea.x + offsetX + col * (w + TRAY_GAP) + w / 2,
      cy: trayArea.y + row * (h + TRAY_GAP) + h / 2,
      scale,
    };
  };

  return {
    card: { w: cardW, h: cardH },
    slots,
    // The scale always spans the whole board area, however many players there are.
    scaleBar: { x: 0, y: top + gridH + 10, w: gridAreaW, h: SCALE_H },
    panel,
    trayArea,
    traySpot,
  };
}

export const slotSpot = (slot: Rect): Spot => ({ cx: slot.x + slot.w / 2, cy: slot.y + slot.h / 2, scale: 1 });

/**
 * The slot a card dropped with its centre at (cx, cy) lands in, or -1.
 * Forgiving: the nearest slot counts if the card is within ~a card's size of it.
 * Runs on the UI thread (for the highlight and the drop), hence 'worklet'.
 */
export function slotAt(slots: Rect[], cx: number, cy: number): number {
  'worklet';
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const dx = (cx - (s.x + s.w / 2)) / s.w;
    const dy = (cy - (s.y + s.h / 2)) / s.h;
    if (Math.abs(dx) > 0.95 || Math.abs(dy) > 0.95) continue;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

export const inRect = (r: Rect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
