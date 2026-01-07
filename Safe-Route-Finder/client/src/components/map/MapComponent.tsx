import { MapContainer, TileLayer, Polyline, Marker, Popup, Circle, useMap, FeatureGroup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useState, useRef, useMemo } from "react";
import L from "leaflet";
import { getRoadRoutes, RouteInfo } from "@/services/routingService";
import { MOCK_RISK_ZONES, BALANCED_ROUTE_LANDMARKS } from "@/services/riskZoneService";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ShieldAlert, ShieldCheck, AlertTriangle } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";

// Custom icons
const createCustomIcon = (color: string) => {
  return L.divIcon({
    className: "custom-marker",
    html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
};

const createLandmarkIcon = (type: 'Danger' | 'Medium' | 'Safe') => {
  const colors = {
    Danger: "#ef4444",
    Medium: "#f59e0b",
    Safe: "#22c55e"
  };
  
  const icon = type === 'Danger' ? <ShieldAlert size={18} color="white" /> : 
               type === 'Medium' ? <AlertTriangle size={18} color="white" /> : 
               <ShieldCheck size={18} color="white" />;

  return L.divIcon({
    className: "landmark-marker",
    html: `<div style="background-color: ${colors[type]}; width: 32px; height: 32px; border-radius: 8px; display: flex; items-center; justify-content: center; border: 2px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.2);">${renderToStaticMarkup(icon)}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });
};

const startIcon = createCustomIcon("#22c55e"); // Green
const destIcon = createCustomIcon("#EF4444"); // Red

const userLocIcon = L.divIcon({
  className: "user-location-marker",
  html: `<div class="relative flex items-center justify-center">
          <div class="absolute h-8 w-8 bg-green-500/30 rounded-full animate-ping"></div>
          <div class="h-4 w-4 bg-green-600 rounded-full border-2 border-white shadow-lg"></div>
         </div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16]
});

// Dedicated Landmark Layer Component to ensure persistence
function PersistentLandmarks({ routes, selectedRouteIndex }: { routes: RouteInfo[], selectedRouteIndex: number }) {
  const map = useMap();
  const groupRef = useRef<L.FeatureGroup>(null);

  // Initialize Layer Group ONCE
  useEffect(() => {
    if (!groupRef.current) return;
    const group = groupRef.current;
    if (!map.hasLayer(group)) {
      group.addTo(map);
    }
    group.bringToFront();
    
    // Safety check to keep landmarks on top
    const interval = setInterval(() => {
      if (groupRef.current && map.hasLayer(groupRef.current)) {
        groupRef.current.bringToFront();
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [map]);

  const landmarkMarkers = useMemo(() => {
    const selectedRoute = routes[selectedRouteIndex];
    // Visibility logic: only visible when balanced route is selected
    const isVisible = selectedRoute && selectedRoute.type !== 'Safest';

    return BALANCED_ROUTE_LANDMARKS.map((zone) => {
      // Specified danger/safe landmarks are ALWAYS visible
      const isPermanentlyVisible = zone.id.startsWith('permanent-') || zone.id.startsWith('balanced-danger-landmark');
      const showMarker = isPermanentlyVisible || isVisible;

      return (
        <Marker 
          key={`landmark-${zone.id}`}
          position={zone.center}
          icon={createLandmarkIcon(zone.type)}
          zIndexOffset={5000}
          opacity={showMarker ? 1 : 0}
        >
          <Popup autoPan={false}>
            <div className="p-2 min-w-[200px]">
              <div className="flex items-center gap-2 mb-2">
                <div className={cn(
                  "p-1.5 rounded-md",
                  zone.type === 'Safe' ? "bg-green-100" : "bg-red-100"
                )}>
                  {zone.type === 'Safe' ? (
                    <ShieldCheck className="h-4 w-4 text-green-600" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-red-600" />
                  )}
                </div>
                <h3 className="font-bold text-sm leading-tight">
                  {zone.type === 'Safe' ? "Safe Area" : "Unsafe Area"}
                </h3>
              </div>
              <p className="text-xs text-slate-600 italic">"{zone.reason}"</p>
            </div>
          </Popup>
        </Marker>
      );
    });
  }, [routes, selectedRouteIndex]);

  return (
    <>
      <FeatureGroup ref={groupRef}>{landmarkMarkers}</FeatureGroup>
      {/* Circle visibility handled via pathOptions for persistence */}
      {BALANCED_ROUTE_LANDMARKS.map((zone) => {
        const selectedRoute = routes[selectedRouteIndex];
        const isVisible = selectedRoute && selectedRoute.type !== 'Safest';
        const isPermanentlyVisible = zone.id.startsWith('permanent-') || zone.id.startsWith('balanced-danger-landmark');
        const showCircle = isPermanentlyVisible || isVisible;

        return (
          <Circle 
            key={`circle-${zone.id}`}
            center={zone.center} 
            pathOptions={{ 
              fillColor: zone.type === 'Safe' ? '#22c55e' : '#ef4444', 
              color: zone.type === 'Safe' ? '#22c55e' : '#ef4444',
              weight: 2,
              fillOpacity: showCircle ? 0.2 : 0,
              opacity: showCircle ? 1 : 0,
              pane: 'overlayPane',
              interactive: false 
            }} 
            radius={zone.radius} 
          />
        );
      })}
    </>
  );
}

// MapUpdater now ONLY updates bounds when routes change, never re-renders map
function MapUpdater({ routes, center, selectedIndex }: { routes: RouteInfo[]; center: [number, number]; selectedIndex: number }) {
  const map = useMap();
  const [lastRouteHash, setLastRouteHash] = useState("");

  useEffect(() => {
    if (routes.length > 0 && routes[selectedIndex]) {
      const selectedRoute = routes[selectedIndex];
      const currentHash = selectedRoute.coordinates.length + "-" + (selectedRoute.coordinates[0]?.[0] || 0);
      
      if (currentHash !== lastRouteHash) {
        const bounds = L.latLngBounds(selectedRoute.coordinates);
        map.fitBounds(bounds, { padding: [70, 70], animate: true });
        setLastRouteHash(currentHash);
      }
    } else if (center && !lastRouteHash) {
      map.setView(center, 14);
    }
  }, [routes, center, map, lastRouteHash, selectedIndex]);
  
  return null;
}

interface MapComponentProps {
  fromLocation: [number, number] | null;
  toLocation: [number, number] | null;
  onRoutesUpdate?: (routes: RouteInfo[]) => void;
  selectedRouteIndex?: number;
}

export default function MapComponent({ 
  fromLocation, 
  toLocation, 
  onRoutesUpdate,
  selectedRouteIndex = 0 
}: MapComponentProps) {
  const mapRef = useRef<L.Map | null>(null);
  const defaultCenter: [number, number] = [17.4483, 78.3915]; // Hyderabad center (Hitech City area)
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [routes, setRoutes] = useState<RouteInfo[]>([]);
  const [navPoint, setNavPoint] = useState<[number, number] | null>(null);
  const [navInstruction, setNavInstruction] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  // Persistent Geolocation - Non-blocking
  useEffect(() => {
    if (!("geolocation" in navigator)) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
      },
      (err) => {
        console.warn("GPS Warning (Non-blocking):", err.message);
        // Silently fail, we already have a default or user-selected location
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Fetch Routes - Decoupled from GPS status
  useEffect(() => {
    const start = fromLocation || userLocation || defaultCenter;
    if (start && toLocation) {
      (async () => {
        try {
          const routesData = await getRoadRoutes(start, toLocation);
          const enriched = routesData.map(route => ({
            ...route,
            explanation: route.type === 'Safest' 
              ? "Safe path avoiding all isolated high-risk corridors."
              : "Balanced route with potential hazards in isolated segments."
          }));
          setRoutes(enriched);
          onRoutesUpdate?.(enriched);
        } catch (error) {
          console.error("Routing error:", error);
        }
      })();
    }
  }, [fromLocation, toLocation, userLocation, onRoutesUpdate]);

  return (
    <div className="w-full h-full relative overflow-hidden bg-slate-50">
      {/* MapContainer with FIXED key and persistent refs */}
      <MapContainer 
        center={userLocation || fromLocation || defaultCenter} 
        zoom={14} 
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
        whenReady={(e: any) => { mapRef.current = e.target; }}
      >
        <MapUpdater routes={routes} center={userLocation || fromLocation || defaultCenter} selectedIndex={selectedRouteIndex} />
        
        <TileLayer
          attribution='&copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        {userLocation && (
          <Marker position={userLocation} icon={userLocIcon} zIndexOffset={10000}>
            <Popup>Current GPS Position</Popup>
          </Marker>
        )}

        {/* Persistent Landmark Layer */}
        <PersistentLandmarks routes={routes} selectedRouteIndex={selectedRouteIndex} />

        {/* Routes Polyline Layer */}
        {routes.map((route, idx) => {
          const isSelected = idx === selectedRouteIndex;
          return (
            <Polyline 
              key={`route-${idx}-${route.type}`}
              positions={route.coordinates} 
              pathOptions={{ 
                color: route.type === 'Safest' ? '#22c55e' : '#3b82f6', 
                weight: 8, 
                opacity: isSelected ? 1 : 0.4, 
                lineCap: 'round',
                dashArray: route.type === 'Safest' ? '' : '10, 15'
              }} 
            />
          );
        })}

        {fromLocation && <Marker position={fromLocation} icon={startIcon} zIndexOffset={1500} />}
        {toLocation && <Marker position={toLocation} icon={destIcon} zIndexOffset={1500} />}
      </MapContainer>
    </div>
  );
}
