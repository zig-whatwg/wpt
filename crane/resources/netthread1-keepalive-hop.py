# Lane netthread1 ([ruling netthread1-8], GitHub #32): a keepalive request's hops, recorded where the page can
# read them. op=hop records "hop" under `key` at once, then answers a 302 to `location` after `delay` ms;
# op=put records "target" under `key`; op=take returns what is recorded under `key` (and forgets it), or "".
# Keys are UUIDs (wptserve's stash requires them).
import time


def main(request, response):
    op = request.GET.first(b"op")
    key = request.GET.first(b"key")
    headers = [(b"Content-Type", b"text/plain"), (b"Cache-Control", b"no-store")]
    if op == b"take":
        value = request.server.stash.take(key)
        return 200, headers, value if value else b""
    if op == b"put":
        request.server.stash.put(key, b"target")
        return 200, headers, b"ok"
    if op == b"hop":
        request.server.stash.put(key, b"hop")
        time.sleep(float(request.GET.first(b"delay", b"0")) / 1000.0)
        headers.append((b"Location", request.GET.first(b"location")))
        return 302, headers, b""
    return 400, headers, b"unknown op"
