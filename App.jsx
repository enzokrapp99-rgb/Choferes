import { useState } from 'react'
import { Truck, History, Settings } from 'lucide-react'
import base from './data/clientes.json'
import { useLS, uid } from './lib/util'
import Carga from './components/Carga'
import Activo from './components/Activo'
import Historial from './components/Historial'
import Config from './components/Config'
import Informe from './components/Informe'

export default function App() {
  const [tab, setTab] = useState('viaje')
  const [clientes, setClientes] = useLS('clientes', () => base)
  const [viaje, setViaje] = useLS('viaje', null)
  const [borrador, setBorrador] = useLS('borrador', [])
  const [historial, setHistorial] = useLS('historial', [])
  const [chofer, setChofer] = useLS('ultimoChofer', '')
  const [patente, setPatente] = useLS('ultimaPatente', '')
  const [informe, setInforme] = useState(null)

  const iniciar = () => {
    setViaje({
      id: uid(), inicio: Date.now(), chofer: chofer.trim(), patente: patente.trim().toUpperCase(),
      paradas: borrador.map((p) => ({ ...p, hitos: {} })), novedades: [], estado: 'activo'
    })
    setBorrador([])
  }
  const cerrar = () => {
    const v = { ...viaje, cierre: Date.now(), estado: 'cerrado' }
    setHistorial((h) => [v, ...h])
    setViaje(null)
    setInforme(v)
  }

  const tabs = [['viaje', 'Viaje', Truck], ['historial', 'Historial', History], ['config', 'Config', Settings]]
  return (
    <div className="h-full flex flex-col">
      <main className="flex-1 overflow-y-auto p-3 pb-44 max-w-xl w-full mx-auto">
        {tab === 'viaje' && (viaje
          ? <Activo viaje={viaje} setViaje={setViaje} clientes={clientes} setClientes={setClientes} onCerrar={cerrar} />
          : <Carga clientes={clientes} borrador={borrador} setBorrador={setBorrador} chofer={chofer} setChofer={setChofer} patente={patente} setPatente={setPatente} onIniciar={iniciar} />)}
        {tab === 'historial' && <Historial historial={historial} setHistorial={setHistorial} onAbrir={setInforme} />}
        {tab === 'config' && <Config clientes={clientes} setClientes={setClientes} />}
      </main>
      <nav className="fixed bottom-0 inset-x-0 bg-panel border-t border-line grid grid-cols-3 z-30" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {tabs.map(([k, l, I]) => (
          <button key={k} onClick={() => setTab(k)} className={`h-16 flex flex-col items-center justify-center gap-0.5 text-sm font-bold ${tab === k ? 'text-signal' : 'text-zinc-400'}`}>
            <I size={26} />{l}
          </button>
        ))}
      </nav>
      {informe && <Informe viaje={informe} onClose={() => setInforme(null)} />}
    </div>
  )
}
