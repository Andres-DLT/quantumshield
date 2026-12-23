"""Dos contextos Edge aislados sin acceso al lote real. Desechar todo al finalizar."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import subprocess,json,tempfile,base64
src=Path(__file__).resolve().parents[1]/'QuantumShield/enlace14/fixture.mjs'
d=json.loads(subprocess.check_output(['node',str(src)],timeout=75))
def send(page,name,b,ext):
 page.locator('#'+name).set_input_files(dict(name='temp.'+ext,buffer=b,mimeType='application/octet-stream'))
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 f=Path(tmp)/'simulacion.html'
 f.write_text(d['html'],encoding='utf8',newline='\n')
 b=pw.chromium.launch(channel='msedge')
 def fresh():
  c=b.new_context(offline=True);p=c.new_page();p.set_default_timeout(30000);p.goto(f.as_uri())
  return p
 p=fresh()
 p.select_option('#mode','mac')
 send(p,'packet',base64.b64decode(d['packet']),'qst')
 send(p,'ref',base64.b64decode(d['ref']),'qsr')
 for key,r in zip(['small','medium','large','latest','f13'],d['reports']):
  send(p,key,json.dumps(r).encode(),'json')
 p.fill('#pass',d.pop('password'))
 p.click('#go')
 expect(p.locator('#state')).to_contain_text('4 de 4',timeout=50000)
 expect(p.locator('#pass')).to_have_value('')
 dest=Path(tmp)/'restaurados';dest.mkdir()
 copies=[]
 for i in range(4):
  with p.expect_download() as evt:p.locator(f'[data-sample="{i}"]').click()
  fileout=dest/evt.value.suggested_filename
  evt.value.save_as(fileout)
  copies.append(fileout)
 assert [v.stat().st_size for v in copies]==[0,61,65536,1048576]
 p.locator('#readback').set_input_files(copies[:3]);p.click('#finish')
 expect(p.locator('#state')).to_contain_text('No se generó')
 p.locator('#readback').set_input_files(copies[::-1]);p.click('#finish')
 expect(p.locator('#state')).to_contain_text('Relectura correcta')
 pin=p.inner_text('#pinOut')
 with p.expect_download() as event:p.click('#send')
 data=event.value.path().read_bytes()
 p.context.close()
 q=fresh()
 send(q,'ref',base64.b64decode(d['ref']),'qsr')
 send(q,'receipt',data,'qs14')
 q.fill('#pin',pin)
 q.click('#go');expect(q.locator('#state')).to_contain_text('No se pudo')
 q.check('#confirmed');q.click('#go');expect(q.locator('#state')).to_contain_text('Dos firmas válidas')
 send(q,'receipt',data[:-1]+bytes([data[-1]^1]),'qs14')
 q.click('#go');expect(q.locator('#state')).to_contain_text('No se pudo')
 q.context.close();b.close()
 print('SIMULACIÓN Windows en dos contextos Edge sin red · 4/4 descargadas y releídas, 2 firmas, rechazo sin confirmar y al modificar un byte · OK')
