import React, { useId } from 'react';
import { LOCATION_CATEGORIES } from '../lib/physicalLocations.js';

export default function LocationCategoryField({ location, onChange }) {
  const id = useId();
  return <div className="isect"><label className="lab" htmlFor={id}>Location type</label>
    <select id={id} className="field-input" value={location.category || ''} onChange={event => {
      if (event.target.value !== '__custom__') { onChange({ category: event.target.value }); return; }
      const name = window.prompt('Name the location category:');
      if (name?.trim()) onChange({ category: name.trim() });
      else event.currentTarget.value = location.category || '';
    }}>
      <option value="">Not specified</option>{Object.entries(LOCATION_CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      {location.category && !LOCATION_CATEGORIES[location.category] && <option value={location.category}>{location.category}</option>}
      <option value="__custom__">+ Custom category…</option>
    </select>
  </div>;
}
