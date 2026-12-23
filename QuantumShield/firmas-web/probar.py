from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,i in [(390,0),(1280,1)]:
  p=b.new_page(viewport={'width':w,'height':850})
  p.set_default_timeout(8000)
  net=[]
  p.on('request',lambda r:net.append(r.url) if r.url.startswith('http') else None)
  p.goto(Path('QuantumShield-Firmas.html').resolve().as_uri())
  p.select_option('#sample',index=i)
  p.click('#go')
  p.wait_for_selector('#save:enabled')
  assert '8 de 8' in p.inner_text('#status') and not net and p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  with p.expect_download() as d:p.click('#save')
  subprocess.run(['node','validar.mjs',str(d.value.path())],check=True)
  print(w,'OK')
 b.close()
