export type WorldMapView =
  | 'World'
  | 'Europe'
  | 'Asia'
  | 'Africa'
  | 'North America'
  | 'South America'
  | 'Oceania'
  | 'Antarctica'
  | 'Slovenia';

type CameraView = { center: [number, number]; zoom: number };

// Pogledi so nastavljeni za zemljevid v obliki globusa na običajnem zaslonu
export const WORLD_MAP_VIEWS: Record<WorldMapView, CameraView> = {
  World: { center: [15, 25], zoom: 1.6 },
  Europe: { center: [4, 52.5], zoom: 3.6 },
  Asia: { center: [90, 35], zoom: 2.4 },
  Africa: { center: [20, 2], zoom: 2.6 },
  'North America': { center: [-100, 45], zoom: 2.5 },
  'South America': { center: [-60, -20], zoom: 2.6 },
  Oceania: { center: [145, -25], zoom: 2.7 },
  Antarctica: { center: [0, -80], zoom: 2.2 },
  Slovenia: { center: [14.9, 46.12], zoom: 7.1 },
};
