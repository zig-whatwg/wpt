# The style sheet of crane/af2-autofocus-candidate-gc.html, whose response the
# server holds until the page releases it: no clock decides whether a frame
# sees it still loading (zig-whatwg/crane#399; the method of
# flk2-gated-script.py).
#
#   ?key=<uuid>                  the style sheet: answered once ?action=release
#                                arrived for the same key
#   ?key=<uuid>&action=release   release it
#
# A sheet nobody releases is answered after 6 seconds, so the page fails by an
# assertion and not by its harness timeout.
import time


def main(request, response):
    key = request.GET.first(b"key")
    stash = request.server.stash
    if request.GET.first(b"action", b"") == b"release":
        stash.put(key, b"released")
        return [(b"Content-Type", b"text/plain"), (b"Cache-Control", b"no-store")], b"released"
    for _ in range(600):
        if stash.take(key) is not None:
            break
        time.sleep(0.01)
    return [(b"Content-Type", b"text/css"), (b"Cache-Control", b"no-store")], b"#held-candidate { outline-style: none; }"
