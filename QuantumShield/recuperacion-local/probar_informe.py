from informe_local import *
from playwright.sync_api import sync_playwright
import copy
sample=json.loads((HERE/'informe.json').read_text(encoding='utf8'))
validar(sample)
for k,v in [('archivos',1),('bytes',0),('procesosSeparados',False),('limpieza',False),('estado','fallo'),('controles',[])]:
    bad=copy.deepcopy(sample);bad[k]=v
    try: validar(bad)
    except ValueError:continue
    raise AssertionError('No se detectó inconsistencia en '+k)
generar()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge')
    for w in [390,1280]:
        p=b.new_page(viewport={'width':w,'height':880})
        p.set_default_timeout(4000)
        requests=[]
        p.on('request',lambda r:requests.append(r.url) if r.url.startswith('http') else None)
        p.goto((OUT/'QuantumShield-Recuperacion.html').as_uri())
        assert p.locator('tbody tr').count()==4 and p.locator('li').count()==6
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth') and not requests
        assert '1,166 s' in p.inner_text('main')
        print('OK',w,'px, sin solicitudes HTTP')
        p.close()
    b.close()
