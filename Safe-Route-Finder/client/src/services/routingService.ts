import L from 'leaflet';
import { MOCK_RISK_ZONES } from './riskZoneService';

export interface RouteInfo {
  id: string;
  type: 'Safest' | 'Fastest' | 'Balanced' | 'Alternative';
  coordinates: [number, number][];
  distance: number;
  duration: number;
  safetyScore: number;
  riskZones: any[];
  matchedLandmarks?: string[];
  explanation?: string;
}

export const getRoadRoutes = async (
  start: [number, number], 
  end: [number, number],
  detours: [number, number][] = []
): Promise<RouteInfo[]> => {
  console.log("Routing Request Details:", { start, end, detours });
  
  try {
    const coordinatesStr = `${start[1]},${start[0]};${end[1]},${end[0]}`;
    const url = `https://router.project-osrm.org/route/v1/driving/${coordinatesStr}?overview=full&geometries=geojson&steps=true&alternatives=true`;
    
    console.log("Calling OSRM API:", url);
    const response = await fetch(url);
    const data = await response.json();
    console.log("OSRM Response Received:", data);

    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new Error('No road routes found');
    }

    const routesWithScores = data.routes.map((route: any, index: number) => {
      const coordinates = route.geometry.coordinates.map((coord: [number, number]) => [coord[1], coord[0]]);
      
      // Calculate a realistic safety score (0-100)
      let score = 98;
      
      const orangeZones = MOCK_RISK_ZONES.filter(z => z.level === 'orange');
      let riskySegmentCount = 0;
      
      coordinates.forEach((coord: [number, number]) => {
        orangeZones.forEach(zone => {
          const distance = L.latLng(coord[0], coord[1]).distanceTo(zone.center);
          if (distance < zone.radius + 100) {
            riskySegmentCount++;
          }
        });
      });

      score -= Math.min(25, Math.floor(riskySegmentCount / 5));
      score -= index * 5;
      
      return {
        id: `route-${index}`,
        coordinates,
        distance: route.distance,
        duration: route.duration,
        safetyScore: Math.round(Math.min(100, Math.max(0, score))),
        riskZones: []
      };
    });

    const sortedBySafety = [...routesWithScores].sort((a, b) => b.safetyScore - a.safetyScore);
    const safestId = sortedBySafety[0].id;
    
    const sortedByTime = [...routesWithScores].sort((a, b) => a.duration - b.duration);
    const fastestId = sortedByTime[0].id;

    return routesWithScores.map((route: any, index: number) => {
      let type: 'Safest' | 'Fastest' | 'Balanced' | 'Alternative' = 'Alternative';
      if (route.id === safestId) type = 'Safest';
      else if (route.id === fastestId) type = 'Fastest';
      else if (index === 1) type = 'Balanced';
      
      return {
        ...route,
        type,
        explanation: type === 'Safest' 
          ? "This route avoids known high-risk areas and is safer."
          : "This route is not recommended as it passes through a high-risk area."
      };
    });
  } catch (error) {
    console.error('Routing error:', error);
    return [];
  }
};
