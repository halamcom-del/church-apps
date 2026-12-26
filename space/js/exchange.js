/* =========================================================================
   교회 공간·비품 1.0 — exchange (링크 · 파일 · QR 이름표 · 다른 앱)
   담당 → 부서 : church-apps.space-ask      신청서(공간·비품·차량 이름과 찬 시간만. 누가 쓰는지는 넣지 않음)
   부서 → 담당 : church-apps.space-request  신청
   담당 → 문 앞 화면 : church-apps.door     한 공간의 일정(모임 이름과 부서만. 연락처·메모 없음)
   운전하신 분 → 담당 : church-apps.trip    거리와 주유
   6호 교육부서 → : church-apps.booking     → 7호 주보 : church-apps.places
   링크는 내용을 줄여 주소의 # 뒤에 담습니다. # 뒤는 서버로 보내지지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var SP = root.SP, ASK = 'church-apps.space-ask', REQ = 'church-apps.space-request', DOOR = 'church-apps.door', TRIP = 'church-apps.trip', BOOKING = 'church-apps.booking', PLACES = 'church-apps.places';
  function is(o, f) { return SP.isObj(o) && o.format === f; }
  function slim(v) { if (Array.isArray(v)) return v.map(slim); if (!SP.isObj(v)) return v; var o = {}; Object.keys(v).forEach(function (k) { var x = v[k]; if (x === '' || x === 0 || x === false || (Array.isArray(x) && !x.length)) return; o[k] = slim(x); }); return o; }
  function wrap(f, o) { return Object.assign({ format: f, v: 1, from: 'space', sentAt: SP.nowIso() }, o); }

  /* ---------------------------------------------------------------- 신청서 */
  function askPack(db, days) {
    var S = SP.sortedSpaces(db), at = {}, t = SP.dayNo(SP.todayISO()) * 1440, end = t + (days || 60) * 1440, busy = []; S.forEach(function (s, i) { at[s.id] = i; });
    db.books.filter(function (b) { return b.status === 'ok' && b.spaceId; }).sort(SP.byTime).forEach(function (b) { var w = SP.wide(b); if (w[1] <= t || w[0] >= end) return; Object.keys(SP.kin(db, b.spaceId)).forEach(function (id) { if (at[id] != null && busy.length < 400) busy.push([at[id], w[0] - t, w[1] - w[0]]); }); });
    return wrap(ASK, { church: db.settings.church, by: db.settings.me, day: SP.todayISO(), days: days || 60, spaces: S.map(function (s) { return slim({ i: s.id, n: s.name, p: SP.placeOf(s), c: s.cap, s: s.setup, a: s.amen }); }), items: db.items.filter(function (i) { return SP.usable(i); }).map(function (i) { return { i: i.id, n: i.name, t: i.total }; }), cars: db.cars.filter(function (c) { return !c.off; }).map(function (c) { return slim({ i: c.id, n: c.name, s: c.seats }); }), busy: busy });
  }
  function readAsk(o) {
    if (!is(o, ASK)) return null; var day = SP.isDate(o.day) ? o.day : SP.todayISO(), t = SP.dayNo(day) * 1440, one = function (x) { return SP.isObj(x) && SP.cleanId(x.i) && SP.line(x.n, 60); };
    var S = SP.arr(o.spaces).filter(one).slice(0, 300).map(function (x) { return { id: SP.cleanId(x.i), name: SP.line(x.n, 60), place: SP.line(x.p, 60), cap: SP.int(x.c, 0, 99999, 0), setup: SP.oneOf(x.s, SP.SETUPS, ''), amen: SP.line(x.a, 200) }; });
    var p = { church: SP.line(o.church, 60), by: SP.line(o.by, 40), day: day, days: SP.int(o.days, 0, 400, 0), spaces: S, items: SP.arr(o.items).filter(one).slice(0, 600).map(function (x) { return { id: SP.cleanId(x.i), name: SP.line(x.n, 60), total: SP.int(x.t, 0, 99999, 1) }; }), cars: SP.arr(o.cars).filter(one).slice(0, 60).map(function (x) { return { id: SP.cleanId(x.i), name: SP.line(x.n, 60), seats: SP.int(x.s, 0, 99, 0) }; }), busy: [] };
    SP.arr(o.busy).slice(0, 400).forEach(function (b) { if (!Array.isArray(b) || !S[b[0]] || !isFinite(b[1]) || !(b[2] > 0)) return; p.busy.push({ id: S[b[0]].id, a: t + Math.round(b[1]), z: t + Math.round(b[1] + b[2]) }); }); return p.spaces.length + p.items.length + p.cars.length ? p : null;
  }
  /* 신청서를 만든 날에 이미 찬 시간인지 */
  function busyAt(p, id, a, z) { return p.busy.filter(function (b) { return b.id === id && a < b.z && b.a < z; }); }

  /* ---------------------------------------------------------------- 신청 */
  function request(f) { return wrap(REQ, slim({ ref: SP.cleanId(f.ref) || SP.uid('q'), kind: f.kind === 'car' ? 'car' : 'space', target: f.target, targetName: f.targetName, title: f.title, dept: f.dept, who: f.who, phone: f.phone, date: f.date, start: f.start, endDate: f.endDate, end: f.end, people: f.people, setup: f.setup, plan: f.plan, memo: f.memo, place: f.place, driver: f.driver, freq: f.freq, count: f.count })); }
  function readRequest(o) {
    if (!is(o, REQ)) return null; var ref = SP.cleanId(o.ref); if (!ref || !SP.isDate(o.date)) return null;
    var p = { ref: ref, kind: o.kind === 'car' ? 'car' : 'space', target: SP.cleanId(o.target), targetName: SP.line(o.targetName, 60), freq: SP.oneOf(o.freq, SP.FREQS, ''), count: SP.int(o.count, 1, SP.MAX_REPEAT, 1), sentAt: SP.isStamp(o.sentAt) ? o.sentAt : '' };
    p.rec = p.kind === 'car' ? SP.trip(Object.assign({}, o, { id: '', carId: p.target, status: 'ask', src: 'ask:' + ref, kmOut: 0, kmIn: 0, fuel: 0, createdAt: '', updatedAt: '', sample: false })) : SP.book(Object.assign({}, o, { id: '', spaceId: p.target, status: 'ask', src: 'ask:' + ref, tasks: [], series: '', why: '', staff: '', notice: true, createdAt: '', updatedAt: '', sample: false })); return p;
  }
  /* new(처음) | wait(이미 받아 기다리는 중 → 새 내용으로 바꿈) | done(이미 답한 것) */
  function requestState(db, p) { var L = (p.kind === 'car' ? db.trips : db.books).filter(function (b) { return b.src === 'ask:' + p.ref; }); return { k: !L.length ? 'new' : L.every(function (b) { return b.status === 'ask'; }) ? 'wait' : 'done', had: L }; }
  function takeRequest(db, p) {
    var st = requestState(db, p), out; if (st.k === 'done') return { k: 'done', list: st.had }; var r = JSON.parse(JSON.stringify(p.rec));
    if (p.kind === 'car') { if (!SP.byId(db.cars, r.carId)) { var c = db.cars.filter(function (x) { return x.name === p.targetName; })[0] || db.cars[0]; if (!c) return { k: 'nocar', list: [] }; r.carId = c.id; } db.trips = db.trips.filter(function (t) { return st.had.indexOf(t) < 0; }); r = SP.trip(Object.assign(r, { id: st.had[0] ? st.had[0].id : '' })); db.trips.push(r); return { k: st.k, list: [r] }; }
    if (r.spaceId && !SP.byId(db.spaces, r.spaceId)) r.spaceId = matchSpace(db, p.targetName); r.plan = r.plan.filter(function (x) { return SP.byId(db.items, x.id); }); var s = SP.byId(db.spaces, r.spaceId); if (s && !r.setup) r.setup = s.setup;
    db.books = db.books.filter(function (b) { return st.had.indexOf(b) < 0; }); if (st.had[0]) r.id = st.had[0].id; out = SP.spread(SP.book(r), p.freq, p.count); out.forEach(function (b) { db.books.push(b); }); return { k: st.k, list: out };
  }
  function bare(s) { return String(s || '').replace(/[\s·.\-()]/g, '').toLowerCase(); }
  function matchSpace(db, name) { var n = bare(name); if (!n) return ''; var h = db.spaces.filter(function (s) { return bare(s.name) === n; })[0] || db.spaces.filter(function (s) { return bare(s.name).length > 1 && (n.indexOf(bare(s.name)) >= 0 || bare(s.name).indexOf(n) >= 0); })[0]; return h ? h.id : ''; }

  /* ---------------------------------------------------------------- 6호 교육부서 행사 */
  function readBooking(o) {
    if (!is(o, BOOKING)) return null; var L = SP.arr(o.asks).filter(function (a) { return SP.isObj(a) && SP.cleanId(a.ref) && SP.isDate(a.date); }).slice(0, 60).map(function (a) { return { ref: SP.cleanId(a.ref), title: SP.line(a.title, 80), dept: SP.line(a.dept, 40), place: SP.line(a.place, 60), date: a.date, start: SP.isTime(a.start) ? a.start : '', endDate: SP.isDate(a.endDate) ? a.endDate : a.date, end: SP.isTime(a.end) ? a.end : '' }; }); return L.length ? { asks: L, by: SP.line(o.by, 40) } : null;
  }
  function takeBooking(db, p) {
    var n = { added: 0, same: 0, list: [] }; p.asks.forEach(function (a) {
      var src = 'edu:' + a.ref, had = db.books.filter(function (b) { return b.src === src; })[0], r = SP.book({ spaceId: matchSpace(db, a.place), title: a.title, dept: a.dept, date: a.date, start: a.start || '09:00', endDate: a.endDate, end: a.end || (a.start ? '' : '18:00'), status: 'ask', src: src, memo: (a.place ? '적힌 장소: ' + a.place : '') + (a.start ? '' : '\n시각이 적혀 있지 않아 09:00~18:00으로 넣었습니다') });
      if (had && had.status !== 'ask') { n.same++; return; } if (had) { r.id = had.id; db.books[db.books.indexOf(had)] = r; n.same++; } else { db.books.push(r); n.added++; } n.list.push(r);
    }); return n;
  }
  function waiting() { return root.Family ? readBooking(Family.peekFrom('edu', 'space')) : null; }

  /* ---------------------------------------------------------------- 7호 주보: 이번 주 모임과 장소. 신청한 분·연락처·메모는 넣지 않음 */
  function scrub(s) { return SP.line(s, 80).replace(/0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}/g, '').trim(); }
  function placesPack(db, list, start, end) { return wrap(PLACES, { week: { id: start, start: start, end: end }, rows: list.slice().sort(SP.byTime).map(function (b) { return { date: b.date, start: b.start, end: b.end, title: scrub(b.title || b.dept), place: b.spaceId ? SP.spaceName(db, b.spaceId) : '' }; }).filter(function (r) { return r.title && r.place; }) }); }

  /* ---------------------------------------------------------------- 문 앞 화면 */
  function doorRows(db, id, days) { var k = SP.kin(db, id), a = SP.dayNo(SP.todayISO()) * 1440, z = a + days * 1440; return db.books.filter(function (b) { return b.status === 'ok' && SP.has(k, b.spaceId); }).sort(SP.byTime).map(function (b) { var r = SP.range(b); return { a: r[0], z: r[1], title: scrub(b.title || b.dept) || '사용', dept: scrub(b.dept) }; }).filter(function (r) { return r.z > a && r.a < z; }); }
  function doorPack(db, id, days) { var s = SP.byId(db.spaces, id), t = SP.dayNo(SP.todayISO()) * 1440; return wrap(DOOR, { church: db.settings.church, name: s.name, day: SP.todayISO(), days: days, rows: doorRows(db, id, days).slice(0, 400).map(function (r) { return [r.a - t, r.z - r.a, r.title, r.dept === r.title ? '' : r.dept]; }) }); }
  function readDoor(o) { if (!is(o, DOOR) || !SP.line(o.name, 60)) return null; var day = SP.isDate(o.day) ? o.day : SP.todayISO(), t = SP.dayNo(day) * 1440, d = SP.int(o.days, 1, 200, 28); return { church: SP.line(o.church, 60), name: SP.line(o.name, 60), until: SP.shiftDays(day, d - 1), rows: SP.arr(o.rows).slice(0, 400).filter(function (r) { return Array.isArray(r) && isFinite(r[0]) && r[1] > 0; }).map(function (r) { return { a: t + Math.round(r[0]), z: t + Math.round(r[0] + r[1]), title: SP.line(r[2], 80) || '사용', dept: SP.line(r[3], 40) }; }) }; }

  /* ---------------------------------------------------------------- 운행 기록 */
  function tripPack(f) { return wrap(TRIP, slim({ ref: SP.cleanId(f.ref) || SP.uid('w'), car: f.car, carName: f.carName, date: f.date, start: f.start, end: f.end, driver: f.driver, dept: f.dept, title: f.title, place: f.place, kmOut: f.kmOut, kmIn: f.kmIn, fuel: f.fuel, memo: f.memo })); }
  function readTrip(o) { if (!is(o, TRIP) || !SP.cleanId(o.ref) || !SP.isDate(o.date)) return null; return { ref: SP.cleanId(o.ref), carId: SP.cleanId(o.car), carName: SP.line(o.carName, 60), rec: SP.trip({ carId: SP.cleanId(o.car), date: o.date, start: o.start, end: o.end, driver: o.driver, dept: o.dept, title: o.title || '운행', place: o.place, kmOut: o.kmOut, kmIn: o.kmIn, fuel: o.fuel, memo: o.memo, status: 'ok', src: 'log:' + SP.cleanId(o.ref) }) }; }
  /* 같은 날 같은 차로 예약해 둔 운행이 있으면 거기에 거리만 채우고, 없으면 새로 적음 */
  function takeTrip(db, p) {
    var car = SP.byId(db.cars, p.carId) || db.cars.filter(function (c) { return c.name === p.carName; })[0]; if (!car) return { k: 'nocar' }; p.rec.carId = car.id;
    var had = db.trips.filter(function (t) { return t.src === p.rec.src || t.log === p.rec.src; })[0]; if (had) { SP.closeTrip(db, had, p.rec); return { k: 'same', trip: had }; }
    var L = db.trips.filter(function (t) { return t.carId === car.id && t.status === 'ok' && !t.kmIn && SP.touchDay(t, p.rec.date); }), hit = L.filter(function (t) { return t.driver && t.driver === p.rec.driver; })[0] || (L.length === 1 ? L[0] : null);
    if (hit) { hit.log = p.rec.src; SP.closeTrip(db, hit, Object.assign({}, p.rec, { memo: [hit.memo, p.rec.memo].filter(Boolean).join('\n'), driver: p.rec.driver || hit.driver })); return { k: 'filled', trip: hit }; }
    db.trips.push(p.rec); return { k: 'added', trip: p.rec };
  }

  /* ---------------------------------------------------------------- 링크 · 이름표 */
  function b64url(u) { var s = ''; for (var i = 0; i < u.length; i += 8190) s += String.fromCharCode.apply(null, u.subarray(i, i + 8190)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function pipe(u, st) { return new Response(new Blob([u]).stream().pipeThrough(st)).arrayBuffer().then(function (a) { return new Uint8Array(a); }); }
  function zip() { return typeof root.CompressionStream === 'function' && typeof root.DecompressionStream === 'function'; }
  function encode(o) { var r = new TextEncoder().encode(JSON.stringify(o)); if (!zip()) return Promise.resolve('b' + b64url(r)); return pipe(r, new root.CompressionStream('deflate-raw')).then(function (z) { return 'z' + b64url(z); }, function () { return 'b' + b64url(r); }); }
  function decode(s) {
    var bad = function () { return new Error('주소가 잘렸거나 올바르지 않습니다. 보낸 분께 다시 부탁해 주세요.'); };
    try {
      s = String(s || '').replace(/\s+/g, ''); if (!/^[bz][A-Za-z0-9_-]+$/.test(s) || s.length > 200000) return Promise.reject(bad()); var u = unb64(s.slice(1)); if (s[0] === 'b') return Promise.resolve(JSON.parse(new TextDecoder().decode(u)));
      if (!zip()) return Promise.reject(new Error('이 브라우저에서는 링크를 열 수 없습니다. 크롬이나 사파리를 새로 고친 뒤 열어 주세요.'));
      return pipe(u, new root.DecompressionStream('deflate-raw')).then(function (b) { if (b.length > 2e6) throw bad(); return JSON.parse(new TextDecoder().decode(b)); }).catch(function () { throw bad(); });
    } catch (e) { return Promise.reject(bad()); }
  }
  function linkFor(base, path) { return String(base).split('#')[0].split('?')[0].replace(/index\.html$/, '') + '#/' + path; }
  /* QR 이름표: ["i"|"s"|"c", id, 이름, 교회, 수] 이름만 담아 짧게 */
  function tagCode(kind, x, church) { return b64url(new TextEncoder().encode(JSON.stringify([kind, x.id, x.name, church || '', kind === 's' ? x.cap : kind === 'i' ? x.total : x.seats]))); }
  function readTag(code) { try { var a = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(unb64(String(code)))); if (!Array.isArray(a) || ['i', 's', 'c'].indexOf(a[0]) < 0 || !SP.cleanId(a[1]) || !SP.line(a[2], 60)) return null; return { kind: a[0], id: SP.cleanId(a[1]), name: SP.line(a[2], 60), church: SP.line(a[3], 60), n: SP.int(a[4], 0, 99999, 0) }; } catch (e) { return null; } }
  /* 이름표 하나로 여는 신청서 */
  function tagAsk(t) { return { church: t.church, by: '', day: SP.todayISO(), days: 0, spaces: t.kind === 's' ? [{ id: t.id, name: t.name, place: '', cap: t.n, setup: '', amen: '' }] : [], items: t.kind === 'i' ? [{ id: t.id, name: t.name, total: t.n || 1 }] : [], cars: t.kind === 'c' ? [{ id: t.id, name: t.name, seats: t.n }] : [], busy: [], tag: t.kind }; }

  SP.Exchange = { ASK: ASK, REQ: REQ, DOOR: DOOR, TRIP: TRIP, BOOKING: BOOKING, PLACES: PLACES, askPack: askPack, readAsk: readAsk, busyAt: busyAt, request: request, readRequest: readRequest, requestState: requestState, takeRequest: takeRequest, matchSpace: matchSpace, readBooking: readBooking, takeBooking: takeBooking, waiting: waiting, scrub: scrub, placesPack: placesPack, doorRows: doorRows, doorPack: doorPack, readDoor: readDoor, tripPack: tripPack, readTrip: readTrip, takeTrip: takeTrip, encode: encode, decode: decode, linkFor: linkFor, tagCode: tagCode, readTag: readTag, tagAsk: tagAsk };
})(typeof window !== 'undefined' ? window : globalThis);
