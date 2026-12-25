import React, { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapPin, Navigation } from 'lucide-react';
import type { Organization } from '../../types/directory';
import { formatDistance } from '../../utils/distanceCalculator';

interface DirectoryMapViewProps {
  organizations: Organization[];
  onRequestQuote: (org: Organization) => void;
  userLocation?: { lat: number; lng: number } | null;
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getMarkerColor(org: Organization): string {
  if (org.is_premium) return '#d97706'; // Amber Elite
  if (org.id.startsWith('static-')) return '#059669'; // Emerald Verified/Institutional
  if (org.id.startsWith('wd-')) return '#7c3aed'; // Purple Wikidata
  if (org.id.startsWith('osm-')) return '#475569'; // Slate OSM
  return '#10b981';
}

function createPinIcon(color: string) {
  return L.divIcon({
    className: 'agrorente-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 4px 10px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
}

export const DirectoryMapView: React.FC<DirectoryMapViewProps> = ({
  organizations,
  onRequestQuote,
  userLocation,
}) => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const mappedOrgs = useMemo(
    () =>
      organizations.filter(
        (org) =>
          typeof org.latitude === 'number' &&
          typeof org.longitude === 'number' &&
          Number.isFinite(org.latitude) &&
          Number.isFinite(org.longitude)
      ),
    [organizations]
  );

  // Initialisation unique de la carte Leaflet
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [8.5, 1.5], // Afrique de l'Ouest centrée
      zoom: 5,
      minZoom: 3,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Mise à jour dynamique des marqueurs
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const bounds: [number, number][] = [];

    if (userLocation) {
      const userIcon = L.divIcon({
        className: 'agrorente-user-pin',
        html: `<div style="width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(37,99,235,0.25);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .bindPopup('<strong>Votre position</strong>')
        .addTo(layer);
      bounds.push([userLocation.lat, userLocation.lng]);
    }

    mappedOrgs.forEach((org) => {
      const lat = org.latitude!;
      const lng = org.longitude!;
      bounds.push([lat, lng]);

      const marker = L.marker([lat, lng], { icon: createPinIcon(getMarkerColor(org)) });

      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '210px';
      popupEl.innerHTML = `
        <div style="font-family:system-ui,sans-serif;line-height:1.35;">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#059669;margin-bottom:2px;">
            ${escapeHtml(org.type?.name || 'Partenaire Agricole')}${org.is_premium ? ' · ⭐ Elite' : ''}
          </div>
          <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:4px;">
            ${escapeHtml(org.name)}
          </div>
          <div style="font-size:11px;color:#475569;margin-bottom:8px;">
            📍 ${escapeHtml(org.location)} (${escapeHtml(org.country)})${
              org.distance !== undefined ? ` · ${escapeHtml(formatDistance(org.distance))}` : ''
            }
          </div>
          <div style="display:flex;gap:6px;">
            <button data-action="detail" style="flex:1;padding:6px 8px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-size:11px;font-weight:700;cursor:pointer;">
              Fiche
            </button>
            <button data-action="quote" style="flex:1;padding:6px 8px;border-radius:8px;border:none;background:#059669;color:#ffffff;font-size:11px;font-weight:700;cursor:pointer;">
              Devis B2B
            </button>
          </div>
        </div>
      `;

      popupEl.querySelector('[data-action="detail"]')?.addEventListener('click', () => {
        navigate(`/directory/${org.id}`);
      });
      popupEl.querySelector('[data-action="quote"]')?.addEventListener('click', () => {
        onRequestQuote(org);
      });

      marker.bindPopup(popupEl);
      marker.addTo(layer);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 10);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    }
  }, [mappedOrgs, userLocation, navigate, onRequestQuote]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
          <MapPin className="h-4 w-4 text-emerald-600" />
          <span>
            {mappedOrgs.length} acteur{mappedOrgs.length > 1 ? 's' : ''} géolocalisé
            {mappedOrgs.length > 1 ? 's' : ''} sur la carte
          </span>
          {organizations.length > mappedOrgs.length && (
            <span className="text-slate-400 font-normal">
              ({organizations.length - mappedOrgs.length} sans coordonnées GPS)
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> Elite
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Certifié / Institution
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600" /> OpenStreetMap
          </span>
          {userLocation && (
            <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
              <Navigation className="h-3 w-3" /> Vous
            </span>
          )}
        </div>
      </div>

      <div className="h-[520px] w-full rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg relative z-0">
        <div ref={containerRef} className="w-full h-full" />
      </div>
    </div>
  );
};

export default DirectoryMapView;
