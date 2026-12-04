# Where the WPT runner's time went

The pages of this investigation were not conformance tests. They were the
measurement chain that found why `encoding/` took 6,284 shard-seconds for
774,980 subtests — 8.11ms each. The findings and the lessons are kept here so
nobody has to walk the dead ends a second time; the pages that only timed
something were removed on 2026-12-03 (lane perfmove1, GitHub #27) and are in
this repository's history. Only `href-cost.html` remains, holding its
functional checks.

A cost measurement is no longer a Crane WPT page's message: it is a perf_bench
workload (Crane's docs/performance.md), measured in alternating launches
against the 3% bar. The operations this chain timed are the rows
`url.anchor-href-set`, `url.anchor-search-get` and `dom.create-element`.
The journal record of a WPT run still carries a file's phase split:
`nav_ms` (context + harness install), `load_ms` (fetch + parse + synchronous
scripts), `duration_ms` (poll wait for completion), `wall_ms` (total).

## The answer

**testharness.js's human-facing reporting, which nothing in a headless runner
reads.** `setup({ output: false })`, injected by `loadTestHarness`, turns off
both the completion-time results table and the per-assertion stack capture in
`expose_assert`. The two most expensive files in the corpus went 182.9s → 7.9s
and 183.5s → 3.4s, with identical statuses and subtest counts.

## The chain, in order (the pages are in history)

| Page | Question | Finding |
|---|---|---|
| `subtest-cost.html` | What does one encoding subtest do? | Breaks the body down by operation |
| `href-cost.html` | Is it `a.href`? | Isolates a single set |
| `throw-cost.html` | Is it the NotImplemented throw? | ~75us per V8 boundary crossing — the constant everything else is measured against |
| `harness-cost.html` | Is it subtest registration? | ~400us each, well short of 8.11ms |
| `harness-scaling.html` | Is the harness O(n²)? | **No.** Refuted |
| `encoder-loop-cost.html` | Is it the shared 27,985-iteration setup loop? | **No.** The full encoder is 4.0us/op ≈ 0.1s total. Refuted |
| `scale-1k.html` / `scale-10k.html` | Two points, identical but for subtest count | **Yes.** 2.163 ms/subtest in the wait phase vs 0.069 to run one |

## Two mistakes worth not repeating

**Wall-time parity bounds the difference, not the shared parts.**
`iso2022jp-encode-form-errors-han.html` (21,269 subtests NOTRUN) and its
`-href` sibling (21,269 that ran) cost the same 183s. That correctly says the
subtests are cheap. It was then read as "therefore the shared setup loop is the
cost" — but a third thing fit both observations better: completion-time work
proportional to subtest *count*, which both files had 21,269 of.

**A fixture that times out measures the timeout.** An early version of
`encoder-loop-cost.html` created 2,000 `async_test`s and never resolved them,
so the page ran to the harness timeout and its wall clock was that timeout.
It briefly produced a confident "6.9ms per subtest" that meant nothing. A
measuring page must complete on its own; `scale-1k`/`scale-10k` were built that
way deliberately, which is what made the two-point subtraction valid.

## A different investigation: memory, not time

`gc-rss.html` is in this directory but is not part of the chain above. It is a
workload rather than a measurement — 10,000 `createElement` + discard cycles on
the DOM's hottest path — and it asserts only that the loop completed, because
testharness has no memory API. Point a tool at it to get a number:

```
leaks --atExit -- ./zig-out/bin/wpt_runner crane/gc-rss.html
zig build gc-bench -- 300000 25000 --gc --c-alloc
```

It came out of Phase 6, whose exit criterion was "RSS flat across 10,000
createElement + discard cycles". The three per-element handle leaks fixed there
— `GetCurrentContext` twice per element, `GetArgument` once, and the `[Global]`
getter path — all lived on this exact path, so it also serves as a crash and
leak canary under the plain runner.
