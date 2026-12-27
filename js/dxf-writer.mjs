// AutoCAD R12 (AC1009) ASCII DXF Die-Cut Exporter (Units: Exact Inches) for OctaneLabel Local v1.0.1
// Emits closed rectangular CUTLINE (0..wIn, 0..hIn) and optional BLEED (-0.125..wIn+0.125, -0.125..hIn+0.125)
import { BLEED_IN } from './cfr306-constants.mjs';

function d4(v) { return Number(v).toFixed(4); }

function pushPair(out, code, val) {
  out.push(String(code), String(val));
}

function pushLayerDef(out, name, colorNum) {
  pushPair(out, 0, 'LAYER');
  pushPair(out, 2, name);
  pushPair(out, 70, 0);
  pushPair(out, 62, colorNum);
  pushPair(out, 6, 'CONTINUOUS');
}

function pushClosedRectPolyline(out, layer, x0, y0, x1, y1) {
  const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  pushPair(out, 0, 'POLYLINE');
  pushPair(out, 8, layer);
  pushPair(out, 66, 1);
  pushPair(out, 70, 1); // closed loop
  for (const [x, y] of pts) {
    pushPair(out, 0, 'VERTEX');
    pushPair(out, 8, layer);
    pushPair(out, 10, d4(x));
    pushPair(out, 20, d4(y));
    pushPair(out, 30, '0.0000');
  }
  pushPair(out, 0, 'SEQEND');
  pushPair(out, 8, layer);
}

export function generateLabelR12Dxf(layout, options = {}) {
  if (!layout) throw new Error('Cannot export DXF from invalid/blocked label layout.');
  const useBleed = options.includeBleed !== undefined ? Boolean(options.includeBleed) : Boolean(layout.includeBleed);
  const wIn = layout.trimWIn;
  const hIn = layout.trimHIn;
  const extMinX = useBleed ? -BLEED_IN : 0;
  const extMinY = useBleed ? -BLEED_IN : 0;
  const extMaxX = useBleed ? wIn + BLEED_IN : wIn;
  const extMaxY = useBleed ? hIn + BLEED_IN : hIn;

  const out = [];
  // HEADER (AutoCAD R12 = AC1009, Imperial Inches)
  pushPair(out, 0, 'SECTION');
  pushPair(out, 2, 'HEADER');
  pushPair(out, 9, '$ACADVER'); pushPair(out, 1, 'AC1009');
  pushPair(out, 9, '$INSUNITS'); pushPair(out, 70, 1);
  pushPair(out, 9, '$MEASUREMENT'); pushPair(out, 70, 0);
  pushPair(out, 9, '$EXTMIN'); pushPair(out, 10, d4(extMinX)); pushPair(out, 20, d4(extMinY)); pushPair(out, 30, '0.0000');
  pushPair(out, 9, '$EXTMAX'); pushPair(out, 10, d4(extMaxX)); pushPair(out, 20, d4(extMaxY)); pushPair(out, 30, '0.0000');
  pushPair(out, 0, 'ENDSEC');

  // TABLES (LTYPE + LAYER: CUTLINE & optional BLEED)
  pushPair(out, 0, 'SECTION');
  pushPair(out, 2, 'TABLES');
  pushPair(out, 0, 'TABLE'); pushPair(out, 2, 'LTYPE'); pushPair(out, 70, 1);
  pushPair(out, 0, 'LTYPE'); pushPair(out, 2, 'CONTINUOUS'); pushPair(out, 70, 0);
  pushPair(out, 3, 'Solid line'); pushPair(out, 72, 65); pushPair(out, 73, 0); pushPair(out, 40, '0.0');
  pushPair(out, 0, 'ENDTAB');

  pushPair(out, 0, 'TABLE'); pushPair(out, 2, 'LAYER'); pushPair(out, 70, useBleed ? 2 : 1);
  pushLayerDef(out, 'CUTLINE', 1); // ACI 1 Red: exact die-cut trim rectangle
  if (useBleed) pushLayerDef(out, 'BLEED', 5); // ACI 5 Blue: 0.125" outer bleed perimeter
  pushPair(out, 0, 'ENDTAB');
  pushPair(out, 0, 'ENDSEC');

  // BLOCKS
  pushPair(out, 0, 'SECTION'); pushPair(out, 2, 'BLOCKS'); pushPair(out, 0, 'ENDSEC');

  // ENTITIES
  pushPair(out, 0, 'SECTION');
  pushPair(out, 2, 'ENTITIES');
  pushClosedRectPolyline(out, 'CUTLINE', 0, 0, wIn, hIn);
  if (useBleed) {
    pushClosedRectPolyline(out, 'BLEED', -BLEED_IN, -BLEED_IN, wIn + BLEED_IN, hIn + BLEED_IN);
  }
  pushPair(out, 0, 'ENDSEC');
  pushPair(out, 0, 'EOF');
  return out.join('\r\n') + '\r\n';
}
