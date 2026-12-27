// Offline Blob Download, Store-ZIP Builder, Safe DOMParser SVG & About Modal Helpers
export function sanitizeFilename(name, maxLen = 48) {
  const clean = String(name || 'octanelabel').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return (clean || 'octanelabel').slice(0, maxLen).replace(/-+$/, '') || 'octanelabel';
}

export function makeUniqueDxfZipEntries(rows, dxfGenerator) {
  const used = new Set();
  return rows.map((r, idx) => {
    const base = sanitizeFilename(`${r.rowId}-${r.fuelType}`, 36);
    let cand = `${base}-r12.dxf`;
    if (used.has(cand.toLowerCase())) {
      const rowTag = r.rowNum ? `row${r.rowNum}` : `r${idx + 1}`;
      cand = `${base}-${rowTag}-r12.dxf`;
      let seq = 2;
      while (used.has(cand.toLowerCase())) {
        cand = `${base}-${rowTag}-${seq}-r12.dxf`;
        seq += 1;
      }
    }
    used.add(cand.toLowerCase());
    return { name: cand, text: dxfGenerator(r) };
  });
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadPdfBytes(bytes, filename) { triggerBlobDownload(new Blob([bytes], { type: 'application/pdf' }), filename); }
export function downloadSvgFile(svgText, filename) { triggerBlobDownload(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }), filename); }
export function downloadDxfFile(dxfText, filename) { triggerBlobDownload(new Blob([dxfText], { type: 'application/dxf;charset=utf-8' }), filename); }
export function downloadJsonFile(obj, filename) { triggerBlobDownload(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8' }), filename); }
export function downloadCsvText(csvText, filename) { triggerBlobDownload(new Blob([csvText], { type: 'text/csv;charset=utf-8' }), filename); }
export function downloadZipBytes(bytes, filename) { triggerBlobDownload(new Blob([bytes], { type: 'application/zip' }), filename); }

// Zero-dependency ISO/IEC 21320 Store ZIP builder (CRC-32, method 0) for offline DXF batch bundles
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function buildStoreZip(entries) {
  const enc = new TextEncoder();
  const locals = [];
  const centrals = [];
  const seenNames = new Set();
  let offset = 0;

  for (const ent of entries) {
    let entryName = String(ent.name || 'file.bin');
    if (seenNames.has(entryName.toLowerCase())) {
      const dot = entryName.lastIndexOf('.');
      const stem = dot > 0 ? entryName.slice(0, dot) : entryName;
      const ext = dot > 0 ? entryName.slice(dot) : '';
      let n = 2;
      while (seenNames.has(`${stem}-${n}${ext}`.toLowerCase())) n += 1;
      entryName = `${stem}-${n}${ext}`;
    }
    seenNames.add(entryName.toLowerCase());
    const nameBytes = enc.encode(entryName);
    const dataBytes = ent.bytes instanceof Uint8Array ? ent.bytes : enc.encode(String(ent.text ?? ''));
    const crc = crc32(dataBytes);
    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lh.set(nameBytes, 30);
    locals.push(lh, dataBytes);

    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);
    centrals.push(ch);
    offset += lh.length + dataBytes.length;
  }

  const cdSize = centrals.reduce((s, a) => s + a.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);

  const total = offset + cdSize + eocd.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const part of [...locals, ...centrals, eocd]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

export function mountSvgSafely(containerEl, svgText) {
  if (!containerEl) return;
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  if (doc.querySelector('parsererror') || !doc.documentElement) {
    containerEl.textContent = 'SVG preview parse error.';
    return;
  }
  containerEl.replaceChildren(document.importNode(doc.documentElement, true));
}

export function wireAboutModal() {
  const openBtn = document.getElementById('about-open');
  const modal = document.getElementById('about-modal');
  const closeBtn = document.getElementById('about-close');
  if (!modal) return;
  const open = (ev) => {
    if (ev) ev.preventDefault();
    modal.classList.add('open');
  };
  const close = (ev) => {
    if (ev) ev.preventDefault();
    modal.classList.remove('open');
    if (window.location.hash === '#about-modal') {
      window.history.replaceState(null, '', '#top');
    }
  };
  openBtn?.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  modal.addEventListener('click', (ev) => { if (ev.target === modal) close(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && modal.classList.contains('open')) close(); });
}
