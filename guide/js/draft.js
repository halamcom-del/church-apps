/* =========================================================================
   목장 교안 1.0 — draft (피클 초안 한 파일짜리 앱의 기록 옮기기)
   localStorage 'mokjang_guide_builder_v1' 또는 그 앱의 JSON 백업. 원본은 건드리지 않음.
   ========================================================================= */
(function (root) {
  'use strict';
  var MG = root.MG, KEY = 'mokjang_guide_builder_v1';
  function one(g) {
    var sc = MG.isObj(g.scripture) ? g.scripture : {}, pr = MG.isObj(g.prayers) ? g.prayers : {}, co = MG.isObj(g.coaching) ? g.coaching : {};
    return MG.guide({ title: g.title, date: g.date, preacher: g.preacher, series: g.series, occasion: g.occasion, ref: sc.primary, ref2: sc.secondary, memory: sc.memoryVerse, core: g.subtitle, summary: sc.summary, words: MG.arr(sc.keywords).map(function (k) { return { term: k && k.term, mean: k && k.meaning, ref: k && k.ref }; }), target: g.targetMinutes,
      steps: MG.arr(g.steps).filter(MG.isObj).map(function (s) { return { k: s.key, min: s.minutes, qs: MG.arr(s.questions).filter(MG.isObj).map(function (q) { return { text: q.text, tag: q.tag, tip: q.tip, expect: q.expected, care: q.caution, more: q.followUps }; }) }; }),
      open: pr.opening, close: pr.closing, acts: g.commitments, prays: g.prayerTopics, silence: co.silence, talkative: co.talkative });
  }
  function convert(o) {
    if (!MG.isObj(o) || o.appId !== 'mokjang-guide-builder' || !Array.isArray(o.guides)) return null;
    var db = MG.emptyDB(), skipped = 0; o.guides.filter(MG.isObj).forEach(function (g) { if (g.sample === true) skipped++; else db.guides.push(one(g)); });
    db.bank = MG.arr(o.bank).filter(function (b) { return MG.isObj(b) && b.builtin !== true; }).map(function (b) { return MG.bankItem({ text: b.text, tag: b.tag, theme: b.theme, easy: b.mood === '새가족 친화', step: { '관찰': 'word', '해석': 'word' }[b.tag] || 'life' }); }).filter(function (b) { return b.text; });
    db.settings.onboarded = true; return { db: MG.normalize(db), skipped: skipped, allSample: !db.guides.length && !db.bank.length };
  }
  MG.Draft = { KEY: KEY, convert: convert };
})(typeof window !== 'undefined' ? window : globalThis);
