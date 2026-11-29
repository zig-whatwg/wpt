# Lane netnav2. A request answered with no byte at all - its connection
# closed - the first time its token is seen, and 200 after; `?count=1`
# returns how many requests the token has had. Every answer closes its
# connection, so each request goes on a fresh one. A CORS preflight is
# answered and not counted.
def main(request, response):
    token = request.GET.first(b"token")
    headers = [(b"Access-Control-Allow-Origin", b"*"), (b"Connection", b"close"), (b"Cache-Control", b"no-store")]
    response.close_connection = True
    if request.method == u"OPTIONS" and b"Access-Control-Request-Method" in request.headers:
        return 204, headers + [(b"Access-Control-Allow-Methods", b"PUT, DELETE, PATCH, OPTIONS"), (b"Access-Control-Max-Age", b"0")], b""
    with request.server.stash.lock:
        attempts = request.server.stash.take(token) or 0
        if request.GET.first(b"count", None):
            request.server.stash.put(token, attempts)
            return 200, headers + [(b"Content-Type", b"text/plain")], str(attempts)
        attempts += 1
        request.server.stash.put(token, attempts)
    if attempts == 1:
        # Nothing at all: wptserve writes no response of its own once the
        # handler has written (an empty write), and closes the connection.
        response.writer.write(b"")
        return
    return 200, headers + [(b"Content-Type", b"text/html")], b"<!doctype html><title>recovered</title>recovered"
