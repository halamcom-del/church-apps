/* =========================================================================
   주보 만들기 1.0 — share (휴대폰 주보: 주소 하나 / 파일 하나)
   주보 → 회중에게 보일 것만 골라 묶음 → 압축 → 주소의 # 뒤에 담음.
   # 뒤는 서버로 전송되지 않습니다. 받은 주소는 믿지 않고 모두 다시 검사합니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB;
  var FORMAT = 'church-apps.bulletin';
  var MAX_LINK = 60000, MAX_JSON = 240000, LONG_LINK = 6000;

  /* 회중에게 보일 묶음. o = {prayers, duties, people, texts} 스위치 */
  function pack(db, b, o) {
    o = o || {};
    var s = db.settings;
    return {
      format: FORMAT, v: 1, church: s.church, line: s.line, name: b.name, date: b.date, start: b.start, place: b.place, no: b.no,
      season: WB.seasonLabel(b, WB.modeOf(db)), mode: WB.modeOf(db),
      preacher: o.people === false ? '' : b.preacher, sermonTitle: b.sermonTitle, sermonText: b.sermonText, series: b.series, verse: b.verse,
      items: WB.publicItems(b).map(function (x) {
        var r = { t: x.title, k: x.kind }; if (x.detail) r.d = x.detail; if (x.person && o.people !== false) r.p = x.person; if (x.stand) r.s = 1; if (x.songs.length) r.g = x.songs;
        if (o.texts !== false) { if (x.text) r.x = x.text; if (x.lines.length) r.l = x.lines.map(function (l) { return [l.who, l.text]; }); }
        return r;
      }),
      ads: WB.liveAds(b).map(function (a) { return a.text.trim(); }),
      prayers: o.prayers ? WB.livePrayers(b).map(function (p) { return p.text.trim(); }) : [],
      duties: o.duties ? WB.liveDuties(b).map(function (d) { return [d.role, d.now, d.next]; }) : [],
      info: { motto: s.motto, address: s.address, phone: s.phone, text: s.info, services: s.services.map(function (v) { return [v.name, v.time, v.place]; }), links: s.links.map(function (l) { return [l.label, WB.safeUrl(l.url)]; }).filter(function (l) { return l[1]; }) }
    };
  }

  /* 글자 방향을 뒤집는 문자와 보이지 않는 제어 문자를 지움 */
  function tidy(v, max, multi) {
    if (typeof v !== 'string' && typeof v !== 'number') return '';
    var s = String(v).slice(0, max).replace(/[\u202A-\u202E\u2066-\u2069\u200E\u200F\uFEFF]/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    return multi ? s.trim() : WB.oneLine(s);
  }
  function rows(v, max) { return (Array.isArray(v) ? v : []).slice(0, max); }
  /* 받은 묶음 검사: 아는 칸만, 정한 길이만큼. 모양이 틀리면 null */
  function clean(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o) || o.format !== FORMAT || !Array.isArray(o.items) || !WB.isISO(o.date)) return null;
    var inf = o.info && typeof o.info === 'object' ? o.info : {};
    return {
      church: tidy(o.church, 80), line: tidy(o.line, 80), name: tidy(o.name, 60) || '예배', date: o.date, start: WB.normTime(typeof o.start === 'string' ? o.start : '', ''), place: tidy(o.place, 60), no: tidy(o.no, 30),
      season: tidy(o.season, 40), mode: o.mode === 'general' ? 'general' : 'creation', preacher: tidy(o.preacher, 60), sermonTitle: tidy(o.sermonTitle, 120), sermonText: tidy(o.sermonText, 120), series: tidy(o.series, 80), verse: tidy(o.verse, 300, true),
      items: rows(o.items, 60).filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); }).map(function (x) {
        return { title: tidy(x.t, 80) || '순서', kind: WB.kindOf(x.k) ? x.k : 'other', detail: tidy(x.d, 300), person: tidy(x.p, 80), stand: x.s === 1, songs: rows(x.g, 20).map(function (g) { return tidy(g, 160); }).filter(Boolean), text: tidy(x.x, 6000, true),
          lines: rows(x.l, 40).filter(Array.isArray).map(function (l) { return { who: l[0] === 'people' || l[0] === 'all' ? l[0] : 'leader', text: tidy(l[1], 1500, true) }; }).filter(function (l) { return l.text; }) };
      }),
      ads: rows(o.ads, 40).map(function (a) { return tidy(a, 1500, true); }).filter(Boolean),
      prayers: rows(o.prayers, 40).map(function (a) { return tidy(a, 1000, true); }).filter(Boolean),
      duties: rows(o.duties, 20).filter(Array.isArray).map(function (d) { return { role: tidy(d[0], 40), now: tidy(d[1], 120), next: tidy(d[2], 120) }; }).filter(function (d) { return d.role; }),
      info: { motto: tidy(inf.motto, 300), address: tidy(inf.address, 300), phone: tidy(inf.phone, 60), text: tidy(inf.text, 1500, true),
        services: rows(inf.services, 12).filter(Array.isArray).map(function (d) { return { name: tidy(d[0], 40), time: tidy(d[1], 60), place: tidy(d[2], 40) }; }).filter(function (d) { return d.name || d.time; }),
        links: rows(inf.links, 6).filter(Array.isArray).map(function (l) { return { label: tidy(l[0], 40), url: typeof l[1] === 'string' ? WB.safeUrl(l[1]) : '' }; }).filter(function (l) { return l.url; }) }
    };
  }

  /* ------------------------------------------------------------ bytes ↔ text */
  function b64url(bytes) {
    var bin = ''; for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function canZip() { return typeof CompressionStream === 'function' && typeof DecompressionStream === 'function' && typeof Response === 'function'; }
  function encode(obj) {
    var raw = new TextEncoder().encode(JSON.stringify(obj));
    if (!canZip()) return Promise.resolve('b' + b64url(raw));
    return new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function (ab) { return 'z' + b64url(new Uint8Array(ab)); }, function () { return 'b' + b64url(raw); });
  }
  /* 풀면서 크기를 잼: 작은 주소가 풀리며 거대해지는 것을 막음 */
  function inflate(bytes) {
    var rd = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = [], n = 0;
    function step() {
      return rd.read().then(function (r) {
        if (r.done) { var out = new Uint8Array(n), at = 0; parts.forEach(function (p) { out.set(p, at); at += p.length; }); return out; }
        n += r.value.length;
        if (n > MAX_JSON) { try { rd.cancel().catch(function () {}); } catch (e) {} throw new Error('big'); }
        parts.push(r.value); return step();
      });
    }
    return step();
  }
  function bad(msg) { return Promise.reject(new Error(msg || '주소가 잘렸거나 올바르지 않습니다. 보내신 분께 다시 받아 주세요.')); }
  /* 주소 조각 → 검사를 마친 주보 */
  function decode(str) {
    str = String(str || '').trim();
    if (str.length > MAX_LINK) return bad('주소가 너무 깁니다.');
    if (!/^[bz][A-Za-z0-9_-]+$/.test(str)) return bad();
    var bytes; try { bytes = unb64url(str.slice(1)); } catch (e) { return bad(); }
    if (str.charAt(0) === 'z' && !canZip()) return bad('이 브라우저에서는 열 수 없습니다. 크롬이나 사파리 최신 버전에서 열어 주세요.');
    var p = str.charAt(0) === 'z' ? inflate(bytes) : bytes.length > MAX_JSON ? Promise.reject(new Error('big')) : Promise.resolve(bytes);
    return p.then(function (u8) { var c = clean(JSON.parse(new TextDecoder().decode(u8))); if (!c) throw new Error('shape'); return c; }).catch(function () { return bad(); });
  }

  /* 배포된 https 주소에서만 남에게 보낼 수 있는 주소가 됨 */
  function canLink(l) { l = l || root.location || {}; return l.protocol === 'https:' && !/^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(l.hostname || ''); }
  function linkFor(base, payload) { return String(base).split('#')[0].replace(/index\.html$/, '') + '#/v/' + payload; }

  /* ------------------------------------------------------------ 파일 하나짜리 주보 */
  function standalone(c) {
    var R = WB.Reader;
    return '<!DOCTYPE html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">\n' +
      '<meta name="referrer" content="no-referrer">\n<meta name="robots" content="noindex">\n<title>' + WB.esc([c.church, c.name, WB.fmtLong(c.date)].filter(Boolean).join(' · ')) + '</title>\n' +
      '<style>body{margin:0}' + R.CSS + '</style>\n</head>\n<body>\n' + R.html(c) + '\n<script>(' + R.wire.toString() + ')(document);</script>\n</body>\n</html>\n';
  }
  WB.Share = { FORMAT: FORMAT, pack: pack, clean: clean, encode: encode, decode: decode, canLink: canLink, linkFor: linkFor, standalone: standalone, LONG_LINK: LONG_LINK, MAX_LINK: MAX_LINK, MAX_JSON: MAX_JSON };
})(typeof window !== 'undefined' ? window : globalThis);
