import http.server,os
os.chdir(os.path.join(os.path.dirname(__file__),'public'))
http.server.ThreadingHTTPServer(('127.0.0.1',8765),http.server.SimpleHTTPRequestHandler).serve_forever()

