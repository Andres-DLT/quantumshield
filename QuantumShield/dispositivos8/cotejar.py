from pathlib import Path
import hashlib,json,sys
def validar(data,control):
 if len(data)>1024 or len(control)!=4+16+1952+32 or control[:4]!=b'QSR1':return False
 def unique(items):
  if len(items)!=len(dict(items)):raise ValueError()
  return dict(items)
 try:r=json.loads(data,object_pairs_hook=unique)
 except ValueError:return False
 return r==dict(formato='QS-ENSAYO-8',referencia=hashlib.sha256(control).hexdigest(),archivos=4,bytes=1114173)
if __name__=='__main__':
 a,b=map(Path,sys.argv[1:])
 if a.stat().st_size>1024 or b.stat().st_size>4096 or not validar(a.read_bytes(),b.read_bytes()):sys.exit('No coincide')
 print('Coincide con el lote original. Registro declarativo sin firma.')
