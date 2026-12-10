// HTML's event handler attribute change steps, step 5.1: the CSP check runs
// when the attribute is set. Chrome 157 and Firefox 161 report it there
// (headless probe, 2026-12-10: one script-src-attr violation at setAttribute,
// none more at click); upstream targeting-for-inline-handler-on-disconnected-
// element.html wants the setAttribute line and passes in Chrome 160 and
// Firefox 162, fails in Safari 27.2 (wpt.fyi aligned stable, 2026-12-10).
// Golden rule 2: the spec and the majority agree.
promise_test(async t => {
  const element = document.createElement('div');
  document.documentElement.appendChild(element);
  t.add_cleanup(() => element.remove());
  const events = [];
  element.addEventListener('securitypolicyviolation', event => events.push(event));
  element.setAttribute('onclick', 'void(0)');
  await new Promise(resolve => t.step_timeout(resolve, 0));
  assert_equals(events.length, 1, 'installation CSP-checks the handler');
  const event = events[0];
  assert_equals(event.blockedURI, 'inline');
  assert_equals(event.effectiveDirective, 'script-src-attr');
  assert_equals(event.target, element);
  assert_equals(event.sample, 'void(0)');
  assert_equals(event.sourceFile, new URL('cn-inline-handler-set-location.js', location.href).href);
  assert_equals(event.lineNumber, 14, 'the setAttribute line');
  element.click();
  await new Promise(resolve => t.step_timeout(resolve, 0));
  assert_equals(events.length, 1, 'a blocked handler is not checked again when the event fires');
}, 'An inline handler is CSP-checked and reported when it is installed');
