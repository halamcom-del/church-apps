/* =========================================================================
   목장 교안 1.0 — exchange (파일 · 링크 · 다른 앱)
   교역자 → 목자: church-apps.guide    목자 → 교역자: church-apps.guide-review
   3호 설교 → 교안: church-apps.sermon-guide    교안 → 1호 목장 수첩: church-apps.meeting
   링크는 내용을 줄여 주소의 # 뒤에 담습니다. # 뒤는 서버로 보내지지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var MG = root.MG, GUIDE = 'church-apps.guide', REVIEW = 'church-apps.guide-review', SERMON = 'church-apps.sermon-guide', MEETING = 'church-apps.meeting';

  /* 빈 칸과 기본값은 빼서 링크를 짧게 */
  function slim(v) { if (Array.isArray(v)) return v.map(slim); if (!MG.isObj(v)) return v; var o = {}; Object.keys(v).forEach(function (k) { var x = v[k]; if (x === '' || x === false || (Array.isArray(x) && !x.length)) return; o[k] = slim(x); }); return o; }
  function guidePack(db, g) {
    var c = JSON.parse(JSON.stringify(g)); ['reviews', 'sample', 'createdAt', 'updatedAt', 'src', 'rev', 'by', 'sermonRef'].forEach(function (k) { delete c[k]; });
    if (c.silence === MG.SILENCE) delete c.silence; if (c.talkative === MG.TALKATIVE) delete c.talkative; c.steps.forEach(function (s) { s.qs = s.qs.filter(function (q) { return !q.off; }); });
    return { format: GUIDE, v: 1, from: 'guide', by: db.settings.me, church: db.settings.church, src: g.id, rev: g.updatedAt, sentAt: MG.nowIso(), guide: slim(c) };
  }
  function readGuide(o) {
    if (!MG.isObj(o) || o.format !== GUIDE || !MG.isObj(o.guide)) return null; var g = MG.guide(o.guide); g.src = MG.cleanId(o.src) || g.id; g.rev = MG.isStamp(o.rev) ? o.rev : ''; g.by = MG.line(o.by, 60); g.reviews = []; g.sample = false; g.sermonRef = '';
    return { guide: g, by: g.by, church: MG.line(o.church, 60), sentAt: MG.isStamp(o.sentAt) ? o.sentAt : '' };
  }
  /* 이미 받은 교안인지: new | same(같은 판) | newer(고친 판) | own(내가 만든 것) */
  function guideState(db, p) { var own = MG.byId(db.guides, p.guide.src); if (own && !own.src) return { k: 'own', had: own }; var had = db.guides.filter(function (g) { return g.src && g.src === p.guide.src; })[0]; return !had ? { k: 'new', had: null } : { k: had.rev === p.guide.rev ? 'same' : 'newer', had: had }; }
  /* how: 'add'(새로 두기) | 'replace'(받은 것을 새 판으로. 돌아보기는 남김) */
  function takeGuide(db, p, how) {
    var g = MG.guide(JSON.parse(JSON.stringify(p.guide))), st = guideState(db, p); g.createdAt = g.updatedAt = MG.nowIso();
    if (how === 'replace' && st.had && st.k !== 'own') { g.id = st.had.id; g.reviews = st.had.reviews; db.guides[db.guides.indexOf(st.had)] = g; } else { g.id = MG.uid('g'); db.guides.push(g); } return g;
  }

  /* ------------------------------------------------------------ 돌아보기 */
  function reviewPack(db, g, r) { return { format: REVIEW, v: 1, from: 'guide', src: g.src || g.id, title: g.title, date: g.date, sentAt: MG.nowIso(), review: slim(r) }; }
  function readReview(o) { if (!MG.isObj(o) || o.format !== REVIEW || !MG.isObj(o.review)) return null; return { src: MG.cleanId(o.src), title: MG.line(o.title, 120), date: MG.isDate(o.date) ? o.date : '', review: MG.review(o.review) }; }
  function takeReview(db, p) {
    var g = MG.byId(db.guides, p.src) || db.guides.filter(function (x) { return x.src && x.src === p.src; })[0]; if (!g) return { k: 'none' };
    var i = -1; g.reviews.forEach(function (r, n) { if (r.id === p.review.id) i = n; }); if (i >= 0) g.reviews[i] = p.review; else g.reviews.push(p.review); return { k: i >= 0 ? 'updated' : 'added', guide: g };
  }

  /* ---------------------------------------------------------------- 3호 설교 */
  function readSermon(o) {
    if (!MG.isObj(o) || o.format !== SERMON || !MG.isObj(o.sermon)) return null; var s = o.sermon;
    return { sermonRef: MG.cleanId(s.ref), title: MG.line(s.title, 120), date: MG.isDate(s.date) ? s.date : MG.todayISO(), ref: MG.line(s.scripture, 100), preacher: MG.line(s.preacher, 60), series: MG.line(s.series, 80), core: MG.line(s.bigIdea, 300), summary: MG.line(s.bigIdea, 300), questions: MG.arr(s.questions).map(function (q) { return MG.line(q, 400); }).filter(Boolean).slice(0, 12) };
  }
  function waitingSermon() { return root.Family ? readSermon(Family.peekFrom('sermon', 'guide')) : null; }

  /* ---------------------------------------------------------- 1호 목장 수첩 */
  function meetingPack(g, r) {
    var qs = []; g.steps.forEach(function (s) { if (s.k === 'word' || s.k === 'life') MG.onQs(s).forEach(function (q) { qs.push(q.text); }); });
    return { format: MEETING, v: 1, from: 'guide', sentAt: MG.nowIso(), meeting: { ref: g.src || g.id, date: r ? r.date : g.date, title: g.title, passage: g.ref, summary: g.core || g.summary.slice(0, 300), questions: qs, next: g.acts.map(function (a) { return a.text; }), prayers: g.prays.map(function (p) { return p.text; }) } };
  }

  /* ---------------------------------------------------------------- 링크 */
  function b64url(u) { var s = ''; for (var i = 0; i < u.length; i += 8190) s += String.fromCharCode.apply(null, u.subarray(i, i + 8190)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function pipe(u, st) { return new Response(new Blob([u]).stream().pipeThrough(st)).arrayBuffer().then(function (a) { return new Uint8Array(a); }); }
  function zip() { return typeof root.CompressionStream === 'function' && typeof root.DecompressionStream === 'function'; }
  function encode(o) { var raw = new TextEncoder().encode(JSON.stringify(o)); if (!zip()) return Promise.resolve('b' + b64url(raw)); return pipe(raw, new root.CompressionStream('deflate-raw')).then(function (z) { return 'z' + b64url(z); }, function () { return 'b' + b64url(raw); }); }
  function decode(s) {
    var bad = function () { return new Error('주소가 잘렸거나 올바르지 않습니다. 보낸 분께 파일로 다시 부탁해 주세요.'); };
    try {
      s = String(s || '').replace(/\s+/g, ''); if (!/^[bz][A-Za-z0-9_-]+$/.test(s) || s.length > 200000) return Promise.reject(bad()); var u = unb64(s.slice(1)); if (s[0] === 'b') return Promise.resolve(JSON.parse(new TextDecoder().decode(u)));
      if (!zip()) return Promise.reject(new Error('이 브라우저는 링크로 받은 교안을 열 수 없습니다. 파일로 받아 주세요.'));
      return pipe(u, new root.DecompressionStream('deflate-raw')).then(function (b) { if (b.length > 2e6) throw bad(); return JSON.parse(new TextDecoder().decode(b)); }).catch(function () { throw bad(); });
    } catch (e) { return Promise.reject(bad()); }
  }
  function linkFor(base, code) { return String(base).split('#')[0].split('?')[0].replace(/index\.html$/, '') + '#/get/' + code; }

  MG.Exchange = { GUIDE: GUIDE, REVIEW: REVIEW, SERMON: SERMON, MEETING: MEETING, guidePack: guidePack, readGuide: readGuide, guideState: guideState, takeGuide: takeGuide, reviewPack: reviewPack, readReview: readReview, takeReview: takeReview, readSermon: readSermon, waitingSermon: waitingSermon, meetingPack: meetingPack, encode: encode, decode: decode, linkFor: linkFor };
})(typeof window !== 'undefined' ? window : globalThis);
