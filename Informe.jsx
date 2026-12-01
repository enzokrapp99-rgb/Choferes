import { useState } from 'react'
import { X, Send, Copy, FileDown, Table, Check } from 'lucide-react'
import { textoResumen, csv, exportPDF } from '../lib/report'
import { wa, downloadBlob, fmtFechaCorta } from '../lib/util'

export default function Informe({ viaje, onClose }) {
  const txt = textoResumen(viaje)
  const [ok, setOk] = useState(false)
  const [pdf, setPdf] = useState(false)
  const copiar = async () => {
    try { await navigator.clipboard.writeText(txt) } catch {
      const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove()
    }
    setOk(true); setTimeout(() => setOk(false), 2000)
  }
  const bajarCsv = () => downloadBlob(new Blob([csv(viaje)], { type: 'text/csv;charset=utf-8' }), `viaje_${fmtFechaCorta(viaje.inicio).replace(/\//g, '-')}_${viaje.patente || 'sin-patente'}.csv`)
  const bajarPdf = async () => { setPdf(true); try { await exportPDF(viaje) } catch (e) { alert('No se pudo generar el PDF: ' + e.message) } setPdf(false) }
  return (
    <div className="fixed inset-0 z-50 bg-ink flex flex-col">
      <div className="flex items-center justify-between p-3 border-b border-line"><h2 className="text-xl font-black">Informe de viaje</h2><button aria-label="Cerrar" onClick={onClose} className="w-12 h-12 flex items-center justify-center"><X size={28} /></button></div>
      <pre className="flex-1 overflow-y-auto p-3 text-sm whitespace-pre-wrap break-words font-sans text-zinc-100">{txt}</pre>
      <div className="p-3 space-y-2 border-t border-line bg-panel" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        <button className="btn-w w-full" onClick={() => wa(txt)}><Send size={22} />Enviar resumen por WhatsApp</button>
        <button className="btn-s w-full" onClick={copiar}>{ok ? <Check size={22} /> : <Copy size={22} />}{ok ? '¡Copiado!' : 'Copiar texto'}</button>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-p" disabled={pdf} onClick={bajarPdf}><FileDown size={22} />{pdf ? 'Creando…' : 'PDF'}</button>
          <button className="btn-p" onClick={bajarCsv}><Table size={22} />CSV Excel</button>
        </div>
      </div>
    </div>
  )
}
