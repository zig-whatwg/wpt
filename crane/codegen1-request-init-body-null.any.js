// META: global=window,dedicatedworker
// META: title=RequestInit {body: null} is a non-empty init
//
// WebIDL 3.2.18: a dictionary member whose JavaScript value is not undefined
// is present - `{ body: null }` has `body`, null. Fetch's Request
// constructor step 13, "If init is not empty", then resets the request's
// referrer to "client" (step 13.5), which the referrer getter answers as
// "about:client". Chrome 157/158, Firefox 161 and Safari 27.0.1 all do
// (lane codegen1 probe, tmp/probes/codegen1/out). {body: undefined} is
// absent: init stays empty and the referrer is kept.

test(() => {
  const base = new Request("/codegen1", { referrer: new URL("/codegen1-ref", location.href).href });
  assert_equals(new Request(base).referrer, base.referrer, "no init");
  assert_equals(new Request(base, {}).referrer, base.referrer, "{}");
  assert_equals(new Request(base, { body: undefined }).referrer, base.referrer, "{body: undefined}");
  assert_equals(new Request(base, { body: null }).referrer, "about:client", "{body: null}");
}, "RequestInit's body present and null makes init non-empty");

test(() => {
  // A present null body is no body: a GET with it does not throw (step 34).
  new Request("/codegen1", { method: "GET", body: null });
  new Request("/codegen1", { method: "HEAD", body: null });
}, "A GET or HEAD Request with body null does not throw");
