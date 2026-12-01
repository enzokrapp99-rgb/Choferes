import { useMemo, useState } from 'react'
import { Search, Plus, Check, ArrowUp, ArrowDown, X, Send, Play } from 'lucide-react'
import { norm, uid, wa } from '../lib/util'
import { textoInicio } from '../lib/report'

const ORD = { A: 0, B: 1, C: 2 }
const COL = { A: 'bg-signal text-black', B: 'bg-info text-black', C: 'bg-zinc-500 text-black' }
export const Badge = ({ c }) => <span className={`px-2 py-0.5 rounded-md text-sm font-black ${COL[c] || 'bg-zinc-600'}`}>{c}</span>

export default function Carga({ clientes, borrador, setBorrador, chofer, setChofer, patente, setPatente, onIniciar }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('T')
  const res = useMemo(() => {
    const n = norm(q)
    return clientes
      .filter((c) => (cat === 'T' || c.categoria === cat) && (!n || norm(c.nombre).includes(n) || c.codigo.includes(n)))
      .sort((a, b) => (ORD[a.categoria] ?? 3) - (ORD[b.categoria] ?? 3) || a.nombre.localeCompare(b.nombre))
  }, [clientes, q, cat])
  const yaEsta = (id) => borrador.some((p) => p.clienteId === id)
  const add = (c) => setBorrador((b) => [...b, { uid: uid(), clienteId: c.id, nombre: c.nombre, codigo: c.codigo, categoria: c.categoria }])
  const mover = (i, d) => setBorrador((b) => { const a = [...b], j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a })
  const quitar = (u) => setBorrador((b) => b.filter((p) => p.uid !== u))
  const listo = chofer.trim() && patente.trim() && borrador.length

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Nuevo viaje</h1>
      <div className="grid grid-cols-1 gap-3">
        <div><label className="lbl">Nombre del chofer</label><input className="inp" value={chofer} onChange={(e) => setChofer(e.target.value)} placeholder="Ej: Juan Pérez" autoComplete="name" /></div>
        <div><label className="lbl">Patente</label><input className="inp uppercase" value={patente} onChange={(e) => setPatente(e.target.value)} placeholder="AB123CD" autoCapitalize="characters" /></div>
      </div>

      <section className="card space-y-3">
        <h2 className="font-bold text-lg">Recorrido del día ({borrador.length})</h2>
        {!borrador.length && <p className="text-zinc-400">Buscá y agregá clientes abajo en el orden de visita.</p>}
        {borrador.map((p, i) => (
          <div key={p.uid} className="flex items-center gap-2 bg-panel2 rounded-xl p-2">
            <span className="w-8 h-8 shrink-0 rounded-full bg-signal text-black font-black flex items-center justify-center">{i + 1}</span>
            <div className="flex-1 min-w-0"><div className="font-semibold leading-tight">{p.nombre}</div><div className="text-sm text-zinc-400">{p.codigo} · <Badge c={p.categoria} /></div></div>
            <button aria-label="Subir" className="w-11 h-11 flex items-center justify-center rounded-xl bg-panel" onClick={() => mover(i, -1)}><ArrowUp size={22} /></button>
            <button aria-label="Bajar" className="w-11 h-11 flex items-center justify-center rounded-xl bg-panel" onClick={() => mover(i, 1)}><ArrowDown size={22} /></button>
            <button aria-label="Quitar" className="w-11 h-11 flex items-center justify-center rounded-xl bg-danger/20 text-danger" onClick={() => quitar(p.uid)}><X size={22} /></button>
          </div>
        ))}
        <button disabled={!borrador.length} className="btn-w w-full" onClick={() => wa(textoInicio(chofer, patente.toUpperCase(), borrador))}><Send size={22} />Enviar inicio por WhatsApp</button>
        <button disabled={!listo} className="btn-p w-full" onClick={onIniciar}><Play size={22} />Iniciar viaje</button>
        {!listo && <p className="text-sm text-zinc-400 text-center">Completá chofer, patente y al menos un destino.</p>}
      </section>

      <section className="space-y-3">
        <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={22} /><input className="inp pl-12" placeholder="Buscar por nombre o código" value={q} onChange={(e) => setQ(e.target.value)} inputMode="search" /></div>
        <div className="grid grid-cols-4 gap-2">
          {[['T', 'Todos'], ['A', 'A'], ['B', 'B'], ['C', 'C']].map(([k, l]) => (
            <button key={k} onClick={() => setCat(k)} className={`h-12 rounded-xl font-black ${cat === k ? 'bg-signal text-black' : 'bg-panel2 border border-line'}`}>{l}</button>
          ))}
        </div>
        <p className="text-sm text-zinc-400">{res.length} resultado(s){res.length > 40 ? ' · mostrando 40, afiná la búsqueda' : ''}</p>
        {res.slice(0, 40).map((c) => (
          <button key={c.id} disabled={yaEsta(c.id)} onClick={() => add(c)} className="w-full text-left card flex items-center gap-3 min-h-[64px] active:bg-panel2 disabled:opacity-50">
            <div className="flex-1 min-w-0"><div className="font-semibold leading-tight">{c.nombre}</div><div className="text-sm text-zinc-400">{c.codigo}{c.lat != null ? ' · 📍' : ''}</div></div>
            <Badge c={c.categoria} />
            <span className={`w-11 h-11 rounded-xl flex items-center justify-center ${yaEsta(c.id) ? 'bg-ok text-black' : 'bg-signal text-black'}`}>{yaEsta(c.id) ? <Check size={24} /> : <Plus size={24} />}</span>
          </button>
        ))}
      </section>
    </div>
  )
}
