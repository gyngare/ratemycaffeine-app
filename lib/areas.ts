/** Jakarta Selatan launch areas. Centers are approximate neighborhood midpoints. */
export type Area = {
  id: string;
  name: string;
  lat: number;
  lng: number;
};

export const AREAS: Area[] = [
  { id: "senopati", name: "Senopati", lat: -6.2297, lng: 106.8089 },
  { id: "scbd", name: "SCBD", lat: -6.2253, lng: 106.8074 },
  { id: "kemang", name: "Kemang", lat: -6.2607, lng: 106.8136 },
  { id: "blok-m", name: "Blok M", lat: -6.2441, lng: 106.8 },
  { id: "cipete", name: "Cipete", lat: -6.27, lng: 106.7985 },
  { id: "gandaria", name: "Gandaria", lat: -6.244, lng: 106.784 },
  { id: "pondok-indah", name: "Pondok Indah", lat: -6.265, lng: 106.784 },
  { id: "kuningan", name: "Kuningan", lat: -6.2297, lng: 106.827 },
  { id: "tebet", name: "Tebet", lat: -6.2264, lng: 106.852 },
];

export const areaName = (id: string) =>
  AREAS.find((a) => a.id === id)?.name ?? id;

/** Distance in meters (haversine). */
export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371e3;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function nearestArea(lat: number, lng: number): Area {
  return AREAS.reduce((best, a) =>
    distanceM(lat, lng, a.lat, a.lng) < distanceM(lat, lng, best.lat, best.lng) ? a : best
  );
}
