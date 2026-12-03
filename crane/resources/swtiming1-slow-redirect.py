import time


# For crane/swtiming1-sw-fetch-timing.https.html: a 302 to `location`, sent
# `delay` ms (default 1000) after the request came.
def main(request, response):
    time.sleep(float(request.GET.first(b"delay", b"1000")) / 1000)
    return 302, [(b"Location", request.GET.first(b"location")), (b"Cache-Control", b"no-store")], b""
