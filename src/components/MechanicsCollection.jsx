import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLibrary, useLibraryDispatch } from '../state/store.jsx';
import { PrimIcon } from './bits.jsx';
import StructureThumb from './StructureThumb.jsx';
import MechanismBrowser from './MechanismBrowser.jsx';
import MechanismPreviewImage from './MechanismPreviewImage.jsx';
import { useCollectionColumns, useCollectionModal, useColumnPreference } from './CollectionLayout.jsx';
import { collectionPayload, collectionSources, favoritesFirst, savedMechanicCategory, savedMechanicSource, savedMechanicsForSource, sourceCategories, saveCatalogueMechanic } from '../mechanics/collections.js';
import { outdoorBrowserFilters, outdoorBrowserRecords } from '../data/outdoorMechanics.js';
import { genId } from '../data/csvSchemas.js';
import './MechanicsCollection.css';

function SavedMechanics({ source, columns, onAdd, onClose, view = {}, onView }) {
  const lib = useLibrary(), dispatch = useLibraryDispatch();
  const { query = '', hidden = {}, selected = '' } = view;
  const setQuery = query => onView({ query });
  const setHidden = update => onView({ hidden: typeof update === 'function' ? update(hidden) : update });
  const setSelected = selected => onView({ selected });
  const [categoryName, setCategoryName] = useState(null);
  const grid = useRef(null);
  const all = savedMechanicsForSource(lib, source);
  const categoryKey = record => `${savedMechanicSource(record, lib)}::${savedMechanicCategory(record)}`;
  const categories = [...new Map([
    ...collectionSources(lib).filter(s => source === 'saved' || s.id === source).flatMap(s => [{ id: 'unsorted', label: 'Unsorted' }, ...sourceCategories(lib, s.id)].map(category => ({ id: `${s.id}::${category.id}`, label: source === 'saved' ? `${s.label} / ${category.label}` : category.label }))),
    ...all.map(record => ({ id: categoryKey(record), label: `${source === 'saved' ? collectionSources(lib).find(s => s.id === savedMechanicSource(record, lib))?.label + ' / ' : ''}${sourceCategories(lib, savedMechanicSource(record, lib)).find(c => c.id === savedMechanicCategory(record))?.label || savedMechanicCategory(record)}` })),
  ].map(category => [category.id, category])).values()].filter(category => all.some(record => categoryKey(record) === category.id) || source !== 'saved');
  const shown = all.filter(r => !hidden[categoryKey(r)] && `${r.name} ${r.description || ''}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => favoritesFirst(a, b) || a.name.localeCompare(b.name));
  const focused = shown.find(record => record.id === selected) || shown[0];
  const recordSource = focused ? savedMechanicSource(focused, lib) : source;
  const focusedCategories = [{ id: 'unsorted', label: 'Unsorted' }, ...sourceCategories(lib, recordSource)];
  const count = useCollectionColumns(grid, columns, shown.length > 0);
  const patch = (record, patch) => dispatch({ type: 'UPDATE_ENTITY', coll: 'mechStructures', id: record.id, patch });
  const changeSource = record => {
    const existing = lib.mechanicsSources?.[source];
    dispatch(existing ? { type: 'UPDATE_ENTITY', coll: 'mechanicsSources', id: source, patch: record } : { type: 'ADD_ENTITY', coll: 'mechanicsSources', entity: { id: source, label: collectionSources(lib).find(s => s.id === source)?.label, ...record } });
  };
  const addCategory = event => {
    event.preventDefault();
    if (!categoryName?.trim()) return;
    const id = genId(lib.mechanicsSources?.[source]?.categories || {}, 'category-');
    changeSource({ categories: { ...(lib.mechanicsSources?.[source]?.categories || {}), [id]: { id, label: categoryName.trim() } } });
    setCategoryName(null);
  };
  return <div className="mechanism-browser-layout">
    <aside className="mechanism-browser-filters"><b>Show / Hide</b><section>{categories.map(category => <label key={category.id}><input type="checkbox" checked={!hidden[category.id]} onChange={() => setHidden(value => ({ ...value, [category.id]: !value[category.id] }))} /><span>{category.label}</span><em>{all.filter(r => categoryKey(r) === category.id).length}</em></label>)}</section>
      <div className="mechanism-browser-filter-footer"><button className="btn wide" onClick={() => setHidden(Object.fromEntries(categories.map(c => [c.id, categories.every(c => !hidden[c.id])]))) }>{categories.every(c => !hidden[c.id]) ? 'Hide All' : 'Show All'}</button><button className="btn wide" onClick={() => setCategoryName('')}>+ Add category</button></div>
      {categoryName !== null && <form className="collection-inline-form" onSubmit={addCategory}><label>Category name<input className="field-input" autoFocus aria-label="New mechanic category" value={categoryName} onChange={e => setCategoryName(e.target.value)} required maxLength={50} /></label><button className="btn small" type="submit">Create category</button><button className="btn ghost small" type="button" onClick={() => setCategoryName(null)}>Cancel</button></form>}
    </aside>
    <main className="mechanism-browser-main"><div className="mechanism-browser-toolbar"><input className="search" aria-label="Search saved mechanics" placeholder="Search saved mechanics…" value={query} onChange={e => setQuery(e.target.value)} /></div><div className="collection-order-note"><PrimIcon icon="star" color="currentColor" size={13} />Favorites first<span>{shown.length} mechanics · {count} columns</span></div>
      {shown.length ? <div className="mechanism-browser-grid" ref={grid} style={{ '--collection-columns': count }}>{shown.map(record => <div className="mechanism-tile-wrap" key={record.id}><button className={`mechanism-tile${focused?.id === record.id ? ' focused' : ''}`} aria-label={`Inspect ${record.name}`} onClick={() => setSelected(record.id)} style={{ '--accent': record.color || '#A87BF0' }}><span className={`mechanism-tile-image${record.templateKind === 'savedMechanism' ? '' : ' saved-tree-image'}`}>{record.templateKind === 'savedMechanism' ? record.image?.dataUrl ? <MechanismPreviewImage source={record.image.dataUrl} /> : <PrimIcon icon={record.icon || 'cog'} color="currentColor" size={28} /> : <StructureThumb structure={{ ...record, nodes: record.nodes || {}, edges: record.edges || [] }} lib={lib} width={360} height={240} />}</span><span className="mechanism-tile-copy"><b>{record.name}</b><small>{record.description || 'Saved mechanic tree'}</small></span><span className="mechanism-tile-meta"><i>{collectionSources(lib).find(s => s.id === savedMechanicSource(record, lib))?.label}</i><i>{categories.find(c => c.id === categoryKey(record))?.label || 'Unsorted'}</i></span></button><button className="collection-star" aria-label={`${record.favorite ? 'Remove' : 'Add'} ${record.name} ${record.favorite ? 'from' : 'to'} favorites`} aria-pressed={Boolean(record.favorite)} onClick={() => patch(record, { favorite: !record.favorite })}><PrimIcon icon="star" color="currentColor" size={17} /></button></div>)}</div> : <div className="mechanism-browser-empty">{all.length ? 'No mechanics match this search and these category choices.' : 'No saved mechanics yet. Use Save to My Saved on a mechanism, or save a mechanic tree.'}</div>}
    </main>
    <aside className="mechanism-browser-editor">{focused ? <><div className="mechanism-editor-head"><b>{focused.name}</b></div><div className="collection-tree-preview"><StructureThumb structure={{ ...focused, nodes: focused.nodes || {}, edges: focused.edges || [] }} lib={lib} width={500} height={300} /></div><p className="collection-description">{focused.description || 'No description yet.'}</p><label className="mechanism-editor-field"><span>Source</span><select className="field-input" aria-label="Saved mechanic source" value={recordSource} onChange={e => { patch(focused, { sourceId: e.target.value, collectionCategoryId: 'unsorted' }); setSelected(''); }}>{collectionSources(lib).map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label><label className="mechanism-editor-field"><span>Category</span><select className="field-input" aria-label="Saved mechanic category" value={savedMechanicCategory(focused)} onChange={e => patch(focused, { collectionCategoryId: e.target.value })}>{!focusedCategories.some(c => c.id === savedMechanicCategory(focused)) && <option value={savedMechanicCategory(focused)}>{savedMechanicCategory(focused)}</option>}{focusedCategories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label><details className="collection-contents"><summary>{Object.keys(focused.nodes || {}).length} nodes inside</summary>{Object.values(focused.nodes || {}).map(n => <div key={n.id}><b>{n.title}</b><p>{n.body}</p>{n.sub && <small>{Object.keys(n.sub.nodes || {}).length} nested nodes</small>}</div>)}</details><button className="btn primary wide" onClick={() => { onAdd(`template:${focused.id}`); onClose(); }}>Add to canvas</button></> : <div className="mechanism-browser-empty">Choose a saved mechanic to see its contents.</div>}</aside>
  </div>;
}

export default function MechanicsCollection({ onAdd, onClose }) {
  const lib = useLibrary(), dispatch = useLibraryDispatch();
  const [source, setSource] = useState('board');
  const [sourceName, setSourceName] = useState(null);
  const [savedViews, setSavedViews] = useState({});
  const [columns, setColumns] = useColumnPreference();
  const [visitedOutdoor, setVisitedOutdoor] = useState(false);
  const [notice, setNotice] = useState('');
  const guard = useRef(null), modal = useRef(null);
  const outdoorGuard = useRef(null);
  const canLeave = () => { const current = source === 'board' ? guard.current : source === 'outdoor' ? outdoorGuard.current : null; return !current || current(); };
  const close = () => { if (canLeave()) onClose(); };
  const chooseSource = next => { if (next === source || !canLeave()) return; setSource(next); if (next === 'outdoor') setVisitedOutdoor(true); setNotice(''); };
  useCollectionModal(modal, close);
  const boardProps = useMemo(() => ({ patternMechanisms: Object.values(lib.actionPatternMechanisms || {}), probabilityMechanisms: Object.values(lib.actionProbabilityMechanisms || {}), victoryMechanisms: Object.values(lib.victoryConditionMechanisms || {}), uncertaintyMechanisms: Object.values(lib.uncertaintyMechanisms || {}), economyMechanisms: Object.values(lib.economyMechanisms || {}), auctionMechanisms: Object.values(lib.auctionMechanisms || {}), workerPlacementMechanisms: Object.values(lib.workerPlacementMechanisms || {}), movementMechanisms: Object.values(lib.movementMechanisms || {}), areaControlMechanisms: Object.values(lib.areaControlMechanisms || {}), setCollectionMechanisms: Object.values(lib.setCollectionMechanisms || {}), cardMechanisms: Object.values(lib.cardMechanisms || {}) }), [lib]);
  const outdoorRecords = useMemo(() => outdoorBrowserRecords(lib), [lib.outdoorActions, lib.outdoorCategories]);
  const outdoorFilters = useMemo(() => outdoorBrowserFilters(lib), [lib.outdoorCategories]);
  const saveCopy = record => { const copy = saveCatalogueMechanic(lib, record); if (!copy) return false; dispatch({ type: 'ADD_ENTITY', coll: 'mechStructures', entity: copy }); setNotice(`Saved “${copy.name}” to My Saved.`); return true; };
  const addSource = event => { event.preventDefault(); if (!sourceName?.trim()) return; const id = genId(lib.mechanicsSources || {}, 'source-'); dispatch({ type: 'ADD_ENTITY', coll: 'mechanicsSources', entity: { id, label: sourceName.trim(), categories: {} } }); setSource(id); setSourceName(null); };
  return createPortal(<div className="modal-backdrop"><div className="modal mechanics-collection" role="dialog" aria-modal="true" aria-label="Mechanics collection" ref={modal}>
    <header className="collection-header"><div><small>Library / Complete mechanics</small><h2>Mechanics collection</h2></div><button className="btn" onClick={close}>Back to canvas</button></header>
    <div className="collection-source-toolbar"><div className="collection-source-buttons" role="group" aria-label="Mechanics sources">{collectionSources(lib).map(s => <button key={s.id} className={`btn${source === s.id ? ' primary' : ''}`} aria-pressed={source === s.id} onClick={() => chooseSource(s.id)}><PrimIcon icon={{ saved: 'save', board: 'dice', outdoor: 'footprints' }[s.id] || 'book'} size={15} color="currentColor" />{s.label}</button>)}<button className="btn" onClick={() => { if (canLeave()) setSourceName(''); }}>+ Add Source</button></div><label className="collection-column-control">Columns<select className="field-input" aria-label="Mechanism columns" value={columns} onChange={e => setColumns(e.target.value)}><option value={4}>4 columns</option><option value={5}>5 columns</option></select></label></div>
    {notice && <div className="collection-save-notice" role="status">{notice}</div>}
    {sourceName !== null && <form className="collection-new-source" onSubmit={addSource}><label>Source name<input autoFocus className="field-input" aria-label="New mechanics source" maxLength={60} value={sourceName} onChange={e => setSourceName(e.target.value)} required /></label><button className="btn primary" type="submit">Create source</button><button className="btn" type="button" onClick={() => setSourceName(null)}>Cancel</button></form>}
    <div className="collection-board-host" hidden={source !== 'board'}><MechanismBrowser embedded insertion columns={columns} guardRef={guard} initialFilter="all" allowedKind="all" {...boardProps} onPick={record => { onAdd(collectionPayload(record.kind, record.id), record); onClose(); }} onSaveCopy={saveCopy} onClose={close} /></div>
    {visitedOutdoor && <div className="collection-board-host" hidden={source !== 'outdoor'}><MechanismBrowser embedded insertion columns={columns} guardRef={outdoorGuard} initialFilter="all" allowedKind="all" catalogue={outdoorRecords} filters={outdoorFilters} searchLabel="Search outdoor mechanisms" onPick={record => { onAdd(collectionPayload('outdoor', record.id), record); onClose(); }} onSaveCopy={saveCopy} onClose={close} /></div>}
    {!['board', 'outdoor'].includes(source) && <SavedMechanics key={source} source={source} columns={columns} onAdd={onAdd} onClose={onClose} view={savedViews[source]} onView={patch => setSavedViews(value => ({ ...value, [source]: { ...value[source], ...patch } }))} />}
  </div></div>, document.body);
}
