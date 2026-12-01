import { useState, useEffect, useRef } from 'react'
import { Navigation, MapPin, Truck, FileText, CheckCircle2, Factory, ClipboardList, Package, Crosshair, AlertTriangle, Flag, Send, Loader2 } from 'lucide-react'
import { dirUrl, abrir, getPos, mapsLink, wa, fmtHora, dur, fmtFecha, cercano, lugar } from './util'
import { HITOS, BASE_HITOS, tiempos, enviarNovedad } from './report'
import { Badge } from './Carga'
import Novedad from './Novedad'

const etiqueta = (x) => (x.cerca ? x.cerca.nombre : x.lugar || (x.lat != null ? `${x.lat}, ${x.lng}` : ''))
const ICON = { salida: Truck, llegada: MapPin, docs: FileText, fin: CheckCircle2, anotarse: ClipboardList, cargando: Package }

export default function Activo({ viaje, setViaje, clientes, setClientes, onCerrar }) {
  const [busy, setBusy] = useState(null)
  const [loc, setLoc] = useState(false)
  const [nov, setNov] = useState(false)
  const cli = (id) => clientes.find((c) => c.id === id)
  const upd = (u, fn) => setViaje((v) => ({ ...v, paradas: v.paradas.map((p) => (p.uid === u ? fn(p) : p)) }))
  const vref = useRef(viaje); vref.current = viaje
  const cref = useRef(clientes); cref.current = clientes
  const running = useRef(false)

  const aplicarLugar = (ref, l) => setViaje((v) => {
    if (ref.tipo === 'base') { const x = v.base?.[ref.k]; return x ? { ...v, base: { ...v.base, [ref.k]: { ...x, lugar: l } } } : v }
    if (ref.tipo === 'parada') return { ...v, paradas: v.paradas.map((p) => (p.uid === ref.uid && p.hitos?.[ref.k] ? { ...p, hitos: { ...p.hitos, [ref.k]: { ...p.hitos[ref.k], lugar: l } } } : p)) }
    return { ...v, novedades: v.novedades.map((n) => (n.id === ref.id ? { ...n, lugar: l } : n)) }
  })
  const buscarLugar = async (ref, pos) => { const l = await lugar(pos); if (l) aplicarLugar(ref, l) }
  const reintentar = async () => {
    if (running.current || !navigator.onLine) return
    running.current = true
    const v = vref.current, out = []
    Object.entries(v.base || {}).forEach(([k, x]) => x.lat != null && !x.lugar && out.push([{ tipo: 'base', k }, x]))
    v.paradas.forEach((p) => Object.entries(p.hitos || {}).forEach(([k, x]) => x.lat != null && !x.lugar && out.push([{ tipo: 'parada', uid: p.uid, k }, x])))
    v.novedades.forEach((n) => n.lat != null && !n.lugar && out.push([{ tipo: 'nov', id: n.id }, n]))
    for (const [ref, x] of out) {
      await buscarLugar(ref, { lat: x.lat, lng: x.lng })
      await new Promise((r) => setTimeout(r, 1100))
    }
    running.current = false
  }
  useEffect(() => {
    reintentar()
    window.addEventListener('online', reintentar)
    return () => window.removeEventListener('online', reintentar)
  }, [])

  const actual = viaje.paradas.find((p) => !p.hitos?.fin)

  const marcar = async (p, k) => {
    setBusy(p.uid + k)
    const pos = await getPos()
    const cerca = pos ? cercano(pos, cref.current) : null
    upd(p.uid, (q) => ({ ...q, hitos: { ...q.hitos, [k]: { t: Date.now(), lat: pos?.lat ?? null, lng: pos?.lng ?? null, cerca } } }))
    setBusy(null)
    if (pos) buscarLugar({ tipo: 'parada', uid: p.uid, k }, pos)
    else alert('Hito registrado sin GPS. ' + getPos.error)
  }
  const borrarHito = (p, k) => {
    if (!confirm('¿Borrar este registro?')) return
    upd(p.uid, (q) => { const h = { ...q.hitos }; delete h[k]; return { ...q, hitos: h } })
  }
  const marcarBase = async (k) => {
    setBusy('base' + k)
    const pos = await getPos()
    const cerca = pos ? cercano(pos, cref.current) : null
    setViaje((v) => ({ ...v, base: { ...(v.base || {}), [k]: { t: Date.now(), lat: pos?.lat ?? null, lng: pos?.lng ?? null, cerca } } }))
    setBusy(null)
    if (pos) buscarLugar({ tipo: 'base', k }, pos)
    else alert('Paso registrado sin GPS. ' + getPos.error)
  }
  const borrarBase = (k) => {
    if (!confirm('¿Borrar este registro?')) return
    setViaje((v) => { const b = { ...(v.base || {}) }; delete b[k]; return { ...v, base: b } })
  }
  const guardarGps = (p) => {
    const h = p.hitos.llegada
    setClientes((cs) => cs.map((c) => (c.id === p.clienteId ? { ...c, lat: h.lat, lng: h.lng } : c)))
  }
  const enviarUbic = async () => {
    setLoc(true)
    const pos = await getPos()
    if (!pos) { setLoc(false); return alert('No se pudo obtener el GPS. ' + getPos.error) }
    const cerca = cercano(pos, cref.current)
    const l = await lugar(pos, 4000)
    setLoc(false)
    wa(`📍 Ubicación actual · ${viaje.chofer} (${viaje.patente})\n${cerca ? `🏪 Cerca de ${cerca.nombre} (${cerca.m} m)\n` : ''}${l ? `🏠 ${l}\n` : ''}${mapsLink(pos.lat, pos.lng)}`)
  }
  const cerrar = () => {
    const pend = viaje.paradas.filter((p) => !p.hitos?.fin).length
    if (confirm(pend ? `Hay ${pend} parada(s) sin finalizar. ¿Cerrar el viaje igual?` : '¿Cerrar el viaje y generar el informe?')) onCerrar()
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black">Viaje activo</h1>
        <p className="text-zinc-300 capitalize">{fmtFecha(viaje.inicio)}</p>
        <p className="text-zinc-300">{viaje.chofer} · {viaje.patente}</p>
      </div>

      <section className="card space-y-3 border-2 border-info/60">
        <div className="font-bold text-lg flex items-center gap-2"><Factory size={22} />Base Verallia</div>
        {BASE_HITOS.map((H) => {
          const Ic = ICON[H.k]; const x = (viaje.base || {})[H.k]; const loading = busy === 'base' + H.k
          return (
            <button key={H.k} disabled={loading} onClick={() => (x ? borrarBase(H.k) : marcarBase(H.k))}
              className={`w-full rounded-2xl min-h-[68px] px-3 flex items-center gap-3 font-bold text-left active:scale-[.97] transition ${x ? 'bg-ok text-black' : 'bg-panel2 border-2 border-line'}`}>
              {loading ? <Loader2 className="animate-spin shrink-0" size={26} /> : <Ic className="shrink-0" size={26} />}
              <span className="flex-1 leading-tight">{H.label}{x && <span className="block text-xs font-semibold opacity-80 line-clamp-2">{etiqueta(x)}</span>}</span>
              {x && <span className="font-black">{fmtHora(x.t)}{x.lat == null ? ' · sin GPS' : ' · 📍'}</span>}
            </button>
          )
        })}
      </section>

      {viaje.paradas.map((p, i) => {
        const c = cli(p.clienteId) || p
        const h = p.hitos || {}
        const t = tiempos(p, viaje.paradas[i - 1])
        const done = !!h.fin
        const hereGps = h.llegada?.lat != null && !(c.lat === h.llegada.lat && c.lng === h.llegada.lng)
        return (
          <section key={p.uid} className={`card space-y-3 border-2 ${done ? 'border-ok/60' : actual?.uid === p.uid ? 'border-signal' : 'border-line'}`}>
            <div className="flex items-start gap-3">
              <span className={`w-9 h-9 shrink-0 rounded-full font-black flex items-center justify-center ${done ? 'bg-ok text-black' : 'bg-signal text-black'}`}>{done ? '✓' : i + 1}</span>
              <div className="flex-1 min-w-0"><div className="font-bold text-lg leading-tight">{p.nombre}</div><div className="text-sm text-zinc-400">{p.codigo} · <Badge c={p.categoria} />{c.lat != null && ' · 📍 GPS guardado'}</div></div>
            </div>
            <button className="btn-s w-full" onClick={() => abrir(dirUrl(c))}><Navigation size={22} />Ir con Maps</button>
            <div className="grid grid-cols-2 gap-2">
              {HITOS.map((H) => {
                const Ic = ICON[H.k]; const x = h[H.k]; const loading = busy === p.uid + H.k
                return (
                  <button key={H.k} disabled={loading} onClick={() => (x ? borrarHito(p, H.k) : marcar(p, H.k))}
                    className={`${H.k === 'fin' ? 'col-span-2 ' : ''}rounded-2xl min-h-[84px] p-2 flex flex-col items-center justify-center gap-1 font-bold text-sm leading-tight text-center active:scale-[.97] transition ${x ? 'bg-ok text-black' : 'bg-panel2 border-2 border-line'}`}>
                    {loading ? <Loader2 className="animate-spin" size={26} /> : <Ic size={26} />}
                    <span>{H.label}</span>
                    {x && <span className="text-base font-black">{fmtHora(x.t)}{x.lat == null ? ' · sin GPS' : ' · 📍'}</span>}
                    {x && etiqueta(x) && <span className="text-xs font-semibold leading-tight opacity-80 line-clamp-2">{etiqueta(x)}</span>}
                  </button>
                )
              })}
            </div>
            {h.llegada && hereGps && (
              <button className="btn-p w-full text-sm" onClick={() => guardarGps(p)}><Crosshair size={22} />Guardar este GPS como ubicación del cliente</button>
            )}
            {(t.traslado != null || t.enCliente != null) && (
              <div className="text-sm text-zinc-300 grid grid-cols-2 gap-1 text-center bg-panel2 rounded-xl p-2">
                <div><div className="text-zinc-400">Traslado</div><b>{dur(t.traslado)}</b></div>
                <div><div className="text-zinc-400">En cliente</div><b>{dur(t.enCliente)}</b></div>
              </div>
            )}
          </section>
        )
      })}

      {viaje.novedades.length > 0 && (
        <section className="card space-y-2">
          <h2 className="font-bold">Novedades ({viaje.novedades.length})</h2>
          {viaje.novedades.map((n) => (
            <div key={n.id} className="bg-panel2 rounded-xl p-2 flex gap-2 items-start">
              <div className="flex-1 min-w-0 text-sm"><b>{fmtHora(n.t)} · {n.tipo}</b><div className="text-zinc-300 break-words">{n.nota || 'Sin detalle'}</div>{etiqueta(n) && <div className="text-xs text-zinc-400">📍 {etiqueta(n)}</div>}{n.foto && <img src={n.foto} alt="" className="mt-1 rounded-lg h-20" />}</div>
              <button aria-label="Enviar por WhatsApp" className="w-11 h-11 rounded-xl bg-[#25D366] text-black flex items-center justify-center shrink-0" onClick={() => enviarNovedad(n, viaje, wa)}><Send size={20} /></button>
            </div>
          ))}
        </section>
      )}

      <button className="btn-s w-full" onClick={() => setNov(true)}><AlertTriangle size={22} />Reporte / Novedad</button>
      <button className="btn-d w-full" onClick={cerrar}><Flag size={22} />Cerrar viaje</button>

      <div className="fixed inset-x-0 z-20 px-3 max-w-xl mx-auto" style={{ bottom: 'calc(4rem + env(safe-area-inset-bottom) + 8px)' }}>
        <button disabled={loc} onClick={enviarUbic} className="btn-w w-full shadow-xl shadow-black/60 min-h-[60px] text-lg">
          {loc ? <Loader2 className="animate-spin" size={24} /> : <MapPin size={24} />}Enviar ubicación actual
        </button>
      </div>

      {nov && <Novedad viaje={viaje} parada={actual?.nombre} onSave={(n) => { const nn = { ...n, cerca: n.lat != null ? cercano(n, cref.current) : null }; setViaje((v) => ({ ...v, novedades: [...v.novedades, nn] })); if (n.lat != null) buscarLugar({ tipo: 'nov', id: n.id }, n) }} onClose={() => setNov(false)} />}
    </div>
  )
}
