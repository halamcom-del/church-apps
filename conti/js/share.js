/* =========================================================================
   찬양 콘티 2.0 — share (서버 없이 콘티 보내기·받기)
   콘티 + 쓰인 곡 → JSON → deflate 압축 → base64url → 주소 #/r/… 에 담음.
   받은 쪽은 미리 보고 "내 콘티로 저장"하면 곡은 라이브러리에 합칩니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var PC = root.PC;
  var FORMAT = 'praise-conti-set';

  function pack(db, set) {
    var ids = {}, songs = [];
    set.items.forEach(function (it) {
      if (ids[it.songId]) return;
      var s = PC.byId(db.songs, it.songId);
      if (s) { ids[it.songId] = 1; var c = JSON.parse(JSON.stringify(s)); delete c.leaderKeys; songs.push(c); }
    });
    var st = JSON.parse(JSON.stringify(set));
    delete st.received;
    return {
      format: FORMAT, v: 1, app: 'praise-conti',
      from: db.settings.me.name || set.leader || '', team: db.settings.team || '',
      sentAt: PC.now().toISOString(), set: st, songs: songs
    };
  }

  /* ------------------------------------------------------------ bytes ↔ text */
  function utf8(s) { return new TextEncoder().encode(s); }
  function unutf8(b) { return new TextDecoder().decode(b); }
  function b64url(bytes) {
    var bin = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function pipe(bytes, stream) {
    var blob = new Blob([bytes]).stream().pipeThrough(stream);
    return new Response(blob).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
  }
  function canZip() { return typeof CompressionStream === 'function' && typeof DecompressionStream === 'function' && typeof Response === 'function'; }

  function encode(obj) {
    var raw = utf8(JSON.stringify(obj));
    if (!canZip()) return Promise.resolve('b' + b64url(raw));
    return pipe(raw, new CompressionStream('deflate-raw')).then(function (z) { return 'z' + b64url(z); }, function () { return 'b' + b64url(raw); });
  }
  function decode(str) {
    try {
      str = decodeURIComponent(String(str || '').trim());
      var kind = str.charAt(0), bytes = unb64url(str.slice(1));
      if (kind === 'b') return Promise.resolve(JSON.parse(unutf8(bytes)));
      if (kind === 'z') {
        if (!canZip()) return Promise.reject(new Error('이 브라우저는 압축된 콘티를 열 수 없습니다. 크롬·사파리 최신 버전에서 열어 주세요.'));
        return pipe(bytes, new DecompressionStream('deflate-raw')).then(function (b) { return JSON.parse(unutf8(b)); });
      }
    } catch (e) { return Promise.reject(new Error('주소가 잘렸거나 올바르지 않습니다.')); }
    return Promise.reject(new Error('콘티 주소가 아닙니다.'));
  }
  function linkFor(base, payload) { return String(base).split('#')[0] + '#/r/' + payload; }
  function isPackage(o) { return !!(o && o.format === FORMAT && o.set && Array.isArray(o.songs)); }
  /* 붙여 넣은 글에서 주소를 찾아 payload만 꺼냄 */
  function extractPayload(text) {
    var m = /#\/r\/([A-Za-z0-9_\-%]+)/.exec(String(text || ''));
    return m ? m[1] : '';
  }

  /* ------------------------------------------------------------ 합치기 */
  var CONTENT = ['title', 'artist', 'originalKey', 'bpm', 'time', 'form', 'tags', 'chordpro', 'memo', 'ccli', 'copyright', 'links', 'updatedAt'];
  function preview(db, pkg) {
    var map = {}, added = 0, updated = 0, same = 0;
    pkg.songs.forEach(function (s0) {
      var s = PC.normalizeSong(s0);
      var local = PC.byId(db.songs, s.id);
      if (!local) {
        var nt = PC.normTitle(s.title);
        local = db.songs.filter(function (x) { return PC.normTitle(x.title) === nt; })[0] || null;
      }
      if (!local) { added++; map[s.id] = { action: 'add', song: s }; return; }
      var newer = String(s.updatedAt) > String(local.updatedAt) && s.chordpro !== local.chordpro;
      if (newer || (!local.chordpro && s.chordpro)) { updated++; map[s.id] = { action: 'update', song: s, local: local }; }
      else { same++; map[s.id] = { action: 'keep', song: s, local: local }; }
    });
    var existing = PC.byId(db.sets, pkg.set.id);
    return { map: map, added: added, updated: updated, same: same, existingSet: existing };
  }
  function merge(db, pkg) {
    var pv = preview(db, pkg), idMap = {};
    Object.keys(pv.map).forEach(function (id) {
      var e = pv.map[id];
      if (e.action === 'add') { db.songs.push(e.song); idMap[id] = e.song.id; }
      else {
        if (e.action === 'update') CONTENT.forEach(function (k) { e.local[k] = JSON.parse(JSON.stringify(e.song[k])); });
        idMap[id] = e.local.id;
      }
    });
    var set = PC.normalizeSet(pkg.set);
    set.items.forEach(function (it) { if (idMap[it.songId]) it.songId = idMap[it.songId]; });
    set.received = { from: String(pkg.from || ''), at: PC.now().toISOString() };
    var i = db.sets.findIndex(function (s) { return s.id === set.id; });
    if (i >= 0) db.sets[i] = set; else db.sets.push(set);
    return { set: set, added: pv.added, updated: pv.updated, same: pv.same, replaced: i >= 0 };
  }

  /* 주보 만들기(7호)로 (docs/exchange-주보.md): 곡 제목과 찬송가 번호만. 가사·코드·메모·팀은 넣지 않음 */
  function hymnNo(title) { var m = String(title).match(/(?:^|[^\d])(\d{1,3})\s*장/); return m ? String(Number(m[1])) : ''; }
  function songsPack(db, sets) {
    return { format: 'church-apps.songs', v: 1, from: 'conti', sentAt: PC.now().toISOString(),
      sets: sets.map(function (s) {
        return { setId: s.id, date: s.date, worship: s.name, leader: s.leader,
          songs: s.items.map(function (it) { var x = PC.byId(db.songs, it.songId); return x ? { title: x.title, hymn: hymnNo(x.title) } : null; }).filter(Boolean) };
      }) };
  }

  PC.Share = { hymnNo: hymnNo, songsPack: songsPack, FORMAT: FORMAT, pack: pack, encode: encode, decode: decode, linkFor: linkFor, isPackage: isPackage, extractPayload: extractPayload, preview: preview, merge: merge, canZip: canZip };
})(typeof window !== 'undefined' ? window : globalThis);
