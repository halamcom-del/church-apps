/* =========================================================================
   목장 수첩 2.3 — app (상태 · 라우터 · 이벤트 · 시트 · 기도 모드 · 잠금 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var MJ = root.MJ, esc = MJ.esc, I = MJ.icon, V = MJ.Views;
  var VERSION = '2.6.0';
  var GROUP_KEY = 'mokjang-notebook.group';

  var App = MJ.App = {
    VERSION: VERSION, db: MJ.emptyDB(), season: null, seasonFixed: false, litMode: 'creation', installPrompt: null,
    ui: { groupId: null, memberQuery: '', memberFilter: 'all', prayerTab: 'active', careAll: false, installDismissed: false,
      report: { type: 'kakao', meetingId: '', month: MJ.monthKey(MJ.todayISO()), memberId: '' } },
    route: { name: 'home', id: '' }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------------- helpers */
  App.curGroup = function () { return MJ.byId(App.db.groups, App.ui.groupId) || App.db.groups[0] || null; };
  App.storeLabel = function () { var m = MJ.Store.mode(); return m === 'indexeddb' ? '이 기기 (IndexedDB)' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리 — 창을 닫으면 사라짐'; };
  App.currentReport = function () {
    var o = App.ui.report, g = App.curGroup();
    if (!g) return { empty: '목장을 먼저 만들어 주세요.' };
    return MJ.Reports.build(App.db, g, o);
  };
  function save() { MJ.Store.save(App.db); }
  function flush() { return MJ.Store.flush(App.db).catch(function () { toast('저장하지 못했습니다. 백업 파일을 받아 두세요.'); }); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { var lock = App.db.settings.lock; App.db = MJ.normalize(JSON.parse(s)); App.db.settings.lock = lock; flush(); applyLook(); render(); toast('되돌렸습니다'); }

  /* ---------------------------------------------------------------- toast */
  var toastTimer = null;
  function toast(msg, actionLabel, fn) {
    var el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (actionLabel ? '<button type="button" id="toast-act">' + esc(actionLabel) + '</button>' : '');
    el.classList.add('show');
    if (actionLabel) $('#toast-act').onclick = function () { el.classList.remove('show'); fn(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, actionLabel ? 6000 : 2800);
  }
  App.toast = toast;

  /* ---------------------------------------------------------------- look */
  function applyLook() {
    var s = App.db.settings, html = document.documentElement;
    /* 'auto' = 종이(밝게), 'device' = 기기 설정을 따름 */
    var dark = s.theme === 'dark' || (s.theme === 'device' && root.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    html.setAttribute('data-theme', dark ? 'dark' : 'light');
    html.style.setProperty('--fs', s.fontScale);
    App.litMode = s.seasonMode === 'general' ? 'general' : 'creation';
    App.season = root.Liturgy.seasonOf(MJ.now(), App.litMode);
    App.seasonFixed = s.seasonMode === 'fixed';
    /* 앱 색은 css/face.css가 정하고, 절기 색은 작은 표시에만 */
    html.style.setProperty('--lit', App.season.band);
    html.style.setProperty('--lit-tint', App.season.tint);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#1D4B2E' : '#24613B');
  }

  /* ---------------------------------------------------------------- router */
  function parseRoute() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var p = h.split('/');
    return { name: p[0] || 'home', id: decodeURIComponent(p[1] || '') };
  }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  App.go = go;

  var TABS = [['home', '#/', 'home', '홈'], ['meetings', '#/meetings', 'calendar', '모임'], ['members', '#/members', 'users', '목원'], ['prayer', '#/prayer', 'pray', '기도'], ['more', '#/more', 'more', '더보기']];
  var TAB_OF = { home: 'home', meetings: 'meetings', meeting: 'meetings', members: 'members', member: 'members', prayer: 'prayer' };

  function renderTabbar() {
    var cur = TAB_OF[App.route.name] || 'more';
    var g = App.curGroup();
    var n = g ? MJ.careQueue(App.db, g.id).filter(function (c) { return c.top.level === 'urgent' || c.top.level === 'due'; }).length : 0;
    $('#tabbar').innerHTML = TABS.map(function (t) {
      return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span>' + (t[0] === 'home' && n ? '<b class="dot" aria-label="챙길 사람 ' + n + '명">' + n + '</b>' : '') + '</a>';
    }).join('');
    if (navigator.setAppBadge) { try { n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch (e) {} }
  }

  function render(scrollTop) {
    App.route = parseRoute();
    var r = App.route, db = App.db, html;
    if (r.name === 'meeting') {
      var mt = MJ.byId(db.meetings, r.id);
      if (!mt) return go('#/meetings');
      if (mt.groupId !== App.ui.groupId) setGroup(mt.groupId, true);
      html = V.meetingEditor(mt);
    } else if (r.name === 'member') {
      var m = MJ.byId(db.members, r.id);
      if (!m) return go('#/members');
      if (m.groupId !== App.ui.groupId) setGroup(m.groupId, true);
      html = V.memberDetail(m);
    } else if (r.name === 'vip') {
      var vp = MJ.byId(db.vips, r.id);
      if (!vp) return go('#/vips');
      if (vp.groupId !== App.ui.groupId) setGroup(vp.groupId, true);
      html = V.vipDetail(vp);
    } else {
      var fn = V[r.name] || V.home;
      if (r.name === 'reports') prepReport();
      html = fn();
    }
    var y = root.scrollY;
    $('#app').innerHTML = html;
    renderTabbar();
    document.title = (r.name === 'home' ? '' : ($('#app h1') ? $('#app h1').textContent + ' · ' : '')) + '목장 수첩';
    root.scrollTo(0, scrollTop ? 0 : y);
  }
  App.render = render;
  function refresh() { render(false); }

  function setGroup(id, silent) {
    App.ui.groupId = id;
    try { localStorage.setItem(GROUP_KEY, id); } catch (e) {}
    App.ui.report.meetingId = ''; App.ui.report.memberId = '';
    if (!silent) render(true);
  }
  function prepReport() {
    var o = App.ui.report, g = App.curGroup();
    if (!g) return;
    var list = MJ.meetingsDesc(App.db, g.id);
    if (!o.meetingId || !list.some(function (m) { return m.id === o.meetingId; })) o.meetingId = list[0] ? list[0].id : '';
    var mem = MJ.groupMembers(App.db, g.id, { all: true });
    if (!o.memberId || !mem.some(function (m) { return m.id === o.memberId; })) o.memberId = mem[0] ? mem[0].id : '';
  }

  /* ---------------------------------------------------------------- sheet */
  var sheetSubmit = null;
  function openSheet(title, body, onSubmit, opts) {
    opts = opts || {};
    var d = $('#sheet');
    d.innerHTML = '<form method="dialog" class="sheet-form" novalidate><div class="sheet-head"><h2>' + title + '</h2>' +
      '<button class="icon-btn" type="button" data-close aria-label="닫기">' + I('x') + '</button></div><div class="sheet-body">' + body +
      (onSubmit ? '<div class="sheet-actions">' + (opts.extra || '') + '<button class="btn primary block" type="submit">' + (opts.ok || '저장') + '</button></div>' : '') + '</div></form>';
    sheetSubmit = onSubmit;
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
    setTimeout(function () { var f = $('[autofocus]', d) || null; if (f) f.focus(); }, 60);
    return d;
  }
  function closeSheet() { var d = $('#sheet'); if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } sheetSubmit = null; }
  App.openSheet = openSheet; App.closeSheet = closeSheet;
  function formData(form) {
    var o = {};
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value;
    });
    return o;
  }
  function confirmSheet(title, text, ok, danger) {
    return new Promise(function (res) {
      var done = false;
      openSheet(title, '<p class="confirm-text">' + text + '</p>', function () { done = true; res(true); }, { ok: ok || '확인' });
      var btn = $('#sheet button[type="submit"]');
      if (danger && btn) btn.classList.add('danger-fill');
      $('#sheet').addEventListener('close', function h() { $('#sheet').removeEventListener('close', h); if (!done) res(false); });
    });
  }
  App.confirm = confirmSheet;

  /* 값과 이름이 다른 라디오 ({k, label}) */
  function radiosKV(name, list, cur) {
    return '<div class="chips" role="radiogroup">' + list.map(function (x) {
      return '<label class="chip"><input type="radio" name="' + name + '" value="' + esc(x.k) + '"' + (x.k === cur ? ' checked' : '') + '><span>' + esc(x.label) + '</span></label>';
    }).join('') + '</div>';
  }
  function sensRow(on, what) {
    return '<label class="toggle-row sens-row"><span><b>' + I('lock', 'sm') + ' 민감한 내용으로 가리기</b><small>' + what + ' 카톡 요약·보고서·인쇄·AI 브리프·내보내는 파일에 나가지 않습니다</small></span><span class="switch"><input type="checkbox" name="sensitive"' + (on ? ' checked' : '') + '><span></span></span></label>';
  }
  function radios(name, list, cur) {
    return '<div class="chips" role="radiogroup">' + list.map(function (v) {
      return '<label class="chip"><input type="radio" name="' + name + '" value="' + esc(v) + '"' + (v === cur ? ' checked' : '') + '><span>' + esc(v) + '</span></label>';
    }).join('') + '</div>';
  }

  /* ---------------------------------------------------------------- 시트: 연락·심방 */
  function visitSheet(opt) {
    var g = App.curGroup(); if (!g) return;
    var v = opt.visit;
    var planned = v ? v.planned : !!opt.planned;
    var title = v ? (planned ? '예정된 심방' : '돌봄 기록') : (planned ? '심방 예정 추가' : '연락·돌봄 기록');
    var body = V.field('누구와', '<select class="select" name="memberId">' + V.memberOptions(g.id, v ? v.memberId : (opt.memberId || ''), '목원 선택 안 함') + '</select>') +
      '<div class="field"><span>종류</span>' + radios('type', MJ.VISIT_TYPES, v ? v.type : (planned ? '심방' : '전화')) + '</div>' +
      V.field(planned ? '날짜 (예정일)' : '날짜', '<input class="input" type="date" name="date" value="' + esc(v ? v.date : (planned ? MJ.addDays(MJ.todayISO(), 1) : MJ.todayISO())) + '">') +
      V.field(planned ? '계획 메모' : '나눈 이야기', '<textarea class="textarea" name="summary" rows="3" placeholder="' + (planned ? '무엇을 위해 만나나요?' : '안부, 기도 부탁, 기억할 일') + '">' + esc(v ? v.summary : '') + '</textarea>') +
      (planned ? '' : '<div class="row2">' + V.field('후속 조치 (선택)', '<input class="input" name="followUp" placeholder="예: 진료 결과 확인" value="' + esc(v ? v.followUp : '') + '">') +
        V.field('기한', '<input class="input" type="date" name="dueDate" value="' + esc(v ? v.dueDate : '') + '">') + '</div>') +
      (v && (v.followUp || planned) ? '<label class="toggle-row"><span><b>' + (planned ? '취소·완료 처리' : '후속 조치 완료') + '</b></span><span class="switch"><input type="checkbox" name="done"' + (v.done ? ' checked' : '') + '><span></span></span></label>' : '') +
      sensRow(v && v.sensitive, '켜 두면 이 기록은');
    var extra = v ? ((planned ? '<button class="btn" type="button" data-sheet-act="visit-done" data-id="' + esc(v.id) + '">' + I('check') + '다녀왔어요 — 기록으로 바꾸기</button>' : '') +
      '<button class="btn danger" type="button" data-sheet-act="visit-del" data-id="' + esc(v.id) + '">' + I('trash') + '삭제</button>') : '';
    openSheet(title, body, function (f) {
      var o = v || { id: MJ.uid('v'), groupId: g.id, createdAt: MJ.now().toISOString(), planned: planned, done: false, followUp: '', dueDate: '' };
      o.memberId = f.memberId || ''; o.type = f.type || '심방'; o.date = f.date || MJ.todayISO(); o.summary = (f.summary || '').trim();
      if (!planned) { o.followUp = (f.followUp || '').trim(); o.dueDate = f.dueDate || ''; }
      if ('done' in f) o.done = !!f.done;
      o.sensitive = !!f.sensitive;
      if (!v) App.db.visits.push(o);
      save(); refresh();
      toast(v ? '고쳤습니다' : planned ? '심방 예정을 추가했습니다' : '기록했습니다');
    }, { extra: extra });
  }

  /* ---------------------------------------------------------------- 시트: 기도 */
  function prayerSheet(opt) {
    var g = App.curGroup(); if (!g) return;
    var p = opt.prayer;
    var body = V.field('누구의 기도제목', '<select class="select" name="memberId">' + V.memberOptions(g.id, p ? p.memberId : (opt.memberId || ''), '목장 전체') + '</select>') +
      V.field('기도제목', '<textarea class="textarea" name="text" rows="3" placeholder="예: 이직 결과를 기다립니다"' + (p ? '' : ' autofocus') + '>' + esc(p ? p.text : '') + '</textarea>') +
      sensRow(p && p.sensitive, '켜 두면 이 기도제목은') +
      (p ? '<label class="toggle-row"><span><b>응답되었어요</b><small>' + (p.prayedCount ? p.prayedCount + '번 함께 기도했습니다' : '') + '</small></span><span class="switch"><input type="checkbox" name="answered"' + (p.answered ? ' checked' : '') + '><span></span></span></label>' +
        V.field('어떻게 응답되었나요', '<textarea class="textarea" name="answerNote" rows="2" placeholder="감사의 기록">' + esc(p.answerNote) + '</textarea>') : '');
    var extra = p ? '<button class="btn danger" type="button" data-sheet-act="prayer-del" data-id="' + esc(p.id) + '">' + I('trash') + '삭제</button>' : '';
    openSheet(p ? '기도제목' : '기도제목 추가', body, function (f) {
      if (!(f.text || '').trim()) { toast('기도제목을 적어 주세요'); return false; }
      var o = p || { id: MJ.uid('p'), groupId: g.id, meetingId: '', date: MJ.todayISO(), answered: false, answeredAt: '', answerNote: '', prayedCount: 0, lastPrayedAt: '', createdAt: MJ.now().toISOString() };
      o.memberId = f.memberId || ''; o.text = f.text.trim(); o.sensitive = !!f.sensitive;
      if (p) {
        if (f.answered && !o.answered) o.answeredAt = MJ.todayISO();
        if (!f.answered) o.answeredAt = '';
        o.answered = !!f.answered; o.answerNote = (f.answerNote || '').trim();
      } else App.db.prayers.push(o);
      save(); refresh(); toast(p ? '고쳤습니다' : '기도제목을 추가했습니다');
    }, { extra: extra });
  }
  function answerSheet(p, after) {
    openSheet('응답되었어요', '<p class="confirm-text">' + esc(p.text) + '</p>' + V.field('어떻게 응답되었나요 (선택)', '<textarea class="textarea" name="answerNote" rows="3" autofocus placeholder="감사의 기록을 남겨 두세요"></textarea>'), function (f) {
      p.answered = true; p.answeredAt = MJ.todayISO(); p.answerNote = (f.answerNote || '').trim();
      save(); if (after) after(); else refresh(); toast('응답을 기록했습니다. 감사합니다!');
    }, { ok: '응답 기록' });
  }

  /* ---------------------------------------------------------------- 시트: 메시지 */
  function messageSheet(opt) {
    var g = App.curGroup(), m = opt.memberId ? MJ.byId(App.db.members, opt.memberId) : null;
    var mt = opt.meetingId ? MJ.byId(App.db.meetings, opt.meetingId) : (g ? MJ.meetingsDesc(App.db, g.id)[0] : null);
    var key = opt.tpl || (m ? 'absent' : 'reminder');
    var keys = m ? ['absent', 'birthday', 'welcome'] : ['reminder'];
    if (m && keys.indexOf(key) < 0 && MJ.TEMPLATE_LABELS[key]) keys.push(key);
    function text(k) { return MJ.fill(App.db.settings.templates[k], MJ.templateVars(App.db, g, m, mt, m ? MJ.dayVars(m, k, opt.day) : null)); }
    var body = (keys.length > 1 ? '<div class="seg" role="group">' + keys.map(function (k) { return '<button type="button" data-sheet-act="tpl" data-v="' + k + '" aria-pressed="' + (k === key) + '">' + MJ.TEMPLATE_LABELS[k] + '</button>'; }).join('') + '</div>' : '') +
      '<textarea class="textarea" name="msg" rows="6" id="msg-text">' + esc(text(key)) + '</textarea>' +
      (m ? '<label class="toggle-row"><span><b>보낸 뒤 연락 기록 남기기</b><small>홈의 "챙길 사람"에서 빠지고 마지막 연락일이 오늘로 바뀝니다</small></span><span class="switch"><input type="checkbox" id="msg-log" checked><span></span></span></label>' : '') +
      '<div class="share-grid">' +
      (m && m.phone ? '<button class="btn primary" type="button" data-sheet-act="msg-sms">' + I('message') + '문자 보내기</button>' : '') +
      '<button class="btn' + (m && m.phone ? '' : ' primary') + '" type="button" data-sheet-act="msg-share">' + I('share') + '카톡 등으로 공유</button>' +
      '<button class="btn" type="button" data-sheet-act="msg-copy">' + I('copy') + '복사</button></div>' +
      '<p class="hint">문구는 더보기 → 메시지 문구에서 바꿀 수 있습니다.</p>';
    openSheet(m ? esc(m.name) + '님께 보내기' : '모임 안내 보내기', body, null);
    App._msg = { m: m, text: text, key: key };
  }
  function afterMessage() {
    var c = App._msg; if (!c || !c.m) return;
    var box = $('#msg-log');
    if (box && box.checked) {
      App.db.visits.push({ id: MJ.uid('v'), groupId: c.m.groupId, memberId: c.m.id, date: MJ.todayISO(), type: '문자', summary: MJ.TEMPLATE_LABELS[c.key] + ' 메시지', followUp: '', dueDate: '', done: false, planned: false, createdAt: MJ.now().toISOString() });
      save();
    }
  }

  /* ---------------------------------------------------------------- 시트: 여러 분께 차례로 문자 */
  var bulkCtx = null;
  function bulkSheet(kind, meetingId) {
    var db = App.db, g = App.curGroup(); if (!g) return;
    var list = MJ.bulkTargets(db, g.id, kind);
    var ok = list.filter(function (x) { return x.member.phone; });
    if (!ok.length) { toast('연락처가 있는 분이 없습니다'); return; }
    var mt = meetingId ? MJ.byId(db.meetings, meetingId) : MJ.meetingsDesc(db, g.id)[0];
    var body = '<p class="confirm-text">' + (kind === 'reminder' ? '모임 안내를 ' : '오늘 챙길 분 ') + ok.length + '명께 보냅니다. 이름 옆 "보내기"를 누르면 그분 이름이 들어간 문자 창이 열립니다. 보내고 돌아와 다음 분을 누르세요.</p>' +
      (kind === 'reminder'
        ? V.field('문구 (모임 안내)', '<textarea class="textarea" rows="4" id="bulk-tpl">' + esc(db.settings.templates.reminder) + '</textarea>') + '<p class="hint">{이름} {요일} {시간} {장소} {본문}은 알맞게 바뀝니다. 모임 안내는 연락 기록을 남기지 않습니다.</p>'
        : '<p class="hint">사람마다 맞는 문구(결석 안부·생일 축하·새가족 환영·정착 안부·기념일 축하·추모일 위로)가 들어가고, 보낸 분은 연락 기록이 남습니다.</p>') +
      '<ul class="list panel bulk-list">' + ok.map(function (x) {
        var m = x.member;
        return '<li class="item">' + V.av(m) + '<span class="main"><span class="title">' + esc(m.name) + (x.tag ? ' ' + V.tagFor({ level: x.level, tag: x.tag }) : '') + '</span><span class="meta">' + esc(kind === 'reminder' ? m.phone : MJ.TEMPLATE_LABELS[x.tpl] + ' · ' + m.phone) + '</span></span>' +
          '<span class="end"><button class="btn sm" type="button" data-sheet-act="bulk-send" data-id="' + esc(m.id) + '" data-tpl="' + x.tpl + '">' + I('message', 'sm') + '보내기</button></span></li>';
      }).join('') + '</ul>' + (list.length > ok.length ? '<p class="hint">연락처가 없는 ' + (list.length - ok.length) + '분은 빠졌습니다.</p>' : '');
    openSheet(kind === 'reminder' ? '모임 안내 문자' : '차례로 안부 문자', body, null);
    bulkCtx = { kind: kind, mt: mt, g: g };
    $('#sheet').addEventListener('close', function h() { $('#sheet').removeEventListener('close', h); refresh(); });
  }
  function bulkSend(el) {
    var db = App.db, m = MJ.byId(db.members, el.getAttribute('data-id')), key = el.getAttribute('data-tpl');
    if (!m || !bulkCtx) return;
    var tpl = key === 'reminder' ? (($('#bulk-tpl') || {}).value || db.settings.templates.reminder) : db.settings.templates[key];
    var text = MJ.fill(tpl, MJ.templateVars(db, bulkCtx.g, m, bulkCtx.mt, MJ.dayVars(m, key)));
    if (key !== 'reminder') {
      db.visits.push({ id: MJ.uid('v'), groupId: m.groupId, memberId: m.id, date: MJ.todayISO(), type: '문자', summary: MJ.TEMPLATE_LABELS[key] + ' 메시지', followUp: '', dueDate: '', done: false, planned: false, createdAt: MJ.now().toISOString() });
      save();
    }
    el.closest('li').classList.add('sent');
    el.innerHTML = I('check', 'sm') + '보냄';
    location.href = MJ.smsHref(m.phone, text);
  }

  /* ---------------------------------------------------------------- 2.3 VIP(태신자) */
  function vipSheet() {
    var g = App.curGroup(); if (!g) return;
    var body = V.field('이름', '<input class="input" name="name" autofocus autocomplete="off" placeholder="이름">') +
      V.field('관계', '<input class="input" name="relation" placeholder="예: 박서윤 님 직장 동료, 이웃">') +
      '<div class="row2">' + V.field('연결된 목원', '<select class="select" name="memberId">' + V.memberOptions(g.id, '', '없음') + '</select>') +
      V.field('연락처 (선택)', '<input class="input" name="phone" type="tel" inputmode="tel" placeholder="010-0000-0000">') + '</div>' +
      '<div class="field"><span>지금 어디쯤</span>' + radiosKV('stage', MJ.VIP_STAGES.slice(0, 4), 'pray') + '</div>' +
      '<p class="hint">' + I('lock', 'sm') + ' VIP의 관계·메모·기록은 이 기기에만 남고, 보고서에는 이름과 단계만 나갑니다.</p>';
    openSheet('VIP(태신자) 추가', body, function (f) {
      var name = (f.name || '').trim();
      if (!name) { toast('이름을 적어 주세요'); return false; }
      var v = MJ.normalize({ groups: App.db.groups, members: App.db.members, vips: [{ groupId: g.id, name: name, relation: (f.relation || '').trim(), memberId: f.memberId, phone: (f.phone || '').trim(), stage: f.stage }] }).vips[0];
      v.log = [];
      App.db.vips.push(v); save();
      toast(name + '님을 VIP 명단에 올렸습니다');
      go('#/vip/' + v.id);
    }, { ok: '추가' });
  }
  function vipLogSheet(v, kind, meetingId, entry) {
    var mt = meetingId ? MJ.byId(App.db.meetings, meetingId) : null;
    var k = entry ? entry.kind : (kind || 'serve');
    var body = '<div class="field"><span>무엇을</span>' + radiosKV('kind', MJ.VIP_LOG_KINDS, k) + '</div>' +
      V.field('날짜', '<input class="input" type="date" name="date" value="' + esc(entry ? entry.date : (mt ? mt.date : MJ.todayISO())) + '">') +
      V.field('내용', '<textarea class="textarea" name="text" rows="3" autofocus placeholder="' + (k === 'pray' ? '예: 가족의 건강을 위해 목장이 함께 기도' : k === 'share' ? '예: 이번 주 식사 초대에 응함' : '예: 반찬 나눔, 병원 동행, 커피 한 잔') + '">' + esc(entry ? entry.text : '') + '</textarea>') +
      '<p class="hint">' + I('lock', 'sm') + ' 이 내용은 이 기기에만 남고 보고서·카톡에 나가지 않습니다.</p>';
    var extra = entry ? '<button class="btn danger" type="button" data-sheet-act="vip-log-del" data-id="' + esc(v.id) + '" data-sub="' + esc(entry.id) + '">' + I('trash') + '삭제</button>' : '';
    openSheet(esc(v.name) + '님 ' + (entry ? '기록' : '기록 남기기'), body, function (f) {
      var o = entry || { id: MJ.uid('vl'), meetingId: mt ? mt.id : '' };
      o.kind = f.kind || k; o.date = f.date || MJ.todayISO(); o.text = (f.text || '').trim();
      if (!o.text && o.kind !== 'share') { toast('내용을 적어 주세요'); return false; }
      if (!entry) v.log.push(o);
      save(); refresh(); toast(entry ? '고쳤습니다' : '기록했습니다');
    }, { extra: extra });
  }
  function offerVipConvert(v) {
    confirmSheet('목원으로 등록', esc(v.name) + '님이 등록하셨군요! 새가족 목원으로 옮길까요?<br><small>정착 단계는 "첫 방문"부터 시작되고, VIP 메모는 목원의 비공개 메모로 옮겨집니다. VIP 기록은 그대로 남습니다.</small>', '목원으로 등록').then(function (ok) {
      if (!ok) { refresh(); return; }
      var snap = snapshot();
      var m = MJ.vipToMember(App.db, v);
      flush(); refresh();
      toast(m.name + '님을 새가족 목원으로 등록했습니다', '되돌리기', function () { restoreSnap(snap); });
    });
  }

  /* ---------------------------------------------------------------- 2.3 특별한 날 (추모일·기타) */
  function daySheet(m, day) {
    var body = '<div class="field"><span>종류</span>' + radiosKV('kind', MJ.DAY_KINDS, day ? day.kind : 'memorial') + '</div>' +
      V.field('이름', '<input class="input" name="label" value="' + esc(day ? day.label : '') + '" placeholder="예: 어머님 기일, 자녀 수능" autofocus>') +
      V.field('날짜 (월-일, 양력)', '<input class="input" name="md" inputmode="numeric" value="' + esc(day ? day.md : '') + '" placeholder="03-14">') +
      '<p class="hint">음력 기일은 그해 양력 날짜로 적어 주세요. 추모일에는 축하 대신 조용한 위로·안부 문구가 준비됩니다.</p>';
    var extra = day ? '<button class="btn danger" type="button" data-sheet-act="day-del" data-id="' + esc(m.id) + '" data-sub="' + esc(day.id) + '">' + I('trash') + '삭제</button>' : '';
    openSheet(esc(m.name) + '님 ' + (day ? '특별한 날' : '특별한 날 추가'), body, function (f) {
      var md = MJ.mdNorm(f.md);
      if (!md) { toast('날짜를 월-일로 적어 주세요 (예: 03-14)'); return false; }
      var o = day || { id: MJ.uid('d') };
      o.kind = f.kind === 'other' ? 'other' : 'memorial'; o.label = (f.label || '').trim(); o.md = md;
      if (!day) { m.days = m.days || []; m.days.push(o); }
      save(); refresh(); toast(day ? '고쳤습니다' : '특별한 날을 넣었습니다');
    }, { extra: extra });
  }

  /* ---------------------------------------------------------------- 얼굴 사진 */
  function pickPhoto(m, fresh) {
    if (m.photo && !fresh) {
      openSheet(esc(m.name) + '님 사진', '<div class="photo-preview"><img src="' + esc(m.photo) + '" alt="' + esc(m.name) + '님 사진"></div><div class="share-grid">' +
        '<button class="btn primary" type="button" data-sheet-act="photo-new" data-id="' + esc(m.id) + '">' + I('camera') + '다시 찍기</button>' +
        '<button class="btn danger" type="button" data-sheet-act="photo-del" data-id="' + esc(m.id) + '">' + I('trash') + '사진 지우기</button></div>' +
        '<p class="hint">사진은 이 기기와 백업 파일에만 있고, 보고서·카톡 요약·명단 파일에는 들어가지 않습니다.</p>', null);
      return;
    }
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'user');
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      shrinkImage(f, 240).then(function (url) {
        var snap = snapshot();
        m.photo = url; save(); refresh();
        toast(m.name + '님 사진을 넣었습니다', '되돌리기', function () { restoreSnap(snap); });
      }, function () { toast('사진을 읽지 못했습니다'); });
    };
    inp.click();
  }
  /* 가운데를 정사각형으로 잘라 size×size JPEG로 줄임 */
  function shrinkImage(file, size) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var sq = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
        c.width = c.height = size;
        c.getContext('2d').drawImage(img, (img.naturalWidth - sq) / 2, (img.naturalHeight - sq) / 2, sq, sq, 0, 0, size, size);
        URL.revokeObjectURL(url);
        try { res(c.toDataURL('image/jpeg', 0.82)); } catch (e) { rej(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
      img.src = url;
    });
  }

  /* ---------------------------------------------------------------- 공유·파일 */
  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove();
      return ok;
    }
    if (navigator.clipboard && root.isSecureContext) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    return Promise.resolve(fallback());
  }
  function shareText(title, text) {
    if (navigator.share) {
      return navigator.share({ title: title, text: text }).then(function () { return true; }, function (e) { if (e && e.name === 'AbortError') return false; return copyText(text).then(function (ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); return ok; }); });
    }
    return copyText(text).then(function (ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); return ok; });
  }
  function download(text, filename, mime) {
    var blob = text instanceof Blob ? text : new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
  }
  function shareFile(text, filename, mime) {
    try {
      var file = new File([text], filename, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: filename }).then(function () { return true; }, function () { return false; });
      }
    } catch (e) {}
    download(text, filename, mime); toast('파일로 저장했습니다: ' + filename);
    return Promise.resolve(true);
  }
  function printMd(title, md) {
    var g = App.curGroup();
    $('#printRoot').innerHTML = '<h1>' + esc(title) + '</h1><p class="pmeta">' + esc([App.db.settings.church, g ? g.name : '', '목장 수첩'].filter(Boolean).join(' · ') + ' · ' + MJ.todayISO()) + '</p>' + MJ.Reports.mdToHtml(md);
    document.body.classList.add('printing');
    setTimeout(function () { root.print(); }, 80);
  }
  root.addEventListener('afterprint', function () { document.body.classList.remove('printing'); });
  function readFile(file) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(file, 'utf-8'); });
  }

  /* ---------------------------------------------------------------- 백업·복원 */
  function backupObj() { var o = JSON.parse(JSON.stringify(App.db)); o.exportedAt = MJ.now().toISOString(); o.settings.lock = { enabled: false, hash: '', salt: '', after: 5 }; return o; }
  function markBackup() { App.db.settings.lastBackupAt = MJ.now().toISOString(); save(); }
  function backupName(enc) { return '목장수첩-' + (enc ? '암호백업-' : '백업-') + MJ.todayISO() + '.json'; }
  function doRestore(obj) {
    if (!obj || typeof obj !== 'object' || !(obj.app === 'mokjang-notebook' || Array.isArray(obj.groups) || Array.isArray(obj.members))) { toast('목장 수첩 백업 파일이 아닙니다'); return; }
    var next = MJ.normalize(obj);
    var cur = App.db;
    confirmSheet('백업에서 복원', '지금 기록(목원 ' + cur.members.length + '명, 모임 ' + cur.meetings.length + '개)을 백업 내용(목장 ' + next.groups.length + '개, 목원 ' + next.members.length + '명, 모임 ' + next.meetings.length + '개)으로 바꿉니다.' + (obj.version === 1 || !obj.version ? '<br><small>1.0 버전 백업을 2.0 형식으로 옮깁니다.</small>' : ''), '복원하기').then(function (ok) {
      if (!ok) return;
      var snap = snapshot();
      next.settings.lock = cur.settings.lock;
      next.settings.onboarded = true;
      App.db = next;
      App.ui.groupId = next.groups[0] ? next.groups[0].id : null;
      flush(); applyLook(); go('#/');
      toast('복원했습니다', '되돌리기', function () { restoreSnap(snap); });
    });
  }
  function handleRestoreFile(file) {
    readFile(file).then(function (txt) {
      var obj; try { obj = JSON.parse(txt); } catch (e) { toast('파일을 읽지 못했습니다 (JSON이 아님)'); return; }
      if (MJ.isNewcomerPack(obj)) { newcomerImport(obj); return; }
      if (MJ.readFlock(obj)) { flockImport(MJ.readFlock(obj)); return; }
      if (MJ.readMeetingPack(obj)) { meetingImport(MJ.readMeetingPack(obj)); return; }
      if (MJ.Security.isEncrypted(obj)) {
        openSheet('암호가 걸린 파일', V.field('백업할 때 정했거나, 보낸 분에게 들은 비밀번호', '<input class="input" type="password" name="pass" autocomplete="off" autofocus>'), function (f) {
          MJ.Security.decryptJSON(obj, f.pass || '').then(function (plain) { setTimeout(function () { if (MJ.readFlock(plain)) flockImport(MJ.readFlock(plain)); else doRestore(plain); }, 50); }, function () { toast('비밀번호가 맞지 않습니다'); });
        }, { ok: '열기' });
      } else doRestore(obj);
    });
  }

  /* 4호 새가족 돌봄에서 받은 "목장으로 보내기" 파일 */
  function newcomerImport(pkg) {
    var db = App.db;
    if (!db.groups.length) { toast('목장을 먼저 만들어 주세요'); return; }
    var want = pkg.groupName || (pkg.members[0] && pkg.members[0].groupName) || '';
    var pre = (db.groups.filter(function (g) { return want && g.name === want; })[0] || App.curGroup() || db.groups[0]).id;
    var names = pkg.members.map(function (m) { return m.name; }).filter(Boolean);
    openSheet('새가족 받기', '<p class="confirm-text">' + esc((pkg.from ? pkg.from + '님이 ' : '') + '보낸 새가족 ' + names.length + '명: ' + names.join(', ')) + '</p>' +
      V.field('어느 목장에 넣을까요', '<select class="select" name="gid">' + db.groups.map(function (g) { return '<option value="' + esc(g.id) + '"' + (g.id === pre ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select>') +
      '<p class="hint">새가족으로 들어가고, 첫 방문·환영 연락·새가족 교육 날짜가 함께 옮겨집니다.</p>', function (f) {
      var snap = snapshot();
      var r = MJ.importNewcomers(App.db, pkg, f.gid);
      if (!r.added.length) { toast(r.skipped.length ? '이미 있는 분입니다: ' + r.skipped.join(', ') : '넣을 분이 없습니다'); return; }
      setGroup(f.gid, true); flush(); go('#/members');
      toast(r.added.length + '명을 새가족으로 넣었습니다' + (r.skipped.length ? ' (이미 있는 ' + r.skipped.length + '명 건너뜀)' : ''), '되돌리기', function () { restoreSnap(snap); });
    }, { ok: '목원으로 넣기' });
  }

  /* 11호 교인 명부에서 받은 목장 식구 */
  function flockImport(p) {
    var db = App.db; if (!p) return; if (!db.groups.length) { toast('목장을 먼저 만들어 주세요'); return; }
    var bare = function (s) { return String(s).replace(/\s/g, ''); }, pre = (db.groups.filter(function (g) { return p.groupName && bare(g.name) === bare(p.groupName); })[0] || App.curGroup() || db.groups[0]).id;
    openSheet('교인 명부에서 식구 받기', '<p class="confirm-text">' + esc((p.by ? p.by + '께서 보낸 ' : '') + p.members.length + '명: ' + p.members.map(function (m) { return m.name; }).join(', ')) + '</p>' +
      V.field('어느 목장에 넣을까요', '<select class="select" name="gid">' + db.groups.map(function (g) { return '<option value="' + esc(g.id) + '"' + (g.id === pre ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select>') +
      '<p class="hint">새로 온 분은 목원으로 넣고, 이미 있는 분은 빈칸만 채웁니다. 음력 생일은 메모에 적어 둡니다.</p>', function (f) {
      var snap = snapshot(), r = MJ.importFlock(App.db, p, f.gid);
      if (typeof Family !== 'undefined') Family.clearFrom('people', 'mokjang');
      setGroup(f.gid, true); flush(); go('#/members');
      toast(r.added.length + '명을 넣고 ' + r.filled.length + '명의 빈칸을 채웠습니다', '되돌리기', function () { restoreSnap(snap); });
    }, { ok: '목원으로 넣기' });
  }

  /* 9호 목장 교안에서 받은 모임: 어느 목장인지 고르면 그날 기록의 빈칸을 채움 */
  function meetingImport(p) {
    var db = App.db; if (!p) return; if (!db.groups.length) { toast('목장을 먼저 만들어 주세요'); return; }
    var pre = (App.curGroup() || db.groups[0]).id;
    openSheet('교안에서 모임 받기', '<p class="confirm-text"><b>' + esc(MJ.fmtMD(p.date)) + '</b> ' + esc([p.title, p.passage].filter(Boolean).join(' · ')) + '</p>' +
      V.field('어느 목장 모임인가요', '<select class="select" name="gid">' + db.groups.map(function (g) { return '<option value="' + esc(g.id) + '"' + (g.id === pre ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select>') +
      '<p class="hint">제목·본문·나눔 질문·해 볼 일·기도제목을 채웁니다. 이미 적은 것은 그대로 두고 빈칸만 채웁니다.</p>', function (f) {
      var snap = snapshot(), r = MJ.importMeeting(App.db, p, f.gid); if (!r) return;
      if (typeof Family !== 'undefined') Family.clearFrom('guide', 'mokjang');
      setGroup(f.gid, true); flush(); go('#/meeting/' + r.meeting.id);
      toast(r.isNew ? '모임 기록을 만들었습니다. 출석을 적어 주세요' : r.filled ? '그날 기록의 빈칸을 채웠습니다' : '이미 모두 적혀 있습니다', '되돌리기', function () { restoreSnap(snap); });
    }, { ok: '모임 기록에 넣기' });
  }

  /* ---------------------------------------------------------------- 기도 모드 */
  var pray = null;
  function prayNow() {
    var g = App.curGroup(); if (!g) return;
    var list = MJ.activePrayers(App.db, g.id);
    if (!list.length) { toast('기도 중인 제목이 없습니다'); return; }
    pray = { ids: list.map(function (p) { return p.id; }), i: 0, prayed: 0, answered: 0 };
    var d = $('#pray');
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
    renderPray();
  }
  function renderPray() {
    var d = $('#pray'), db = App.db;
    if (pray.i >= pray.ids.length) {
      d.innerHTML = '<div class="pray-wrap"><div class="pray-top"><span></span><button class="icon-btn" data-pray="close" type="button" aria-label="닫기">' + I('x') + '</button></div>' +
        '<div class="pray-card done"><div class="pray-done-mark">' + I('heart', 'lg') + '</div><h2>함께 기도했습니다</h2><p>' + pray.prayed + '개의 기도제목으로 기도했습니다' + (pray.answered ? ', ' + pray.answered + '개의 응답을 기록했습니다' : '') + '.</p>' +
        '<p class="verse">"아무것도 염려하지 말고 다만 모든 일에 기도와 간구로, 너희 구할 것을 감사함으로 하나님께 아뢰라" (빌립보서 4:6)</p></div>' +
        '<div class="pray-actions"><button class="btn primary block" data-pray="close" type="button">닫기</button></div></div>';
      return;
    }
    var p = MJ.byId(db.prayers, pray.ids[pray.i]);
    if (!p) { pray.i++; return renderPray(); }
    var m = p.memberId ? MJ.byId(db.members, p.memberId) : null;
    d.innerHTML = '<div class="pray-wrap"><div class="pray-top"><span class="pray-prog">' + (pray.i + 1) + ' / ' + pray.ids.length + '</span>' +
      '<button class="icon-btn" data-pray="close" type="button" aria-label="기도 모드 닫기">' + I('x') + '</button></div>' +
      '<div class="pray-bar"><i style="width:' + ((pray.i) / pray.ids.length * 100) + '%"></i></div>' +
      '<div class="pray-card">' + (m ? V.av(m, 'lg') : '<span class="av lg group">' + I('users') + '</span>') +
      '<h2>' + esc(m ? m.name : '목장 전체') + '</h2><p class="pray-text">' + esc(p.text) + '</p>' +
      '<p class="pray-meta">' + esc(MJ.fmtMD(p.date)) + ' 나눔' + (p.prayedCount ? ' · ' + p.prayedCount + '번 기도함' : ' · 처음 기도') + '</p></div>' +
      '<div class="pray-actions"><button class="btn primary block" data-pray="prayed" type="button">' + I('pray') + '기도했어요 · 다음</button>' +
      '<div class="row2"><button class="btn" data-pray="answered" type="button">' + I('check') + '응답됐어요</button><button class="btn" data-pray="skip" type="button">건너뛰기</button></div></div></div>';
    var b = $('[data-pray="prayed"]', d); if (b) b.focus();
  }
  function onPray(e) {
    var b = e.target.closest('[data-pray]'); if (!b || !pray) return;
    var act = b.getAttribute('data-pray'), d = $('#pray');
    var p = pray.i < pray.ids.length ? MJ.byId(App.db.prayers, pray.ids[pray.i]) : null;
    if (act === 'close') { d.close(); pray = null; refresh(); return; }
    if (act === 'prayed' && p) { p.prayedCount = (p.prayedCount || 0) + 1; p.lastPrayedAt = MJ.todayISO(); pray.prayed++; save(); pray.i++; renderPray(); }
    else if (act === 'skip') { pray.i++; renderPray(); }
    else if (act === 'answered' && p) {
      d.close();
      answerSheet(p, function () {
        p.prayedCount = (p.prayedCount || 0) + 1; p.lastPrayedAt = MJ.todayISO(); pray.prayed++; pray.answered++; save();
        pray.i++; if (d.showModal) d.showModal(); renderPray();
      });
      $('#sheet').addEventListener('close', function h() { $('#sheet').removeEventListener('close', h); if (pray && !d.open) { if (d.showModal) d.showModal(); renderPray(); } });
    }
  }

  /* ---------------------------------------------------------------- 잠금 */
  var hiddenAt = 0, locked = false;
  function showLock() {
    var lk = App.db.settings.lock; if (!lk.enabled) return;
    locked = true;
    var el = $('#lock'); el.hidden = false; document.body.classList.add('is-locked');
    el.innerHTML = '<div class="lock-box"><div class="lock-mark">' + I('lock', 'lg') + '</div><h2>목장 수첩</h2><p>PIN을 입력해 주세요</p>' +
      '<form id="lock-form" autocomplete="off"><input class="input pin" id="pin-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" aria-label="PIN" autocomplete="off">' +
      '<button class="btn primary block" type="submit">열기</button></form><p class="lock-msg" id="lock-msg" role="alert"></p>' +
      '<button class="btn ghost sm" type="button" id="pin-forgot">PIN을 잊었어요</button></div>';
    setTimeout(function () { $('#pin-in').focus(); }, 50);
    $('#lock-form').onsubmit = function (e) {
      e.preventDefault();
      var v = $('#pin-in').value;
      MJ.Security.verifyPin(v, App.db.settings.lock).then(function (ok) {
        if (ok) { locked = false; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('is-locked'); }
        else { $('#lock-msg').textContent = 'PIN이 맞지 않습니다'; $('#pin-in').value = ''; $('.lock-box').classList.remove('shake'); void $('.lock-box').offsetWidth; $('.lock-box').classList.add('shake'); }
      });
    };
    $('#pin-forgot').onclick = function () {
      $('#lock-msg').innerHTML = 'PIN은 이 기기에만 있어 되찾을 수 없습니다. 백업 파일이 있다면 모든 기록을 지운 뒤 복원할 수 있습니다. <button class="btn sm danger" type="button" id="pin-wipe">모든 기록 지우기</button>';
      $('#pin-wipe').onclick = function () {
        if (!root.confirm('이 기기의 목장 수첩 기록을 모두 지웁니다. 되돌릴 수 없습니다. 계속할까요?')) return;
        App.db = MJ.emptyDB(); flush().then(function () { location.reload(); });
      };
    };
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && App.db.settings.lock.enabled && !locked && Date.now() - hiddenAt > App.db.settings.lock.after * 60000) showLock();
  });
  function pinSheet(after) {
    openSheet('PIN 정하기', '<p class="confirm-text">숫자 4~8자리. 잊으면 되찾을 수 없으니 꼭 기억해 두세요.</p>' +
      V.field('새 PIN', '<input class="input pin" type="password" name="a" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password" autofocus>') +
      V.field('한 번 더', '<input class="input pin" type="password" name="b" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password">'), function (f) {
      if (!/^\d{4,8}$/.test(f.a || '')) { toast('숫자 4~8자리로 정해 주세요'); return false; }
      if (f.a !== f.b) { toast('두 번 입력한 PIN이 다릅니다'); return false; }
      MJ.Security.hashPin(f.a).then(function (r) {
        App.db.settings.lock = { enabled: true, hash: r.hash, salt: r.salt, after: App.db.settings.lock.after || 5 };
        flush(); refresh(); toast('PIN 잠금을 켰습니다');
        if (after) after();
      });
    }, { ok: 'PIN 저장' });
  }
  function verifySheet(title, then) {
    openSheet(title, V.field('지금 PIN', '<input class="input pin" type="password" name="p" inputmode="numeric" maxlength="8" autocomplete="off" autofocus>'), function (f) {
      MJ.Security.verifyPin(f.p || '', App.db.settings.lock).then(function (ok) { if (ok) setTimeout(then, 50); else { toast('PIN이 맞지 않습니다'); refresh(); } });
    }, { ok: '확인' });
  }

  /* ---------------------------------------------------------------- 모임·목원 조작 */
  function createMeeting(date) {
    var g = App.curGroup(); if (!g) { go('#/'); return; }
    var att = {};
    MJ.groupMembers(App.db, g.id).forEach(function (m) { if (m.status === '활동') att[m.id] = 'P'; });
    var mt = { id: MJ.uid('mt'), groupId: g.id, date: date || MJ.todayISO(), title: '', passage: '', summary: '', notes: '', questions: '', attend: att, visitors: [], nextWeek: [], createdAt: MJ.now().toISOString() };
    App.db.meetings.push(mt);
    flush();
    go('#/meeting/' + mt.id);
    setTimeout(function () { var t = $('#mt-title'); if (t) t.focus(); }, 80);
    toast('전원 출석으로 시작합니다. 빠진 분만 바꿔 주세요');
  }
  function newMemberSheet(gid) {
    var g = gid ? MJ.byId(App.db.groups, gid) : App.curGroup(); if (!g) return;
    openSheet('목원 추가', V.field('이름', '<input class="input" name="name" autofocus autocomplete="off" placeholder="이름">') +
      '<div class="field"><span>구분</span>' + radios('role', MJ.ROLES, '목원') + '</div>' +
      '<div class="row2">' + V.field('연락처', '<input class="input" name="phone" type="tel" inputmode="tel" placeholder="010-0000-0000">') + V.field('생일 (월-일)', '<input class="input" name="birthday" inputmode="numeric" placeholder="03-14">') + '</div>' +
      '<label class="toggle-row"><span><b>이어서 한 명 더 추가</b></span><span class="switch"><input type="checkbox" name="again"><span></span></span></label>', function (f) {
      var name = (f.name || '').trim();
      if (!name) { toast('이름을 적어 주세요'); return false; }
      var m = MJ.normalize({ groups: App.db.groups, members: [{ groupId: g.id, name: name, role: f.role, phone: f.phone, birthday: f.birthday, joined: MJ.todayISO() }] }).members[0];
      var md = MJ.monthDay(f.birthday); m.birthday = md ? MJ.pad(md.m) + '-' + MJ.pad(md.d) : (f.birthday || '');
      if (m.role === '새가족') m.steps.visit = MJ.todayISO();
      App.db.members.push(m); save();
      toast(name + '님을 추가했습니다');
      if (f.again) { setTimeout(function () { newMemberSheet(g.id); }, 60); refresh(); }
      else if (App.route.name === 'meeting') refresh();
      else go('#/member/' + m.id);
    }, { ok: '추가' });
  }
  function groupSheet(g) {
    var isNew = !g;
    g = g || { id: MJ.uid('g'), name: '', weekday: '수', time: '19:30', place: '', leader: '', phone: '', note: '' };
    var body = V.field('목장 이름', '<input class="input" name="name" value="' + esc(g.name) + '" placeholder="예: 새싹 목장" autofocus>') +
      '<div class="row2">' + V.field('모임 요일', '<select class="select" name="weekday"><option value="">정하지 않음</option>' + MJ.WD.map(function (w) { return '<option' + (w === g.weekday ? ' selected' : '') + '>' + w + '</option>'; }).join('') + '</select>') +
      V.field('시간', '<input class="input" type="time" name="time" value="' + esc(g.time) + '">') + '</div>' +
      V.field('장소', '<input class="input" name="place" value="' + esc(g.place) + '" placeholder="예: 목자 가정, 카페">') +
      '<div class="row2">' + V.field('목자', '<input class="input" name="leader" value="' + esc(g.leader) + '">') + V.field('목자 연락처', '<input class="input" name="phone" type="tel" value="' + esc(g.phone) + '">') + '</div>' +
      V.field('메모', '<input class="input" name="note" value="' + esc(g.note) + '">');
    var extra = !isNew && App.db.groups.length > 1 ? '<button class="btn danger" type="button" data-sheet-act="group-del" data-id="' + esc(g.id) + '">' + I('trash') + '이 목장 삭제</button>' : '';
    openSheet(isNew ? '목장 추가' : '목장 정보', body, function (f) {
      if (!(f.name || '').trim()) { toast('목장 이름을 적어 주세요'); return false; }
      ['name', 'weekday', 'time', 'place', 'leader', 'phone', 'note'].forEach(function (k) { g[k] = (f[k] || '').trim(); });
      if (isNew) { App.db.groups.push(g); App.ui.groupId = g.id; try { localStorage.setItem(GROUP_KEY, g.id); } catch (e) {} }
      save(); refresh(); toast(isNew ? '목장을 추가했습니다' : '저장했습니다');
    }, { extra: extra });
  }
  function pickGroupSheet() {
    var db = App.db;
    openSheet('목장 고르기', '<ul class="panel list">' + db.groups.map(function (g) {
      return '<li><button class="item" type="button" data-sheet-act="pick" data-id="' + esc(g.id) + '"><span class="ico">' + I('layers') + '</span><span class="main"><span class="title">' + esc(g.name) + '</span><span class="meta">' + esc((g.weekday ? '매주 ' + g.weekday + '요일 ' + g.time : '') + ' · 목원 ' + MJ.groupMembers(db, g.id).length + '명') + '</span></span>' + (g.id === App.ui.groupId ? '<span class="end">' + I('check') + '</span>' : '') + '</button></li>';
    }).join('') + '</ul><button class="btn" type="button" data-sheet-act="go-groups">' + I('sliders') + '목장 관리</button>', null);
  }

  function deleteWithUndo(msg, fn) {
    var snap = snapshot();
    fn(); flush();
    toast(msg, '되돌리기', function () { restoreSnap(snap); });
  }

  /* ---------------------------------------------------------------- click */
  function onClick(e) {
    var sa = e.target.closest('[data-sheet-act]');
    if (sa) return onSheetAct(sa, e);
    if (e.target.closest('[data-close]')) { closeSheet(); return; }
    var el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'button')) return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), db = App.db, d = el.dataset;
    var mt = id ? MJ.byId(db.meetings, id) : null;
    switch (act) {
      case 'go': go(d.href); break;
      case 'pick-group': pickGroupSheet(); break;
      case 'new-meeting': createMeeting(d.date); break;
      case 'take-flock': flockImport(MJ.readFlock(Family.peekFrom('people', 'mokjang'))); break;
      case 'take-guide': meetingImport(MJ.readMeetingPack(Family.peekFrom('guide', 'mokjang'))); break;
      case 'open-meeting': go('#/meeting/' + id); break;
      case 'att': {
        if (!mt) return;
        var mid = d.mid;
        if (mt.attend[mid] === d.v) delete mt.attend[mid]; else mt.attend[mid] = d.v;
        $$('[data-act="att"][data-mid="' + mid + '"]').forEach(function (b) { b.setAttribute('aria-checked', String(mt.attend[mid] === b.dataset.v)); });
        var c = MJ.attendCounts(mt); var ac = $('#att-count'); if (ac) ac.textContent = (c.P + c.L) + '/' + c.total;
        save(); break;
      }
      case 'att-all': MJ.groupMembers(db, mt.groupId).forEach(function (m) { mt.attend[m.id] = 'P'; }); save(); refresh(); break;
      case 'add-visitor': mt.visitors.push({ id: MJ.uid('vs'), name: '', note: '', memberId: '' }); save(); refresh(); focusLast('[data-bind="visitor.name"]'); break;
      case 'del-visitor': mt.visitors = mt.visitors.filter(function (v) { return v.id !== d.sub; }); save(); refresh(); break;
      case 'visitor-to-member': {
        var vs = mt.visitors.filter(function (v) { return v.id === d.sub; })[0];
        if (!vs || !vs.name.trim()) { toast('방문자 이름을 먼저 적어 주세요'); return; }
        var nm = MJ.normalize({ groups: db.groups, members: [{ groupId: mt.groupId, name: vs.name.trim(), role: '새가족', note: vs.note, joined: mt.date }] }).members[0];
        nm.steps.visit = mt.date;
        db.members.push(nm); vs.memberId = nm.id; mt.attend[nm.id] = 'P';
        save(); refresh(); toast(nm.name + '님을 새가족으로 등록했습니다', '열기', function () { go('#/member/' + nm.id); });
        break;
      }
      case 'add-mt-prayer': db.prayers.push({ id: MJ.uid('p'), groupId: mt.groupId, memberId: '', meetingId: mt.id, date: mt.date, text: '', answered: false, answeredAt: '', answerNote: '', prayedCount: 0, lastPrayedAt: '', createdAt: MJ.now().toISOString() }); save(); refresh(); focusLast('[data-bind="prayer.memberId"]'); break;
      case 'answer': {
        var p = MJ.byId(db.prayers, id); if (!p) return;
        if (!p.text.trim()) { toast('기도제목을 먼저 적어 주세요'); return; }
        if (p.answered) { p.answered = false; p.answeredAt = ''; save(); refresh(); toast('응답 표시를 해제했습니다'); }
        else answerSheet(p);
        break;
      }
      case 'del-prayer': deleteWithUndo('기도제목을 삭제했습니다', function () { db.prayers = db.prayers.filter(function (p) { return p.id !== id; }); refresh(); }); break;
      case 'add-task': mt.nextWeek.push({ id: MJ.uid('t'), text: '', done: false }); save(); refresh(); focusLast('[data-bind="task.text"]'); break;
      case 'del-task': mt.nextWeek = mt.nextWeek.filter(function (t) { return t.id !== d.sub; }); save(); refresh(); break;
      case 'share-report': {
        var g0 = MJ.byId(db.groups, mt.groupId); var r0 = MJ.Reports.build(db, g0, { type: d.type, meetingId: id });
        if (r0.empty) toast(r0.empty); else shareText(r0.title, r0.text); break;
      }
      case 'open-report': App.ui.report.type = d.type; if (id) App.ui.report.meetingId = id; if (d.mid) App.ui.report.memberId = d.mid; go('#/reports'); break;
      case 'message-group': messageSheet({ meetingId: id, tpl: 'reminder' }); break;
      case 'del-meeting':
        confirmSheet('모임 삭제', esc(MJ.fmtMD(mt.date)) + ' 모임과 그 모임의 기도제목을 삭제합니다.', '삭제', true).then(function (ok) {
          if (!ok) return;
          deleteWithUndo('모임을 삭제했습니다', function () { db.meetings = db.meetings.filter(function (m) { return m.id !== id; }); db.prayers = db.prayers.filter(function (p) { return p.meetingId !== id; }); go('#/meetings'); });
        }); break;
      case 'new-member': newMemberSheet(); break;
      case 'open-member': go('#/member/' + id); break;
      case 'member-filter': App.ui.memberFilter = d.v; refresh(); break;
      case 'message': messageSheet({ memberId: id, tpl: d.tpl, day: d.day }); break;
      case 'bulk-msg': bulkSheet(d.v, id); break;
      case 'photo': { var mp = MJ.byId(db.members, id); if (mp) pickPhoto(mp); break; }
      case 'task-toggle': {
        var tk = mt && mt.nextWeek.filter(function (t) { return t.id === d.sub; })[0];
        if (tk) { tk.done = !tk.done; save(); refresh(); if (tk.done) toast('"' + tk.text + '" 마쳤어요'); }
        break;
      }
      case 'log-contact': visitSheet({ memberId: id }); break;
      case 'toggle-sensitive': {
        var ps = MJ.byId(db.prayers, id); if (!ps) return;
        ps.sensitive = !ps.sensitive; save(); refresh();
        toast(ps.sensitive ? '민감으로 가렸습니다. 카톡·보고서에 나가지 않습니다' : '가리기를 풀었습니다');
        break;
      }
      case 'new-vip': vipSheet(); break;
      case 'open-vip': go('#/vip/' + id); break;
      case 'vip-stage': {
        var vs1 = MJ.byId(db.vips, id); if (!vs1) return;
        vs1.stage = d.v; save(); refresh();
        if (d.v === 'joined' && !(vs1.joinedMemberId && MJ.byId(db.members, vs1.joinedMemberId))) offerVipConvert(vs1);
        else toast('"' + MJ.vipStageLabel(d.v) + '" 단계로 바꿨습니다');
        break;
      }
      case 'vip-convert': { var vc = MJ.byId(db.vips, id); if (vc) offerVipConvert(vc); break; }
      case 'vip-log': { var vl = MJ.byId(db.vips, id); if (vl) vipLogSheet(vl, d.kind, d.mt); break; }
      case 'vip-log-edit': {
        var ve = MJ.byId(db.vips, id); if (!ve) return;
        var le = ve.log.filter(function (l) { return l.id === d.sub; })[0];
        if (le) vipLogSheet(ve, le.kind, le.meetingId, le);
        break;
      }
      case 'del-vip': {
        var vd = MJ.byId(db.vips, id); if (!vd) return;
        confirmSheet('VIP 삭제', esc(vd.name) + '님을 VIP 명단에서 지웁니다. 섬긴 일과 기도 기록도 함께 지워집니다.', '삭제', true).then(function (ok) {
          if (!ok) return;
          deleteWithUndo(vd.name + '님을 명단에서 지웠습니다', function () { db.vips = db.vips.filter(function (x) { return x.id !== id; }); go('#/vips'); });
        }); break;
      }
      case 'add-day': { var md0 = MJ.byId(db.members, id); if (md0) daySheet(md0); break; }
      case 'edit-day': {
        var md1 = MJ.byId(db.members, id); if (!md1) return;
        var dd = (md1.days || []).filter(function (x) { return x.id === d.sub; })[0];
        if (dd) daySheet(md1, dd);
        break;
      }
      case 'plan-visit': visitSheet({ planned: true }); break;
      case 'edit-visit': { var v0 = MJ.byId(db.visits, id); if (v0) { if (v0.groupId !== App.ui.groupId) setGroup(v0.groupId, true); visitSheet({ visit: v0 }); } break; }
      case 'add-prayer': prayerSheet({ memberId: id }); break;
      case 'edit-prayer': { var p1 = MJ.byId(db.prayers, id); if (p1) prayerSheet({ prayer: p1 }); break; }
      case 'toggle-step': { var m1 = MJ.byId(db.members, id); m1.steps[d.v] = m1.steps[d.v] ? '' : MJ.todayISO(); save(); refresh(); break; }
      case 'focus-phone': { var ph = $('#member-phone'); if (ph) { ph.scrollIntoView({ block: 'center' }); ph.focus(); } break; }
      case 'del-member': {
        var m2 = MJ.byId(db.members, id);
        confirmSheet('목원 삭제', esc(m2.name) + '님을 삭제합니다. 출석 기록에서도 빠집니다. 다른 목장으로 옮기거나 쉬는 중이라면 삭제 대신 상태를 "이적"·"쉼"으로 바꾸는 것을 권합니다.', '삭제', true).then(function (ok) {
          if (!ok) return;
          deleteWithUndo(m2.name + '님을 삭제했습니다', function () {
            db.members = db.members.filter(function (m) { return m.id !== id; });
            db.meetings.forEach(function (mtx) { delete mtx.attend[id]; mtx.visitors.forEach(function (v) { if (v.memberId === id) v.memberId = ''; }); });
            db.prayers.forEach(function (p) { if (p.memberId === id) p.memberId = ''; });
            db.visits.forEach(function (v) { if (v.memberId === id) v.memberId = ''; });
            db.vips.forEach(function (v) { if (v.memberId === id) v.memberId = ''; if (v.joinedMemberId === id) v.joinedMemberId = ''; });
            go('#/members');
          });
        }); break;
      }
      case 'prayer-tab': App.ui.prayerTab = d.v; refresh(); break;
      case 'pray-now': prayNow(); break;
      case 'care-all': App.ui.careAll = true; refresh(); break;
      case 'report-type': App.ui.report.type = d.v; refresh(); break;
      case 'report-share': { var r1 = App.currentReport(); if (!r1.empty) shareText(r1.title, r1.text); break; }
      case 'report-copy': { var r2 = App.currentReport(); if (!r2.empty) copyText(r2.text).then(function (ok) { toast(ok ? '복사했습니다' : '복사하지 못했습니다. 파일로 저장해 주세요'); }); break; }
      case 'report-download': { var r3 = App.currentReport(); if (!r3.empty) { download(r3.text, r3.filename, r3.filename.slice(-3) === '.md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8'); toast('저장했습니다: ' + r3.filename); } break; }
      case 'report-print': { var r4 = App.currentReport(); if (!r4.empty) printMd(r4.title, r4.text); break; }
      case 'tpl-reset': db.settings.templates[d.v] = MJ.DEFAULT_TEMPLATES[d.v]; save(); refresh(); toast('기본 문구로 되돌렸습니다'); break;
      case 'new-group': groupSheet(null); break;
      case 'edit-group': groupSheet(MJ.byId(db.groups, id)); break;
      case 'switch-group': setGroup(id); toast(MJ.byId(db.groups, id).name + '을(를) 엽니다'); break;
      case 'set-font': db.settings.fontScale = Number(d.v); save(); applyLook(); refresh(); break;
      case 'set-theme': db.settings.theme = d.v; save(); applyLook(); refresh(); break;
      case 'set-season': db.settings.seasonMode = d.v; save(); applyLook(); refresh(); break;
      case 'set-cadence': db.settings.cadenceDays = Number(d.v); save(); refresh(); break;
      case 'set-lock-after': db.settings.lock.after = Number(d.v); save(); refresh(); break;
      case 'change-pin': verifySheet('PIN 바꾸기', function () { pinSheet(); }); break;
      case 'backup': download(JSON.stringify(backupObj(), null, 1), backupName(), 'application/json'); markBackup(); toast('백업 파일을 저장했습니다'); break;
      case 'backup-share': shareFile(JSON.stringify(backupObj()), backupName(), 'application/json').then(function (ok) { if (ok) markBackup(); }); break;
      case 'backup-enc':
        openSheet('암호 걸어 백업', '<p class="confirm-text">비밀번호를 잊으면 이 백업은 누구도 열 수 없습니다. 6자 이상으로 정해 주세요.</p>' +
          V.field('비밀번호', '<input class="input" type="password" name="a" autocomplete="new-password" autofocus>') + V.field('한 번 더', '<input class="input" type="password" name="b" autocomplete="new-password">'), function (f) {
          if ((f.a || '').length < 6) { toast('6자 이상으로 정해 주세요'); return false; }
          if (f.a !== f.b) { toast('두 번 입력한 비밀번호가 다릅니다'); return false; }
          MJ.Security.encryptJSON(backupObj(), f.a).then(function (env) { download(JSON.stringify(env), backupName(true), 'application/json'); markBackup(); toast('암호 백업을 저장했습니다'); });
        }, { ok: '암호 백업 저장' }); break;
      case 'export-csv': { var gg = App.curGroup(); download(MJ.Reports.membersCSV(db, gg ? gg.id : ''), MJ.Reports.safeName('목원명단-' + (gg ? gg.name : '전체')) + '.csv', 'text/csv;charset=utf-8'); toast('명단을 저장했습니다'); break; }
      case 'export-ics': download(MJ.Reports.ics(db), '목장수첩-캘린더.ics', 'text/calendar;charset=utf-8'); toast('캘린더 파일을 저장했습니다. 열어서 캘린더에 추가하세요'); break;
      case 'persist': MJ.Store.persist().then(function (r) { toast(r ? '이 기기에서 기록을 오래 보관하도록 요청했습니다' : '이 브라우저는 요청을 받지 않았습니다. 홈 화면에 설치하면 더 안전합니다'); }); break;
      case 'sample':
        (db.members.length ? confirmSheet('샘플 데이터', '지금 기록을 가상의 샘플 기록으로 바꿉니다. (아래 "되돌리기"로 복구할 수 있습니다)', '샘플 불러오기') : Promise.resolve(true)).then(function (ok) {
          if (!ok) return;
          var snap = snapshot(), lock = db.settings.lock;
          App.db = MJ.normalize(MJ.Sample.build()); App.db.settings.lock = lock; App.ui.groupId = App.db.groups[0].id;
          flush(); applyLook(); go('#/');
          toast('샘플을 불러왔습니다 (가상 인물)', '되돌리기', function () { restoreSnap(snap); });
        }); break;
      case 'reset':
        openSheet('모든 기록 지우기', '<p class="confirm-text">이 기기의 목장·목원·모임·기도·돌봄 기록을 모두 지웁니다. 지우기 전에 백업 파일을 저장해 두세요. 계속하려면 아래에 <b>삭제</b>라고 적어 주세요.</p>' +
          '<input class="input" name="w" autocomplete="off" autofocus>', function (f) {
          if ((f.w || '').trim() !== '삭제') { toast('"삭제"라고 적어 주세요'); return false; }
          var snap = snapshot();
          App.db = MJ.emptyDB(); App.ui.groupId = null; flush(); applyLook(); go('#/');
          toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); });
        }, { ok: '모두 지우기' }); break;
      case 'install':
        if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; refresh(); }); } break;
    }
  }
  function focusLast(sel) { setTimeout(function () { var all = $$(sel); if (all.length) { var el = all[all.length - 1]; el.focus(); el.scrollIntoView({ block: 'center' }); } }, 50); }

  function onSheetAct(el) {
    var act = el.getAttribute('data-sheet-act'), id = el.getAttribute('data-id'), db = App.db;
    switch (act) {
      case 'pick': closeSheet(); setGroup(id); break;
      case 'go-groups': closeSheet(); go('#/groups'); break;
      case 'tpl': {
        App._msg.key = el.dataset.v;
        $$('[data-sheet-act="tpl"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); });
        $('#msg-text').value = App._msg.text(el.dataset.v); break;
      }
      case 'msg-sms': { var href = MJ.smsHref(App._msg.m.phone, $('#msg-text').value); afterMessage(); closeSheet(); location.href = href; setTimeout(refresh, 300); break; }
      case 'msg-share': { var t = $('#msg-text').value; shareText('메시지', t).then(function (ok) { if (ok) { afterMessage(); closeSheet(); refresh(); } }); break; }
      case 'msg-copy': copyText($('#msg-text').value).then(function (ok) { toast(ok ? '복사했습니다' : '복사하지 못했습니다'); if (ok) { afterMessage(); closeSheet(); refresh(); } }); break;
      case 'bulk-send': bulkSend(el); break;
      case 'photo-new': { var pm = MJ.byId(db.members, id); closeSheet(); if (pm) pickPhoto(pm, true); break; }
      case 'photo-del': {
        var pd = MJ.byId(db.members, id); closeSheet();
        if (pd) deleteWithUndo(pd.name + '님 사진을 지웠습니다', function () { pd.photo = ''; refresh(); });
        break;
      }
      case 'visit-del': closeSheet(); deleteWithUndo('기록을 삭제했습니다', function () { db.visits = db.visits.filter(function (v) { return v.id !== id; }); refresh(); }); break;
      case 'visit-done': { var v = MJ.byId(db.visits, id); v.planned = false; v.date = MJ.todayISO(); closeSheet(); save(); visitSheet({ visit: v }); break; }
      case 'vip-log-del': {
        var vx = MJ.byId(db.vips, id); closeSheet();
        if (vx) deleteWithUndo('기록을 삭제했습니다', function () { vx.log = vx.log.filter(function (l) { return l.id !== el.getAttribute('data-sub'); }); refresh(); });
        break;
      }
      case 'day-del': {
        var mx = MJ.byId(db.members, id); closeSheet();
        if (mx) deleteWithUndo('특별한 날을 지웠습니다', function () { mx.days = (mx.days || []).filter(function (x) { return x.id !== el.getAttribute('data-sub'); }); refresh(); });
        break;
      }
      case 'prayer-del': closeSheet(); deleteWithUndo('기도제목을 삭제했습니다', function () { db.prayers = db.prayers.filter(function (p) { return p.id !== id; }); refresh(); }); break;
      case 'group-del': {
        var g = MJ.byId(db.groups, id); closeSheet();
        confirmSheet('목장 삭제', esc(g.name) + '과(와) 그 목장의 목원·모임·기도·돌봄 기록을 모두 삭제합니다.', '삭제', true).then(function (ok) {
          if (!ok) return;
          deleteWithUndo(g.name + '을(를) 삭제했습니다', function () {
            ['members', 'meetings', 'prayers', 'visits', 'vips'].forEach(function (k) { db[k] = db[k].filter(function (x) { return x.groupId !== id; }); });
            db.groups = db.groups.filter(function (x) { return x.id !== id; });
            App.ui.groupId = db.groups[0] ? db.groups[0].id : null; refresh();
          });
        }); break;
      }
    }
  }

  /* ---------------------------------------------------------------- input binding */
  function applyBind(el) {
    var parts = el.getAttribute('data-bind').split('.'), kind = parts[0], key = parts[1], id = el.getAttribute('data-id'), sub = el.getAttribute('data-sub');
    var val = el.type === 'checkbox' ? el.checked : el.value, db = App.db, obj = null;
    if (kind === 'meeting') obj = MJ.byId(db.meetings, id);
    else if (kind === 'member') obj = MJ.byId(db.members, id);
    else if (kind === 'prayer') obj = MJ.byId(db.prayers, id);
    else if (kind === 'vip') obj = MJ.byId(db.vips, id);
    else if (kind === 'settings') obj = db.settings;
    else if (kind === 'template') obj = db.settings.templates;
    else if (kind === 'visitor' || kind === 'task') {
      var mt = MJ.byId(db.meetings, id); if (!mt) return;
      obj = (kind === 'visitor' ? mt.visitors : mt.nextWeek).filter(function (x) { return x.id === sub; })[0];
    }
    if (!obj) return;
    if (key === 'cadence') val = Number(val);
    if (kind === 'meeting' && key === 'date' && val) {
      db.prayers.forEach(function (p) { if (p.meetingId === obj.id) p.date = val; });
    }
    obj[key] = val;
    save();
  }
  function onInput(e) {
    var el = e.target;
    if (el.id === 'member-q') { App.ui.memberQuery = el.value; var pos = el.selectionStart; refresh(); var n = $('#member-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } return; }
    if (el.hasAttribute('data-bind') && el.type !== 'checkbox' && el.tagName !== 'SELECT') applyBind(el);
  }
  function onChange(e) {
    var el = e.target;
    if (el.closest('#sheet')) return;
    if (el.hasAttribute('data-bind')) {
      applyBind(el);
      if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'date') {
        if (el.getAttribute('data-bind') === 'meeting.date' || el.getAttribute('data-bind').indexOf('member.') === 0 || el.type === 'checkbox') refresh();
      }
      return;
    }
    var act = el.getAttribute('data-act-change');
    if (!act) return;
    var o = App.ui.report;
    if (act === 'report-meeting') { o.meetingId = el.value; refresh(); }
    else if (act === 'report-month') { o.month = el.value || MJ.monthKey(MJ.todayISO()); refresh(); }
    else if (act === 'report-member') { o.memberId = el.value; refresh(); }
    else if (act === 'restore') { if (el.files[0]) handleRestoreFile(el.files[0]); el.value = ''; }
    else if (act === 'import-csv') {
      var file = el.files[0]; el.value = ''; if (!file) return;
      var g = App.curGroup(); if (!g) { toast('목장을 먼저 만들어 주세요'); return; }
      readFile(file).then(function (txt) {
        var list = MJ.Reports.membersFromCSV(txt, g.id);
        if (!list.length) { toast('명단을 찾지 못했습니다. 첫 열에 이름이 있는지 확인해 주세요'); return; }
        var names = MJ.groupMembers(App.db, g.id, { all: true }).map(function (m) { return m.name; });
        var fresh = list.filter(function (m) { return names.indexOf(m.name) < 0; });
        confirmSheet('명단 불러오기', esc(g.name) + '에 ' + fresh.length + '명을 추가합니다' + (list.length - fresh.length ? ' (이미 있는 이름 ' + (list.length - fresh.length) + '명은 건너뜀)' : '') + '.<br><small>' + esc(fresh.slice(0, 8).map(function (m) { return m.name; }).join(', ') + (fresh.length > 8 ? ' …' : '')) + '</small>', '추가하기').then(function (ok) {
          if (!ok) return;
          var snap = snapshot();
          App.db.members = App.db.members.concat(fresh);
          App.db = MJ.normalize(App.db);
          flush(); go('#/members');
          toast(fresh.length + '명을 추가했습니다', '되돌리기', function () { restoreSnap(snap); });
        });
      });
    }
    else if (act === 'lock-toggle') {
      if (el.checked) { el.checked = false; pinSheet(); }
      else { el.checked = true; verifySheet('잠금 끄기', function () { App.db.settings.lock = { enabled: false, hash: '', salt: '', after: App.db.settings.lock.after }; flush(); refresh(); toast('잠금을 껐습니다'); }); }
    }
  }
  function onSubmit(e) {
    var form = e.target;
    if (form.closest('#sheet')) {
      e.preventDefault();
      var fn = sheetSubmit;
      if (!fn) { closeSheet(); return; }
      var r = fn(formData(form));
      if (r !== false) { if (sheetSubmit === fn) closeSheet(); }
      return;
    }
    if (form.getAttribute('data-form') === 'onboard') {
      e.preventDefault();
      var f = formData(form);
      if (!(f.name || '').trim()) { toast('목장 이름을 적어 주세요'); return; }
      var g = { id: MJ.uid('g'), name: f.name.trim(), weekday: f.weekday, time: f.time, place: '', leader: (f.leader || '').trim(), phone: '', note: '' };
      App.db.groups.push(g);
      if (f.church) App.db.settings.church = f.church.trim();
      App.db.settings.onboarded = true;
      if (g.leader) App.db.members.push(MJ.normalize({ groups: [g], members: [{ groupId: g.id, name: g.leader, role: '목자', joined: MJ.todayISO() }] }).members[0]);
      App.ui.groupId = g.id;
      flush(); MJ.Store.persist(); render(true);
      toast('목장을 만들었습니다. 목원 탭에서 목원을 추가해 주세요', '목원 추가', function () { go('#/members'); setTimeout(function () { newMemberSheet(); }, 120); });
    }
  }

  /* ---------------------------------------------------------------- PWA */
  function setupPWA() {
    root.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.installPrompt = e; if (App.route.name === 'home') refresh(); });
    root.addEventListener('appinstalled', function () { App.installPrompt = null; toast('홈 화면에 설치했습니다'); });
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function ask(w) {
        toast('새 버전이 준비되었습니다', '업데이트', function () { w.postMessage('skipWaiting'); });
      }
      if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var w = reg.installing;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); });
      });
    }).catch(function () {});
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (reloading) return; reloading = true; flush().then(function () { location.reload(); }); });
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('submit', onSubmit);
    $('#pray').addEventListener('click', onPray);
    $('#pray').addEventListener('close', function () { if (pray && !$('#sheet').open) { pray = null; refresh(); } });
    $('#sheet').addEventListener('click', function (e) { if (e.target === $('#sheet')) closeSheet(); });
    root.addEventListener('hashchange', function () { closeSheet(); render(true); });
    if (root.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { applyLook(); });
    root.addEventListener('pagehide', function () { if (MJ.Store.hasPending()) MJ.Store.flush(App.db); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && MJ.Store.hasPending()) MJ.Store.flush(App.db); });
    MJ.Store.on(function (kind) { if (kind === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });

    MJ.Store.load().then(function (res) {
      App.db = res.data;
      var saved = null; try { saved = localStorage.getItem(GROUP_KEY); } catch (e) {}
      App.ui.groupId = MJ.byId(App.db.groups, saved) ? saved : (App.db.groups[0] ? App.db.groups[0].id : null);
      applyLook();
      if (App.db.settings.lock.enabled) showLock();
      render(true);
      if (res.migrated) { flush(); toast('1.0 버전 기록을 2.0으로 옮겼습니다'); }
      setupPWA();
      setInterval(function () { var before = App.season && App.season.label; applyLook(); if (App.season.label !== before) refresh(); }, 60 * 60 * 1000);
    });
  }

  App._test = { createMeeting: createMeeting, applyBind: applyBind, prayNow: prayNow, doRestore: doRestore, refresh: refresh, offerVipConvert: offerVipConvert };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
