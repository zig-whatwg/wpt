// META: title=A fetch() a pagehide listener starts as its page enters the back/forward cache reaches the server, and settles with its response once the page is shown again
// META: script=/common/dispatcher/dispatcher.js
// META: script=/common/utils.js
// META: script=/html/browsers/browsing-the-web/remote-context-helper/resources/remote-context-helper.js
// META: script=/html/browsers/browsing-the-web/back-forward-cache/resources/rc-helper.js

// Lane flakes5 (queue 121). html/browsers/browsing-the-web/back-forward-cache/
// pagehide-event-handler-microtasks.window.js passes only when the POST its
// page's pagehide listener starts (WPT's dispatcher, sending the remote
// context's result) reaches the server while the page goes into the
// back/forward cache: Chrome 158 and Firefox 161 send it (PASS 8/8 on wpt.fyi,
// stable runs to 2026-12-02), Safari 27.2 cancels it before it leaves
// (TIMEOUT 8/8). HTML destroys - and so aborts the fetches of - only an
// unsalvageable document ("unload a document" step 20, "destroy a document"
// step 2); a kept page's fetch goes on, and its response task runs once the
// document is fully active again. Chrome's frozen loaders buffer what arrives
// meanwhile (blink ResourceLoader::SetDefersLoading,
// LoaderFreezeMode::kBufferIncoming). This file checks both halves
// deterministically: the server gets the request, and the page, shown again,
// has its response.
'use strict';

promise_test(async t => {
  const helper = new RemoteContextHelper();
  const rc1 = await helper.addWindow(/*config=*/ null, /*options=*/ {features: 'noopener'});
  const key = token();
  await rc1.executeScript(key => {
    window.outcome = 'pending';
    addEventListener('pagehide', () => {
      Promise.resolve().then(() => {
        fetch(`/common/dispatcher/dispatcher.py?uuid=${key}`, {method: 'POST', body: 'sent-in-pagehide'})
            .then(r => r.text())
            .then(text => { window.outcome = 'ok:' + text; }, e => { window.outcome = e.name; });
      });
    });
  }, [key]);
  await prepareForBFCache(rc1);
  const rc2 = await rc1.navigateToNew();

  // The request reached the server while the page was cached.
  assert_equals(await receive(key), 'sent-in-pagehide', 'the POST the pagehide listener started reached the server');

  await rc2.historyBack();
  await assertImplementsBFCacheOptional(rc1);
  // Shown again, the fetch settles with the response that waited for it
  // (the dispatcher answers a POST with "done").
  const outcome = await rc1.executeScript(() => new Promise(resolve => {
    const check = () => window.outcome === 'pending' ? setTimeout(check, 10) : resolve(window.outcome);
    check();
  }));
  assert_equals(outcome, 'ok:done', 'the page has the fetch response once it is shown again');
}, 'a fetch() started by a pagehide listener of a page the back/forward cache keeps goes on');
