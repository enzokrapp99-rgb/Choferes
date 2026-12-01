import { useMemo, useRef, useState } from 'react'
import { Plus, Pencil, Trash2, Download, Upload, Search, X, Link2, Save } from 'lucide-react'
import { norm, parseMapsLink, downloadBlob } from '../lib/util'
import { Badge } from './Carga'

const VACIO = { nombre: '', codigo: '', categoria: 'C', direccion: '', lat: null, lng: null }

export default function Config({ clientes, setClientes }) {
  const [q, setQ] = useState('')
  const [ed, setEd] = useState(null)
  const [link, setLink] = useState('')
  const file = useRef()
  const res = useMemo(() => {
    const n = norm(q)
    return clientes.filter((c) => !n || norm(c.nombre).includes(n) || c.codigo.includes(n)).slice(0, 40)
  }, [clientes, q])
  const conGps = clientes.filter((c) => c.lat != null).length

  const pegar = (s) => {
    setLink(s)
    const p = parseMapsLink(s)
    if (p) setEd((e) => ({ ...e, lat: p.lat, lng: p.lng }))
    else if (s.trim()) alert('No pude leer coordenadas de ese link. Probá abriendo el link en Google Maps y copiando la URL larga (o pegá "lat,lng").')
  }
  const guardar = () => {
    if (!ed.nombre.trim() || !ed.codigo.trim()) return alert('Nombre y código son obligatorios')
    const dup = clientes.some((c) => c.codigo === ed.codigo.trim() && c.id !== ed.id)
    if (dup) return alert('Ya existe un cliente con ese código')
    const lat = ed.lat === '' || ed.lat == null ? null : Number(ed.lat)
    const lng = ed.lng === '' || ed.lng == null ? null : Number(ed.lng)
    const c = { ...ed, nombre: ed.nombre.trim(), codigo: ed.codigo.trim(), lat, lng }
    setClientes((cs) => (c.id ? cs.map((x) => (x.id === c.id ? c : x)) : [...cs, { ...c, id: Math.max(0, ...cs.map((x) => x.id)) + 1 }]))
    setEd(null); setLink('')
  }
  const borrar = () => { if (confirm('¿Eliminar cliente?')) { setClientes((cs) => cs.filter((c) => c.id !== ed.id)); setEd(null) } }
  const exportar = () => downloadBlob(new Blob([JSON.stringify(clientes, null, 1)], { type: 'application/json' }), 'clientes.json')
  const importar = async (e) => {
    const f = e.target.files?.[0]; if (!f) return
    try {
      const data = JSON.parse(await f.text())
      if (!Array.isArray(data) || !data.every((x) => x.nombre && x.codigo)) throw new Error('formato')
      setClientes((cs) => {
        const out = [...cs]
        let maxId = Math.max(0, ...cs.map((x) => x.id))
        data.forEach((d) => {
          const i = out.findIndex((x) => x.codigo === String(d.codigo))
          const n = { nombre: d.nombre, codigo: String(d.codigo), categoria: d.categoria || 'C', direccion: d.direccion || '', lat: d.lat ?? null, lng: d.lng ?? null }
          if (i >= 0) out[i] = { ...out[i], ...n, lat: n.lat ?? out[i].lat, lng: n.lng ?? out[i].lng }
          else out.push({ ...n, id: ++maxId })
        })
        return out
      })
      alert(`Importados/actualizados ${data.length} clientes (se combinan por código).`)
    } catch { alert('Archivo inválido: tiene que ser un clientes.json exportado desde la app.') }
    e.target.value = ''
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Configuración</h1>
      <div className="card space-y-2">
        <p className="text-sm text-zinc-300">{clientes.length} clientes · {conGps} con GPS guardado</p>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-s" onClick={exportar}><Download size={22} />Exportar JSON</button>
          <button className="btn-s" onClick={() => file.current.click()}><Upload size={22} />Importar JSON</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={importar} />
      </div>
      <button className="btn-p w-full" onClick={() => { setEd({ ...VACIO }); setLink('') }}><Plus size={22} />Agregar cliente</button>
      <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={22} /><input className="inp pl-12" placeholder="Buscar cliente" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {res.map((c) => (
        <button key={c.id} onClick={() => { setEd({ ...c }); setLink('') }} className="w-full text-left card flex items-center gap-3 min-h-[64px]">
          <div className="flex-1 min-w-0"><div className="font-semibold leading-tight">{c.nombre}</div><div className="text-sm text-zinc-400">{c.codigo}{c.lat != null ? ` · 📍 ${c.lat}, ${c.lng}` : ''}</div></div>
          <Badge c={c.categoria} /><Pencil size={20} className="text-zinc-400" />
        </button>
      ))}

      {ed && (
        <div className="fixed inset-0 z-40 bg-black/80 flex items-end">
          <div className="bg-panel w-full max-h-[94%] overflow-y-auto rounded-t-3xl p-4 space-y-3" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
            <div className="flex items-center justify-between"><h2 className="text-xl font-black">{ed.id ? 'Editar cliente' : 'Nuevo cliente'}</h2><button aria-label="Cerrar" onClick={() => setEd(null)} className="w-12 h-12 flex items-center justify-center"><X size={28} /></button></div>
            <div><label className="lbl">Nombre</label><input className="inp" value={ed.nombre} onChange={(e) => setEd({ ...ed, nombre: e.target.value })} /></div>
            <div><label className="lbl">Código</label><input className="inp" inputMode="numeric" value={ed.codigo} onChange={(e) => setEd({ ...ed, codigo: e.target.value })} /></div>
            <div className="grid grid-cols-3 gap-2">{['A', 'B', 'C'].map((k) => <button key={k} onClick={() => setEd({ ...ed, categoria: k })} className={`h-14 rounded-xl font-black ${ed.categoria === k ? 'bg-signal text-black' : 'bg-panel2 border border-line'}`}>{k}</button>)}</div>
            <div><label className="lbl">Dirección (opcional)</label><input className="inp" value={ed.direccion} onChange={(e) => setEd({ ...ed, direccion: e.target.value })} /></div>
            <div><label className="lbl flex items-center gap-1"><Link2 size={16} />Pegar link de Google Maps</label><input className="inp" value={link} onChange={(e) => pegar(e.target.value)} placeholder="https://www.google.com/maps/..." /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="lbl">Latitud</label><input className="inp" inputMode="decimal" value={ed.lat ?? ''} onChange={(e) => setEd({ ...ed, lat: e.target.value })} /></div>
              <div><label className="lbl">Longitud</label><input className="inp" inputMode="decimal" value={ed.lng ?? ''} onChange={(e) => setEd({ ...ed, lng: e.target.value })} /></div>
            </div>
            <p className="text-xs text-zinc-400">Los links cortos (maps.app.goo.gl) no se pueden leer sin internet: abrilo en Maps y copiá la URL larga, o pegá "lat,lng".</p>
            <button className="btn-p w-full" onClick={guardar}><Save size={22} />Guardar</button>
            {ed.id && <button className="btn-d w-full" onClick={borrar}><Trash2 size={22} />Eliminar cliente</button>}
          </div>
        </div>
      )}
    </div>
  )
}
