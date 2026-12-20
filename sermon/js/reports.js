/* =========================================================================
   설교 워크벤치 2.0 — reports (내보내기 · 공유 파일)
   옵시디언 마크다운 · A4 인쇄 · 원고 글 · 목장 나눔지 · 주보 요약 · 설교 파일(.sermon.json)
   DOM 없음. 돌아보기(after)·전한 곳(deliveries)은 개인 기록이라 공유 파일에 넣지 않습니다. 씨앗함은 db 단위라 들어가지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var SB = root.SB, esc = SB.esc;

  function yq(s) { return '"' + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }
  function mdCell(s) { return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>'); }
  function uniq(a) { var seen = {}; return a.filter(function (x) { if (!x || seen[x]) return false; seen[x] = 1; return true; }); }
  function lines(s) { return String(s || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean); }
  function seasonName(p) {
    try { var d = SB.parseISO(p.date); return d && root.Liturgy ? root.Liturgy.seasonOf(d, 'creation').label : ''; } catch (e) { return ''; }
  }

  /* --------------------------------------------------------------- 옵시디언 */
  function markdown(p, cpm) {
    var st = SB.sermonStats(p, cpm), L = [], s = p.sermon, ps = p.passage;
    L.push('---', 'title: ' + yq(p.title), 'date: ' + p.date, 'scripture: ' + yq(p.scripture), 'worship_type: ' + yq(p.worshipTypes.join(', ')));
    if (p.preacher) L.push('preacher: ' + yq(p.preacher));
    if (p.series) L.push('series: ' + yq(p.series));
    var season = seasonName(p); if (season) L.push('season: ' + yq(season));
    L.push('status: ' + yq(SB.statusLabel(p.status)));
    L.push('estimated_minutes: ' + Math.round(st.total.seconds / 6) / 10, 'estimated_time: ' + yq(st.totalText), 'cpm: ' + st.cpm, 'chars_no_space: ' + st.total.withoutSpaces);
    if (p.targetMinutes) L.push('target_minutes: ' + p.targetMinutes);
    L.push('tags:');
    uniq(['설교'].concat(p.tags)).forEach(function (t) { L.push('  - ' + yq(t)); });
    L.push('---', '', '# ' + (p.title || '제목 없는 설교'), '');
    L.push('> [!info] 설교 개요');
    L.push('> - **성경**: ' + (p.scripture || '—') + (ps.translation ? ' (' + ps.translation + ')' : ''));
    L.push('> - **예배**: ' + (p.worshipTypes.join(', ') || '—'));
    L.push('> - **설교일**: ' + p.date + (season ? ' · ' + season : ''));
    L.push('> - **설교자**: ' + (p.preacher || '—'));
    if (p.series) L.push('> - **시리즈**: ' + p.series);
    L.push('> - **분량**: ' + SB.fmtNum(st.total.withoutSpaces) + '자(공백 제외) · 약 ' + st.totalText + ' (분당 ' + st.cpm + '자)');
    if (p.bigIdea) L.push('', '> [!tip] 한 문장 요지', '> ' + p.bigIdea);
    L.push('');
    if (ps.text) {
      L.push('## 1. 성경 본문', '', '> [!quote] ' + (p.scripture || '본문') + (ps.translation ? ' (' + ps.translation + ')' : ''));
      SB.parseVerses(ps.text).forEach(function (v) { L.push('> ' + (v.num != null ? '**' + v.num + '** ' : '') + v.text); });
      L.push('');
    }
    L.push('## 2. 본문 구조와 주해 질문', '');
    if (ps.structure) L.push('### 문학 구조 · 단락 구분', '', '```', ps.structure.trim(), '```', '');
    if (ps.questions.length) {
      L.push('### 주해 질문', '');
      ps.questions.forEach(function (q) {
        L.push('- [' + (q.done ? 'x' : ' ') + '] ' + q.q);
        if (q.answer) lines(q.answer).forEach(function (a) { L.push('    - ' + a); });
      });
      L.push('');
    }
    L.push('## 3. 원어 연구', '');
    if (p.words.length) {
      L.push('| 원어 | 음역 | Strong\'s | 절 | 문법 · 품사 | 사전 의미 | 본문 해석 메모 |', '| --- | --- | --- | --- | --- | --- | --- |');
      p.words.forEach(function (w) { L.push('| ' + [w.original, w.translit, w.strong, w.verse, w.grammar, w.meaning, w.note].map(mdCell).join(' | ') + ' |'); });
    } else L.push('_원어 카드가 아직 없습니다._');
    L.push('', '## 4. 전승 비교와 교차 구절', '', '### 전승 비교', '');
    if (p.haggadah.length) {
      p.haggadah.forEach(function (h, i) {
        L.push('#### ' + (i + 1) + '. ' + (h.source || '출처 미상') + (h.type ? ' — ' + h.type : ''), '', '> [!info] 전승 요약');
        lines(h.content).forEach(function (l) { L.push('> ' + l); });
        L.push('');
        if (h.insight) { L.push('> [!quote] 본문 대조 · 신학적 통찰'); lines(h.insight).forEach(function (l) { L.push('> ' + l); }); L.push(''); }
      });
    } else L.push('_전승 비교 항목이 아직 없습니다._', '');
    L.push('### 교차 구절', '');
    if (p.crossRefs.length) p.crossRefs.forEach(function (r) { L.push('- [[' + (r.ref || '구절') + ']]' + (r.note ? ' — ' + r.note : '')); });
    else L.push('_교차 구절이 아직 없습니다._');
    L.push('', '## 5. 설교 원고', '');
    if (s.intro) L.push('### 서론', '', s.intro.trim(), '');
    s.points.forEach(function (pt, i) {
      if (!pt.title && !pt.text) return;
      L.push('### 대지 ' + (i + 1) + '. ' + pt.title, '');
      if (pt.text) L.push(pt.text.trim(), '');
      if (pt.note) L.push('> [!note] 강단 메모', '> ' + pt.note, '');
    });
    if (s.illustrations) L.push('### 예화 · 적용', '', s.illustrations.trim(), '');
    if (s.conclusion) L.push('### 결론', '', s.conclusion.trim(), '');
    if (p.share.questions) { L.push('## 6. 목장 나눔 질문', ''); lines(p.share.questions).forEach(function (q) { L.push(q); }); L.push(''); }
    L.push('---', '', '## 관련 노트', '');
    uniq([p.scripture].concat(p.tags, [p.series])).forEach(function (w) { L.push('- [[' + w + ']]'); });
    L.push('');
    return L.join('\n');
  }
  function filename(p, ext) {
    var slug = String(p.title || '설교').replace(/[\\/:*?"<>|#^\[\]]+/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || '설교';
    return p.date + '-' + slug + '.' + ext;
  }

  /* --------------------------------------------------------------- 인쇄 */
  function paras(t) { return lines(t).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join(''); }
  function verseHtml(text) {
    return SB.parseVerses(text).map(function (v) { return '<p>' + (v.num != null ? '<sup class="vn">' + v.num + '</sup>' : '') + esc(v.text) + '</p>'; }).join('');
  }
  /* opts: {appendix:true, notes:true, passage:true} */
  function printHtml(p, cpm, opts) {
    opts = opts || {};
    var st = SB.sermonStats(p, cpm), s = p.sermon, ps = p.passage, h = [];
    h.push('<article class="pdoc">');
    h.push('<header><p class="pkick">' + esc(p.worshipTypes.join(' · ')) + ' · ' + esc(SB.fmtDate(p.date)) + '</p><h1>' + esc(p.title || '제목 없는 설교') + '</h1>');
    h.push('<p class="pmeta">' + esc(p.scripture) + (ps.translation ? ' (' + esc(ps.translation) + ')' : '') + (p.preacher ? ' · ' + esc(p.preacher) : '') + (p.series ? ' · ' + esc(p.series) : '') + '</p>');
    h.push('<p class="pmeta">' + SB.fmtNum(st.total.withoutSpaces) + '자 · 예상 ' + esc(st.totalText) + (p.targetMinutes ? ' · 목표 ' + p.targetMinutes + '분' : '') + '</p>');
    if (p.bigIdea) h.push('<p class="pbig">' + esc(p.bigIdea) + '</p>');
    h.push('</header>');
    if (opts.passage !== false && ps.text) h.push('<section><h2>' + esc(p.scripture || '본문') + '</h2><div class="ppass">' + verseHtml(ps.text) + '</div></section>');
    h.push('<section class="pbody">');
    if (s.intro) h.push('<h3>서론</h3>' + paras(s.intro));
    s.points.forEach(function (pt, i) {
      if (!pt.title && !pt.text) return;
      h.push('<h3>' + (i + 1) + '. ' + esc(pt.title) + '</h3>' + paras(pt.text) + (opts.notes !== false && pt.note ? '<p class="pnote">메모 · ' + esc(pt.note) + '</p>' : ''));
    });
    if (s.illustrations) h.push('<h3>예화 · 적용</h3>' + paras(s.illustrations));
    if (s.conclusion) h.push('<h3>결론</h3>' + paras(s.conclusion));
    h.push('</section>');
    if (opts.appendix !== false && (ps.structure || ps.questions.length || p.words.length || p.haggadah.length || p.crossRefs.length)) {
      h.push('<section class="pbreak"><h2>부록 · 주해 노트</h2>');
      if (ps.structure) h.push('<h3>구조</h3><pre class="pre">' + esc(ps.structure) + '</pre>');
      if (ps.questions.length) h.push('<h3>주해 질문</h3><ul>' + ps.questions.map(function (q) { return '<li>' + (q.done ? '☑ ' : '☐ ') + esc(q.q) + (q.answer ? '<br><small>' + esc(q.answer) + '</small>' : '') + '</li>'; }).join('') + '</ul>');
      if (p.words.length) {
        h.push('<h3>원어</h3><table><thead><tr><th>원어</th><th>음역</th><th>Strong</th><th>절</th><th>의미</th><th>메모</th></tr></thead><tbody>' + p.words.map(function (w) {
          return '<tr><td class="orig">' + esc(w.original) + '</td><td>' + esc(w.translit) + '</td><td>' + esc(w.strong) + '</td><td>' + esc(w.verse) + '</td><td>' + esc(w.meaning) + (w.grammar ? '<br><small>' + esc(w.grammar) + '</small>' : '') + '</td><td>' + esc(w.note) + '</td></tr>';
        }).join('') + '</tbody></table>');
      }
      if (p.haggadah.length) h.push('<h3>전승 비교</h3>' + p.haggadah.map(function (x, i) { return '<p><b>' + (i + 1) + '. ' + esc(x.source || '출처 미상') + ' — ' + esc(x.type) + '</b><br>' + esc(x.content) + (x.insight ? '<br><i>' + esc(x.insight) + '</i>' : '') + '</p>'; }).join(''));
      if (p.crossRefs.length) h.push('<h3>교차 구절</h3><ul>' + p.crossRefs.map(function (r) { return '<li>' + esc(r.ref) + (r.note ? ' — ' + esc(r.note) : '') + '</li>'; }).join('') + '</ul>');
      h.push('</section>');
    }
    h.push('</article>');
    return h.join('');
  }

  /* --------------------------------------------------------------- 글로 보내기 */
  function manuscript(p) {
    var s = p.sermon, L = [p.title || '제목 없는 설교', p.scripture + (p.date ? ' · ' + SB.fmtDate(p.date) : ''), ''];
    if (p.bigIdea) L.push('요지: ' + p.bigIdea, '');
    if (s.intro) L.push('[서론]', s.intro.trim(), '');
    s.points.forEach(function (pt, i) { if (pt.title || pt.text) L.push('[' + (i + 1) + '. ' + pt.title + ']', pt.text.trim(), ''); });
    if (s.illustrations) L.push('[예화·적용]', s.illustrations.trim(), '');
    if (s.conclusion) L.push('[결론]', s.conclusion.trim());
    return L.join('\n').trim();
  }
  /* 목자에게 보내는 나눔지: 본문·요지·대지·질문 */
  function handout(p, church) {
    var L = [(church ? church + ' · ' : '') + '목장 나눔', p.title || '', p.scripture + ' · ' + SB.fmtMD(p.date), ''];
    if (p.bigIdea) L.push('■ 말씀의 요지', p.bigIdea, '');
    var pts = p.sermon.points.filter(function (x) { return x.title; });
    if (pts.length) { L.push('■ 말씀의 흐름'); pts.forEach(function (x, i) { L.push((i + 1) + '. ' + x.title); }); L.push(''); }
    L.push('■ 나눔 질문');
    if (p.share.questions) lines(p.share.questions).forEach(function (q) { L.push(q); });
    else L.push('1. 오늘 말씀에서 마음에 남은 한 구절은?', '2. 이번 주 삶에서 실천할 한 가지는?');
    if (p.share.memo) L.push('', '■ 목자에게', p.share.memo);
    return L.join('\n');
  }
  function handoutHtml(p, church) {
    var pts = p.sermon.points.filter(function (x) { return x.title; });
    var qs = p.share.questions ? lines(p.share.questions) : ['1. 오늘 말씀에서 마음에 남은 한 구절은?', '2. 이번 주 삶에서 실천할 한 가지는?'];
    return '<article class="pdoc handout"><header><p class="pkick">' + esc((church ? church + ' · ' : '') + '목장 나눔') + '</p><h1>' + esc(p.title) + '</h1><p class="pmeta">' + esc(p.scripture + ' · ' + SB.fmtDate(p.date)) + '</p></header>' +
      (p.bigIdea ? '<p class="pbig">' + esc(p.bigIdea) + '</p>' : '') +
      (pts.length ? '<h3>말씀의 흐름</h3><ol>' + pts.map(function (x) { return '<li>' + esc(x.title) + '</li>'; }).join('') + '</ol>' : '') +
      '<h3>나눔 질문</h3>' + qs.map(function (q) { return '<p class="hq">' + esc(q) + '</p><div class="hline"></div>'; }).join('') +
      (p.share.memo ? '<h3>목자에게</h3>' + paras(p.share.memo) : '') + '</article>';
  }
  /* 주보·광고용 짧은 요약 */
  function bulletin(p) {
    var L = ['설교: ' + (p.title || ''), '본문: ' + p.scripture + (p.preacher ? ' · ' + p.preacher : '')];
    var pts = p.sermon.points.filter(function (x) { return x.title; });
    if (pts.length) L.push(pts.map(function (x, i) { return (i + 1) + '. ' + x.title; }).join('\n'));
    return L.join('\n');
  }

  /* --------------------------------------------------------------- 설교 파일 */
  var FORMAT = 'sermon-workbench-sermon';
  function pack(projects, from) {
    return {
      format: FORMAT, v: 1, from: from || '', sentAt: SB.now().toISOString(),
      projects: projects.map(function (p) { var c = JSON.parse(JSON.stringify(p)); delete c.after; delete c.deliveries; delete c.received; return c; })
    };
  }
  function isPackage(o) { return !!(o && o.format === FORMAT && Array.isArray(o.projects)); }
  /* 같은 id가 있으면: 받은 것이 더 새로우면 내용 교체(돌아보기는 유지), 아니면 그대로. 없으면 새로 추가 */
  function merge(db, pkg) {
    var added = 0, updated = 0, same = 0, ids = [];
    pkg.projects.forEach(function (raw) {
      var inc = SB.normalizeProject(raw), cur = SB.byId(db.projects, inc.id);
      inc.received = { from: String(pkg.from || ''), at: SB.now().toISOString() };
      if (!cur) { db.projects.push(inc); added++; ids.push(inc.id); return; }
      if (String(inc.updatedAt) > String(cur.updatedAt)) {
        inc.after = cur.after; inc.deliveries = cur.deliveries;
        db.projects[db.projects.indexOf(cur)] = inc; updated++; ids.push(inc.id);
      } else { same++; ids.push(cur.id); }
    });
    return { added: added, updated: updated, same: same, ids: ids };
  }

  SB.Reports = { markdown: markdown, filename: filename, printHtml: printHtml, manuscript: manuscript, handout: handout, handoutHtml: handoutHtml, bulletin: bulletin,
    pack: pack, isPackage: isPackage, merge: merge, FORMAT: FORMAT, verseHtml: verseHtml };
})(typeof window !== 'undefined' ? window : globalThis);
