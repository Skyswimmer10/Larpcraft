export const STREET_MAP_LAT_LIMIT = 85.05112878;
export const STREET_MAP_DEFAULT = { lat: 56.9496, lon: 24.1052, zoom: 16 };
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const wrapLongitude = longitude => ((longitude + 180) % 360 + 360) % 360 - 180;

export function normalizeStreetMap(osm = {}) {
  return { ...osm,
    lat: clamp(Number.isFinite(osm.lat) ? osm.lat : STREET_MAP_DEFAULT.lat, -STREET_MAP_LAT_LIMIT, STREET_MAP_LAT_LIMIT),
    lon: wrapLongitude(Number.isFinite(osm.lon) ? osm.lon : STREET_MAP_DEFAULT.lon),
    zoom: clamp(Math.round(Number.isFinite(osm.zoom) ? osm.zoom : STREET_MAP_DEFAULT.zoom), 3, 19),
  };
}

const worldPoint = osm => {
  const size = 256 * 2 ** osm.zoom, rad = osm.lat * Math.PI / 180;
  return { x: (osm.lon + 180) / 360 * size, y: (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * size };
};
const worldCenter = (x, y, osm) => {
  const size = 256 * 2 ** osm.zoom;
  return normalizeStreetMap({ ...osm, lon: x / size * 360 - 180,
    lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * clamp(y, 0, size) / size))) * 180 / Math.PI });
};

export function panStreetMap(view, dx, dy) {
  const osm = normalizeStreetMap(view), center = worldPoint(osm);
  return worldCenter(center.x + dx, center.y + dy, osm);
}

// Keep the geographic point beneath the mouse at the same screen position.
export function zoomStreetMap(view, change, offset = { x: 0, y: 0 }) {
  const osm = normalizeStreetMap(view), zoom = clamp(osm.zoom + change, 3, 19);
  if (zoom === osm.zoom) return osm;
  const center = worldPoint(osm), ratio = 2 ** (zoom - osm.zoom);
  return worldCenter((center.x + offset.x) * ratio - offset.x, (center.y + offset.y) * ratio - offset.y, { ...osm, zoom });
}

export function parseStreetMapCoordinates(text) {
  const parts = text.trim().split(/[,;\s]+/);
  if (parts.length !== 2 || parts.some(value => !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))) return { error: 'Enter latitude, longitude using decimal degrees.' };
  const [lat, lon] = parts.map(Number);
  if (!Number.isFinite(lat) || Math.abs(lat) > STREET_MAP_LAT_LIMIT) return { error: 'Latitude must be between −85.0511 and 85.0511 for the street map.' };
  if (!Number.isFinite(lon) || Math.abs(lon) > 180) return { error: 'Longitude must be between −180 and 180.' };
  return { lat, lon };
}
