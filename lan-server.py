#!/usr/bin/env python3
"""HTTPS static server for LAN previews.

WebGPU is only exposed in a secure context. http://192.168.x.x is not one,
so the homepage sketch never starts. HTTPS is.
"""

import http.server
import ssl
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BIND = "0.0.0.0"
PORT = 8000
CERT = ROOT / ".lan-certs" / "cert.pem"
KEY = ROOT / ".lan-certs" / "key.pem"


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)


def main():
    httpd = http.server.ThreadingHTTPServer((BIND, PORT), Handler)
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(CERT, KEY)
    httpd.socket = context.wrap_socket(httpd.socket, server_side=True)
    print(f"https://192.168.100.19:{PORT}/", flush=True)
    httpd.serve_forever()


if __name__ == "__main__":
    main()
