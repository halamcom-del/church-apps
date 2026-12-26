/* =========================================================================
   교인 명부 1.0 — sheet (엑셀·CSV 읽기)
   CSV · 엑셀(xlsx) · 엑셀인 척하는 HTML 표(.xls) · 엑셀에서 복사해 붙인 글. 첫 시트만 읽습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var CD = root.CD;
  function split(text) {
    var first = text.split(/\r?\n/).slice(0, 12).join('\n'), n = function (c) { return first.split(c).length; }, sep = n('\t') > n(',') ? '\t' : n(';') > n(',') ? ';' : ',', rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && !cell.trim()) { q = true; cell = ''; } else if (c === sep) { row.push(cell.trim()); cell = ''; } else if (c === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
    return rows.filter(function (r) { return r.join(''); }).slice(0, 20000);
  }
  function unent(s) { return s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, function (m, d) { return d < 1114112 ? String.fromCodePoint(+d) : ''; }).replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
  function htmlRows(t) { return (t.match(/<tr[\s\S]*?<\/tr>/gi) || []).slice(0, 20000).map(function (r) { return (r.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map(unent); }).filter(function (r) { return r.join(''); }); }

  /* ---------------------------------------------------------------- xlsx: ZIP 안의 첫 시트만 */
  function inflate(bytes) { return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function unzip(u8, want) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), end = -1, out = {}, jobs = [];
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { end = i; break; }
    if (end < 0) return Promise.reject(new Error('zip')); var n = dv.getUint16(end + 10, true), p = dv.getUint32(end + 16, true), dec = new TextDecoder();
    for (var k = 0; k < n && p + 46 <= u8.length; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break; var how = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), full = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), at = dv.getUint32(p + 42, true), name = dec.decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      if (!want(name) || full > 60e6) continue; var s = at + 30 + dv.getUint16(at + 26, true) + dv.getUint16(at + 28, true), body = u8.slice(s, s + size);
      jobs.push((function (nm, b, h) { return (h === 0 ? Promise.resolve(b) : inflate(b)).then(function (r) { out[nm] = dec.decode(r); }); })(name, body, how));
    }
    return Promise.all(jobs).then(function () { return out; });
  }
  function xlsxRows(u8) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('old'));
    return unzip(u8, function (n) { return n === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).then(function (f) {
      var key = Object.keys(f).filter(function (k) { return /sheet\d+/.test(k); }).sort(function (a, b) { return a.length - b.length || (a < b ? -1 : 1); })[0]; if (!key) throw new Error('sheet');
      var text = function (x) { return unent((x.replace(/<rPh[\s\S]*?<\/rPh>/g, '').match(/<t(?: [^>]*)?>[\s\S]*?<\/t>/g) || []).map(function (t) { return t.replace(/<[^>]*>/g, ''); }).join('')); }, SS = (f['xl/sharedStrings.xml'] || '').match(/<si>[\s\S]*?<\/si>/g) || [], strs = SS.map(text);
      return (f[key].match(/<row[\s\S]*?<\/row>/g) || []).slice(0, 20000).map(function (r) {
        var out = []; (r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).forEach(function (c) {
          var ref = /r="([A-Z]+)\d+"/.exec(c), t = (/ t="(\w+)"/.exec(c) || [])[1], v = (/<v>([\s\S]*?)<\/v>/.exec(c) || [])[1], col = 0; if (!ref) return; for (var i = 0; i < ref[1].length; i++) col = col * 26 + ref[1].charCodeAt(i) - 64; if (col > 60) return;
          out[col - 1] = t === 's' ? strs[+v] || '' : t === 'inlineStr' ? text(c) : v == null ? '' : unent(v);
        }); for (var i = 0; i < out.length; i++) if (out[i] == null) out[i] = ''; return out;
      }).filter(function (r) { return r.join(''); });
    });
  }
  function decode(u8) { try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { return new TextDecoder('euc-kr').decode(u8); } }
  /* 파일 바이트 → 표. 읽지 못하면 사람 말로 알려 줄 까닭을 던짐 */
  function readBytes(buf) {
    var u8 = new Uint8Array(buf);
    if (u8[0] === 0x50 && u8[1] === 0x4b) return xlsxRows(u8).catch(function (e) { throw new Error(e.message === 'old' ? '이 브라우저는 엑셀 파일을 바로 열지 못합니다. 엑셀에서 CSV로 저장해 주세요' : '엑셀 파일을 읽지 못했습니다. CSV로 저장해 다시 열어 주세요'); });
    if (u8[0] === 0xd0 && u8[1] === 0xcf) return Promise.reject(new Error('옛 엑셀 파일이거나 비밀번호가 걸린 파일입니다. 엑셀에서 열어 CSV나 xlsx로 다시 저장해 주세요'));
    return Promise.resolve(fromText(decode(u8)));
  }
  function fromText(t) { t = String(t).replace(/^\uFEFF/, ''); return /<table|<tr/i.test(t) ? htmlRows(t) : split(t); }

  CD.Sheet = { readBytes: readBytes, fromText: fromText };
})(typeof window !== 'undefined' ? window : globalThis);
