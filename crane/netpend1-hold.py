import time

# A request that the server holds before it answers, counted as it arrives
# (lane netpend1, GitHub #119). `?token=<uuid>&hold=<s>` counts the arrival
# under the token and waits `hold` seconds before an empty 200;
# `?token=<uuid>&count=1` answers how many have arrived so far. The stash is
# the server's, shared by its HTTP/1.1 and HTTP/2 listeners, so a page can
# count from one origin what reached another.


def main(request, response):
    token = request.GET.first(b"token").decode("ascii")
    headers = [(b"Content-Type", b"text/plain"), (b"Cache-Control", b"no-store")]
    with request.server.stash.lock:
        arrived = request.server.stash.take(token) or 0
        if b"count" not in request.GET:
            arrived += 1
        request.server.stash.put(token, arrived)
    if b"count" in request.GET:
        return headers, str(arrived).encode("ascii")
    time.sleep(float(request.GET.first(b"hold", b"15")))
    return headers, b""
