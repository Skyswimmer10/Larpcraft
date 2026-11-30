import MapShortcutHelp from './MapShortcutHelp.jsx';
import { uniqueMapSelection, selectMapBox, mapSelectionRecords, deleteMapSelection, toggleMapSelectionPins, copyMapSelection, parseMapClipboard, pasteMapSelection } from '../lib/mapSelection.js';
import React, { useEffect, useRef, useState } from 'react';
import { useGame, useDispatch } from '../state/store.jsx';
import { PrimIcon } from './bits.jsx';
import { locationMarkerMeta } from '../lib/physicalLocations.js';
import StreetMapCoordinatesDialog from './StreetMapCoordinatesDialog.jsx';
import { normalizeStreetMap, panStreetMap, zoomStreetMap } from '../lib/streetMapNavigation.js';
import { STAGE_W, STAGE_H } from '../data/seed.js';
import LocationAnnotationPanel, { LocationAnnotationLayer } from './LocationAnnotations.jsx';
import { mapRows, mapAudienceVisible, mapZoneRect, moveMapAnnotation, resizeMapZone, updateMapOverlay, removeMapOverlay, anchorMapAnnotation, projectMapAnnotation, anchorMapOverlays, MAP_OVERLAY_COLLECTIONS } from '../lib/locationAnnotations.js';

// ---------------- OpenStreetMap base layer (outdoor locations) ----------------
// Plain slippy-tile math, no map library. Tiles come straight from
// tile.openstreetmap.org; when the network blocks them (e.g. the hosted
// artifact's sandbox) the stage falls back to the grid and everything else
// keeps working.
const toTile = (lat, lon, z) => {
  const n = 2 ** z;
  const x = ((lon + 180) / 360) * n;
  const rad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
  return { x, y };
};

function OsmLayer({ osm, blocked, onBlocked }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const tiles = [];
  if (size.w && !blocked) {
    const n = 2 ** osm.zoom;
    const c = toTile(osm.lat, osm.lon, osm.zoom);
    const left = c.x * 256 - size.w / 2;
    const top = c.y * 256 - size.h / 2;
    for (let tx = Math.floor(left / 256); tx * 256 < left + size.w; tx++) {
      for (let ty = Math.floor(top / 256); ty * 256 < top + size.h; ty++) {
        if (ty < 0 || ty >= n) continue;
        const wx = ((tx % n) + n) % n;
        tiles.push({
          key: `${osm.zoom}:${tx}:${ty}`,
          src: `https://tile.openstreetmap.org/${osm.zoom}/${wx}/${ty}.png`,
          l: tx * 256 - left, t: ty * 256 - top,
        });
      }
    }
  }
  return (
    <div className="osmlayer" ref={ref}>
      {tiles.map((t) => <img key={t.key} src={t.src} style={{ left: t.l, top: t.t }} alt="" draggable={false} onError={onBlocked} />)}
      {blocked && <div className="osmblocked">Street map tiles can't load here (offline / sandboxed).<br />Markers and arrows still work — run the app locally for live maps.</div>}
      <span className="osmattr">© OpenStreetMap contributors</span>
    </div>
  );
}

// ---------------- The stage: base layer + markers + movement arrows ----------------
export default function LocationStage({ location, onBack, onSelect }) {
  const s = useGame();
  const dispatch = useDispatch();
  return <LocationStageEditor location={location} onBack={onBack} onSelect={onSelect} game={s} dispatch={dispatch} />;
}

export function LocationStageEditor({ location, onBack, onSelect, game: s, dispatch }) {
  const stageRef = useRef(null);
  const [panPreview, setPanPreview] = useState(null);
  const mapPanRef = useRef(null);
  const osm = normalizeStreetMap(panPreview || location.osm);
  const viewportRef = useRef(osm); viewportRef.current = osm;
  const wheelHandler = useRef(null), wheelMotion = useRef({ delta: 0, time: 0 });
  const [coordinatesOpen, setCoordinatesOpen] = useState(false);
  const [tool, setTool] = useState('move');
  const [pending, setPending] = useState(null); // marker waiting for a click: {kind, refId}
  const [drawing, setDrawing] = useState(null); // arrow preview {x1,y1,x2,y2}
  const [tilesBlocked, setTilesBlocked] = useState(false);
  const dragRef = useRef(null);
  const suppressMarkerClick = useRef(false);
  const [dragPreview, setDragPreview] = useState(null);
  const [selected, setSelected] = useState(null), [notesOpen, setNotesOpen] = useState(false);
  const [selection, setSelection] = useState([]), [selectionNotice, setSelectionNotice] = useState('');
  const boxSelectionBase = useRef([]), clipboard = useRef(''), pasteSequence = useRef(0);
  const [audience, setAudience] = useState('facilitator');
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const element = stageRef.current;
    const measure = () => { const rect = element.getBoundingClientRect(); setStageSize({ w: rect.width, h: rect.height }); };
    measure();
    const observer = new ResizeObserver(measure); observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const editing = audience !== 'player';
  const interactive = editing && tool === 'move' && !pending;
  const markers = mapRows(location, 'markers'), arrows = mapRows(location, 'arrows');
  const anchoredLocation = anchorMapOverlays(location, normalizeStreetMap(location.osm), stageSize);
  const projectedLocation = location.mapKind === 'osm' ? {
    ...anchoredLocation,
    ...Object.fromEntries(MAP_OVERLAY_COLLECTIONS.map(collection => [collection, mapRows(anchoredLocation, collection).map(row => projectMapAnnotation(row, osm, stageSize))])),
  } : location;
  const displayLocation = dragPreview ? { ...projectedLocation, [dragPreview.collection]: mapRows(projectedLocation, dragPreview.collection).map(row => row.id === dragPreview.row.id ? dragPreview.row : row) } : projectedLocation;

  const patch = (p) => {
    dispatch({ type: 'UPDATE_ENTITY', coll: 'locations', id: location.id, patch: p });
    dispatch({ type: 'END_UNDO_GROUP' });
  };
  useEffect(() => {
    if (location.mapKind !== 'osm' || !stageSize.w || !stageSize.h || mapPanRef.current) return;
    const next = anchorMapOverlays(location, normalizeStreetMap(location.osm), stageSize);
    const changes = Object.fromEntries(MAP_OVERLAY_COLLECTIONS.filter(collection => next[collection] !== location[collection]).map(collection => [collection, next[collection]]));
    if (Object.keys(changes).length) dispatch({ type: 'UPDATE_ENTITY', coll: 'locations', id: location.id, patch: changes, skipUndo: true });
  }, [location, stageSize.w, stageSize.h, dispatch]);
  const chooseTool = next => { setTool(next); setPending(null); setDrawing(null); setDragPreview(null); dragRef.current = null; };
  const setMapSelection = refs => { const next = uniqueMapSelection(refs); setSelection(next); setSelected(next[0] || null); };
  const isMapSelected = (collection, id) => selection.some(ref => ref.collection === collection && ref.id === id);
  const selectNote = ref => { setMapSelection([ref]); setNotesOpen(true); };
  const selectWithShift = (ref, shift) => {
    if (shift) setMapSelection(isMapSelected(ref.collection, ref.id) ? selection.filter(value => value.collection !== ref.collection || value.id !== ref.id) : [...selection, ref]);
    else if (!isMapSelected(ref.collection, ref.id)) setMapSelection([ref]);
    else setSelected(ref);
  };
  const anchor = row => {
    const rect = stageRef.current.getBoundingClientRect();
    return location.mapKind === 'osm' ? anchorMapAnnotation(row, osm, { w: rect.width, h: rect.height }) : { ...row, osmAnchor: undefined };
  };
  const changeNote = (collection, id, changes) => {
    const row = mapRows(projectedLocation, collection).find(item => item.id === id);
    const geometry = ['x', 'y', 'w', 'h', 'x1', 'y1', 'x2', 'y2'].some(key => key in changes);
    patch(updateMapOverlay(location, collection, id, geometry && row ? anchor({ ...row, ...changes }) : changes));
  };
  const removeNote = (collection, id) => { patch(removeMapOverlay(location, collection, id)); setMapSelection(selection.filter(ref => ref.collection !== collection || ref.id !== id)); };
  const newId = prefix => `${prefix}:${crypto.randomUUID()}`;

  const stagePoint = (e) => {
    const r = stageRef.current.getBoundingClientRect();
    return {
      x: Math.min(STAGE_W, Math.max(0, ((e.clientX - r.left) / r.width) * STAGE_W)),
      y: Math.min(STAGE_H, Math.max(0, ((e.clientY - r.top) / r.height) * STAGE_H)),
    };
  };
  const round1 = (v) => Math.round(v * 10) / 10;

  const markerMeta = marker => locationMarkerMeta(marker, s);

  // Placing a marker also wires the game state: items deploy here, sensors move here.
  const placeMarker = (p) => {
    const id = newId('M');
    const marker = anchor({ id, kind: pending.kind, refId: pending.refId, x: round1(p.x), y: round1(p.y) });
    const extra = pending.kind === 'sensor' && !(location.sensorIds || []).includes(pending.refId)
      ? { sensorIds: [...(location.sensorIds || []), pending.refId] } : {};
    patch({ markers: [...markers, marker], ...extra });
    if (pending.kind === 'item') dispatch({ type: 'DEPLOY_ITEM', itemId: pending.refId, locationId: location.id });
    if (pending.kind === 'sensor') dispatch({ type: 'UPDATE_ENTITY', coll: 'sensors', id: pending.refId, patch: { locationId: location.id } });
    setPending(null);
  };

  // stage-level pointer handlers: place pending marker, or draw an arrow
  const onStageDown = (e) => {
    if (editing && location.mapKind === 'osm' && e.button === 1 && !drawing && !dragRef.current) {
      e.preventDefault(); e.stopPropagation();
      mapPanRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, osm: viewportRef.current };
      setPanPreview(viewportRef.current);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (!editing || e.button !== 0 || (tool !== 'select' && e.target.closest('[data-map-overlay], .marker'))) return;
    const p = stagePoint(e);
    if (pending) { placeMarker(p); return; }
    if (tool === 'label') {
      const label = anchor({ id: newId('L'), text: 'New label', x: round1(p.x), y: round1(p.y), color: '#e8d25c', audience: 'all' });
      patch({ mapLabels: [...mapRows(location, 'mapLabels'), label] });
      selectNote({ collection: 'mapLabels', id: label.id }); setTool('move'); return;
    }
    if (tool === 'arrow' || tool === 'zone' || tool === 'select') {
      boxSelectionBase.current = e.shiftKey ? selection : [];
      setDrawing({ x1: p.x, y1: p.y, x2: p.x, y2: p.y });
      e.currentTarget.setPointerCapture(e.pointerId);
    } else setMapSelection([]);
  };
  const onStageMove = (e) => {
    if (mapPanRef.current && mapPanRef.current.pointerId === e.pointerId) {
      e.preventDefault();
      const start = mapPanRef.current;
      setPanPreview(panStreetMap(start.osm, start.x - e.clientX, start.y - e.clientY));
      return;
    }
    if (dragRef.current) {
      const drag = dragRef.current, p = stagePoint(e);
      const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
      if (Math.hypot(dx, dy) > 0.4) drag.moved = true;
      setDragPreview({ collection: drag.collection, row: drag.resize ? resizeMapZone(drag.row, p) : moveMapAnnotation(drag.row, dx, dy) });
      return;
    }
    if (drawing) { const p = stagePoint(e); setDrawing((d) => ({ ...d, x2: p.x, y2: p.y })); }
  };
  const onStageUp = (e) => {
    if (mapPanRef.current && mapPanRef.current.pointerId === e.pointerId) {
      e.preventDefault();
      const start = mapPanRef.current;
      const next = panStreetMap(start.osm, start.x - e.clientX, start.y - e.clientY);
      mapPanRef.current = null; setPanPreview(null);
      viewportRef.current = normalizeStreetMap(location.osm);
      applyViewport(next);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      return;
    }
    if (dragRef.current) {
      const drag = dragRef.current, p = stagePoint(e);
      const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
      const moved = drag.moved || Math.hypot(dx, dy) > 0.4;
      if (moved) changeNote(drag.collection, drag.row.id, drag.resize ? resizeMapZone(drag.row, p) : moveMapAnnotation(drag.row, dx, dy));
      suppressMarkerClick.current = moved && drag.collection === 'markers';
      if (!moved) setNotesOpen(true);
      dragRef.current = null; setDragPreview(null); return;
    }
    if (!drawing) return;
    const p = stagePoint(e);
    if (tool === 'select') {
      const rect = mapZoneRect({ x: drawing.x1, y: drawing.y1 }, p);
      setMapSelection([...boxSelectionBase.current, ...selectMapBox(displayLocation, rect, audience)]);
      setNotesOpen(false); setTool('move');
    } else if (tool === 'zone') {
      const rect = mapZoneRect({ x: drawing.x1, y: drawing.y1 }, p);
      if (rect.w >= 2 && rect.h >= 2) {
        const zone = anchor({ id: newId('Z'), name: 'New zone', ...rect, color: '#79c9a5', audience: 'all' });
        patch({ mapZones: [...mapRows(location, 'mapZones'), zone] });
        selectNote({ collection: 'mapZones', id: zone.id }); setTool('move');
      }
    } else if (Math.hypot(p.x - drawing.x1, p.y - drawing.y1) > 4) {
      patch({ arrows: [...arrows, anchor({ id: newId('A'), x1: round1(drawing.x1), y1: round1(drawing.y1), x2: round1(p.x), y2: round1(p.y) })] });
    }
    setDrawing(null);
  };

  // marker dragging (move tool)
  const onOverlayDown = (e, collection, row, resize = false) => {
    if (!interactive || e.button !== 0) return;
    e.stopPropagation();
    suppressMarkerClick.current = false;
    selectWithShift({ collection, id: row.id }, e.shiftKey);
    if (e.shiftKey) { e.preventDefault(); return; }
    dragRef.current = { collection, row, start: stagePoint(e), resize, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const cancelGesture = () => { mapPanRef.current = null; setPanPreview(null); dragRef.current = null; setDragPreview(null); setDrawing(null); };

  const applyViewport = next => {
    const current = viewportRef.current;
    if (next.lat === current.lat && next.lon === current.lon && next.zoom === current.zoom) return;
    viewportRef.current = next;
    const anchors = Object.fromEntries(MAP_OVERLAY_COLLECTIONS.filter(collection => anchoredLocation[collection] !== location[collection]).map(collection => [collection, anchoredLocation[collection]]));
    patch({ ...anchors, osm: next });
  };
  const deleteSelected = () => {
    if (!selection.length) return;
    patch(deleteMapSelection(location, selection));
    setSelectionNotice(`Deleted ${selection.length} map elements`); setMapSelection([]);
  };
  const copySelected = cut => {
    if (!selection.length) return;
    const text = copyMapSelection(displayLocation, selection);
    clipboard.current = text; pasteSequence.current = 0;
    try { Promise.resolve(navigator.clipboard?.writeText(text)).catch(() => {}); } catch { /* session clipboard remains available */ }
    if (cut) deleteSelected();
    setSelectionNotice(`${cut ? 'Cut' : 'Copied'} ${selection.length} map elements`);
  };
  const pasteSelected = async () => {
    let text = clipboard.current;
    try { if (navigator.clipboard?.readText) text = await navigator.clipboard.readText(); } catch { /* use session clipboard */ }
    const rows = parseMapClipboard(text).filter(({ collection, row }) => collection !== 'markers' || locationMarkerMeta(row, s));
    if (!rows.length) { setSelectionNotice('No map elements to paste'); return; }
    const result = pasteMapSelection(location, rows, { osm, size: stageSize, sequence: ++pasteSequence.current });
    patch(result.patch); setMapSelection(result.selection);
    setSelectionNotice(`Pasted ${result.selection.length} map elements`);
  };
  const onMapKeyDown = event => {
    if (!editing || coordinatesOpen || event.altKey) return;
    if (event.target.closest?.('input,textarea,select,button,a,summary,[contenteditable="true"]')) return;
    if (event.key === 'Escape') { event.preventDefault(); cancelGesture(); setMapSelection([]); setTool('move'); return; }
    if (drawing || dragRef.current || mapPanRef.current) return;
    const modified = event.ctrlKey || event.metaKey, letter = event.key.toLowerCase();
    if (modified && ['c', 'x', 'v'].includes(letter)) {
      event.preventDefault(); event.stopPropagation();
      if (letter === 'v') void pasteSelected(); else copySelected(letter === 'x');
      return;
    }
    if (modified) return;
    if (['Delete', 'Backspace'].includes(event.key) && selection.length) { event.preventDefault(); event.stopPropagation(); deleteSelected(); return; }
    if (event.key === ' ' && selection.length && location.mapKind === 'osm') {
      event.preventDefault(); event.stopPropagation();
      const result = toggleMapSelectionPins(displayLocation, selection, osm, stageSize);
      patch(result.patch); setSelectionNotice(result.pinned ? 'Selection anchored to the map' : 'Selection fixed to the screen'); return;
    }
    if (location.mapKind !== 'osm') return;
    const delta = { ArrowLeft: [-128, 0], ArrowRight: [128, 0], ArrowUp: [0, -128], ArrowDown: [0, 128] }[event.key];
    if (!delta) return;
    event.preventDefault(); event.stopPropagation();
    applyViewport(panStreetMap(viewportRef.current, ...delta));
  };
  wheelHandler.current = event => {
    if (location.mapKind !== 'osm' || !editing || coordinatesOpen || drawing || dragRef.current || mapPanRef.current || event.ctrlKey || event.metaKey || !event.deltaY) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? rect.height : 1);
    const motion = wheelMotion.current, now = Date.now();
    if (now - motion.time > 180 || Math.sign(delta) !== Math.sign(motion.delta)) motion.delta = 0;
    motion.delta += delta; motion.time = now;
    if (Math.abs(motion.delta) < 60) return;
    const direction = motion.delta < 0 ? 1 : -1;
    motion.delta = 0;
    applyViewport(zoomStreetMap(viewportRef.current, direction, {
      x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)) - rect.width / 2,
      y: Math.max(0, Math.min(rect.height, event.clientY - rect.top)) - rect.height / 2,
    }));
  };
  useEffect(() => {
    const element = stageRef.current;
    const handle = event => wheelHandler.current?.(event);
    element.addEventListener('wheel', handle, { passive: false });
    return () => element.removeEventListener('wheel', handle);
  }, []);

  const placedIds = new Set(markers.map((m) => `${m.kind}:${m.refId}`));
  const arrowHead = (a) => {
    const ang = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
    const L = 3.4;
    return `M ${a.x2} ${a.y2} L ${a.x2 - L * Math.cos(ang - 0.45)} ${a.y2 - L * Math.sin(ang - 0.45)} M ${a.x2} ${a.y2} L ${a.x2 - L * Math.cos(ang + 0.45)} ${a.y2 - L * Math.sin(ang + 0.45)}`;
  };

  return (
    <div className="main">
      <div className="mhead">
        <div>
          <div className="crumb"><button className="linkbtn" onClick={onBack}>← Locations</button></div>
          <h2>{location.name} <span className="mono dim" style={{ fontSize: 12 }}>{location.id}</span></h2>
        </div>
        <div className="right">
          <div className="viewtog">
            <button disabled={!editing} className={location.mapKind === 'schematic' ? 'on' : ''} onClick={() => patch({ mapKind: 'schematic' })}>Room schematic</button>
            <button disabled={!editing} className={location.mapKind === 'osm' ? 'on' : ''} onClick={() => patch({ mapKind: 'osm' })}>Street map</button>
          </div>
        </div>
      </div>

      <div className="toolrow location-stage-toolbar">
        {editing && <><label className="map-marker-picker"><PrimIcon icon="pin" size={20} /><select aria-label="Place map marker" className="chip-add" value="" onChange={(e) => {
          const [kind, refId] = e.target.value.split('|');
          if (kind) { setPending({ kind, refId }); setTool('move'); }
        }}>
          <option value="">＋ Place marker…</option>
          <optgroup label="Items">
            {Object.values(s.items).filter((i) => !placedIds.has(`item:${i.id}`)).map((i) => <option key={i.id} value={`item|${i.id}`}>{i.name} · {i.id}</option>)}
          </optgroup>
          <optgroup label="Sensors">
            {Object.values(s.sensors).filter((x) => !placedIds.has(`sensor:${x.id}`)).map((x) => <option key={x.id} value={`sensor|${x.id}`}>{x.id} — {x.kind}</option>)}
          </optgroup>
          <optgroup label="Narrative nodes">
            {Object.values(s.nodes).filter((n) => !placedIds.has(`node:${n.id}`)).map((n) => <option key={n.id} value={`node|${n.id}`}>{n.title}</option>)}
          </optgroup>
        </select></label>
        {[['move', 'Move', 'move'], ['select', 'Box select', 'map-zone'], ['label', 'Add label', 'label'], ['zone', 'Draw zone', 'map-zone'], ['arrow', 'Movement arrow', 'movement-arrow']].map(([id, label, icon]) => <button type="button" className={`chip${tool === id && !pending ? ' on' : ''}`} key={id} aria-pressed={tool === id && !pending} onClick={() => chooseTool(id)}><PrimIcon icon={icon} size={20} />{label}</button>)}
        <button type="button" className="chip" aria-expanded={notesOpen} onClick={() => setNotesOpen(value => !value)}><PrimIcon icon="map-notes" size={20} />Map notes {notesOpen ? '▴' : '▾'}</button></>}
        <MapShortcutHelp />
        <div className="viewtog map-audience-toggle" aria-label="Map audience"><button type="button" className={editing ? 'on' : ''} aria-pressed={editing} onClick={() => setAudience('facilitator')}>Facilitator edit</button><button type="button" className={!editing ? 'on' : ''} aria-pressed={!editing} onClick={() => { chooseTool('move'); setMapSelection([]); setAudience('player'); }}>Player preview</button></div>
        {pending && <span className="csvmsg">Click on the map to place the marker</span>}
        {tool === 'arrow' && !pending && <span className="dim" style={{ fontSize: 11.5 }}>Drag to draw an arrow. Select it with Move to edit or delete.</span>}
        {tool === 'label' && <span className="dim">Click on the map to place a label.</span>}
        {tool === 'select' && <span className="dim">Drag a box to select map elements. Hold Shift to add.</span>}
        {selection.length > 0 && <span className="map-selection-status">{selection.length} selected{location.mapKind === 'osm' ? mapSelectionRecords(displayLocation, selection).every(({ row }) => row.mapPinned === false) ? ' · Screen-fixed' : mapSelectionRecords(displayLocation, selection).every(({ row }) => row.mapPinned !== false) ? ' · Map-anchored' : ' · Mixed anchors' : ''}</span>}
        {tool === 'zone' && <span className="dim">Drag a rectangle, then name the zone in Map notes.</span>}
        {!editing && <span className="dim">Player view · facilitator-only notes, markers and arrows are hidden.</span>}
        {location.mapKind === 'osm' && editing && (
          <span className="osmctl">
            <small className="dim">Click map · Arrows / middle-drag pan · Wheel zooms</small>
            <button className="btn ghost small" onClick={() => setCoordinatesOpen(true)}>Set coordinates…</button>
            <span className="mono dim">z{osm.zoom}</span>
          </span>
        )}
      </div>

      <div className="location-stage-layout"><div className="stagewrap">
        <div
          className={`stage${pending || tool === 'label' ? ' placing' : ''}${tool === 'arrow' || tool === 'zone' || tool === 'select' ? ' drawing' : ''}${mapPanRef.current ? ' map-panning' : ''}${!editing ? ' map-player-preview' : ''}`}
          ref={stageRef}
          role="region" aria-label={location.mapKind === 'osm' ? 'Street map' : 'Room schematic canvas'}
          tabIndex={editing ? 0 : undefined}
          onKeyDown={onMapKeyDown}
          onPointerDownCapture={event => { if (editing && !event.target.closest?.('input,textarea,select,button,a,summary,[contenteditable="true"]')) stageRef.current.focus({ preventScroll: true }); }}
          onAuxClick={event => { if (location.mapKind === 'osm' && event.button === 1) event.preventDefault(); }}
          onLostPointerCapture={event => { if (mapPanRef.current?.pointerId === event.pointerId) cancelGesture(); }}
          onPointerDown={onStageDown} onPointerMove={onStageMove} onPointerUp={onStageUp} onPointerCancel={cancelGesture}
        >
          {location.mapKind === 'osm'
            ? <OsmLayer osm={osm} blocked={tilesBlocked} onBlocked={() => setTilesBlocked(true)} />
            : location.schematic?.dataUrl
              ? <img className="schematic" src={location.schematic.dataUrl} alt="" draggable={false} />
              : <div className="schematic empty"><b>No schematic uploaded</b><span>Add a floor plan under "Room schematic" in the panel on the right — the cover image is separate. Markers and arrows work meanwhile.</span></div>}

          <LocationAnnotationLayer location={displayLocation} audience={audience} selected={editing ? selected : null} selection={editing ? selection : []} interactive={interactive} onDrag={onOverlayDown} onSelect={selectNote} />
          {drawing && tool === 'select' && (() => { const rect = mapZoneRect({ x: drawing.x1, y: drawing.y1 }, { x: drawing.x2, y: drawing.y2 }); return <div className="map-selection-box" style={{ left: `${rect.x / STAGE_W * 100}%`, top: `${rect.y / STAGE_H * 100}%`, width: `${rect.w / STAGE_W * 100}%`, height: `${rect.h / STAGE_H * 100}%` }} />; })()}
          {drawing && tool === 'zone' && (() => { const rect = mapZoneRect({ x: drawing.x1, y: drawing.y1 }, { x: drawing.x2, y: drawing.y2 }); return <div className="map-zone-preview" style={{ left: `${rect.x / STAGE_W * 100}%`, top: `${rect.y / STAGE_H * 100}%`, width: `${rect.w / STAGE_W * 100}%`, height: `${rect.h / STAGE_H * 100}%` }} />; })()}
          <svg className="stagesvg" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} preserveAspectRatio="none">
            {mapRows(displayLocation, 'arrows').filter(row => mapAudienceVisible(row, audience)).map((a) => (
              <g key={a.id} className={`parrow${editing && isMapSelected('arrows', a.id) ? ' selected' : ''}`} role={interactive ? 'button' : undefined} tabIndex={interactive ? 0 : undefined} aria-label="Movement arrow" onKeyDown={event => { if (event.key === 'Enter' || (event.key === ' ' && !isMapSelected('arrows', a.id))) { event.preventDefault(); selectNote({ collection: 'arrows', id: a.id }); } }} onPointerDown={(e) => { if (interactive) { e.stopPropagation(); selectWithShift({ collection: 'arrows', id: a.id }, e.shiftKey); if (!e.shiftKey) setNotesOpen(true); } }}>
                <path d={`M ${a.x1} ${a.y1} L ${a.x2} ${a.y2} ${arrowHead(a)}`} className="arrowline" />
                {/* Selection hitbox is inert while placing or drawing. */}
                <path d={`M ${a.x1} ${a.y1} L ${a.x2} ${a.y2}`} className="arrowhit"
                  style={{ pointerEvents: interactive ? 'stroke' : 'none' }} />
              </g>
            ))}
            {drawing && tool === 'arrow' && <path d={`M ${drawing.x1} ${drawing.y1} L ${drawing.x2} ${drawing.y2} ${arrowHead(drawing)}`} className="arrowline preview" />}
          </svg>

          {mapRows(displayLocation, 'markers').filter(row => mapAudienceVisible(row, audience)).map((m) => {
            const meta = markerMeta(m);
            if (!meta) return null;
            return (
              <div key={m.id} className={`marker${isMapSelected('markers', m.id) ? ' selected' : ''}`} role={interactive ? "button" : undefined} tabIndex={interactive ? 0 : undefined} aria-label={`${meta.group}: ${meta.name}`} onKeyDown={event => { if (interactive && (event.key === "Enter" || (event.key === " " && !isMapSelected("markers", m.id)))) { event.preventDefault(); selectNote({ collection: "markers", id: m.id }); } }} style={{ left: `${(m.x / STAGE_W) * 100}%`, top: `${(m.y / STAGE_H) * 100}%`, pointerEvents: interactive ? 'auto' : 'none' }}
                onPointerDown={(e) => onOverlayDown(e, 'markers', m)}
                onClick={event => { if (event.shiftKey) return; if (!interactive || suppressMarkerClick.current) { suppressMarkerClick.current = false; return; } if (m.kind === 'item') onSelect?.({ kind: 'item', id: m.refId }); else if (m.kind === 'node') onSelect?.({ kind: 'node', id: m.refId }); }}>
                <span className={`mdot map-entity-pin map-pin-${meta.group}`} style={{ background: meta.color }} title={meta.group}><PrimIcon icon={meta.icon} size={18} /></span>
                <span className="mlabel" style={{ borderColor: meta.color }}>{meta.name}
                  {editing && <button className="x" title="Remove marker" aria-label={`Remove marker: ${meta.name}`} onPointerDown={e => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); removeNote('markers', m.id); }}>×</button>}
                </span>
              </div>
            );
          })}
        </div>
      </div>{editing && notesOpen && <LocationAnnotationPanel location={displayLocation} selected={selected} onSelect={selectNote} onChange={changeNote} onRemove={removeNote} markerName={row => markerMeta(row)?.name || row.refId || 'Missing marker reference'} storyLocations={Object.values(s.nodes).filter(node => node.kind === 'storyLocation')} />}</div>

      <div className="statusbar">
        <span className="map-action-notice" role="status">{selectionNotice}</span><span><b>{markers.filter(row => mapAudienceVisible(row, audience)).length}</b> markers · <b>{arrows.filter(row => mapAudienceVisible(row, audience)).length}</b> arrows · <b>{mapRows(location, 'mapLabels').filter(row => mapAudienceVisible(row, audience)).length}</b> labels · <b>{mapRows(location, 'mapZones').filter(row => mapAudienceVisible(row, audience)).length}</b> zones{editing && ' · Changes save with this location. Undo restores deleted notes.'}</span>
      </div>
      {coordinatesOpen && <StreetMapCoordinatesDialog osm={osm} focusReturnRef={stageRef} onCenter={point => applyViewport(normalizeStreetMap({ ...viewportRef.current, ...point }))} onClose={() => setCoordinatesOpen(false)} />}
    </div>
  );
}
