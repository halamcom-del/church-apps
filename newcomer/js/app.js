/* =========================================================================
   새가족 돌봄 2.3 — app (상태 · 라우터 · 이벤트 · 시트 · 잠금 · 데스크 모드 · PWA)
   ========================================================================= */
(function (root) {
  'use strict';
  var NC = root.NC, esc = NC.esc, I = NC.icon, V = NC.Views, R = NC.Reports;
  var VERSION = '2.5.0';
  var WIDE_Q = '(min-width: 1100px)';

  var App = NC.App = {
    VERSION: VERSION, db: NC.emptyDB(), season: null, seasonFixed: false, installPrompt: null, wide: false,
    ui: {
      allAlerts: false, installDismissed: false,
      people: { q: '', stage: 'all', status: 'active', delayed: false, snoozed: false, sort: 'urgent', view: 'list', barnabas: '' },
      care: { tab: 'todo', type: 'all' },
      report: { range: 'month', withPrivate: false },
      desk: { thanks: '' },
      sunday: { date: '' }
    },
    route: { name: 'home', id: '', q: {} }
  };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  App.storeLabel = function () { var m = NC.Store.mode(); return m === 'indexeddb' ? '이 기기 (IndexedDB)' : m === 'localstorage' ? '이 기기 (브라우저 저장소)' : '임시 메모리 — 창을 닫으면 사라짐'; };
  function save() { NC.Store.save(App.db); }
  function flush() { return NC.Store.flush(App.db).catch(function () { toast('저장하지 못했습니다. 백업 파일을 받아 두세요.'); }); }
  function snapshot() { return JSON.stringify(App.db); }
  function restoreSnap(s) { var lock = App.db.settings.lock; App.db = NC.normalize(JSON.parse(s)); App.db.settings.lock = lock; flush(); applyLook(); render(); toast('되돌렸습니다'); }
  function withUndo(msg, fn) { var snap = snapshot(); fn(); flush(); render(); toast(msg, '되돌리기', function () { restoreSnap(snap); }); }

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
    var dark = s.theme === 'dark' || (s.theme === 'device' && root.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    html.setAttribute('data-theme', dark ? 'dark' : 'light');
    html.style.setProperty('--fs', s.fontScale);
    App.season = root.Liturgy.seasonOf(NC.now(), s.seasonMode === 'general' ? 'general' : 'creation');
    App.seasonFixed = s.seasonMode === 'fixed';
    /* 앱 색은 css/face.css가 정하고, 절기 색은 작은 표시에만 */
    html.style.setProperty('--lit', App.season.band);
    html.style.setProperty('--lit-tint', App.season.tint);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#123844' : '#CFE6EC');
  }

  /* ---------------------------------------------------------------- router */
  function parseRoute() {
    var h = (location.hash || '#/').replace(/^#\/?/, ''), qi = h.indexOf('?'), q = {};
    if (qi >= 0) { h.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[p[0]] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, qi); }
    var p = h.split('/');
    return { name: p[0] || 'home', id: decodeURIComponent(p[1] || ''), q: q };
  }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }
  App.go = go;

  var TABS = [['home', '#/', 'home', '홈'], ['people', '#/people', 'users', '새가족'], ['care', '#/care', 'house', '심방'], ['reports', '#/reports', 'chart', '보고'], ['more', '#/more', 'more', '더보기']];
  var TAB_OF = { home: 'home', people: 'people', n: 'people', care: 'care', reports: 'reports' };
  function renderTabbar() {
    var cur = TAB_OF[App.route.name] || 'more';
    var n = NC.computeAlerts(App.db).filter(function (a) { return a.sev === 'danger'; }).length;
    $('#tabbar').innerHTML = TABS.map(function (t) {
      return '<a href="' + t[1] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + I(t[2]) + '<span>' + t[3] + '</span>' + (t[0] === 'home' && n ? '<b class="dot" aria-label="늦어진 일 ' + n + '건">' + n + '</b>' : '') + '</a>';
    }).join('');
    if (navigator.setAppBadge) { try { if (n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } catch (e) {} }
  }
  function render(scrollTop) {
    App.route = parseRoute();
    var r = App.route, db = App.db, html;
    document.body.classList.toggle('desk-on', r.name === 'desk');
    if (r.name === 'desk' && db.settings.onboarded) App.deskOn = true;
    if (r.name === 'n') {
      var n = NC.byId(db.newcomers, r.id);
      if (!n) return go('#/people');
      html = V.person(n);
    } else {
      if (r.name === 'people' && r.q.stage) { App.ui.people.stage = NC.STAGE_KEYS.indexOf(r.q.stage) >= 0 ? r.q.stage : 'all'; App.ui.people.status = 'active'; App.ui.people.snoozed = false; }
      if (r.name === 'people' && r.q.snoozed) { App.ui.people.snoozed = true; App.ui.people.stage = 'all'; App.ui.people.status = 'active'; App.ui.people.delayed = false; App.ui.people.q = ''; history.replaceState(null, '', '#/people'); }
      var fn = V[r.name] || V.home;
      if (r.name === 'desk' && !db.settings.onboarded) fn = V.home;
      html = fn();
    }
    var y = root.scrollY;
    $('#app').innerHTML = html;
    if (r.name !== 'desk') renderTabbar(); else $('#tabbar').innerHTML = '';
    var h1 = $('#app h1');
    document.title = (r.name === 'desk' ? '안내 데스크 · ' : r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + '새가족 돌봄';
    root.scrollTo(0, scrollTop ? 0 : y);
  }
  App.render = render;
  function refresh() { render(false); }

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
    setTimeout(function () { var f = $('[autofocus]', d); if (f) f.focus(); }, 60);
    return d;
  }
  function closeSheet() { var d = $('#sheet'); if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } sheetSubmit = null; }
  App.openSheet = openSheet; App.closeSheet = closeSheet;
  function formData(form) {
    var o = {};
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') {
        if ($$('input[type="checkbox"][name="' + el.name + '"]', form).length > 1) { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); }
        else o[el.name] = el.checked;
      } else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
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
  var F = V.field;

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
      return navigator.share({ title: title, text: text }).then(function () { return true; }, function (e) {
        if (e && e.name === 'AbortError') return false;
        return copyText(text).then(function (ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); return ok; });
      });
    }
    return copyText(text).then(function (ok) { toast(ok ? '복사했습니다. 카톡에 붙여 넣으세요' : '복사하지 못했습니다'); return ok; });
  }
  function download(text, filename, mime) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain;charset=utf-8' }));
    a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function shareFile(text, filename, mime) {
    try {
      var file = new File([text], filename, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: filename }).then(function () { return true; }, function (e) { return !(e && e.name === 'AbortError') ? (download(text, filename, mime), true) : false; });
      }
    } catch (e) {}
    download(text, filename, mime); toast('파일로 저장했습니다: ' + filename);
    return Promise.resolve(true);
  }
  function printHtml(html) {
    $('#printRoot').innerHTML = html;
    document.body.classList.add('printing');
    setTimeout(function () { root.print(); }, 80);
  }
  root.addEventListener('afterprint', function () { document.body.classList.remove('printing'); });
  function readFile(file) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(file, 'utf-8'); });
  }

  /* ---------------------------------------------------------------- 시트: 새가족 등록 */
  /* 가족 줄 읽기: fam_name_0, fam_rel_0 … */
  function famMembers(f) {
    var out = [];
    for (var i = 0; i < 12; i++) {
      var nm = (f['fam_name_' + i] || '').trim();
      if (!nm) continue;
      out.push({ name: nm, relation: f['fam_rel_' + i] || '기타', phone: (f['fam_phone_' + i] || '').trim(), birthYear: (f['fam_by_' + i] || '').replace(/\D/g, '').slice(0, 4) });
    }
    return out;
  }
  function wireFamRows(d) {
    var on = $('[name="famOn"]', d), box = $('.fam-rows', d);
    if (!on || !box) return;
    var sync = function () { box.hidden = !on.checked; if (on.checked) { var x = $('[name="fam_name_0"]', d); if (x && !x.value) x.focus(); } };
    on.addEventListener('change', sync); box.hidden = !on.checked;
  }
  function newNcSheet(pre) {
    pre = pre || {};
    var body = F('이름 <em>*</em>', '<input class="input" name="name" autofocus autocomplete="off" placeholder="예: 홍길동" value="' + esc(pre.name || '') + '">') +
      '<div class="row2">' + F('연락처', '<input class="input" name="phone" type="tel" inputmode="tel" placeholder="010-0000-0000">') + F('처음 오신 날', '<input class="input" name="date" type="date" value="' + esc(NC.todayISO()) + '">') + '</div>' +
      '<div class="field"><span>방문 경로</span>' + V.radios('source', NC.SOURCES, '') + '</div>' +
      F('인도한 분 (있다면)', '<input class="input" name="referrer" list="dl-barnabas" autocomplete="off" placeholder="초대하거나 데려온 분 이름">') +
      '<div class="field"><span>신앙</span>' + V.radios('faith', NC.FAITHS, '') + '</div>' +
      F('오시게 된 계기', '<textarea class="textarea" name="whyCame" rows="2" placeholder="방문 동기 — 나중에 정착률 분석에 쓰입니다"></textarea>') +
      F('담당 바나바', '<input class="input" name="barnabas" list="dl-barnabas" placeholder="정하지 않았으면 비워 두세요">') +
      '<div class="field"><span>자녀 교육부서</span>' + V.checks('childrenDept', NC.DEPTS) + '</div>' +
      '<label class="toggle-row"><span><b>가족 함께 등록</b><small>배우자·자녀를 한 분씩 따로 등록하고 가족으로 묶습니다</small></span><span class="switch"><input type="checkbox" name="famOn"><span></span></span></label>' +
      '<div class="fam-rows" hidden>' + V.famRow(0) + V.famRow(1) + '<button class="btn ghost sm" type="button" data-sheet-act="fam-row">' + I('plus', 'sm') + '한 사람 더</button>' +
      '<p class="hint">처음 오신 날·경로·인도한 분·바나바는 가족 모두에게 같이 들어갑니다. 기도제목·메모는 한 분씩 따로 적어 주세요.</p></div>' + V.datalists();
    var d = openSheet('새가족 등록', body, function (f) {
      if (!(f.name || '').trim()) { toast('이름을 적어 주세요'); return false; }
      var dup = NC.samePerson(App.db, f.name, f.phone);
      var list = NC.newFamily(App.db, f, f.famOn ? famMembers(f) : []), n = list[0];
      list.forEach(function (x) { App.db.newcomers.push(x); });
      flush();
      go('#/n/' + n.id);
      if (dup) toast('같은 이름이 이미 있습니다. 같은 분이면 하나를 지워 주세요', '먼저 분 보기', function () { go('#/n/' + dup.id); });
      else toast(list.length > 1 ? n.name + '님 가족 ' + list.length + '명을 등록했습니다' : n.name + '님을 등록했습니다', '환영 문자', function () { messageSheet(n, 'welcome'); });
    }, { ok: '등록하기' });
    wireFamRows(d);
  }
  /* 이미 등록한 분에게 가족 더하기: 새로 등록하거나, 등록된 분과 잇기 */
  function famAddSheet(n) {
    var db = App.db, others = db.newcomers.filter(function (m) { return m.id !== n.id && (!n.familyId || m.familyId !== n.familyId); })
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); });
    var body = '<div class="field"><span>어떻게 할까요</span>' + V.radios('how', [{ k: 'new', label: '새로 등록' }, { k: 'link', label: '이미 등록한 분과 잇기' }], 'new').replace('class="chips"', 'class="chips" data-fam-how') + '</div>' +
      '<div class="fam-new">' + V.famRow(0) + '<p class="hint">' + esc(n.name) + '님과 같은 날·같은 경로로 등록합니다.</p></div>' +
      '<div class="fam-link" hidden>' + F('누구와 잇나요', '<select class="select" name="other"><option value="">고르기</option>' + others.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + ' · ' + esc(NC.fmtShort(m.registeredAt)) + ' 등록</option>'; }).join('') + '</select>') +
      F(esc(n.name) + '님과의 관계', V.relSel('linkRel', '배우자')) + '</div>';
    var d = openSheet(esc(n.name) + '님 가족', body, function (f) {
      if (f.how === 'link') {
        var o = NC.byId(db.newcomers, f.other);
        if (!o) { toast('이을 분을 골라 주세요'); return false; }
        withUndo(o.name + '님을 가족으로 이었습니다', function () { NC.linkFamily(db, n, o, f.linkRel); });
        return;
      }
      var mem = famMembers(f);
      if (!mem.length) { toast('이름을 적어 주세요'); return false; }
      withUndo(mem[0].name + '님을 가족으로 등록했습니다', function () {
        var src = { date: NC.dayOf(n.registeredAt), source: n.source, referrer: n.referrer, barnabas: n.barnabas, area: n.area };
        var m = NC.newFamily(db, Object.assign({ name: '_' }, src), mem)[1];
        if (!n.familyId) { n.familyId = NC.uid('fam'); n.relation = n.relation || '본인'; }
        m.familyId = n.familyId; m.family = n.name + '님의 ' + m.relation; m.registeredAt = m.stageEnteredAt = n.registeredAt;
        db.newcomers.push(m);
      });
    }, { ok: '더하기' });
    var sync = function () { var how = ($('[data-fam-how] input:checked', d) || {}).value; $('.fam-new', d).hidden = how === 'link'; $('.fam-link', d).hidden = how !== 'link'; };
    $$('[data-fam-how] input', d).forEach(function (r) { r.addEventListener('change', sync); });
    sync();
  }

  /* ---------------------------------------------------------------- 시트: 다시 알려 주기 */
  var SNOOZE_REASONS = ['출장·여행', '출산·몸조리', '병환·입원', '이사 준비', '본인이 시간을 원함', '시험·바쁜 시기'];
  function snoozeSheet(n) {
    var fam = NC.familyOf(App.db, n).filter(function (m) { return m.status === 'active'; });
    var cur = NC.isSnoozed(n) ? n.snoozeUntil : '';
    var body = '<p class="confirm-text">정한 날까지 홈 알림에서 빼 두었다가, 그날 "미뤄 둔 분"으로 다시 알려 드립니다.</p>' +
      '<div class="field"><span>언제 다시 알려 드릴까요</span>' + V.radios('when', [{ k: '1w', label: '1주 뒤' }, { k: '2w', label: '2주 뒤' }, { k: '1m', label: '1달 뒤' }, { k: 'date', label: '날짜 고르기' }], cur ? 'date' : '2w').replace('class="chips"', 'class="chips" data-when') + '</div>' +
      F('날짜', '<input class="input" type="date" name="date" min="' + esc(NC.addDays(NC.todayISO(), 1)) + '" value="' + esc(cur || NC.addDays(NC.todayISO(), 14)) + '">', 'snz-date') +
      F('사유 (선택)', '<input class="input" name="reason" list="dl-snz" autocomplete="off" value="' + esc(n.snoozeReason) + '" placeholder="예: 해외 출장, 출산 뒤 몸조리">') +
      '<datalist id="dl-snz">' + SNOOZE_REASONS.map(function (r) { return '<option value="' + esc(r) + '">'; }).join('') + '</datalist>' +
      (fam.length ? '<label class="toggle-row"><span><b>가족도 함께 미루기</b><small>' + esc(fam.map(function (m) { return m.name; }).join(', ')) + '</small></span><span class="switch"><input type="checkbox" name="withFam" checked><span></span></span></label>' : '');
    var d = openSheet(esc(n.name) + ' — 다시 알려 주기', body, function (f) {
      var until = NC.snoozeUntilOf(f.when, f.date);
      if (!until || until <= NC.todayISO()) { toast('내일 이후 날짜를 골라 주세요'); return false; }
      var list = [n].concat(f.withFam ? fam : []);
      withUndo((list.length > 1 ? n.name + '님 가족' : n.name + '님') + ' · ' + NC.fmtMD(until) + '에 다시 알려 드립니다', function () {
        list.forEach(function (m) { NC.snoozeNewcomer(m, until, f.reason, App.db.settings.pastor); });
      });
    }, { ok: '미뤄 두기' });
    var sync = function () { var w = ($('[data-when] input:checked', d) || {}).value; $('.snz-date', d).hidden = w !== 'date'; };
    $$('[data-when] input', d).forEach(function (r) { r.addEventListener('change', sync); });
    sync();
  }

  /* ---------------------------------------------------------------- 시트: 연락·기록 */
  var LOG_KINDS = [
    { k: 'call_ok', label: '전화 — 받음', a: { type: 'call', connected: true } },
    { k: 'call_miss', label: '전화 — 안 받음', a: { type: 'call', connected: false } },
    { k: 'text', label: '문자·카톡', a: { type: 'text' } },
    { k: 'visit_ok', label: '방문 — 만남', a: { type: 'visit', visited: true } },
    { k: 'visit_miss', label: '방문 — 못 만남', a: { type: 'visit', visited: false } },
    { k: 'letter', label: '손편지·카드', a: { type: 'letter' } },
    { k: 'other', label: '기타 (교회에서 인사 등)', a: { type: 'other', connected: true } },
    { k: 'note', label: '메모만', a: { type: 'note' } }
  ];
  /* 누가 연락했나: 담당자 / 바나바 / 다른 분 */
  function whoField(n, name) {
    var me = App.db.settings.pastor || '담당자', opts = [{ k: 'me', label: me }];
    if (n.barnabas) opts.push({ k: 'barnabas', label: '바나바 ' + n.barnabas });
    opts.push({ k: 'other', label: '다른 분' });
    return '<div class="field"><span>누가</span>' + V.radios(name || 'who', opts, 'me') + '<input class="input who-other" name="byOther" list="dl-visitor" placeholder="다른 분이면 이름" autocomplete="off"></div>';
  }
  function whoOf(n, f) {
    if (f.who === 'barnabas' && n.barnabas) return n.barnabas;
    if (f.who === 'other') return (f.byOther || '').trim() || '다른 분';
    return App.db.settings.pastor;
  }
  function famToggle(n, label) {
    var fam = NC.familyOf(App.db, n).filter(function (m) { return m.status !== 'left'; });
    if (!fam.length) return '';
    return '<label class="toggle-row"><span><b>' + (label || '가족 모두에게 기록') + '</b><small>' + esc(fam.map(function (m) { return m.name; }).join(', ')) + ' — 집 전화·가족 방문처럼 함께 연락했을 때</small></span><span class="switch"><input type="checkbox" name="withFam" id="with-fam"><span></span></span></label>';
  }
  function movedMsg(n, r, base) {
    if (r && r.moved && r.moved.length) return base + ' · ' + NC.stageOf(r.moved[r.moved.length - 1]).label + ' 단계로 넘어갔습니다';
    return base;
  }
  function doLog(n, a, base, withFam) {
    var snap = snapshot();
    var r = NC.logActivityFamily(App.db, n, a, !!withFam);
    flush(); refresh();
    var extra = r && r.family && r.family.length ? ' (가족 ' + r.family.length + '명도)' : '';
    toast(movedMsg(n, r, (base || '기록했습니다') + extra), '되돌리기', function () { restoreSnap(snap); });
  }
  function logSheet(n, kind) {
    var now = NC.now(), hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    var body = '<div class="field"><span>무엇을 했나요</span>' + V.radios('kind', LOG_KINDS, kind || 'call_ok') + '</div>' +
      '<div class="row2">' + F('날짜', '<input class="input" type="date" name="date" value="' + esc(NC.todayISO()) + '">') + F('시각', '<input class="input" type="time" name="time" value="' + hm + '">') + '</div>' +
      whoField(n) + famToggle(n) +
      F('나눈 이야기 (선택)', '<textarea class="textarea" name="note" rows="3" placeholder="다음에 기억할 것"></textarea>') + V.datalists() +
      '<p class="hint">전화를 받으셨거나 문자·카드를 보냈거나 만나야 "연락이 닿음"으로 칩니다. 받지 않은 전화도 기록해 두면 몇 번 시도했는지 보입니다.</p>';
    openSheet(esc(n.name) + ' — 연락 기록', body, function (f) {
      var k = LOG_KINDS.filter(function (x) { return x.k === f.kind; })[0] || LOG_KINDS[0];
      var a = Object.assign({}, k.a, { note: (f.note || '').trim(), by: whoOf(n, f) });
      var day = f.date || NC.todayISO(), tm = /^\d{1,2}:\d{2}$/.test(f.time || '') ? f.time.split(':') : null;
      if (day !== NC.todayISO() || tm) {
        var d = NC.parseISO(day);
        if (tm) d.setHours(Number(tm[0]), Number(tm[1]), 0, 0); else d.setHours(12, 0, 0, 0);
        if (d.getTime() <= NC.now().getTime() + 60000) a.at = d.toISOString();
      }
      doLog(n, a, '', f.withFam);
    }, { ok: '기록하기' });
  }
  function callResultSheet(n) {
    openSheet(esc(n.name) + '님께 전화', '<p class="confirm-text">통화는 어떠셨나요? 한 번 누르면 기록됩니다.</p>' + whoField(n) + famToggle(n) +
      F('나눈 이야기 (선택)', '<textarea class="textarea" name="note" rows="2" id="call-note"></textarea>') +
      '<div class="share-grid three"><button class="btn primary" type="button" data-sheet-act="call-ok" data-id="' + esc(n.id) + '">' + I('check') + '받으셨어요</button>' +
      '<button class="btn" type="button" data-sheet-act="call-miss" data-id="' + esc(n.id) + '">안 받으셨어요</button>' +
      (n.phone ? '<button class="btn" type="button" data-sheet-act="call-miss-text" data-id="' + esc(n.id) + '">' + I('message', 'sm') + '안 받아서 문자</button>' : '') + '</div>', null);
  }
  function sheetForm() { var f = $('#sheet form'); return f ? formData(f) : {}; }
  function contactSheet(n) {
    openSheet(esc(n.name) + '님께 연락', '<p class="confirm-text">' + esc(NC.nextStep(App.db, n)) + '</p><div class="sheet-list">' +
      (n.phone ? '<a class="btn block" href="tel:' + esc(NC.phoneDigits(n.phone)) + '" data-sheet-act="dial" data-id="' + esc(n.id) + '">' + I('phone') + '전화 걸기 · ' + esc(n.phone) + '</a>' : '<p class="hint">연락처가 없습니다. 새가족 화면에서 적어 주세요.</p>') +
      '<button class="btn block" type="button" data-sheet-act="msg" data-id="' + esc(n.id) + '">' + I('message') + (n.stage === 'registered' ? '환영 문자 보내기' : '문자 보내기') + '</button>' +
      '<button class="btn block" type="button" data-sheet-act="log" data-id="' + esc(n.id) + '">' + I('note') + '연락한 것 기록만 하기</button>' +
      '<button class="btn ghost block" type="button" data-sheet-act="open-nc" data-id="' + esc(n.id) + '">' + I('right') + '새가족 화면 열기</button></div>', null);
  }
  var msgCtx = null;
  function messageSheet(n, key) {
    key = key || (NC.missedInRow(n) >= 2 || n.stage === 'settled' ? 'care' : n.stage === 'registered' ? 'welcome' : n.stage === 'contacted' || n.stage === 'education' ? 'education' : 'meet');
    function text(k) { return NC.fill(App.db.settings.templates[k], NC.templateVars(App.db, n)); }
    var body = '<div class="seg" role="group">' + Object.keys(NC.TEMPLATE_LABELS).map(function (k) { return '<button type="button" data-sheet-act="tpl" data-v="' + k + '" aria-pressed="' + (k === key) + '">' + NC.TEMPLATE_LABELS[k] + '</button>'; }).join('') + '</div>' +
      '<textarea class="textarea" rows="6" id="msg-text">' + esc(text(key)) + '</textarea>' +
      '<label class="toggle-row"><span><b>보낸 뒤 연락 기록 남기기</b><small>환영 연락 단계로 넘어가고 경보에서 빠집니다</small></span><span class="switch"><input type="checkbox" id="msg-log" checked><span></span></span></label>' + famToggle(n, '가족 모두에게 보낸 것으로 기록') +
      '<div class="share-grid">' + (n.phone ? '<button class="btn primary" type="button" data-sheet-act="msg-sms">' + I('message') + '문자 보내기</button>' : '') +
      '<button class="btn' + (n.phone ? '' : ' primary') + '" type="button" data-sheet-act="msg-share">' + I('share') + '카톡 등으로</button>' +
      '<button class="btn" type="button" data-sheet-act="msg-copy">' + I('copy') + '복사</button></div><p class="hint">문구는 더보기 → 문자 문구에서 바꿀 수 있습니다.</p>';
    openSheet(esc(n.name) + '님께 보내기', body, null);
    msgCtx = { n: n, key: key, text: text };
  }
  function afterMessage() {
    var c = msgCtx; if (!c) return;
    var box = $('#msg-log'), fam = $('#with-fam'), withFam = !!(fam && fam.checked);
    closeSheet();
    if (box && box.checked) doLog(c.n, { type: 'text', note: NC.TEMPLATE_LABELS[c.key] + ' 문자', by: App.db.settings.pastor }, '보낸 것을 기록했습니다', withFam);
  }
  function tlEditSheet(n, t) {
    openSheet('기록 고치기', '<p class="confirm-text"><b>' + esc(V.tlText(t)) + '</b> · ' + esc(NC.fmtMD(t.at)) + '</p>' +
      F('메모', '<textarea class="textarea" name="note" rows="3">' + esc(t.note) + '</textarea>') + F('누가', '<input class="input" name="by" value="' + esc(t.by) + '">') +
      (t.type === 'stage' ? '<p class="hint">단계 이동 기록입니다. 지워도 지금 단계는 바뀌지 않습니다.</p>' : ''), function (f) {
      t.note = (f.note || '').trim(); t.by = (f.by || '').trim(); n.updatedAt = NC.now().toISOString(); save(); refresh(); toast('고쳤습니다');
    }, { extra: '<button class="btn danger" type="button" data-sheet-act="tl-del" data-id="' + esc(n.id) + '" data-sub="' + esc(t.id) + '">' + I('trash') + '이 기록 지우기</button>' });
  }

  /* ---------------------------------------------------------------- 시트: 여러 분께 차례로 문자 */
  var bulkCtx = null;
  function bulkSheet(kind, date) {
    var db = App.db, list, key;
    if (kind === 'edu') { list = NC.eduThisSunday(db).map(function (x) { return x.n; }); key = 'education'; }
    else { list = db.newcomers.filter(function (n) { return n.status === 'active' && !NC.attended(n, date) && NC.dayOf(n.registeredAt) <= date; }); key = 'care'; }
    var withPhone = list.filter(function (n) { return n.phone; });
    if (!withPhone.length) { toast('연락처가 있는 분이 없습니다'); return; }
    var body = '<p class="confirm-text">' + (kind === 'edu' ? '이번 주일 교육 대상 ' : '못 오신 분 ') + withPhone.length + '명. 한 분씩 "보내기"를 누르면 그분 이름이 들어간 문자가 열립니다.</p>' +
      F('문구 (' + NC.TEMPLATE_LABELS[key] + ')', '<textarea class="textarea" rows="5" id="bulk-tpl">' + esc(db.settings.templates[key]) + '</textarea>') +
      '<p class="hint">{이름} {주차} {과정} 은 사람마다 알맞게 바뀝니다. 보낸 분은 "연락함"으로 기록됩니다.</p>' +
      '<ul class="list panel bulk-list">' + withPhone.map(function (n) {
        return '<li class="item"><span class="main"><span class="title">' + esc(n.name) + '</span><span class="meta">' + esc(n.phone) + '</span></span>' +
          '<span class="end"><button class="btn sm" type="button" data-sheet-act="bulk-send" data-id="' + esc(n.id) + '">' + I('message', 'sm') + '보내기</button></span></li>';
      }).join('') + '</ul>' + (list.length > withPhone.length ? '<p class="hint">연락처가 없는 ' + (list.length - withPhone.length) + '분은 빠졌습니다.</p>' : '');
    openSheet(kind === 'edu' ? '교육 안내 문자' : '안부 문자', body, null);
    bulkCtx = { key: key, kind: kind };
  }
  function bulkSend(n, btn) {
    var tpl = ($('#bulk-tpl') || {}).value || App.db.settings.templates[bulkCtx.key];
    var text = NC.fill(tpl, NC.templateVars(App.db, n));
    location.href = 'sms:' + NC.phoneDigits(n.phone) + '?&body=' + encodeURIComponent(text);
    NC.logActivity(n, { type: 'text', note: NC.TEMPLATE_LABELS[bulkCtx.key] + ' 문자', by: App.db.settings.pastor });
    save();
    if (btn) { btn.closest('li').classList.add('sent'); btn.innerHTML = I('check', 'sm') + '보냄'; }
  }

  /* ---------------------------------------------------------------- 얼굴 사진 */
  function pickPhoto(n, fresh) {
    if (n.photo && !fresh) {
      openSheet(esc(n.name) + '님 사진', '<div class="photo-preview"><img src="' + esc(n.photo) + '" alt="' + esc(n.name) + '님 사진"></div><div class="share-grid">' +
        '<button class="btn primary" type="button" data-sheet-act="photo-new" data-id="' + esc(n.id) + '">' + I('camera') + '다시 찍기</button>' +
        '<button class="btn danger" type="button" data-sheet-act="photo-del" data-id="' + esc(n.id) + '">' + I('trash') + '사진 지우기</button></div>' +
        '<p class="hint">사진은 이 기기와 백업 파일에만 있고, 바나바 카드·목장 파일·보고서에는 들어가지 않습니다.</p>', null);
      return;
    }
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'user');
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      shrinkImage(f, 240).then(function (url) {
        withUndo(n.name + '님 사진을 넣었습니다', function () { n.photo = url; n.updatedAt = NC.now().toISOString(); });
      }, function () { toast('사진을 읽지 못했습니다'); });
    };
    inp.click();
  }
  /* 가운데를 정사각형으로 잘라 size×size JPEG로 줄임 (보통 15KB 안팎) */
  function shrinkImage(file, size) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
        c.width = c.height = size;
        c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
        URL.revokeObjectURL(url);
        try { res(c.toDataURL('image/jpeg', 0.82)); } catch (e) { rej(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
      img.src = url;
    });
  }

  /* ---------------------------------------------------------------- 시트: 새가족 더보기 */
  function ncMoreSheet(n) {
    var B = function (act, icon, label, cls, v) { return '<button class="btn block' + (cls ? ' ' + cls : '') + '" type="button" data-sheet-act="' + act + '" data-id="' + esc(n.id) + '"' + (v ? ' data-v="' + v + '"' : '') + '>' + I(icon) + label + '</button>'; };
    var body = '<div class="sheet-list">' + B('barnabas', 'send', '바나바 카드 보내기') + B('mokjang', 'users', '목장 수첩(1호)으로 보내기') + B('people', 'users', '교인 명부(11호)로 보내기') +
      B('fam-add', 'userplus', '가족 더하기·잇기') + (n.familyId ? B('fam-unlink', 'x', '가족 묶음에서 빼기') : '') +
      '<h3 class="month">알림 미루기</h3>' + B('snooze-sheet', 'clock', NC.isSnoozed(n) ? '다시 알려 줄 날 바꾸기 (' + esc(NC.fmtShort(n.snoozeUntil)) + ')' : '다시 알려 주기 — 1주·2주·1달·날짜') +
      (n.status === 'active' ? B('pause', 'pause', '잠시 쉼 — 기한 없이 알림 끄기') : '') +
      (n.status !== 'active' ? B('reactivate', 'sprout', '다시 함께 가기') : B('left', 'walk', '연락 끊김·다른 교회로 옮김')) +
      B('del-nc', 'trash', '이 기록 지우기', 'danger') + '</div>';
    openSheet(esc(n.name), body, null);
  }
  function sendToMokjang(n) {
    var fam = NC.familyOf(App.db, n).filter(function (m) { return m.status !== 'left'; });
    if (fam.length) {
      var notYet = [n].concat(fam).filter(function (m) { return m.stage !== 'settled'; });
      openSheet('목장 수첩으로 보내기', '<p class="confirm-text">' + esc(n.name) + '님과 함께 등록한 가족이 있습니다.</p>' +
        '<div class="field"><span>누구를 보낼까요</span>' + V.radios('who', [{ k: 'fam', label: '가족 함께 ' + (fam.length + 1) + '명' }, { k: 'one', label: n.name + '님만' }], 'fam') + '</div>' +
        '<p class="hint">' + esc([n].concat(fam).map(function (m) { return m.name + (m.relation ? '(' + m.relation + ')' : ''); }).join(', ')) + '</p>' +
        (notYet.length ? '<p class="hint">' + esc(notYet.map(function (m) { return m.name; }).join(', ')) + '님은 아직 정착 완료 전입니다.</p>' : '') +
        '<p class="hint">기도제목·메모·사진은 들어가지 않습니다.</p>', function (f) {
        var list = f.who === 'one' ? [n] : [n].concat(fam);
        setTimeout(function () { reallySend(list); }, 50);
      }, { ok: '파일 만들기' });
      return;
    }
    if (n.stage !== 'settled') {
      return confirmSheet('목장 수첩으로 보내기', esc(n.name) + '님은 아직 정착 완료 전입니다. 그래도 목자에게 먼저 보낼까요?', '보내기').then(function (ok) { if (ok) reallySend([n]); });
    }
    reallySend([n]);
  }
  /* 11호 교인 명부로: 가족이 있으면 함께. 같은 기기면 우편함, 아니면 파일 */
  function sendToPeople(n) {
    var L = [n].concat(NC.familyOf(App.db, n).filter(function (m) { return m.status !== 'left'; })), near = !!(root.Family && Family.here()), notYet = L.filter(function (m) { return m.stage !== 'settled'; });
    openSheet('교인 명부로 보내기', '<p class="confirm-text">' + esc(L.map(function (m) { return m.name + (m.relation ? '(' + m.relation + ')' : ''); }).join(', ')) + '</p>' + (notYet.length ? '<p class="hint">' + esc(notYet.map(function (m) { return m.name; }).join(', ')) + '님은 아직 정착 완료 전입니다.</p>' : '') + '<p class="hint">이름·연락처·가족 관계·사는 곳·목장·등록일만 나갑니다. 오시게 된 계기, 기도제목, 메모와 사진은 나가지 않습니다. 다시 보내도 두 번 들어가지 않습니다.</p>', function () {
      var pkg = R.peoplePack(App.db, L), done = function () { L.forEach(function (m) { NC.logActivity(m, { type: 'note', note: '교인 명부로 보냄', by: App.db.settings.pastor }); }); flush(); refresh(); };
      if (near && Family.sendFrom('newcomer', 'people', pkg)) { done(); toast(L.length + '명을 보냈습니다. 교인 명부를 열면 받습니다', '열기', function () { location.href = '../people/'; }); return; }
      shareFile(JSON.stringify(pkg), R.safeName('교인명부로-' + n.name + '-' + NC.todayISO()) + '.newfamily.json', 'application/json').then(function (ok) { if (ok) { done(); toast('보냈습니다. 교인 명부의 "받은 명단"에서 엽니다'); } });
    }, { ok: near ? '이 기기의 교인 명부로 보내기' : '파일로 보내기' });
  }
  function reallySend(list) {
    var pkg = R.mokjangPack(App.db, list);
    shareFile(JSON.stringify(pkg), R.mokjangFileName(pkg), 'application/json').then(function (ok) {
      if (!ok) return;
      list.forEach(function (n) {
        n.sentToMokjangAt = NC.now().toISOString();
        NC.logActivity(n, { type: 'note', note: '목장 수첩 파일로 보냄' + (n.mokjang ? ' (' + n.mokjang + ')' : '') + (list.length > 1 ? ' · 가족 ' + list.length + '명 함께' : ''), by: App.db.settings.pastor });
      });
      flush(); refresh();
      toast('보냈습니다. 목자가 목장 수첩 → 데이터 → 파일 열기로 넣습니다');
    });
  }

  /* ---------------------------------------------------------------- 시트: 심방 */
  function visitSheet(v, pre) {
    pre = pre || {};
    var db = App.db, n0 = pre.ncId ? NC.byId(db.newcomers, pre.ncId) : null;
    var cur = v || { type: n0 ? 'family' : 'general', name: n0 ? n0.name : '', linkedNewcomerId: n0 ? n0.id : '', scheduledDate: NC.addDays(NC.todayISO(), 1), visitor: db.settings.pastor };
    var opts = '<option value="">연결 안 함</option>' + db.newcomers.filter(function (n) { return n.status !== 'left' || n.id === cur.linkedNewcomerId; }).map(function (n) {
      return '<option value="' + esc(n.id) + '"' + (n.id === cur.linkedNewcomerId ? ' selected' : '') + '>' + esc(n.name) + '</option>';
    }).join('');
    var body = '<div class="field"><span>종류</span>' + V.radios('type', NC.CARE_TYPES, cur.type).replace('class="chips"', 'class="chips" data-type-pick') + '</div>' +
      '<div class="row2">' + F('누구', '<input class="input" name="name" list="dl-names" value="' + esc(cur.name) + '"' + (v ? '' : ' autofocus') + ' placeholder="예: 최OO 권사">') + F('새가족과 잇기', '<select class="select" name="linkedNewcomerId">' + opts + '</select>') + '</div>' +
      '<div class="row2">' + F(v && v.status === 'done' ? '다녀온 날' : '날짜', '<input class="input" type="date" name="date" value="' + esc(v && v.status === 'done' ? v.completedDate : cur.scheduledDate) + '">') + F('시간 (선택)', '<input class="input" type="time" name="time" value="' + esc(cur.time || '') + '">') + '</div>' +
      F('심방자', '<input class="input" name="visitor" list="dl-visitor" value="' + esc(cur.visitor || '') + '">') +
      '<div class="hosp-fields">' + '<div class="row2">' + F('병원·요양원', '<input class="input" name="hospitalName" list="dl-hospital" value="' + esc(cur.hospitalName || '') + '">') + F('병동', '<input class="input" name="ward" value="' + esc(cur.ward || '') + '">') + '</div>' +
      '<div class="row2">' + F('호실', '<input class="input" name="room" value="' + esc(cur.room || '') + '">') + F('환우 상태', '<input class="input" name="patientStatus" value="' + esc(cur.patientStatus || '') + '">') + '</div>' +
      F('회복 기도제목', '<textarea class="textarea" name="recoveryPrayer" rows="2">' + esc(cur.recoveryPrayer || '') + '</textarea>') + '</div>' +
      '<div class="place-fields">' + F('장소', '<input class="input" name="place" value="' + esc(cur.place || '') + '" placeholder="가정·카페·교회">') +
      F('기도제목', '<textarea class="textarea" name="prayerRequest" rows="2">' + esc(cur.prayerRequest || '') + '</textarea>') + '</div>' +
      F('준비 메모', '<textarea class="textarea" name="notes" rows="2">' + esc(cur.notes || '') + '</textarea>') +
      (v && v.status === 'done' ? F('나눈 이야기', '<textarea class="textarea" name="report" rows="3">' + esc(v.report) + '</textarea>') + F('이어서 할 일', '<input class="input" name="followUp" value="' + esc(v.followUp) + '">') : '') +
      V.datalists();
    var extra = v ? ((v.status === 'done' ? '<button class="btn" type="button" data-sheet-act="visit-reopen" data-id="' + esc(v.id) + '">예정으로 되돌리기</button>' : '<button class="btn" type="button" data-sheet-act="visit-done" data-id="' + esc(v.id) + '">' + I('check') + '다녀왔어요</button>') +
      '<button class="btn danger" type="button" data-sheet-act="visit-del" data-id="' + esc(v.id) + '">' + I('trash') + '지우기</button>') : '';
    var d = openSheet(v ? '심방' : '심방 잡기', body, function (f) {
      if (!(f.name || '').trim()) { toast('누구를 심방하는지 적어 주세요'); return false; }
      var o = v || NC.newVisit({ visitor: db.settings.pastor });
      ['name', 'type', 'time', 'visitor', 'hospitalName', 'ward', 'room', 'patientStatus', 'recoveryPrayer', 'place', 'prayerRequest', 'notes', 'report', 'followUp'].forEach(function (k) { if (k in f) o[k] = (f[k] || '').trim(); });
      o.linkedNewcomerId = f.linkedNewcomerId || '';
      if (o.status === 'done') o.completedDate = f.date || o.completedDate; else o.scheduledDate = f.date || NC.todayISO();
      o.updatedAt = NC.now().toISOString();
      if (!v) db.visits.push(NC.normalizeVisit(o)); else Object.assign(v, NC.normalizeVisit(o));
      flush(); refresh(); toast(v ? '고쳤습니다' : NC.relDay(o.scheduledDate) + ' 심방을 잡았습니다');
    }, { extra: extra });
    syncTypeFields(d);
    $$('[data-type-pick] input', d).forEach(function (r) { r.addEventListener('change', function () { syncTypeFields(d); }); });
  }
  function syncTypeFields(d) {
    var t = ($('[data-type-pick] input:checked', d) || {}).value;
    $('.hosp-fields', d).hidden = t !== 'hospital';
    $('.place-fields', d).hidden = t === 'hospital';
  }
  function completeSheet(v) {
    var body = '<p class="confirm-text"><b>' + esc(v.name) + '</b> · ' + esc(NC.careType(v.type).label) + '</p>' +
      F('다녀온 날', '<input class="input" type="date" name="date" value="' + esc(NC.todayISO()) + '">') +
      F('나눈 이야기 (선택)', '<textarea class="textarea" name="report" rows="3" autofocus placeholder="말씀, 기도, 기억할 일">' + esc(v.report) + '</textarea>') +
      F('이어서 할 일 (선택)', '<input class="input" name="followUp" value="' + esc(v.followUp) + '" placeholder="예: 퇴원 날 다시 연락">') +
      '<label class="toggle-row"><span><b>다음 심방도 잡기</b><small>같은 분을 이 날짜에 다시</small></span><span class="switch"><input type="checkbox" name="again"' + (v.type === 'hospital' || v.type === 'crisis' ? ' checked' : '') + '><span></span></span></label>' +
      F('다음 심방 날짜', '<input class="input" type="date" name="againDate" value="' + esc(NC.addDays(NC.todayISO(), 7)) + '">');
    openSheet('심방 다녀왔어요', body, function (f) {
      var snap = snapshot();
      var r = NC.completeVisit(App.db, v, { date: f.date, report: (f.report || '').trim(), followUp: (f.followUp || '').trim() });
      if (f.again) {
        var nx = NC.normalizeVisit(Object.assign({}, v, { id: '', status: 'scheduled', scheduledDate: f.againDate || NC.addDays(NC.todayISO(), 7), completedDate: '', report: '', followUp: '', createdAt: '', updatedAt: '' }));
        App.db.visits.push(nx);
      }
      flush(); refresh();
      var n = v.linkedNewcomerId ? NC.byId(App.db.newcomers, v.linkedNewcomerId) : null;
      toast(movedMsg(n, r, '심방을 기록했습니다' + (f.again ? ' · 다음 심방도 잡았습니다' : '')), '되돌리기', function () { restoreSnap(snap); });
    }, { ok: '기록하기' });
  }

  /* ---------------------------------------------------------------- 잠금 */
  var hiddenAt = 0, locked = false;
  function showLock() {
    if (!App.db.settings.lock.enabled) return;
    locked = true;
    var el = $('#lock'); el.hidden = false; document.body.classList.add('is-locked');
    el.innerHTML = '<div class="lock-box"><div class="lock-mark">' + I('lock', 'lg') + '</div><h2>새가족 돌봄</h2><p>PIN을 입력해 주세요</p>' +
      '<form id="lock-form" autocomplete="off"><input class="input pin" id="pin-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" aria-label="PIN" autocomplete="off">' +
      '<button class="btn primary block" type="submit">열기</button></form><p class="lock-msg" id="lock-msg" role="alert"></p>' +
      '<button class="btn ghost sm" type="button" id="pin-forgot">PIN을 잊었어요</button></div>';
    setTimeout(function () { $('#pin-in').focus(); }, 50);
    $('#lock-form').onsubmit = function (e) {
      e.preventDefault();
      NC.Security.verifyPin($('#pin-in').value, App.db.settings.lock).then(function (ok) {
        if (ok) { locked = false; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('is-locked'); }
        else { $('#lock-msg').textContent = 'PIN이 맞지 않습니다'; $('#pin-in').value = ''; var b = $('.lock-box'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      });
    };
    $('#pin-forgot').onclick = function () {
      $('#lock-msg').innerHTML = 'PIN은 이 기기에만 있어 되찾을 수 없습니다. 백업 파일이 있다면 모든 기록을 지운 뒤 복원할 수 있습니다. <button class="btn sm danger" type="button" id="pin-wipe">모든 기록 지우기</button>';
      $('#pin-wipe').onclick = function () {
        if (!root.confirm('이 기기의 새가족 돌봄 기록을 모두 지웁니다. 되돌릴 수 없습니다. 계속할까요?')) return;
        App.db = NC.emptyDB(); flush().then(function () { location.reload(); });
      };
    };
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && App.db.settings.lock.enabled && !locked && App.route.name !== 'desk' && Date.now() - hiddenAt > App.db.settings.lock.after * 60000) showLock();
  });
  function pinSheet() {
    openSheet('PIN 정하기', '<p class="confirm-text">숫자 4~8자리. 잊으면 되찾을 수 없으니 꼭 기억해 두세요.</p>' +
      F('새 PIN', '<input class="input pin" type="password" name="a" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password" autofocus>') +
      F('한 번 더', '<input class="input pin" type="password" name="b" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password">'), function (f) {
      if (!/^\d{4,8}$/.test(f.a || '')) { toast('숫자 4~8자리로 정해 주세요'); return false; }
      if (f.a !== f.b) { toast('두 번 입력한 PIN이 다릅니다'); return false; }
      NC.Security.hashPin(f.a).then(function (r) {
        App.db.settings.lock = { enabled: true, hash: r.hash, salt: r.salt, after: App.db.settings.lock.after || 5 };
        flush(); refresh(); toast('PIN 잠금을 켰습니다');
      });
    }, { ok: 'PIN 저장' });
  }
  function verifySheet(title, then) {
    openSheet(title, F('지금 PIN', '<input class="input pin" type="password" name="p" inputmode="numeric" maxlength="8" autocomplete="off" autofocus>'), function (f) {
      NC.Security.verifyPin(f.p || '', App.db.settings.lock).then(function (ok) { if (ok) setTimeout(then, 50); else toast('PIN이 맞지 않습니다'); });
    }, { ok: '확인' });
  }

  /* ---------------------------------------------------------------- 백업·복원 */
  function markBackup() { App.db.settings.lastBackupAt = NC.now().toISOString(); save(); }
  function backupName(enc) { return '새가족돌봄-' + (enc ? '암호백업-' : '백업-') + NC.todayISO() + '.json'; }
  function doRestore(obj) {
    if (obj && obj.format === R.MOKJANG_FORMAT) { toast('목장 수첩(1호)에서 여는 파일입니다'); return; }
    if (!R.isBackup(obj)) { toast('새가족 돌봄 백업 파일이 아닙니다'); return; }
    var next = NC.normalize(obj), cur = App.db;
    var v1 = !(obj.app === 'newcomer-care' && obj.version >= 2);
    var go1 = function () {
      var snap = snapshot();
      next.settings.lock = cur.settings.lock; next.settings.onboarded = true;
      App.db = next; flush(); applyLook(); go('#/');
      toast('복원했습니다', '되돌리기', function () { restoreSnap(snap); });
    };
    if (!cur.newcomers.length && !cur.visits.length) return go1();
    var fresh = next.newcomers.filter(function (n) { return !NC.byId(cur.newcomers, n.id); }).length;
    openSheet('백업 파일 열기', '<p class="confirm-text">지금 기록: 새가족 ' + cur.newcomers.length + '명, 심방 ' + cur.visits.length + '건<br>파일: 새가족 ' + next.newcomers.length + '명, 심방 ' + next.visits.length + '건' + (v1 ? '<br><small>1.0 백업을 2.0 형식으로 옮깁니다.</small>' : '') + '</p>' +
      '<div class="field"><span>어떻게 할까요</span>' + V.radios('how', [{ k: 'merge', label: '합치기 — 없는 분만 더하기' }, { k: 'replace', label: '바꾸기 — 파일 내용으로' }], fresh ? 'merge' : 'replace') + '</div>' +
      '<p class="hint">안내 데스크 태블릿에서 받은 파일은 "합치기"를 고르세요. 지금 기록은 그대로 두고 새로 적힌 분만 더합니다.</p>', function (f) {
      if (f.how !== 'merge') { confirmSheet('바꾸기', '지금 기록을 지우고 파일 내용으로 바꿉니다. 되돌리기는 알림이 떠 있는 동안만 됩니다.', '바꾸기', true).then(function (ok) { if (ok) go1(); }); return; }
      var snap = snapshot();
      var r = NC.mergeDB(App.db, next);
      if (!r.newcomers.length && !r.visits.length) { toast(r.skipped.length ? '이미 있는 분들입니다 (' + r.skipped.length + '명)' : '더할 기록이 없습니다'); return; }
      flush(); go('#/people');
      toast('새가족 ' + r.newcomers.length + '명' + (r.visits.length ? ', 심방 ' + r.visits.length + '건' : '') + '을 더했습니다' + (r.skipped.length ? ' (같은 분 ' + r.skipped.length + '명 건너뜀)' : ''), '되돌리기', function () { restoreSnap(snap); });
    }, { ok: '열기' });
  }
  function handleRestoreFile(file) {
    readFile(file).then(function (txt) {
      var obj; try { obj = JSON.parse(txt); } catch (e) { toast('파일을 읽지 못했습니다 (JSON이 아님)'); return; }
      if (NC.Security.isEncrypted(obj)) {
        openSheet('암호 백업 열기', F('백업할 때 정한 비밀번호', '<input class="input" type="password" name="pass" autocomplete="off" autofocus>'), function (f) {
          NC.Security.decryptJSON(obj, f.pass || '').then(function (plain) { setTimeout(function () { doRestore(plain); }, 50); }, function () { toast('비밀번호가 맞지 않습니다'); });
        }, { ok: '열기' });
      } else doRestore(obj);
    });
  }
  function loadSample() {
    var db = App.db;
    (db.newcomers.length || db.visits.length ? confirmSheet('예시 기록', '지금 기록을 가상의 예시 기록으로 바꿉니다. (아래 "되돌리기"로 복구할 수 있습니다)', '예시 불러오기') : Promise.resolve(true)).then(function (ok) {
      if (!ok) return;
      var snap = snapshot(), lock = db.settings.lock;
      App.db = NC.Sample.build(); App.db.settings.lock = lock;
      flush(); applyLook(); go('#/');
      toast('예시를 불러왔습니다 (가상 인물)', '되돌리기', function () { restoreSnap(snap); });
    });
  }

  /* ---------------------------------------------------------------- 데스크 모드 */
  function deskSubmit(f) {
    var s = App.db.settings;
    if (!(f.name || '').trim()) { toast('이름을 적어 주세요'); return; }
    if (s.deskConsent && !f.consent) { toast('개인정보 동의에 체크해 주세요'); return; }
    var list = NC.newFamily(App.db, { name: f.name, phone: f.phone, source: f.source, faith: f.faith, family: f.family, prayer: f.prayer, childrenDept: f.childrenDept || [], consent: !!f.consent, fromDesk: true }, famMembers(f));
    var n = list[0];
    list.forEach(function (x) { App.db.newcomers.push(x); });
    flush();
    App.ui.desk.thanks = n.name.replace(/\s*(가정)$/, '');
    render(true);
    clearTimeout(deskTimer);
    deskTimer = setTimeout(function () { if (App.route.name === 'desk' && App.ui.desk.thanks) { App.ui.desk.thanks = ''; render(true); } }, 20000);
  }
  var deskTimer = null;
  function deskExit() {
    var leave = function () { App.deskOn = false; App.ui.desk.thanks = ''; go('#/'); var c = App.db.newcomers.filter(function (n) { return n.fromDesk && NC.dayOf(n.registeredAt) === NC.todayISO(); }).length; if (c) toast('오늘 데스크에서 ' + c + '명이 적었습니다'); };
    if (App.db.settings.lock.enabled) verifySheet('데스크 모드 나가기', leave);
    else confirmSheet('데스크 모드 나가기', '관리 화면으로 돌아갑니다. 새가족의 기록이 보이게 되니 태블릿을 직접 들고 계실 때 나가 주세요.', '나가기').then(function (ok) { if (ok) leave(); });
  }

  /* ---------------------------------------------------------------- click */
  function nOf(id) { return NC.byId(App.db.newcomers, id); }
  function vOf(id) { return NC.byId(App.db.visits, id); }
  function onClick(e) {
    var sa = e.target.closest('[data-sheet-act]');
    if (sa) return onSheetAct(sa, e);
    if (e.target.closest('[data-close]')) { closeSheet(); return; }
    var el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'button')) return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), d = el.dataset, db = App.db, s = db.settings, u = App.ui, n = id ? nOf(id) : null;
    switch (act) {
      case 'go': go(d.href); break;
      case 'new-nc': newNcSheet(); break;
      case 'sample': loadSample(); break;
      case 'all-alerts': u.allAlerts = !u.allAlerts; refresh(); break;
      case 'contact': if (n) contactSheet(n); break;
      case 'call': if (n) setTimeout(function () { callResultSheet(n); }, 600); break; /* tel: 링크는 그대로 열림 */
      case 'focus-phone': { var p = $('#nc-phone'); if (p) { p.focus(); p.scrollIntoView({ block: 'center' }); } break; }
      case 'message': if (n) messageSheet(n); break;
      case 'log': if (n) logSheet(n); break;
      case 'apply-rec': {
        if (!n) return; var rec = NC.recommend(n); if (!rec || rec.kind !== 'advance') return;
        withUndo(n.name + '님 · ' + NC.stageOf(rec.to).label + '으로 옮겼습니다', function () { NC.setStage(n, rec.to, s.pastor); });
        if (rec.to === 'settled') setTimeout(function () { toast('정착을 축하합니다! 목자에게 이어 줄까요?', '목장으로 보내기', function () { sendToMokjang(n); }); }, 2400);
        break;
      }
      case 'set-stage': {
        if (!n || n.stage === d.v) return;
        var back = NC.stageIndex(d.v) < NC.stageIndex(n.stage);
        withUndo((back ? '되돌렸습니다: ' : '옮겼습니다: ') + NC.stageOf(d.v).label, function () { NC.setStage(n, d.v, s.pastor); });
        break;
      }
      case 'dept': {
        if (!n) return; var i = n.childrenDept.indexOf(d.v);
        if (i >= 0) n.childrenDept.splice(i, 1); else n.childrenDept.push(d.v);
        n.updatedAt = NC.now().toISOString(); save(); refresh(); break;
      }
      case 'nc-more': if (n) ncMoreSheet(n); break;
      case 'photo': if (n) pickPhoto(n); break;
      case 'att': if (n) { NC.toggleAttendance(n, d.v, !NC.attended(n, d.v)); save(); refresh(); } break;
      case 'sun-date': u.sunday.date = d.v; refresh(); break;
      case 'bulk-msg': bulkSheet(d.v, d.date); break;
      case 'to-mokjang': if (n) sendToMokjang(n); break;
      case 'to-people': if (n) sendToPeople(n); break;
      case 'tl-edit': { if (!n) return; var t = n.timeline.filter(function (x) { return x.id === d.sub; })[0]; if (t) tlEditSheet(n, t); break; }
      case 'new-visit': visitSheet(null, { ncId: id }); break;
      case 'edit-visit': { var v = vOf(id); if (v) visitSheet(v); break; }
      case 'visit-done': { var v2 = vOf(id); if (v2) completeSheet(v2); break; }
      case 'people-stage': u.people.stage = d.v; if (location.hash.indexOf('?') >= 0) { history.replaceState(null, '', '#/people'); } refresh(); break;
      case 'people-delayed': u.people.delayed = !u.people.delayed; refresh(); break;
      case 'people-snoozed': u.people.snoozed = !u.people.snoozed; if (location.hash.indexOf('?') >= 0) { history.replaceState(null, '', '#/people'); } refresh(); break;
      case 'snooze': if (n) snoozeSheet(n); break;
      case 'snooze-cancel': if (n) withUndo(NC.isSnoozed(n) ? n.name + '님 · 미루기를 취소했습니다' : n.name + '님 · "미뤄 둔 분" 표시를 지웠습니다', function () { NC.clearSnooze(n); }); break;
      case 'reactivate': if (n) withUndo(n.name + '님 · 다시 함께 갑니다', function () { n.status = 'active'; n.snoozeUntil = ''; n.snoozeReason = ''; n.snoozedAt = ''; n.stageEnteredAt = NC.now().toISOString(); }); break;
      case 'fam-add': if (n) famAddSheet(n); break;
      case 'fam-advance': {
        if (!n) return; var behind = NC.familyBehind(db, n);
        if (!behind.length) return;
        withUndo('가족 ' + behind.length + '명 · ' + NC.stageOf(n.stage).label + '(으)로 옮겼습니다', function () { NC.advanceFamily(db, n, s.pastor); });
        break;
      }
      case 'people-status': u.people.status = d.v; refresh(); break;
      case 'people-view': u.people.view = d.v; refresh(); break;
      case 'care-tab': u.care.tab = d.v; refresh(); break;
      case 'care-type': u.care.type = d.v; refresh(); break;
      case 'report-range': u.report.range = d.v; refresh(); break;
      case 'print-report': printHtml(R.weeklyReportHtml(db, { range: NC.rangeOf(u.report.range), withPrivate: u.report.withPrivate })); break;
      case 'share-chat': { var rg = NC.rangeOf(u.report.range); shareText('새가족 소식', R.groupChatText(db, { range: rg.kind === 'all' ? NC.rangeOf('week') : rg })); break; }
      case 'export-md': {
        var md = R.markdown(db, NC.rangeOf(u.report.range));
        openSheet('옵시디언 노트', '<pre class="report-pre">' + esc(md.slice(0, 3000)) + (md.length > 3000 ? '\n…' : '') + '</pre><div class="share-grid"><button class="btn primary" type="button" data-sheet-act="md-copy">' + I('copy') + '복사</button><button class="btn" type="button" data-sheet-act="md-save">' + I('download') + '.md 저장</button></div>', null);
        App._md = md; break;
      }
      case 'export-csv': download(R.newcomerCSV(db, u.report.withPrivate && App.route.name === 'reports'), '새가족명단-' + NC.todayISO() + '.csv', 'text/csv;charset=utf-8'); toast('새가족 명단을 저장했습니다'); break;
      case 'export-visit-csv': download(R.visitCSV(db, false), '심방기록-' + NC.todayISO() + '.csv', 'text/csv;charset=utf-8'); toast('심방 기록을 저장했습니다'); break;
      case 'print-care': printHtml(R.careListHtml(db)); break;
      case 'export-ics': download(R.ics(db), '새가족돌봄-일정.ics', 'text/calendar;charset=utf-8'); toast('캘린더 파일을 저장했습니다. 열어서 캘린더에 넣으세요'); break;
      case 'set-hours': s.contactHours = Number(d.v); save(); refresh(); break;
      case 'set-stale': s.staleDays = Number(d.v); save(); refresh(); break;
      case 'set-font': s.fontScale = Number(d.v); save(); applyLook(); refresh(); break;
      case 'set-theme': s.theme = d.v; save(); applyLook(); refresh(); break;
      case 'set-season': s.seasonMode = d.v; save(); applyLook(); refresh(); break;
      case 'set-lock-after': s.lock.after = Number(d.v); save(); refresh(); break;
      case 'change-pin': verifySheet('PIN 바꾸기', pinSheet); break;
      case 'tpl-reset': s.templates[d.v] = NC.DEFAULT_TEMPLATES[d.v]; save(); refresh(); toast('기본 문구로 되돌렸습니다'); break;
      case 'backup': download(JSON.stringify(R.backupObj(db), null, 1), backupName(), 'application/json'); markBackup(); toast('백업 파일을 저장했습니다'); break;
      case 'backup-share': shareFile(JSON.stringify(R.backupObj(db)), backupName(), 'application/json').then(function (ok) { if (ok) markBackup(); }); break;
      case 'backup-enc':
        openSheet('암호 걸어 백업', '<p class="confirm-text">비밀번호를 잊으면 이 백업은 누구도 열 수 없습니다. 6자 이상으로 정해 주세요.</p>' +
          F('비밀번호', '<input class="input" type="password" name="a" autocomplete="new-password" autofocus>') + F('한 번 더', '<input class="input" type="password" name="b" autocomplete="new-password">'), function (f) {
          if ((f.a || '').length < 6) { toast('6자 이상으로 정해 주세요'); return false; }
          if (f.a !== f.b) { toast('두 번 입력한 비밀번호가 다릅니다'); return false; }
          NC.Security.encryptJSON(R.backupObj(App.db), f.a).then(function (env) { download(JSON.stringify(env), backupName(true), 'application/json'); markBackup(); toast('암호 백업을 저장했습니다'); });
        }, { ok: '암호 백업 저장' }); break;
      case 'persist': NC.Store.persist().then(function (r) { toast(r ? '이 기기에서 기록을 오래 보관하도록 요청했습니다' : '이 브라우저는 요청을 받지 않았습니다. 홈 화면에 설치하면 더 안전합니다'); }); break;
      case 'reset':
        openSheet('모든 기록 지우기', '<p class="confirm-text">이 기기의 새가족·심방 기록을 모두 지웁니다. 지우기 전에 백업 파일을 저장해 두세요. 계속하려면 아래에 <b>삭제</b>라고 적어 주세요.</p><input class="input" name="w" autocomplete="off" autofocus>', function (f) {
          if ((f.w || '').trim() !== '삭제') { toast('"삭제"라고 적어 주세요'); return false; }
          var snap = snapshot(), keep = App.db.settings;
          App.db = NC.emptyDB(); App.db.settings.church = keep.church; App.db.settings.pastor = keep.pastor; App.db.settings.lock = keep.lock; App.db.settings.onboarded = true;
          flush(); go('#/');
          toast('모두 지웠습니다', '되돌리기', function () { restoreSnap(snap); });
        }, { ok: '모두 지우기' }); break;
      case 'install': if (App.installPrompt) { App.installPrompt.prompt(); App.installPrompt.userChoice.then(function () { App.installPrompt = null; refresh(); }); } break;
      case 'desk-next': clearTimeout(deskTimer); u.desk.thanks = ''; render(true); break;
      case 'desk-exit': deskExit(); break;
    }
  }
  function onSheetAct(el) {
    var act = el.getAttribute('data-sheet-act'), id = el.getAttribute('data-id'), n = id ? nOf(id) : null, db = App.db, s = db.settings;
    switch (act) {
      case 'dial': if (n) { closeSheet(); setTimeout(function () { callResultSheet(n); }, 600); } break;
      case 'msg': if (n) messageSheet(n); break;
      case 'log': if (n) logSheet(n); break;
      case 'open-nc': closeSheet(); go('#/n/' + id); break;
      case 'call-ok': case 'call-miss': case 'call-miss-text': {
        if (!n) return; var cf = sheetForm(), note = (cf.note || '').trim(), by = whoOf(n, cf);
        closeSheet();
        if (act === 'call-miss-text') {
          var snap0 = snapshot();
          NC.logActivityFamily(db, n, { type: 'call', connected: false, note: note, by: by }, !!cf.withFam);
          flush(); refresh();
          messageSheet(n);
          toast('받지 않은 전화를 기록했습니다. 문자를 보내면 그것도 기록됩니다', '되돌리기', function () { restoreSnap(snap0); });
          break;
        }
        doLog(n, { type: 'call', connected: act === 'call-ok', note: note, by: by }, act === 'call-ok' ? '통화를 기록했습니다' : '받지 않은 전화를 기록했습니다 (연락이 닿은 것으로 치지 않음)', cf.withFam); break;
      }
      case 'fam-row': {
        var box = el.parentNode, k = $$('[data-fam-row]', box).length;
        if (k >= 10) { toast('한 번에 열 분까지 적을 수 있습니다'); break; }
        el.insertAdjacentHTML('beforebegin', V.famRow(k));
        var nn = $('[name="fam_name_' + k + '"]', box); if (nn) nn.focus();
        break;
      }
      case 'fam-add': if (n) { closeSheet(); setTimeout(function () { famAddSheet(n); }, 30); } break;
      case 'fam-unlink': if (n) { closeSheet(); withUndo(n.name + '님을 가족 묶음에서 뺐습니다', function () { NC.unlinkFamily(db, n); }); } break;
      case 'snooze-sheet': if (n) { closeSheet(); setTimeout(function () { snoozeSheet(n); }, 30); } break;
      case 'pause': if (n) { closeSheet(); withUndo(n.name + '님 · 잠시 쉼 (알림에서 빠짐)', function () { n.status = 'paused'; n.snoozeUntil = ''; n.snoozeReason = ''; n.snoozedAt = ''; NC.logActivity(n, { type: 'note', note: '잠시 쉼', by: s.pastor }); }); } break;
      case 'tpl': {
        msgCtx.key = el.getAttribute('data-v');
        $('#msg-text').value = msgCtx.text(msgCtx.key);
        $$('[data-sheet-act="tpl"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); });
        break;
      }
      case 'bulk-send': if (n && bulkCtx) bulkSend(n, el); break;
      case 'photo-new': if (n) { closeSheet(); pickPhoto(n, true); } break;
      case 'photo-del': if (n) { closeSheet(); withUndo('사진을 지웠습니다', function () { n.photo = ''; }); } break;
      case 'msg-sms': { var t = $('#msg-text').value; location.href = 'sms:' + NC.phoneDigits(msgCtx.n.phone) + '?&body=' + encodeURIComponent(t); setTimeout(afterMessage, 400); break; }
      case 'msg-share': shareText('문자', $('#msg-text').value).then(function (ok) { if (ok) afterMessage(); }); break;
      case 'msg-copy': copyText($('#msg-text').value).then(function (ok) { toast(ok ? '복사했습니다' : '복사하지 못했습니다'); if (ok) afterMessage(); }); break;
      case 'md-copy': copyText(App._md).then(function (ok) { toast(ok ? '복사했습니다. 옵시디언에 붙여 넣으세요' : '복사하지 못했습니다'); }); break;
      case 'md-save': download(App._md, '새가족-심방-' + NC.todayISO() + '.md', 'text/markdown;charset=utf-8'); toast('.md 파일을 저장했습니다'); break;
      case 'tl-del': {
        if (!n) return; var sub = el.getAttribute('data-sub');
        closeSheet(); withUndo('기록을 지웠습니다', function () { NC.removeTimeline(n, sub); }); break;
      }
      case 'barnabas': if (n) { closeSheet(); if (!n.barnabas) toast('담당 바나바가 아직 없습니다. 기본 정보에서 정해 주세요'); shareText('바나바 카드', R.barnabasCard(db, n)); } break;
      case 'mokjang': if (n) { closeSheet(); sendToMokjang(n); } break;
      case 'people': if (n) { closeSheet(); sendToPeople(n); } break;
      case 'reactivate': if (n) { closeSheet(); withUndo('다시 함께 갑니다', function () { n.status = 'active'; n.snoozeUntil = ''; n.snoozeReason = ''; n.snoozedAt = ''; n.stageEnteredAt = NC.now().toISOString(); }); } break;
      case 'left': if (n) { closeSheet(); withUndo(n.name + '님을 "연락 끊김"으로 옮겼습니다', function () { n.status = 'left'; NC.logActivity(n, { type: 'note', note: '연락 끊김·다른 교회', by: s.pastor }); }); } break;
      case 'del-nc': if (n) { closeSheet(); go('#/people'); withUndo(n.name + '님 기록을 지웠습니다', function () { NC.unlinkFamily(db, n); db.newcomers = db.newcomers.filter(function (x) { return x.id !== n.id; }); db.visits.forEach(function (v) { if (v.linkedNewcomerId === n.id) v.linkedNewcomerId = ''; }); }); } break;
      case 'visit-done': { var v = NC.byId(db.visits, id); if (v) { closeSheet(); setTimeout(function () { completeSheet(v); }, 30); } break; }
      case 'visit-reopen': { var v2 = NC.byId(db.visits, id); if (v2) { closeSheet(); withUndo('예정으로 되돌렸습니다', function () { NC.reopenVisit(v2); }); } break; }
      case 'visit-del': { closeSheet(); withUndo('심방을 지웠습니다', function () { App.db.visits = App.db.visits.filter(function (x) { return x.id !== id; }); }); break; }
    }
  }

  /* ---------------------------------------------------------------- 입력 */
  function applyBind(el) {
    var parts = el.getAttribute('data-bind').split('.'), kind = parts[0], key = parts[1], id = el.getAttribute('data-id');
    var val = el.type === 'checkbox' ? el.checked : el.value, db = App.db;
    if (kind === 'settings') { db.settings[key] = typeof val === 'string' ? val : !!val; }
    else if (kind === 'tpl') db.settings.templates[key] = val;
    else if (kind === 'cur') db.settings.curriculum[Number(key)] = val.trim() || NC.DEFAULT_CURRICULUM[Number(key)];
    else if (kind === 'n') {
      var n = nOf(id); if (!n) return;
      if (key === 'regDay') {
        if (!val) return;
        var t = new Date(NC.parseISO(val).getTime() + 11 * 3600000).toISOString();
        if (n.stageEnteredAt === n.registeredAt) n.stageEnteredAt = t;
        n.registeredAt = t;
      } else n[key] = val;
      n.updatedAt = NC.now().toISOString();
    } else return;
    save();
  }
  function onInput(e) {
    var el = e.target;
    if (el.id === 'people-q') { App.ui.people.q = el.value; var pos = el.selectionStart; refresh(); var q = $('#people-q'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} } return; }
    if (el.hasAttribute('data-bind') && el.type !== 'checkbox' && el.tagName !== 'SELECT' && el.type !== 'date') applyBind(el);
  }
  function onChange(e) {
    var el = e.target;
    if (el.closest('#sheet')) return;
    if (el.hasAttribute('data-bind')) {
      applyBind(el);
      var b = el.getAttribute('data-bind');
      if (el.tagName === 'SELECT' || el.type === 'date' || b === 'n.name' || b === 'n.mokjang' || b === 'n.barnabas') refresh();
      return;
    }
    var act = el.getAttribute('data-act-change');
    if (!act) return;
    if (act === 'restore') { if (el.files[0]) handleRestoreFile(el.files[0]); el.value = ''; }
    else if (act === 'people-sort') { App.ui.people.sort = el.value; refresh(); }
    else if (act === 'report-private') { App.ui.report.withPrivate = el.checked; }
    else if (act === 'plan') {
      var pn = nOf(el.getAttribute('data-id')); if (!pn) return;
      NC.togglePlan(pn, el.getAttribute('data-k'), el.checked); save(); refresh();
      toast(el.checked ? '체크했습니다' : '체크를 풀었습니다');
    }
    else if (act === 'edu') {
      var n = nOf(el.getAttribute('data-id')); if (!n) return;
      var snap = snapshot();
      var r = NC.toggleEducation(n, el.getAttribute('data-week'), el.checked, App.db.settings.pastor);
      flush(); refresh();
      toast(movedMsg(n, r, el.checked ? el.getAttribute('data-week') + '주차를 마쳤습니다' : '체크를 풀었습니다'), '되돌리기', function () { restoreSnap(snap); });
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
      if (r !== false && sheetSubmit === fn) closeSheet();
      return;
    }
    var kind = form.getAttribute('data-form');
    if (kind === 'onboard') {
      e.preventDefault();
      var f = formData(form);
      App.db.settings.church = (f.church || '').trim(); App.db.settings.pastor = (f.pastor || '').trim(); App.db.settings.onboarded = true;
      flush(); NC.Store.persist(); render(true);
      toast('준비되었습니다. 주일에 오신 분을 등록해 보세요', '새가족 등록', function () { newNcSheet(); });
    } else if (kind === 'desk') { e.preventDefault(); deskSubmit(formData(form)); }
  }

  /* ---------------------------------------------------------------- 보드 끌어 옮기기 (넓은 화면) */
  function setupDnD() {
    var dragId = null;
    document.addEventListener('dragstart', function (e) { var c = e.target.closest && e.target.closest('[data-drag]'); if (!c) return; dragId = c.getAttribute('data-drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (x) {} c.classList.add('dragging'); });
    document.addEventListener('dragend', function () { dragId = null; $$('.dragging, .drop-on').forEach(function (x) { x.classList.remove('dragging', 'drop-on'); }); });
    document.addEventListener('dragover', function (e) { var col = e.target.closest && e.target.closest('[data-drop]'); if (!col || !dragId) return; e.preventDefault(); $$('.drop-on').forEach(function (x) { if (x !== col) x.classList.remove('drop-on'); }); col.classList.add('drop-on'); });
    document.addEventListener('drop', function (e) {
      var col = e.target.closest && e.target.closest('[data-drop]'); if (!col || !dragId) return;
      e.preventDefault();
      var n = nOf(dragId), to = col.getAttribute('data-drop');
      if (n && n.stage !== to) withUndo(n.name + '님 · ' + NC.stageOf(to).label + '으로 옮겼습니다', function () { NC.setStage(n, to, App.db.settings.pastor); });
    });
  }

  /* ---------------------------------------------------------------- PWA */
  function setupPWA() {
    root.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.installPrompt = e; if (App.route.name === 'home') refresh(); });
    root.addEventListener('appinstalled', function () { App.installPrompt = null; toast('홈 화면에 설치했습니다'); });
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function ask(w) { toast('새 버전이 준비되었습니다', '업데이트', function () { w.postMessage('skipWaiting'); }); }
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
    $('#sheet').addEventListener('click', function (e) { if (e.target === $('#sheet')) closeSheet(); });
    root.addEventListener('hashchange', function () {
      /* 데스크 모드 중에는 주소를 바꿔도 관리 화면이 열리지 않음 */
      if (App.deskOn && parseRoute().name !== 'desk') { history.replaceState(null, '', '#/desk'); render(true); deskExit(); return; }
      closeSheet(); render(true);
    });
    if (root.matchMedia) {
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { applyLook(); });
      var wq = matchMedia(WIDE_Q); App.wide = wq.matches;
      wq.addEventListener('change', function (e) { App.wide = e.matches; refresh(); });
    }
    root.addEventListener('pagehide', function () { if (NC.Store.hasPending()) NC.Store.flush(App.db); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && NC.Store.hasPending()) NC.Store.flush(App.db); });
    NC.Store.on(function (kind) { if (kind === 'error') toast('저장하지 못했습니다. 저장 공간을 확인하고 백업 파일을 받아 두세요.'); });
    setupDnD();
    NC.Store.load().then(function (res) {
      App.db = res.data;
      applyLook();
      if (App.db.settings.lock.enabled && parseRoute().name !== 'desk') showLock();
      render(true);
      if (res.migrated) { flush(); toast('1.0 기록(새가족 ' + App.db.newcomers.length + '명, 심방 ' + App.db.visits.length + '건)을 2.0으로 옮겼습니다'); }
      setupPWA();
      setInterval(function () { var before = App.season && App.season.label; applyLook(); if (App.season.label !== before || App.route.name === 'home') refresh(); }, 60 * 60 * 1000);
    });
  }

  App._test = { applyBind: applyBind, doRestore: doRestore, deskSubmit: deskSubmit, refresh: refresh, famMembers: famMembers, sendPack: function (n) { return R.mokjangPack(App.db, [n]); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
