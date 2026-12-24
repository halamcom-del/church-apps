/* =========================================================================
   목장 교안 1.0 — reports (단톡 글 · 목원용 · 접는 나눔지 · 목자용 · 옵시디언 · 백업)
   목원에게 나가는 것에는 목자 도움말·돌아보기가 들어가지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var MG = root.MG, esc = MG.esc;
  function safeName(s) { return String(s).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').replace(/\s+/g, '-').slice(0, 80) || '목장교안'; }
  function fileName(g, kind) { return safeName(g.date + '-' + (g.title || '목장교안') + (kind ? '-' + kind : '')); }
  function br(t) { return MG.lines(t).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join(''); }
  function rule(n) { var s = ''; for (var i = 0; i < n; i++) s += '<i class="wl"></i>'; return s; }
  function refs(g) { return [g.ref, g.ref2].filter(Boolean).join(' · '); }

  /* ---------------------------------------------------------------- 단톡 글 */
  /* 미리 생각해 올 질문: 삶 속으로에서 앞의 둘 */
  function preQs(g, n) { var L = MG.onQs(MG.stepIn(g, 'life')); if (!L.length) L = MG.onQs(MG.stepIn(g, 'word')); return L.slice(0, n || 2); }
  function shareText(db, g) {
    var s = db.settings, L = ['[' + (s.cell || '목장') + ' 모임 안내]', '', MG.fmtMD(g.date) + ' 함께 나눌 말씀입니다.', '', '■ ' + (g.title || '목장 나눔')]; if (g.ref) L.push('본문: ' + refs(g)); if (g.core) L.push('', g.core);
    var q = preQs(g); if (q.length) { L.push('', '■ 미리 생각해 오세요'); q.forEach(function (x, i) { L.push((i + 1) + '. ' + x.text); }); } if (g.memory) L.push('', '■ 이번 주 외울 말씀', g.memory); L.push('', '편한 마음으로 오세요. 듣기만 하셔도 괜찮습니다.'); return L.join('\n');
  }
  function weekText(g) { var L = ['[이번 주 이렇게 살아 봐요]', '', (g.title ? '"' + g.title + '"' : '이번 주 말씀') + (g.ref ? ' (' + g.ref + ')' : '')]; if (g.acts.length) { L.push('', '■ 해 볼 일'); g.acts.forEach(function (a) { L.push('· ' + a.text); }); } if (g.prays.length) { L.push('', '■ 함께 기도해요'); g.prays.forEach(function (a) { L.push('· ' + a.text); }); } if (g.memory) L.push('', '■ 외울 말씀', g.memory); return L.join('\n'); }

  /* ---------------------------------------------------------------- 옵시디언 */
  function yaml(s) { return JSON.stringify(String(s || '')); }
  function wiki(s) { return String(s).replace(/[\[\]|#^]/g, ' ').trim(); }
  function markdown(g) {
    var L = ['---', 'title: ' + yaml(g.title), 'date: ' + g.date, '본문: ' + yaml(refs(g)), '설교자: ' + yaml(g.preacher), 'tags: [목장교안]', '---', '', '# ' + (g.title || '목장 교안'), '']; if (g.ref) L.push('본문: [[' + wiki(g.ref) + ']]' + (g.ref2 ? ' · [[' + wiki(g.ref2) + ']]' : ''), ''); if (g.core) L.push('> [!quote] 한 문장', '> ' + g.core, '');
    if (g.summary) L.push('## 말씀 요약', '', g.summary, ''); if (g.memory) L.push('> [!quote] 외울 말씀'), MG.lines(g.memory).forEach(function (l) { L.push('> ' + l); }), L.push(''); if (g.words.length) { L.push('| 낱말 | 풀이 | 구절 |', '| --- | --- | --- |'); g.words.forEach(function (w) { L.push('| ' + [w.term, w.mean, w.ref].map(function (x) { return x.replace(/\|/g, '/'); }).join(' | ') + ' |'); }); L.push(''); }
    if (g.open) L.push('> [!prayer] 여는 기도'), MG.lines(g.open).forEach(function (l) { L.push('> ' + l); }), L.push('');
    g.steps.forEach(function (s, i) { L.push('## ' + (i + 1) + '. ' + MG.stepOf(s.k).name + ' (' + s.min + '분)', ''); MG.onQs(s).forEach(function (q, n) { L.push('> [!question] ' + (n + 1) + '. ' + q.text); [['목자 도움말', q.tip], ['나올 만한 답', q.expect], ['조심할 점', q.care]].forEach(function (x) { if (x[1]) L.push('> **' + x[0] + '** ' + x[1].replace(/\n+/g, ' ')); }); q.more.forEach(function (m) { L.push('> - ' + m); }); L.push(''); }); });
    if (g.acts.length) { L.push('## 이번 주에 해 볼 일', ''); g.acts.forEach(function (a) { L.push('- [ ] ' + a.text); }); L.push(''); } if (g.prays.length) { L.push('## 함께 기도할 제목', ''); g.prays.forEach(function (a) { L.push('- ' + a.text); }); L.push(''); } if (g.close) L.push('> [!prayer] 닫는 기도'), MG.lines(g.close).forEach(function (l) { L.push('> ' + l); }), L.push(''); return L.join('\n');
  }

  /* ---------------------------------------------------------------- 인쇄 조각 */
  function head(db, g) { return '<header class="ph"><div><p class="ph-k">' + esc([db.settings.church, db.settings.cell || '목장 나눔'].filter(Boolean).join(' · ')) + '</p><h1>' + esc(g.title || '목장 나눔') + '</h1></div><p class="ph-d">' + esc(MG.fmtLong(g.date)) + (g.preacher ? '<br>말씀 ' + esc(g.preacher) : '') + '</p></header>'; }
  function wordBox(g) { return '<section class="pw"><p class="pw-r"><b>' + esc(g.ref || '본문') + '</b>' + (g.ref2 ? ' · ' + esc(g.ref2) : '') + '</p>' + (g.summary || g.core ? '<div>' + br(g.summary || g.core) + '</div>' : '') + (g.words.length ? '<dl>' + g.words.map(function (w) { return '<div><dt>' + esc(w.term) + '</dt><dd>' + esc(w.mean) + '</dd></div>'; }).join('') + '</dl>' : '') + '</section>'; }
  function stepHtml(g, k, writing) { var s = MG.stepIn(g, k), L = MG.onQs(s), t = MG.stepOf(k); if (!L.length) return ''; return '<section class="ps s-' + k + '"><h2>' + esc(t.name) + '</h2><ol>' + L.map(function (q) { return '<li><p>' + esc(q.text) + '</p>' + rule(writing[k] || 0) + '</li>'; }).join('') + '</ol></section>'; }
  function endHtml(g) { return '<section class="pe">' + (g.acts.length ? '<div><h2>이번 주에 해 볼 일</h2><ul class="box">' + g.acts.map(function (a) { return '<li>' + esc(a.text) + '</li>'; }).join('') + '</ul></div>' : '') + (g.prays.length ? '<div><h2>함께 기도해요</h2><ul>' + g.prays.map(function (a) { return '<li>' + esc(a.text) + '</li>'; }).join('') + '</ul>' + rule(1) + '</div>' : '') + '</section>'; }
  function memory(g) { return g.memory ? '<section class="pm"><h2>외울 말씀</h2>' + br(g.memory) + '</section>' : ''; }
  function pg(cls, body) { return '<div class="pg ' + cls + '"><div class="pg-in">' + body + '</div></div>'; }

  /* 목원용 A4 한 장. 글자 크기는 app.js의 fit이 종이에 맞춤 */
  function memberHtml(db, g) { var w = { word: 1, life: 2, pray: 0 }; return pg('a4', head(db, g) + wordBox(g) + stepHtml(g, 'open', w) + stepHtml(g, 'word', w) + stepHtml(g, 'life', w) + stepHtml(g, 'pray', w) + endHtml(g) + memory(g)); }
  /* 반 접는 나눔지: A4 가로 두 면(앞: 4면·1면, 뒤: 2면·3면) */
  function foldHtml(db, g) {
    var w = { word: 2, life: 3, pray: 0 }, p1 = '<div class="cov"><p class="ph-k">' + esc([db.settings.church, db.settings.cell].filter(Boolean).join(' · ') || '목장 나눔') + '</p><h1>' + esc(g.title || '목장 나눔') + '</h1><p class="cov-r">' + esc(refs(g)) + '</p>' + (g.memory ? '<div class="cov-m">' + br(g.memory) + '</div>' : '') + '<p class="cov-d">' + esc(MG.fmtLong(g.date)) + (g.preacher ? ' · 말씀 ' + esc(g.preacher) : '') + '</p><p class="cov-n">이름 <i></i></p></div>';
    return '<div class="sheet2">' + pg('a5', stepHtml(g, 'pray', w) + endHtml(g) + '<section><h2>한 주 메모</h2>' + rule(5) + '</section>') + pg('a5', p1) + '</div><div class="sheet2">' + pg('a5', wordBox(g) + stepHtml(g, 'open', w) + stepHtml(g, 'word', w)) + pg('a5', stepHtml(g, 'life', w)) + '</div>';
  }
  function leaderHtml(db, g) {
    var row = function (n, t) { return t ? '<p class="lt"><b>' + n + '</b> ' + esc(t).replace(/\n/g, '<br>') + '</p>' : ''; }, acc = 0;
    return '<article class="lead">' + head(db, g) + '<table class="ltime"><tr>' + g.steps.map(function (s) { var a = acc; acc += s.min; return '<td class="s-' + s.k + '"><b>' + esc(MG.stepOf(s.k).name) + '</b><span>' + s.min + '분 (' + a + '~' + acc + ')</span></td>'; }).join('') + '</tr></table>' + wordBox(g) + memory(g) + (g.open ? '<section class="lp"><h2>여는 기도</h2>' + br(g.open) + '</section>' : '') +
      g.steps.map(function (s) { var L = MG.onQs(s); return L.length ? '<section class="ps s-' + s.k + '"><h2>' + esc(MG.stepOf(s.k).name) + ' <small>' + s.min + '분</small></h2><ol>' + L.map(function (q) { return '<li><p class="lq">' + esc(q.text) + '</p>' + row('도움말', q.tip) + row('나올 만한 답', q.expect) + row('조심할 점', q.care) + row('이어서 물을 말', q.more.join(' / ')) + '</li>'; }).join('') + '</ol></section>' : ''; }).join('') +
      endHtml(g) + (g.close ? '<section class="lp"><h2>닫는 기도</h2>' + br(g.close) + '</section>' : '') + '<section class="lp"><h2>이럴 때는</h2>' + row('조용할 때', g.silence) + row('한 분이 길게 말할 때', g.talkative) + '</section></article>';
  }

  /* ---------------------------------------------------------------- 백업 */
  function backupObj(db) { var o = JSON.parse(JSON.stringify(db)); o.live = null; o.exportedAt = MG.nowIso(); return o; }
  function readBackup(o) { return MG.isObj(o) && o.app === 'mokjang-guide' && Array.isArray(o.guides) ? MG.normalize(o) : null; }
  MG.Reports = { safeName: safeName, fileName: fileName, preQs: preQs, shareText: shareText, weekText: weekText, markdown: markdown, memberHtml: memberHtml, foldHtml: foldHtml, leaderHtml: leaderHtml, backupObj: backupObj, readBackup: readBackup };
})(typeof window !== 'undefined' ? window : globalThis);
