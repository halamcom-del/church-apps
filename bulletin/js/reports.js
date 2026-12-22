/* =========================================================================
   주보 만들기 1.0 — reports (순서지 · 단톡 글 · 옵시디언 md · 글 파일)
   "안에서만" 순서와 멘트·방송 신호는 순서지에만 나옵니다.
   단톡 글에는 절대 넣지 않고, md·txt는 사용자가 켤 때만 넣습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB, esc = WB.esc, br = WB.br, one = WB.oneLine;

  function runsheet(db, b) {
    var sc = WB.schedule(b);
    var rows = b.items.map(function (x, i) {
      var r = sc.rows[i], det = WB.detailOf(b, x), more = x.songs.map(WB.songLabel).map(esc).join('<br>');
      return '<tr class="' + (x.pub ? '' : 'in') + '"><td class="c-t"><span class="tm">' + r.start + '</span><span class="en">' + (r.startDay ? WB.dayMark(r.startDay) + '<br>' : '') + '~ ' + (r.endDay !== r.startDay ? WB.dayMark(r.endDay) : '') + r.end + ' (' + r.min + '분)</span></td>' +
        '<td><span class="ti">' + esc(WB.titleOf(x)) + '</span>' + (x.stand ? '<span class="bd">기립</span>' : '') + (x.pre ? '<span class="bd">예배 전</span>' : '') + (x.pub ? '' : '<span class="bd">안에서만</span>') +
        (det ? '<span class="de">' + esc(det) + '</span>' : '') + (more ? '<span class="de">' + more + '</span>' : '') +
        x.lines.filter(function (l) { return l.text.trim(); }).map(function (l) { return '<span class="tx"><b>' + WB.roleLabel(l.who) + '</b> ' + br(l.text) + '</span>'; }).join('') + '</td>' +
        '<td class="c-p">' + esc(WB.personOf(b, x)) + '</td><td class="c-s">' + br(x.say.trim()) + '</td><td class="c-c">' + br(x.cue.trim()) + '</td></tr>';
    }).join('');
    return '<div class="rs"><header class="rs-head"><div><h1>' + esc(b.name) + ' 순서지</h1><p>' + esc([db.settings.church, WB.fmtDate(b.date), b.place].filter(Boolean).join(' · ')) + '</p><p>' +
      esc([b.preacher ? '설교 ' + b.preacher : '', b.leader ? '인도 ' + b.leader : '', b.sermonTitle ? '제목 ' + b.sermonTitle : '', b.sermonText].filter(Boolean).join(' · ')) + '</p></div>' +
      '<p class="rs-sum"><b>' + sc.start + ' ~ ' + WB.dayMark(sc.endDay) + sc.end + '</b><br>모두 ' + sc.total + '분' + (sc.target ? ' / 목표 ' + sc.target + '분<br>' + esc(WB.diffLabel(sc)) : '') + '</p></header>' +
      '<table><thead><tr><th class="c-t">시각</th><th>순서</th><th class="c-p">맡은 분</th><th class="c-s">인도자 멘트</th><th class="c-c">방송 신호</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5">예배 순서가 비어 있습니다.</td></tr>') + '</tbody></table>' +
      '<p class="rs-foot">인도자와 방송실만 보는 종이입니다. 회중에게 나누지 마세요.</p></div>';
  }

  /* 단톡방: o = {prayers, duties, people} */
  function chat(db, b, o) {
    o = o || {};
    var L = [], who = o.people !== false;
    L.push('[' + (db.settings.church || '교회') + '] ' + b.name);
    L.push([WB.fmtDate(b.date), WB.timeKo(b.start), b.place].filter(Boolean).join(' · '));
    var word = [b.sermonTitle, b.sermonText].filter(Boolean).join(' / ');
    if (word || (who && b.preacher)) L.push('말씀: ' + [word, who ? b.preacher : ''].filter(Boolean).join(' · '));
    var it = WB.publicItems(b);
    if (it.length) { L.push('', '■ 예배 순서'); it.forEach(function (x, i) { L.push((i + 1) + '. ' + one(x.title) + (x.detail ? ' - ' + one(x.detail) : '') + (who && x.person ? ' (' + one(x.person) + ')' : '')); x.songs.forEach(function (g) { L.push('   · ' + g); }); }); }
    var ads = WB.liveAds(b); if (ads.length) { L.push('', '■ 광고'); ads.forEach(function (a, i) { L.push((i + 1) + '. ' + one(a.text)); }); }
    var pr = o.prayers ? WB.livePrayers(b) : []; if (pr.length) { L.push('', '■ 함께 기도해요'); pr.forEach(function (p) { L.push('· ' + one(p.text)); }); }
    var du = o.duties ? WB.liveDuties(b) : []; if (du.length) { L.push('', '■ 섬기는 분 (이번 주 → 다음 주)'); du.forEach(function (d) { L.push('· ' + one(d.role) + ': ' + (one(d.now) || '-') + ' → ' + (one(d.next) || '-')); }); }
    return L.join('\n') + '\n';
  }

  function cellMd(s) { return one(s).replace(/\|/g, '\\|'); }
  function yaml(s) { return '"' + one(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }
  /* o = {inside: 안에서만 볼 것 포함, prayers, duties} */
  function markdown(db, b, o) {
    o = o || {};
    var L = ['---', 'title: ' + yaml(b.date + ' ' + b.name), 'date: ' + b.date, 'type: ' + yaml(b.type), 'season: ' + yaml(WB.seasonLabel(b, WB.modeOf(db))), 'preacher: ' + yaml(b.preacher), 'sermon: ' + yaml(b.sermonTitle), 'scripture: ' + yaml(b.sermonText), 'tags: [주보, 예배순서]', '---', '', '# ' + one(b.name) + ' 주보', ''];
    L.push('> [!info] 예배', '> ' + [WB.fmtDate(b.date), WB.timeKo(b.start), one(b.place)].filter(Boolean).join(' · '), '> 설교 ' + (one(b.preacher) || '-') + (b.leader ? ' · 인도 ' + one(b.leader) : ''), '');
    L.push('## 예배 순서', '');
    if (o.inside) {
      var sc = WB.schedule(b);
      L.push('| 시각 | 순서 | 내용 | 맡은 분 | 멘트 | 방송 신호 | 주보 |', '|---|---|---|---|---|---|---|');
      b.items.forEach(function (x, i) { var r = sc.rows[i]; L.push('| ' + [WB.dayMark(r.startDay) + r.start + '~' + r.end, WB.titleOf(x) + (x.stand ? ' *' : ''), [WB.detailOf(b, x)].concat(x.songs.map(WB.songLabel)).filter(Boolean).join(' / '), WB.personOf(b, x), x.say, x.cue, x.pub ? '' : '안에서만'].map(cellMd).join(' | ') + ' |'); });
    } else {
      L.push('| 순서 | 내용 | 맡은 분 |', '|---|---|---|');
      WB.publicItems(b).forEach(function (x) { L.push('| ' + [x.title + (x.stand ? ' *' : ''), [x.detail].concat(x.songs).filter(Boolean).join(' / '), x.person].map(cellMd).join(' | ') + ' |'); });
    }
    L.push('');
    var tx = WB.publicItems(b).filter(function (x) { return x.text || x.lines.length; });
    if (tx.length) { L.push('## 함께 읽는 글', ''); tx.forEach(function (x) { L.push('> [!quote] ' + one(x.title)); if (x.text) x.text.split(/\r?\n/).forEach(function (l) { L.push('> ' + l); }); x.lines.forEach(function (l) { L.push('> **' + WB.roleLabel(l.who) + '** ' + one(l.text)); }); L.push(''); }); }
    var ads = WB.liveAds(b); if (ads.length) { L.push('## 광고', ''); ads.forEach(function (a) { L.push('- ' + one(a.text)); }); L.push(''); }
    var pr = o.prayers ? WB.livePrayers(b) : []; if (pr.length) { L.push('## 기도제목', ''); pr.forEach(function (p) { L.push('- [ ] ' + one(p.text)); }); L.push(''); }
    var du = o.duties ? WB.liveDuties(b) : []; if (du.length) { L.push('## 섬기는 분', '', '| 맡은 일 | 이번 주 | 다음 주 |', '|---|---|---|'); du.forEach(function (d) { L.push('| ' + [d.role, d.now, d.next].map(cellMd).join(' | ') + ' |'); }); L.push(''); }
    if (b.sermonTitle.trim()) L.push('## 이어 보기', '', '- [[설교 - ' + one(b.sermonTitle).replace(/[\[\]|#^]/g, '') + ']]');
    return L.join('\n') + '\n';
  }
  function plain(db, b, o) {
    o = o || {};
    var t = chat(db, b, { prayers: o.prayers, duties: o.duties });
    var tx = WB.publicItems(b).filter(function (x) { return x.text || x.lines.length; });
    if (tx.length) t += '\n■ 함께 읽는 글\n' + tx.map(function (x) { return '[' + one(x.title) + ']\n' + (x.text ? x.text + '\n' : '') + x.lines.map(function (l) { return WB.roleLabel(l.who) + ': ' + one(l.text) + '\n'; }).join(''); }).join('\n');
    if (o.inside) {
      var sc = WB.schedule(b);
      t += '\n■ 순서지 (안에서만 보는 내용)\n' + b.items.map(function (x, i) { var r = sc.rows[i]; return WB.dayMark(r.startDay) + r.start + '~' + r.end + ' ' + one(WB.titleOf(x)) + (x.pub ? '' : ' [안에서만]') + ' / ' + (WB.personOf(b, x) || '-') + (x.say.trim() ? '\n   멘트: ' + one(x.say) : '') + (x.cue.trim() ? '\n   방송: ' + one(x.cue) : ''); }).join('\n') + '\n';
    }
    return t;
  }
  function filename(s, ext) { return (one(s).replace(/[\\\/:*?"<>|#%\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70) || '주보') + '.' + ext; }
  WB.Reports = { runsheet: runsheet, chat: chat, markdown: markdown, plain: plain, filename: filename };
})(typeof window !== 'undefined' ? window : globalThis);
