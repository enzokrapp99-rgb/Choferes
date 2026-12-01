import { fmtHora, fmtFecha, dur, mapsLink, fmtFechaCorta } from './util'

export const HITOS = [
  { k: 'salida', label: 'Saliendo / En camino', short: 'Salida' },
  { k: 'llegada', label: 'Llegué al cliente', short: 'Llegada' },
  { k: 'docs', label: 'Retirando documentación', short: 'Docs' },
  { k: 'fin', label: 'Descargado / Finalizado', short: 'Fin' }
]
export const TIPOS = ['Demora', 'Desvío', 'Documentación', 'Mecánica', 'Otro']

export function tiempos(p, prev) {
  const h = p.hitos || {}
  const d = (a, b) => (h[a] && h[b] ? h[b].t - h[a].t : null)
  return {
    entre: prev?.hitos?.fin && h.salida ? h.salida.t - prev.hitos.fin.t : null,
    traslado: d('salida', 'llegada'),
    espera: d('llegada', 'docs'),
    descarga: d('docs', 'fin'),
    enCliente: d('llegada', 'fin'),
    total: d('salida', 'fin')
  }
}

export const textoInicio = (chofer, patente, paradas, t = Date.now()) =>
  [
    '🚚 *INICIO DE VIAJE*',
    `📅 ${fmtFecha(t)}`,
    `👤 Chofer: ${chofer || '-'}`,
    `🔖 Patente: ${patente || '-'}`,
    '',
    '📍 *Destinos (en orden):*',
    ...paradas.map((p, i) => `${i + 1}. ${p.nombre} (${p.categoria})`)
  ].join('\n')

export const textoNovedad = (n, v) =>
  [
    `⚠️ *NOVEDAD: ${n.tipo}*`,
    `👤 ${v.chofer} · 🔖 ${v.patente}`,
    `🕐 ${fmtHora(n.t)}${n.parada ? ' · ' + n.parada : ''}`,
    n.nota ? `📝 ${n.nota}` : null,
    n.lat != null ? `📍 ${mapsLink(n.lat, n.lng)}` : null
  ].filter(Boolean).join('\n')

export function textoResumen(v) {
  const L = []
  const fin = v.cierre || Date.now()
  L.push('🚚 *INFORME DE VIAJE*')
  L.push(`📅 ${fmtFecha(v.inicio)}`)
  L.push(`👤 Chofer: ${v.chofer || '-'}`)
  L.push(`🔖 Patente: ${v.patente || '-'}`)
  L.push(`🕐 Inicio ${fmtHora(v.inicio)} · Cierre ${fmtHora(fin)} · Total ${dur(fin - v.inicio)}`)
  L.push('', '📍 *Recorrido:*')
  v.paradas.forEach((p, i) => {
    const h = p.hitos || {}
    const t = tiempos(p, v.paradas[i - 1])
    L.push(`${i + 1}. *${p.nombre}* (${p.categoria}) · cód. ${p.codigo}`)
    L.push(`   Salida ${fmtHora(h.salida?.t)} · Llegada ${fmtHora(h.llegada?.t)} · Docs ${fmtHora(h.docs?.t)} · Fin ${fmtHora(h.fin?.t)}`)
    L.push(`   Traslado ${dur(t.traslado)} · Espera/docs ${dur(t.espera)} · Descarga ${dur(t.descarga)}`)
    if (!h.fin) L.push('   ⚠️ Parada sin finalizar')
  })
  const dem = (v.novedades || []).filter((n) => n.tipo === 'Demora')
  L.push('', '⏱️ *Demoras:*')
  if (dem.length) dem.forEach((n) => L.push(`- ${fmtHora(n.t)} ${n.parada || ''}: ${n.nota || 'sin detalle'}`))
  else L.push('- Sin demoras reportadas')
  const otras = (v.novedades || []).filter((n) => n.tipo !== 'Demora')
  L.push('', '⚠️ *Novedades:*')
  if (otras.length) otras.forEach((n) => L.push(`- ${fmtHora(n.t)} ${n.tipo}${n.parada ? ' (' + n.parada + ')' : ''}: ${n.nota || 'sin detalle'}${n.foto ? ' 📷' : ''}`))
  else L.push('- Sin novedades')
  return L.join('\n')
}

export function csv(v) {
  const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`
  const m = (ms) => (ms == null ? '' : Math.round(ms / 60000))
  const gps = (h) => (h ? `${h.lat ?? ''},${h.lng ?? ''}` : '')
  const R = []
  R.push(['Fecha', 'Chofer', 'Patente', 'Orden', 'Cliente', 'Codigo', 'Cat', 'Salida', 'GPS salida', 'Llegada', 'GPS llegada', 'Docs', 'GPS docs', 'Fin', 'GPS fin', 'Traslado (min)', 'Espera docs (min)', 'Descarga (min)', 'En cliente (min)', 'Total parada (min)'])
  v.paradas.forEach((p, i) => {
    const h = p.hitos || {}, t = tiempos(p, v.paradas[i - 1])
    R.push([fmtFechaCorta(v.inicio), v.chofer, v.patente, i + 1, p.nombre, p.codigo, p.categoria,
      fmtHora(h.salida?.t), gps(h.salida), fmtHora(h.llegada?.t), gps(h.llegada), fmtHora(h.docs?.t), gps(h.docs), fmtHora(h.fin?.t), gps(h.fin),
      m(t.traslado), m(t.espera), m(t.descarga), m(t.enCliente), m(t.total)])
  })
  R.push([])
  R.push(['NOVEDADES'])
  R.push(['Hora', 'Tipo', 'Parada', 'Nota', 'GPS', 'Foto'])
  ;(v.novedades || []).forEach((n) => R.push([fmtHora(n.t), n.tipo, n.parada || '', n.nota || '', n.lat != null ? mapsLink(n.lat, n.lng) : '', n.foto ? 'Si' : 'No']))
  return '\ufeff' + R.map((r) => r.map(q).join(';')).join('\r\n')
}

export async function exportPDF(v) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const M = 12
  let y = M
  const need = (h) => { if (y + h > 285) { doc.addPage(); y = M } }
  const fin = v.cierre || Date.now()
  doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text('Informe de viaje', M, y + 5); y += 11
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
  ;[`Fecha: ${fmtFecha(v.inicio)}`, `Chofer: ${v.chofer || '-'}    Patente: ${v.patente || '-'}`,
    `Inicio: ${fmtHora(v.inicio)}    Cierre: ${fmtHora(fin)}    Duracion total: ${dur(fin - v.inicio)}`].forEach((l) => { doc.text(l, M, y); y += 5.5 })
  y += 3
  const cols = [['#', 8], ['Cliente', 62], ['Salida', 16], ['Llegada', 17], ['Docs', 16], ['Fin', 16], ['Traslado', 21], ['En cliente', 22]]
  const drawHead = () => {
    doc.setFillColor(255, 184, 0); doc.rect(M, y, 178, 7, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(9)
    let x = M; cols.forEach(([n, w]) => { doc.text(n, x + 1.5, y + 4.8); x += w }); y += 7
    doc.setFont('helvetica', 'normal')
  }
  need(20); drawHead()
  v.paradas.forEach((p, i) => {
    const h = p.hitos || {}, t = tiempos(p, v.paradas[i - 1])
    const nm = doc.splitTextToSize(`${p.nombre} (${p.categoria})`, 59)
    const rh = Math.max(nm.length * 4.2 + 2.5, 8)
    if (y + rh > 285) { doc.addPage(); y = M; drawHead() }
    const vals = [String(i + 1), nm, fmtHora(h.salida?.t), fmtHora(h.llegada?.t), fmtHora(h.docs?.t), fmtHora(h.fin?.t), dur(t.traslado), dur(t.enCliente)]
    let x = M
    cols.forEach(([, w], c) => { doc.rect(x, y, w, rh); doc.text(vals[c], x + 1.5, y + 4.6); x += w })
    y += rh
  })
  y += 8
  need(12); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('Novedades', M, y); y += 6
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10)
  if (!(v.novedades || []).length) { doc.text('Sin novedades reportadas.', M, y); y += 6 }
  ;(v.novedades || []).forEach((n) => {
    const head = `${fmtHora(n.t)} - ${n.tipo}${n.parada ? ' (' + n.parada + ')' : ''}`
    const body = doc.splitTextToSize(n.nota || 'Sin detalle', 180)
    need(12 + body.length * 4.5)
    doc.setFont('helvetica', 'bold'); doc.text(head, M, y); y += 5
    doc.setFont('helvetica', 'normal'); doc.text(body, M, y); y += body.length * 4.5
    if (n.lat != null) { doc.setTextColor(0, 90, 180); doc.textWithLink(`GPS: ${n.lat}, ${n.lng}`, M, y, { url: mapsLink(n.lat, n.lng) }); doc.setTextColor(0); y += 5 }
    if (n.foto) {
      try {
        const pr = doc.getImageProperties(n.foto)
        let w = 80, h = (w * pr.height) / pr.width
        if (h > 95) { h = 95; w = (h * pr.width) / pr.height }
        need(h + 4); doc.addImage(n.foto, 'JPEG', M, y, w, h); y += h + 3
      } catch { /* foto inválida */ }
    }
    y += 4
  })
  doc.save(`viaje_${fmtFechaCorta(v.inicio).replace(/\//g, '-')}_${(v.patente || 'sin-patente').replace(/\s/g, '')}.pdf`)
}

export async function enviarNovedad(n, v, wa) {
  const txt = textoNovedad(n, v)
  if (n.foto && navigator.canShare) {
    try {
      const blob = await (await fetch(n.foto)).blob()
      const f = new File([blob], 'novedad.jpg', { type: 'image/jpeg' })
      if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: txt }); return }
    } catch (e) { if (e.name === 'AbortError') return }
  }
  wa(txt + (n.foto ? '\n(📷 la foto queda guardada en el informe)' : ''))
}
