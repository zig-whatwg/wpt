# Lane netnav2. A 401 with a Basic challenge for a request with no
# Authorization, counted per token; `?count=1` returns the count.
def main(request, response):
    token = request.GET.first(b"token")
    with request.server.stash.lock:
        hits = request.server.stash.take(token) or 0
        if request.GET.first(b"count", None):
            request.server.stash.put(token, hits)
            return 200, [(b"Content-Type", b"text/plain"), (b"Cache-Control", b"no-store")], str(hits)
        hits += 1
        request.server.stash.put(token, hits)
    if b"Authorization" in request.headers:
        return 200, [(b"Content-Type", b"text/html"), (b"Cache-Control", b"no-store")], b"<!doctype html><title>authed</title>"
    return 401, [(b"WWW-Authenticate", b'Basic realm="netnav2"'), (b"Content-Type", b"text/html"), (b"Cache-Control", b"no-store")], b"<!doctype html><title>401</title>unauthorized"
