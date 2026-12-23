/* =========================================================================
   교회 재정 1.0 — security
   PIN: PBKDF2-SHA256(150,000회) 해시만 저장 → 화면 잠금(기기 분실·옆 사람 대비).
   백업 암호화: 비밀번호 → PBKDF2 → AES-GCM 256. 비밀번호를 잊으면 복구할 수 없습니다.
   ========================================================================= */
(function (root) {
  'use strict';
  var FN = root.FN;
  var subtle = root.crypto && root.crypto.subtle;
  var enc = new TextEncoder(), dec = new TextDecoder();

  function b64(buf) { var s = [], a = new Uint8Array(buf); /* 사진이 든 큰 백업도 되게 나눠서 */ for (var i = 0; i < a.length; i += 8190) s.push(btoa(String.fromCharCode.apply(null, a.subarray(i, i + 8190)))); return s.join(''); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function rand(n) { var a = new Uint8Array(n); root.crypto.getRandomValues(a); return a; }

  function available() { return !!subtle; }

  function pbkdf2Bits(pass, salt, iter) {
    return subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits', 'deriveKey'])
      .then(function (k) { return subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, k, 256); });
  }
  function hashPin(pin, saltB64) {
    var salt = saltB64 ? unb64(saltB64) : rand(16);
    return pbkdf2Bits(String(pin), salt, 150000).then(function (bits) { return { hash: b64(bits), salt: b64(salt) }; });
  }
  function verifyPin(pin, lock) {
    if (!lock || !lock.hash) return Promise.resolve(false);
    return hashPin(pin, lock.salt).then(function (r) { return r.hash === lock.hash; });
  }

  function aesKey(pass, salt) {
    return subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 250000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function encryptJSON(obj, pass) {
    var salt = rand(16), iv = rand(12);
    return aesKey(pass, salt).then(function (key) {
      return subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(JSON.stringify(obj)));
    }).then(function (ct) {
      return { format: 'church-finance-encrypted', v: 1, app: 'church-finance', createdAt: FN.now().toISOString(), kdf: 'PBKDF2-SHA256-250000', salt: b64(salt), iv: b64(iv), data: b64(ct) };
    });
  }
  function isEncrypted(o) { return !!(o && o.format === 'church-finance-encrypted' && o.data); }
  function decryptJSON(env, pass) {
    return aesKey(pass, unb64(env.salt)).then(function (key) {
      return subtle.decrypt({ name: 'AES-GCM', iv: unb64(env.iv) }, key, unb64(env.data));
    }).then(function (pt) { return JSON.parse(dec.decode(pt)); });
  }

  FN.Security = { available: available, hashPin: hashPin, verifyPin: verifyPin, encryptJSON: encryptJSON, decryptJSON: decryptJSON, isEncrypted: isEncrypted };
})(typeof window !== 'undefined' ? window : globalThis);
