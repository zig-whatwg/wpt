// META: global=window,dedicatedworker
// META: title=ByteString: U+0080..U+00FF are one byte each, in and out
//
// WebIDL 3.2.11: converting a string to ByteString keeps each code unit
// (none above 0xFF) as one byte, and a ByteString becomes a string of one
// code unit per byte. A value of 400 U+00FF code units is 400 bytes 0xFF,
// and reads back as 400 code units - never its 800 UTF-8 bytes. Every way a
// header value reaches a header list is checked: the HeadersInit record and
// sequence, append() and set(), RequestInit and ResponseInit headers, the
// pair iterator, and the network (each byte on the wire is the code unit's
// value, and a response byte 0xFF reads back as U+00FF).

"use strict";

const long = "\u00FF".repeat(400);
const mixed = "\u0080\u00E9\u00FF".repeat(100);

function check(headers, name, value) {
  const got = headers.get(name);
  assert_equals(got.length, value.length, "length");
  assert_equals(got, value);
}

test(() => {
  check(new Headers({ "x-b": long }), "x-b", long);
  check(new Headers({ "x-b": mixed }), "x-b", mixed);
  check(new Headers({ "x-b": "\u00FF" }), "x-b", "\u00FF");
}, "HeadersInit record: U+0080..U+00FF values are one byte each");

test(() => {
  check(new Headers([["x-b", long]]), "x-b", long);
  check(new Headers([["x-b", mixed]]), "x-b", mixed);
}, "HeadersInit sequence: U+0080..U+00FF values are one byte each");

test(() => {
  const headers = new Headers();
  headers.append("x-b", long);
  check(headers, "x-b", long);
  headers.set("x-c", mixed);
  check(headers, "x-c", mixed);
}, "append() and set(): U+0080..U+00FF values are one byte each");

test(() => {
  const headers = new Headers({ "x-b": long });
  const entries = [...headers];
  assert_equals(entries.length, 1);
  assert_equals(entries[0][1].length, 400);
  assert_equals(entries[0][1], long);
}, "the pair iterator reads one code unit per byte");

test(() => {
  check(new Request("/", { headers: { "x-b": long } }).headers, "x-b", long);
  check(new Response(null, { headers: { "x-b": long } }).headers, "x-b", long);
  check(new Response(null, { headers: [["x-b", mixed]] }).headers, "x-b", mixed);
}, "RequestInit and ResponseInit headers: one byte per code unit");

test(() => {
  assert_throws_js(TypeError, () => new Headers({ "x-b": "\u00FF\u0100" }));
  assert_throws_js(TypeError, () => new Headers([["x-b", "\u0100"]]));
  assert_throws_js(TypeError, () => new Headers({ "x-\u0100": "1" }));
  assert_throws_js(TypeError, () => new Headers().append("x-b", long + "\u0100"));
}, "a code unit above 0xFF is a TypeError");

promise_test(async () => {
  const url = "../fetch/api/resources/inspect-headers.py?headers=x-b|x-c";
  const response = await fetch(url, { headers: { "x-b": long, "x-c": mixed } });
  check(response.headers, "x-request-x-b", long);
  check(response.headers, "x-request-x-c", mixed);
}, "fetch(): each value goes on the wire as one byte per code unit and comes back the same");

if (self.XMLHttpRequest && !self.GLOBAL.isWorker()) {
  async_test(t => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", "../fetch/api/resources/inspect-headers.py?headers=x-b");
    xhr.setRequestHeader("x-b", long);
    xhr.onload = t.step_func_done(() => {
      const got = xhr.getResponseHeader("x-request-x-b");
      assert_equals(got.length, 400, "length");
      assert_equals(got, long);
      assert_true(xhr.getAllResponseHeaders().includes("x-request-x-b: " + long + "\r\n"));
    });
    xhr.onerror = t.unreached_func("XHR should not fail");
    xhr.send();
  }, "XMLHttpRequest: setRequestHeader() and getResponseHeader() keep one byte per code unit");
}
