/* =========================================================================
   목장 교안 1.0 — core (순수 로직: DOM 없음, Node 테스트 가능)
   교안 하나 = 말씀 + 네 단계 질문 + 기도·결단. 목원용과 목자용은 같은 교안에서 나옵니다.
   목원의 이름이나 나눈 이야기는 담지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var MG = root.MG = root.MG || {};

  /* ------------------------------------------------------------ constants */
  var STEPS = [
    { k: 'open', name: '마음 열기', sub: '편하게 말문 열기', min: 10, tag: '나눔' },
    { k: 'word', name: '말씀 속으로', sub: '본문을 함께 보기', min: 15, tag: '관찰' },
    { k: 'life', name: '삶 속으로', sub: '내 이야기로 나누기', min: 25, tag: '적용' },
    { k: 'pray', name: '함께 기도', sub: '기도하고 한 주 준비하기', min: 10, tag: '나눔' }
  ];
  var TAGS = ['나눔', '관찰', '해석', '적용', '심화'];
  var TAG_HELP = { '나눔': '내 이야기를 꺼내는 질문', '관찰': '본문에 무엇이 있는지 보는 질문', '해석': '그 말씀이 무슨 뜻인지 묻는 질문', '적용': '내 삶에 가져오는 질문', '심화': '한 걸음 더 들어가는 질문' };
  var TARGETS = [30, 45, 60, 75, 90, 120];
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var SILENCE = '10초쯤 기다려 주세요. 생각하는 시간입니다. 그래도 조용하면 목자가 먼저 짧게 자기 이야기를 하고, 질문을 쉬운 말로 다시 물어 주세요.';
  var TALKATIVE = '이야기를 한 문장으로 받아 준 뒤 "다른 분은 어떠셨어요?" 하고 옆으로 넘겨 주세요. 더 듣고 싶은 이야기는 모임 뒤에 따로 듣습니다.';

  /* --------------------------------------------------------------- utils */
  var _now = null, _n = 0;
  function now() { return _now ? new Date(_now.getTime()) : new Date(); }
  function setNow(v) { _now = v ? new Date(v) : null; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function str(v) { return typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : ''; }
  /* 한 줄 글과 여러 줄 글. 제어 문자를 빼고 길이를 자름 */
  function line(v, max) { return str(v).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim().slice(0, max || 200); }
  function memo(v, max) { return str(v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').slice(0, max || 3000); }
  function lines(v) { return memo(v, 20000).split('\n').map(function (s) { return s.trim(); }).filter(Boolean); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function uid(p) { _n = (_n + 1) % 1e6; return (p || 'x') + '_' + Date.now().toString(36) + _n.toString(36) + Math.random().toString(36).slice(2, 7); }
  function cleanId(v) { v = str(v); return /^[A-Za-z0-9_-]{1,64}$/.test(v) && !(v in {}) ? v : ''; }
  function int(v, lo, hi, d) { v = Math.round(Number(v)); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(now()); }
  function nowIso() { return now().toISOString(); }
  function parseISO(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function isDate(s) { return typeof s === 'string' && /^(19|20)\d{2}-\d{2}-\d{2}$/.test(s) && isoOf(parseISO(s)) === s; }
  function isStamp(s) { return typeof s === 'string' && s.length < 40 && !isNaN(Date.parse(s)); }
  function addDays(s, n) { var d = parseISO(s); d.setDate(d.getDate() + n); return isoOf(d); }
  function daysTo(s) { return Math.round((parseISO(s) - parseISO(todayISO())) / 864e5); }
  function fmtMD(s) { if (!isDate(s)) return ''; var d = parseISO(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + WD[d.getDay()] + ')'; }
  function fmtLong(s) { return isDate(s) ? parseISO(s).getFullYear() + '년 ' + fmtMD(s) : ''; }
  function fmtShort(s) { if (!isDate(s)) return ''; var d = parseISO(s); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function whenText(s) { if (!isDate(s)) return ''; var n = daysTo(s); return n === 0 ? '오늘' : n === 1 ? '내일' : n === -1 ? '어제' : n > 0 ? n + '일 뒤' : -n + '일 전'; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function touch(o) { o.updatedAt = nowIso(); return o; }
  function stepOf(k) { return STEPS.filter(function (s) { return s.k === k; })[0]; }
  /* 받침에 맞는 조사: josa('말씀', '을/를') → '말씀을' */
  function josa(w, pair) {
    w = String(w); var p = pair.split('/'), c = w.replace(/["'”’)\]]+$/, '').slice(-1).charCodeAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) return w + (((c - 0xAC00) % 28) ? p[0] : p[1]);
    if (c >= 48 && c <= 57) return w + (/[013678]/.test(String.fromCharCode(c)) ? p[0] : p[1]);
    return w + p[0] + '(' + p[1] + ')';
  }

  /* ------------------------------------------------------------ 자료 모양 */
  function question(q, step) {
    q = isObj(q) ? q : { text: q }; var more = Array.isArray(q.more) ? q.more : lines(q.more);
    return { id: cleanId(q.id) || uid('q'), text: line(q.text, 400), tag: TAGS.indexOf(q.tag) >= 0 ? q.tag : (stepOf(step) || STEPS[0]).tag, tip: memo(q.tip, 1000).trim(), expect: memo(q.expect, 1000).trim(), care: memo(q.care, 1000).trim(), more: more.map(function (x) { return line(x, 300); }).filter(Boolean).slice(0, 6), off: q.off === true };
  }
  function item(x, p) { x = isObj(x) ? x : { text: x }; return { id: cleanId(x.id) || uid(p), text: line(x.text, 300) }; }
  function items(v, p) { return arr(v).map(function (x) { return item(x, p); }).filter(function (x) { return x.text; }).slice(0, 12); }
  function word(w) { w = isObj(w) ? w : {}; return { id: cleanId(w.id) || uid('w'), term: line(w.term, 40), mean: line(w.mean, 300), ref: line(w.ref, 60) }; }
  function review(r) {
    r = isObj(r) ? r : {}; var s = {}, src = isObj(r.mins) ? r.mins : {}; STEPS.forEach(function (t) { s[t.k] = int(src[t.k], 0, 600, 0); });
    return { id: cleanId(r.id) || uid('r'), date: isDate(r.date) ? r.date : todayISO(), cell: line(r.cell, 40), by: line(r.by, 40), mins: s, good: arr(r.good).map(cleanId).filter(Boolean).slice(0, 40), memo: memo(r.memo, 1500).trim(), at: isStamp(r.at) ? r.at : nowIso() };
  }
  function uniqIds(list, p, seen) { list.forEach(function (x) { if (has(seen, x.id)) x.id = uid(p); seen[x.id] = 1; }); return list; }
  function guide(g) {
    g = isObj(g) ? g : {}; var target = int(g.target, 10, 240, 60), plan = split(target), seen = {};
    var o = { id: cleanId(g.id) || uid('g'), title: line(g.title, 120), date: isDate(g.date) ? g.date : todayISO(), preacher: line(g.preacher, 60), series: line(g.series, 80), occasion: line(g.occasion, 40),
      ref: line(g.ref, 100), ref2: line(g.ref2, 100), memory: memo(g.memory, 400).trim(), core: line(g.core, 300), summary: memo(g.summary, 3000).trim(), words: arr(g.words).map(word).filter(function (w) { return w.term; }).slice(0, 12),
      target: target, steps: [], open: memo(g.open, 1500).trim(), close: memo(g.close, 1500).trim(), acts: items(g.acts, 'a'), prays: items(g.prays, 'p'),
      silence: memo(g.silence, 600).trim() || SILENCE, talkative: memo(g.talkative, 600).trim() || TALKATIVE, src: cleanId(g.src), rev: isStamp(g.rev) ? g.rev : '', by: line(g.by, 60), sermonRef: cleanId(g.sermonRef),
      reviews: uniqIds(arr(g.reviews).map(review), 'r', {}).slice(-60), sample: g.sample === true, createdAt: isStamp(g.createdAt) ? g.createdAt : nowIso(), updatedAt: isStamp(g.updatedAt) ? g.updatedAt : nowIso() };
    var by = {}; arr(g.steps).forEach(function (s) { if (isObj(s) && stepOf(s.k) && !has(by, s.k)) by[s.k] = s; });
    o.steps = STEPS.map(function (t) { var s = has(by, t.k) ? by[t.k] : {}; return { k: t.k, min: int(s.min == null ? plan[t.k] : s.min, 0, 240, plan[t.k]), qs: uniqIds(arr(s.qs).map(function (q) { return question(q, t.k); }).filter(function (q) { return q.text; }).slice(0, 20), 'q', seen) }; });
    return o;
  }
  function bankItem(b) { b = isObj(b) ? b : {}; var q = question(b, b.step); return { id: cleanId(b.id) || uid('b'), step: stepOf(b.step) ? b.step : 'life', tag: q.tag, theme: line(b.theme, 20) || '우리 목장', text: q.text, easy: b.easy === true, mine: true }; }
  function live(v, guides) {
    if (!isObj(v) || !byId(guides, v.gid)) return null; var ms = {}, src = isObj(v.ms) ? v.ms : {}; STEPS.forEach(function (t) { ms[t.k] = int(src[t.k], 0, 864e5, 0); });
    return { gid: v.gid, i: int(v.i, 0, 200, 0), ms: ms, good: arr(v.good).map(cleanId).filter(Boolean), at: isStamp(v.at) ? v.at : nowIso(), last: int(v.last, 0, 1e15, 0), paused: v.paused === true };
  }
  function emptyDB() {
    return { app: 'mokjang-guide', version: 1, settings: { mode: 'make', me: '', church: '', cell: '', target: 60, turn: 90, buzz: true, liveScale: 1, fontScale: 1, theme: 'auto', seasonMode: 'creation', onboarded: false, lastBackupAt: '' }, guides: [], bank: [], live: null, updatedAt: '' };
  }
  function normalize(raw) {
    raw = isObj(raw) ? raw : {}; var d = emptyDB(), s = isObj(raw.settings) ? raw.settings : {}, t = d.settings;
    t.mode = s.mode === 'lead' ? 'lead' : 'make'; t.me = line(s.me, 60); t.church = line(s.church, 60); t.cell = line(s.cell, 40); t.target = int(s.target, 10, 240, 60); t.turn = int(s.turn, 20, 600, 90); t.buzz = s.buzz !== false;
    t.liveScale = [0.85, 1, 1.2, 1.4].indexOf(s.liveScale) >= 0 ? s.liveScale : 1; t.fontScale = [1, 1.12, 1.25, 1.4].indexOf(s.fontScale) >= 0 ? s.fontScale : 1; t.theme = ['auto', 'dark', 'device'].indexOf(s.theme) >= 0 ? s.theme : 'auto'; t.seasonMode = ['creation', 'general', 'fixed'].indexOf(s.seasonMode) >= 0 ? s.seasonMode : 'creation';
    t.onboarded = s.onboarded === true; t.lastBackupAt = isStamp(s.lastBackupAt) ? s.lastBackupAt : '';
    d.guides = uniqIds(arr(raw.guides).filter(isObj).map(guide), 'g', {}); d.bank = uniqIds(arr(raw.bank).filter(isObj).map(bankItem).filter(function (b) { return b.text; }), 'b', {}); d.live = live(raw.live, d.guides); d.updatedAt = isStamp(raw.updatedAt) ? raw.updatedAt : ''; return d;
  }
  function hasData(db) { return db.guides.length > 0 || db.bank.length > 0; }

  /* ---------------------------------------------------------------- 시간 */
  /* 목표 시간을 네 단계에 5분 단위로 나눔. 합은 언제나 목표와 같음 */
  function split(total) {
    var unit = total % 5 || total < 30 ? 1 : 5, w = { open: 1, word: 1.5, life: 2.5, pray: 1 }, o = {}, sum = 0;
    ['open', 'word', 'pray'].forEach(function (k) { o[k] = Math.max(unit, Math.round(total * w[k] / 6 / unit) * unit); sum += o[k]; }); o.life = total - sum; return { open: o.open, word: o.word, life: o.life, pray: o.pray };
  }
  function setTarget(g, n) { g.target = int(n, 10, 240, 60); var p = split(g.target); g.steps.forEach(function (s) { s.min = p[s.k]; }); touch(g); }
  function total(g) { return g.steps.reduce(function (n, s) { return n + s.min; }, 0); }
  function stepIn(g, k) { return g.steps.filter(function (s) { return s.k === k; })[0]; }
  function onQs(s) { return s.qs.filter(function (q) { return !q.off; }); }
  function countQs(g) { return g.steps.reduce(function (n, s) { return n + onQs(s).length; }, 0); }
  function findQ(g, id) { for (var i = 0; i < g.steps.length; i++) { var q = byId(g.steps[i].qs, id); if (q) return { step: g.steps[i], q: q, i: g.steps[i].qs.indexOf(q) }; } return null; }
  /* 위·아래로 옮김. 단계 끝에서는 옆 단계로 넘어감 */
  function moveQ(g, id, d) {
    var f = findQ(g, id); if (!f) return false; var L = f.step.qs, j = f.i + d, si = g.steps.indexOf(f.step);
    if (j >= 0 && j < L.length) { L.splice(f.i, 1); L.splice(j, 0, f.q); } else { var t = g.steps[si + d]; if (!t) return false; L.splice(f.i, 1); if (d > 0) t.qs.unshift(f.q); else t.qs.push(f.q); } touch(g); return true;
  }

  /* ------------------------------------------------------- 질문 다듬기 */
  var OPEN = /(무엇|무슨|어떤|어떻|어디|언제|누구|누가|얼마|왜|어느|까닭|이유|나눠|나누어|떠올려|적어|말해|이야기해|들려|소개해|읽고|읽어|정해|골라|꼽아|표현해|기도합|기도해|함께\s)/;
  function dropRieul(s) { /* '용서할' → '용서하려면', '읽을' → '읽으려면' */
    var c = s.charCodeAt(s.length - 1); if (!(c >= 0xAC00 && c <= 0xD7A3) || (c - 0xAC00) % 28 !== 8) return ''; return s.slice(0, -1) + String.fromCharCode(c - 8) + '려면';
  }
  /* 한 질문을 살핌 → [{k, why, tips:[바꿀 문장]}]. 문장은 제안일 뿐, 고르는 것은 사람 */
  function checkQ(text) {
    var t = line(text, 400), out = [], m, tips = [], body, marks = (t.match(/[?？]/g) || []).length; if (t.length < 4) return out;
    var closed = !OPEN.test(t) && (/(나요|가요|까요|습니까|입니까|니까|어요|아요|지요|죠)\s*[?？]?$/.test(t) || /(예|네)\s*[\/·,]?\s*아니/.test(t));
    if (closed) {
      body = t.replace(/[?？.\s]+$/, '');
      if ((m = body.match(/^(.*?)(이|가|은|는)?\s*있(었)?(나요|으신가요|으세요|습니까|을까요)$/)) && !/수$/.test(m[1])) tips.push(/(사람|분|친구|이웃|가족)$/.test(m[1]) ? m[1] + ' 한 명을 떠올려 보세요. 어떤 분인가요?' : josa(m[1], '을/를') + ' 하나 떠올려 보세요. 무엇이 생각나나요?');
      else if ((m = body.match(/^(.*?)\s*수\s*있(나요|을까요|습니까|으세요|으신가요)$/)) && dropRieul(m[1])) tips.push(dropRieul(m[1]) + ' 무엇이 필요할까요?');
      else if ((m = body.match(/^(.*[가-힣])(나요|습니까)$/)) && ((m[1].charCodeAt(m[1].length - 1) - 0xAC00) % 28) === 20) tips.push(m[1] + '다면, 그때 마음에 남은 것은 무엇인가요?', m[1] + '을 때와 그러지 못했을 때, 무엇이 달랐나요?');
      else if ((m = body.match(/^(.*[가-힣])나요$/))) tips.push(m[1] + '는 것은 언제 쉽고, 언제 어려운가요?');
      if (!tips.length) tips.push(body + '? 그렇게 생각한 까닭도 나눠 주세요.'); out.push({ k: 'closed', why: '"예, 아니요"로 끝나기 쉬운 질문입니다.', tips: tips });
    }
    if (/않나요|않습니까|않을까요|않은가요|아닌가요|아닐까요/.test(t)) out.push({ k: 'lead', why: '답이 정해져 있는 것처럼 들립니다. 다른 생각도 꺼낼 수 있게 물어 주세요.', tips: [] });
    if (/^(.*\s)?왜\s.*(못|않|안\s)/.test(t)) out.push({ k: 'blame', why: '꾸중처럼 들릴 수 있습니다. "왜 못 했나요"보다 "무엇이 어렵게 했나요"가 편합니다.', tips: [] });
    if (marks > 1) out.push({ k: 'two', why: '한 번에 두 가지를 묻고 있습니다. 하나씩 나누면 답하기 쉽습니다.', tips: t.split(/[?？]/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 4; }).slice(0, 3).map(function (s) { return s + '?'; }), split: true });
    if (t.length > 95) out.push({ k: 'long', why: '조금 깁니다(' + t.length + '자). 소리 내어 한 번에 읽히는지 보세요.', tips: [] });
    return out;
  }
  function grams(s) { s = String(s).replace(/[^가-힣A-Za-z0-9]/g, ''); var o = {}, n = 0; for (var i = 0; i < s.length - 1; i++) { var k = s.substr(i, 2); o[k] = (has(o, k) ? o[k] : 0) + 1; n++; } return { o: o, n: n }; }
  /* 두 글이 닮은 만큼 0~1 (두 글자씩 겹치는 비율) */
  function alike(a, b) { var x = grams(a), y = grams(b), c = 0; if (!x.n || !y.n) return 0; Object.keys(x.o).forEach(function (k) { if (has(y.o, k)) c += Math.min(x.o[k], y.o[k]); }); return 2 * c / (x.n + y.n); }
  /* 전에 쓴 비슷한 질문을 가까운 것부터 */
  function usedBefore(db, text, skip, min) {
    var out = []; db.guides.forEach(function (g) { g.steps.forEach(function (s) { s.qs.forEach(function (q) { if (skip && q.id === skip) return; var r = alike(q.text, text); if (r >= (min || 0.62)) out.push({ g: g, q: q, r: r }); }); }); });
    return out.sort(function (a, b) { return b.r - a.r || (a.g.date < b.g.date ? 1 : -1); });
  }

  /* ----------------------------------------------------------- 준비 살피기 */
  function ready(db, g) {
    var bad = [], dup = [], all = [], tags = {}, out = [], add = function (k, ok, yes, no, tab) { out.push({ k: k, ok: !!ok, text: ok ? yes : no, tab: tab }); }, empty = g.steps.filter(function (s) { return !onQs(s).length; }).map(function (s) { return stepOf(s.k).name; }), n = total(g);
    g.steps.forEach(function (s) { onQs(s).forEach(function (q) { tags[q.tag] = 1; if (checkQ(q.text).some(function (c) { return c.k !== 'long'; })) bad.push(q); all.forEach(function (p) { if (alike(p.text, q.text) >= 0.62) dup.push(q); }); all.push(q); }); });
    add('title', g.title && g.ref, '제목과 본문을 적었습니다', !g.title ? '제목을 적어 주세요' : '성경 본문을 적어 주세요', 'word');
    add('summary', g.summary.length >= 20, '말씀 요약이 있습니다', '말씀 요약을 두세 문장 적어 주세요. 설교를 못 들은 분도 따라옵니다', 'word');
    add('steps', !empty.length, '네 단계에 질문이 모두 있습니다 (' + all.length + '개)', '질문이 없는 단계: ' + empty.join(', '), 'qs');
    add('open', !bad.length, '답이 열린 질문들입니다', '다듬으면 좋을 질문 ' + bad.length + '개', 'qs');
    add('dup', !dup.length, '겹치는 질문이 없습니다', '이 교안 안에 비슷한 질문이 있습니다', 'qs');
    add('balance', (tags['관찰'] || tags['해석']) && (tags['적용'] || tags['나눔']), '본문을 보는 질문과 삶을 나누는 질문이 함께 있습니다', tags['관찰'] || tags['해석'] ? '삶을 나누는 질문이 없습니다' : '본문을 들여다보는 질문이 없습니다', 'qs');
    add('time', n === g.target, '시간이 목표 ' + g.target + '분과 맞습니다', '단계 시간을 더하면 ' + n + '분입니다. 목표는 ' + g.target + '분입니다', 'qs');
    var life = stepIn(g, 'life'), per = onQs(life).length ? life.min / onQs(life).length : 99; add('room', per >= 5, '질문마다 나눌 시간이 넉넉합니다', '"삶 속으로" 질문이 많아 하나에 ' + Math.floor(per) + '분뿐입니다. 하나쯤 쉬게 해 보세요', 'qs');
    add('act', g.acts.length, '이번 주에 해 볼 일이 있습니다', '이번 주에 해 볼 일을 하나 적어 주세요', 'pray'); add('pray', g.prays.length, '함께 기도할 제목이 있습니다', '함께 기도할 제목을 적어 주세요', 'pray');
    return { list: out, ok: out.filter(function (x) { return x.ok; }).length, n: out.length, bad: bad };
  }

  /* ------------------------------------------------------------- 돌아보기 */
  function reviewsOf(db, k) { var L = []; db.guides.forEach(function (g) { g.reviews.forEach(function (r) { L.push({ g: g, r: r }); }); }); L.sort(function (a, b) { return a.r.date < b.r.date ? 1 : a.r.date > b.r.date ? -1 : a.r.at < b.r.at ? 1 : -1; }); return k ? L.slice(0, k) : L; }
  /* 최근 모임 여섯 번에서 배운 것: 늘 길어지는 단계와 잘 된 질문 */
  function learned(db) {
    var L = reviewsOf(db, 6), out = { n: L.length, over: [], good: [] }, seen = {}; if (!L.length) return out;
    STEPS.forEach(function (t) { var M = L.filter(function (x) { return x.r.mins[t.k] > 0; }); if (M.length < 2) return; var d = M.reduce(function (n, x) { return n + x.r.mins[t.k] - stepIn(x.g, t.k).min; }, 0) / M.length; if (Math.abs(d) >= 3) out.over.push({ k: t.k, d: Math.round(d) }); });
    reviewsOf(db).forEach(function (x) { x.r.good.forEach(function (id) { var f = findQ(x.g, id); if (f && !has(seen, f.q.text)) { seen[f.q.text] = 1; out.good.push({ g: x.g, q: f.q, step: f.step.k }); } }); }); return out;
  }
  function goodCount(g, id) { return g.reviews.filter(function (r) { return r.good.indexOf(id) >= 0; }).length; }

  /* --------------------------------------------------------- 목록·홈 고르기 */
  function sorted(db) { return db.guides.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a.createdAt < b.createdAt ? 1 : -1; }); }
  /* 홈에 크게 보일 교안: 오늘부터 가장 가까운 것, 없으면 지난 일주일 안에서 아직 돌아보지 않은 것 */
  function current(db) { var t = todayISO(), L = sorted(db), up = L.filter(function (g) { return g.date >= t && !g.reviews.length; }), late = L.filter(function (g) { return g.date < t && !g.reviews.length && daysTo(g.date) >= -7; }); return up[up.length - 1] || late[0] || null; }
  function search(db, q) { q = line(q, 60).replace(/\s+/g, ''); return sorted(db).filter(function (g) { return !q || (g.title + g.ref + g.series + g.occasion + g.preacher + g.steps.map(function (s) { return s.qs.map(function (x) { return x.text; }).join(''); }).join('')).replace(/\s+/g, '').indexOf(q) >= 0; }); }
  function copyGuide(g, date) { var c = guide(JSON.parse(JSON.stringify(g))); c.id = uid('g'); c.src = ''; c.rev = ''; c.by = ''; c.reviews = []; c.sample = false; c.sermonRef = ''; c.date = date || c.date; c.createdAt = c.updatedAt = nowIso(); c.steps.forEach(function (s) { s.qs.forEach(function (q) { q.id = uid('q'); }); }); return c; }

  /* ---------------------------------------------------------------- 모임 */
  /* 한 장씩 넘길 카드 묶음 */
  function deck(g) {
    var D = [], q = function (k) { var L = onQs(stepIn(g, k)); L.forEach(function (x, i) { D.push({ t: 'q', step: k, q: x, i: i + 1, n: L.length }); }); };
    if (g.open) D.push({ t: 'text', step: 'open', name: '여는 기도', text: g.open }); q('open');
    if (g.ref || g.summary || g.core) D.push({ t: 'word', step: 'word' }); q('word'); q('life'); q('pray');
    if (g.acts.length || g.prays.length) D.push({ t: 'list', step: 'pray' }); if (g.close) D.push({ t: 'text', step: 'pray', name: '닫는 기도', text: g.close }); D.push({ t: 'end', step: 'pray' }); return D;
  }
  function startLive(db, gid) { db.live = { gid: gid, i: 0, ms: { open: 0, word: 0, life: 0, pray: 0 }, good: [], at: nowIso(), last: now().getTime(), paused: false }; return db.live; }
  /* 지난 시간을 지금 단계에 더함. 세 시간 넘게 비었으면 잊고 둔 것으로 보고 더하지 않음 */
  function tick(L, step) { var t = now().getTime(); if (!L.paused && L.last && t > L.last && t - L.last < 3 * 36e5) L.ms[step] += t - L.last; L.last = t; }
  function liveSum(L) { return STEPS.reduce(function (n, s) { return n + L.ms[s.k]; }, 0); }
  function clock(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + pad(s % 60); }

  Object.assign(MG, { STEPS: STEPS, TAGS: TAGS, TAG_HELP: TAG_HELP, TARGETS: TARGETS, SILENCE: SILENCE, TALKATIVE: TALKATIVE, now: now, setNow: setNow, esc: esc, has: has, isObj: isObj, arr: arr, line: line, memo: memo, lines: lines, uid: uid, cleanId: cleanId, int: int, todayISO: todayISO, nowIso: nowIso, parseISO: parseISO, isDate: isDate, isStamp: isStamp, addDays: addDays, daysTo: daysTo, fmtMD: fmtMD, fmtLong: fmtLong, fmtShort: fmtShort, whenText: whenText, byId: byId, touch: touch, stepOf: stepOf, josa: josa,
    question: question, guide: guide, review: review, word: word, item: item, bankItem: bankItem, emptyDB: emptyDB, normalize: normalize, hasData: hasData, split: split, setTarget: setTarget, total: total, stepIn: stepIn, onQs: onQs, countQs: countQs, findQ: findQ, moveQ: moveQ, checkQ: checkQ, alike: alike, usedBefore: usedBefore, ready: ready, reviewsOf: reviewsOf, learned: learned, goodCount: goodCount, sorted: sorted, current: current, search: search, copyGuide: copyGuide, deck: deck, startLive: startLive, tick: tick, liveSum: liveSum, clock: clock });
})(typeof window !== 'undefined' ? window : globalThis);
