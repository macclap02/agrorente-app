import React, { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

interface LocationPickerProps {
    onLocationSelect: (lat: number, lng: number) => void;
    initialLat?: number;
    initialLng?: number;
}

const LocationPicker = ({ onLocationSelect, initialLat = 14.692, initialLng = -17.447 }: LocationPickerProps) => {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstance = useRef<L.Map | null>(null);
    const markerInstance = useRef<L.Marker | null>(null);

    useEffect(() => {
        if (!mapContainerRef.current || mapInstance.current) return;

        // Initialize map
        const map = L.map(mapContainerRef.current, {
            center: [initialLat, initialLng],
            zoom: 4, // Zoomed out a bit to see context
            minZoom: 3,
            maxBounds: [
                [38.0, -20.0], // North West (Europe/Atlantic)
                [-35.0, 55.0]  // South East (Indian Ocean)
            ],
            maxBoundsViscosity: 1.0,
            scrollWheelZoom: false
        });

        // Add TileLayer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        // Handle click events
        map.on('click', (e: L.LeafletMouseEvent) => {
            const { lat, lng } = e.latlng;

            if (markerInstance.current) {
                markerInstance.current.setLatLng(e.latlng);
            } else {
                markerInstance.current = L.marker(e.latlng, { icon: DefaultIcon }).addTo(map);
            }

            onLocationSelect(lat, lng);
        });

        mapInstance.current = map;

        // Cleanup
        return () => {
            if (mapInstance.current) {
                mapInstance.current.remove();
                mapInstance.current = null;
            }
        };
    }, [initialLat, initialLng, onLocationSelect]);

    return (
        <div className="h-64 w-full rounded-xl overflow-hidden border-2 border-slate-200 shadow-inner relative z-0">
            <div ref={mapContainerRef} style={{ height: '100%', width: '100%' }} />
            <div className="absolute bottom-2 right-2 bg-white/90 px-3 py-1 text-xs font-bold text-slate-500 rounded-md z-[1000] pointer-events-none border border-slate-200 shadow-sm">
                Cliquez pour placer le repère
            </div>
        </div>
    );
};

export default LocationPicker;
