import sqlite3,json,os
from http.server import BaseHTTPRequestHandler,HTTPServer
from pathlib import Path
os.chdir(Path(__file__).parent)
host='127.0.0.1:8765'
db=sqlite3.connect('fitme.sqlite')
db.execute('create table if not exists journal (id integer primary key, revision integer, data text)')
db.execute('insert or ignore into journal values(1,0,?)',(Path('seed.json').read_text(),))
db.commit()
class App(BaseHTTPRequestHandler):
 def reply(self,data,mime='application/json'):
  self.send_response(200)
  self.send_header('Content-Type',mime+'; charset=utf-8')
  self.send_header('Cache-Control','no-store')
  self.send_header('X-Frame-Options','DENY')
  self.end_headers()
  self.wfile.write(data.encode())
 def do_GET(self):
  if self.headers.get('Host')!=host:return self.send_error(403)
  if self.path=='/':return self.reply(Path('fitme.html').read_text(),'text/html')
  if self.path!='/data':return self.send_error(404)
  rev,data=db.execute('select revision,data from journal').fetchone()
  self.reply(json.dumps([rev,json.loads(data)]))
 def do_PUT(self):
  if self.path!='/data' or self.headers.get('Host')!=host or self.headers.get('Origin')!='http://'+host or self.headers.get('Content-Type')!='application/json':return self.send_error(403)
  n=int(self.headers.get('Content-Length',0))
  if not 0<n<10000000:return self.send_error(413)
  rev,data=json.loads(self.rfile.read(n))
  with db:
   if not db.execute('update journal set revision=revision+1,data=? where revision=?',(json.dumps(data),rev)).rowcount:return self.send_error(409)
  self.reply(str(rev+1))
print('open http://'+host,flush=True)
HTTPServer(('127.0.0.1',8765),App).serve_forever()
