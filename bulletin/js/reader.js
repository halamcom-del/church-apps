/* =========================================================================
   주보 만들기 1.0 — reader (휴대폰 주보 읽기 화면)
   앱 안의 #/v/… 와 파일 하나짜리 주보가 같은 HTML·CSS를 씁니다.
   검사를 마친 묶음(Share.clean)만 받고, 아무것도 저장하지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB, esc = WB.esc, br = WB.br;

  var CSS = [
    '.rd{--rz:1;--rs:#3A2C6E;--rt:#3A2C6E;--bg:#FAF9F6;--card:#fff;--tx:#1C1B22;--mu:#5A5766;--ln:#DEDBD3;min-height:100vh;box-sizing:border-box;background:var(--bg);color:var(--tx);font-family:Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;font-size:calc(19px*var(--rz));line-height:1.65;word-break:keep-all;overflow-wrap:anywhere;padding-bottom:64px}',
    '.rd *{box-sizing:border-box}.rd h1,.rd h2,.rd h3,.rd p,.rd ol,.rd ul{margin:0;padding:0}.rd ol,.rd ul{list-style:none}',
    '.rd-top{background:var(--rs);color:#fff;padding:26px 20px 24px}.rd-in{max-width:680px;margin:0 auto}',
    '.rd-top .ch{font-size:.9em;font-weight:700;opacity:.92}.rd-top h1{font-size:1.65em;line-height:1.3;margin:6px 0 4px;letter-spacing:-.02em}.rd-top .dt{font-size:.92em;opacity:.95}',
    '.rd-bar{position:sticky;top:0;z-index:5;background:var(--card);border-bottom:1px solid var(--ln)}.rd-bar .rd-in{display:flex;align-items:center;gap:4px;padding:6px 10px}.rd-nav{display:flex;gap:2px;overflow-x:auto;flex:1;scrollbar-width:none}',
    '.rd-bar button{flex:0 0 auto;min-width:48px;min-height:48px;padding:0 13px;border:0;border-radius:10px;background:transparent;color:var(--tx);font:700 17px/1.2 inherit;font-family:inherit;cursor:pointer}.rd-bar button:active{background:var(--ln)}.rd-bar button:focus-visible{outline:3px solid var(--rt);outline-offset:-3px}',
    '.rd-size{display:flex;flex:0 0 auto;border-left:1px solid var(--ln);padding-left:4px}.rd-size button{border:0}.rd-size .sm{font-size:16px}.rd-size .lg{font-size:23px}',
    '.rd section{padding:26px 20px 4px;scroll-margin-top:62px}.rd h2{font-size:1.15em;color:var(--rt);margin-bottom:10px;letter-spacing:-.01em}',
    '.rd-word{padding-bottom:4px}.rd-word b{display:block;font-size:1.35em;line-height:1.4}.rd-word span{color:var(--mu)}.rd-verse{margin-top:12px!important;color:var(--mu)}',
    '.rd-ord>li{padding:14px 0;border-top:1px solid var(--ln)}.rd-ord>li:last-child{border-bottom:1px solid var(--ln)}.rd-r{display:flex;gap:14px;justify-content:space-between;align-items:baseline}.rd-r b{font-weight:750}.rd-r .pp{color:var(--mu);text-align:right;flex:0 1 auto;max-width:50%}.rd-d{font-size:1.02em}.rd-st{font-size:.78em;color:var(--rt);font-weight:700;margin-left:6px;white-space:nowrap}',
    '.rd details{margin-top:8px}.rd summary{cursor:pointer;color:var(--rt);font-weight:700;min-height:44px;display:flex;align-items:center;font-size:.92em}.rd summary::before{content:"+";width:22px;font-size:1.2em}.rd details[open] summary::before{content:"\\2212"}.rd-x{background:var(--card);border:1px solid var(--ln);border-radius:12px;padding:14px 16px}.rd-l{display:flex;gap:10px;margin-top:8px}.rd-l i{font-style:normal;font-weight:700;color:var(--mu);flex:0 0 2.6em}.rd-l.all span,.rd-l.people span{font-weight:700}',
    '.rd-ads>li{display:flex;gap:12px;padding:12px 0;border-top:1px solid var(--ln)}.rd-ads>li>b{color:var(--rt);flex:0 0 1.3em;text-align:right}.rd-ads a,.rd-info a{color:var(--rt);font-weight:700}',
    '.rd table{width:100%;border-collapse:collapse;font-size:.95em}.rd th,.rd td{text-align:left;padding:10px 6px;border-bottom:1px solid var(--ln);vertical-align:top}.rd thead th{color:var(--mu);font-size:.85em}',
    '.rd-info li{padding:5px 0}.rd-links a{display:flex;flex-direction:column;justify-content:center;min-height:56px;padding:8px 16px;margin-top:8px;border:1.5px solid var(--ln);border-radius:12px;background:var(--card);text-decoration:none}.rd-links small{font-weight:500;color:var(--mu);font-size:.75em}.rd-foot{margin:28px 20px 0;color:var(--mu);font-size:.8em;text-align:center}',
    '@media (max-width:480px){.rd-r .pp{max-width:46%}}',
    '@media (prefers-color-scheme:dark){.rd{--bg:#141419;--card:#1F1F27;--tx:#F1F0F5;--mu:#B9B7C6;--ln:#383845;--rt:var(--rd)}}'
  ].join('\n');

  /* 광고 글 속 http/https 주소만 누를 수 있게. 나머지는 글자 그대로 */
  function linkify(s) {
    var out = '', last = 0, re = /https?:\/\/[^\s<>"'`\\]+/gi, m;
    while ((m = re.exec(s))) {
      var u = m[0].replace(/[.,!?)\]}]+$/, ''), ok = WB.safeUrl(u);
      out += br(s.slice(last, m.index)) + (ok ? '<a href="' + esc(ok) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(u) + '</a>' : esc(u));
      last = m.index + u.length;
    }
    return out + br(s.slice(last));
  }
  function host(u) { return u.replace(/^https?:\/\//i, '').split(/[\/?#]/)[0]; }

  function html(c) {
    var s = WB.seasonFor(c.date, c.mode), nav = [], body = [];
    function sec(id, label, inner) { nav.push([id, label]); body.push('<section id="rd-' + id + '" class="rd-in">' + inner + '</section>'); }
    if (c.sermonTitle || c.sermonText || c.preacher || c.verse) body.push('<section class="rd-in rd-word"><h2>오늘의 말씀' + (c.series ? ' · ' + esc(c.series) : '') + '</h2>' + (c.sermonTitle ? '<b>' + esc(c.sermonTitle) + '</b>' : '') +
      '<span>' + esc([c.sermonText, c.preacher].filter(Boolean).join(' · ')) + '</span>' + (c.verse ? '<p class="rd-verse">' + br(c.verse) + '</p>' : '') + '</section>');
    if (c.items.length) sec('order', '순서', '<h2>예배 순서</h2><ol class="rd-ord">' + c.items.map(function (x) {
      var more = x.text || x.lines.length;
      return '<li><div class="rd-r"><b>' + esc(x.title) + (x.stand ? '<span class="rd-st">일어서서</span>' : '') + '</b>' + (x.person ? '<span class="pp">' + esc(x.person) + '</span>' : '') + '</div>' + (x.detail ? '<div class="rd-d">' + esc(x.detail) + '</div>' : '') +
        x.songs.map(function (g) { return '<div class="rd-d">' + esc(g) + '</div>'; }).join('') +
        (more ? '<details><summary>함께 읽는 글 보기</summary><div class="rd-x">' + (x.text ? '<p>' + br(x.text) + '</p>' : '') + x.lines.map(function (l) { return '<div class="rd-l ' + l.who + '"><i>' + WB.roleLabel(l.who) + '</i><span>' + br(l.text) + '</span></div>'; }).join('') + '</div></details>' : '') + '</li>';
    }).join('') + '</ol>');
    if (c.ads.length) sec('ads', '광고', '<h2>광고</h2><ol class="rd-ads">' + c.ads.map(function (a, i) { return '<li><b>' + (i + 1) + '</b><span>' + linkify(a) + '</span></li>'; }).join('') + '</ol>');
    if (c.prayers.length) sec('pray', '기도', '<h2>함께 기도해요</h2><ol class="rd-ads">' + c.prayers.map(function (a, i) { return '<li><b>' + (i + 1) + '</b><span>' + br(a) + '</span></li>'; }).join('') + '</ol>');
    if (c.duties.length) sec('duty', '섬김', '<h2>섬기는 분</h2><table><thead><tr><th scope="col">맡은 일</th><th scope="col">이번 주</th><th scope="col">다음 주</th></tr></thead><tbody>' + c.duties.map(function (d) { return '<tr><th scope="row">' + esc(d.role) + '</th><td>' + esc(d.now) + '</td><td>' + esc(d.next) + '</td></tr>'; }).join('') + '</tbody></table>');
    var f = c.info, tel = f.phone.replace(/[^\d+]/g, '');
    if (f.address || f.phone || f.text || f.services.length || f.links.length) sec('info', '안내', '<h2>교회 안내</h2>' +
      (f.services.length ? '<table><tbody>' + f.services.map(function (d) { return '<tr><th scope="row">' + esc(d.name) + '</th><td>' + esc(d.time) + '</td><td>' + esc(d.place) + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
      '<ul class="rd-info">' + (f.address ? '<li>' + esc(f.address) + '</li>' : '') + (f.phone ? '<li>' + (tel.length >= 7 ? '<a href="tel:' + esc(tel) + '">' + esc(f.phone) + '</a>' : esc(f.phone)) + '</li>' : '') + (f.text ? '<li>' + linkify(f.text) + '</li>' : '') + '</ul>' +
      (f.links.length ? '<div class="rd-links">' + f.links.map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(l.label || host(l.url)) + '<small>' + esc(host(l.url)) + '</small></a>'; }).join('') + '</div>' : ''));
    return '<div class="rd" data-rz="0" style="--rs:' + s.band + ';--rt:' + s.band + ';--rd:' + s.tint + '">' +
      '<header class="rd-top"><div class="rd-in"><div class="ch">' + esc([c.line, c.church].filter(Boolean).join(' ')) + (c.no ? ' · ' + esc(c.no) + (/호$/.test(c.no) ? '' : '호') : '') + '</div><h1>' + esc(c.name) + '</h1><div class="dt">' +
      esc([WB.fmtDate(c.date), WB.timeKo(c.start), c.place].filter(Boolean).join(' · ')) + '</div>' + (c.season ? '<div class="dt">' + esc(c.season) + '</div>' : '') + '</div></header>' +
      '<div class="rd-bar"><div class="rd-in"><div class="rd-nav">' + nav.map(function (n) { return '<button type="button" data-rd="jump" data-v="' + n[0] + '">' + n[1] + '</button>'; }).join('') + '</div>' +
      '<div class="rd-size" role="group" aria-label="글자 크기"><button type="button" class="sm" data-rd="size" data-v="-1" aria-label="글자 작게">가</button><button type="button" class="lg" data-rd="size" data-v="1" aria-label="글자 크게">가</button></div></div></div>' +
      body.join('') + (f.motto ? '<p class="rd-foot">' + esc(f.motto) + '</p>' : '') + '</div>';
  }
  /* 글자 크기·바로 가기. 파일 하나짜리 주보에도 이 함수가 그대로 들어감(바깥 변수 쓰지 않기) */
  function wire(doc) {
    var sizes = [0.88, 1, 1.18, 1.38, 1.62], at = 1;
    doc.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-rd]') : null; if (!t) return;
      var v = t.getAttribute('data-v'), box = doc.querySelector('.rd'); if (!box) return;
      if (t.getAttribute('data-rd') === 'size') { at = Math.max(0, Math.min(sizes.length - 1, at + Number(v))); box.style.setProperty('--rz', sizes[at]); }
      else { var el = doc.getElementById('rd-' + v); if (el) el.scrollIntoView({ block: 'start' }); }
    });
  }
  function errorHtml(msg) { return '<div class="rd"><section class="rd-in"><h2>주보를 열지 못했습니다</h2><p>' + esc(msg) + '</p></section></div>'; }
  WB.Reader = { CSS: CSS, html: html, wire: wire, linkify: linkify, errorHtml: errorHtml };
})(typeof window !== 'undefined' ? window : globalThis);
