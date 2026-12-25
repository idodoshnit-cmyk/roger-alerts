#!/usr/bin/env python3
"""Play Grand Kifisia locally: python3 serve.py [port]  ->  open http://localhost:8000 in a browser.

gk3/index.html is page content only (no <!doctype>/<head>/<body>): the artifact host adds that skeleton
when the game is published. This server adds the same skeleton for "/" (exactly like tools/harness.js does)
and serves every other path straight from gk3/. three.js r147 is loaded from cdn.jsdelivr.net, so the
browser needs internet access (or run `bash tools/setup.sh` and use the headless harness, which serves it from npm/).
"""
import http.server, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(ROOT, 'gk3')
SKELETON = ('<!doctype html><html><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<style>[hidden]{display:none!important}</style></head><body>{body}</body></html>')


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=GAME, **k)

    def do_GET(self):
        path = self.path.split('?')[0].split('#')[0]
        if path in ('/', '/index.html'):
            with open(os.path.join(GAME, 'index.html'), encoding='utf-8') as f:
                body = SKELETON.replace('{body}', f.read()).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        return super().do_GET()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f'Grand Kifisia: http://localhost:{port}  (Ctrl+C to stop; add #debug to the URL for window.__gk)')
    http.server.ThreadingHTTPServer(('', port), Handler).serve_forever()
