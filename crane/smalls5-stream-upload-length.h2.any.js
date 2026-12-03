// META: global=window,worker
// META: title=A stream upload carries no Content-Length on HTTP/2

// Lane smalls5 (GH #23 c, ruling smalls5-3). A body made from a
// ReadableStream has a null length, so HTTP-network-or-cache fetch steps
// 8.5-8.9 append no Content-Length, and HTTP-network fetch step 8.3 sends it
// only on HTTP/2, where its DATA frames end it. Chrome, the one browser that
// ships request streams, sends neither Content-Length nor Transfer-Encoding
// there: HttpNetworkTransaction::BuildRequestHeaders marks a chunked upload
// stream `Transfer-Encoding: chunked` (not a length), and
// CreateSpdyHeadersFromHttpRequest drops transfer-encoding from an HTTP/2
// request (Chromium net/http/http_network_transaction.cc,
// net/spdy/spdy_http_utils.cc). Crane's HTTP client added a length of its own.

function streamOf(text) {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text));
      controller.close();
    }
  });
}

const inspect = '/fetch/api/resources/inspect-headers.py?headers=content-length|transfer-encoding';

promise_test(async () => {
  const response = await fetch(inspect, {method: 'POST', body: streamOf('smalls5'), duplex: 'half'});
  assert_equals(response.status, 200);
  assert_equals(response.headers.get('x-request-content-length'), null, 'no Content-Length');
  assert_equals(response.headers.get('x-request-transfer-encoding'), null, 'no Transfer-Encoding');
}, 'A ReadableStream body goes out on HTTP/2 with no Content-Length');

promise_test(async () => {
  // A ReadableStream object is a stream whatever made it: "extract a body"
  // gives blob.stream()'s body a null length too.
  const response = await fetch(inspect, {method: 'POST', body: new Blob(['smalls5']).stream(), duplex: 'half'});
  assert_equals(response.status, 200);
  assert_equals(response.headers.get('x-request-content-length'), null, 'no Content-Length');
}, 'A Blob\'s stream as the body goes out with no Content-Length');

promise_test(async () => {
  // A Blob itself has a size: "extract a body" gives the body its length.
  const response = await fetch(inspect, {method: 'POST', body: new Blob(['smalls5'])});
  assert_equals(response.status, 200);
  assert_equals(response.headers.get('x-request-content-length'), '7', 'the Blob\'s size');
}, 'A Blob body keeps its Content-Length');

promise_test(async () => {
  const response = await fetch(inspect, {method: 'POST', body: 'smalls5'});
  assert_equals(response.status, 200);
  assert_equals(response.headers.get('x-request-content-length'), '7', 'the body\'s length');
}, 'A byte body keeps its Content-Length');
