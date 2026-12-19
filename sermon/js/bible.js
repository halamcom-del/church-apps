/* =========================================================================
   설교 워크벤치 2.0 — bible (성경 66권 이름·약어·장 수, 구절 참조 읽기)
   DOM 없음. "창 22:1-14", "창세기 22장 1~14절", "요일 4:7", "Ps 23" 모두 읽습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};

  /* [번호, 이름, 약어, 장 수, 영어 약어들] */
  var BOOKS = [
    [1, '창세기', '창', 50, 'gen ge gn'], [2, '출애굽기', '출', 40, 'exo ex exod'], [3, '레위기', '레', 27, 'lev le lv'],
    [4, '민수기', '민', 36, 'num nu nm'], [5, '신명기', '신', 34, 'deu dt deut'], [6, '여호수아', '수', 24, 'jos josh'],
    [7, '사사기', '삿', 21, 'jdg judg'], [8, '룻기', '룻', 4, 'rut ru ruth'], [9, '사무엘상', '삼상', 31, '1sa 1sam'],
    [10, '사무엘하', '삼하', 24, '2sa 2sam'], [11, '열왕기상', '왕상', 22, '1ki 1kgs'], [12, '열왕기하', '왕하', 25, '2ki 2kgs'],
    [13, '역대상', '대상', 29, '1ch 1chr'], [14, '역대하', '대하', 36, '2ch 2chr'], [15, '에스라', '스', 10, 'ezr ezra'],
    [16, '느헤미야', '느', 13, 'neh ne'], [17, '에스더', '에', 10, 'est esth'], [18, '욥기', '욥', 42, 'job jb'],
    [19, '시편', '시', 150, 'psa ps pss psalm psalms'], [20, '잠언', '잠', 31, 'pro prov pr'], [21, '전도서', '전', 12, 'ecc eccl qoh'],
    [22, '아가', '아', 8, 'sng song sos'], [23, '이사야', '사', 66, 'isa is'], [24, '예레미야', '렘', 52, 'jer je'],
    [25, '예레미야애가', '애', 5, 'lam la'], [26, '에스겔', '겔', 48, 'ezk ezek eze'], [27, '다니엘', '단', 12, 'dan da dn'],
    [28, '호세아', '호', 14, 'hos ho'], [29, '요엘', '욜', 3, 'jol joel jl'], [30, '아모스', '암', 9, 'amo am amos'],
    [31, '오바댜', '옵', 1, 'oba obad ob'], [32, '요나', '욘', 4, 'jon jonah'], [33, '미가', '미', 7, 'mic mi'],
    [34, '나훔', '나', 3, 'nam nah na'], [35, '하박국', '합', 3, 'hab hb'], [36, '스바냐', '습', 3, 'zep zeph'],
    [37, '학개', '학', 2, 'hag hg'], [38, '스가랴', '슥', 14, 'zec zech'], [39, '말라기', '말', 4, 'mal ml'],
    [40, '마태복음', '마', 28, 'mat matt mt'], [41, '마가복음', '막', 16, 'mrk mark mk'], [42, '누가복음', '눅', 24, 'luk luke lk'],
    [43, '요한복음', '요', 21, 'jhn john jn'], [44, '사도행전', '행', 28, 'act acts ac'], [45, '로마서', '롬', 16, 'rom ro rm'],
    [46, '고린도전서', '고전', 16, '1co 1cor'], [47, '고린도후서', '고후', 13, '2co 2cor'], [48, '갈라디아서', '갈', 6, 'gal ga'],
    [49, '에베소서', '엡', 6, 'eph ep'], [50, '빌립보서', '빌', 4, 'php phil'], [51, '골로새서', '골', 4, 'col'],
    [52, '데살로니가전서', '살전', 5, '1th 1thess'], [53, '데살로니가후서', '살후', 3, '2th 2thess'], [54, '디모데전서', '딤전', 6, '1ti 1tim'],
    [55, '디모데후서', '딤후', 4, '2ti 2tim'], [56, '디도서', '딛', 3, 'tit titus'], [57, '빌레몬서', '몬', 1, 'phm philem'],
    [58, '히브리서', '히', 13, 'heb'], [59, '야고보서', '약', 5, 'jas jam jms'], [60, '베드로전서', '벧전', 5, '1pe 1pet'],
    [61, '베드로후서', '벧후', 3, '2pe 2pet'], [62, '요한일서', '요일', 5, '1jn 1jo 1john'], [63, '요한이서', '요이', 1, '2jn 2jo 2john'],
    [64, '요한삼서', '요삼', 1, '3jn 3jo 3john'], [65, '유다서', '유', 1, 'jud jude'], [66, '요한계시록', '계', 22, 'rev re rv']
  ].map(function (b) { return { n: b[0], name: b[1], abbr: b[2], chapters: b[3], en: b[4].split(' '), nt: b[0] >= 40 }; });

  /* 구약·신약 묶음(지도에 씀) */
  var GROUPS = [
    { name: '모세오경', from: 1, to: 5 }, { name: '역사서', from: 6, to: 17 }, { name: '시가서', from: 18, to: 22 },
    { name: '대선지서', from: 23, to: 27 }, { name: '소선지서', from: 28, to: 39 }, { name: '복음서', from: 40, to: 43 },
    { name: '사도행전', from: 44, to: 44 }, { name: '바울서신', from: 45, to: 57 }, { name: '일반서신', from: 58, to: 65 }, { name: '계시록', from: 66, to: 66 }
  ];

  var LOOKUP = {};
  BOOKS.forEach(function (b) {
    LOOKUP[b.name] = b; LOOKUP[b.abbr] = b;
    b.en.forEach(function (e) { LOOKUP[e] = b; });
  });
  /* 흔한 다른 이름 */
  [['시편', '시'], ['요한1서', '요일'], ['요한2서', '요이'], ['요한3서', '요삼'], ['계시록', '계'], ['출애굽', '출'], ['애가', '애'],
   ['아가서', '아'], ['룻', '룻'], ['욥', '욥'], ['전도', '전'], ['잠언서', '잠'], ['마태', '마'], ['마가', '막'], ['누가', '눅'], ['요한', '요'], ['행전', '행']]
    .forEach(function (p) { LOOKUP[p[0]] = LOOKUP[p[1]]; });

  function findBook(s) {
    var k = String(s || '').replace(/\s+/g, '').replace(/\.$/, '');
    if (!k) return null;
    return LOOKUP[k] || LOOKUP[k.toLowerCase()] || null;
  }
  /* 첫 구절 하나만: {book, ch, v1, v2, ch2, text} 또는 null */
  function parseRef(input) {
    var s = String(input || '').trim();
    if (!s) return null;
    var m = /^((?:[1-3]\s?)?[A-Za-z가-힣]+\.?)\s*(\d{1,3})?(?:\s*(?:장|편|:|\.)\s*(\d{1,3})?)?(?:\s*절)?(?:\s*[-~–]\s*(\d{1,3})(?:\s*(?:장|:)\s*(\d{1,3}))?)?/.exec(s);
    if (!m) return null;
    var book = findBook(m[1]);
    if (!book) return null;
    var ch = m[2] ? parseInt(m[2], 10) : null;
    if (ch && ch > book.chapters) return null;
    var v1 = m[3] ? parseInt(m[3], 10) : null, v2 = null, ch2 = null;
    if (m[5]) { ch2 = parseInt(m[4], 10); v2 = parseInt(m[5], 10); }
    else if (m[4]) { if (v1) v2 = parseInt(m[4], 10); else ch2 = parseInt(m[4], 10); }
    return { book: book, ch: ch, v1: v1, v2: v2, ch2: ch2 };
  }
  function formatRef(r, full) {
    if (!r) return '';
    var name = full === false ? r.book.abbr : r.book.name, sep = r.book.n === 19 ? '편' : '장';
    if (!r.ch) return name;
    var s = name + ' ' + r.ch;
    if (r.v1) {
      s += ':' + r.v1;
      if (r.ch2 && r.v2) s += '-' + r.ch2 + ':' + r.v2;
      else if (r.v2) s += '-' + r.v2;
    } else {
      s += r.ch2 ? '-' + r.ch2 + sep : sep;
    }
    return s;
  }
  /* 정렬용 숫자 */
  function refKey(r) { return r ? r.book.n * 1e6 + (r.ch || 0) * 1e3 + (r.v1 || 0) : 9e9; }
  /* 두 참조가 겹치나(같은 책·장 범위) */
  function overlaps(a, b) {
    if (!a || !b || a.book.n !== b.book.n) return false;
    if (!a.ch || !b.ch) return true;
    var a2 = a.ch2 || a.ch, b2 = b.ch2 || b.ch;
    if (a2 < b.ch || b2 < a.ch) return false;
    if (a.ch === b.ch && !a.ch2 && !b.ch2 && a.v1 && b.v1) {
      var ae = a.v2 || a.v1, be = b.v2 || b.v1;
      return !(ae < b.v1 || be < a.v1);
    }
    return true;
  }
  /* 글 속 성경 참조를 모두 찾기(교차 구절 링크용) */
  function findRefs(text) {
    var out = [], re = /((?:[1-3]\s?)?[가-힣]{1,7})\s?(\d{1,3})(?::|장\s?)(\d{1,3})(?:\s?[-~]\s?(\d{1,3}))?/g, m;
    while ((m = re.exec(String(text || '')))) {
      var b = findBook(m[1]);
      if (b && parseInt(m[2], 10) <= b.chapters) out.push({ book: b, ch: +m[2], v1: +m[3], v2: m[4] ? +m[4] : null, ch2: null, at: m.index, raw: m[0] });
    }
    return out;
  }

  SB.Bible = { BOOKS: BOOKS, GROUPS: GROUPS, findBook: findBook, parseRef: parseRef, formatRef: formatRef, refKey: refKey, overlaps: overlaps, findRefs: findRefs };
})(typeof window !== 'undefined' ? window : globalThis);
