// META: global=window,dedicatedworker
// META: title=WebIDL default toJSON steps read each attribute through its getter
//
// WebIDL 3.7.7.1.1 (the default toJSON steps): for each interface on the
// inheritance stack that declares a [Default] toJSON, every EXPOSED regular
// attribute of a JSON type is read by running its getter steps on this, and
// the values become data properties of a new ordinary object, in order.
// Lane codegen1 (ruling codegen1-1): Crane's binding runs these steps over
// the list codegen writes (WebKit's and Gecko's model); no impl writes a
// toJSON of its own.

test(() => {
  // The default color space: every attribute null (WebCodecs' constructor
  // leaves each internal slot null when its init member is absent).
  const space = new VideoColorSpace();
  const json = space.toJSON();
  assert_equals(Object.getPrototypeOf(json), Object.prototype, "an ordinary object");
  assert_array_equals(Object.keys(json), ["primaries", "transfer", "matrix", "fullRange"]);
  for (const key of Object.keys(json))
    assert_equals(json[key], null, `${key}: a null attribute is a property whose value is null`);
}, "VideoColorSpace.toJSON() collects its attributes, nulls included");

test(() => {
  const json = performance.toJSON();
  assert_equals(json.timeOrigin, performance.timeOrigin);
  if (self.GLOBAL.isWindow()) {
    // A PerformanceTiming is a JSON type (it declares a toJSON): the value
    // is the object the getter returns, the [SameObject] one.
    assert_equals(json.timing, performance.timing);
    assert_equals(json.navigation, performance.navigation);
  } else {
    // [Exposed=Window] members are not exposed in a worker, so the default
    // toJSON steps do not collect them.
    assert_false("timing" in json, "timing");
    assert_false("navigation" in json, "navigation");
    assert_false("interactionCount" in json, "interactionCount");
  }
}, "Performance.toJSON() collects only the attributes exposed in this global");

test(() => {
  const mark = performance.mark("codegen1", { detail: { a: 1 } });
  const json = mark.toJSON();
  // PerformanceMark declares no toJSON: PerformanceEntry's default toJSON
  // steps run for interface PerformanceEntry, which has no `detail`.
  assert_false("detail" in json);
  assert_equals(json.name, "codegen1");
  assert_equals(json.entryType, "mark");
  assert_equals(json.startTime, mark.startTime);
  assert_equals(json.duration, 0);
}, "PerformanceMark.toJSON() is PerformanceEntry's: no detail");

test(() => {
  const rect = new DOMRectReadOnly(1, 2, 3, 4);
  assert_array_equals(Object.keys(rect.toJSON()), ["x", "y", "width", "height", "top", "right", "bottom", "left"]);
  const quad = new DOMQuad({ x: 1, y: 2 });
  const json = quad.toJSON();
  assert_equals(json.p1, quad.p1, "an interface-typed attribute's value is the object");
}, "DOMRectReadOnly and DOMQuad toJSON keep their order and objects");
