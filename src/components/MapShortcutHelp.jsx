import React, { useId, useState } from 'react';
import { PrimIcon } from './bits.jsx';

export default function MapShortcutHelp() {
  const [open, setOpen] = useState(false), id = useId();
  const [position, setPosition] = useState({ left: 12, top: 80 });
  const show = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPosition({ left: Math.max(12, Math.min(rect.left, window.innerWidth - 332)), top: Math.max(12, Math.min(rect.bottom + 7, window.innerHeight - 440)) });
    setOpen(true);
  };
  const shortcuts = [['Arrow keys', 'Pan the focused street map'], ['Middle drag', 'Pan the street map'], ['Mouse wheel', 'Zoom around the cursor'], ['Box select', 'Drag a box around map elements'], ['Shift', 'Add to or toggle the selection'], ['Delete', 'Delete selected map elements'], ['Ctrl C', 'Copy the selection'], ['Ctrl X', 'Cut the selection'], ['Ctrl V', 'Paste map elements'], ['Space', 'Unpin / repin selected elements'], ['Escape', 'Cancel or clear selection'], ['Ctrl Z', 'Undo the last change']];
  return <span className="map-shortcut-help" onMouseEnter={show} onMouseLeave={() => setOpen(false)}>
    <button type="button" className="map-help-button" aria-label="Map controls and shortcuts" aria-describedby={open ? id : undefined} onFocus={show} onBlur={() => setOpen(false)}><PrimIcon icon="info" size={17} /></button>
    {open && <span id={id} className="map-shortcut-tooltip" style={position} role="tooltip"><b>Map controls</b>{shortcuts.map(([key, meaning]) => <span className="map-shortcut-row" key={key}><kbd>{key}</kbd><span>{meaning}</span></span>)}<small>Click the map first. Shortcuts leave text fields unchanged.</small></span>}
  </span>;
}
