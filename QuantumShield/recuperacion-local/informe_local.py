"""Informe de una ejecución cerrada, sin acceso a material criptográfico."""
import datetime as dt
import json,math
from pathlib import Path
from html import escape as esc

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[1]/'Informes'
def exigir(ok,msg):
    if not ok: raise ValueError(msg)
def validar(r):
    exigir(r['esquema']=='QS-REC-1' and r['estado']=='aprobado','Falta informe aprobado QS-REC-1')
    exigir(r['procesosSeparados'] is r['origenEliminado'] is r['limpieza'] is True,'Cierre o limpieza pendiente')
    casos=r['muestras']
    exigir(r['archivos']==r['exactas']==len(casos)==4,'Faltan restauraciones')
    exigir([x['bytes'] for x in casos]==[0,61,65536,1048576],'Tamaños incorrectos')
    exigir(r['bytes']==sum(x['bytes'] for x in casos),'Total de entrada incorrecto')
    exigir(all(x['exacta'] is True and x['bytesQSF']==x['bytes']+1120 for x in casos),'El contenido o el tamaño no coinciden')
    exigir(r['rechazos']==len(r['controles'])==len({x['caso'] for x in r['controles']})==6 and all(x['superado'] is True for x in r['controles']),'Controles incompletos')
    tiempos=r['tiemposMs']
    exigir(all(math.isfinite(n) and n>=0 for n in [*tiempos.values(),*r['picoMiB'].values(),*(t for x in casos for t in (x['cifrarMs'],x['descifrarMs']))]),'Mediciones inválidas')
    exigir(tiempos['total']>=tiempos['preparacion']+tiempos['restauracion']-0.002 and tiempos['restauracion']>=tiempos['abrirCopia'],'Duraciones incoherentes')
def n(x,d=0):return f'{x:,.{d}f}'.replace(',',' ').replace('.',',')
def generar():
    r=json.loads((HERE/'informe.json').read_text(encoding='utf8'))
    validar(r)
    fecha=dt.datetime.fromisoformat(r['fechaUTC']).astimezone().strftime('%d/%m/%Y · %H:%M:%S %z')
    ms=r['tiemposMs']
    peak=r['picoMiB']
    inicio=f"Se recuperaron {r['exactas']} de {r['archivos']} archivos sintéticos ({n(r['bytes'])} bytes). Un proceso nuevo abrió la copia protegida después del cierre del proceso de creación y de retirar los originales de ensayo."
    detalle=f"La ejecución completa duró {n(ms['total']/1000,3)} s. La apertura de la copia QSK1 tomó {n(ms['abrirCopia'],3)} ms de la fase de restauración. Los tiempos incluyen verificaciones y arranques de procesos. Los picos de memoria residente se miden por proceso y excluyen al coordinador."
    limite='El origen y la copia usaron el mismo disco y el mismo perfil de Windows. Esta medición aislada no acredita rendimiento sostenido, recuperación tras pérdida del equipo ni seguridad para datos reales.'
    tags=f"X1 · {fecha} · Node {r['node']} · {r['plataforma']}"
    headers=['Muestra','Bytes originales','Bytes QSF1','Cifrar (ms)','Descifrar (ms)']
    rows=[[x['nombre'],n(x['bytes']),n(x['bytesQSF']),n(x['cifrarMs'],3),n(x['descifrarMs'],3)] for x in r['muestras']]
    checks=[x['caso'] for x in r['controles']]
    md=['# QuantumShield · Simulacro de recuperación',tags,inicio,detalle,'| '+' | '.join(headers)+' |\n|---|---:|---:|---:|---:|\n'+'\n'.join('| '+' | '.join(f)+' |' for f in rows),'## Rechazos previstos y observados','\n'.join('- '+x for x in checks),limite,'Reproducir el ensayo desde la raíz con node --test QuantumShield/recuperacion-local/pruebas.mjs. El informe de referencia se conserva en QuantumShield/recuperacion-local/informe.json.']
    tab='<thead><tr>'+''.join('<th>'+esc(h)+'</th>' for h in headers)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+esc(t)+'</td>' for t in line)+'</tr>' for line in rows)+'</tbody>'
    phases=''
    for k,name in [('preparacion','Creación y respaldo'),('restauracion','Restauración y controles')]:
        phases+=f'<h3>{name}</h3><div class="bar"><i style="width:{100*ms[k]/ms["total"]:.2f}%"></i></div><small>{n(ms[k],1)} ms · Pico de memoria de {n(peak[k],2)} MiB</small>'
        md.insert(-2,f"{name} en {n(ms[k],1)} ms con {n(peak[k],2)} MiB de memoria residente máxima.")
    other=ms['total']-ms['preparacion']-ms['restauracion']
    checks_html=''.join('<li>'+esc(c)+'</li>' for c in checks)
    page=f"""<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>QuantumShield | Restauración de prueba</title>
<style>
*{{box-sizing:border-box}}body{{margin:auto;padding:22px 0;width:min(94%,1030px);font:16px/1.55 system-ui;color:#152b48;background:#f2f5fb;font-variant-numeric:tabular-nums}}
header{{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:20px}}header strong{{font-size:23px;letter-spacing:-1px}}small{{color:#48607a}}
main,.sections{{display:grid;gap:16px}}.sections{{grid-template-columns:1fr 1fr}}section{{background:white;padding:clamp(16px,3vw,28px);border-radius:18px;border:1px solid #dee3eb;min-width:0}}
h1,h2,h3{{margin:0 0 12px;letter-spacing:-.03em;line-height:1.17}}h1{{font-size:clamp(30px,4vw,44px)}}h2{{font-size:22px}}h3{{font-size:16px;margin:16px 0 8px}}
.lead{{background:#132842;color:white}}.lead b{{color:#97efd5;display:block;margin-bottom:12px}}.lead p{{max-width:78ch;margin-bottom:0}}
.bar{{background:#e7eaf5;border-radius:6px;margin:4px 0}}.bar i{{display:block;background:#4956af;height:10px;border-radius:6px}}li{{padding:6px 0;font-weight:500}}ul{{padding-left:22px}}li::marker{{color:#047161;content:'✓  '}}table{{border-collapse:collapse;width:100%;font-size:14px}}td,th{{text-align:right;padding:12px 6px;border-bottom:1px solid #e1e6ed}}td:first-child,th:first-child{{text-align:left}}.note{{border-left:4px solid #483b92;padding-left:14px}}a{{color:#384796;font-weight:700}}footer{{margin:22px 0}}
@media(max-width:720px){{.sections{{grid-template-columns:1fr}}table{{font-size:12px;table-layout:fixed}}td,th{{font-size:11px;overflow-wrap:anywhere;padding:10px 2px}}td:first-child,th:first-child{{width:25%}}}}
@media print{{section{{break-inside:avoid}}.lead,.lead b{{background:white;color:#142940}}footer{{display:none}}}}
</style>
<header><strong>QuantumShield</strong><small>{esc(tags)}</small></header>
<main><section class="lead"><b>Simulacro local · Datos ficticios</b><h1>Recuperación exacta desde el respaldo</h1><p>{esc(inicio)}</p></section>
<div class="sections"><section><h2>Duración de las fases</h2>{phases}<p>Coordinación, arranque y limpieza ocupan los {n(other,1)} ms restantes.</p><small>Las barras representan fracciones del tiempo total.</small></section>
<section><h2>6 de 6 rechazos previstos</h2><ul>{checks_html}</ul><small>La primera comprobación verifica que se detecta la ausencia del archivo. Las demás emplean entradas sintéticas.</small></section></div>
<section><h2>Cuatro restauraciones verificadas</h2><table>{tab}</table>
<p>El simulacro cotejó cada muestra byte a byte y por SHA-256. Cada archivo QSF1 añadió 1 120 bytes. El programa retiró los datos temporales al terminar.</p><small>{esc(detalle)}</small></section>
<section><h2>Próxima comprobación</h2><p class="note">{esc(limite)}</p><p>Repetir con otro dispositivo y un medio de respaldo independiente autorizado. Usar muestras ficticias y registrar la versión del motor antes de comparar.</p></section></main>
<footer><a href="../QuantumShield/firmas-web/QuantumShield-Firmas.html">Abrir prueba de firmas</a></footer></html>"""
    for ext,body in [('md','\n\n'.join(md)+'\n'),('html',page)]:
        target=OUT/('QuantumShield-Recuperacion.'+ext)
        tmp=target.with_suffix('.'+ext+'.tmp')
        tmp.write_text(body,encoding='utf8')
        tmp.replace(target)
if __name__=='__main__':generar()
