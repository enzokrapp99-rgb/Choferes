import { useState } from 'react'
import { Camera, X, Send, Save } from 'lucide-react'
import { TIPOS, enviarNovedad } from '../lib/report'
import { compressImage, getPos, uid, wa } from '../lib/util'

export default function Novedad({ viaje, parada, onSave, onClose }) {
  const [tipo, setTipo] = useState('Demora')
  const [nota, setNota] = useState('')
  const [foto, setFoto] = useState(null)
  const [busy, setBusy] = useState(false)

  const pick = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setBusy(true)
    try { setFoto(await compressImage(f)) } catch { alert('No se pudo procesar la foto') }
    setBusy(false)
  }
  const guardar = async (enviar) => {
    setBusy(true)
    const pos = await getPos()
    const n = { id: uid(), tipo, nota: nota.trim(), t: Date.now(), lat: pos?.lat ?? null, lng: pos?.lng ?? null, foto, parada: parada || '' }
    onSave(n)
    if (enviar) await enviarNovedad(n, viaje, wa)
    setBusy(false)
    onClose()
  }
  return (
    <div className="fixed inset-0 z-40 bg-black/80 flex items-end">
      <div className="bg-panel w-full max-h-[94%] overflow-y-auto rounded-t-3xl p-4 space-y-3" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
        <div className="flex items-center justify-between"><h2 className="text-xl font-black">Reportar novedad</h2><button aria-label="Cerrar" onClick={onClose} className="w-12 h-12 flex items-center justify-center"><X size={28} /></button></div>
        <div className="grid grid-cols-2 gap-2">
          {TIPOS.map((t) => <button key={t} onClick={() => setTipo(t)} className={`h-14 rounded-xl font-bold ${tipo === t ? 'bg-signal text-black' : 'bg-panel2 border border-line'}`}>{t}</button>)}
        </div>
        <textarea className="inp py-3 min-h-[110px]" placeholder="Nota (qué pasó, cuánto demora, etc.)" value={nota} onChange={(e) => setNota(e.target.value)} />
        <label className="btn-s w-full cursor-pointer"><Camera size={22} />{foto ? 'Cambiar foto' : 'Sacar foto / Galería'}<input type="file" accept="image/*" className="hidden" onChange={pick} /></label>
        {foto && <img src={foto} alt="Foto de la novedad" className="rounded-xl max-h-56 mx-auto" />}
        <p className="text-sm text-zinc-400">La hora y el GPS se toman automáticamente al guardar.</p>
        <button disabled={busy} className="btn-p w-full" onClick={() => guardar(false)}><Save size={22} />{busy ? 'Procesando…' : 'Guardar novedad'}</button>
        <button disabled={busy} className="btn-w w-full" onClick={() => guardar(true)}><Send size={22} />Guardar y enviar por WhatsApp</button>
      </div>
    </div>
  )
}
