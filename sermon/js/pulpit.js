/* =========================================================================
   설교 워크벤치 2.0 — 강단 모드 · 말 속도 재기
   전체 화면 #pulpit. 원고/대지/본문 보기, 큰 글씨, 바탕 3가지, 타이머(올림/내림),
   "예정보다 빠름/늦음" 안내, 화면 꺼짐 막기, 키보드.
   ========================================================================= */
(function (root) {
  'use strict';
  var SB = root.SB, esc = SB.esc, I = SB.icon;
  var A = function () { return SB.App; };
  var el = null, cur = null, mode = 'manu', wake = null, tick = null, scrollT = null;
  var T = { acc: 0, since: 0, running: false, down: false }, lastJump = { i: 0, at: 0 };

  function elapsed() { return T.acc + (T.running ? (Date.now() - T.since) / 1000 : 0); }
  function lockWake() {
    if (!('wakeLock' in navigator) || wake) return;
    navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); }, function () {});
  }
  function unlockWake() { if (wake) { try { wake.release(); } catch (e) {} wake = null; } }
  function paras(t) { return String(t || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join(''); }

  function sections(p) {
    var s = p.sermon, st = SB.sermonStats(p, A().db.settings.cpm), out = [], at = 0;
    st.sections.forEach(function (x, i) {
      var html = '', label = x.label, note = '';
      if (x.key === 'intro') html = paras(s.intro);
      else if (x.key === 'illustrations') html = paras(s.illustrations);
      else if (x.key === 'conclusion') html = paras(s.conclusion);
      else { var pt = s.points[i - 1]; label = x.label + (pt.title ? '. ' + pt.title : ''); html = paras(pt.text); note = pt.note; }
      if (html || note || x.kind === 'point') out.push({ key: x.key, label: label, html: html, note: note, at: at, sec: x.seconds });
      at += x.seconds;
    });
    return out;
  }
  function body(p) {
    if (mode === 'text') {
      return '<h2 class="pp-ref">' + esc(p.scripture) + (p.passage.translation ? ' <small>' + esc(p.passage.translation) + '</small>' : '') + '</h2>' +
        (p.passage.text ? '<div class="pp-verses">' + SB.Reports.verseHtml(p.passage.text) + '</div>' : '<p class="pp-empty">본문 단계에 성경 본문을 넣으면 여기에 보입니다.</p>');
    }
    var secs = sections(p);
    if (mode === 'outline') {
      return (p.bigIdea ? '<p class="pp-idea">' + esc(p.bigIdea) + '</p>' : '') + '<ol class="pp-outline">' + secs.map(function (x, i) {
        return '<li data-sec="' + i + '"><b>' + esc(x.label) + '</b>' + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '<em>' + SB.formatClock(x.at) + '</em></li>';
      }).join('') + '</ol>';
    }
    return '<h2 class="pp-title">' + esc(p.title) + '</h2><p class="pp-ref-line">' + esc(p.scripture) + '</p>' +
      secs.map(function (x, i) {
        return '<section class="pp-sec" data-sec="' + i + '" id="pp-sec-' + i + '"><h3>' + esc(x.label) + '<span>' + SB.formatClock(x.at) + '</span></h3>' +
          (x.note ? '<p class="pp-note">' + I('note') + esc(x.note) + '</p>' : '') + (x.html || '<p class="pp-empty">원고가 비어 있습니다.</p>') + '</section>';
      }).join('') + '<p class="pp-end">— 끝 —</p>';
  }
  function render() {
    var p = cur, s = A().db.settings.pulpit;
    el.className = 'pulpit pp-' + s.theme;
    el.style.setProperty('--pp-size', s.size);
    el.innerHTML = '<header class="pp-head">' +
      '<button class="icon-btn" type="button" data-pp="close" aria-label="강단 모드 닫기">' + I('x') + '</button>' +
      '<div class="seg pp-modes" role="group">' + [['manu', '원고'], ['outline', '대지'], ['text', '본문']].map(function (m) { return '<button type="button" data-pp="mode" data-v="' + m[0] + '" aria-pressed="' + (m[0] === mode) + '">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<span class="pp-tools"><button class="icon-btn" type="button" data-pp="size" data-v="-1" aria-label="글자 작게">A−</button><button class="icon-btn" type="button" data-pp="size" data-v="1" aria-label="글자 크게">A+</button>' +
      '<button class="icon-btn" type="button" data-pp="theme" aria-label="바탕 바꾸기">' + I('sun') + '</button></span></header>' +
      '<div class="pp-body" id="pp-body" tabindex="-1">' + body(p) + '</div>' +
      '<footer class="pp-foot">' +
      '<button class="icon-btn" type="button" data-pp="jump" data-v="-1" aria-label="이전 대지">' + I('left') + '</button>' +
      '<div class="pp-timer"><button class="pp-clock" type="button" data-pp="toggle" aria-label="타이머 시작·멈춤"><b id="pp-clock">00:00</b></button><small id="pp-pace"></small></div>' +
      '<button class="icon-btn" type="button" data-pp="toggle" aria-label="시작·멈춤" id="pp-play">' + I(T.running ? 'pause' : 'play') + '</button>' +
      '<button class="icon-btn" type="button" data-pp="reset" aria-label="타이머 처음으로">' + I('clock') + '</button>' +
      '<button class="btn sm pp-dir" type="button" data-pp="dir" aria-pressed="' + T.down + '">' + (T.down ? '남은 시간' : '지난 시간') + '</button>' +
      '<button class="icon-btn" type="button" data-pp="jump" data-v="1" aria-label="다음 대지">' + I('right') + '</button>' +
      '</footer>';
    update();
  }
  function currentSec() {
    var b = document.getElementById('pp-body'); if (!b) return -1;
    var list = b.querySelectorAll('.pp-sec'), top = b.getBoundingClientRect().top + b.clientHeight * 0.3, idx = list.length ? 0 : -1;
    for (var i = 0; i < list.length; i++) if (list[i].getBoundingClientRect().top <= top) idx = i;
    return idx;
  }
  function update() {
    if (!el || el.hidden) return;
    var e = elapsed(), tgt = (cur.targetMinutes || 0) * 60, clock = document.getElementById('pp-clock');
    var shown = T.down && tgt ? tgt - e : e;
    clock.textContent = SB.formatClock(shown);
    var over = tgt && e > tgt, warn = tgt && !over && tgt - e <= 120;
    el.classList.toggle('pp-over', !!over);
    el.classList.toggle('pp-warn', !!warn);
    var pace = document.getElementById('pp-pace'), secs = sections(cur), i = mode === 'manu' ? currentSec() : -1;
    var msg = tgt ? '목표 ' + cur.targetMinutes + '분' : '';
    if (i >= 0 && secs[i] && e > 5) {
      var d = Math.round((e - secs[i].at) / 60);
      msg = secs[i].label.split('.')[0] + ' · ' + (Math.abs(d) < 1 ? '예정대로' : d > 0 ? '예정보다 ' + d + '분 늦음' : '예정보다 ' + (-d) + '분 빠름');
    }
    pace.textContent = msg;
    var b = document.getElementById('pp-body');
    if (b) Array.prototype.forEach.call(b.querySelectorAll('.pp-sec'), function (s, k) { s.classList.toggle('now', k === i); });
  }
  function toggle() {
    if (T.running) { T.acc = elapsed(); T.running = false; }
    else { T.since = Date.now(); T.running = true; }
    var b = document.getElementById('pp-play'); if (b) b.innerHTML = I(T.running ? 'pause' : 'play');
    update();
  }
  function jump(dir) {
    var b = document.getElementById('pp-body'); if (!b) return;
    var list = b.querySelectorAll('[data-sec]');
    if (mode !== 'manu' || !list.length) { b.scrollBy({ top: dir * b.clientHeight * 0.8, behavior: 'smooth' }); return; }
    var base = Date.now() - lastJump.at < 900 ? lastJump.i : currentSec();
    var i = Math.max(0, Math.min(list.length - 1, base + dir));
    lastJump = { i: i, at: Date.now() };
    b.scrollTo({ top: list[i].offsetTop - 12, behavior: 'smooth' });
  }
  function size(d) {
    var s = A().db.settings.pulpit;
    s.size = Math.round(Math.max(0.8, Math.min(2.4, s.size + d * 0.1)) * 10) / 10;
    el.style.setProperty('--pp-size', s.size); A().save();
  }
  function theme() {
    var s = A().db.settings.pulpit, order = ['light', 'sepia', 'dark'];
    s.theme = order[(order.indexOf(s.theme) + 1) % 3]; el.className = el.className.replace(/pp-(light|sepia|dark)/, 'pp-' + s.theme); A().save();
  }

  function open(p) {
    cur = p; el = document.getElementById('pulpit');
    if (T.pid !== p.id) { T = { acc: 0, since: 0, running: false, down: false, pid: p.id }; }
    el.hidden = false; document.body.classList.add('pp-open');
    render(); lockWake();
    clearInterval(tick); tick = setInterval(update, 500);
    var fs = el.requestFullscreen && A().ui.pulpitFull !== false;
    if (fs && !document.fullscreenElement) { el.requestFullscreen().catch(function () {}); }
    setTimeout(function () { var b = document.getElementById('pp-body'); if (b) b.focus(); }, 50);
  }
  function close() {
    if (!el || el.hidden) return;
    var e = Math.round(elapsed()), p = cur;
    if (T.running) { T.acc = elapsed(); T.running = false; }
    el.hidden = true; el.innerHTML = ''; document.body.classList.remove('pp-open');
    clearInterval(tick); unlockWake();
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    if (e >= 60) {
      A().toast('강단 모드 ' + SB.formatDuration(e) + ' · 설교 기록에 남길까요?', '남기기', function () {
        var d = SB.recordMinutes(p, e / 60); p.updatedAt = SB.now().toISOString(); A().save(); A().refresh();
        A().toast(d.date + ' 걸린 시간 ' + d.minutes + '분을 남겼습니다');
      });
    }
  }
  function isOpen() { return !!(el && !el.hidden); }
  function onClick(e) {
    var b = e.target.closest('[data-pp]'); if (!b) return;
    var a = b.getAttribute('data-pp'), v = b.getAttribute('data-v');
    if (a === 'close') close();
    else if (a === 'mode') { mode = v; render(); }
    else if (a === 'size') size(Number(v));
    else if (a === 'theme') theme();
    else if (a === 'toggle') toggle();
    else if (a === 'reset') { T.acc = 0; T.since = Date.now(); update(); }
    else if (a === 'dir') { T.down = !T.down; b.setAttribute('aria-pressed', T.down); b.textContent = T.down ? '남은 시간' : '지난 시간'; update(); }
    else if (a === 'jump') jump(Number(v));
  }
  function onKey(e) {
    if (!isOpen() || e.target.closest('input, textarea, select')) return;
    var k = e.key;
    if (k === 'Escape') { if (!document.fullscreenElement) close(); }
    else if (k === ' ') { e.preventDefault(); toggle(); }
    else if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); jump(1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); jump(-1); }
    else if (k === '+' || k === '=') size(1);
    else if (k === '-' || k === '_') size(-1);
    else if (k === 't' || k === 'T') theme();
  }
  function boot() {
    el = document.getElementById('pulpit');
    el.addEventListener('click', onClick);
    el.addEventListener('scroll', function () { clearTimeout(scrollT); scrollT = setTimeout(update, 120); }, true);
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && isOpen() && A().ui.closeOnFsExit) close(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && isOpen()) lockWake(); });
  }

  /* ================================================================ 말 속도 재기 (시트 안) */
  var C = { secs: 30, left: 0, timer: null, phase: 'pick' };
  function calSheet() {
    var app = A();
    C.phase = 'pick';
    app.openSheet('내 말 속도 재기', calBody(), null);
  }
  function calBody() {
    if (C.phase === 'pick') {
      return '<p class="confirm-text">설교하듯 소리 내어 아래 글을 읽습니다. 시간이 끝나면 <b>마지막으로 읽은 문장</b>을 누르세요. 그 결과로 예상 설교 시간을 맞춥니다.</p>' +
        '<div class="cal-pick"><button class="btn" type="button" data-sheet-act="cal-start" data-v="15">15초</button><button class="btn primary" type="button" data-sheet-act="cal-start" data-v="30">30초 (더 정확)</button></div>' +
        '<p class="hint">지금 설정: 분당 ' + A().db.settings.cpm + '자</p>';
    }
    if (C.phase === 'read') {
      return '<div class="cal-clock" id="cal-clock">' + C.left + '</div><ol class="cal-text">' + SB.CALIBRATION.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
        '<button class="btn block" type="button" data-sheet-act="cal-stop">그만 읽기</button>';
    }
    if (C.phase === 'mark') {
      return '<p class="confirm-text">마지막으로 <b>다 읽은</b> 문장을 누르세요.</p><ol class="cal-text pick">' + SB.CALIBRATION.map(function (s, i) { return '<li><button type="button" data-sheet-act="cal-mark" data-v="' + i + '">' + esc(s) + '</button></li>'; }).join('') + '</ol>';
    }
    var r = C.result;
    return '<div class="cal-result"><span class="label">' + r.seconds + '초 동안 ' + r.chars + '자</span><b>분당 ' + r.cpm + '자</b>' +
      (r.cpm !== r.cpmClamped ? '<small>설정 범위(' + SB.CPM_MIN + '~' + SB.CPM_MAX + ')에 맞춰 ' + r.cpmClamped + '자로 씁니다</small>' : '') + '</div>' +
      '<button class="btn primary block" type="button" data-sheet-act="cal-apply">이 속도로 맞추기</button><button class="btn block" type="button" data-sheet-act="cal-again">다시 재기</button>';
  }
  function calRefresh() { var b = document.querySelector('#sheet .sheet-body'); if (b) b.innerHTML = calBody(); }
  function calAct(a, v) {
    if (a === 'cal-start') {
      C.secs = Number(v); C.left = C.secs; C.phase = 'read'; calRefresh();
      clearInterval(C.timer);
      C.timer = setInterval(function () {
        C.left--; var c = document.getElementById('cal-clock'); if (c) c.textContent = Math.max(0, C.left);
        if (C.left <= 0 || !document.getElementById('cal-clock')) { clearInterval(C.timer); if (document.getElementById('cal-clock')) { C.phase = 'mark'; calRefresh(); } }
      }, 1000);
    } else if (a === 'cal-stop') { clearInterval(C.timer); C.secs = C.secs - Math.max(0, C.left); if (C.secs < 5) { C.phase = 'pick'; calRefresh(); A().toast('5초 이상 읽어야 잴 수 있습니다'); return true; } C.phase = 'mark'; calRefresh(); }
    else if (a === 'cal-mark') { C.result = SB.calibrationResult(Number(v), C.secs); C.phase = C.result ? 'done' : 'pick'; calRefresh(); }
    else if (a === 'cal-again') { C.phase = 'pick'; calRefresh(); }
    else if (a === 'cal-apply') {
      A().db.settings.cpm = C.result.cpmClamped; A().save(); A().closeSheet(); A().refresh();
      A().toast('말 속도를 분당 ' + C.result.cpmClamped + '자로 맞췄습니다');
    } else return false;
    return true;
  }

  SB.Pulpit = { open: open, close: close, isOpen: isOpen, boot: boot, calSheet: calSheet, calAct: calAct, _sections: sections };
})(window);
