// META: global=window,dedicatedworker
// User Timing 2.2.1 step 8 (the PerformanceMark constructor, which
// performance.mark() runs) and 2.1.3 step 9 (performance.measure()): the
// detail is StructuredDeserialize(StructuredSerialize(detail), the current
// realm) - forStorage false, so in a cross-origin isolated global a
// SharedArrayBuffer detail is a new SharedArrayBuffer over the same memory
// (HTML StructuredSerializeInternal step 14.1), as structuredClone() makes.
// Chrome 157, Firefox 161 and Safari 27 all clone it (Blink
// PerformanceMark::Create / PerformanceMeasure::Create with
// SerializeOptions() = kNotForStorage; Gecko nsContentUtils::StructuredClone;
// WebKit SerializationForStorage::No).

const makers = {
  'performance.mark()': detail => performance.mark('stateser1-mark', { detail }),
  'new PerformanceMark()': detail => new PerformanceMark('stateser1-constructed', { detail }),
  'performance.measure()': detail => performance.measure('stateser1-measure', { start: 0, detail }),
};

test(() => {
  assert_true(self.crossOriginIsolated);
}, 'the global is cross-origin isolated');

for (const [name, make] of Object.entries(makers)) {
  test(() => {
    const source = new SharedArrayBuffer(8);
    const view = new Int32Array(source);
    const detail = make({ buffer: source, view }).detail;
    assert_true(detail.buffer instanceof SharedArrayBuffer, 'a SharedArrayBuffer');
    assert_not_equals(detail.buffer, source, 'a new object');
    assert_equals(detail.view.buffer, detail.buffer, 'the graph keeps its identities');
    view[0] = 42;
    assert_equals(new Int32Array(detail.buffer)[0], 42, 'over the same memory');
    detail.view[1] = 7;
    assert_equals(view[1], 7, 'both ways');
  }, `${name}: a SharedArrayBuffer detail shares its memory`);

  test(() => {
    const memory = new WebAssembly.Memory({ shared: true, initial: 1, maximum: 1 });
    const detail = make(memory.buffer).detail;
    assert_true(detail instanceof SharedArrayBuffer);
    new Uint8Array(memory.buffer)[3] = 9;
    assert_equals(new Uint8Array(detail)[3], 9);
  }, `${name}: a shared WebAssembly.Memory's buffer detail shares its memory`);
}
