/* =========================================================================
   교회 공간·비품 1.0 — store
   IndexedDB(기본) → localStorage(대체). 사진은 따로 보관해 저장이 느려지지 않게 함.
   초안(localStorage 'church_space_equipment_hub_v1')은 처음 열 때 옮기고 원본은 그대로 둠.
   ========================================================================= */
(function (root) {
  'use strict';
  var SP = root.SP;
  var DB_NAME = 'church-space', STORE = 'kv', PHOTOS = 'photos', KEY = 'db', LS = 'church-space.v1', LSP = 'church-space.photo.';
  var idb = null, mode = 'memory', timer = null, pending = null, listeners = [], cache = Object.create(null);

  function openIDB() {
    return new Promise(function (res) {
      if (!root.indexedDB) return res(null);
      var req; try { req = root.indexedDB.open(DB_NAME, 1); } catch (e) { return res(null); }
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); req.result.createObjectStore(PHOTOS); };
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
      var raw = val || parse(lsGet(LS)); if (raw) return { data: SP.normalize(raw), source: 'saved', mode: mode };
      var dr = null; try { dr = SP.Draft.convert(parse(lsGet(SP.Draft.KEY))); } catch (e) { dr = null; }
      if (dr && !dr.allSample) return { data: dr.db, source: 'draft', draft: dr, mode: mode };
      return { data: SP.emptyDB(), source: 'new', mode: mode };
    });
  }
  function writeNow(data) {
    data.updatedAt = SP.nowIso(); var json = JSON.stringify(data);
    var p = idb ? tx(STORE, 'readwrite', function (s) { s.put(JSON.parse(json), KEY); }) : new Promise(function (res, rej) { try { root.localStorage.setItem(LS, json); res(); } catch (e) { rej(e); } });
    return p.then(function () { emit('saved'); }, function (e) { emit('error', e); throw e; });
  }
  function save(data) {
    pending = data; if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; var d = pending; pending = null; writeNow(d).catch(function () {}); }, 300);
  }
  function flush(data) { if (timer) { clearTimeout(timer); timer = null; } pending = null; return writeNow(data || SP.App.db); }
  function on(fn) { listeners.push(fn); }
  function emit(kind, e) { listeners.forEach(function (fn) { try { fn(kind, e); } catch (x) {} }); }

  /* ---------------------------------------------------------------- 사진 {id: dataURL} */
  function putPhotos(map) {
    var ids = Object.keys(map).filter(function (id) { return SP.cleanId(id) && SP.Reports.isPhoto(map[id]); });
    if (!ids.length) return Promise.resolve();
    var p = idb ? tx(PHOTOS, 'readwrite', function (s) { ids.forEach(function (id) { s.put(map[id], id); }); }) : new Promise(function (res, rej) { try { ids.forEach(function (id) { root.localStorage.setItem(LSP + id, map[id]); }); res(); } catch (e) { rej(e); } });
    return p.then(function () { ids.forEach(function (id) { cache[id] = map[id]; }); });
  }
  function getPhotos(ids) {
    var out = {};
    return Promise.all(ids.map(function (id) {
      if (cache[id]) { out[id] = cache[id]; return null; }
      var p = idb ? tx(PHOTOS, 'readonly', function (s) { return s.get(id); }).catch(function () { return null; }) : Promise.resolve(lsGet(LSP + id));
      return p.then(function (v) { if (SP.Reports.isPhoto(v)) out[id] = v; });
    })).then(function () { return out; });
  }
  function photoIds(db) { var a = []; var add = function (p) { a.push(p.id); }; db.loans.forEach(function (l) { l.pics.forEach(add); l.backs.forEach(function (b) { b.pics.forEach(add); }); }); db.fixes.forEach(function (f) { f.pics.forEach(add); }); return a; }
  function allPhotos(db) { return getPhotos(photoIds(db)); }
  function photoKeys() { if (idb) return tx(PHOTOS, 'readonly', function (s) { return s.getAllKeys(); }); var a = [], s = ls(); if (s) for (var i = 0; i < s.length; i++) { var k = s.key(i); if (k && k.indexOf(LSP) === 0) a.push(k.slice(LSP.length)); } return Promise.resolve(a); }
  /* 어디에도 붙어 있지 않은 사진 정리. 되돌리기를 위해 지운 바로 뒤에는 하지 않음 */
  function cleanPhotos(db) {
    var keep = Object.create(null); photoIds(db).forEach(function (id) { keep[id] = true; });
    return photoKeys().then(function (ks) {
      var drop = (ks || []).filter(function (k) { return !keep[k]; }); drop.forEach(function (k) { delete cache[k]; }); if (!drop.length) return 0;
      if (!idb) { drop.forEach(function (k) { root.localStorage.removeItem(LSP + k); }); return drop.length; }
      return tx(PHOTOS, 'readwrite', function (s) { drop.forEach(function (k) { s.delete(k); }); }).then(function () { return drop.length; });
    }).catch(function () { return 0; });
  }

  function persist() { if (!(root.navigator && navigator.storage && navigator.storage.persist)) return Promise.resolve(null); return navigator.storage.persisted().then(function (p) { return p || navigator.storage.persist(); }).catch(function () { return null; }); }
  SP.Store = { load: load, save: save, flush: flush, hasPending: function () { return !!timer; }, on: on, persist: persist, mode: function () { return mode; }, putPhotos: putPhotos, getPhotos: getPhotos, allPhotos: allPhotos, cleanPhotos: cleanPhotos };
})(typeof window !== 'undefined' ? window : globalThis);
