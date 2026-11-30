import React, { useId } from 'react';
import './ItemClassification.css';

function Choices({ label, value, options, onChange }) {
  return <fieldset className="prop-choices"><legend>{label}</legend><div>
    {options.map(([id, text]) => <button type="button" key={id} aria-pressed={value === id}
      className={value === id ? 'on' : ''} onClick={() => onChange(id)}>{text}</button>)}
  </div></fieldset>;
}

export default function ItemClassificationFields({ item, types, onChange, categoryOnly = false, detailsOnly = false }) {
  const id = useId();
  const currency = item.currency || {};
  const changeCurrency = patch => onChange({ currency: { ...currency, ...patch } });
  return <section className="isect prop-classification" aria-label="Physical prop classification">
    {!detailsOnly && <><label htmlFor={`${id}-category`}>Primary category</label>
    <select id={`${id}-category`} className="field-input" value={item.type} onChange={e => onChange({ type: e.target.value })}>
      {Object.values(types).map(type => <option key={type.id} value={type.id}>{type.label}</option>)}
      {!types[item.type] && <option value={item.type}>{item.type} (unlisted category)</option>}
    </select></>}
    {!categoryOnly && <><Choices label="Interaction · optional" value={item.interaction_type || ''}
      options={[[ '', 'Unspecified' ], [ 'active', '↗ Active' ], [ 'passive', '◇ Passive' ]]}
      onChange={interaction_type => onChange({ interaction_type })} />
    {item.type === 'currency' && <div className="prop-currency">
      <Choices label="Currency type" value={currency.kind || ''} options={[[ '', 'Unspecified' ], [ 'in-game', 'In-game' ], [ 'real', 'Real money' ]]} onChange={kind => changeCurrency({ kind })} />
      <Choices label="Currency origin" value={currency.origin || ''} options={[[ '', 'Unspecified' ], [ 'local', 'Local' ], [ 'foreign', 'Foreign' ]]} onChange={origin => changeCurrency({ origin })} />
      <label htmlFor={`${id}-currency`}>Currency / issuing place</label>
      <input id={`${id}-currency`} className="field-input" value={currency.name || ''} placeholder="e.g. Euros, Crown credits" onChange={e => changeCurrency({ name: e.target.value })} />
      <label htmlFor={`${id}-denomination`}>Denomination · optional</label>
      <input id={`${id}-denomination`} className="field-input" value={currency.denomination || ''} placeholder="e.g. 5, 10, mixed coins" onChange={e => changeCurrency({ denomination: e.target.value })} />
    </div>}</>}
  </section>;
}

export function InteractionFilter({ value, onChange }) {
  return <select className="field-input prop-filter" aria-label="Filter by interaction" value={value} onChange={e => onChange(e.target.value)}>
    <option value="all">All interactions</option><option value="active">Active</option><option value="passive">Passive</option><option value="">Unspecified</option>
  </select>;
}
