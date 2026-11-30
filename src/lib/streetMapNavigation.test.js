import { describe, expect, it } from 'vitest';
import { normalizeStreetMap, panStreetMap, parseStreetMapCoordinates, STREET_MAP_LAT_LIMIT, zoomStreetMap } from './streetMapNavigation.js';
import { mapPointToGeo } from './locationAnnotations.js';

const view = { lat: 56.9496, lon: 24.1052, zoom: 16 };
describe('street map navigation', () => {
  it('pans geographically in each arrow-key direction without changing zoom', () => {
    expect(panStreetMap(view, 128, 0).lon).toBeGreaterThan(view.lon);
    expect(panStreetMap(view, -128, 0).lon).toBeLessThan(view.lon);
    expect(panStreetMap(view, 0, -128).lat).toBeGreaterThan(view.lat);
    expect(panStreetMap(view, 0, 128).lat).toBeLessThan(view.lat);
    expect(panStreetMap(view, 128, 0).zoom).toBe(16);
  });

  it('retains the geographic point under an off-center mouse cursor when zooming in and out', () => {
    const size = { w: 800, h: 400 }, point = { x: 120, y: 22.5 };
    const before = mapPointToGeo(point, view, size);
    const zoomed = zoomStreetMap(view, 1, { x: 200, y: -100 });
    const after = mapPointToGeo(point, zoomed, size);
    expect(zoomed.zoom).toBe(17);
    expect(after.lat).toBeCloseTo(before.lat, 10);
    expect(after.lon).toBeCloseTo(before.lon, 10);
    const restored = zoomStreetMap(zoomed, -1, { x: 200, y: -100 });
    expect(restored.lat).toBeCloseTo(view.lat, 10);
    expect(restored.lon).toBeCloseTo(view.lon, 10);
  });

  it('enforces the supported zoom and Mercator limits and wraps at the date line', () => {
    expect(zoomStreetMap({ ...view, zoom: 19 }, 1).zoom).toBe(19);
    expect(zoomStreetMap({ ...view, zoom: 3 }, -1).zoom).toBe(3);
    expect(normalizeStreetMap({ lat: 90, lon: 181, zoom: 25 })).toEqual({ lat: STREET_MAP_LAT_LIMIT, lon: -179, zoom: 19 });
    expect(panStreetMap({ ...view, lat: STREET_MAP_LAT_LIMIT }, 0, -10000).lat).toBeLessThanOrEqual(STREET_MAP_LAT_LIMIT);
    expect(panStreetMap({ ...view, lon: 179.99999 }, 1000, 0).lon).toBeLessThan(0);
  });

  it('accepts decimal coordinate pairs and rejects malformed or out-of-map points', () => {
    expect(parseStreetMapCoordinates('56.9496, 24.1052')).toEqual({ lat: 56.9496, lon: 24.1052 });
    expect(parseStreetMapCoordinates('-33.9 18.4')).toEqual({ lat: -33.9, lon: 18.4 });
    for (const value of ['', '56', '12junk, 20', '90, 20', '10, 181', '1,2,3']) expect(parseStreetMapCoordinates(value)).toHaveProperty('error');
  });
});
