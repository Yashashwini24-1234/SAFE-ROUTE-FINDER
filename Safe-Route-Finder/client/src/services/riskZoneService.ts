import { RouteInfo } from "./routingService";

export interface RiskZone {
  id: string;
  center: [number, number];
  radius: number;
  level: 'green' | 'yellow' | 'orange' | 'red';
  landmark: string;
  reason: string;
  type: 'Danger' | 'Medium' | 'Safe';
}

const NYC_MOCK_ZONES: RiskZone[] = [
  {
    id: 'nyc-1',
    center: [40.730610, -73.935242],
    radius: 500,
    level: 'orange',
    landmark: 'Green Point Ave',
    reason: 'Poor lighting and low visibility',
    type: 'Danger'
  }
];

// SIMPLIFIED STATIC landmarks near BALANCED route
export const SIDDIPET_CORRIDOR_LANDMARKS: RiskZone[] = [
  {
    id: 'permanent-safe-landmark',
    center: [17.7048, 78.6101],
    radius: 600,
    level: 'green',
    landmark: 'Vantimamidi Safe Zone',
    reason: 'This stretch is well-lit, has regular traffic movement, and nearby police patrol.',
    type: 'Safe'
  },
  {
    id: 'balanced-danger-landmark-1',
    center: [17.8521, 78.5987],
    radius: 700,
    level: 'red',
    landmark: 'Tupran Junction',
    reason: 'Accident-prone junction on alternate rural road with sharp curves and low visibility',
    type: 'Danger'
  },
  {
    id: 'balanced-danger-landmark-2',
    center: [17.9274, 78.5529],
    radius: 700,
    level: 'red',
    landmark: 'Ramayampet Stretch',
    reason: 'Poorly lit rural stretch with minimal lighting and pedestrian safety risks',
    type: 'Danger'
  },
  {
    id: 'balanced-danger-landmark-3',
    center: [18.0046, 78.6162],
    radius: 700,
    level: 'red',
    landmark: 'Dubbak Zone',
    reason: 'Low surveillance zone with limited CCTV coverage and delayed emergency access',
    type: 'Danger'
  }
];

// BALANCED route specific landmarks
export const BALANCED_ROUTE_LANDMARKS: RiskZone[] = [
  {
    id: 'permanent-danger-landmark',
    center: [17.39, 78.36],
    radius: 600,
    level: 'red',
    landmark: 'Accident-Prone Zone',
    reason: 'Accident-prone area with poor street lighting and no CCTV coverage.',
    type: 'Danger'
  }
];

// Combine all mock data
export const MOCK_RISK_ZONES: RiskZone[] = [
  ...NYC_MOCK_ZONES,
  ...SIDDIPET_CORRIDOR_LANDMARKS,
  ...BALANCED_ROUTE_LANDMARKS
];

// Re-export BALANCED_ROUTE_LANDMARKS with all permanent landmarks added
[...SIDDIPET_CORRIDOR_LANDMARKS].forEach(landmark => {
  if (!BALANCED_ROUTE_LANDMARKS.find(l => l.id === landmark.id)) {
    BALANCED_ROUTE_LANDMARKS.push(landmark);
  }
});
