/* =========================================================================
   설교 워크벤치 2.1 — core (순수 로직: DOM 없음, Node 테스트 가능)
   스키마 v2 · 1.0 이전 · 절 파싱 · 글자 수·설교 시간 · 말 속도 측정 · 설교 이력·지도
   ========================================================================= */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};
  var B = SB.Bible;

  /* --------------------------------------------------------------- 상수 */
  var CPM_DEFAULT = 320, CPM_MIN = 200, CPM_MAX = 450;
  var WORSHIP_TYPES = ['주일예배', '수요예배', '금요기도회', '새벽기도', '병원·요양원 예배', '소그룹 리더 교육', '연구·강의', '특별 예배'];
  /* 1.0의 교회 고유 예배 이름 → 일반 이름 (낱말로 맞춤) */
  var V1_TYPES = [[/금요/, '금요기도회'], [/병원|요양/, '병원·요양원 예배'], [/목자|리더/, '소그룹 리더 교육'], [/학술|하가다|연구/, '연구·강의']];
  function v1Type(x) {
    x = str(x);
    if (WORSHIP_TYPES.indexOf(x) >= 0) return x;
    for (var i = 0; i < V1_TYPES.length; i++) if (V1_TYPES[i][0].test(x)) return V1_TYPES[i][1];
    return x;
  }
  var TRADITION_TYPES = ['미드라시', '탄나임 전승', '탈무드', '타르굼', 'LXX(70인역)', '요세푸스', '교부·초기교회', '종교개혁자', '현대 주석', '기타'];
  var STATUS = [
    { v: 'idea', label: '구상', hint: '본문과 제목만' },
    { v: 'study', label: '연구', hint: '본문·원어·전승을 살피는 중' },
    { v: 'draft', label: '원고', hint: '원고를 쓰는 중' },
    { v: 'ready', label: '준비됨', hint: '강단에 설 준비 완료' },
    { v: 'preached', label: '전함', hint: '설교를 마침' }
  ];
  var WORD_PALETTE = [
    ['he', 'חֶסֶד', 'chesed', 'H2617', '인자, 언약적 사랑'], ['he', 'בְּרִית', 'berit', 'H1285', '언약'], ['he', 'שָׁלוֹם', 'shalom', 'H7965', '평화, 온전함'],
    ['he', 'רוּחַ', 'ruach', 'H7307', '영, 바람, 숨'], ['he', 'דָּבָר', 'davar', 'H1697', '말씀, 일'], ['he', 'אֱמוּנָה', 'emunah', 'H530', '신실함, 믿음'],
    ['he', 'עֲקֵדָה', 'aqedah', 'H6123 (עקד)', '결박 — 아케다'], ['he', 'יִרְאָה', "yir'ah", 'H3374', '경외'], ['he', 'אַהֲבָה', 'ahavah', 'H160', '사랑'],
    ['he', 'צֶדֶק', 'tsedeq', 'H6664', '의, 정의'], ['he', 'תּוֹרָה', 'torah', 'H8451', '가르침, 율법'], ['he', 'נֶפֶשׁ', 'nephesh', 'H5315', '생명, 목숨, 자아'],
    ['he', 'כָּבוֹד', 'kavod', 'H3519', '영광, 무게'], ['he', 'רָאָה', "ra'ah", 'H7200', '보다, 돌보다'], ['he', 'מוֹרִיָּה', 'Moriyah', 'H4179', '모리아'],
    ['he', 'רֹעֶה', "ro'eh", 'H7462', '목자, 기르는 이'], ['he', 'צַלְמָוֶת', 'tsalmavet', 'H6757', '짙은 어둠, 죽음의 그늘'], ['he', 'שׁוּב', 'shuv', 'H7725', '돌아오다, 회복하다'],
    ['grc', 'ἀγάπη', 'agapē', 'G26', '사랑'], ['grc', 'λόγος', 'logos', 'G3056', '말씀, 이치'], ['grc', 'πίστις', 'pistis', 'G4102', '믿음, 신실함'],
    ['grc', 'χάρις', 'charis', 'G5485', '은혜'], ['grc', 'εἰρήνη', 'eirēnē', 'G1515', '평화'], ['grc', 'πνεῦμα', 'pneuma', 'G4151', '영, 바람'],
    ['grc', 'σάρξ', 'sarx', 'G4561', '육신, 살'], ['grc', 'ἐκκλησία', 'ekklēsia', 'G1577', '교회, 모임'], ['grc', 'ἀλήθεια', 'alētheia', 'G225', '진리'],
    ['grc', 'ἐλπίς', 'elpis', 'G1680', '소망'], ['grc', 'δικαιοσύνη', 'dikaiosynē', 'G1343', '의'], ['grc', 'διαθήκη', 'diathēkē', 'G1242', '언약'],
    ['grc', 'ἀνάστασις', 'anastasis', 'G386', '부활'], ['grc', 'σκιά', 'skia', 'G4639', '그늘, 그림자'], ['grc', 'ποιμήν', 'poimēn', 'G4166', '목자'],
    ['grc', 'θάνατος', 'thanatos', 'G2288', '죽음'], ['grc', 'μονογενής', 'monogenēs', 'G3439', '독생자, 유일한'], ['grc', 'μετάνοια', 'metanoia', 'G3341', '회개, 생각을 돌이킴'],
    ['grc', 'κοινωνία', 'koinōnia', 'G2842', '교제, 나눔'], ['grc', 'σπλαγχνίζομαι', 'splanchnizomai', 'G4697', '불쌍히 여기다(창자가 끊어지는)']
  ].map(function (w) { return { lang: w[0], original: w[1], translit: w[2], strong: w[3], meaning: w[4] }; });
  /* 말 속도 재기용 글 (직접 쓴 글 — 저작권 없음) */
  var CALIBRATION = [
    '오늘도 우리는 말씀 앞에 조용히 마음을 모읍니다',
    '바쁜 하루 속에서도 하나님은 우리의 걸음을 기억하십니다',
    '작은 일에 감사하는 사람은 큰 은혜를 알아보는 눈을 얻습니다',
    '두려움이 밀려올 때 우리는 혼자가 아니라는 사실을 다시 붙듭니다',
    '말씀은 오래된 책 속의 글자가 아니라 지금 우리를 부르시는 음성입니다',
    '그 음성을 따라 한 걸음을 내딛을 때 길은 조금씩 밝아집니다',
    '오늘 우리가 받은 은혜를 이웃과 나누며 한 주를 살아가기를 바랍니다',
    '주님의 평안이 우리 가정과 일터와 교회 위에 머물기를 기도합니다'
  ];
  var AV_COLORS = ['#B9473A', '#B07A12', '#3F7A4E', '#2F6FA0', '#5A4A9A', '#8A3F7A', '#2E7C7C', '#7A5A3A'];
  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  /* --------------------------------------------------------------- utils */
  var _now = null;
  function now() { return _now ? new Date(_now.getTime()) : new Date(); }
  function setNow(d) { _now = d ? new Date(d) : null; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var seq = 0;
  function uid(p) { seq++; return (p || 'id') + '_' + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 6); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(now()); }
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
  function nextSundayISO(from) { var d = parseISO(from || todayISO()); d.setDate(d.getDate() + ((7 - d.getDay()) % 7)); return isoOf(d); }
  function relDay(iso) {
    var n = daysBetween(todayISO(), iso);
    if (n === 0) return '오늘';
    if (n === 1) return '내일';
    if (n === -1) return '어제';
    if (n > 0) return n < 14 ? n + '일 뒤' : Math.round(n / 7) + '주 뒤';
    n = -n;
    if (n < 14) return n + '일 전';
    if (n < 63) return Math.round(n / 7) + '주 전';
    if (n < 700) return Math.round(n / 30) + '달 전';
    return Math.round(n / 365) + '년 전';
  }
  function dday(iso) { var n = daysBetween(todayISO(), iso); return n === 0 ? '오늘' : n > 0 ? 'D-' + n : relDay(iso); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function str(v) { return v == null ? '' : String(v); }
  function fmtNum(n) { return String(Number(n) || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function splitTags(v) {
    var a = Array.isArray(v) ? v : str(v).split(/[,#]+/);
    var seen = {};
    return a.map(function (t) { return str(t).trim(); }).filter(function (t) { if (!t || seen[t]) return false; seen[t] = 1; return true; });
  }
  function avatarColor(key) { var s = String(key || ''), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return AV_COLORS[h % AV_COLORS.length]; }
  function isHebrew(s) { return /[\u0590-\u05FF]/.test(s || ''); }
  function isGreek(s) { return /[\u0370-\u03FF\u1F00-\u1FFF]/.test(s || ''); }

  /* --------------------------------------------------------------- 글자 수 · 시간 */
  function countChars(text) {
    var t = str(text), without = t.replace(/\s/g, '').length;
    return { withSpaces: t.replace(/\s+/g, ' ').trim().length, withoutSpaces: without };
  }
  function clampCpm(v) { v = Math.round(Number(v)); if (!isFinite(v)) return CPM_DEFAULT; return Math.max(CPM_MIN, Math.min(CPM_MAX, v)); }
  function formatDuration(sec) { sec = Math.max(0, Math.round(Number(sec) || 0)); var m = Math.floor(sec / 60), s = sec % 60; return m === 0 ? s + '초' : m + '분 ' + (s < 10 ? '0' : '') + s + '초'; }
  function formatClock(sec) { var neg = sec < 0; sec = Math.abs(Math.round(Number(sec) || 0)); var m = Math.floor(sec / 60), s = sec % 60; return (neg ? '-' : '') + pad(m) + ':' + pad(s); }
  /* 설교 원고 통계: 섹션별 글자·초, 목표 대비 */
  function sermonStats(p, cpm) {
    var rate = Number(cpm) > 0 ? Number(cpm) : CPM_DEFAULT, s = p.sermon, sections = [];
    function add(key, label, text, kind) {
      var c = countChars(text);
      sections.push({ key: key, label: label, kind: kind, chars: c, seconds: Math.round(c.withoutSpaces / rate * 60) });
    }
    add('intro', '서론', s.intro, 'intro');
    s.points.forEach(function (pt, i) { add('point:' + pt.id, '대지 ' + (i + 1), [pt.title, pt.text].filter(Boolean).join('\n'), 'point'); });
    add('illustrations', '예화·적용', s.illustrations, 'illustrations');
    add('conclusion', '결론', s.conclusion, 'conclusion');
    var total = { withSpaces: 0, withoutSpaces: 0, seconds: 0 };
    sections.forEach(function (x) { total.withSpaces += x.chars.withSpaces; total.withoutSpaces += x.chars.withoutSpaces; total.seconds += x.seconds; });
    var target = (p.targetMinutes || 0) * 60;
    return {
      cpm: rate, sections: sections, total: total, target: target,
      over: target ? total.seconds - target : 0,
      ratio: target ? total.seconds / target : 0,
      totalText: formatDuration(total.seconds),
      /* 목표 시간까지 더 써야 할(또는 줄일) 글자 수 */
      charsToTarget: target ? Math.round((target - total.seconds) / 60 * rate) : 0
    };
  }
  /* 목표 시간 배분 권장: 서론 10% · 대지 합 70% · 예화 10% · 결론 10% */
  function targetPlan(p) {
    var t = (p.targetMinutes || 0) * 60, n = Math.max(1, p.sermon.points.length);
    if (!t) return {};
    var plan = { intro: t * 0.1, illustrations: t * 0.1, conclusion: t * 0.1 };
    p.sermon.points.forEach(function (pt) { plan['point:' + pt.id] = t * 0.7 / n; });
    return plan;
  }
  function calibrationResult(lastIndex, seconds) {
    if (lastIndex == null || lastIndex < 0 || !(seconds > 0)) return null;
    var chars = countChars(CALIBRATION.slice(0, lastIndex + 1).join(' ')).withoutSpaces;
    var cpm = Math.round(chars / (seconds / 60));
    return { chars: chars, seconds: seconds, cpm: cpm, cpmClamped: clampCpm(cpm) };
  }

  /* --------------------------------------------------------------- 절 파싱 */
  function parseVerses(text) {
    var raw = str(text).replace(/\r\n?/g, '\n');
    if (!raw.trim()) return [];
    var lines = raw.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var lineRe = /^(\d{1,3})(?:\s*[.)절]\s*|\s+)([\s\S]+)$/;
    if (lines.length > 1 && lines.some(function (l) { return lineRe.test(l); })) {
      var out = [], cur = null;
      lines.forEach(function (l) {
        var m = l.match(lineRe);
        if (m) { cur = { num: parseInt(m[1], 10), text: m[2].trim() }; out.push(cur); }
        else if (cur) cur.text = (cur.text + ' ' + l).trim();
        else { cur = { num: null, text: l }; out.push(cur); }
      });
      return out;
    }
    var joined = lines.join(' '), re = /(^|\s)(\d{1,3})[.)]?\s+/g, m2, marks = [];
    while ((m2 = re.exec(joined))) marks.push({ idx: m2.index + m2[1].length, num: parseInt(m2[2], 10), end: re.lastIndex });
    var run = [];
    marks.forEach(function (mk) { if (!run.length || mk.num === run[run.length - 1].num + 1) { if (run.length || mk.num >= 1) run.push(mk); } });
    if (run.length >= 2) {
      return run.map(function (r, j) { return { num: r.num, text: joined.slice(r.end, j + 1 < run.length ? run[j + 1].idx : joined.length).trim() }; });
    }
    if (lines.length === 1 && lineRe.test(lines[0])) { var one = lines[0].match(lineRe); return [{ num: parseInt(one[1], 10), text: one[2].trim() }]; }
    return [{ num: null, text: joined.trim() }];
  }

  /* --------------------------------------------------------------- 스키마 */
  function emptyDB() {
    return {
      app: 'sermon-workbench', version: 2, createdAt: now().toISOString(), updatedAt: now().toISOString(),
      settings: {
        preacher: '', church: '', theme: 'auto', fontScale: 1, seasonMode: 'creation', cpm: CPM_DEFAULT, targetMinutes: 25,
        pulpit: { size: 1.3, theme: 'light' }, lastBackupAt: '', onboarded: false, lastProjectId: ''
      },
      projects: []
    };
  }
  function word(w) { w = w || {}; return { id: str(w.id) || uid('w'), original: str(w.original), translit: str(w.translit), strong: str(w.strong), grammar: str(w.grammar), meaning: str(w.meaning), note: str(w.note), verse: str(w.verse) }; }
  function tradition(h) { h = h || {}; return { id: str(h.id) || uid('h'), type: str(h.type) || '미드라시', source: str(h.source), content: str(h.content), insight: str(h.insight) }; }
  function crossRef(r) { r = r || {}; return { id: str(r.id) || uid('r'), ref: str(r.ref), note: str(r.note) }; }
  function point(pt) { pt = pt || {}; return { id: str(pt.id) || uid('pt'), title: str(pt.title), text: str(pt.text), note: str(pt.note) }; }
  function question(q) {
    if (typeof q === 'string') q = { q: q };
    q = q || {};
    return { id: str(q.id) || uid('q'), q: str(q.q), answer: str(q.answer), done: !!q.done };
  }
  function questionsFrom(v) {
    if (Array.isArray(v)) return v.map(question).filter(function (q) { return q.q || q.answer; });
    return str(v).split('\n').map(function (l) { return l.replace(/^\s*(\d+[.)]|[-•·])\s*/, '').trim(); }).filter(Boolean).map(function (l) { return question({ q: l }); });
  }
  function normalizeProject(raw) {
    raw = raw || {};
    var ps = raw.passage || {}, sm = raw.sermon || {}, t = now().toISOString();
    var types = Array.isArray(raw.worshipTypes) ? raw.worshipTypes : raw.worshipTypes ? [raw.worshipTypes] : ['주일예배'];
    types = types.map(v1Type).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    var date = parseISO(str(raw.date)) ? str(raw.date).slice(0, 10) : todayISO();
    var status = STATUS.some(function (s) { return s.v === raw.status; }) ? raw.status : null;
    var p = {
      id: str(raw.id) || uid('p'),
      title: raw.title != null ? str(raw.title) : '', scripture: str(raw.scripture), date: date,
      worshipTypes: types.length ? types : ['주일예배'], preacher: str(raw.preacher), series: str(raw.series), tags: splitTags(raw.tags),
      targetMinutes: Math.max(0, Math.min(90, parseInt(raw.targetMinutes, 10) || 0)),
      status: status || 'idea', bigIdea: str(raw.bigIdea),
      createdAt: str(raw.createdAt) || t, updatedAt: str(raw.updatedAt) || t,
      passage: { translation: ps.translation != null ? str(ps.translation) : '', text: str(ps.text), structure: str(ps.structure), questions: questionsFrom(ps.questions) },
      words: (Array.isArray(raw.words) ? raw.words : []).map(word),
      haggadah: (Array.isArray(raw.haggadah) ? raw.haggadah : []).map(tradition),
      crossRefs: (Array.isArray(raw.crossRefs) ? raw.crossRefs : []).map(crossRef),
      sermon: {
        intro: str(sm.intro), illustrations: str(sm.illustrations), conclusion: str(sm.conclusion),
        points: Array.isArray(sm.points) ? sm.points.map(point) : [point(), point(), point()]
      },
      share: { questions: str(raw.share && raw.share.questions), memo: str(raw.share && raw.share.memo) },
      after: { minutes: parseInt(raw.after && raw.after.minutes, 10) || 0, reflection: str(raw.after && raw.after.reflection), place: str(raw.after && raw.after.place) },
      received: raw.received && raw.received.from != null ? { from: str(raw.received.from), at: str(raw.received.at) } : null,
      planRef: str(raw.planRef)
    };
    if (!status) p.status = guessStatus(p);
    return p;
  }
  function guessStatus(p) {
    var st = countChars([p.sermon.intro, p.sermon.conclusion].concat(p.sermon.points.map(function (x) { return x.text; })).join(' ')).withoutSpaces;
    if (p.date < todayISO() && st > 500) return 'preached';
    if (st > 1500) return 'ready';
    if (st > 0) return 'draft';
    if (p.passage.text || p.words.length) return 'study';
    return 'idea';
  }
  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var d = emptyDB(), s = raw.settings || {}, st = d.settings;
    ['preacher', 'church', 'lastBackupAt', 'lastProjectId'].forEach(function (k) { if (s[k] != null) st[k] = str(s[k]); });
    if (['auto', 'light', 'dark'].indexOf(s.theme) >= 0) st.theme = s.theme;
    if (s.theme === 'sepia') st.pulpit.theme = 'sepia';
    if ([1, 1.12, 1.25, 1.4].indexOf(Number(s.fontScale)) >= 0) st.fontScale = Number(s.fontScale);
    if (['creation', 'general', 'fixed'].indexOf(s.seasonMode) >= 0) st.seasonMode = s.seasonMode;
    if (s.cpm != null) st.cpm = clampCpm(s.cpm);
    if (s.targetMinutes != null) st.targetMinutes = Math.max(5, Math.min(90, parseInt(s.targetMinutes, 10) || 25));
    if (s.pulpit) {
      if (Number(s.pulpit.size) >= 0.8 && Number(s.pulpit.size) <= 2.4) st.pulpit.size = Number(s.pulpit.size);
      if (['light', 'sepia', 'dark'].indexOf(s.pulpit.theme) >= 0) st.pulpit.theme = s.pulpit.theme;
    }
    st.onboarded = !!s.onboarded || (raw.version === 1 && Array.isArray(raw.projects));
    d.projects = (Array.isArray(raw.projects) ? raw.projects : []).map(normalizeProject);
    d.projects.forEach(function (p) { if (!p.targetMinutes) p.targetMinutes = st.targetMinutes; });
    if (raw.createdAt) d.createdAt = str(raw.createdAt);
    return d;
  }

  /* --------------------------------------------------------------- 질의 */
  function refOf(p) { return B.parseRef(p.scripture); }
  function byDateDesc(a, b) { return b.date.localeCompare(a.date) || String(b.updatedAt).localeCompare(String(a.updatedAt)); }
  function upcoming(db) { var t = todayISO(); return db.projects.filter(function (p) { return p.date >= t && p.status !== 'preached'; }).sort(function (a, b) { return a.date.localeCompare(b.date); }); }
  function past(db) { var t = todayISO(); return db.projects.filter(function (p) { return p.date < t || p.status === 'preached'; }).sort(byDateDesc); }
  function nextSermon(db) { return upcoming(db)[0] || null; }
  function searchText(p) {
    return [p.title, p.scripture, p.series, p.preacher, p.bigIdea, p.tags.join(' '), p.worshipTypes.join(' '), p.passage.text, p.passage.structure,
      p.words.map(function (w) { return [w.original, w.translit, w.strong, w.meaning, w.note].join(' '); }).join(' '),
      p.haggadah.map(function (h) { return [h.type, h.source, h.content, h.insight].join(' '); }).join(' '),
      p.crossRefs.map(function (r) { return r.ref + ' ' + r.note; }).join(' '),
      p.sermon.intro, p.sermon.points.map(function (x) { return x.title + ' ' + x.text; }).join(' '), p.sermon.illustrations, p.sermon.conclusion].join(' ').toLowerCase();
  }
  function filterProjects(list, o) {
    o = o || {};
    var toks = str(o.q).toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter(function (p) {
      if (o.type && p.worshipTypes.indexOf(o.type) < 0) return false;
      if (o.status && p.status !== o.status) return false;
      if (o.series && p.series !== o.series) return false;
      if (!toks.length) return true;
      var t = searchText(p);
      return toks.every(function (k) { return t.indexOf(k) >= 0; });
    });
  }
  function allSeries(db) { var m = {}; db.projects.forEach(function (p) { if (p.series) m[p.series] = (m[p.series] || 0) + 1; }); return Object.keys(m).sort(function (a, b) { return a.localeCompare(b, 'ko'); }); }
  function allTypes(db) {
    var m = {}; WORSHIP_TYPES.forEach(function (t) { m[t] = 1; });
    db.projects.forEach(function (p) { p.worshipTypes.forEach(function (t) { m[t] = 1; }); });
    return Object.keys(m);
  }
  /* 같은 본문을 전에 설교했나 */
  function sameText(db, p) {
    var r = refOf(p); if (!r) return [];
    return db.projects.filter(function (x) { return x.id !== p.id && B.overlaps(r, refOf(x)); }).sort(byDateDesc);
  }
  /* 66권 지도: 권별 설교 수 */
  function coverage(db, from, to) {
    var counts = {};
    db.projects.forEach(function (p) {
      if (from && p.date < from) return;
      if (to && p.date > to) return;
      var r = refOf(p); if (r) counts[r.book.n] = (counts[r.book.n] || 0) + 1;
    });
    var ot = 0, nt = 0;
    Object.keys(counts).forEach(function (n) { if (Number(n) >= 40) nt += counts[n]; else ot += counts[n]; });
    return { counts: counts, books: Object.keys(counts).length, ot: ot, nt: nt };
  }
  function yearStats(db, year) {
    var list = db.projects.filter(function (p) { return p.date.slice(0, 4) === String(year) && (p.status === 'preached' || p.date < todayISO()); });
    var byType = {}, months = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], mins = [];
    list.forEach(function (p) {
      p.worshipTypes.forEach(function (t) { byType[t] = (byType[t] || 0) + 1; });
      months[Number(p.date.slice(5, 7)) - 1]++;
      if (p.after.minutes) mins.push(p.after.minutes);
    });
    return { count: list.length, byType: byType, months: months, avgMinutes: mins.length ? Math.round(mins.reduce(function (a, b) { return a + b; }, 0) / mins.length) : 0 };
  }
  /* 다음 할 일(단계별 안내) */
  function nextStepInfo(p, cpm) {
    function r(text, step) { return { text: text, step: step }; }
    if (p.status === 'preached') return p.after.reflection ? r('전한 설교입니다. 다시 쓰려면 복제하세요', 'info') : r('설교를 마쳤다면 돌아보기 한 줄을 남겨 두세요', 'share');
    if (!p.scripture) return r('본문을 정하세요', 'info');
    if (!p.passage.text) return r('성경 본문을 붙여 넣으세요', 'text');
    if (!p.passage.structure && !p.passage.questions.length) return r('본문 구조와 주해 질문을 적어 보세요', 'text');
    if (!p.bigIdea) return r('설교의 핵심을 한 문장으로 적어 보세요', 'info');
    var st = sermonStats(p, cpm);
    if (!st.total.withoutSpaces) return r('서론부터 원고를 써 보세요', 'write');
    if (st.target && st.ratio < 0.8) return r('목표까지 약 ' + fmtNum(st.charsToTarget) + '자 더 (' + formatDuration(st.target - st.total.seconds) + ')', 'write');
    if (st.target && st.ratio > 1.15) return r('목표보다 ' + formatDuration(st.over) + ' 깁니다. 줄일 곳을 찾아보세요', 'write');
    if (!p.share.questions) return r('목장 나눔 질문을 만들어 두세요', 'share');
    return r('강단 모드로 소리 내어 한 번 읽어 보세요', 'pulpit');
  }
  function nextStep(p, cpm) { return nextStepInfo(p, cpm).text; }

  /* --------------------------------------------------------------- 2.1 원고 다듬기 */
  var HABIT_WORDS = ['정말', '진짜', '너무', '사실', '그런데', '그래서', '그리고', '아주', '굉장히', '바로', '결국', '한번', '과연', '특히', '참으로'];
  var LONG_SENTENCE = 80;
  function manuscriptParts(p) {
    var s = p.sermon, out = [{ key: 'intro', label: '서론', text: s.intro }];
    s.points.forEach(function (pt, i) { out.push({ key: 'point:' + pt.id, label: '대지 ' + (i + 1), text: pt.text, id: pt.id }); });
    out.push({ key: 'illustrations', label: '예화·적용', text: s.illustrations });
    out.push({ key: 'conclusion', label: '결론', text: s.conclusion });
    return out;
  }
  function sentencesOf(text) {
    return str(text).split(/\n+/).reduce(function (all, line) {
      var cur = '';
      for (var i = 0; i < line.length; i++) {
        cur += line[i];
        if (/[.?!]/.test(line[i]) && (i === line.length - 1 || /[\s"'”’)]/.test(line[i + 1]))) {
          while (i + 1 < line.length && /["'”’)]/.test(line[i + 1])) cur += line[++i];
          all.push(cur.trim()); cur = '';
        }
      }
      if (cur.trim()) all.push(cur.trim());
      return all;
    }, []).filter(Boolean);
  }
  function habitCount(text, w) {
    var re = new RegExp('(^|[\\s"\'“‘(])' + w + '(?=[\\s,.!?…]|$)', 'g'), m = str(text).match(re);
    return m ? m.length : 0;
  }
  function bigrams(t) {
    var x = str(t).replace(/[\s.,!?"'“”‘’()…·\-]/g, ''), set = {};
    for (var i = 0; i < x.length - 1; i++) set[x.substr(i, 2)] = 1;
    return set;
  }
  function similarity(a, b) {
    var A = bigrams(a), Bk = bigrams(b), inter = 0, na = 0, nb = 0, k;
    for (k in A) { na++; if (Bk[k]) inter++; }
    for (k in Bk) nb++;
    return na && nb ? inter / (na + nb - inter) : 0;
  }
  /* 예화가 다른 설교(받은 설교 제외)와 겹치는지: 문단 단위 글자 짝 비교 */
  function illustrationRepeats(db, p) {
    function paras(q) {
      return [q.sermon.illustrations, q.sermon.intro, q.sermon.conclusion].join('\n').split(/\n+/)
        .filter(function (x) { return countChars(x).withoutSpaces >= 30; });
    }
    var mine = paras(p), out = [], seen = {};
    if (!mine.length) return out;
    db.projects.forEach(function (o) {
      if (o.id === p.id || o.received || seen[o.id]) return;
      var theirs = paras(o);
      mine.some(function (a) {
        return theirs.some(function (b) {
          var sim = similarity(a, b);
          if (sim >= 0.45) { seen[o.id] = 1; out.push({ project: o, mine: a, theirs: b, sim: sim }); return true; }
          return false;
        });
      });
    });
    return out.sort(function (a, b) { return b.project.date.localeCompare(a.project.date); });
  }
  function reviewManuscript(db, p) {
    var parts = manuscriptParts(p), items = [], all = [], whole = '';
    parts.forEach(function (x) {
      whole += '\n' + str(x.text);
      sentencesOf(x.text).forEach(function (t) { all.push({ part: x, text: t, len: countChars(t).withoutSpaces }); });
    });
    var total = countChars(whole).withoutSpaces;
    var long = all.filter(function (x) { return x.len > LONG_SENTENCE; }).sort(function (a, b) { return b.len - a.len; });
    if (long.length) items.push({ kind: 'long', level: long.length >= 3 ? 'warn' : 'info', text: '긴 문장 ' + long.length + '개 (' + LONG_SENTENCE + '자 넘음). 귀로 듣는 말은 짧을수록 잘 들립니다',
      list: long.slice(0, 3).map(function (x) { return { label: x.part.label, key: x.part.key, snippet: x.text.slice(0, 28) + (x.text.length > 28 ? '…' : ''), len: x.len }; }) });
    var limit = Math.max(4, Math.round(total / 700));
    var habits = HABIT_WORDS.map(function (w) { return { word: w, count: habitCount(whole, w) }; }).filter(function (h) { return h.count >= limit; })
      .sort(function (a, b) { return b.count - a.count; });
    if (habits.length) items.push({ kind: 'habit', level: 'info', text: '자주 쓴 말: ' + habits.slice(0, 4).map(function (h) { return '"' + h.word + '" ' + h.count + '번'; }).join(', '), words: habits });
    var pts = p.sermon.points.map(function (pt, i) { return { i: i, n: countChars(pt.text).withoutSpaces }; }).filter(function (x) { return x.n > 0; });
    if (pts.length >= 2) {
      var avg = pts.reduce(function (a, x) { return a + x.n; }, 0) / pts.length;
      if (avg >= 120) pts.forEach(function (x) {
        if (x.n < avg * 0.45) items.push({ kind: 'balance', level: 'info', text: '대지 ' + (x.i + 1) + '이(가) 다른 대지보다 많이 짧습니다 (' + x.n + '자, 평균 ' + Math.round(avg) + '자)' });
        else if (x.n > avg * 1.8) items.push({ kind: 'balance', level: 'info', text: '대지 ' + (x.i + 1) + '에 원고가 몰려 있습니다 (' + x.n + '자, 평균 ' + Math.round(avg) + '자)' });
      });
    }
    var bodyChars = pts.reduce(function (a, x) { return a + x.n; }, 0);
    if (bodyChars >= 300 && !str(p.sermon.conclusion).trim()) items.push({ kind: 'conclusion', level: 'warn', text: '결론이 비어 있습니다. 회중이 들고 갈 한 문장을 적어 두세요' });
    illustrationRepeats(db, p).forEach(function (r) {
      items.push({ kind: 'repeat', level: 'warn', projectId: r.project.id, text: fmtShort(r.project.date) + ' "' + (r.project.title || r.project.scripture) + '"에서 쓴 이야기와 겹칩니다: ' + r.mine.slice(0, 24) + '…' });
    });
    return { items: items, sentences: all.length, avgLen: all.length ? Math.round(all.reduce(function (a, x) { return a + x.len; }, 0) / all.length) : 0, longCount: long.length, total: total };
  }

  /* --------------------------------------------------------------- 2.1 돌아보기 · 시간 습관 */
  /* 최근 3주 안에 전한 설교 중 돌아보기가 비어 있는 가장 최근 것 */
  function reflectionDue(db) {
    var t = todayISO();
    return db.projects.filter(function (p) {
      return !p.received && p.date < t && daysBetween(p.date, t) <= 21 && (p.sermon.points.length || p.status === 'preached') && !p.after.reflection && !p.after.minutes;
    }).sort(byDateDesc)[0] || null;
  }
  /* 실제 걸린 시간과 목표 시간 차이 (분, 평균) */
  function timeHabit(db) {
    var rows = db.projects.filter(function (p) { return p.after.minutes && p.targetMinutes; }).sort(byDateDesc).slice(0, 12);
    if (!rows.length) return { count: 0, avgDiff: 0, rows: [] };
    var diff = rows.reduce(function (a, p) { return a + (p.after.minutes - p.targetMinutes); }, 0) / rows.length;
    return { count: rows.length, avgDiff: Math.round(diff * 10) / 10, rows: rows };
  }
  function moveItem(arr, i, dir) { var j = i + dir; if (i < 0 || j < 0 || j >= arr.length) return false; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; return true; }
  function duplicateProject(p) {
    var c = normalizeProject(JSON.parse(JSON.stringify(p)));
    c.id = uid('p'); c.title = (p.title || '제목 없음') + ' (복사본)'; c.status = 'idea'; c.received = null;
    c.after = { minutes: 0, reflection: '', place: '' };
    c.date = nextSundayISO(addDays(todayISO(), 1));
    ['words', 'haggadah', 'crossRefs'].forEach(function (k) { c[k].forEach(function (x) { x.id = uid(k.charAt(0)); }); });
    c.sermon.points.forEach(function (x) { x.id = uid('pt'); });
    c.passage.questions.forEach(function (x) { x.id = uid('q'); });
    c.createdAt = c.updatedAt = now().toISOString();
    return c;
  }
  function newProject(db, seed) {
    seed = seed || {};
    return normalizeProject({
      title: seed.title || '', scripture: seed.scripture || '', date: seed.date || nextSundayISO(addDays(todayISO(), 1)),
      worshipTypes: seed.worshipTypes || ['주일예배'], preacher: db.settings.preacher, series: seed.series || '',
      targetMinutes: db.settings.targetMinutes, status: 'idea'
    });
  }

  /* ---------------------------------------------------------------- 5호 절기 설교 플래너와 주고받기
     형식: {format:'church-apps.plan', v:1, from:'planner'|'sermon', items:[{key, planId, sermonRef, date, worshipType, title, scripture, series, bigIdea, status, preacher}]}
     원고·연구·돌아보기는 절대 보내지 않음. 상태는 앞으로만 감. */
  var PLAN_FORMAT = 'church-apps.plan';
  var FROM_PLANNER = { idea: 'idea', study: 'study', draft: 'draft', done: 'ready' };
  function statusIdx(v) { for (var i = 0; i < STATUS.length; i++) if (STATUS[i].v === v) return i; return 0; }
  function isPlanPack(o) { return !!(o && o.format === PLAN_FORMAT && Array.isArray(o.items)); }
  function planPack(db, projects) {
    return { format: PLAN_FORMAT, v: 1, from: 'sermon', sender: db.settings.preacher || '', exportedAt: now().toISOString(),
      items: projects.map(function (p) {
        return { key: p.id, planId: p.planRef || '', sermonRef: p.id, date: p.date, worshipType: p.worshipTypes[0] || '주일예배', title: p.title, scripture: p.scripture,
          series: p.series, bigIdea: p.bigIdea, status: p.status, preacher: p.preacher };
      }) };
  }
  /* 플래너로 보낼 설교: 지난 1주부터 앞으로 3달 */
  function planWindow(db) {
    var t = todayISO(), a = addDays(t, -7), b = addDays(t, 91);
    return db.projects.filter(function (p) { return p.date >= a && p.date <= b; }).sort(function (x, y) { return x.date.localeCompare(y.date); });
  }
  function mergePlans(db, pkg) {
    var res = { added: 0, updated: 0, skipped: 0, ids: [] };
    if (!isPlanPack(pkg)) return res;
    pkg.items.forEach(function (it) {
      if (!it || !parseISO(str(it.date))) return;
      var title = str(it.title).trim(), scripture = str(it.scripture).trim(), type = str(it.worshipType) || '주일예배';
      var st = FROM_PLANNER[it.status] || 'idea';
      var p = db.projects.filter(function (x) { return (it.planId && x.planRef === it.planId) || (it.sermonRef && x.id === it.sermonRef); })[0] ||
        db.projects.filter(function (x) { return !x.planRef && x.date === it.date && x.worshipTypes.indexOf(type) >= 0 && (!x.title || !title || x.title === title); })[0];
      if (p) {
        var changed = false;
        function set(k, v) { if (v && !p[k]) { p[k] = v; changed = true; } }
        if (it.planId && p.planRef !== it.planId) { p.planRef = it.planId; changed = true; }
        set('title', title); set('scripture', scripture); set('series', str(it.series)); set('bigIdea', str(it.bigIdea));
        if (statusIdx(st) > statusIdx(p.status) && p.status !== 'preached') { p.status = st; changed = true; }
        if (changed) { p.updatedAt = now().toISOString(); res.updated++; res.ids.push(p.id); }
        return;
      }
      if (!title && !scripture) { res.skipped++; return; }
      var n = newProject(db, { title: title, scripture: scripture, date: it.date, worshipTypes: [type], series: str(it.series) });
      n.bigIdea = str(it.bigIdea); n.status = st; n.planRef = str(it.planId);
      n.received = { from: '절기 설교 플래너', at: now().toISOString() };
      db.projects.push(n); res.added++; res.ids.push(n.id);
    });
    return res;
  }

  Object.assign(SB, {
    PLAN_FORMAT: PLAN_FORMAT, isPlanPack: isPlanPack, planPack: planPack, planWindow: planWindow, mergePlans: mergePlans,
    CPM_DEFAULT: CPM_DEFAULT, CPM_MIN: CPM_MIN, CPM_MAX: CPM_MAX, WORSHIP_TYPES: WORSHIP_TYPES, TRADITION_TYPES: TRADITION_TYPES, STATUS: STATUS,
    WORD_PALETTE: WORD_PALETTE, CALIBRATION: CALIBRATION, WD: WD,
    now: now, setNow: setNow, esc: esc, uid: uid, pad: pad, isoOf: isoOf, todayISO: todayISO, parseISO: parseISO, fmtDate: fmtDate, fmtMD: fmtMD,
    fmtShort: fmtShort, addDays: addDays, daysBetween: daysBetween, daysAgo: daysAgo, nextSundayISO: nextSundayISO, relDay: relDay, dday: dday,
    byId: byId, fmtNum: fmtNum, splitTags: splitTags, avatarColor: avatarColor, isHebrew: isHebrew, isGreek: isGreek,
    countChars: countChars, clampCpm: clampCpm, formatDuration: formatDuration, formatClock: formatClock, sermonStats: sermonStats, targetPlan: targetPlan,
    calibrationResult: calibrationResult, parseVerses: parseVerses,
    emptyDB: emptyDB, normalize: normalize, normalizeProject: normalizeProject, word: word, tradition: tradition, crossRef: crossRef, point: point, question: question,
    refOf: refOf, upcoming: upcoming, past: past, nextSermon: nextSermon, filterProjects: filterProjects, allSeries: allSeries, allTypes: allTypes,
    sameText: sameText, coverage: coverage, yearStats: yearStats, nextStep: nextStep, nextStepInfo: nextStepInfo,
    HABIT_WORDS: HABIT_WORDS, LONG_SENTENCE: LONG_SENTENCE, sentencesOf: sentencesOf, similarity: similarity, illustrationRepeats: illustrationRepeats,
    reviewManuscript: reviewManuscript, reflectionDue: reflectionDue, timeHabit: timeHabit, moveItem: moveItem, duplicateProject: duplicateProject, newProject: newProject,
    statusLabel: function (v) { var s = STATUS.filter(function (x) { return x.v === v; })[0]; return s ? s.label : ''; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
