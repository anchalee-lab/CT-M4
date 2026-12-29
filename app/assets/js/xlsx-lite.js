/* ==========================================================================
   XlsxLite — อ่าน/เขียนไฟล์ Excel (.xlsx) แบบง่าย ไม่พึ่งไลบรารีภายนอก
   ใช้ในการจัดการสำหรับผู้ดูแลระบบ (นำเข้ารายชื่อนักเรียน) — ครูสั่ง 2026-12-19
   - write(sheets) → Blob : sheets = [{ name, rows: [[...]], cols: [ความกว้าง], textCols: [index], header: true }]
   - read(file) → Promise<[{ name, rows: [[...]] }]> รองรับ .xlsx และ .csv (UTF-8 หรือ Windows-874)
   อ่าน .xlsx ด้วย DecompressionStream("deflate-raw") ของเบราว์เซอร์
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- CRC32 + ZIP (เก็บแบบไม่บีบอัด) ---------- */
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function zipStore(files) {
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    files.forEach((f) => {
      const name = enc.encode(f.name);
      const data = typeof f.data === "string" ? enc.encode(f.data) : f.data;
      const crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    });
    const cdSize = central.reduce((a, b) => a + b.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === "undefined") throw new Error("browser_no_decompress");
    const ds = new DecompressionStream("deflate-raw");
    const out = new Response(new Blob([bytes]).stream().pipeThrough(ds));
    return new Uint8Array(await out.arrayBuffer());
  }
  async function unzip(buf) {
    const u8 = new Uint8Array(buf);
    const dv = new DataView(buf);
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("not_zip");
    const count = dv.getUint16(eocd + 10, true);
    let p = dv.getUint32(eocd + 16, true);
    const dec = new TextDecoder();
    const files = {};
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true);
      const csize = dv.getUint32(p + 20, true);
      const nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      const loff = dv.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      const lnl = dv.getUint16(loff + 26, true), lel = dv.getUint16(loff + 28, true);
      const start = loff + 30 + lnl + lel;
      files[name] = { method, data: u8.subarray(start, start + csize) };
      p += 46 + nlen + elen + clen;
    }
    return {
      has: (name) => Boolean(files[name]),
      text: async (name) => {
        const f = files[name];
        if (!f) return "";
        const raw = f.method === 8 ? await inflateRaw(f.data) : f.data;
        return dec.decode(raw);
      }
    };
  }

  /* ---------- เขียน .xlsx ---------- */
  const xmlEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  function colName(i) {
    let s = "";
    i += 1;
    while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }
  function sheetXml(sh) {
    const text = new Set(sh.textCols || []);
    const cols = (sh.cols || []).map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"${text.has(i) ? ' style="1"' : ""}/>`).join("");
    const rows = (sh.rows || []).map((r, ri) => {
      const cells = r.map((v, ci) => {
        if (v === null || v === undefined || v === "") return "";
        const ref = colName(ci) + (ri + 1);
        const st = ri === 0 && sh.header ? 2 : sh.styles && sh.styles[ri] ? sh.styles[ri] : text.has(ci) ? 1 : 0;
        if (typeof v === "number" && !text.has(ci)) return `<c r="${ref}" s="${st}"><v>${v}</v></c>`;
        return `<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
      }).join("");
      return `<row r="${ri + 1}">${cells}</row>`;
    }).join("");
    const freeze = sh.header ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : "";
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${freeze}${cols ? `<cols>${cols}</cols>` : ""}<sheetData>${rows}</sheetData></worksheet>`;
  }
  function write(sheets) {
    const files = [];
    files.push({ name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` });
    files.push({ name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` });
    files.push({ name: "xl/workbook.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xmlEsc(String(s.name).slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>` });
    files.push({ name: "xl/_rels/workbook.xml.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` });
    // สไตล์: 0 ปกติ, 1 ข้อความ (@ กันเปลี่ยน 4/12 เป็นวันที่), 2 หัวตาราง (ตัวหนา พื้นกรมท่า ตัวขาว), 3 ตัวอย่าง (ตัวเอียงสีเทา)
    files.push({ name: "xl/styles.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="12"/><name val="TH Sarabun New"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="TH Sarabun New"/></font><font><i/><sz val="12"/><color rgb="FF64748B"/><name val="TH Sarabun New"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B1F4D"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/><xf numFmtId="49" fontId="2" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` });
    sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s) }));
    return zipStore(files);
  }

  /* ---------- อ่าน .xlsx ---------- */
  function parseXml(text) {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.getElementsByTagName("parsererror").length) throw new Error("bad_xml");
    return doc;
  }
  const byTag = (el, tag) => Array.from(el.getElementsByTagNameNS("*", tag));
  function colIndex(ref) {
    const m = /^([A-Z]+)/.exec(ref || "");
    if (!m) return -1;
    let n = 0;
    for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
  }
  async function readXlsx(buf) {
    const z = await unzip(buf);
    const shared = [];
    if (z.has("xl/sharedStrings.xml")) {
      byTag(parseXml(await z.text("xl/sharedStrings.xml")), "si").forEach((si) => shared.push(byTag(si, "t").map((t) => t.textContent).join("")));
    }
    // รูปแบบวันที่ของแต่ละสไตล์ (ใช้แปลงช่องที่ Excel เปลี่ยนเป็นวันที่กลับ)
    const dateStyle = [];
    if (z.has("xl/styles.xml")) {
      const st = parseXml(await z.text("xl/styles.xml"));
      const custom = {};
      byTag(st, "numFmt").forEach((f) => { custom[f.getAttribute("numFmtId")] = f.getAttribute("formatCode") || ""; });
      const xfs = byTag(st, "cellXfs")[0];
      if (xfs) byTag(xfs, "xf").forEach((xf, i) => {
        const id = Number(xf.getAttribute("numFmtId") || 0);
        dateStyle[i] = (id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (custom[id] && /[dmy]/i.test(custom[id].replace(/"[^"]*"|\[[^\]]*\]/g, "")));
      });
    }
    const wb = parseXml(await z.text("xl/workbook.xml"));
    const rels = parseXml(await z.text("xl/_rels/workbook.xml.rels"));
    const relMap = {};
    byTag(rels, "Relationship").forEach((r) => { relMap[r.getAttribute("Id")] = r.getAttribute("Target"); });
    const out = [];
    for (const s of byTag(wb, "sheet")) {
      const rid = s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") || s.getAttribute("r:id");
      let target = relMap[rid] || "";
      target = target.replace(/^\/?xl\//, "").replace(/^\//, "");
      const path = "xl/" + target;
      if (!z.has(path)) continue;
      const doc = parseXml(await z.text(path));
      const rows = [];
      byTag(doc, "row").forEach((rEl, ri) => {
        const rn = Number(rEl.getAttribute("r")) || ri + 1;
        const row = [];
        byTag(rEl, "c").forEach((c, ci) => {
          const idx = c.getAttribute("r") ? colIndex(c.getAttribute("r")) : ci;
          const t = c.getAttribute("t");
          const vEl = byTag(c, "v")[0];
          let v = vEl ? vEl.textContent : "";
          if (t === "s") v = shared[Number(v)] || "";
          else if (t === "inlineStr") v = byTag(c, "t").map((x) => x.textContent).join("");
          else if (t === "b") v = v === "1" ? "TRUE" : "FALSE";
          else if (t !== "str" && t !== "e" && v !== "") {
            const num = Number(v);
            const s2 = Number(c.getAttribute("s") || 0);
            v = dateStyle[s2] ? { date: num } : num;
          }
          row[idx] = v;
        });
        rows[rn - 1] = row;
      });
      for (let i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
      out.push({ name: s.getAttribute("name"), rows });
    }
    return out;
  }

  /* ---------- อ่าน .csv ---------- */
  function decodeText(buf) {
    const u8 = new Uint8Array(buf);
    try { return new TextDecoder("utf-8", { fatal: true }).decode(u8).replace(/^\uFEFF/, ""); }
    catch (_) {
      try { return new TextDecoder("windows-874").decode(u8); } catch (e) { return new TextDecoder().decode(u8); }
    }
  }
  function parseCsv(text) {
    const first = text.split(/\r?\n/)[0] || "";
    const delim = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? "\t" : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
    const rows = [];
    let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  async function read(file) {
    const buf = await file.arrayBuffer();
    const head = new Uint8Array(buf.slice(0, 4));
    if (head[0] === 0x50 && head[1] === 0x4b) return readXlsx(buf);
    if (head[0] === 0xd0 && head[1] === 0xcf) throw new Error("old_xls");
    return [{ name: file.name, rows: parseCsv(decodeText(buf)) }];
  }

  /** แปลงเลขวันที่ของ Excel เป็น { d, m } */
  function serialToDM(n) {
    const ms = Math.round((Number(n) - 25569) * 864e5);
    const dt = new Date(ms);
    return { d: dt.getUTCDate(), m: dt.getUTCMonth() + 1, y: dt.getUTCFullYear() };
  }

  function download(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  window.XlsxLite = { write, read, parseCsv, serialToDM, download };
})();
