/* =========================================================================
   교인 명부 1.0 — store
   IndexedDB(기본) → localStorage(대체)
   초안(localStorage 'church_directory_anniversary_v1')은 처음 열 때 옮기고 원본은 그대로 둠.
   ========================================================================= */
(function (root) {
  'use strict';
  var CD = root.CD;
  var DB_NAME = 'church-people', STORE = 'kv', KEY = 'db', LS = 'church-people.v1';
  var idb = null, mode = 'memory', timer = null, pending = null, listeners = [];

  function openIDB() {
    return new Promise(function (res) {
      if (!root.indexedDB) return res(null);
      var req; try { req = root.indexedDB.open(DB_NAME, 1); } catch (e) { return res(null); }
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { res(req.result); }; req.onerror = function () { res(null); }; req.onblocked = function () { res(null); };
      setTimeout(function () { res(null); }, 3000);
    });
  }
  function tx(store, kind, fn) {
    return new Promise(function (res, rej) {
      try { var t = idb.transaction(store, kind), out = fn(t.objectStore(store)); t.oncomplete = function () { res(out && 'result' in out ? out.result : undefined); }; t.onerror = t.onabort = function () { rej(t.error); }; } catch (e) { rej(e); }
    });
  }
  function ls() { try { return root.localStorage || null; } catch (e) { return null; } }
  function lsGet(k) { try { return ls().getItem(k); } catch (e) { return null; } }
  function parse(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  function load() {
    return openIDB().then(function (d) {
      idb = d; mode = d ? 'indexeddb' : ls() ? 'localstorage' : 'memory';
      return d ? tx(STORE, 'readonly', function (s) { return s.get(KEY); }).catch(function () { return null; }) : null;
    }).then(function (val) {
      var raw = val || parse(lsGet(LS)); if (raw) return { data: CD.normalize(raw), source: 'saved', mode: mode };
      var dr = null; try { dr = CD.Draft.convert(parse(lsGet(CD.Draft.KEY))); } catch (e) { dr = null; }
      if (dr && !dr.allSample) return { data: dr.db, source: 'draft', draft: dr, mode: mode };
      return { data: CD.emptyDB(), source: 'new', mode: mode };
    });
  }
  function writeNow(data) {
    data.updatedAt = CD.nowIso(); var json = JSON.stringify(data);
    var p = idb ? tx(STORE, 'readwrite', function (s) { s.put(JSON.parse(json), KEY); }) : new Promise(function (res, rej) { try { root.localStorage.setItem(LS, json); res(); } catch (e) { rej(e); } });
    return p.then(function () { emit('saved'); }, function (e) { emit('error', e); throw e; });
  }
  function save(data) {
    pending = data; if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; var d = pending; pending = null; writeNow(d).catch(function () {}); }, 300);
  }
  function flush(data) { if (timer) { clearTimeout(timer); timer = null; } pending = null; return writeNow(data || CD.App.db); }
  function on(fn) { listeners.push(fn); }
  function emit(kind, e) { listeners.forEach(function (fn) { try { fn(kind, e); } catch (x) {} }); }

  function persist() { if (!(root.navigator && navigator.storage && navigator.storage.persist)) return Promise.resolve(null); return navigator.storage.persisted().then(function (p) { return p || navigator.storage.persist(); }).catch(function () { return null; }); }
  CD.Store = { load: load, save: save, flush: flush, hasPending: function () { return !!timer; }, on: on, persist: persist, mode: function () { return mode; } };
})(typeof window !== 'undefined' ? window : globalThis);
