import React, { useEffect, useId, useRef, useState } from 'react';
import { normalizeStreetMap, parseStreetMapCoordinates } from '../lib/streetMapNavigation.js';

export default function StreetMapCoordinatesDialog({ osm, onCenter, onClose, focusReturnRef }) {
  const initial = normalizeStreetMap(osm);
  const [value, setValue] = useState(`${initial.lat.toFixed(6)}, ${initial.lon.toFixed(6)}`);
  const [error, setError] = useState('');
  const dialog = useRef(null), input = useRef(null), id = useId();
  useEffect(() => {
    const element = dialog.current;
    element.showModal(); input.current?.focus(); input.current?.select();
    return () => { if (element.open) element.close(); focusReturnRef?.current?.focus({ preventScroll: true }); };
  }, [focusReturnRef]);
  return <dialog ref={dialog} className="street-map-coordinate-dialog" aria-labelledby={`${id}-title`} onCancel={event => { event.preventDefault(); onClose(); }}>
    <form noValidate onSubmit={event => {
      event.preventDefault();
      const point = parseStreetMapCoordinates(value);
      if (point.error) { setError(point.error); return; }
      onCenter(point); onClose();
    }}>
      <header><h3 id={`${id}-title`}>Center street map</h3><button className="x" type="button" aria-label="Close coordinates" onClick={onClose}>×</button></header>
      <label htmlFor={`${id}-point`}>Coordinates · latitude, longitude</label>
      <input id={`${id}-point`} ref={input} className="field-input" value={value} placeholder="56.9496, 24.1052" aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : `${id}-hint`} onChange={event => { setValue(event.target.value); setError(''); }} />
      <small id={`${id}-hint`}>Decimal degrees, separated by a comma. Press Enter to center.</small>
      {error && <p id={`${id}-error`} className="coordinate-error" role="alert">{error}</p>}
      <footer><button type="button" className="btn small" onClick={onClose}>Cancel</button><button type="submit" className="btn primary small">Center map</button></footer>
    </form>
  </dialog>;
}
