from pathlib import Path
import os
os.chdir(Path(__file__).parent)
def read(p):return Path(p).read_text()
html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>fitme · nutrition</title><style>'+read('style.css')+'</style><main id="app"></main>'
for p in ['react','react-dom','htm']:
 html+='<script>/*'+read('vendor/'+p+'.LICENSE')+'*/\n'+read('vendor/'+p+'.js')+'</script>'
Path('fitme.html').write_text(html+'<script id="seed" type="application/json">'+read('seed.json').replace('<',r'\u003c')+'</script><script>'+read('app.js')+'</script>')
