import MapComponent from "@/components/map/MapComponent";
import { GeminiDrawer } from "@/components/chat/GeminiDrawer";
import { SafetyBadge } from "@/components/ui/SafetyBadge";
import { VoiceInput } from "@/components/ui/VoiceInput";
import { useToast } from "@/hooks/use-toast";
import { MapPin, Clock, Ruler, ShieldCheck, ShieldAlert, Zap as ZapIcon, Info, Star } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { geocodeAddress } from "@/services/geocodingService";
import { cn } from "@/lib/utils";
import { RouteInfo } from "@/services/routingService";
import { MOCK_RISK_ZONES } from "@/services/riskZoneService";
import L from "leaflet";

export default function Home() {
  const { toast } = useToast();
  const [fromAddress, setFromAddress] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [fromLocation, setFromLocation] = useState<[number, number] | null>(null);
  const [toLocation, setToLocation] = useState<[number, number] | null>(null);
  const [routes, setRoutes] = useState<RouteInfo[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

  useEffect(() => {
    // Start with current location as "From" and setup tracking
    if ("geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition((pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);
        if (!fromLocation && fromAddress === "") {
          setFromLocation(coords);
          setFromAddress("Current Location");
        }
      }, (err) => console.error(err), { enableHighAccuracy: true });
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [fromLocation, fromAddress]);

  // Proximity Alert System
  useEffect(() => {
    if (!userLocation) return;

    const dangerZones = MOCK_RISK_ZONES.filter(z => z.type === 'Danger');
    dangerZones.forEach(zone => {
      const distance = L.latLng(userLocation).distanceTo(zone.center);
      // Assuming walking speed (~5km/h), 5 minutes is roughly 400m
      if (distance < zone.radius + 400 && distance > zone.radius) {
        toast({
          variant: "destructive",
          title: "Safety Alert",
          description: `Approaching ${zone.landmark}. Stay alert - danger area ahead in 5 minutes.`,
          duration: 10000,
        });
      }
    });
  }, [userLocation, toast]);

  const handleGetRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const start = fromLocation || userLocation;
    
    if ((fromAddress === "Current Location" || !fromAddress) && !userLocation) {
      toast({
        title: "Fetching Location",
        description: "Fetching your location. Please wait a moment.",
      });
      return;
    }
    
    if (!toAddress.trim()) {
      setError("Please enter a destination.");
      return;
    }

    console.log("Routing Triggered:", { 
      from: fromAddress || "Current Location",
      fromCoords: start,
      to: toAddress,
    });

    setIsSearching(true);
    setRoutes([]);
    setSelectedRouteIndex(0);

    try {
      const fromResult = fromAddress === "Current Location" || !fromAddress
        ? { lat: start?.[0] || 0, lon: start?.[1] || 0 }
        : await geocodeAddress(fromAddress);
        
      const toResult = await geocodeAddress(toAddress);

      if (fromResult && toResult && fromResult.lat !== 0) {
        setFromLocation([fromResult.lat, fromResult.lon]);
        setToLocation([toResult.lat, toResult.lon]);
        toast({
          title: "Comparing Routes",
          description: "Generating multiple road-accurate paths for your safety...",
        });
      } else {
        setError("Unable to calculate route. Please check your addresses.");
      }
    } catch (error) {
      console.error("Route API error:", error);
      setError("Unable to calculate route. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const isRouteDisabled = isSearching || !toAddress.trim();

  const handleVoiceTranscript = (text: string) => {
    setToAddress(text);
    toast({
      title: "Destination Updated",
      description: `Target set to: ${text}`,
    });
  };

  const handleRoutesUpdate = (newRoutes: RouteInfo[]) => {
    setRoutes(newRoutes);
    // Automatically highlight the safest route by default
    const safestIndex = newRoutes.findIndex(r => r.type === 'Safest');
    if (safestIndex !== -1) {
      setSelectedRouteIndex(safestIndex);
    } else {
      setSelectedRouteIndex(0);
    }
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-background">
      {/* Search Overlay */}
      <div className="absolute top-0 right-0 z-10 p-4 pt-10 pointer-events-none">
        <div className="w-80 flex flex-col gap-3 pointer-events-auto">
          <div className="flex justify-between items-center px-1">
            <h1 className="text-xl font-bold text-primary tracking-tight">SafeRoute</h1>
            <SafetyBadge score={routes[selectedRouteIndex]?.safetyScore || 92} />
          </div>

          <form onSubmit={handleGetRoute} className="flex flex-col gap-2 p-3 glass-panel rounded-2xl shadow-xl">
            <div className="relative flex items-center">
              <MapPin className="absolute left-3 h-4 w-4 text-green-500" />
              <Input
                placeholder={userLocation ? "Current Location" : "From: Hyderabad (Default)"}
                value={fromAddress}
                onChange={(e) => setFromAddress(e.target.value)}
                className="pl-10 h-10 text-sm bg-slate-50 border-0 focus-visible:ring-1"
              />
            </div>
            <div className="relative flex items-center">
              <MapPin className="absolute left-3 h-4 w-4 text-red-500" />
              <Input
                placeholder="To address"
                value={toAddress}
                onChange={(e) => setToAddress(e.target.value)}
                className="pl-10 h-10 text-sm bg-slate-50 border-0 focus-visible:ring-1"
              />
            </div>
            {error && (
              <div className="text-[10px] text-red-500 font-bold px-1 py-0.5 bg-red-50 rounded border border-red-100">
                {error}
              </div>
            )}
            <Button 
              type="submit" 
              className={cn(
                "h-10 rounded-xl text-sm font-semibold shadow-md transition-all",
                isSearching && "animate-pulse"
              )}
              disabled={isRouteDisabled}
            >
              {isSearching ? (
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Searching...
                </div>
              ) : "Get Route"}
            </Button>
          </form>

          {/* Route Options */}
          {routes.length > 0 && (
            <div className="flex flex-col gap-2 max-h-[40vh] overflow-y-auto no-scrollbar">
              {routes.map((route, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedRouteIndex(idx)}
                  className={cn(
                    "flex flex-col gap-2 p-3 glass-panel rounded-2xl shadow-md text-left transition-all border-2",
                    selectedRouteIndex === idx ? "border-primary bg-primary/5" : "border-transparent opacity-80 hover:opacity-100"
                  )}
                >
                  <div className="flex justify-between items-center">
                    <span className={cn(
                      "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full",
                      route.type === 'Safest' ? "bg-green-100 text-green-700" :
                      route.type === 'Fastest' ? "bg-blue-100 text-blue-700" :
                      "bg-slate-100 text-slate-700"
                    )}>
                      {route.type}
                    </span>
                    <div className="flex items-center gap-1 text-[10px] font-bold text-primary">
                      <Star className="h-3 w-3 fill-primary" />
                      {route.safetyScore}/100
                    </div>
                  </div>
                  <div className="flex justify-around items-center pt-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Ruler className="h-3 w-3 text-slate-400" />
                      {(route.distance / 1000).toFixed(1)} km
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {Math.round(route.duration / 60)} min
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Legend */}
          <div className="p-3 glass-panel rounded-2xl shadow-lg flex flex-col gap-2">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400 mb-1">
              <span>Safety Legend</span>
              <Info className="h-3 w-3" />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-[#4CAF50]" />
                <span className="text-[10px] font-medium">Safe</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-[#FFC107]" />
                <span className="text-[10px] font-medium">Caution</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-[#FF9800]" />
                <span className="text-[10px] font-medium">Avoid</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Map Layer */}
      <div className="absolute inset-0 z-0">
        <MapComponent 
          fromLocation={fromLocation} 
          toLocation={toLocation} 
          onRoutesUpdate={handleRoutesUpdate}
          selectedRouteIndex={selectedRouteIndex}
        />
      </div>

      {/* Voice Control */}
      <div className="absolute bottom-8 right-4 z-10">
        <VoiceInput onTranscript={handleVoiceTranscript} />
      </div>

      <GeminiDrawer availableRoutes={routes} />
    </div>
  );
}
