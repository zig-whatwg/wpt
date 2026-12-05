// Lane exposure1: which of this global's listed names it has a property for.
importScripts('exposure1-interface-objects-list.js');
function exposure1Report() {
  const kind = self.ServiceWorkerGlobalScope && self instanceof ServiceWorkerGlobalScope ? 'service'
    : self.SharedWorkerGlobalScope && self instanceof SharedWorkerGlobalScope ? 'shared' : 'dedicated';
  const own = new Set(Object.getOwnPropertyNames(self));
  return {
    kind,
    present: exposure1Hidden[kind].filter((n) => own.has(n) || n in self),
    missing: exposure1Kept[kind].filter((n) => typeof self[n] !== 'function'),
  };
}
if (self.ServiceWorkerGlobalScope && self instanceof ServiceWorkerGlobalScope) {
  self.addEventListener('message', (event) => event.source.postMessage(exposure1Report()));
} else if (self.SharedWorkerGlobalScope && self instanceof SharedWorkerGlobalScope) {
  self.addEventListener('connect', (event) => event.ports[0].postMessage(exposure1Report()));
} else {
  postMessage(exposure1Report());
}
