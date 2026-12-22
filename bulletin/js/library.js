/* =========================================================================
   주보 만들기 1.0 — library (글 모음) + v1 (초안 자료 옮기기)
   싣는 글: 오래된 사도신경·주기도문(옛 번역)과 이 앱을 위해 새로 쓴 짧은 글뿐입니다.
   새로 나온 번역의 성경·신조, 찬송 가사, 교독문 본문은 넣지 않습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB;
  var CATS = ['신앙고백', '기도', '부름·인사', '파송', '절기', '기타'];
  var OWN = '새로 쓴 글';
  var BUILTIN = [
    { id: 'creed', title: '사도신경 (옛 번역)', cat: '신앙고백', from: '오래 써 온 옛 번역', text: '전능하사 천지를 만드신 하나님 아버지를 내가 믿사오며,\n그 외아들 우리 주 예수 그리스도를 믿사오니,\n이는 성령으로 잉태하사 동정녀 마리아에게 나시고,\n본디오 빌라도에게 고난을 받으사, 십자가에 못 박혀 죽으시고,\n장사한 지 사흘 만에 죽은 자 가운데서 다시 살아나시며,\n하늘에 오르사, 전능하신 하나님 우편에 앉아 계시다가,\n저리로서 산 자와 죽은 자를 심판하러 오시리라.\n성령을 믿사오며, 거룩한 공회와, 성도가 서로 교통하는 것과,\n죄를 사하여 주시는 것과, 몸이 다시 사는 것과, 영원히 사는 것을 믿사옵나이다. 아멘.' },
    { id: 'lord', title: '주기도문 (옛 번역)', cat: '기도', from: '오래 써 온 옛 번역', text: '하늘에 계신 우리 아버지여,\n이름이 거룩히 여김을 받으시오며, 나라가 임하시오며,\n뜻이 하늘에서 이룬 것같이 땅에서도 이루어지이다.\n오늘날 우리에게 일용할 양식을 주옵시고,\n우리가 우리에게 죄 지은 자를 사하여 준 것같이 우리 죄를 사하여 주옵시고,\n우리를 시험에 들게 하지 마옵시고, 다만 악에서 구하옵소서.\n나라와 권세와 영광이 아버지께 영원히 있사옵나이다. 아멘.' },
    { id: 'call', title: '예배로 부름', cat: '부름·인사', from: OWN, text: '한 주간의 걸음을 멈추고 주님 앞에 모였습니다.\n지친 마음도, 감사한 마음도 그대로 안고 나왔습니다.\n우리를 먼저 부르신 하나님께 마음을 엽시다.' },
    { id: 'welcome', title: '처음 오신 분께', cat: '부름·인사', from: OWN, text: '오늘 처음 오신 분을 진심으로 환영합니다.\n예배 뒤에 안내석으로 오시면 따뜻한 차와 함께 인사드리겠습니다.' },
    { id: 'confess', title: '참회의 기도', cat: '기도', from: OWN, text: '하나님, 지난 한 주 우리는 주님보다 우리 자신을 앞세웠습니다.\n가까운 사람에게 모질었고, 도움이 필요한 이웃을 지나쳤습니다.\n부끄러운 마음을 숨기지 않고 고백합니다.\n우리를 용서하시고, 다시 시작할 힘을 주십시오.\n예수님의 이름으로 기도합니다. 아멘.' },
    { id: 'assure', title: '용서의 확신', cat: '부름·인사', from: OWN, text: '하나님은 돌아오는 사람을 물리치지 않으십니다.\n주님께 고백한 우리를 하나님께서 용서하십니다.\n이제 평안한 마음으로 예배를 드립시다.' },
    { id: 'offering', title: '봉헌기도', cat: '기도', from: OWN, text: '하나님, 우리가 가진 모든 것이 주님께로부터 왔습니다.\n감사한 마음으로 이 예물을 드립니다.\n필요한 곳에 바르게 쓰이게 하시고, 드리는 손길마다 기쁨을 더해 주십시오.\n예수님의 이름으로 기도합니다. 아멘.' },
    { id: 'church', title: '교회를 위한 기도', cat: '기도', from: OWN, text: '하나님, 우리 교회가 서로의 이름을 기억하는 공동체가 되게 해 주십시오.\n아픈 이를 찾아가고, 외로운 이 곁에 앉게 해 주십시오.\n다음 세대가 믿음 안에서 자라게 해 주십시오.\n예수님의 이름으로 기도합니다. 아멘.' },
    { id: 'send', title: '파송의 말', cat: '파송', from: OWN, text: '이제 예배당을 나서 우리의 자리로 돌아갑니다.\n만나는 사람마다 주님의 평안을 전합시다.\n하나님께서 우리의 한 주를 지켜 주십니다. 아멘.' },
    { id: 'candle', title: '성탄 촛불 기도', cat: '절기', from: OWN, text: '어두운 밤에 작은 불을 하나 밝힙니다.\n낮은 곳으로 오신 예수님을 기뻐하며 맞이합니다.\n이 빛이 우리 집과 이웃에게도 번지게 해 주십시오. 아멘.' },
    { id: 'yearend', title: '한 해를 보내는 감사기도', cat: '절기', from: OWN, text: '하나님, 한 해의 마지막 밤에 주님 앞에 섰습니다.\n웃었던 날에도, 울었던 날에도 함께해 주셔서 감사합니다.\n아쉬움은 주님께 맡기고, 새해의 첫걸음을 주님과 함께 내딛겠습니다.\n예수님의 이름으로 기도합니다. 아멘.' },
    { id: 'comfort', title: '아픈 분과 함께 드리는 기도', cat: '기도', from: OWN, text: '하나님, 몸이 아프고 마음이 약해진 이 시간에도 곁에 계심을 믿습니다.\n아픔을 덜어 주시고, 오늘 밤 편히 쉬게 해 주십시오.\n돌보는 가족과 의료진에게 힘을 더해 주십시오.\n예수님의 이름으로 기도합니다. 아멘.' }
  ];
  function builtin(id) { return BUILTIN.filter(function (x) { return x.id === id; })[0] || null; }
  function all(db) { return db.library.map(function (x) { return { id: x.id, title: x.title, cat: x.cat, text: x.text, mine: true }; }).concat(BUILTIN); }
  function find(db, q, cat) {
    q = String(q || '').trim().toLowerCase();
    return all(db).filter(function (x) { return (!cat || x.cat === cat) && (!q || (x.title + ' ' + x.cat + ' ' + x.text).toLowerCase().indexOf(q) >= 0); });
  }
  WB.Library = { CATS: CATS, BUILTIN: BUILTIN, builtin: builtin, text: function (id) { var b = builtin(id); return b ? b.text : ''; }, all: all, find: find, get: function (db, id) { return WB.byId(all(db), id); } };

  /* =======================================================================
     초안(v1) 옮기기. 초안에 들어 있던 예시는 지문(해시)으로만 알아봅니다.
     실제 이름이 섞인 예시 문구를 이 파일에 적지 않기 위해서입니다.
     ======================================================================= */
  function words(s) { var o = {}; s.split(' ').forEach(function (k) { o[k] = 1; }); return o; }
  var UNTOUCHED = words('r1aeim 7i2z2m plotyp 1uh6pmf 8nuwi6 6zfzqg 1580klx 42xe6a 7biuo2');
  var SAMPLE = words('1xbvu6s 1g6b3rh 1ucyoex 1kpmtsv wleksw 10hzy79 1pz3rsq wn8hsp 1y9ys33 wcywai 2fz2ld 1mj8bk1 1c8j98g 1ru009a 1bhil6g kkzu58 1j3lpa5 1ijzwpx 2lrcwx 1splv7m 1vq6nms 17gu0nx 1jsp9op e0003a bmkhrm 5kcrwi ypjh8q 11e6ha3 155odqa 197ny8k 19kvlai 12ogxpr 1uhs4h9 12ls73p 9mzp1m ukx094 1loftqx 1eltgp5 1vcr0mu 12c5870 gy50vd 191e7t 1oa9jek 7y5hg7 ssn99j lz7nmx 148hoid pysqj3 1gz6vnn y1a8vj m25spm 194ud96 1etrg0w');
  /* 초안 내장 글 → 이 앱의 글(빈 문자열 = 싣지 않음) */
  var TEXTS = { ere90s: 'creed', '1w4yjuo': 'creed', jzbqcr: 'lord', p8pmqr: 'lord', bhha2r: 'call', '27wzzd': 'confess', '1pkczai': 'assure', '16b07rd': '', '123582m': 'offering', '132ti9x': '', '17iy4ym': '', '2d1gcy': 'candle', '87nike': 'yearend', g2113q: '', nxa8ch: '', lf74no: '' };
  var TYPES = { sunday: ['주일예배', '주일 낮 예배'], wednesday: ['수요예배', '수요예배'], friday: ['금요기도회', '금요기도회'], christmas: ['특별 예배', '성탄 예배'], watchnight: ['특별 예배', '송구영신 예배'] };
  var CARE = ['병원·요양원 예배', '병원·요양원 예배'];
  var OLD_LABEL = words('1e0nqx5 19zomu1 1fifd09 1lubm6w 1026kyh 1k8qc6y');

  function hash(x) {
    x = String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
    var h = 0x811c9dc5;
    for (var i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36);
  }
  function canon(sv) {
    var nw = sv.nextWeek || {};
    return hash(JSON.stringify([sv.startTime, sv.targetMinutes, sv.officiant, sv.leader, sv.sanctuary, sv.sermonTitle,
      WB.objs(sv.blocks).map(function (b) { return [b.kind, b.title, b.reference, b.person, b.minutes, b.posture, b.showInBulletin !== false, b.leaderCue, b.mediaCue, b.text, WB.objs(b.dialogue).map(function (d) { return [d.who, d.text]; })]; }),
      WB.objs(sv.ads).map(function (a) { return a.text; }), WB.objs(sv.prayerTopics).map(function (a) { return a.text; }),
      ['date', 'officiant', 'leader', 'praise', 'prayer', 'duty', 'note'].map(function (k) { return nw[k] || ''; })]));
  }
  /* 초안 예시 문구면 빈 칸 */
  function real(s, max) { s = WB.str(s, max || 1500); return SAMPLE[hash(s)] ? '' : s; }
  function isV1(raw) {
    var o = raw && raw.state && typeof raw.state === 'object' ? raw.state : raw;
    return !!(o && !o.format && o.app !== 'bulletin-maker' && Array.isArray(o.services) && (o.appId === 'worship-bulletin-builder' || o.activeServiceId !== undefined || WB.objs(o.services, 3).some(function (s) { return Array.isArray(s.blocks); })));
  }
  function kindFrom(b) {
    var t = WB.str(b.title);
    if (/사도신경|신앙고백|신경/.test(t)) return 'creed';
    if (b.kind === 'word') return /설교|말씀/.test(t) ? 'sermon' : /교독/.test(t) ? 'responsive' : 'reading';
    if (b.kind === 'response') return /성가대|찬양대/.test(t) ? 'choir' : /봉헌|헌금/.test(t) ? 'offering' : /찬양|경배/.test(t) ? 'praise' : 'other';
    return { call: 'call', hymn: 'hymn', prayer: 'prayer', sacrament: 'sacrament', sending: 'benediction', announce: 'notice' }[b.kind] || 'other';
  }
  function fromBlock(b) {
    var kind = kindFrom(b), ref = real(b.reference, 200), num = '', text = WB.str(b.text), h = hash(text);
    if (kind === 'hymn') { var m = /(\d{1,3})\s*장/.exec(ref); if (m) { num = m[1]; ref = ref.replace(/^\s*(새?찬송가?)?\s*\d{1,3}\s*장\s*/, '').replace(/^\((.*)\)$/, '$1'); } }
    if (text && Object.prototype.hasOwnProperty.call(TEXTS, h)) text = TEXTS[h] ? WB.Library.text(TEXTS[h]) : '';
    var pre = /방송\s*점검/.test(b.title || '') && b.showInBulletin === false;
    return { id: b.id, kind: kind, title: real(b.title, 80), num: num, ref: ref, person: real(b.person, 60), min: b.minutes, stand: b.posture === 'stand', pub: b.showInBulletin !== false, pre: pre,
      say: real(b.leaderCue), cue: real(b.mediaCue), text: text, textOn: !!text && b.showInBulletin !== false,
      lines: WB.objs(b.dialogue).map(function (d) { return { id: d.id, who: { leader: 'leader', congregation: 'people', together: 'all' }[d.who] || 'leader', text: d.text }; }) };
  }
  function migrate(raw) {
    var src = raw.state && typeof raw.state === 'object' && Array.isArray(raw.state.services) ? raw.state : raw;
    var db = WB.emptyDB(), skipped = 0, m = src.meta || {};
    db.settings.church = real(m.churchName, 100); db.settings.line = real(m.churchLine, 100);
    WB.objs(src.services, 1000).forEach(function (s) {
      if (UNTOUCHED[canon(s)]) { skipped++; return; }
      if (!WB.isISO(s.date)) return;
      var ty = TYPES[s.serviceType] || (s.serviceType ? CARE : TYPES.sunday);
      var name = WB.str(s.title, 80).replace(/^\s*\d{4}-\d\d-\d\d\s*/, '').trim();
      if (!name || OLD_LABEL[hash(name)] || SAMPLE[hash(name)]) name = ty[1];
      var nw = s.nextWeek || {};
      var duties = [['설교', 'officiant'], ['인도', 'leader'], ['찬양', 'praise'], ['대표기도', 'prayer'], ['봉사·안내', 'duty']].map(function (r) { return { role: r[0], now: '', next: real(nw[r[1]], 120) }; }).filter(function (r) { return r.next; });
      var ads = WB.objs(s.ads).map(function (a) { return { id: a.id, text: real(a.text) }; }).filter(function (a) { return a.text.trim(); });
      if (real(nw.note).trim()) ads.push({ text: '다음 주 안내: ' + real(nw.note) });
      db.bulletins.push(WB.bulletin({ id: s.id, date: s.date, type: ty[0], name: name, start: s.startTime, target: s.targetMinutes, place: real(s.sanctuary, 60), no: s.bulletinNo, preacher: real(s.officiant, 60), leader: real(s.leader, 60),
        sermonTitle: real(s.sermonTitle, 120), items: WB.objs(s.blocks).map(fromBlock), ads: ads, prayers: WB.objs(s.prayerTopics).map(function (p) { return { id: p.id, text: real(p.text) }; }).filter(function (p) { return p.text.trim(); }),
        duties: duties.length ? duties : WB.defaultDuties() }));
    });
    var catMap = { '기도': '기도', '신앙고백': '신앙고백', '예식': '부름·인사', '축도': '파송', '절기': '절기' };
    WB.objs(src.library, 500).forEach(function (l) {
      var t = WB.str(l.text); if (!t.trim() || Object.prototype.hasOwnProperty.call(TEXTS, hash(t))) return;
      db.library.push(WB.libItem({ id: l.builtin ? '' : l.id, title: l.title, cat: catMap[l.category] || '기타', text: t }));
    });
    var any = !!(db.bulletins.length || db.library.length);
    db.settings.onboarded = any;
    return { db: any ? db : WB.emptyDB(), moved: db.bulletins.length, texts: db.library.length, skipped: skipped, any: any };
  }
  WB.V1 = { is: isV1, migrate: migrate, hash: hash, canon: canon };
})(typeof window !== 'undefined' ? window : globalThis);
