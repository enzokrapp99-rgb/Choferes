import { Trash2, ChevronRight } from 'lucide-react'
import { fmtFecha, fmtHora, dur } from '../lib/util'

export default function Historial({ historial, setHistorial, onAbrir }) {
  const borrar = (id) => confirm('¿Eliminar este viaje del historial?') && setHistorial((h) => h.filter((v) => v.id !== id))
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-black">Historial</h1>
      {!historial.length && <p className="text-zinc-400">Todavía no hay viajes cerrados.</p>}
      {historial.map((v) => (
        <div key={v.id} className="card flex items-center gap-2">
          <button className="flex-1 min-w-0 text-left min-h-[64px]" onClick={() => onAbrir(v)}>
            <div className="font-bold capitalize">{fmtFecha(v.inicio)}</div>
            <div className="text-zinc-300">{v.chofer} · {v.patente}</div>
            <div className="text-sm text-zinc-400">{v.paradas.length} paradas · {v.novedades.length} novedades · {fmtHora(v.inicio)}–{fmtHora(v.cierre)} ({dur(v.cierre - v.inicio)})</div>
          </button>
          <ChevronRight className="text-zinc-500" />
          <button aria-label="Eliminar" className="w-12 h-12 rounded-xl bg-danger/20 text-danger flex items-center justify-center" onClick={() => borrar(v.id)}><Trash2 size={22} /></button>
        </div>
      ))}
    </div>
  )
}
