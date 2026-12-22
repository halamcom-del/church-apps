/* =========================================================================
   찬양 콘티 2.4 — core (순수 로직: DOM 없음, Node 테스트 가능)
   스키마 v2 · 1.0 이전 · 곡 정보 계산 · 부른 이력 · 추천 · 흐름 점검 · 사용 보고
   ========================================================================= */
(function (root) {
  'use strict';
  var PC = root.PC = root.PC || {};
  var M = PC.Music;

  /* --------------------------------------------------------------- 상수 */
  var ROLES = ['인도', '싱어', '건반', '신디', '어쿠스틱 기타', '일렉 기타', '베이스', '드럼', '자막·방송', '음향'];
  var INSTRUMENTS = [
    { v: '', label: '정하지 않음' }, { v: 'vocal', label: '인도·싱어' }, { v: 'guitar', label: '기타' },
    { v: 'keys', label: '건반' }, { v: 'bass', label: '베이스' }, { v: 'drums', label: '드럼' }, { v: 'media', label: '자막·방송' }
  ];
  var SERVICES = ['주일 1부 예배', '주일 2부 예배', '주일 3부 예배', '주일 오후 예배', '수요 예배', '금요 기도회', '청년부 예배', '중고등부 예배', '새벽 예배', '특별 집회'];
  var SEASON_TAGS = {
    advent: ['대림', '기다림', '오심', '소망', '빛'],
    christmas: ['성탄', '탄생', '기쁨', '경배'],
    epiphany: ['빛', '선교', '영광', '경배'],
    lent: ['십자가', '회개', '고난', '보혈', '은혜'],
    holyweek: ['십자가', '고난', '보혈'],
    easter: ['부활', '생명', '승리', '기쁨'],
    pentecost: ['성령', '교회', '파송', '불'],
    afterpent: ['동행', '감사', '일상', '공동체'],
    creation: ['창조', '감사', '자연', '돌봄']
  };
  var AV_COLORS = ['#B9473A', '#94650A', '#3F7A4E', '#2F6FA0', '#5A4A9A', '#8A3F7A', '#2E7C7C', '#7A5A3A', '#5C6B2E', '#A0465E'];
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  /* 2.3 곡 사이 넘어가기(전환) 종류 */
  var TRANS_KINDS = [{ v: 'direct', label: '바로 연결' }, { v: 'pad', label: '패드' }, { v: 'pray', label: '기도' }, { v: 'word', label: '말씀' }];
  var TRANS_LABEL = { direct: '바로 연결', pad: '패드', pray: '기도', word: '말씀' };
  var TEMPO_JUMP = 40;   /* BPM이 이보다 크게 바뀌면 알림 */
  var DEFAULT_TEAM_MSG = '{이름}님, {날짜} {예배}에 {파트} 섬겨 주셔서 감사합니다.\n곡: {곡}\n{메모}\n콘티와 코드·가사는 아래 주소에서 볼 수 있어요.\n{주소}';

  /* --------------------------------------------------------------- utils */
  var _now = null;
  function now() { return _now ? new Date(_now.getTime()) : new Date(); }
  function setNow(d) { _now = d ? new Date(d) : null; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid(p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(now()); }
  function hhmm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function parseISO(s) {
    if (!s || typeof s !== 'string') return null;
    var p = s.slice(0, 10).split('-').map(Number);
    if (p.length < 3 || !p[0] || !p[1] || !p[2]) return null;
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function fmtDate(s) { var d = parseISO(s); return d ? d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')' : ''; }
  function fmtMD(s) { var d = parseISO(s); return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일' : ''; }
  function fmtShort(s) { var d = parseISO(s); return d ? pad(d.getMonth() + 1) + '.' + pad(d.getDate()) : '—'; }
  function addDays(iso, n) { var d = parseISO(iso); if (!d) return iso; d.setDate(d.getDate() + n); return isoOf(d); }
  function daysBetween(a, b) { var x = parseISO(a), y = parseISO(b); if (!x || !y) return 0; return Math.round((y - x) / 86400000); }
  function daysAgo(iso) { return daysBetween(iso, todayISO()); }
  function nextSundayISO(from) {
    var d = parseISO(from || todayISO());
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
    return isoOf(d);
  }
  function relDay(iso) {
    var n = daysBetween(todayISO(), iso);
    if (n === 0) return '오늘';
    if (n === 1) return '내일';
    if (n === -1) return '어제';
    if (n > 0) return n < 14 ? n + '일 뒤' : Math.round(n / 7) + '주 뒤';
    n = -n;
    if (n < 14) return n + '일 전';
    if (n < 63) return Math.round(n / 7) + '주 전';
    return Math.round(n / 30) + '달 전';
  }
  function fmtDur(sec) { if (!sec) return '—'; var m = Math.round(sec / 60); return m < 1 ? '1분 미만' : '약 ' + m + '분'; }
  function initials(name) { var s = String(name || '').trim(); return s ? s.charAt(0) : '?'; }
  function avatarColor(key) {
    var s = String(key || ''), h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return AV_COLORS[h % AV_COLORS.length];
  }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function str(v) { return v == null ? '' : String(v); }
  /* 받침에 맞는 조사: josa('노래', '은', '는') → '노래는' */
  function josa(word, withB, withoutB) {
    var w = str(word), c = w.charCodeAt(w.length - 1);
    var has = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : /[0-9LMNR]$/i.test(w) && !/[2459]$/.test(w);
    return w + (has ? withB : withoutB);
  }
  function normTitle(s) { return str(s).toLowerCase().replace(/[\s·,.!?'"()\-]/g, ''); }
  function splitTags(v) {
    var a = Array.isArray(v) ? v : str(v).split(/[,#\s]+/);
    var seen = {};
    return a.map(function (t) { return str(t).trim(); }).filter(function (t) { if (!t || seen[t]) return false; seen[t] = 1; return true; });
  }

  /* --------------------------------------------------------------- schema */
  function emptyDB() {
    return {
      app: 'praise-conti', version: 2,
      createdAt: now().toISOString(), updatedAt: now().toISOString(),
      settings: {
        team: '', church: '', theme: 'auto', fontScale: 1, seasonMode: 'creation',
        me: { name: '', instrument: '' },
        view: { chords: true, shape: false, chordMode: '', size: 1, twoCol: true },
        perSlide: 2, slideTitles: true, ccliLicense: '', lastBackupAt: '', onboarded: false,
        teamMsg: DEFAULT_TEAM_MSG
      },
      songs: [], sets: [], people: []
    };
  }
  function normalizeSong(s) {
    if (!s || typeof s !== 'object') return null;
    var links = Array.isArray(s.links) ? s.links.map(function (l) { return typeof l === 'string' ? { label: '', url: l } : { label: str(l.label), url: str(l.url) }; }).filter(function (l) { return l.url; }) : [];
    var lk = {};
    if (s.leaderKeys && typeof s.leaderKeys === 'object') Object.keys(s.leaderKeys).forEach(function (k) { if (k && M.parseKey(s.leaderKeys[k])) lk[k] = M.normKeyName(s.leaderKeys[k]); });
    return {
      id: str(s.id) || uid('song'),
      title: str(s.title).trim() || '제목 없음',
      artist: str(s.artist),
      originalKey: M.parseKey(s.originalKey || s.key) ? M.normKeyName(s.originalKey || s.key) : 'G',
      bpm: Math.max(0, Math.min(300, parseInt(s.bpm, 10) || 0)),
      time: str(s.time) || '4/4',
      form: str(s.form),
      tags: splitTags(s.tags),
      chordpro: str(s.chordpro),
      memo: str(s.memo),
      ccli: str(s.ccli), copyright: str(s.copyright),
      links: links, leaderKeys: lk,
      createdAt: s.createdAt || s.updatedAt || now().toISOString(),
      updatedAt: s.updatedAt || now().toISOString()
    };
  }
  function normalizeItem(it) {
    if (!it || typeof it !== 'object') return null;
    var capo = (it.capo === 'auto' || it.capo == null || it.capo === '') ? 'auto' : M.clamp(parseInt(it.capo, 10) || 0, 0, 11);
    return {
      id: str(it.id) || uid('it'), songId: str(it.songId),
      key: it.key && M.parseKey(it.key) ? M.normKeyName(it.key) : '',
      capo: capo, form: str(it.form), note: str(it.note), leader: str(it.leader),
      bpm: parseInt(it.bpm, 10) || 0, time: str(it.time),
      trans: normalizeTrans(it.trans),
      scroll: Math.round(M.clamp(parseFloat(it.scroll) || 0, 0, 3) * 100) / 100
    };
  }
  /* 2.3 전환: 이 곡으로 들어올 때(앞 곡 → 이 곡). { kind: ''|direct|pad|pray|word, text } */
  function normalizeTrans(t) {
    if (!t || typeof t !== 'object') return { kind: '', text: '' };
    return { kind: TRANS_LABEL[t.kind] ? t.kind : '', text: str(t.text).slice(0, 200) };
  }
  function hasTrans(it) { return !!(it && it.trans && (it.trans.kind || str(it.trans.text).trim())); }
  /* "패드 · 건반으로 잇기" (종류와 메모를 한 줄로) */
  function transText(it) {
    if (!hasTrans(it)) return '';
    return [TRANS_LABEL[it.trans.kind] || '', str(it.trans.text).trim()].filter(Boolean).join(' · ');
  }
  function normalizeSet(s) {
    if (!s || typeof s !== 'object') return null;
    return {
      id: str(s.id) || uid('set'),
      name: str(s.name) || '주일 예배',
      date: parseISO(s.date) ? str(s.date).slice(0, 10) : todayISO(),
      leader: str(s.leader), scripture: str(s.scripture), theme: str(s.theme), memo: str(s.memo),
      items: (Array.isArray(s.items) ? s.items : []).map(normalizeItem).filter(Boolean),
      team: (Array.isArray(s.team) ? s.team : []).map(function (t) { return { role: str(t.role), name: str(t.name) }; }).filter(function (t) { return t.role; }),
      received: s.received && typeof s.received === 'object' ? { from: str(s.received.from), at: str(s.received.at) } : null,
      sentAt: str(s.sentAt),
      createdAt: s.createdAt || s.updatedAt || now().toISOString(),
      updatedAt: s.updatedAt || now().toISOString()
    };
  }
  function normalizePerson(p) {
    if (!p || typeof p !== 'object' || !str(p.name).trim()) return null;
    return { id: str(p.id) || uid('pp'), name: str(p.name).trim(), roles: (Array.isArray(p.roles) ? p.roles : []).map(str).filter(Boolean), phone: str(p.phone), note: str(p.note) };
  }
  function normalize(raw) {
    var d = emptyDB();
    if (!raw || typeof raw !== 'object') return d;
    var s = raw.settings || {};
    var st = d.settings;
    ['team', 'church', 'ccliLicense', 'lastBackupAt'].forEach(function (k) { if (s[k] != null) st[k] = str(s[k]); });
    if (['auto', 'light', 'dark', 'device'].indexOf(s.theme) >= 0) st.theme = s.theme === 'dark' ? 'auto' : s.theme;
    if ([1, 1.12, 1.25, 1.4].indexOf(Number(s.fontScale)) >= 0) st.fontScale = Number(s.fontScale);
    if (['creation', 'general', 'fixed'].indexOf(s.seasonMode) >= 0) st.seasonMode = s.seasonMode;
    if (s.me) { st.me.name = str(s.me.name); st.me.instrument = str(s.me.instrument); }
    if (s.view) {
      ['chords', 'shape', 'twoCol'].forEach(function (k) { if (typeof s.view[k] === 'boolean') st.view[k] = s.view[k]; });
      if (['', 'num', 'doremi'].indexOf(s.view.chordMode) >= 0) st.view.chordMode = s.view.chordMode;
      else if (s.view.numbers === true) st.view.chordMode = 'num';   /* 2.2 이전: 숫자 켜기/끄기 */
      if ([0.85, 1, 1.2, 1.45, 1.75].indexOf(Number(s.view.size)) >= 0) st.view.size = Number(s.view.size);
    }
    if (s.perSlide) st.perSlide = M.clamp(parseInt(s.perSlide, 10) || 2, 1, 6);
    if (typeof s.slideTitles === 'boolean') st.slideTitles = s.slideTitles;
    if (typeof s.teamMsg === 'string' && s.teamMsg.trim()) st.teamMsg = s.teamMsg;
    st.onboarded = !!s.onboarded || (Array.isArray(raw.songs) && raw.songs.length > 0);
    d.songs = (Array.isArray(raw.songs) ? raw.songs : []).map(normalizeSong).filter(Boolean);
    d.sets = (Array.isArray(raw.sets) ? raw.sets : []).map(normalizeSet).filter(Boolean);
    d.people = (Array.isArray(raw.people) ? raw.people : []).map(normalizePerson).filter(Boolean);
    d.createdAt = raw.createdAt || d.createdAt;
    d.updatedAt = raw.updatedAt || d.updatedAt;
    return d;
  }

  /* --------------------------------------------------------------- 질의 */
  function setsDesc(db) { return db.sets.slice().sort(function (a, b) { return b.date.localeCompare(a.date) || String(b.updatedAt).localeCompare(String(a.updatedAt)); }); }
  function upcomingSets(db) { var t = todayISO(); return db.sets.filter(function (s) { return s.date >= t; }).sort(function (a, b) { return a.date.localeCompare(b.date); }); }
  function pastSets(db) { var t = todayISO(); return setsDesc(db).filter(function (s) { return s.date < t; }); }
  function nextSet(db) { return upcomingSets(db)[0] || null; }
  function songsSorted(db, sort) {
    var list = db.songs.slice();
    var stats = {};
    list.forEach(function (s) { stats[s.id] = songStats(db, s.id); });
    if (sort === 'recent') list.sort(function (a, b) { return (stats[b.id].last || '').localeCompare(stats[a.id].last || '') || a.title.localeCompare(b.title, 'ko'); });
    else if (sort === 'often') list.sort(function (a, b) { return stats[b.id].year - stats[a.id].year || a.title.localeCompare(b.title, 'ko'); });
    else if (sort === 'rest') list.sort(function (a, b) { return (stats[a.id].last || '0').localeCompare(stats[b.id].last || '0') || a.title.localeCompare(b.title, 'ko'); });
    else if (sort === 'new') list.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
    else list.sort(function (a, b) { return a.title.localeCompare(b.title, 'ko'); });
    return { list: list, stats: stats };
  }
  function searchSongs(list, q, tag) {
    var nq = normTitle(q);
    return list.filter(function (s) {
      if (tag && s.tags.indexOf(tag) < 0) return false;
      if (!nq) return true;
      return normTitle(s.title).indexOf(nq) >= 0 || normTitle(s.artist).indexOf(nq) >= 0 ||
        s.tags.some(function (t) { return normTitle(t).indexOf(nq) >= 0; }) || normTitle(s.chordpro.replace(/\[[^\]]*\]|\{[^}]*\}/g, '')).indexOf(nq) >= 0;
    });
  }
  function allTags(db) {
    var c = {};
    db.songs.forEach(function (s) { s.tags.forEach(function (t) { c[t] = (c[t] || 0) + 1; }); });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a] || a.localeCompare(b, 'ko'); });
  }

  /* --------------------------------------------------------------- 곡 정보 계산 */
  var MISSING = { id: '', title: '(삭제된 곡)', artist: '', originalKey: 'C', chordpro: '', bpm: 0, time: '4/4', form: '', tags: [], memo: '', ccli: '', copyright: '', links: [], leaderKeys: {} };
  function itemInfo(db, item, view) {
    view = view || {};
    var song = byId(db.songs, item.songId) || MISSING;
    var origKey = M.normKeyName(song.originalKey || 'C');
    var target = item.key ? M.normKeyName(item.key) : origKey;
    if (M.isMinorKey(origKey) !== M.isMinorKey(target)) {
      var p = M.parseKey(target);
      target = M.normKeyName(M.keyName(p.pc, M.preferFlat(target)) + (M.isMinorKey(origKey) ? 'm' : ''));
    }
    var diff = M.keyDiff(origKey, target), rdiff = M.rawDiff(origKey, target), flat = M.preferFlat(target);
    var capoNum, capoForm = null;
    if (item.capo === 'auto' || item.capo == null) { var best = M.bestCapo(target); capoNum = best.capo; capoForm = best.form; }
    else {
      capoNum = M.clamp(parseInt(item.capo, 10) || 0, 0, 11);
      if (capoNum) {
        M.capoSuggestions(target).forEach(function (s) { if (s.capo === capoNum) capoForm = s.form; });
        if (!capoForm) capoForm = M.transposeKey(target, -capoNum);
      }
    }
    var shapeKey = M.transposeKey(target, -capoNum);
    var shape = !!view.shape && capoNum > 0;
    var semis = ((rdiff - (shape ? capoNum : 0)) % 12 + 12) % 12;
    var chart = M.parseChart(song.chordpro);
    var form = item.form ? item.form : (song.form || '');
    var bpm = item.bpm || song.bpm || 0, time = item.time || song.time || '';
    var dispKey = shape ? shapeKey : target;
    return {
      song: song, origKey: origKey, target: target, shapeKey: shapeKey, dispKey: dispKey,
      diff: diff, semis: semis, flat: shape ? M.preferFlat(shapeKey) : flat, capo: capoNum, capoForm: capoForm, shape: shape,
      chart: chart, chartHas: M.chartHasContent(chart), form: form, formList: M.parseForm(form),
      bpm: bpm, time: time, seconds: M.estimateSeconds(chart, M.parseForm(form), bpm, time)
    };
  }
  function legend(info) {
    var p = ['Key ' + info.target + (info.diff ? ' (원곡 ' + info.origKey + ' ' + M.diffLabel(info.diff) + ')' : '')];
    p.push(M.capoLabel(info.capo, info.capoForm));
    if (info.bpm) p.push(info.bpm + ' BPM');
    if (info.time) p.push(info.time);
    return p.join(' · ');
  }

  /* --------------------------------------------------------------- 부른 이력 */
  function songUses(db, songId, opts) {
    opts = opts || {};
    var out = [], until = opts.until || todayISO();
    db.sets.forEach(function (s) {
      if (opts.exceptSet && s.id === opts.exceptSet) return;
      if (s.date > until) return;
      if (opts.since && s.date < opts.since) return;
      s.items.forEach(function (it) { if (it.songId === songId) out.push({ set: s, item: it, date: s.date }); });
    });
    return out.sort(function (a, b) { return b.date.localeCompare(a.date); });
  }
  function songStats(db, songId) {
    var uses = songUses(db, songId), yearAgo = addDays(todayISO(), -365);
    var keys = {};
    uses.forEach(function (u) { var k = u.item.key || (byId(db.songs, songId) || {}).originalKey; if (k) keys[k] = (keys[k] || 0) + 1; });
    return { total: uses.length, year: uses.filter(function (u) { return u.date >= yearAgo; }).length, last: uses[0] ? uses[0].date : '', keys: keys };
  }

  /* --------------------------------------------------------------- 추천 */
  function seasonKeywords(seasonKey) { return SEASON_TAGS[seasonKey] || []; }
  function suggest(db, set, seasonKey, n) {
    var inSet = {}; (set ? set.items : []).forEach(function (it) { inSet[it.songId] = 1; });
    var date = set ? set.date : todayISO();
    var words = splitTags((set ? set.theme + ' ' + set.scripture : '')).concat(seasonKeywords(seasonKey));
    var out = db.songs.filter(function (s) { return !inSet[s.id]; }).map(function (s) {
      var score = 0, why = [];
      var hit = s.tags.filter(function (t) { return words.some(function (w) { return w && (t.indexOf(w) >= 0 || w.indexOf(t) >= 0); }); });
      if (hit.length) { score += 3 * Math.min(2, hit.length); why.push('#' + hit.slice(0, 2).join(' #')); }
      var uses = songUses(db, s.id, { until: addDays(date, -1) });
      var last = uses[0] ? uses[0].date : '';
      if (!last) { score += 0.5; why.push('아직 안 부른 곡'); }
      else {
        var gap = daysBetween(last, date);
        if (gap < 21) { score -= 6; why.push(Math.max(1, Math.round(gap / 7)) + '주 전에 부름'); }
        else if (gap <= 90) { score += 2; why.push(Math.round(gap / 7) + '주 동안 안 부름'); }
        else { score += 1; why.push(Math.round(gap / 30) + '달 동안 안 부름'); }
      }
      if (uses.filter(function (u) { return u.date >= addDays(date, -182); }).length >= 6) score -= 1;
      return { song: s, score: score, why: why.join(' · ') };
    });
    out.sort(function (a, b) { return b.score - a.score || a.song.title.localeCompare(b.song.title, 'ko'); });
    return out.slice(0, n || 4);
  }

  /* --------------------------------------------------------------- 흐름 점검 */
  function flowCheck(db, set) {
    var infos = set.items.map(function (it) { return itemInfo(db, it, {}); });
    var warn = [], total = 0, seenSong = {}, newCount = 0, moves = [null];
    infos.forEach(function (inf, i) {
      var it = set.items[i], no = (i + 1) + '번';
      total += inf.seconds;
      if (!byId(db.songs, it.songId)) warn.push({ level: 'urgent', itemId: it.id, text: no + ' 곡이 라이브러리에서 지워졌습니다' });
      if (seenSong[it.songId]) warn.push({ level: 'due', itemId: it.id, text: no + ' ' + josa(inf.song.title, '이', '가') + ' 콘티에 두 번 들어 있습니다' });
      seenSong[it.songId] = 1;
      inf.isNew = !!inf.song.id && !db.sets.some(function (o) { return o.id !== set.id && o.date < set.date && o.items.some(function (x) { return x.songId === it.songId; }); });
      if (inf.isNew) { newCount++; warn.push({ level: 'new', itemId: it.id, kind: 'newsong', text: '"' + inf.song.title + '"' + josa(inf.song.title, '은', '는').slice(inf.song.title.length) + ' 이 팀이 처음 부르는 곡입니다. 리허설 때 먼저 맞춰 보세요' }); }
      if (inf.song.id && !inf.chartHas) warn.push({ level: 'new', itemId: it.id, text: no + ' "' + inf.song.title + '"에 코드·가사가 없습니다' });
      var miss = M.resolveForm(inf.chart, inf.formList).missing;
      if (miss.length && inf.chartHas) warn.push({ level: 'due', itemId: it.id, text: no + ' 송폼의 ' + miss.join(', ') + ' 섹션이 곡에 없습니다' });
      var recent = songUses(db, it.songId, { exceptSet: set.id, until: addDays(set.date, -1), since: addDays(set.date, -8) })[0];
      if (recent && inf.song.id) warn.push({ level: 'new', itemId: it.id, text: '"' + inf.song.title + '"' + josa(inf.song.title, '은', '는').slice(inf.song.title.length) + ' 지난 ' + fmtShort(recent.date) + ' ' + recent.set.name + '에서도 불렀습니다' });
      if (i > 0) {
        var prev = infos[i - 1], d = M.keyDiff(prev.target, inf.target), mv = move(prev, inf, it), noted = hasTrans(it);
        moves.push(mv);
        if (d < 0) warn.push({ level: 'new', itemId: it.id, kind: 'key', text: i + '→' + (i + 1) + '번 키가 내려갑니다 (' + prev.target + '→' + inf.target + '). 간주나 기도로 쉬어 가면 자연스럽습니다' + (mv.far ? ' · 5도권에서도 먼 키입니다' : '') });
        else if (d >= 5) warn.push({ level: 'new', itemId: it.id, kind: 'key', text: i + '→' + (i + 1) + '번 키가 크게 올라갑니다 (' + prev.target + '→' + inf.target + ', +' + d + '). 전조 간주를 준비하세요' });
        else if (mv.level === 'far' && !noted) warn.push({ level: 'new', itemId: it.id, kind: 'far', text: i + '→' + (i + 1) + '번은 멀리 떨어진 키로 넘어갑니다 (' + prev.target + '→' + inf.target + '). 연결 코드 ' + mv.connect + '나 패드로 이어 보세요' });
        if (mv.tempoJump && !noted) warn.push({ level: 'new', itemId: it.id, kind: 'tempo', text: i + '→' + (i + 1) + '번 빠르기가 크게 바뀝니다 (' + prev.bpm + '→' + inf.bpm + ' BPM). 전환 메모(패드·기도 등)를 적어 두세요' });
        if (i > 1 && infos[i - 2].target === prev.target && prev.target === inf.target) warn.push({ level: 'new', itemId: it.id, text: (i - 1) + '~' + (i + 1) + '번이 모두 ' + inf.target + ' 키입니다. 한 키가 길게 이어지면 지루해질 수 있어요' });
      }
    });
    if (newCount >= 2) warn.unshift({ level: 'due', kind: 'newsongs', text: '처음 부르는 곡이 ' + newCount + '곡입니다. 회중이 따라 부르기 쉽게 한 예배에 한 곡 정도가 좋습니다' });
    return { infos: infos, warnings: warn, seconds: total, newCount: newCount, moves: moves };
  }
  /* 2.3 곡 사이 넘어가기 정보: 키 이동·빠르기 변화·연결 코드·전환 메모 */
  function move(prev, inf, it) {
    var km = M.keyMove(prev.target, inf.target);
    var delta = prev.bpm && inf.bpm ? inf.bpm - prev.bpm : 0;
    return {
      itemId: it.id, from: prev.target, to: inf.target, semis: km.semis, fifths: km.fifths, level: km.level, far: km.far,
      bpmFrom: prev.bpm || 0, bpmTo: inf.bpm || 0, bpmDelta: delta, tempoJump: Math.abs(delta) > TEMPO_JUMP,
      connect: M.dominantOf(inf.target), trans: it.trans || { kind: '', text: '' }, note: transText(it)
    };
  }

  /* --------------------------------------------------------------- 2.1 예배 준비 · 팀 문자 */
  /* 섬기는 사람: 인도자 + 팀 자리, 같은 이름은 한 줄로 (파트를 묶음) */
  function servers(db, set) {
    var by = {}, order = [];
    function add(name, role) {
      name = str(name).trim(); if (!name) return;
      if (!by[name]) { by[name] = { name: name, roles: [], person: null }; order.push(name); }
      if (role && by[name].roles.indexOf(role) < 0) by[name].roles.push(role);
    }
    add(set.leader, '인도');
    set.team.forEach(function (t) { add(t.name, t.role); });
    return order.map(function (n) {
      var x = by[n];
      x.person = db.people.filter(function (p) { return p.name === n; })[0] || null;
      x.phone = x.person ? x.person.phone : '';
      return x;
    });
  }
  /* 준비 체크: 안 된 것 중 첫 번째가 "다음 할 일" */
  function readiness(db, set) {
    var f = flowCheck(db, set);
    var sheetIssues = f.warnings.filter(function (w) { return w.itemId && (w.level === 'urgent' || w.level === 'due' || /코드·가사가 없습니다/.test(w.text)); });
    var blanks = set.team.filter(function (t) { return !t.name.trim(); }).length;
    var checks = [
      { k: 'songs', label: '곡 정하기', ok: set.items.length > 0, done: set.items.length + '곡 · ' + fmtDur(f.seconds), todo: '아직 곡이 없습니다', act: 'add-song', btn: '곡 넣기' },
      { k: 'sheet', label: '악보·송폼 점검', ok: set.items.length > 0 && !sheetIssues.length, done: '코드·가사와 송폼이 모두 있습니다', todo: set.items.length ? sheetIssues.length + '곳을 손봐야 합니다' : '곡을 먼저 넣어 주세요', act: 'goto-warn', btn: '보기' },
      { k: 'team', label: '섬기는 사람', ok: !!set.leader && set.team.length > 0 && !blanks, done: servers(db, set).length + '명', todo: !set.leader ? '인도자를 적어 주세요' : !set.team.length ? '자리(건반·기타 등)를 추가해 주세요' : blanks + '자리가 비어 있습니다', act: set.team.length ? 'goto-team' : 'add-role', btn: set.team.length ? '채우기' : '자리 추가' },
      { k: 'word', label: '말씀·주제', ok: !!(set.scripture || set.theme), done: [set.scripture, set.theme].filter(Boolean).join(' · '), todo: '적어 두면 곡 추천이 정확해집니다', act: 'goto-word', btn: '적기' },
      { k: 'sent', label: '팀에 보내기', ok: !!(set.sentAt || set.received), done: set.received ? '받은 콘티' : '보냄 · ' + fmtShort(set.sentAt.slice(0, 10)), todo: '팀원이 미리 연습할 수 있게 보내 주세요', act: 'share-set', btn: '보내기' }
    ];
    var left = checks.filter(function (c) { return !c.ok; });
    return { checks: checks, done: checks.length - left.length, total: checks.length, next: left[0] || null, flow: f };
  }
  function teamMessage(db, set, srv, link, tpl) {
    var parts = srv.roles.length ? srv.roles.join('·') : '';
    var songs = set.items.map(function (it) { var inf = itemInfo(db, it, {}); return inf.song.title + '(' + inf.target + ')'; }).join(', ');
    var vars = { '이름': srv.name, '날짜': fmtMD(set.date), '예배': set.name, '파트': parts ? josa(parts, '으로', '로') : '', '곡': songs || '—', '메모': set.memo, '주소': link || '', '말씀': set.scripture };
    return str(tpl || db.settings.teamMsg || DEFAULT_TEAM_MSG).replace(/\{([^}]+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; })
      .split('\n').filter(function (l) { return l.trim(); }).join('\n').replace(/ {2,}/g, ' ').trim();
  }
  /* 팀원이 마지막으로 섬긴 날 (지난 예배만) */
  function lastServed(db, name) {
    var t = todayISO(), best = '';
    db.sets.forEach(function (s) {
      if (s.date > t || s.date <= best) return;
      if (s.leader === name || s.team.some(function (x) { return x.name === name; })) best = s.date;
    });
    return best;
  }

  /* --------------------------------------------------------------- 사용 보고 (CCLI) */
  function usage(db, from, to) {
    var rows = {}, t = todayISO();
    if (to > t) to = t;   /* 아직 드리지 않은 예배는 빼고 */
    db.sets.forEach(function (s) {
      if (s.date < from || s.date > to) return;
      s.items.forEach(function (it) {
        var song = byId(db.songs, it.songId); if (!song) return;
        var r = rows[song.id] || (rows[song.id] = { song: song, count: 0, dates: [] });
        r.count++; r.dates.push(s.date);
      });
    });
    return Object.keys(rows).map(function (k) { rows[k].dates.sort(); return rows[k]; })
      .sort(function (a, b) { return b.count - a.count || a.song.title.localeCompare(b.song.title, 'ko'); });
  }
  function keyStats(db, from, to) {
    var c = {};
    db.sets.forEach(function (s) {
      if (s.date < from || s.date > to) return;
      s.items.forEach(function (it) { var inf = itemInfo(db, it, {}); c[inf.target] = (c[inf.target] || 0) + 1; });
    });
    return Object.keys(c).map(function (k) { return { key: k, count: c[k] }; }).sort(function (a, b) { return b.count - a.count; });
  }

  /* --------------------------------------------------------------- 인도자별 키 기억 */
  function rememberKey(db, set, item) {
    var song = byId(db.songs, item.songId), who = (item.leader || set.leader || '').trim();
    if (!song || !who) return;
    song.leaderKeys[who] = item.key || song.originalKey;
  }
  function keyFor(db, set, song) {
    var who = (set && set.leader || '').trim();
    return who && song.leaderKeys[who] ? song.leaderKeys[who] : '';
  }

  /* --------------------------------------------------------------- 만들기 */
  function newSet(db, seed) {
    seed = seed || {};
    var last = setsDesc(db)[0];
    return normalizeSet({
      name: seed.name || (last ? last.name : '주일 2부 예배'),
      date: seed.date || nextSundayISO(),
      leader: seed.leader != null ? seed.leader : (db.settings.me.name || (last ? last.leader : '')),
      team: seed.team || (last ? last.team.map(function (t) { return { role: t.role, name: t.name }; }) : []),
      items: [], createdAt: now().toISOString(), updatedAt: now().toISOString()
    });
  }
  function duplicateSet(db, set) {
    var c = normalizeSet(JSON.parse(JSON.stringify(set)));
    c.id = uid('set'); c.received = null;
    c.date = nextSundayISO(set.date > todayISO() ? addDays(set.date, 1) : todayISO());
    c.items.forEach(function (it) { it.id = uid('it'); });
    c.createdAt = c.updatedAt = now().toISOString();
    return c;
  }

  Object.assign(PC, {
    ROLES: ROLES, INSTRUMENTS: INSTRUMENTS, SERVICES: SERVICES, SEASON_TAGS: SEASON_TAGS, WD: WD,
    now: now, setNow: setNow, esc: esc, uid: uid, pad: pad, isoOf: isoOf, todayISO: todayISO, hhmm: hhmm, parseISO: parseISO,
    fmtDate: fmtDate, fmtMD: fmtMD, fmtShort: fmtShort, addDays: addDays, daysBetween: daysBetween, daysAgo: daysAgo,
    nextSundayISO: nextSundayISO, relDay: relDay, fmtDur: fmtDur, initials: initials, avatarColor: avatarColor, byId: byId,
    normTitle: normTitle, splitTags: splitTags, josa: josa,
    emptyDB: emptyDB, normalize: normalize, normalizeSong: normalizeSong, normalizeSet: normalizeSet, normalizeItem: normalizeItem, normalizePerson: normalizePerson,
    setsDesc: setsDesc, upcomingSets: upcomingSets, pastSets: pastSets, nextSet: nextSet, songsSorted: songsSorted, searchSongs: searchSongs, allTags: allTags,
    itemInfo: itemInfo, legend: legend, songUses: songUses, songStats: songStats, seasonKeywords: seasonKeywords, suggest: suggest,
    flowCheck: flowCheck, usage: usage, TRANS_KINDS: TRANS_KINDS, TRANS_LABEL: TRANS_LABEL, TEMPO_JUMP: TEMPO_JUMP, normalizeTrans: normalizeTrans, hasTrans: hasTrans, transText: transText, DEFAULT_TEAM_MSG: DEFAULT_TEAM_MSG, servers: servers, readiness: readiness, teamMessage: teamMessage, lastServed: lastServed, keyStats: keyStats, rememberKey: rememberKey, keyFor: keyFor, newSet: newSet, duplicateSet: duplicateSet
  });
})(typeof window !== 'undefined' ? window : globalThis);
