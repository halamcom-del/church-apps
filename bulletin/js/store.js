/* =========================================================================
   주보 만들기 1.0 — store
   IndexedDB(기본) → localStorage(대체). 초안(localStorage 'worship_bulletin_builder_v1') 자동 이전.
   v1 키는 지우지 않고 남겨 둡니다(되돌릴 수 있도록).
   ========================================================================= */
(function (root) {
  'use strict';
  var WB = root.WB;
  var DB_NAME = 'bulletin-maker', STORE = 'kv', KEY = 'db';
  var LS = 'bulletin-maker.v1', LS_V1 = 'worship_bulletin_builder_v1';
  var idb = null, mode = 'memory', timer = null, pending = null, listeners = [];

  function openIDB() {
    return new Promise(function (res) {
      if (!root.indexedDB) return res(null);
      var req;
      try { req = root.indexedDB.open(DB_NAME, 1); } catch (e) { return res(null); }
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { res(req.result); };
      req.onerror = function () { res(null); };
      req.onblocked = function () { res(null); };
      setTimeout(function () { res(null); }, 3000);
    });
  }
  function idbGet() {
    return new Promise(function (res) {
      try {
        var r = idb.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
        r.onsuccess = function () { res(r.result || null); };
        r.onerror = function () { res(null); };
      } catch (e) { res(null); }
    });
  }
  function idbPut(val) {
    return new Promise(function (res, rej) {
      try {
        var tx = idb.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(val, KEY);
        tx.oncomplete = function () { res(); };
        tx.onerror = function () { rej(tx.error); };
      } catch (e) { rej(e); }
    });
  }
  function lsGet(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { root.localStorage.setItem(k, v); }

  function load() {
    return openIDB().then(function (db) {
      idb = db;
      mode = db ? 'indexeddb' : (lsGet('__t') !== undefined ? 'localstorage' : 'memory');
      return db ? idbGet() : null;
    }).then(function (val) {
      var raw = val, source = val ? mode : '';
      if (!raw) { var s2 = lsGet(LS); if (s2) { try { raw = JSON.parse(s2); source = 'localstorage'; } catch (e) { raw = null; } } }
      var migrated = false;
      if (!raw) { var s1 = lsGet(LS_V1); if (s1) { try { raw = JSON.parse(s1); source = 'v1'; migrated = true; } catch (e) { raw = null; } } }
      var v1 = migrated && WB.V1.is(raw) ? WB.V1.migrate(raw) : null;
      var data = v1 ? v1.db : WB.normalize(migrated ? null : raw);
      return { data: data, source: source || 'new', migrated: !!(v1 && v1.any), v1: v1, mode: mode };
    });
  }

  function writeNow(data) {
    data.updatedAt = WB.now().toISOString();
    var json = JSON.stringify(data);
    var p = idb ? idbPut(JSON.parse(json)) : new Promise(function (res, rej) {
      try { lsSet(LS, json); res(); } catch (e) { rej(e); }
    });
    return p.then(function () { emit('saved'); }, function (e) { emit('error', e); throw e; });
  }
  function save(data) {
    pending = data;
    emit('saving');
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; var d = pending; pending = null; writeNow(d).catch(function () {}); }, 300);
  }
  function flush(data) {
    if (timer) { clearTimeout(timer); timer = null; }
    pending = null;
    return writeNow(data || WB.App.db);
  }
  function hasPending() { return !!timer; }
  function on(fn) { listeners.push(fn); }
  function emit(kind, e) { listeners.forEach(function (fn) { try { fn(kind, e); } catch (x) {} }); }

  function persist() {
    if (!(root.navigator && navigator.storage && navigator.storage.persist)) return Promise.resolve(null);
    return navigator.storage.persisted().then(function (p) { return p || navigator.storage.persist(); }).catch(function () { return null; });
  }
  function estimate() {
    if (!(root.navigator && navigator.storage && navigator.storage.estimate)) return Promise.resolve(null);
    return navigator.storage.estimate().catch(function () { return null; });
  }

  WB.Store = { load: load, save: save, flush: flush, hasPending: hasPending, on: on, persist: persist, estimate: estimate,
    mode: function () { return mode; }, LS_V1: LS_V1 };
})(typeof window !== 'undefined' ? window : globalThis);
