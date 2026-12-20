/* =========================================================================
   찬양 콘티 2.3 — music (순수 로직: DOM 없음, Node 테스트 가능)
   키·코드 파싱, 이조, 카포 추천, ChordPro/2줄 파서, 송폼, 내슈빌 숫자·도레미, 키 흐름(5도권), 길이 추정.
   1.0(index.html)에서 검증된 함수를 그대로 옮기고 다듬었습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var PC = root.PC = root.PC || {};

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function sortByPos(a, b) { return a.pos - b.pos; }
  function padEnd(s, n) { s = String(s); while (s.length < n) s += ' '; return s; }

  /* ------------------------------------------------------------ 키 */
  var SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  var LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  var MINOR_KEYS = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'Abm', 'Am', 'Bbm', 'Bm'];

  function normName(s) { return String(s == null ? '' : s).replace(/♯/g, '#').replace(/♭/g, 'b').trim(); }
  function parseKey(k) {
    var s = normName(k);
    if (!s) return null;
    var m = /^([A-G])([#b]?)(.*)$/.exec(s);
    if (!m) return null;
    var rest = m[3];
    var minor = /^(m|min|minor)$/.test(rest) || /^m(?!aj)/.test(rest);
    var pc = ((LETTER_PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)) % 12 + 12) % 12;
    return { letter: m[1], acc: m[2], pc: pc, minor: minor, root: m[1] + m[2] };
  }
  function pcOf(k) { var p = parseKey(k); return p ? p.pc : -1; }
  function isMinorKey(k) { var p = parseKey(k); return !!(p && p.minor); }
  function keyName(pc, flat) { pc = ((pc % 12) + 12) % 12; return (flat ? FLAT_NAMES : SHARP_NAMES)[pc]; }
  function preferFlat(key) {
    var p = parseKey(key);
    if (!p) return false;
    if (p.acc === 'b') return true;
    if (p.acc === '#') return false;
    if (p.letter === 'F') return true;
    return p.pc === 1 || p.pc === 3 || p.pc === 8 || p.pc === 10;
  }
  function targetFlatName(srcKey, pc) {
    var p = parseKey(srcKey);
    if (p && p.acc === '#') return false;
    if (p && p.acc === 'b') return true;
    return pc === 1 || pc === 3 || pc === 8 || pc === 10;
  }
  function normKeyName(k, flatHint) {
    var p = parseKey(k);
    if (!p) return String(k || '');
    var flat = flatHint === undefined ? preferFlat(k) : !!flatHint;
    var name = keyName(p.pc, flat);
    if (!p.minor && name === 'Gb') name = 'F#';           /* 장조 F#이 더 흔함 */
    if (p.minor && name === 'Db') name = 'C#';            /* C#m */
    if (p.minor && name === 'Gb') name = 'F#';            /* F#m */
    return name + (p.minor ? 'm' : '');
  }
  function keyDiff(from, to) { /* 표시용 -6..+6 */
    var a = pcOf(from), b = pcOf(to);
    if (a < 0 || b < 0) return 0;
    var d = ((b - a) % 12 + 12) % 12;
    return d > 6 ? d - 12 : d;
  }
  function rawDiff(from, to) {
    var a = pcOf(from), b = pcOf(to);
    if (a < 0 || b < 0) return 0;
    return ((b - a) % 12 + 12) % 12;
  }
  function transposeKey(k, semis) {
    var p = parseKey(k); if (!p) return k;
    var pc = ((p.pc + semis) % 12 + 12) % 12;
    return normKeyName(keyName(pc, targetFlatName(k, pc)) + (p.minor ? 'm' : ''), targetFlatName(k, pc));
  }
  function diffLabel(n) { return n ? (n > 0 ? '+' : '') + n : '원곡'; }

  /* ------------------------------------------------------------ 코드 */
  var SUFFIX_RE = /^(?:(?:maj|min|dim|aug|sus|add|alt|no|m|M|b|#|\+|-|°|ø|[0-9])*)$/;
  function parseChord(tok) {
    var t = normName(tok);
    if (!t) return null;
    if (/^N\.?C\.?$/i.test(t)) return { nc: true, raw: t, root: '', suffix: '', bass: null };
    var head = t, bass = null, slash = t.indexOf('/');
    if (slash > 0) {
      var after = t.slice(slash + 1);
      if (/^[A-G][#b]?$/.test(after)) { bass = after; head = t.slice(0, slash); }
      else if (!/^[0-9]+$/.test(after)) return null;
    }
    var m = /^([A-G])([#b]?)(.*)$/.exec(head);
    if (!m) return null;
    if (!SUFFIX_RE.test(m[3].replace(/[()]/g, ''))) return null;
    return { nc: false, root: m[1] + m[2], letter: m[1], acc: m[2], suffix: m[3], bass: bass, raw: t };
  }
  function isChordToken(t) {
    var t2 = String(t == null ? '' : t).replace(/[|,]/g, '').trim();
    return !!t2 && !!parseChord(t2);
  }
  function pcOfName(letter, acc) { return LETTER_PC[letter] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0); }
  function transposeChord(chord, semis, flat) {
    var t = normName(chord).replace(/[|]/g, '').trim();
    if (!t || !semis) return t || String(chord || '');
    var p = parseChord(t);
    if (!p) return t;
    if (p.nc) return 'N.C.';
    var out = keyName(pcOfName(p.letter, p.acc) + semis, flat) + p.suffix;
    if (p.bass) {
      var bm = /^([A-G])([#b]?)$/.exec(p.bass);
      out += '/' + (bm ? keyName(pcOfName(bm[1], bm[2]) + semis, flat) : p.bass);
    }
    return out;
  }
  /* 내슈빌 숫자: 키 기준 도수. 예) G키 C → 4, Em → 6m, D/F# → 5/7 */
  var DEGREE = { 0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4', 6: '#4', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7' };
  function chordToNumber(chord, key) {
    var t = normName(chord), kp = parseKey(key), p = parseChord(t);
    if (!kp || !p) return t;
    if (p.nc) return 'N.C.';
    var tonic = kp.minor ? (kp.pc + 3) % 12 : kp.pc;   /* 단조는 나란한조 장조 기준(6m = 단조 으뜸) */
    var deg = DEGREE[((pcOfName(p.letter, p.acc) - tonic) % 12 + 12) % 12];
    var out = deg + p.suffix;
    if (p.bass) {
      var bm = /^([A-G])([#b]?)$/.exec(p.bass);
      if (bm) out += '/' + DEGREE[((pcOfName(bm[1], bm[2]) - tonic) % 12 + 12) % 12];
    }
    return out;
  }
  /* 2.3 도레미(이동도): 키의 으뜸음을 도로 읽음. 단조는 숫자와 같이 나란한조 기준(라m = 단조 으뜸).
     예) G키 D7 → 솔7, D/F# → 솔/시, Cmaj7 → 파maj7, F → 시♭ · Em키 Em → 라m */
  var DOREMI = { 0: '도', 1: '도♯', 2: '레', 3: '미♭', 4: '미', 5: '파', 6: '파♯', 7: '솔', 8: '라♭', 9: '라', 10: '시♭', 11: '시' };
  function degreeOf(letter, acc, tonic) { return ((pcOfName(letter, acc) - tonic) % 12 + 12) % 12; }
  function chordToDoremi(chord, key) {
    var t = normName(chord), kp = parseKey(key), p = parseChord(t);
    if (!kp || !p) return t;
    if (p.nc) return 'N.C.';
    var tonic = kp.minor ? (kp.pc + 3) % 12 : kp.pc;
    var out = DOREMI[degreeOf(p.letter, p.acc, tonic)] + p.suffix;
    if (p.bass) {
      var bm = /^([A-G])([#b]?)$/.exec(p.bass);
      if (bm) out += '/' + DOREMI[degreeOf(bm[1], bm[2], tonic)];
    }
    return out;
  }
  /* 코드 표기: mode '' 기본(코드 이름) · 'num' 숫자 · 'doremi' 도레미. key는 화면에 보이는 키 */
  var CHORD_MODES = [{ v: '', label: '기본' }, { v: 'num', label: '숫자' }, { v: 'doremi', label: '도레미' }];
  function chordDisplay(chord, key, mode) {
    if (mode === 'num' && key) return chordToNumber(chord, key);
    if (mode === 'doremi' && key) return chordToDoremi(chord, key);
    return normName(chord);
  }

  /* 2.3 흐름: 5도권 거리(0~6). 단조는 나란한조 장조 자리로 봄(Em = G). */
  function fifthsPos(key) { var p = parseKey(key); if (!p) return -1; var pc = p.minor ? (p.pc + 3) % 12 : p.pc; return (pc * 7) % 12; }
  function fifthsDistance(a, b) {
    var x = fifthsPos(a), y = fifthsPos(b);
    if (x < 0 || y < 0) return 0;
    var d = Math.abs(x - y);
    return Math.min(d, 12 - d);
  }
  /* 두 키 사이 넘어가기: semis(-6..+6), fifths, level 'same'|'ok'|'down'|'jump'|'far'
     규칙: 반음·온음 올림은 자연스러운 전조(ok). 내려가면 down, +5 이상은 jump,
     그 밖에 5도권 3칸 이상 떨어지면 far(멀리 떨어진 키). */
  function keyMove(from, to) {
    var semis = keyDiff(from, to), fifths = fifthsDistance(from, to), level = 'ok';
    if (pcOf(from) < 0 || pcOf(to) < 0) return { semis: 0, fifths: 0, level: 'ok' };
    if (normKeyName(from) === normKeyName(to)) level = 'same';
    else if (semis < 0) level = 'down';
    else if (semis >= 5) level = 'jump';
    else if (fifths >= 3 && semis !== 1 && semis !== 2) level = 'far';
    return { semis: semis, fifths: fifths, level: level, far: fifths >= 3 && semis !== 1 && semis !== 2 && semis !== 0 };
  }
  /* 연결 코드: 다음 곡 키의 딸림7(V7). 단조도 V7 (Em → B7) */
  function dominantOf(key) {
    var p = parseKey(key);
    if (!p) return '';
    var pc = (p.pc + 7) % 12;
    return keyName(pc, preferFlat(key)) + '7';
  }

  function isChordLine(line) {
    var t = String(line || '').trim();
    if (!t || /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(t) || /^\{[^}]*\}$/.test(t)) return false;
    var toks = t.replace(/\|/g, ' ').split(/\s+/), seen = 0;
    for (var i = 0; i < toks.length; i++) {
      if (!toks[i]) continue;
      if (!isChordToken(toks[i])) return false;
      seen++;
    }
    return seen > 0;
  }
  function chordColumns(line) {
    var out = [], re = /\S+/g, m;
    while ((m = re.exec(line))) {
      var tok = m[0].replace(/[|,]/g, '');
      if (tok && isChordToken(tok)) out.push({ pos: m.index, ch: normName(tok) });
    }
    return out;
  }

  /* ------------------------------------------------------------ 섹션·송폼 */
  var SECTION_ALIASES = {
    'i': 'I', 'in': 'I', 'intro': 'I', '인트로': 'I', '전주': 'I', '전주부': 'I',
    'o': 'O', 'out': 'O', 'outro': 'O', 'ending': 'O', 'end': 'O', '후주': 'O', '엔딩': 'O',
    'v': 'V', 'verse': 'V', '벌스': 'V', '절': 'V', 'vrs': 'V',
    'c': 'C', 'ch': 'C', 'chorus': 'C', '코러스': 'C', '후렴': 'C', '후렴구': 'C', 'refrain': 'C',
    'b': 'B', 'br': 'B', 'bridge': 'B', '브릿지': 'B',
    'p': 'P', 'pre': 'P', 'prechorus': 'P', '프리코러스': 'P',
    't': 'T', 'tag': 'T', '태그': 'T',
    'int': 'I', 'inst': 'T', '간주': 'T'
  };
  function normSectionLabel(raw) {
    var s = String(raw == null ? '' : raw).replace(/[\[\]{}#*]/g, '').trim();
    if (!s) return '';
    var m = /^([A-Za-z가-힣]+)\s*([0-9]*)$/.exec(s);
    if (m) {
      var w = m[1].toLowerCase();
      if (Object.prototype.hasOwnProperty.call(SECTION_ALIASES, w)) return SECTION_ALIASES[w] + m[2];
    }
    var m2 = /^([A-Z])([0-9]{1,2})$/.exec(s);
    if (m2) return m2[1] + m2[2];
    return s;
  }
  var SECTION_KO = { I: '인트로', V: '벌스', C: '코러스', B: '브릿지', O: '아웃트로', P: '프리코러스', T: '간주' };
  function sectionTitle(label) {
    var s = String(label || ''), m = /^([A-Z])([0-9]*)$/.exec(s);
    if (!m) return s || '가사';
    return (SECTION_KO[m[1]] || m[1]) + (m[2] ? ' ' + m[2] : '');
  }
  function parseForm(form) {
    var s = String(form || '').trim();
    if (!s) return [];
    var raw = s.split(/[\s,\->·|]+/), out = [];
    for (var i = 0; i < raw.length; i++) {
      var t = raw[i].replace(/^[(\[]/, '').replace(/[)\]]$/, '');
      if (!t) continue;
      var m = /^(.+?)\s*[×xX*]\s*([0-9]{1,2})$/.exec(t);
      if (m) { var key = normSectionLabel(m[1]), n = clamp(parseInt(m[2], 10) || 1, 1, 8); for (var j = 0; j < n; j++) out.push(key); }
      else out.push(normSectionLabel(t));
    }
    return out;
  }
  function formToString(list) { return arr(list).join(' - '); }

  /* ------------------------------------------------------------ 차트 파서 */
  function parseInlineLine(text) {
    var chords = [], out = '', last = 0, m, re = /\[([^\]]*)\]/g;
    while ((m = re.exec(text))) {
      out += text.slice(last, m.index);
      var tok = m[1].trim();
      if (isChordToken(tok)) chords.push({ pos: out.length, ch: normName(tok) });
      else out += tok;
      last = re.lastIndex;
    }
    out += text.slice(last);
    return { type: 'lyric', lyric: out, chords: chords };
  }
  function pairTwoLine(chordLine, lyricLine) {
    var cols = chordColumns(chordLine), lyr = String(lyricLine || '');
    var chordLen = Math.max(1, String(chordLine || '').length), n = lyr.length, chords = [];
    /* 한글은 2칸 폭: 코드줄 열 → 가사 문자 위치로 환산 */
    var widths = [], acc = 0;
    for (var k = 0; k < n; k++) { widths.push(acc); acc += displayWidth(lyr.charAt(k)); }
    for (var i = 0; i < cols.length; i++) {
      var col = cols[i].pos, pos = n;
      for (var j = 0; j < n; j++) { if (widths[j] >= col) { pos = j; break; } }
      if (acc === 0) pos = Math.round(col * n / chordLen);
      chords.push({ pos: clamp(pos, 0, n), ch: cols[i].ch });
    }
    return { type: 'lyric', lyric: lyr, chords: chords, twoLine: true };
  }
  function parseChart(text) {
    var lines = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
    var meta = { title: '', artist: '', key: '', capo: '', tempo: '', time: '', tags: '', ccli: '', copyright: '' };
    var sections = [], cur = null;
    function openSection(label) { cur = { label: label || '', lines: [] }; sections.push(cur); }
    function ensure() { if (!cur) openSection(''); return cur; }
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].replace(/\s+$/, ''), trimmed = line.trim();
      if (!trimmed) { if (cur && cur.lines.length) cur.lines.push({ type: 'blank' }); continue; }
      var dm = /^\{([^:}]+)(?::([^}]*))?\}$/.exec(trimmed);
      if (dm) {
        var key = dm[1].trim().toLowerCase(), val = dm[2] == null ? '' : dm[2].trim();
        if (key === 'title' || key === 't') meta.title = val;
        else if (key === 'artist' || key === 'subtitle' || key === 'st' || key === 'composer') meta.artist = meta.artist || val;
        else if (key === 'key') meta.key = val;
        else if (key === 'capo') meta.capo = val;
        else if (key === 'tempo' || key === 'bpm') meta.tempo = val;
        else if (key === 'time' || key === 'timesig') meta.time = val;
        else if (key === 'tags') meta.tags = val;
        else if (key === 'ccli') meta.ccli = val;
        else if (key === 'copyright') meta.copyright = val;
        else if (key === 'section' || key === 's') openSection(normSectionLabel(val));
        else if (key === 'start_of_verse' || key === 'sov') openSection(val ? normSectionLabel(val) : 'V');
        else if (key === 'start_of_chorus' || key === 'soc') openSection('C');
        else if (key === 'start_of_bridge' || key === 'sob') openSection('B');
        else if (key === 'start_of_tab') openSection('T');
        else if (/^end_of_/.test(key) || key === 'eov' || key === 'eoc' || key === 'eob') cur = null;
        else if (key === 'c' || key === 'comment' || key === 'co' || key === 'ci') {
          var maybe = normSectionLabel(val);
          if (/^([A-Z][0-9]{0,2})$/.test(maybe) && val.length <= 12 && (SECTION_ALIASES[val.toLowerCase()] || /^[A-Z]/.test(val))) openSection(maybe);
          else ensure().lines.push({ type: 'comment', text: val });
        }
        continue;
      }
      var sm = /^\[([^\[\]]+)\]$/.exec(trimmed);
      if (sm && !isChordToken(sm[1].trim())) { openSection(normSectionLabel(sm[1])); continue; }
      var hm = /^#{1,3}\s*(.+)$/.exec(trimmed);
      if (hm) { openSection(normSectionLabel(hm[1])); continue; }
      if (isChordLine(line)) {
        var next = i + 1 < lines.length ? lines[i + 1] : '', nextT = String(next || '').trim();
        var nextIsBlock = !nextT || isChordLine(next) || /^\{[^}]*\}$/.test(nextT) ||
          (/^\[([^\[\]]+)\]$/.test(nextT) && !isChordToken(nextT.replace(/^\[|\]$/g, '').trim())) || /^#{1,3}\s/.test(nextT);
        if (!nextIsBlock) { ensure().lines.push(pairTwoLine(line, next)); i++; }
        else ensure().lines.push({ type: 'lyric', lyric: '', chords: chordColumns(line), instr: true });
        continue;
      }
      ensure().lines.push(parseInlineLine(line));
    }
    sections.forEach(function (s) {
      while (s.lines.length && s.lines[s.lines.length - 1].type === 'blank') s.lines.pop();
      while (s.lines.length && s.lines[0].type === 'blank') s.lines.shift();
    });
    return { meta: meta, sections: sections };
  }
  function chartHasContent(chart) {
    return arr(chart && chart.sections).some(function (s) {
      return s.lines.some(function (l) { return (l.type === 'lyric' && (String(l.lyric || '').trim() || arr(l.chords).length)) || (l.type === 'comment' && String(l.text || '').trim()); });
    });
  }
  function chartChords(chart) { /* 차트에 쓰인 코드 목록(중복 제거) */
    var seen = {}, out = [];
    arr(chart && chart.sections).forEach(function (s) { s.lines.forEach(function (l) { arr(l.chords).forEach(function (c) { if (!seen[c.ch]) { seen[c.ch] = 1; out.push(c.ch); } }); }); });
    return out;
  }
  function lineToChordPro(line, semis, flat) {
    var lyric = String(line.lyric || ''), chords = arr(line.chords).slice(0).sort(sortByPos);
    if (!chords.length) return lyric;
    var out = '', pos = 0;
    for (var i = 0; i < chords.length; i++) {
      var p = clamp(chords[i].pos, 0, lyric.length);
      if (p > pos) { out += lyric.slice(pos, p); pos = p; }
      out += '[' + transposeChord(chords[i].ch, semis || 0, flat) + ']';
    }
    return out + lyric.slice(pos);
  }
  function chartToChordPro(chart, semis, flat, extraMeta) {
    if (!chart) return '';
    var out = [], meta = Object.assign({}, chart.meta || {}, extraMeta || {});
    semis = semis || 0;
    if (meta.title) out.push('{title: ' + meta.title + '}');
    if (meta.artist) out.push('{artist: ' + meta.artist + '}');
    if (meta.key) out.push('{key: ' + (semis ? transposeKey(meta.key, semis) : meta.key) + '}');
    if (meta.capo !== '' && meta.capo != null && meta.capo !== 0) out.push('{capo: ' + meta.capo + '}');
    if (meta.tempo) out.push('{tempo: ' + meta.tempo + '}');
    if (meta.time) out.push('{time: ' + meta.time + '}');
    if (meta.ccli) out.push('{ccli: ' + meta.ccli + '}');
    if (meta.copyright) out.push('{copyright: ' + meta.copyright + '}');
    arr(chart.sections).forEach(function (sec) {
      if (out.length) out.push('');
      if (sec.label) out.push('{section: ' + sec.label + '}');
      sec.lines.forEach(function (ln) {
        if (ln.type === 'blank') out.push('');
        else if (ln.type === 'comment') out.push('{c: ' + ln.text + '}');
        else out.push(lineToChordPro(ln, semis, flat));
      });
    });
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }
  function displayWidth(s) {
    var w = 0; s = String(s || '');
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      var wide = (c >= 0x1100 && c <= 0x115F) || (c >= 0x2E80 && c <= 0xA4CF) || (c >= 0xAC00 && c <= 0xD7A3) ||
        (c >= 0xF900 && c <= 0xFAFF) || (c >= 0xFE30 && c <= 0xFE6F) || (c >= 0xFF00 && c <= 0xFF60) || (c >= 0xFFE0 && c <= 0xFFE6);
      w += wide ? 2 : 1;
    }
    return w;
  }
  function chartToTwoLine(chart, semis, flat) {
    if (!chart) return '';
    var out = [];
    arr(chart.sections).forEach(function (sec) {
      if (sec.label) out.push('[' + sectionTitle(sec.label) + ']');
      sec.lines.forEach(function (ln) {
        if (ln.type === 'blank') { out.push(''); return; }
        if (ln.type === 'comment') { out.push('(' + ln.text + ')'); return; }
        var lyric = String(ln.lyric || ''), chords = arr(ln.chords).slice(0).sort(sortByPos);
        var names = chords.map(function (c) { return transposeChord(c.ch, semis || 0, flat); });
        if (!chords.length) { out.push(lyric); return; }
        if (!lyric) { out.push(names.join('  ')); return; }
        var cl = '';
        for (var k = 0; k < chords.length; k++) {
          var col = displayWidth(lyric.slice(0, clamp(chords[k].pos, 0, lyric.length)));
          if (cl.length > col) cl += ' '; else cl = padEnd(cl, col);
          cl += names[k];
        }
        out.push(cl.replace(/\s+$/, ''));
        out.push(lyric);
      });
    });
    return out.join('\n');
  }
  /* 송폼 → 실제 섹션 목록 */
  function resolveForm(chart, order) {
    var secs = arr(chart && chart.sections), byLabel = {}, natural = [];
    secs.forEach(function (s) {
      var k = normSectionLabel(s.label);
      if (k && !byLabel[k]) byLabel[k] = s;
      var has = s.lines.some(function (ln) { return (ln.type === 'lyric' && (String(ln.lyric || '').trim() || arr(ln.chords).length)) || (ln.type === 'comment' && String(ln.text || '').trim()); });
      if (has) natural.push({ key: k, section: s });
    });
    if (!arr(order).length) return { sections: natural, missing: [], fallback: true };
    var out = [], missing = [];
    order.forEach(function (ok) {
      var sec = byLabel[ok];
      if (!sec && /^V[0-9]+$/.test(ok)) sec = byLabel.V;
      if (!sec && ok === 'V') sec = byLabel.V1;
      if (!sec && ok === 'C') sec = byLabel.C1;
      if (sec) out.push({ key: ok, section: sec }); else missing.push(ok);
    });
    if (!out.length) return { sections: natural, missing: missing, fallback: true };
    return { sections: out, missing: missing };
  }

  /* ------------------------------------------------------------ 카포 */
  var FORM_WEIGHT = { G: 10, A: 9.2, C: 9, D: 8.6, E: 8.4, Am: 9.5, Em: 8.5, Dm: 7.5 };
  function capoSuggestions(targetKey) {
    var p = parseKey(targetKey);
    if (!p) return [];
    var forms = p.minor ? ['Am', 'Em', 'Dm'] : ['G', 'A', 'C', 'D', 'E'], out = [];
    forms.forEach(function (f) {
      var capo = ((p.pc - pcOf(f)) % 12 + 12) % 12;
      if (capo > 5) return;
      out.push({ capo: capo, form: f, score: Math.round(((FORM_WEIGHT[f] || 5) - capo * 0.3 + (capo === 0 ? 0.4 : 0)) * 100) / 100 });
    });
    out.sort(function (a, b) { return b.score - a.score || a.capo - b.capo; });
    var seen = {};
    return out.filter(function (o) { if (seen[o.capo]) return false; seen[o.capo] = 1; return true; });
  }
  function bestCapo(targetKey) {
    var s = capoSuggestions(targetKey);
    return s.length ? s[0] : { capo: 0, form: normKeyName(targetKey), score: 0 };
  }
  function capoLabel(capo, form) { return capo ? '카포 ' + capo + (form ? ' · ' + form + '폼' : '') : '카포 없음'; }

  /* ------------------------------------------------------------ 길이 추정 */
  /* 가사 한 줄 ≈ 4마디, 인트로·간주 코드줄 ≈ 코드 수 마디로 어림한 초 값. */
  function estimateSeconds(chart, order, bpm, time) {
    if (!bpm) bpm = 76;
    var beats = parseInt(String(time || '4/4').split('/')[0], 10) || 4;
    var picked = resolveForm(chart, order).sections, bars = 0;
    picked.forEach(function (p) {
      p.section.lines.forEach(function (ln) {
        if (ln.type !== 'lyric') return;
        if (ln.instr || !String(ln.lyric || '').trim()) bars += Math.max(1, arr(ln.chords).length);
        else bars += 4;
      });
    });
    return Math.round(bars * beats * 60 / bpm);
  }

  PC.Music = {
    SHARP_NAMES: SHARP_NAMES, FLAT_NAMES: FLAT_NAMES, MAJOR_KEYS: MAJOR_KEYS, MINOR_KEYS: MINOR_KEYS,
    clamp: clamp, arr: arr, normName: normName, parseKey: parseKey, pcOf: pcOf, isMinorKey: isMinorKey, keyName: keyName,
    preferFlat: preferFlat, normKeyName: normKeyName, keyDiff: keyDiff, rawDiff: rawDiff, transposeKey: transposeKey, diffLabel: diffLabel,
    parseChord: parseChord, isChordToken: isChordToken, transposeChord: transposeChord, chordToNumber: chordToNumber,
    chordToDoremi: chordToDoremi, chordDisplay: chordDisplay, CHORD_MODES: CHORD_MODES,
    fifthsDistance: fifthsDistance, keyMove: keyMove, dominantOf: dominantOf,
    isChordLine: isChordLine, chordColumns: chordColumns,
    normSectionLabel: normSectionLabel, sectionTitle: sectionTitle, parseForm: parseForm, formToString: formToString,
    parseChart: parseChart, chartHasContent: chartHasContent, chartChords: chartChords, chartToChordPro: chartToChordPro,
    lineToChordPro: lineToChordPro, chartToTwoLine: chartToTwoLine, displayWidth: displayWidth, resolveForm: resolveForm,
    capoSuggestions: capoSuggestions, bestCapo: bestCapo, capoLabel: capoLabel, estimateSeconds: estimateSeconds
  };
})(typeof window !== 'undefined' ? window : globalThis);
