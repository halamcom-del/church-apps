/* 찬양 콘티 2.0 — 가사 화면 창 (present.html)
   조종 화면(같은 주소의 앱)에서 BroadcastChannel 또는 postMessage로 받은 가사만 그립니다. */
(function () {
  'use strict';
  var txt = document.getElementById('txt'), last = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fit() {
    if (txt.classList.contains('off')) return;
    var size = Math.min(innerWidth / 11, innerHeight / 5.2);
    txt.style.fontSize = size + 'px';
    for (var g = 0; g < 30 && (txt.scrollWidth > txt.clientWidth + 2 || txt.scrollHeight > txt.clientHeight + 2); g++) { size *= 0.92; txt.style.fontSize = size + 'px'; }
  }
  function show(m) {
    if (!m || m.type !== 'slide') return;
    last = m;
    document.body.classList.add('ready');
    if (m.black || !m.lines || !m.lines.length) { txt.classList.add('off'); return; }
    txt.innerHTML = (m.title ? '<p class="t">' + esc(m.title) + '</p>' : '') + m.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
    txt.classList.remove('off');
    fit();
  }
  var chan = null;
  try { chan = new BroadcastChannel('praise-conti-present'); chan.onmessage = function (e) { show(e.data); }; chan.postMessage({ type: 'hello' }); } catch (e) {}
  addEventListener('message', function (e) { if (e.source === window.opener) show(e.data); });
  if (window.opener) try { window.opener.postMessage({ type: 'hello' }, '*'); } catch (e) {}
  function full() {
    var el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (document.fullscreenElement) document.exitFullscreen(); else if (f) f.call(el);
  }
  document.getElementById('fs').onclick = full;
  addEventListener('dblclick', full);
  addEventListener('keydown', function (e) { if (e.key === 'f' || e.key === 'F') full(); });
  addEventListener('resize', function () { if (last) show(last); });
})();
