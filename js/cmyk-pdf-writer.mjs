// Native DeviceCMYK Vector PDF Writer (1:1 Trim/Bleed & US Letter 8-Up/6-Up Multi-Up Press Sheets)
// STRICT 16 CFR §306.12(d) & §309.17(d): ZERO brand/copyright/URL marks inside or on exported labels
import { BLEED_PT } from './cfr306-constants.mjs';
import {
  assemblePdfDocument, drawCropMarksCmyk, drawLineCmyk, drawPolyCmyk, drawRectCmyk, drawRotatedTextCmyk, drawTextCmyk
} from './pdf-primitives.mjs';

const LETTER_W = 612;
const LETTER_H = 792;

function stampLabelOps(ops, layout, ox, oy, pageH, { bleedPt = 0, showCropMarks = false, cropOpts = {} } = {}) {
  const { trimW, trimH, bgColor } = layout;
  // Background fills trim + bleed zone
  drawRectCmyk(ops, ox - bleedPt, oy - bleedPt, trimW + bleedPt * 2, trimH + bleedPt * 2, { fill: bgColor }, pageH);
  // Clip artwork strictly to trim + bleed
  for (const r of layout.rects) {
    drawRectCmyk(ops, ox + r.x, oy + r.y, r.w, r.h, { fill: r.fill, stroke: r.stroke, sw: r.sw }, pageH);
  }
  for (const p of layout.polygons) {
    drawPolyCmyk(ops, p.pts.map(([px, py]) => [ox + px, oy + py]), { fill: p.fill, stroke: p.stroke }, pageH);
  }
  for (const l of layout.lines) {
    drawLineCmyk(ops, ox + l.x1, oy + l.y1, ox + l.x2, oy + l.y2, l.sw, l.color, pageH);
  }
  for (const t of layout.texts) {
    drawTextCmyk(ops, ox + t.x, oy + t.y, t.text, t.fs, t.bold, t.color, pageH, t.align);
  }
  for (const rt of layout.rotatedTexts) {
    drawRotatedTextCmyk(ops, ox + rt.x, oy + rt.y, rt.angleDeg, rt.text, rt.fs, rt.bold, rt.color, pageH);
  }
  if (showCropMarks) {
    drawCropMarksCmyk(ops, ox, oy, trimW, trimH, pageH, cropOpts);
  }
}

export function generateSingleLabelPdf(layout, options = {}) {
  if (!layout) throw new Error('Cannot generate PDF from invalid/blocked label layout.');
  const useBleed = options.includeBleed !== undefined ? Boolean(options.includeBleed) : Boolean(layout.includeBleed);
  const bleedPt = useBleed ? BLEED_PT : 0;
  const margin = useBleed ? 27 : 0; // 9pt bleed + 18pt crop-mark collar outside trim
  const pageW = layout.trimW + margin * 2;
  const pageH = layout.trimH + margin * 2;
  const trimBox = [margin, margin, margin + layout.trimW, margin + layout.trimH];
  const bleedBox = [margin - bleedPt, margin - bleedPt, margin + layout.trimW + bleedPt, margin + layout.trimH + bleedPt];
  const ops = [];
  stampLabelOps(ops, layout, margin, margin, pageH, {
    bleedPt,
    showCropMarks: useBleed,
    cropOpts: { gap: bleedPt + 3, len: 10, sw: 0.45 }
  });
  return assemblePdfDocument([{ w: pageW, h: pageH, bleedBox, trimBox, ops }]);
}

function getMultiUpGrid(trimW, trimH, useBleed) {
  if (trimW <= 220 && trimH <= 185) {
    // 3.00" x 2.50" -> 2 cols x 4 rows = 8-Up on US Letter (612 x 792 pt)
    // Horizontal: 2 * 216 = 432 pt; gx = 36 pt (half = 18 pt); x0 = 72 pt
    // Vertical:   4 * 180 = 720 pt; 3 * gy(15) = 45 pt (half = 7.5 pt); y0 = 13.5 pt
    // Uses 1/16" (4.5 pt) safe press bleed to guarantee zero bleed or crop-mark overlap across vertical gutters
    const bleedPt = useBleed ? 4.5 : 0;
    return {
      cols: 2, rows: 4, perPage: 8,
      x0: 72, y0: 13.5, gx: 36, gy: 15,
      bleedPt,
      outerX: useBleed ? { gap: 7.5, len: 14.0 } : { gap: 3.0, len: 14.0 },
      innerX: useBleed ? { gap: 7.5, len: 9.0 } : { gap: 3.0, len: 13.0 },  // 16.5 < 18.0 (3.0pt clear)
      outerY: useBleed ? { gap: 5.5, len: 6.5 } : { gap: 2.5, len: 9.0 },   // 12.0 < 13.5
      innerY: useBleed ? { gap: 5.2, len: 1.8 } : { gap: 2.5, len: 4.0 },   // 7.0 < 7.5 (1.0pt clear)
      sw: 0.4
    };
  }
  // 3.625" x 3.125" (EPA E15) -> 2 cols x 3 rows = 6-Up on US Letter (612 x 792 pt)
  // Horizontal: 2 * 261 = 522 pt; gx = 32 pt (half = 16 pt); x0 = 29 pt
  // Vertical:   3 * 225 = 675 pt; 2 * gy(33) = 66 pt (half = 16.5 pt); y0 = 25.5 pt
  // Full 0.125" (9 pt) bleed with independent inner/outer crop geometry: gapIn + lenIn < gutter / 2 (zero overlap)
  const bleedPt = useBleed ? BLEED_PT : 0;
  return {
    cols: 2, rows: 3, perPage: 6,
    x0: 29, y0: 25.5, gx: 32, gy: 33,
    bleedPt,
    outerX: useBleed ? { gap: 11.0, len: 12.0 } : { gap: 3.0, len: 12.0 }, // 23.0 < 29.0
    innerX: useBleed ? { gap: 10.5, len: 4.5 } : { gap: 3.0, len: 11.0 },  // 15.0 < 16.0 (2.0pt clear)
    outerY: useBleed ? { gap: 11.0, len: 10.0 } : { gap: 3.0, len: 12.0 }, // 21.0 < 25.5
    innerY: useBleed ? { gap: 10.5, len: 5.0 } : { gap: 3.0, len: 11.5 },  // 15.5 < 16.5 (2.0pt clear)
    sw: 0.4
  };
}

export function generateMultiUpSheetPdf(layout, options = {}) {
  if (!layout) throw new Error('Cannot generate Multi-Up PDF from invalid/blocked label layout.');
  const useBleed = options.includeBleed !== undefined ? Boolean(options.includeBleed) : Boolean(layout.includeBleed);
  const grid = getMultiUpGrid(layout.trimW, layout.trimH, useBleed);
  const copies = options.copies ? Number(options.copies) : grid.perPage;
  const items = Array.from({ length: copies }, () => layout);
  return generateBatchMultiUpPdf(items, { includeBleed: useBleed });
}

export function generateBatchMultiUpPdf(layouts, options = {}) {
  if (!Array.isArray(layouts) || layouts.length === 0) {
    throw new Error('Batch Multi-Up PDF requires at least 1 compliant label layout.');
  }
  const useBleed = options.includeBleed !== undefined ? Boolean(options.includeBleed) : true;
  // Auto-group by trim dimensions (3x2.5 -> 8-Up pages, 3.625x3.125 -> 6-Up pages)
  const stdItems = layouts.filter((l) => l.trimW <= 220);
  const e15Items = layouts.filter((l) => l.trimW > 220);
  const pages = [];

  for (const group of [stdItems, e15Items]) {
    if (group.length === 0) continue;
    const grid = getMultiUpGrid(group[0].trimW, group[0].trimH, useBleed);
    for (let start = 0; start < group.length; start += grid.perPage) {
      const slice = group.slice(start, start + grid.perPage);
      const ops = [];
      slice.forEach((lay, idx) => {
        const r = Math.floor(idx / grid.cols);
        const c = idx % grid.cols;
        const ox = grid.x0 + c * (lay.trimW + grid.gx);
        const oy = grid.y0 + r * (lay.trimH + grid.gy);
        const cropOpts = {
          left: c === 0 ? grid.outerX : grid.innerX,
          right: c === grid.cols - 1 ? grid.outerX : grid.innerX,
          top: r === 0 ? grid.outerY : grid.innerY,
          bottom: r === grid.rows - 1 ? grid.outerY : grid.innerY,
          sw: grid.sw
        };
        stampLabelOps(ops, lay, ox, oy, LETTER_H, {
          bleedPt: grid.bleedPt,
          showCropMarks: true,
          cropOpts
        });
      });
      pages.push({ w: LETTER_W, h: LETTER_H, bleedBox: [0, 0, LETTER_W, LETTER_H], trimBox: [0, 0, LETTER_W, LETTER_H], ops });
    }
  }
  return assemblePdfDocument(pages);
}
