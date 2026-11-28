import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Centres an OpenStreetMap on the destination. Geocoding uses OpenStreetMap's Nominatim
// and is cached for the session. If it fails, the rest of the page still works.
export default function DestinationMap({ destination }: { destination: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    let map: L.Map | null = null;
    let cancelled = false;
    setState('loading');

    (async () => {
      try {
        const key = `wl_geo_${destination.toLowerCase()}`;
        let pos: [number, number] | null = null;
        const cached = sessionStorage.getItem(key);
        if (cached) {
          pos = JSON.parse(cached);
        } else {
          const r = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(destination)}`,
            { headers: { Accept: 'application/json' } }
          );
          const j = await r.json();
          if (!Array.isArray(j) || !j[0]) throw new Error('not found');
          pos = [parseFloat(j[0].lat), parseFloat(j[0].lon)];
          sessionStorage.setItem(key, JSON.stringify(pos));
        }
        if (cancelled || !ref.current || !pos) return;
        map = L.map(ref.current, { scrollWheelZoom: false }).setView(pos, 9);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);
        L.circleMarker(pos, { radius: 9, color: '#2D6F9C', fillColor: '#8CC6E6', fillOpacity: 0.9, weight: 3 })
          .addTo(map)
          .bindPopup(destination);
        setState('ready');
      } catch {
        if (!cancelled) setState('failed');
      }
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [destination]);

  return (
    <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/80">
      <div ref={ref} className="h-72 w-full bg-lagoon-50" aria-label={`Map of ${destination}`} />
      {state !== 'ready' && (
        <div className="absolute inset-0 grid place-items-center bg-lagoon-50/90 text-sm text-muted">
          {state === 'loading' ? 'Loading map' : 'The map is not available right now.'}
        </div>
      )}
    </div>
  );
}
