// For crane/swtiming1-sw-fetch-timing.https.html. A request's "swtiming1"
// query parameter says what the fetch handler does with it:
//   fetch-delayed - respondWith() a fetch() of the same URL, made 200 ms later
//   generated     - respondWith() a constructed Response, 200 ms later
//   anything else - nothing: the network answers it (a fallback)
const delay = 200;
self.addEventListener('fetch', (event) => {
  const mode = new URL(event.request.url).searchParams.get('swtiming1');
  if (mode === 'fetch-delayed') {
    event.respondWith(new Promise((resolve) => setTimeout(resolve, delay))
      .then(() => fetch(event.request.url)));
  } else if (mode === 'generated') {
    event.respondWith(new Promise((resolve) => setTimeout(() => resolve(
      new Response('generated', { headers: { 'content-type': 'text/plain' } })), delay)));
  }
});
