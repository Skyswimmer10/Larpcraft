import React, { useId, useState } from 'react';
import { physicalGraphRecords } from '../lib/itemTaxonomy.js';
import { Chip, SectionLabel } from './bits.jsx';

function Picker({ label, records, onPick }) {
  const [query, setQuery] = useState('');
  const id = useId();
  return <details className="prop-relation-picker"><summary>{label}</summary>
    <input className="field-input" type="search" aria-label={`Search ${label.toLowerCase()}`} placeholder="Find by name…" value={query} onChange={event => setQuery(event.target.value)} />
    <div className="prop-relation-options" aria-label={label} id={id}>
      {records.filter(record => record.label.toLowerCase().includes(query.trim().toLowerCase())).map(record => <button type="button" key={record.key} title={record.note || record.label} onClick={event => { onPick(record); event.currentTarget.closest('details').open = false; setQuery(''); }}>{record.label}{record.note && <small>{record.note}</small>}</button>)}
      {!records.length && <small>No available records yet.</small>}
    </div>
  </details>;
}

export default function PhysicalItemRelations({ item, game, library, onChange, dispatch, onSelect }) {
  const storyItems = game ? physicalGraphRecords(game).filter(record => record.node.kind === 'item' && !record.node.mechKind && !record.node.characterInput) : [];
  const linkedStoryItems = storyItems.filter(record => record.node.itemId === item.id);
  const mechanics = Object.values(library.mechanics || {});
  const actionRecords = game ? physicalGraphRecords(game, ['taskNodes']).filter(record => record.node.mechKind || ['mechanic', 'objective', 'rule', 'effect', 'power'].includes(record.node.kind)) : [];
  const actionRefs = item.mechanicalActionRefs || [];
  const open = record => onSelect?.({ kind: 'graphnode', id: record.node.id, scope: record.scope });
  const linkStory = (record, itemId) => dispatch({ type: 'GRAPH_UPDATE_NODE', scope: record.scope, id: record.node.id, patch: { itemId } });
  return <section className="isect prop-relations" aria-label="Item relationships">
    <SectionLabel>Linked Story Items</SectionLabel>
    <div className="chips">{linkedStoryItems.map(record => <Chip key={record.key} color="#5CA8F5" onClick={() => open(record)} onRemove={() => linkStory(record, null)}>{record.node.title || 'Untitled story item'}</Chip>)}</div>
    {game ? <Picker label="+ Link story item" records={storyItems.filter(record => record.node.itemId !== item.id).map(record => ({ ...record, label: record.node.title || 'Untitled story item', note: record.node.itemId ? `Replaces ${game.items?.[record.node.itemId]?.name || 'existing prop link'}` : '' }))} onPick={record => linkStory(record, item.id)} />
      : <small className="hint">Link story items after adding this prop to a game.</small>}
    <SectionLabel>Linked Mechanical Actions</SectionLabel>
    <div className="chips">
      {(item.mechanicIds || []).map(id => <Chip key={id} color="#A87BF0" onClick={() => onSelect?.({ kind: 'lib-mechanics', id })} onRemove={() => onChange({ mechanicIds: item.mechanicIds.filter(value => value !== id) })}>{library.mechanics[id]?.name || `${id} (unavailable)`}</Chip>)}
      {actionRefs.map(ref => { const record = actionRecords.find(candidate => candidate.key === ref.key); return <Chip key={ref.key} color="#A87BF0" onClick={record ? () => open(record) : undefined} onRemove={() => onChange({ mechanicalActionRefs: actionRefs.filter(value => value.key !== ref.key) })}>{record?.node.title || `${ref.label || 'Action'} (unavailable)`}</Chip>; })}
    </div>
    <Picker label="+ Link mechanical action" records={[
      ...mechanics.filter(record => !(item.mechanicIds || []).includes(record.id)).map(record => ({ key: record.id, id: record.id, label: record.name || record.id, source: 'library', note: 'Reusable mechanic' })),
      ...actionRecords.filter(record => !actionRefs.some(ref => ref.key === record.key)).map(record => ({ ...record, label: record.node.title || 'Untitled action', source: 'game', note: 'Game action' })),
    ]} onPick={record => record.source === 'library' ? onChange({ mechanicIds: [...(item.mechanicIds || []), record.id] }) : onChange({ mechanicalActionRefs: [...actionRefs, { key: record.key, scope: record.scope, id: record.node.id, label: record.label }] })} />
  </section>;
}

export function PhysicalItemSensors({ item, sensors, onChange }) {
  if (item.type !== 'electronics') return null;
  const requirements = item.sensorReqs || [];
  return <section className="isect" aria-label="Electronics sensor requirements"><SectionLabel>Sensor hardware</SectionLabel>
    <div className="chips">{requirements.map(req => <Chip key={req.sensorId} color="#3EC6D6" title={req.note} onRemove={() => onChange({ sensorReqs: requirements.filter(value => value.sensorId !== req.sensorId) })}>{sensors[req.sensorId]?.label || sensors[req.sensorId]?.kind || `${req.sensorId} (unavailable)`}</Chip>)}</div>
    <Picker label="+ Link sensor hardware" records={Object.values(sensors).filter(sensor => !requirements.some(req => req.sensorId === sensor.id)).map(sensor => ({ key: sensor.id, label: sensor.label || sensor.kind || sensor.id, id: sensor.id }))} onPick={sensor => onChange({ sensorReqs: [...requirements, { sensorId: sensor.id, note: '' }] })} />
  </section>;
}
