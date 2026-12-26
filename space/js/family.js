/* =========================================================================
   교회 앱 가족 — 공통 모듈 (design-system/family.js → 각 앱 js/family.js)
   - 앱끼리 오가기: 배포 주소(…/mokjang/, …/conti/ …)에서만 옆 앱 링크를 보여 줌
   - 우편함: 같은 주소(같은 기기·같은 브라우저)에서 앱끼리 계획을 건네줌 (localStorage)
   - 절기 알림: 다가오는 특별한 날 + 앱마다 맞는 한 줄
   classic script: window.Family
   ========================================================================= */
(function (root) {
  'use strict';

  var APPS = [
    { key: 'mokjang', name: '목장 수첩', who: '목자', color: '#2F6B45' },
    { key: 'conti', name: '찬양 콘티', who: '찬양 인도자', color: '#8A5A12' },
    { key: 'sermon', name: '설교 워크벤치', who: '설교자', color: '#7A2335' },
    { key: 'newcomer', name: '새가족 돌봄', who: '새가족 담당', color: '#23607A' },
    { key: 'planner', name: '절기 설교 플래너', who: '교역자', color: '#34508F' },
    { key: 'edu', name: '교육부서 운영', who: '교육부서 담당', color: '#A8482B' },
    { key: 'bulletin', name: '주보 만들기', who: '주보 담당', color: '#46525E' },
    { key: 'finance', name: '교회 재정', who: '회계·계수위원', color: '#4F2D82' },
    { key: 'guide', name: '목장 교안', who: '교역자·목자', color: '#7A5C00' },
    { key: 'space', name: '교회 공간·비품', who: '공간·비품 관리', color: '#006A94' },
    { key: 'people', name: '교인 명부', who: '교역자', color: '#A02C56' }
  ];

  function loc() { return root.location || { protocol: '', pathname: '' }; }
  /* 배포 모양(…/앱키/)일 때만 옆 앱으로 가는 상대 주소가 맞습니다 */
  function here() {
    var l = loc();
    if (!/^https?:$/.test(l.protocol)) return null;
    var m = String(l.pathname).match(/\/(mokjang|conti|sermon|newcomer|planner|edu|bulletin|finance|guide|space|people)\/(index\.html)?$/);
    return m ? m[1] : null;
  }
  function others(current) {
    var h = current || here();
    if (!here()) return [];
    return APPS.filter(function (a) { return a.key !== h; }).map(function (a) {
      return { key: a.key, name: a.name, who: a.who, color: a.color, href: '../' + a.key + '/', icon: '../' + a.key + '/icons/icon-192.png' };
    });
  }

  /* ---------------------------------------------------------------- 우편함 */
  var BOX = 'church-apps.mailbox.';
  function ls() { try { return root.localStorage; } catch (e) { return null; } }
  /* to 앱에게 묶음을 남김. 같은 받는 이에게 다시 보내면 덮어씀 */
  function send(to, packet) {
    var s = ls(); if (!s) return false;
    try { s.setItem(BOX + to, JSON.stringify(packet)); return true; } catch (e) { return false; }
  }
  function peek(me) {
    var s = ls(); if (!s) return null;
    try { var raw = s.getItem(BOX + me); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function clear(me) { var s = ls(); if (s) try { s.removeItem(BOX + me); } catch (e) {} }
  /* 보내는 앱이 여럿인 받는 이(주보 만들기)는 보낸 앱마다 칸을 따로 씀: mailbox.<받는 이>.<보낸 이> */
  function sendFrom(from, to, packet) { return send(to + '.' + from, packet); }
  function peekFrom(from, me) { return peek(me + '.' + from); }
  function clearFrom(from, me) { clear(me + '.' + from); }

  /* ---------------------------------------------------------------- 절기 알림 */
  var TIPS = {
    mokjang: {
      newyear: '새해 첫 모임에서 한 해 기도제목을 나눠 보세요',
      children: '목장 아이들 이름을 불러 축복해 주세요',
      parents: '목원 부모님을 위해 함께 기도하는 시간을 가져 보세요',
      thanksgiving: '한 해 감사 제목을 한 사람씩 나눠 보세요',
      firstfruits: '상반기 감사 제목을 나눠 보세요',
      easter: '부활의 기쁨을 단톡방에 먼저 전해 보세요',
      christmas: '성탄 인사를 한 분씩 보내 보세요',
      yearend: '한 해 동안 함께한 목원에게 감사 인사를 남겨 보세요',
      _: '모임 안내에 이 날을 함께 알려 주세요'
    },
    conti: {
      palm: '종려주일·고난주간 곡을 미리 골라 두세요',
      easter: '부활절 곡은 2주 전에 팀과 맞춰 보세요',
      pentecost: '성령강림절 곡을 미리 준비하세요',
      thanksgiving: '감사 찬양을 넉넉히 준비하세요',
      christmas: '성탄 곡과 특송 연습 일정을 잡아 두세요',
      _: '이 날에 맞는 곡을 콘티에 미리 넣어 두세요'
    },
    sermon: {
      _: '본문과 큰 줄기를 미리 정해 두면 준비가 가벼워집니다'
    },
    newcomer: {
      easter: '새가족을 초대하기 좋은 주일입니다',
      christmas: '성탄 예배는 새가족 초대에 좋은 때입니다',
      thanksgiving: '새가족에게 감사 인사를 보내기 좋은 때입니다',
      newyear: '새해 첫 주일, 새가족에게 안부를 전해 보세요',
      _: '새가족에게 이 날 예배를 미리 안내해 보세요'
    },
    planner: {
      _: '이 날의 설교 계획을 확인하세요'
    },
    edu: {
      children: '어린이주일 순서와 선물, 봉사자를 미리 확인하세요',
      christmas: '성탄 발표회 준비와 봉사자 배정을 확인하세요',
      newyear: '새 학년 교사 배정과 새해 예산안을 확인하세요',
      thanksgiving: '부서별 감사주일 행사를 확인하세요',
      _: '부서 행사와 봉사자 배정을 미리 확인하세요'
    },
    bulletin: {
      christmas: '성탄 예배 주보는 인쇄 날짜를 앞당겨 잡아 두세요',
      yearend: '송구영신·신년 예배 주보까지 함께 준비하세요',
      _: '이 날 예배 순서와 광고를 미리 확인하세요'
    },
    finance: {
      newyear: '기부금 영수증을 드리고, 지난해를 마감할 때입니다',
      christmas: '절기헌금 봉투와 계수위원 순서를 미리 확인하세요',
      easter: '절기헌금 봉투와 계수위원 순서를 미리 확인하세요',
      thanksgiving: '절기헌금 봉투와 계수위원 순서를 미리 확인하세요',
      yearend: '송구영신 예배 헌금은 드린 날짜로 적어 주세요',
      _: '이 날 헌금을 셀 두 분을 미리 정해 두세요'
    },
    guide: {
      newyear: '한 해를 돌아보고 새해를 여는 질문을 골라 보세요',
      christmas: '성탄 모임은 새가족도 편한 질문으로 시작해 보세요',
      easter: '부활절에 맞는 질문을 미리 골라 두세요',
      thanksgiving: '감사 질문으로 한 해를 함께 돌아보세요',
      parents: '가정 이야기를 나눌 질문을 골라 보세요',
      _: '이 날에 맞춰 목장 교안을 미리 보내 두세요'
    },
    space: {
      christmas: '성탄 행사에 쓸 공간과 비품을 미리 잡아 두세요',
      yearend: '송구영신 예배는 끝 시각을 다음 날로 적어 두세요',
      newyear: '새해 모임 시간이 바뀐 부서에 신청 링크를 새로 보내 주세요',
      _: '이 날 쓸 공간과 비품이 겹치지 않는지 확인하세요'
    },
    people: {
      parents: '연로하신 부모님이 계신 가정에 안부를 전해 보세요',
      children: '아이가 있는 가정의 생일과 연락처를 확인하세요',
      newyear: '새해에 직분과 소속이 바뀐 분을 고쳐 두세요',
      _: '이 날 연락드릴 가정을 미리 살펴보세요'
    }
  };
  /* 오늘부터 days일 안의 가장 가까운 특별한 날 하나와 앱별 한 줄 */
  function seasonTip(app, today, days) {
    var L = root.Liturgy; if (!L || !L.upcomingSpecials) return null;
    var list = L.upcomingSpecials(today || new Date(), days == null ? 10 : days);
    if (!list.length) return null;
    var x = list[0], t = TIPS[app] || {};
    var when = x.days === 0 ? '오늘' : x.days === 1 ? '내일' : x.days + '일 뒤';
    return { key: x.key, name: x.name, date: x.date, days: x.days, when: when, tip: t[x.key] || t._ || '' };
  }

  /* 더보기 화면의 "다른 교회 앱" 목록 (배포 주소에서만). icon: 앱의 아이콘 함수 */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function listHtml(current, icon) {
    var list = others(current);
    if (!list.length) return '';
    return '<div class="sec-head"><h2>다른 교회 앱</h2></div><ul class="list panel family">' + list.map(function (a) {
      return '<li><a class="item" href="' + a.href + '"><img class="fam-ico" src="' + a.icon + '" alt="" width="40" height="40"><span class="main"><span class="title">' + esc(a.name) + '</span><span class="meta">' + esc(a.who) + '용 · 같은 기기에 함께 설치해 쓰세요</span></span><span class="end">' + (icon ? icon('right') : '') + '</span></a></li>';
    }).join('') + '</ul>';
  }
  /* 홈 화면의 절기 알림 한 줄 */
  function tipHtml(app, icon, today) {
    var t = seasonTip(app, today);
    if (!t) return '';
    return '<div class="notice season-tip">' + (icon ? icon('calendar') : '') + '<span><b>' + esc(t.name) + ' · ' + esc(t.when) + '</b> ' + esc(t.tip) + '</span></div>';
  }
  /* 백업 알림 기준: 기록이 있고, 백업한 적 없거나 14일이 지났을 때 */
  function backupDue(lastIso, hasData, today) {
    if (!hasData) return false;
    if (!lastIso) return true;
    var d = new Date(String(lastIso).slice(0, 10) + 'T12:00:00'), t = today || new Date();
    return (t - d) / 864e5 > 14;
  }

  var api = { APPS: APPS, here: here, others: others, send: send, peek: peek, clear: clear, sendFrom: sendFrom, peekFrom: peekFrom, clearFrom: clearFrom, seasonTip: seasonTip, TIPS: TIPS, listHtml: listHtml, tipHtml: tipHtml, backupDue: backupDue };
  root.Family = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
