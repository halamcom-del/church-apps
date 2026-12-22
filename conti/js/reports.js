/* =========================================================================
   찬양 콘티 2.4 — reports (DOM 없음)
   코드시트 HTML · 단톡방 요약 · 방송실 슬라이드 · 인쇄 A4 · 옵시디언 · ChordPro 묶음
   · 가사만 A4 · 사용 보고(CCLI) · 곡 파일 가져오기
   ========================================================================= */
(function (root) {
  'use strict';
  var PC = root.PC, M = PC.Music, esc = PC.esc;

  /* ------------------------------------------------------------ 코드시트 HTML */
  function chordName(ch, o) { return M.chordDisplay(M.transposeChord(ch, o.semis || 0, o.flat), o.numKey, o.mode); }
  function segs(lyric, chords, o) {
    var n = lyric.length, chs = M.arr(chords).slice(0).sort(function (a, b) { return a.pos - b.pos; });
    function name(ch) { return chordName(ch, o); }
    if (!chs.length) return [{ ch: '', text: lyric }];
    var out = [], first = M.clamp(chs[0].pos, 0, n);
    if (first > 0) out.push({ ch: '', text: lyric.slice(0, first) });
    for (var i = 0; i < chs.length; i++) {
      var s = M.clamp(chs[i].pos, 0, n), e = i + 1 < chs.length ? M.clamp(chs[i + 1].pos, s, n) : n;
      out.push({ ch: name(chs[i].ch), text: lyric.slice(s, e) });
    }
    return out;
  }
  function lineHtml(ln, o) {
    if (ln.type === 'blank') return '<div class="ln gap"></div>';
    if (ln.type === 'comment') return '<div class="ln cmt">' + esc(ln.text) + '</div>';
    var lyric = String(ln.lyric || ''), chords = o.chords ? M.arr(ln.chords) : [];
    if (!lyric.trim() && !chords.length) return '';
    if (!chords.length) return '<div class="ln">' + esc(lyric) + '</div>';
    if (!lyric.trim()) return '<div class="ln instr">' + chords.map(function (c) {
      return '<i class="ch">' + esc(chordName(c.ch, o)) + '</i>';
    }).join('<span class="bar">/</span>') + '</div>';
    return '<div class="ln">' + segs(lyric, chords, o).map(function (sg) {
      return '<span class="sg"><i class="ch">' + (sg.ch ? esc(sg.ch) : '&nbsp;') + '</i><span class="tx">' + (sg.text ? esc(sg.text) : '&nbsp;') + '</span></span>';
    }).join('') + '</div>';
  }
  /* opt: semis, flat, chords(bool), numKey(숫자·도레미 기준 키 or ''), mode(''|'num'|'doremi'), sections(resolveForm 결과)
     numKey만 주면 2.2처럼 숫자로 봄 */
  function sheetHtml(chart, opt) {
    opt = opt || {};
    var o = { semis: opt.semis || 0, flat: !!opt.flat, chords: opt.chords !== false, numKey: opt.numKey || '', mode: opt.mode != null ? opt.mode : (opt.numKey ? 'num' : '') };
    if (!o.numKey) o.mode = '';
    var secs = opt.sections || M.arr(chart && chart.sections).map(function (s) { return { key: s.label, section: s }; });
    if (!secs.length) return '<div class="csheet empty-sheet">코드·가사를 넣으면 여기에 악보가 나타납니다.</div>';
    var prevKey = null;
    return '<div class="csheet' + (o.chords ? '' : ' lyrics-only') + (o.mode ? ' cm-' + o.mode : '') + '">' + secs.map(function (p) {
      var rep = prevKey === p.key && p.key;
      prevKey = p.key;
      var body = p.section.lines.map(function (ln) { return lineHtml(ln, o); }).join('');
      return '<section class="sec' + (rep ? ' rep' : '') + '">' + (p.key ? '<h4 class="sec-label"><b>' + esc(p.key) + '</b>' + esc(M.sectionTitle(p.key)) + (rep ? ' <small>반복</small>' : '') + '</h4>' : '') + body + '</section>';
    }).join('') + '</div>';
  }

  /* ------------------------------------------------------------ 단톡방 요약 */
  function summary(db, set) {
    var L = [];
    L.push('🎵 ' + set.name + ' 콘티');
    L.push(PC.fmtDate(set.date) + (set.leader ? ' · 인도 ' + set.leader : ''));
    if (set.scripture || set.theme) L.push([set.scripture ? '말씀 ' + set.scripture : '', set.theme ? '주제 ' + set.theme : ''].filter(Boolean).join(' · '));
    L.push('');
    if (!set.items.length) L.push('(아직 곡이 없습니다)');
    set.items.forEach(function (it, i) {
      var inf = PC.itemInfo(db, it, {});
      if (i > 0 && PC.hasTrans(it)) L.push('   ⤵ ' + PC.transText(it) + ' (연결 ' + M.dominantOf(inf.target) + ')');
      L.push((i + 1) + '. ' + inf.song.title);
      var p = ['Key ' + inf.target + (inf.diff ? ' (원곡 ' + inf.origKey + ')' : '')];
      if (inf.capo) p.push('카포 ' + inf.capo + ' ' + inf.capoForm + '폼');
      if (inf.bpm) p.push(inf.bpm + ' BPM');
      L.push('   ' + p.join(' · '));
      if (inf.form) L.push('   ' + inf.form);
      if (it.leader) L.push('   인도: ' + it.leader);
      if (it.note) L.push('   ↳ ' + it.note);
    });
    if (set.team.length) {
      L.push('');
      L.push('🙌 섬기는 사람');
      var by = {};
      set.team.forEach(function (t) { if (t.name) (by[t.role] = by[t.role] || []).push(t.name); });
      Object.keys(by).forEach(function (r) { L.push('· ' + r + ': ' + by[r].join(', ')); });
    }
    if (set.memo) { L.push(''); L.push('📝 ' + set.memo); }
    var f = PC.flowCheck(db, set);
    if (f.seconds) { L.push(''); L.push('⏱ 찬양 시간 ' + PC.fmtDur(f.seconds) + ' (어림)'); }
    return L.join('\n');
  }

  /* ------------------------------------------------------------ 슬라이드 */
  function slidesForSet(db, set, opt) {
    opt = opt || {};
    var per = M.clamp(parseInt(opt.perSlide, 10) || 2, 1, 6), out = [];
    set.items.forEach(function (it, i) {
      var inf = PC.itemInfo(db, it, {});
      var picked = M.resolveForm(inf.chart, inf.formList).sections, first = true;
      picked.forEach(function (p) {
        var texts = p.section.lines.filter(function (ln) { return ln.type === 'lyric'; })
          .map(function (ln) { return String(ln.lyric || '').replace(/\s+/g, ' ').trim(); }).filter(Boolean);
        for (var c = 0; c < texts.length; c += per) {
          out.push({ itemId: it.id, songNo: i + 1, title: inf.song.title, section: p.key, first: first && c === 0, sectionStart: c === 0, lines: texts.slice(c, c + per) });
          first = false;
        }
      });
    });
    return out;
  }
  function slidesText(db, set, opt) {
    opt = opt || {};
    var blocks = slidesForSet(db, set, opt).map(function (sl) {
      var L = [];
      if (sl.first && opt.titles !== false) L.push('■ ' + sl.songNo + '. ' + sl.title);
      if (opt.sections && sl.sectionStart) L.push('[' + M.sectionTitle(sl.section) + ']');
      return L.concat(sl.lines).join('\n');
    });
    return blocks.length ? blocks.join('\n\n') : '(가사가 있는 곡이 없습니다. 곡에 섹션과 가사를 넣어 주세요.)';
  }

  /* ------------------------------------------------------------ 인쇄 A4 */
  function modeOf(view) { return view.chordMode != null ? view.chordMode : (view.numbers ? 'num' : ''); }
  function transRow(f, i, cols) {
    var mv = f.moves[i];
    if (!mv || !mv.note) return '';
    return '<tr class="ptrans"><td></td><td colspan="' + cols + '">⤵ ' + esc(mv.note) + ' <small>(' + esc(mv.from) + '→' + esc(mv.to) + ' · 연결 ' + esc(mv.connect) + ')</small></td></tr>';
  }
  function printHtml(db, set, view) {
    view = view || {};
    var f = PC.flowCheck(db, set), mode = modeOf(view);
    var h = '<section class="pg first"><h1>' + esc(set.name) + '</h1><p class="pmeta">' + esc(PC.fmtDate(set.date)) +
      (set.leader ? ' · 인도 ' + esc(set.leader) : '') + (set.scripture ? ' · 말씀 ' + esc(set.scripture) : '') + (set.theme ? ' · 주제 ' + esc(set.theme) : '') + '</p>';
    h += '<table><thead><tr><th>#</th><th>곡</th><th>Key</th><th>카포</th><th>BPM</th><th>송폼</th><th>메모</th></tr></thead><tbody>' + set.items.map(function (it, i) {
      var inf = f.infos[i];
      return transRow(f, i, 6) + '<tr><td>' + (i + 1) + '</td><td><b>' + esc(inf.song.title) + '</b></td><td>' + esc(inf.target) + (inf.diff ? ' <small>(' + esc(inf.origKey) + ' ' + M.diffLabel(inf.diff) + ')</small>' : '') + '</td><td>' +
        (inf.capo ? inf.capo + ' <small>' + esc(inf.capoForm) + '폼</small>' : '—') + '</td><td>' + (inf.bpm || '—') + '</td><td>' + esc(inf.form) + '</td><td>' + esc(it.note) + '</td></tr>';
    }).join('') + '</tbody></table>';
    if (set.team.length) h += '<p class="pteam"><b>섬기는 사람</b> ' + set.team.filter(function (t) { return t.name; }).map(function (t) { return esc(t.role) + ' ' + esc(t.name); }).join(' · ') + '</p>';
    if (set.memo) h += '<p class="pteam"><b>메모</b> ' + esc(set.memo) + '</p>';
    h += '<p class="pteam"><b>찬양 시간</b> ' + PC.fmtDur(f.seconds) + ' (어림)</p></section>';
    set.items.forEach(function (it, i) {
      var inf = PC.itemInfo(db, it, { shape: view.shape });
      var secs = M.resolveForm(inf.chart, inf.formList);
      var long = secs.sections.reduce(function (n, p) { return n + p.section.lines.length; }, 0) > 26;
      h += '<section class="pg song' + (long ? ' two-col' : '') + '"><h2>' + (i + 1) + '. ' + esc(inf.song.title) + '</h2><p class="pmeta">' + esc(PC.legend(inf)) +
        (inf.shape ? ' · 카포 폼 표기(' + esc(inf.shapeKey) + ')' : '') + (inf.form ? ' · ' + esc(inf.form) : '') + '</p>' +
        (i > 0 && PC.hasTrans(it) ? '<p class="pnote ptr">⤵ 앞 곡에서: ' + esc(PC.transText(it)) + ' · 연결 ' + esc(M.dominantOf(inf.target)) + '</p>' : '') +
        (it.note ? '<p class="pnote">↳ ' + esc(it.note) + '</p>' : '') +
        (inf.chartHas ? sheetHtml(inf.chart, { semis: inf.semis, flat: inf.flat, chords: view.chords !== false, numKey: mode ? inf.dispKey : '', mode: mode, sections: secs.sections }) : '<p>(코드·가사 없음)</p>') +
        (inf.song.copyright || inf.song.ccli ? '<p class="pcopy">' + esc([inf.song.copyright, inf.song.ccli ? 'CCLI ' + inf.song.ccli : ''].filter(Boolean).join(' · ')) + '</p>' : '') + '</section>';
    });
    return h;
  }

  /* ------------------------------------------------------------ 2.3 가사만 (싱어·회중용 A4) */
  /* 곡마다 송폼 순서대로 가사만. 바로 이어 반복되는 섹션은 "(코러스 반복)" 한 줄로 줄임. */
  function lyricsBlocks(db, set) {
    return set.items.map(function (it, i) {
      var inf = PC.itemInfo(db, it, {}), picked = M.resolveForm(inf.chart, inf.formList).sections, out = [], prev = null;
      picked.forEach(function (p) {
        var lines = p.section.lines.filter(function (ln) { return ln.type === 'lyric' || ln.type === 'blank'; })
          .map(function (ln) { return ln.type === 'blank' ? '' : String(ln.lyric || '').replace(/\s+/g, ' ').trim(); });
        while (lines.length && !lines[lines.length - 1]) lines.pop();
        if (!lines.some(Boolean)) return;
        if (prev && prev.key === p.key && p.key) { prev.times++; return; }
        prev = { key: p.key, title: p.key ? M.sectionTitle(p.key) : '', lines: lines.filter(function (l, k) { return l || (k && lines[k - 1]); }), times: 1 };
        out.push(prev);
      });
      return { no: i + 1, title: inf.song.title, key: inf.target, trans: i > 0 ? PC.transText(it) : '', blocks: out, copy: [inf.song.copyright, inf.song.ccli ? 'CCLI ' + inf.song.ccli : ''].filter(Boolean).join(' · ') };
    });
  }
  function lyricsHtml(db, set) {
    var songs = lyricsBlocks(db, set);
    var h = '<section class="pg lyr-pg"><h1>' + esc(set.name) + '</h1><p class="pmeta">' + esc(PC.fmtDate(set.date)) +
      (set.leader ? ' · 인도 ' + esc(set.leader) : '') + (set.scripture ? ' · 말씀 ' + esc(set.scripture) : '') + '</p>';
    h += songs.map(function (s) {
      return (s.trans ? '<p class="lyr-trans">⤵ ' + esc(s.trans) + '</p>' : '') +
        '<article class="lyr-song"><h2>' + s.no + '. ' + esc(s.title) + '</h2>' +
        (s.blocks.length ? s.blocks.map(function (b) {
          return '<div class="lyr-sec">' + (b.title ? '<h4>' + esc(b.title) + (b.times > 1 ? ' <small>×' + b.times + '</small>' : '') + '</h4>' : '') +
            b.lines.map(function (l) { return l ? '<p>' + esc(l) + '</p>' : '<p class="gap"></p>'; }).join('') + '</div>';
        }).join('') : '<p class="lyr-none">(가사 없음)</p>') +
        (s.copy ? '<p class="pcopy">' + esc(s.copy) + '</p>' : '') + '</article>';
    }).join('');
    return h + '</section>';
  }
  function lyricsText(db, set) {
    var L = [set.name + ' · ' + PC.fmtDate(set.date), ''];
    lyricsBlocks(db, set).forEach(function (s) {
      if (s.trans) L.push('⤵ ' + s.trans, '');
      L.push(s.no + '. ' + s.title, '');
      s.blocks.forEach(function (b) {
        if (b.title) L.push('[' + b.title + (b.times > 1 ? ' ×' + b.times : '') + ']');
        L.push.apply(L, b.lines);
        L.push('');
      });
      if (!s.blocks.length) L.push('(가사 없음)', '');
    });
    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  /* ------------------------------------------------------------ 옵시디언 */
  function yamlStr(s) { return '"' + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }
  function cell(s) { return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' '); }
  function markdown(db, set, opt) {
    opt = opt || {};
    var f = PC.flowCheck(db, set), L = [];
    L.push('---', 'title: ' + yamlStr(set.name), 'date: ' + set.date);
    if (set.leader) L.push('leader: ' + yamlStr(set.leader));
    if (set.scripture) L.push('scripture: ' + yamlStr(set.scripture));
    L.push('songs: ' + set.items.length, 'key_flow: ' + yamlStr(f.infos.map(function (i) { return i.target; }).join(' → ')));
    L.push('tags:', '  - 찬양/콘티', '  - 콘티/' + set.date.slice(0, 4), '---', '', '# ' + set.name, '');
    L.push('> [!info] 예배 정보', '> - 날짜: ' + PC.fmtDate(set.date));
    if (set.leader) L.push('> - 인도: ' + set.leader);
    if (set.scripture) L.push('> - 말씀: ' + set.scripture);
    if (set.theme) L.push('> - 주제: ' + set.theme);
    if (set.memo) L.push('> - 메모: ' + set.memo);
    L.push('', '## 콘티', '', '| # | 곡 | Key | 카포 | BPM | 송폼 |', '|---|---|---|---|---|---|');
    f.infos.forEach(function (inf, i) {
      L.push('| ' + (i + 1) + ' | [[' + cell(inf.song.title) + ']] | ' + cell(inf.target) + ' | ' + (inf.capo ? inf.capo + ' ' + inf.capoForm + '폼' : '-') + ' | ' + (inf.bpm || '-') + ' | ' + cell(inf.form) + ' |');
    });
    if (set.team.length) { L.push('', '## 섬기는 사람', ''); set.team.forEach(function (t) { if (t.name) L.push('- ' + t.role + ': ' + t.name); }); }
    L.push('', '## 곡별 메모', '');
    set.items.forEach(function (it, i) {
      var inf = f.infos[i];
      L.push('### ' + (i + 1) + '. ' + inf.song.title, '', '- ' + PC.legend(inf));
      if (inf.form) L.push('- 송폼: ' + inf.form);
      if (i > 0 && PC.hasTrans(it)) L.push('- 앞 곡에서 넘어가기: ' + PC.transText(it) + ' (연결 ' + M.dominantOf(inf.target) + ')');
      if (it.note) L.push('- 인도 메모: ' + it.note);
      if (inf.song.memo) L.push('- 곡 메모: ' + inf.song.memo);
      L.push('');
      if (opt.chords !== false && inf.chartHas) L.push('```chordpro', M.chartToChordPro(inf.chart, inf.semis, inf.flat).replace(/\n+$/, ''), '```', '');
    });
    L.push('## 돌아보기', '', '- ');
    return L.join('\n');
  }

  /* ------------------------------------------------------------ ChordPro 묶음 · 곡 파일 */
  function songChordPro(song, semis, flat) {
    var chart = M.parseChart(song.chordpro);
    var meta = { title: song.title, artist: song.artist, key: song.originalKey, tempo: song.bpm || '', time: song.time, ccli: song.ccli, copyright: song.copyright };
    var body = M.chartToChordPro({ meta: {}, sections: chart.sections }, semis || 0, flat).replace(/^\s+/, '');
    var head = M.chartToChordPro({ meta: meta, sections: [] }, semis || 0, flat).trim();
    return head + '\n' + (song.form ? '{comment: 송폼 ' + song.form + '}\n' : '') + '\n' + body;
  }
  function chordproBundle(db, set) {
    return set.items.map(function (it) {
      var inf = PC.itemInfo(db, it, {});
      return songChordPro(inf.song, inf.semis, inf.flat).replace('{key: ' + inf.origKey + '}', '{key: ' + inf.target + '}') + (inf.capo ? '{capo: ' + inf.capo + '}\n' : '');
    }).join('\n{new_song}\n\n');
  }
  /* 가져오기: .cho/.pro/.txt — {new_song}으로 여러 곡 가능 */
  function importSongs(text, fallbackTitle) {
    var parts = String(text || '').replace(/\r\n?/g, '\n').split(/^\{(?:new_song|ns)\}\s*$/m);
    return parts.map(function (part, i) {
      if (!part.trim()) return null;
      var chart = M.parseChart(part);
      if (!M.chartHasContent(chart) && !chart.meta.title) return null;
      var key = chart.meta.key;
      if (!M.parseKey(key)) { var first = M.chartChords(chart)[0]; key = first ? M.parseChord(first).root + (/^m(?!aj)/.test(M.parseChord(first).suffix) ? 'm' : '') : 'G'; }
      var body = part.split('\n').filter(function (l) { return !/^\{(title|t|artist|subtitle|st|key|tempo|bpm|time|ccli|copyright|tags)\s*:/i.test(l.trim()); }).join('\n').trim();
      return PC.normalizeSong({
        title: chart.meta.title || (fallbackTitle ? fallbackTitle + (parts.length > 1 ? ' ' + (i + 1) : '') : '가져온 곡'),
        artist: chart.meta.artist, originalKey: key, bpm: chart.meta.tempo, time: chart.meta.time || '4/4',
        tags: chart.meta.tags, ccli: chart.meta.ccli, copyright: chart.meta.copyright,
        chordpro: body, createdAt: PC.now().toISOString(), updatedAt: PC.now().toISOString()
      });
    }).filter(Boolean);
  }

  /* ------------------------------------------------------------ 사용 보고 */
  function csvCell(v) { var s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function usageCSV(db, from, to) {
    var rows = [['곡', '아티스트·출처', 'CCLI 번호', '저작권', '사용 횟수', '사용 날짜']];
    PC.usage(db, from, to).forEach(function (r) { rows.push([r.song.title, r.song.artist, r.song.ccli, r.song.copyright, r.count, r.dates.join(' ')]); });
    return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }
  function usageText(db, from, to) {
    var rows = PC.usage(db, from, to), sets = db.sets.filter(function (s) { return s.date >= from && s.date <= to && s.date <= PC.todayISO(); });
    var L = ['# 찬양 사용 보고', '', '- 기간: ' + from + ' ~ ' + to, '- 예배 ' + sets.length + '번 · 곡 ' + rows.length + '개' + (db.settings.ccliLicense ? ' · CCLI 라이선스 ' + db.settings.ccliLicense : ''), ''];
    L.push('| 곡 | CCLI | 횟수 | 마지막 |', '|---|---|---|---|');
    rows.forEach(function (r) { L.push('| ' + cell(r.song.title) + ' | ' + (r.song.ccli || '—') + ' | ' + r.count + ' | ' + r.dates[r.dates.length - 1] + ' |'); });
    var ks = PC.keyStats(db, from, to);
    if (ks.length) { L.push('', '## 많이 쓴 키', '', ks.slice(0, 6).map(function (k) { return k.key + ' ' + k.count + '번'; }).join(' · ')); }
    return L.join('\n');
  }

  /* ------------------------------------------------------------ 마크다운 → 인쇄용 HTML (간단) */
  function mdToHtml(md) {
    var out = [], inTable = false, rows = [];
    function flushTable() {
      if (!rows.length) return;
      out.push('<table>' + rows.map(function (r, i) { var tag = i === 0 ? 'th' : 'td'; return '<tr>' + r.map(function (c) { return '<' + tag + '>' + esc(c.replace(/\\\|/g, '|')) + '</' + tag + '>'; }).join('') + '</tr>'; }).join('') + '</table>');
      rows = [];
    }
    String(md).split('\n').forEach(function (l) {
      if (/^\|/.test(l)) {
        if (/^\|[\s\-|]+\|$/.test(l)) return;
        rows.push(l.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(function (c) { return c.trim(); })); inTable = true; return;
      }
      if (inTable) { flushTable(); inTable = false; }
      var m;
      if ((m = /^(#{1,3}) (.*)$/.exec(l))) out.push('<h' + (m[1].length + 1) + '>' + esc(m[2]) + '</h' + (m[1].length + 1) + '>');
      else if ((m = /^- (.*)$/.exec(l))) out.push('<p>· ' + esc(m[1]) + '</p>');
      else if (l.trim()) out.push('<p>' + esc(l) + '</p>');
    });
    flushTable();
    return out.join('');
  }

  PC.Reports = {
    sheetHtml: sheetHtml, summary: summary, lyricsBlocks: lyricsBlocks, lyricsHtml: lyricsHtml, lyricsText: lyricsText, slidesForSet: slidesForSet, slidesText: slidesText, printHtml: printHtml,
    markdown: markdown, songChordPro: songChordPro, chordproBundle: chordproBundle, importSongs: importSongs,
    usageCSV: usageCSV, usageText: usageText, mdToHtml: mdToHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);
