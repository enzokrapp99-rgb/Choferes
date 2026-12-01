import { useEffect, useState } from 'react'

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
export const norm = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const fmtHora = (t) => (t ? new Date(t).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) : '--:--')
export const fmtFecha = (t) => new Date(t).toLocaleDateString('es-AR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })
export const fmtFechaCorta = (t) => new Date(t).toLocaleDateString('es-AR')
export const dur = (ms) => {
  if (ms == null || ms < 0) return '-'
  const m = Math.round(ms / 60000)
  return m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}min` : `${m} min`
}
export const mapsLink = (lat, lng) => `https://maps.google.com/?q=${lat},${lng}`
export const dirUrl = (c) =>
  c.lat != null && c.lng != null
    ? `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.nombre + ' Argentina')}`

export const abrir = (url) => {
  const w = window.open(url, '_blank')
  if (!w) window.location.href = url
}
export const wa = (text) => abrir('https://wa.me/?text=' + encodeURIComponent(text))

const MOTIVOS = {
  1: 'Permiso de ubicación denegado. Activalo para este sitio en los ajustes del navegador y del teléfono.',
  2: 'El dispositivo no pudo determinar la ubicación (probá al aire libre o con datos/Wi-Fi activados).',
  3: 'Se agotó el tiempo esperando el GPS.'
}
const pedir = (alta) =>
  new Promise((res, rej) =>
    navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: alta, timeout: alta ? 12000 : 20000, maximumAge: alta ? 10000 : 120000 })
  )
export const getPos = async () => {
  getPos.error = ''
  if (!navigator.geolocation) { getPos.error = 'Este navegador no soporta ubicación.'; return null }
  let err
  for (const alta of [true, false]) {
    try {
      const p = await pedir(alta)
      return { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }
    } catch (e) {
      err = e
      if (e.code === 1) break
    }
  }
  getPos.error = MOTIVOS[err?.code] || 'Error de ubicación desconocido.'
  return null
}

export function parseMapsLink(s = '') {
  let t = s
  try { t = decodeURIComponent(s) } catch { /* ignore */ }
  const pats = [
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&](?:q|ll|query|destination|center)=\+?(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)/,
    /^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/
  ]
  for (const p of pats) {
    const m = t.match(p)
    if (m) {
      const lat = +m[1], lng = +m[2]
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng }
    }
  }
  return null
}

export function compressImage(file, max = 900, q = 0.6) {
  return new Promise((res, rej) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s)
      c.height = Math.round(img.height * s)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      res(c.toDataURL('image/jpeg', q))
    }
    img.onerror = rej
    img.src = url
  })
}

let warned = false
export function useLS(key, init) {
  const mk = () => (typeof init === 'function' ? init() : init)
  const [v, setV] = useState(() => {
    try {
      const r = localStorage.getItem(key)
      return r != null ? JSON.parse(r) : mk()
    } catch { return mk() }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(v)) }
    catch (e) {
      if (!warned) { warned = true; alert('Memoria del teléfono llena: no se pudo guardar. Exportá/borrá viajes viejos del Historial.') }
    }
  }, [key, v])
  return [v, setV]
}

export function downloadBlob(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

const rad = (x) => (x * Math.PI) / 180
export const distM = (a, b) => {
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371000 * 2 * Math.asin(Math.sqrt(h))
}
// Cliente guardado más cercano (funciona sin internet). Devuelve { nombre, m } o null.
export function cercano(pos, clientes, max = 400) {
  let best = null
  for (const c of clientes) {
    if (c.lat == null || c.lng == null) continue
    const m = distM(pos, { lat: +c.lat, lng: +c.lng })
    if (m <= max && (!best || m < best.m)) best = { nombre: c.nombre, m: Math.round(m) }
  }
  return best
}
// Nombre del lugar / dirección por internet (OpenStreetMap Nominatim). null si no hay datos o sin conexión.
export async function lugar(pos, ms = 8000) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), ms)
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=es&lat=${pos.lat}&lon=${pos.lng}`, { signal: ctl.signal })
    if (!r.ok) return null
    const d = await r.json()
    const a = d.address || {}
    const calle = [a.road, a.house_number].filter(Boolean).join(' ')
    const zona = a.suburb || a.village || a.town || a.city || a.municipality || a.county
    const nombre = d.name && d.name !== a.road ? d.name : ''
    return [nombre, calle, zona].filter(Boolean).join(', ') || null
  } catch { return null } finally { clearTimeout(t) }
}
