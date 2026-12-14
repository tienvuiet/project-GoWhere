import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export function LocationMap({
  lat,
  lng,
  move,
}: {
  lat: string
  lng: string
  move?: (lat: string, lng: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const marker = useRef<L.Marker | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const change = useRef(move)
  change.current = move
  useEffect(() => {
    const node = ref.current!
    const instance = L.map(node, { scrollWheelZoom: false, zoomControl: false, attributionControl: false })
    map.current = instance
    L.control.zoom({ zoomInTitle: 'Phóng to', zoomOutTitle: 'Thu nhỏ' }).addTo(instance)
    L.control.attribution({ prefix: false }).addTo(instance)
    const timeout = setTimeout(() => setState((s) => (s === 'loading' ? 'error' : s)), 8000)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Cộng đồng OpenStreetMap</a>',
    })
      .on('tileerror', () => setState('error'))
      .on('tileload', () => setState('ready'))
      .addTo(instance)
    const pin = L.marker([0, 0], {
      draggable: !!change.current,
      title: 'Vị trí địa điểm',
      alt: 'Vị trí địa điểm',
      icon: L.divIcon({ className: 'pl-pin', iconSize: [30, 30], iconAnchor: [15, 30] }),
    }).addTo(instance)
    marker.current = pin
    const update = (pos: L.LatLng) => change.current?.(pos.lat.toFixed(6), pos.wrap().lng.toFixed(6))
    pin.on('dragend', () => update(pin.getLatLng()))
    instance.on('click', (e) => update(e.latlng))
    const observer = new ResizeObserver(() => instance.invalidateSize())
    observer.observe(node)
    return () => {
      clearTimeout(timeout)
      observer.disconnect()
      instance.remove()
    }
  }, [])
  useEffect(() => {
    if (!lat || !lng || !(Math.abs(+lat) <= 90 && Math.abs(+lng) <= 180)) return
    map.current?.setView([+lat, +lng], map.current.getZoom() || 15, { animate: false })
    marker.current?.setLatLng([+lat, +lng])
  }, [lat, lng])
  return (
    <div className="pl-map">
      <div ref={ref} role="region" aria-label="Bản đồ địa điểm" />
      {state === 'loading' && <small role="status">Đang tải bản đồ…</small>}
      {state === 'error' && (
        <small role="alert">Không tải được bản đồ. Kiểm tra kết nối hoặc nhập tọa độ trực tiếp.</small>
      )}
    </div>
  )
}
