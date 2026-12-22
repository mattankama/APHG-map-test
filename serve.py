#!/usr/bin/env python3
"""Static dev server for the map quizzes.

Plain `python3 -m http.server` lets the browser cache data.js and app.js,
so edits to the quiz data appear not to take effect. This server sends
no-cache headers on every response.

Usage: python3 serve.py [port]   (default 5050)
"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("%s %s\n" % (self.address_string(), fmt % args))


class Server(ThreadingHTTPServer):
    # The default of 5 is fewer than the files the page asks for at once, and
    # connections past it are dropped: a script goes missing and no map loads.
    request_queue_size = 128


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5050
    print("Serving on http://localhost:%d  (Ctrl-C to stop)" % port)
    Server(("", port), NoCacheHandler).serve_forever()
