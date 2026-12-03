// META: global=window,dedicatedworker
// User Timing 2.2.1 step 8 and 2.1.3 step 9: StructuredSerialize (forStorage
// false), so a WebAssembly.Module detail clones (WebAssembly Web API 3: its
// serialization steps throw only for storage) into a new Module of the same
// agent cluster - no cross-origin isolation needed. Chrome 157, Firefox 161
// and Safari 27 all clone it (lane stateser1 probe, 2026-12-03);
// history.replaceState() (StructuredSerializeForStorage) still throws, the
// control. Shared memory still needs cross-origin isolation, in all three.

const MODULE_BYTES = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
const makers = {
  'performance.mark()': detail => performance.mark('stateser1-mark', { detail }),
  'new PerformanceMark()': detail => new PerformanceMark('stateser1-constructed', { detail }),
  'performance.measure()': detail => performance.measure('stateser1-measure', { start: 0, detail }),
};

for (const [name, make] of Object.entries(makers)) {
  test(() => {
    const module = new WebAssembly.Module(MODULE_BYTES);
    const detail = make({ module }).detail;
    assert_true(detail.module instanceof WebAssembly.Module, 'a WebAssembly.Module');
    assert_not_equals(detail.module, module, 'a new object');
    assert_array_equals(WebAssembly.Module.exports(detail.module), []);
  }, `${name}: a WebAssembly.Module detail is cloned`);
}

for (const [name, make] of Object.entries(makers)) {
  test(() => {
    assert_false(self.crossOriginIsolated);
    const memory = new WebAssembly.Memory({ shared: true, initial: 1, maximum: 1 });
    assert_throws_dom('DataCloneError', () => make(memory.buffer));
  }, `${name}: shared memory is not serialized without cross-origin isolation (HTML StructuredSerializeInternal 14.1.1; all three browsers)`);
}

if (self.GLOBAL.isWindow()) {
  test(() => {
    assert_throws_dom('DataCloneError', () => history.replaceState(new WebAssembly.Module(MODULE_BYTES), ''));
  }, 'control: history.replaceState() serializes for storage and throws');
}
