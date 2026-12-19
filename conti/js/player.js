/* =========================================================================
   찬양 콘티 2.0 — player (연주 모드) · stage (가사 화면 조종)
   연주 모드: 큰 악보, 키 바꾸기, 카포 폼, 내슈빌 숫자, 2단, 메트로놈, 시작음,
             자동 스크롤, 발 페달(PageUp/PageDown·화살표), 화면 꺼짐 방지
   가사 화면: 슬라이드 목록을 눌러 송출. 새 창(present.html) 또는 이 기기 전체 화면.
   ========================================================================= */
(function (root) {
  'use strict';
  var PC = root.PC, M = PC.Music, R = PC.Reports, esc = PC.esc, I = PC.icon;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var A = function () { return PC.App; };

  /* ================================================================ 화면 꺼짐 방지 */
  var wake = null;
  function lockWake() {
    if (!('wakeLock' in navigator)) return;
    navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () {});
  }
  function releaseWake() { if (wake) { try { wake.release(); } catch (e) {} wake = null; } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && (P.st || S.overlay)) lockWake(); });

  /* ================================================================ 연주 모드 */
  var P = { st: null };
  var scrollTimer = null;

  function viewFor(inst) {
    var v = JSON.parse(JSON.stringify(A().db.settings.view));
    if (inst === 'guitar') v.shape = true;
    if (inst === 'drums' || inst === 'media') v.chords = false;
    return v;
  }
  /* set: 콘티(임시 콘티도 됨) · startItemId: 시작 곡 */
  function open(set, startItemId, temp) {
    var i = 0;
    if (startItemId) set.items.forEach(function (it, k) { if (it.id === startItemId) i = k; });
    P.st = { set: set, temp: !!temp, i: i, view: viewFor(A().db.settings.me.instrument), auto: 0, metro: false };
    var el = $('#player');
    el.hidden = false;
    document.body.classList.add('playing');
    render(true);
    lockWake();
    setTimeout(function () { var b = $('#player [data-p="close"]'); if (b) b.focus(); }, 30);
  }
  function close() {
    stopAuto(); PC.Audio.stop(); releaseWake();
    var el = $('#player'); el.hidden = true; el.innerHTML = '';
    document.body.classList.remove('playing');
    var was = P.st; P.st = null;
    if (was && !was.temp) A().refresh();
  }
  function cur() { var st = P.st; return st.set.items[st.i]; }

  function render(top) {
    var st = P.st, db = A().db, set = st.set, it = cur(), v = st.view;
    if (!it) { close(); return; }
    var inf = PC.itemInfo(db, it, { shape: v.shape });
    var secs = M.resolveForm(inf.chart, inf.formList);
    var n = set.items.length;
    var nextInf = st.i + 1 < n ? PC.itemInfo(db, set.items[st.i + 1], {}) : null;
    var capoTxt = inf.capo ? (v.shape ? '카포 ' + inf.capo + ' · ' + inf.capoForm + '폼으로 보는 중' : '카포 ' + inf.capo + ' ' + inf.capoForm + '폼') : '';
    var h = '<div class="pl-top">' +
      '<button class="icon-btn" data-p="close" type="button" aria-label="연주 모드 닫기">' + I('x') + '</button>' +
      '<div class="pl-where"><b>' + (st.i + 1) + ' / ' + n + '</b><span>' + esc(set.name) + '</span></div>' +
      '<div class="pl-key"><button class="icon-btn sm" data-p="key" data-v="-1" type="button" aria-label="반음 내리기">' + I('minus', 'sm') + '</button>' +
      '<b>' + esc(inf.target) + '</b><button class="icon-btn sm" data-p="key" data-v="1" type="button" aria-label="반음 올리기">' + I('plus', 'sm') + '</button></div>' +
      '<button class="icon-btn" data-p="opts" type="button" aria-label="보기 설정" aria-expanded="' + !!st.opts + '">' + I('sliders') + '</button></div>';
    if (st.opts) {
      h += '<div class="pl-opts">' +
        optBtn('chords', v.chords, '코드') + optBtn('shape', v.shape, '카포 폼') + optBtn('numbers', v.numbers, '숫자 1·4·5') + optBtn('twoCol', v.twoCol, '2단') +
        '<span class="pl-size"><button class="icon-btn sm" data-p="size" data-v="-1" type="button" aria-label="글자 작게">' + I('minus', 'sm') + '</button><b>가</b>' +
        '<button class="icon-btn sm" data-p="size" data-v="1" type="button" aria-label="글자 크게">' + I('plus', 'sm') + '</button></span></div>';
    }
    h += '<div class="pl-scroll" id="pl-scroll" tabindex="-1"><div class="pl-page" style="--ps:' + v.size + '">' +
      '<header class="pl-head"><h2>' + esc(inf.song.title) + '</h2>' +
      '<p>' + esc([inf.target + (inf.diff ? ' (원곡 ' + inf.origKey + ')' : ''), capoTxt, inf.bpm ? inf.bpm + ' BPM' : '', inf.time].filter(Boolean).join(' · ')) + '</p>' +
      (inf.formList.length ? '<p class="pl-form">' + inf.formList.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') + '</p>' : '') +
      (it.note ? '<p class="pl-note">' + I('message', 'xs') + esc(it.note) + '</p>' : '') +
      (it.leader ? '<p class="pl-note">' + I('mic', 'xs') + '인도 ' + esc(it.leader) + '</p>' : '') + '</header>' +
      '<div class="pl-sheet' + (v.twoCol ? ' two' : '') + '">' + (inf.chartHas ? R.sheetHtml(inf.chart, { semis: inf.semis, flat: inf.flat, chords: v.chords, numKey: v.numbers ? inf.dispKey : '', sections: secs.sections }) : '<p class="hint">이 곡에는 코드·가사가 없습니다.</p>') + '</div>' +
      (inf.song.copyright || inf.song.ccli ? '<p class="pl-copy">' + esc([inf.song.copyright, inf.song.ccli ? 'CCLI ' + inf.song.ccli : ''].filter(Boolean).join(' · ')) + '</p>' : '') +
      (nextInf ? '<button class="pl-next" data-p="next" type="button">다음 곡 ' + I('right', 'sm') + '<b>' + esc(nextInf.song.title) + '</b><span>' + esc(nextInf.target) + (nextInf.bpm ? ' · ' + nextInf.bpm : '') + '</span></button>' : '<p class="pl-end">마지막 곡입니다</p>') +
      '</div></div>';
    h += '<div class="pl-bar">' +
      '<button class="pl-btn" data-p="prev" type="button"' + (st.i ? '' : ' disabled') + '>' + I('left') + '<span>이전</span></button>' +
      '<button class="pl-btn' + (st.metro ? ' on' : '') + '" data-p="metro" type="button" aria-pressed="' + st.metro + '">' + I('metro') + '<span id="pl-beat">' + (inf.bpm || 76) + '</span></button>' +
      '<button class="pl-btn" data-p="count" type="button">' + I('hash') + '<span>카운트</span></button>' +
      '<button class="pl-btn" data-p="pitch" type="button">' + I('tuning') + '<span>시작음</span></button>' +
      '<button class="pl-btn' + (st.auto ? ' on' : '') + '" data-p="auto" type="button" aria-pressed="' + !!st.auto + '">' + I(st.auto ? 'pause' : 'down') + '<span>' + (st.auto ? '스크롤 ' + st.auto : '스크롤') + '</span></button>' +
      '<button class="pl-btn" data-p="next" type="button"' + (st.i < n - 1 ? '' : ' disabled') + '>' + I('right') + '<span>다음</span></button></div>';
    var el = $('#player'), sc = $('#pl-scroll'), y = sc ? sc.scrollTop : 0;
    el.innerHTML = h;
    $('#pl-scroll').scrollTop = top ? 0 : y;
    if (st.metro) PC.Audio.start(inf.bpm || 76, beatsOf(inf.time));
  }
  function optBtn(k, on, label) { return '<button class="chip" data-p="opt" data-v="' + k + '" type="button" aria-pressed="' + !!on + '">' + label + '</button>'; }
  function beatsOf(time) { var b = parseInt(String(time || '4/4').split('/')[0], 10) || 4; return b === 6 || b === 9 || b === 12 ? b / 3 : b; }   /* 6/8은 점4분음표 두 박 */

  function go(d) {
    var st = P.st, n = st.set.items.length, j = st.i + d;
    if (j < 0 || j >= n) return false;
    st.i = j; stopAuto(); render(true);
    return true;
  }
  function page(dir) {
    var sc = $('#pl-scroll'); if (!sc) return;
    var step = sc.clientHeight * 0.8;
    if (dir > 0) {
      if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4) { go(1); return; }
      sc.scrollBy({ top: step, behavior: 'smooth' });
    } else {
      if (sc.scrollTop <= 2) { if (go(-1)) { var s2 = $('#pl-scroll'); s2.scrollTop = s2.scrollHeight; } return; }
      sc.scrollBy({ top: -step, behavior: 'smooth' });
    }
  }
  function stopAuto() { if (scrollTimer) clearInterval(scrollTimer); scrollTimer = null; if (P.st) P.st.auto = 0; }
  function startAuto(speed) {
    if (scrollTimer) clearInterval(scrollTimer);
    P.st.auto = speed;
    var acc = 0;
    scrollTimer = setInterval(function () {
      var sc = $('#pl-scroll'); if (!sc) return;
      acc += 0.25 + speed * 0.25;
      if (acc >= 1) { sc.scrollTop += Math.floor(acc); acc -= Math.floor(acc); }
      if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) { stopAuto(); render(false); }
    }, 40);
  }

  function onClick(e) {
    var b = e.target.closest('[data-p]'); if (!b || !P.st) return;
    var act = b.getAttribute('data-p'), st = P.st, db = A().db, it = cur();
    switch (act) {
      case 'close': close(); break;
      case 'prev': go(-1); break;
      case 'next': go(1); break;
      case 'opts': st.opts = !st.opts; render(false); break;
      case 'opt': st.view[b.dataset.v] = !st.view[b.dataset.v]; render(false); break;
      case 'size': {
        var sizes = [0.85, 1, 1.2, 1.45, 1.75], k = sizes.indexOf(st.view.size); if (k < 0) k = 1;
        st.view.size = sizes[Math.max(0, Math.min(sizes.length - 1, k + Number(b.dataset.v)))]; render(false); break;
      }
      case 'key': {
        var inf = PC.itemInfo(db, it, {});
        it.key = M.transposeKey(inf.target, Number(b.dataset.v));
        if (!st.temp) { it.capo = 'auto'; PC.rememberKey(db, st.set, it); st.set.updatedAt = PC.now().toISOString(); A().save(); }
        render(false); break;
      }
      case 'metro': {
        st.metro = !st.metro;
        if (st.metro) { var i2 = PC.itemInfo(db, it, {}); if (!PC.Audio.start(i2.bpm || 76, beatsOf(i2.time))) { st.metro = false; A().toast('이 브라우저는 소리를 낼 수 없습니다'); } }
        else PC.Audio.stop();
        render(false); break;
      }
      case 'count': { st.metro = false; var i3 = PC.itemInfo(db, it, {}); PC.Audio.countIn(i3.bpm || 76, beatsOf(i3.time)); render(false); break; }
      case 'pitch': { var i4 = PC.itemInfo(db, it, {}); if (!PC.Audio.playKey(i4.target)) A().toast('이 브라우저는 소리를 낼 수 없습니다'); break; }
      case 'auto': {
        var next = st.auto >= 3 ? 0 : st.auto + 1;
        if (next) startAuto(next); else stopAuto();
        render(false); break;
      }
    }
  }
  function onKey(e) {
    if (!P.st || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (k === 'Escape') { e.preventDefault(); close(); }
    else if (k === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (k === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (k === 'PageDown' || k === 'ArrowDown' || (k === ' ' && !e.target.closest('button'))) { e.preventDefault(); page(1); }
    else if (k === 'PageUp' || k === 'ArrowUp') { e.preventDefault(); page(-1); }
    else if (k === 'Enter' && !e.target.closest('button')) { e.preventDefault(); page(1); }
  }
  PC.Audio.on(function (b) {
    var el = $('#pl-beat'); if (!el) return;
    el.parentNode.classList.toggle('tick', b === 0);
    el.parentNode.classList.toggle('tock', b > 0);
  });

  /* ================================================================ 가사 화면 */
  var S = { setId: '', slides: [], i: -1, black: false, win: null, overlay: false };
  var chan = null;
  try { chan = new BroadcastChannel('praise-conti-present'); } catch (e) {}

  function stageSlides(set) {
    var db = A().db;
    return R.slidesForSet(db, set, { perSlide: db.settings.perSlide });
  }
  function msg() {
    var sl = S.slides[S.i], db = A().db;
    return { type: 'slide', black: S.black || !sl, lines: sl ? sl.lines : [], title: sl && sl.first && db.settings.slideTitles ? sl.title : '', n: S.i + 1, total: S.slides.length };
  }
  function send() {
    var m = msg();
    if (chan) try { chan.postMessage(m); } catch (e) {}
    if (S.win && !S.win.closed) try { S.win.postMessage(m, '*'); } catch (e) {}
    if (S.overlay) drawOverlay(m);
    var info = $('#stage-now');
    if (info) info.innerHTML = m.black ? '<b>검은 화면</b>' : '<b>' + m.n + ' / ' + m.total + '</b> ' + esc(m.lines.join(' / '));
    Array.prototype.forEach.call(document.querySelectorAll('[data-slide]'), function (b) { b.setAttribute('aria-current', String(Number(b.dataset.slide) === S.i && !S.black)); });
    var curB = document.querySelector('[data-slide="' + S.i + '"]');
    if (curB && curB.scrollIntoView && !S.overlay) curB.scrollIntoView({ block: 'nearest' });
    var bb = $('[data-act="stage-black"]'); if (bb) bb.setAttribute('aria-pressed', String(S.black));
  }
  if (chan) chan.onmessage = function (e) { if (e.data && e.data.type === 'hello' && S.setId) send(); };
  root.addEventListener('message', function (e) {
    if (S.win && e.source === S.win && e.data && e.data.type === 'hello') send();
  });

  function stageView(set) {
    var db = A().db;
    if (S.setId !== set.id) { S.setId = set.id; S.i = -1; S.black = false; }
    S.slides = stageSlides(set);
    if (S.i >= S.slides.length) S.i = S.slides.length - 1;
    var h = '<div class="stage-ctl panel">' +
      '<p class="stage-now" id="stage-now" aria-live="polite"><b>아직 띄우지 않음</b> 첫 가사를 누르면 화면에 나갑니다</p>' +
      '<div class="stage-btns"><button class="btn primary" data-act="stage-window" type="button">' + I('screen') + '화면 창 열기</button>' +
      '<button class="btn" data-act="stage-here" type="button">' + I('expand') + '이 기기에서 띄우기</button>' +
      '<button class="btn" data-act="stage-black" type="button" aria-pressed="' + S.black + '">' + I('sun') + '검은 화면</button></div>' +
      '<div class="stage-btns"><button class="btn sm" data-act="stage-step" data-v="-1" type="button">' + I('left', 'sm') + '이전</button>' +
      '<button class="btn sm primary" data-act="stage-step" data-v="1" type="button">다음' + I('right', 'sm') + '</button>' +
      PC.Views.seg('stage-per', db.settings.perSlide, [{ v: 1, label: '1줄' }, { v: 2, label: '2줄' }, { v: 3, label: '3줄' }, { v: 4, label: '4줄' }]) + '</div>' +
      '<p class="hint">방송실 PC: "화면 창 열기" → 새 창을 프로젝터 쪽 화면으로 끌어 옮기고 두 번 눌러 전체 화면. 이 창에서는 → ← 또는 PageDown/PageUp로 넘기고, B는 검은 화면입니다.</p></div>';
    if (!S.slides.length) h += PC.Views.empty('screen', '띄울 가사가 없습니다', '곡에 섹션과 가사를 넣으면 송폼 순서대로 가사 화면이 만들어집니다.');
    var lastNo = 0;
    h += S.slides.map(function (sl, k) {
      var head = '';
      if (sl.songNo !== lastNo) { lastNo = sl.songNo; head = (k ? '</div>' : '') + '<h3 class="stage-song">' + sl.songNo + '. ' + esc(sl.title) + '</h3><div class="stage-grid">'; }
      return head + '<button class="slide" type="button" data-act="stage-go" data-slide="' + k + '" aria-current="' + (k === S.i && !S.black) + '">' +
        (sl.sectionStart ? '<small>' + esc(M.sectionTitle(sl.section)) + '</small>' : '') + sl.lines.map(esc).join('<br>') + '</button>';
    }).join('') + (S.slides.length ? '</div>' : '');
    return h;
  }
  function stageGo(i) {
    if (!S.slides.length) return;
    S.i = Math.max(0, Math.min(S.slides.length - 1, i)); S.black = false; send();
  }
  function stageStep(d) { stageGo(S.i < 0 ? 0 : S.i + d); }
  function stageBlack() { S.black = !S.black; send(); }
  function stageWindow() {
    var w = root.open('present.html', 'praise-conti-screen', 'popup,width=960,height=540');
    if (!w) { A().toast('팝업이 막혔습니다. 주소창의 팝업 허용을 눌러 주세요'); return; }
    S.win = w;
    setTimeout(send, 600);
  }
  function stageHere() {
    S.overlay = true;
    var el = $('#screen'); el.hidden = false;
    var fs = el.requestFullscreen || el.webkitRequestFullscreen;
    if (fs) try { var pr = fs.call(el); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
    lockWake();
    if (S.i < 0) S.i = 0;
    send();
  }
  function closeOverlay() {
    S.overlay = false;
    var el = $('#screen'); el.hidden = true; el.innerHTML = '';
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    releaseWake();
  }
  function drawOverlay(m) {
    var el = $('#screen');
    el.innerHTML = '<div class="scr-text' + (m.black ? ' black' : '') + '">' + (m.title ? '<p class="scr-title">' + esc(m.title) + '</p>' : '') +
      m.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>' +
      '<div class="scr-tools"><button type="button" data-scr="prev" aria-label="이전">' + I('left') + '</button><span>' + (m.black ? '검은 화면' : m.n + ' / ' + m.total) + '</span><button type="button" data-scr="black" aria-label="검은 화면">' + I('sun') + '</button><button type="button" data-scr="next" aria-label="다음">' + I('right') + '</button><button type="button" data-scr="close" aria-label="닫기">' + I('x') + '</button></div>';
    fitText($('.scr-text', el));
  }
  function fitText(box) {
    if (!box || box.classList.contains('black')) return;
    var size = Math.min(root.innerWidth / 11, root.innerHeight / 5.2);
    box.style.fontSize = size + 'px';
    for (var g = 0; g < 30 && (box.scrollWidth > box.clientWidth + 2 || box.scrollHeight > box.clientHeight + 2); g++) { size *= 0.92; box.style.fontSize = size + 'px'; }
  }
  function onScreenClick(e) {
    var b = e.target.closest('[data-scr]');
    if (!b) { stageStep(1); return; }
    var a = b.getAttribute('data-scr');
    if (a === 'prev') stageStep(-1); else if (a === 'next') stageStep(1); else if (a === 'black') stageBlack(); else if (a === 'close') closeOverlay();
  }
  function onStageKey(e) {
    if (P.st || e.altKey || e.ctrlKey || e.metaKey) return;
    var r = A().route;
    if (r.name !== 'stage' && !S.overlay) return;
    var t = e.target;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ') { e.preventDefault(); stageStep(1); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); stageStep(-1); }
    else if (k === 'b' || k === 'B' || k === '.') { e.preventDefault(); stageBlack(); }
    else if (k === 'Escape' && S.overlay) { closeOverlay(); }
    else if (k === 'Home') { e.preventDefault(); stageGo(0); }
  }

  function boot() {
    $('#player').addEventListener('click', onClick);
    $('#screen').addEventListener('click', onScreenClick);
    document.addEventListener('keydown', function (e) { if (P.st) onKey(e); else onStageKey(e); });
    root.addEventListener('resize', function () { if (S.overlay) fitText($('#screen .scr-text')); });
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && S.overlay) { /* 전체 화면만 풀림: 오버레이는 유지 */ } });
  }

  PC.Player = { open: open, close: close, isOpen: function () { return !!P.st; }, boot: boot };
  PC.Stage = { view: stageView, go: stageGo, step: stageStep, black: stageBlack, openWindow: stageWindow, here: stageHere, closeOverlay: closeOverlay, send: send };
})(window);
