/* =========================================================================
   교인 명부 1.0 — importer (엑셀 명단 가져오기)
   머리줄을 찾아 칸을 맞추고, 못 맞춘 칸은 사람이 고릅니다.
   주민등록번호 칸은 읽지 않고, 다른 칸에 섞여 있어도 지웁니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var CD = root.CD;
  var FIELDS = [
    { k: 'name', label: '이름', re: /^(이름|성명|교인명|성함|name)$/i }, { k: 'head', label: '세대주', re: /^(세대주|세대주명|세대주이름|가장|호주|가정명)$/ }, { k: 'hno', label: '세대 번호', re: /^(세대번호|가정번호|세대no|가족번호|교적번호\(세대\))$/i }, { k: 'rel', label: '관계', re: /^(관계|가족관계|세대주와의?관계|세대관계)$/ },
    { k: 'order', label: '직분', re: /^(직분|직위|직책|신급직분)$/ }, { k: 'birth', label: '생년월일', re: /^(생년월일|생일|생신|출생일|생년월일\(.*\))$/ }, { k: 'lunar', label: '음력·양력', re: /^(음양|양음|음력|음\/양|양\/음|양력음력|음력양력|음력여부|생일구분)$/ }, { k: 'phone', label: '휴대폰', re: /^(휴대폰|핸드폰|휴대전화|연락처|전화|전화번호|휴대폰번호|핸드폰번호|hp|h\.p|mobile)$/i }, { k: 'tel', label: '집 전화', re: /^(집전화|자택전화|유선전화|일반전화|자택)$/ },
    { k: 'address', label: '주소', re: /^(주소|집주소|자택주소|거주지|주소지)$/ }, { k: 'district', label: '교구', re: /^(교구|교구명|소속교구|지역)$/ }, { k: 'group', label: '목장·구역', re: /^(목장|구역|셀|속|순|목장명|구역명|셀명|소그룹|다락방)$/ }, { k: 'dept', label: '부서·봉사', re: /^(부서|소속부서|소속|봉사|봉사부서|기관|사역)$/ }, { k: 'joined', label: '등록일', re: /^(등록일|등록일자|등록년월일|교회등록일)$/ }, { k: 'baptized', label: '세례일', re: /^(세례일|세례일자|세례년월일|세례받은날)$/ }, { k: 'wedding', label: '결혼기념일', re: /^(결혼기념일|결혼일|결혼일자)$/ }, { k: 'state', label: '상태', re: /^(상태|교인상태|구분|교인구분|출석상태)$/ }, { k: 'memo', label: '목양 메모', re: /^(메모|비고|특이사항|참고)$/ }
  ];
  var REL = [[/본인|세대주|가장|호주/, '세대주'], [/배우자|처|남편|아내|부인|부(?!모)$/, '배우자'], [/손/, '손주'], [/자녀|아들|딸|장남|차남|삼남|장녀|차녀|삼녀|^자$|^녀$/, '자녀'], [/부모|부친|모친|시부|시모|장인|장모|아버지|어머니|^모$/, '부모'], [/형|제|자매|누나|언니|동생|오빠/, '형제자매']];
  function clean(c) { return String(c).replace(/[\s*:·]/g, '').replace(/\(필수\)/, ''); }
  function guess(rows) {
    var best = null; for (var i = 0; i < Math.min(rows.length, 20); i++) { var m = {}, n = 0; rows[i].forEach(function (c, j) { c = clean(c); if (!c || c.length > 14 || /주민/.test(c)) return; FIELDS.some(function (f) { if (m[f.k] == null && f.re.test(c)) { m[f.k] = j; n++; return true; } return false; }); }); if (m.name != null && (!best || n > best.n)) best = { head: i, map: m, n: n }; } return best;
  }
  function rel(v) { v = CD.line(v, 20); if (!v) return ''; if (CD.RELS.indexOf(v) >= 0) return v; for (var i = 0; i < REL.length; i++) if (REL[i][0].test(v)) return REL[i][1]; return '기타'; }
  function state(v) { v = CD.str(v); return /별세|소천|사망/.test(v) ? 'gone' : /이명|이사|전출|타교회|제적/.test(v) ? 'away' : /휴면|쉬|장기결석|장결/.test(v) ? 'rest' : /새가족|신규/.test(v) ? 'new' : 'member'; }
  /* 표 → 교인과 가정. 저장하지 않고 미리 볼 수 있게 묶음만 만듦 */
  function read(rows, g) {
    var out = { list: [], homes: [], skipped: 0, noDate: 0, rrn: 0 }, H = Object.create(null), m = g.map; if (m.name == null) return out;
    rows.slice(g.head + 1, g.head + 6001).forEach(function (r) {
      var c = function (k) { if (m[k] == null || r[m[k]] == null) return ''; var a = String(r[m[k]]), b = CD.noRRN(a); if (a !== b) out.rrn++; return CD.line(b, 300); }, name = c('name').replace(/\s+/g, ' '); if (!name || name.length > 30 || /^(이름|성명|합계|계|총계)$/.test(name) || /^\d+$/.test(name)) { if (r.join('').length) out.skipped++; return; }
      var raw = c('birth'), ly = c('lunar'), lunar = /음|윤|^(y|o|1|true)$/i.test(ly) || (!/양/.test(ly) && /음|윤/.test(raw)), birth = CD.looseDay(raw, lunar); if (raw && !birth) out.noDate++;
      var hn = c('head'), no = c('hno'), ad = c('address'), rl = rel(c('rel')), key = no ? 'n' + no : hn ? 'h' + hn : rl === '세대주' || !ad ? 'p' + out.list.length : 'a' + ad.replace(/\s/g, ''), h;
      if (!no && !hn && rl && rl !== '세대주' && !ad && out.list.length) key = out.list[out.list.length - 1].key; /* 세대주 바로 아래에 식구를 적는 명단 */ if (!no && !hn && rl === '세대주' && ad) key = 'a' + ad.replace(/\s/g, '');
      h = H[key]; if (!h) { h = H[key] = { key: key, address: '', phone: '', district: '', group: '', wedding: '', headName: hn }; out.homes.push(h); } ['address', 'district', 'group'].forEach(function (k) { if (!h[k]) h[k] = c(k); }); if (!h.phone) h.phone = c('tel'); if (!h.wedding) h.wedding = CD.looseDay(c('wedding'));
      var iso = function (k) { var d = CD.looseDay(c(k)); return d && d.slice(0, 4) !== '0000' ? d : ''; };
      out.list.push({ key: key, name: name, rel: rl || (hn && hn === name ? '세대주' : ''), order: c('order'), birth: birth, lunar: lunar, leap: lunar && /윤/.test(raw + ly), phone: CD.phone(c('phone')), dept: c('dept'), joined: iso('joined'), baptized: iso('baptized'), state: state(c('state')), memo: c('memo') });
    }); return out;
  }
  /* 이미 있는 분: 이름이 같고, 번호나 생일이 같거나, 견줄 것이 없는데 같은 이름이 한 분뿐일 때 */
  function match(db, x) {
    var S = db.people.filter(function (p) { return p.name === x.name; }), d = CD.digits(x.phone), sure = S.filter(function (p) { return (d && CD.digits(p.phone) === d) || (x.birth && p.birth === x.birth); })[0]; if (sure) return sure;
    var may = S.filter(function (p) { return !(d && p.phone) && !(x.birth && p.birth); }); return may.length === 1 && S.length === 1 ? may[0] : null;
  }
  function plan(db, res) { var used = {}, n = { add: 0, fix: 0 }; res.list.forEach(function (x) { var p = match(db, x); if (p && used[p.id]) p = null; if (p) { used[p.id] = 1; n.fix++; } else n.add++; x.hit = p ? p.id : ''; }); return n; }
  /* over: 파일 내용으로 고치기 / 아니면 빈칸만 채우기 */
  function apply(db, res, over) {
    var H = Object.create(null), n = plan(db, res), put = function (o, k, v) { if (v && (over || !o[k])) o[k] = v; }; res.homes.forEach(function (h) { H[h.key] = null; });
    res.list.forEach(function (x) { var p = x.hit && CD.byId(db.people, x.hit); if (p && p.homeId && !H[x.key]) H[x.key] = CD.byId(db.homes, p.homeId); });
    res.homes.forEach(function (h) { var o = H[h.key]; if (!o) { o = H[h.key] = CD.home({}); db.homes.push(o); } ['address', 'district', 'group'].forEach(function (k) { put(o, k, h[k]); }); put(o, 'phone', CD.phone(h.phone)); if (h.wedding && !db.days.some(function (d) { return d.own === 'h' && d.oid === o.id && d.kind === 'wedding'; })) db.days.push(CD.day({ kind: 'wedding', own: 'h', oid: o.id, date: h.wedding })); CD.touch(o); });
    res.list.forEach(function (x) {
      var h = H[x.key], p = x.hit && CD.byId(db.people, x.hit); if (!p) { p = CD.person(Object.assign({}, x, { homeId: h.id, rel: x.rel || (CD.family(db, h.id).length ? '기타' : '세대주') })); db.people.push(p); } else { ['order', 'phone', 'dept', 'joined', 'baptized', 'memo'].forEach(function (k) { put(p, k, x[k]); }); if (x.birth && (over || !p.birth)) { p.birth = x.birth; p.lunar = x.lunar; p.leap = x.leap; } if (x.rel && over) p.rel = x.rel; if (!p.homeId) p.homeId = h.id; if (over && x.state !== 'member') p.state = x.state; CD.touch(p); }
      if (p.homeId === h.id && (p.rel === '세대주' || !h.headId)) h.headId = p.id;
    }); return n;
  }
  CD.Importer = { FIELDS: FIELDS, guess: guess, read: read, plan: plan, apply: apply, rel: rel };
})(typeof window !== 'undefined' ? window : globalThis);
