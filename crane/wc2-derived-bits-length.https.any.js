// META: title=deriveBits safe length vectors and [EnforceRange] length conversion
// META: script=/WebCryptoAPI/util/helpers.js
// META: script=/WebCryptoAPI/derive_bits_keys/derived_bits_length.js
// META: script=/WebCryptoAPI/derive_bits_keys/derived_bits_length_vectors.js
// META: script=/WebCryptoAPI/derive_bits_keys/derived_bits_length_testcases.js

// Exercise ordinary operation vectors here; the range cases follow, with HKDF
// only (upstream derived_bits_length.https.any.js runs them for every
// algorithm).
for (const name of Object.keys(testCases)) {
  testCases[name] = testCases[name].filter(p => !enforceRangeTestCases.includes(p));
}
define_tests();

// WebCrypto 14.2: deriveBits(algorithm, baseKey, optional [EnforceRange]
// unsigned long? length = null), since w3c/webcrypto#555 ("Add [EnforceRange]
// instead of truncating lengths", merged 2026-08-06): a NaN, infinite,
// negative or too large length is a TypeError before any derivation (WebIDL
// ConvertToInt with [EnforceRange]). Chrome 159 (Blink's subtle_crypto.idl
// declares it) and Firefox 162 enforce the range: the aligned stable wpt.fyi
// runs of wpt 9145fa2dc4 (2026-12-11; Chrome 5969252235083776, Firefox
// 6501703894171648) pass all 16 range subtests of
// derived_bits_length.https.any.html, while Safari 27.2 (4919831938465792)
// still converts modulo 2^32. Golden rule 2: the newer spec, which two of the
// three browsers ship. (This file asserted the old modulo conversion, which
// Chrome 157 and Safari kept, before the update.)
for (const length of [NaN, Infinity, -8, 2 ** 32 + 8]) {
  promise_test(async t => {
    const key = await crypto.subtle.importKey("raw", new Uint8Array([1]), "HKDF", false, ["deriveBits"]);
    const algorithm = {name: "HKDF", salt: new Uint8Array(), info: new Uint8Array(), hash: "SHA-256"};
    await promise_rejects_js(t, TypeError, crypto.subtle.deriveBits(algorithm, key, length));
  }, `deriveBits rejects a length of ${length} by [EnforceRange]`);
}
