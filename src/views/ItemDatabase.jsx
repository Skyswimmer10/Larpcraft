import React, { useState } from 'react';
import { useGame, useDispatch, useLibrary } from '../state/store.jsx';
import { itemList } from '../state/reducer.js';
import { Thumb, Pill, AVAILABILITY } from '../components/bits.jsx';
import CsvButtons from '../components/CsvButtons.jsx';
import LibraryBrowser from '../components/LibraryBrowser.jsx';
import TypeChips from '../components/TypeChips.jsx';
import { CSV_SCHEMAS } from '../data/csvSchemas.js';
import { matchesItemFilters, sortPhysicalItems } from '../lib/itemTaxonomy.js';
import SavePhysicalItemButton from '../components/SavePhysicalItemButton.jsx';
import NodePalette from '../components/NodePalette.jsx';
import '../components/ItemClassification.css';

export default function ItemDatabase({ selection, onSelect }) {
  const s = useGame();
  const lib = useLibrary();
  const dispatch = useDispatch();
  const typeLabel = (ty) => lib.itemTypes[ty]?.label ?? ty;
  const typeColor = (ty) => lib.itemTypes[ty]?.color ?? '#8B92A6';
  const [view, setView] = useState('gallery');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('added');
  const [locationFilter, setLocationFilter] = useState('all');
  const [q, setQ] = useState('');
  const [browsing, setBrowsing] = useState(false);

  const addNew = () => {
    const id = CSV_SCHEMAS.items.newId(s);
    const type = lib.itemTypes[filter] ? filter : lib.itemTypes.prop ? 'prop' : Object.keys(lib.itemTypes)[0];
    dispatch({ type: 'ADD_ENTITY', coll: 'items', entity: { ...CSV_SCHEMAS.items.blank(id), type } });
    onSelect({ kind: 'item', id });
  };

  const items = sortPhysicalItems(itemList(s).filter(i => matchesItemFilters(i, {
    category: lib.itemTypes[filter] ? filter : 'all', location: locationFilter,
    query: q, context: s, catalog: lib.itemTypes,
  })), sort, lib.itemTypes);
  const selId = selection?.kind === 'item' ? selection.id : null;
  const pick = (id) => onSelect({ kind: 'item', id });
  const empty = itemList(s).length === 0;

  // Instance status line for visual distinction from library templates.
  const statusLine = (i) => {
    if (i.assignedTo) {
      const who = i.assignedTo.playerId ? s.players[i.assignedTo.playerId]?.name : s.teams[i.assignedTo.teamId]?.name;
      return `Assigned to ${who ?? '?'}`;
    }
    if (i.availability === 'deployed' && i.locationId) return `Deployed · ${s.locations[i.locationId]?.name ?? ''}`;
    return AVAILABILITY[i.availability]?.label ?? i.availability;
  };

  const clearFilters = () => { setQ(''); setFilter('all'); setLocationFilter('all'); };

  return (
    <div className="main splitmain item-database-layout">
      <NodePalette title="Items & Gadgets" label="Item filters" kindLabel="Browse">
        <div className="item-filter-content">
          <input className="field-input" aria-label="Search physical items" placeholder="Search props, currency, holders…" value={q} onChange={event => setQ(event.target.value)} />
          <section className="item-filter-section" aria-label="Item categories"><h3>Categories</h3>
            <TypeChips value={lib.itemTypes[filter] ? filter : 'all'} onChange={setFilter} totalLabel={`All · ${itemList(s).length}`} />
          </section>
          <details className="item-advanced-filters">
            <summary className="btn">
              Additional filters
              {locationFilter !== 'all' && <span className="item-filter-active">1 active</span>}
            </summary>
            <div className="item-advanced-filter-fields">
              <label className="item-filter-field"><span>Sort by</span><select className="field-input" aria-label="Sort items" value={sort} onChange={event => setSort(event.target.value)}>
                <option value="added">Added order</option><option value="name">Name · A–Z</option><option value="name-desc">Name · Z–A</option><option value="category">Category</option>
              </select></label>
              <label className="item-filter-field"><span>Location</span><select className="field-input" aria-label="Filter by location" value={locationFilter} onChange={event => setLocationFilter(event.target.value)}>
                <option value="all">All locations</option><option value="">Not placed</option>{Object.values(s.locations).map(location => <option key={location.id} value={location.id}>{location.name}</option>)}
              </select></label>
            </div>
          </details>
          {(q || filter !== 'all' || locationFilter !== 'all') && <button className="btn small" onClick={clearFilters}>Clear filters</button>}
        </div>
      </NodePalette>
      <div className="mainpane physical-inventory">
      <div className="mhead">
        <div>
          <div className="crumb">{s.meta.name} / <b>Items &amp; Gadgets</b> · game instances</div>
          <h2>Item Database</h2>
        </div>
        <div className="right">
          <CsvButtons coll="items" />
          <button className="btn" onClick={() => setBrowsing(true)}>⤓ Browse Library</button>
          <button className="btn primary" onClick={addNew}>+ New item</button>
        </div>
      </div>
      <div className="item-view-bar"><div className="viewtog">
        <button className={view === 'gallery' ? 'on' : ''} onClick={() => setView('gallery')}>Gallery</button>
        <button className={view === 'sheet' ? 'on' : ''} onClick={() => setView('sheet')}>Sheet</button>
      </div></div>

      {empty ? (
        <div className="emptyview">
          <h3>No items in this game yet</h3>
          <p>Bring in props from your master database, or build one from scratch.</p>
          <div className="chips">
            <button className="btn primary" onClick={() => setBrowsing(true)}>⤓ Browse Library</button>
            <button className="btn" onClick={addNew}>+ New item</button>
          </div>
        </div>
      ) : view === 'gallery' ? (
        <div className="gallery">
          {items.map((i) => (
            <figure key={i.id} className={`card${selId === i.id ? ' sel' : ''}`} onClick={() => pick(i.id)}>
              <div className="thumb"><Thumb image={i.image} type={i.type} /></div>
              <SavePhysicalItemButton item={i} iconOnly />
              <figcaption>
                <b>{i.name}</b>
                <span className="tag" style={{ color: typeColor(i.type) }}>{typeLabel(i.type)}</span>
                {i.interaction_type && <small className="prop-interaction">{i.interaction_type === 'active' ? '↗ Active' : '◇ Passive'}</small>}
                <span className="deploy">{statusLine(i)}</span>
              </figcaption>
              <span className={`st st-${i.availability}`} title={i.availability} />
            </figure>
          ))}
        </div>
      ) : (
        <div className="gridwrap">
          <table>
            <thead>
              <tr><th>Item name</th><th>Category</th><th>Interaction</th><th>Build</th><th>Availability</th><th>Issued to</th><th>Location</th><th>Template</th><th>Sensors</th><th>Instance ID</th></tr>
            </thead>
            <tbody>
              {items.map((i) => {
                const holder = i.assignedTo ? s.players[i.assignedTo.playerId]?.name ?? s.teams[i.assignedTo.teamId]?.name : '—';
                return (
                  <tr key={i.id} className={selId === i.id ? 'sel' : ''} onClick={() => pick(i.id)}>
                    <td>{i.name}</td>
                    <td>{typeLabel(i.type)}</td>
                    <td>{i.interaction_type || '—'}</td>
                    <td className="mono">{i.buildStatus}</td>
                    <td><Pill availability={i.availability} /></td>
                    <td>{holder}</td>
                    <td>{i.locationId ? s.locations[i.locationId]?.name : '—'}</td>
                    <td className="mono">{i.templateId ?? '—'}</td>
                    <td className="mono">{i.sensorReqs.map((r) => r.sensorId).join(', ') || '—'}</td>
                    <td className="mono">{i.id}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!empty && !items.length && <div className="emptyview"><p>No props match these filters.</p><button className="btn small" onClick={clearFilters}>Clear filters</button></div>}
      <div className="statusbar"><span><b>{items.length}</b> instances shown</span><span>Edits here affect only <b>{s.meta.name}</b></span></div>
      {browsing && <LibraryBrowser coll="items" onClose={() => setBrowsing(false)}
        onImported={(id) => { setBrowsing(false); onSelect({ kind: 'item', id }); }} />}
      </div>
    </div>
  );
}
