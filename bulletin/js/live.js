/* =========================================================================
   주보 만들기 1.0 — live (진행 모드)
   큰 글씨로 지금 순서와 다음 순서, 지난 시간, 예정보다 빠름·늦음, 화면 꺼짐 방지.
   좌우 화살표·PageUp/PageDown(발 페달)으로도 넘어갑니다. 회중 화면이 아니라 인도자용입니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB, esc = WB.esc, br = WB.br, I = WB.icon;
  var st = null, wake = null, tick = 0, SIZES = [1, 1.2, 1.45, 1.75, 2.1];
  function box() { return document.getElementById('live'); }
  function clock(ms) { var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s = s % 60; function p(n) { return (n < 10 ? '0' : '') + n; } return (h ? h + ':' + p(m) : p(m)) + ':' + p(s); }
  function elapsed(s) { return s.acc + (s.run ? Date.now() - s.from : 0); }
  function lock() { if (root.navigator && 'wakeLock' in navigator) navigator.wakeLock.request('screen').then(function (w) { if (!st) { w.release(); return; } wake = w; }, function () {}); }
  function unlock() { if (wake) { try { wake.release(); } catch (e) {} wake = null; } }

  /* 예배 시작부터 잰 시간과 이 순서가 시작해야 할 시간의 차이(분) */
  function pace(b, i, ms) {
    var sc = WB.schedule(b), r = sc.rows[i], base = WB.parseClock(sc.start); if (!r || r.pre) return null;
    var min = ms / 60000, a = r.from - base, z = r.to - base;
    return min > z ? Math.floor(min - z) : min < a ? -Math.floor(a - min) : 0;
  }
  function html(s) {
    var b = s.b, x = b.items[s.i], n = b.items[s.i + 1], sc = WB.schedule(b), r = sc.rows[s.i];
    var who = WB.personOf(b, x), det = WB.detailOf(b, x);
    return '<div class="lv-top"><button class="icon-btn" type="button" data-lv="close" aria-label="진행 모드 닫기">' + I('x') + '</button><div class="lv-pos"><b>' + (s.i + 1) + ' / ' + b.items.length + '</b><span>' + esc(b.name) + '</span></div>' +
      '<button class="lv-size" type="button" data-lv="size" data-v="-1" aria-label="글자 작게">가−</button><button class="lv-size big" type="button" data-lv="size" data-v="1" aria-label="글자 크게">가+</button><button class="icon-btn" type="button" data-lv="list" aria-label="순서 목록" aria-expanded="' + !!s.list + '">' + I('list') + '</button></div>' +
      (s.list ? '<ol class="lv-list">' + b.items.map(function (y, i) { return '<li><button type="button" data-lv="go" data-v="' + i + '"' + (i === s.i ? ' aria-current="true"' : '') + '><span>' + sc.rows[i].start + '</span><b>' + esc(WB.titleOf(y)) + '</b><small>' + esc(WB.personOf(b, y)) + '</small></button></li>'; }).join('') + '</ol>' :
      '<div class="lv-main" style="--lz:' + SIZES[s.size] + '"><p class="lv-time">' + WB.dayMark(r.startDay) + r.start + ' ~ ' + r.end + ' · ' + r.min + '분' + (x.stand ? ' <em>기립</em>' : '') + (x.pub ? '' : ' <em>안에서만</em>') + '</p>' +
      '<h2>' + esc(WB.titleOf(x)) + '</h2>' + (det ? '<p class="lv-det">' + esc(det) + '</p>' : '') + x.songs.map(function (g) { return '<p class="lv-det">' + esc(WB.songLabel(g)) + '</p>'; }).join('') + (who ? '<p class="lv-who">' + esc(who) + '</p>' : '') +
      (x.say.trim() ? '<div class="lv-box"><small>인도자 멘트</small><p>' + br(x.say) + '</p></div>' : '') + (x.cue.trim() ? '<div class="lv-box cue"><small>방송 신호</small><p>' + br(x.cue) + '</p></div>' : '') +
      (x.lines.length ? '<div class="lv-lines">' + x.lines.map(function (l) { return '<p class="' + l.who + '"><b>' + WB.roleLabel(l.who) + '</b><span>' + br(l.text) + '</span></p>'; }).join('') + '</div>' : '') + (x.text.trim() ? '<p class="lv-text">' + br(x.text) + '</p>' : '') + '</div>') +
      '<div class="lv-next">' + (n ? '<small>다음</small><b>' + esc(WB.titleOf(n)) + '</b><span>' + esc([WB.detailOf(b, n), WB.personOf(b, n)].filter(Boolean).join(' · ')) + '</span>' : '<small>마지막 순서입니다</small>') + '</div>' +
      '<div class="lv-foot"><button class="btn" type="button" data-lv="prev"' + (s.i ? '' : ' disabled') + '>' + I('left') + '이전</button><button class="lv-clock" type="button" data-lv="timer"><b id="lv-clock"></b><small id="lv-pace"></small></button><button class="btn primary" type="button" data-lv="next"' + (n ? '' : ' disabled') + '>다음' + I('right') + '</button></div>';
  }
  function paint() { box().innerHTML = html(st); time(); }
  function time() {
    if (!st) return;
    var ms = elapsed(st), c = document.getElementById('lv-clock'), p = document.getElementById('lv-pace'), d = pace(st.b, st.i, ms);
    if (c) c.textContent = clock(ms);
    if (p) p.textContent = !st.run && !ms ? '눌러서 시간 재기' : !st.run ? '멈춤 · 눌러서 계속' : d == null ? '예배 전 준비' : d > 0 ? '예정보다 ' + d + '분 늦음' : d < 0 ? '예정보다 ' + -d + '분 빠름' : '예정대로';
  }
  function move(n) { if (!st) return; var to = Math.max(0, Math.min(st.b.items.length - 1, n)); if (to === st.i && !st.list) return; st.i = to; st.list = false; paint(); var m = box().querySelector('.lv-main'); if (m) m.scrollTop = 0; }
  function open(b) {
    if (!b.items.length) return false;
    st = { b: b, i: 0, size: 1, list: false, run: false, acc: 0, from: 0 };
    box().hidden = false; document.body.classList.add('live-open'); paint(); lock();
    clearInterval(tick); tick = setInterval(time, 1000);
    var f = box().querySelector('[data-lv="next"]'); if (f) f.focus();
    return true;
  }
  function close() { if (!st) return; st = null; clearInterval(tick); unlock(); box().hidden = true; box().innerHTML = ''; document.body.classList.remove('live-open'); }
  function act(k, v) {
    if (!st) return;
    if (k === 'close') { if (elapsed(st) > 60000 && !root.confirm('진행 모드를 닫을까요? 재던 시간은 사라집니다.')) return; close(); }
    if (k === 'next') move(st.i + 1); if (k === 'prev') move(st.i - 1); if (k === 'go') { st.list = true; move(Number(v)); }
    if (k === 'list') { st.list = !st.list; paint(); }
    if (k === 'size') { st.size = Math.max(0, Math.min(SIZES.length - 1, st.size + Number(v))); paint(); }
    if (k === 'timer') { if (st.run) { st.acc = elapsed(st); st.run = false; } else { st.from = Date.now(); st.run = true; } time(); }
  }
  function key(e) {
    if (!st) return false;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown') { move(st.i + 1); e.preventDefault(); } else if (k === 'ArrowLeft' || k === 'PageUp') { move(st.i - 1); e.preventDefault(); } else if (k === 'Escape') { act('close'); e.preventDefault(); }
    return true;
  }
  if (root.document) document.addEventListener('visibilitychange', function () { if (!document.hidden && st) lock(); });
  WB.Live = { open: open, close: close, act: act, key: key, html: html, pace: pace, clock: clock, isOpen: function () { return !!st; } };
})(typeof window !== 'undefined' ? window : globalThis);
