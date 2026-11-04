// Pure geometry for the ranking board: where every slot, the tray and each
// card's resting spot are, for a given board size and player count.
// Cards are absolutely positioned, so dragging is just moving x/y, and a
// drop is "which rectangle is the card's centre in?".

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
const BUTTON_H = 48;
const HEADER_H = 18;
const TRAY_COLS = 3;
const TRAY_GAP = 6;
const RATIO = 1.15; // card height / width

export interface BoardLayout {
  card: { w: number; h: number };
  slots: Rect[];
  scaleBar: Rect;
  panel: Rect;
  trayArea: Rect;
  button: Rect;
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
  const button: Rect = { x: panel.x + PAD, y: height - PAD - BUTTON_H, w: PANEL_W - 2 * PAD, h: BUTTON_H };
  const trayArea: Rect = {
    x: panel.x + PAD,
    y: PAD + HEADER_H + 10,
    w: PANEL_W - 2 * PAD,
    h: button.y - 12 - (PAD + HEADER_H + 10),
  };

  const trayScale = (trayArea.w - (TRAY_COLS - 1) * TRAY_GAP) / TRAY_COLS / cardW;
  const smallW = cardW * trayScale;
  const smallH = cardH * trayScale;

  const traySpot = (index: number, total: number): Spot => {
    const trayRows = Math.ceil(total / TRAY_COLS);
    const step = trayRows > 1 ? Math.min(smallH + TRAY_GAP, (trayArea.h - smallH) / (trayRows - 1)) : 0;
    const col = index % TRAY_COLS;
    const row = Math.floor(index / TRAY_COLS);
    return {
      cx: trayArea.x + col * (smallW + TRAY_GAP) + smallW / 2,
      cy: trayArea.y + row * step + smallH / 2,
      scale: trayScale,
    };
  };

  return {
    card: { w: cardW, h: cardH },
    slots,
    scaleBar: { x: left, y: top + gridH + 10, w: gridW, h: SCALE_H },
    panel,
    trayArea,
    button,
    traySpot,
  };
}

export const slotSpot = (slot: Rect): Spot => ({ cx: slot.x + slot.w / 2, cy: slot.y + slot.h / 2, scale: 1 });

/** Index of the slot a card dropped at (cx, cy) lands in, or -1. Forgiving: up to 60% of a card away. */
export function slotAt(slots: Rect[], cx: number, cy: number): number {
  'worklet';
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const dx = cx - (s.x + s.w / 2);
    const dy = cy - (s.y + s.h / 2);
    if (Math.abs(dx) > s.w * 0.6 || Math.abs(dy) > s.h * 0.6) continue;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

export const inRect = (r: Rect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
