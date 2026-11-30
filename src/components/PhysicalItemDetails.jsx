import React, { useId } from 'react';
import ItemClassificationFields from './ItemClassificationFields.jsx';
import { SectionLabel } from './bits.jsx';

export const PROP_FIELDS = {
  electronics: [
    ['hardware', 'Hardware / sensor type', ['NFC', 'RFID', 'Bluetooth', 'GPS', 'Sensor', 'Other']],
    ['power', 'Power / battery', 'e.g. Rechargeable, AA, USB-C; runtime'],
    ['connectivity', 'Network / connectivity', 'e.g. Local Wi-Fi, BLE, standalone'],
    ['payload', 'Firmware / payload ID', 'e.g. NFC UID, firmware version, endpoint URL'],
  ],
  wearable: [
    ['size', 'Size / fit', ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One-size', 'Adjustable', 'Custom']],
    ['assignedRole', 'Assigned role / actor', 'Role or actor who wears this'],
    ['care', 'Wash / care notes', 'Cleaning and turnaround between games'],
  ],
  tool: [
    ['safety', 'Safety / handling', ['Safe', 'Crew supervision required', 'Sharp / heavy', 'Other']],
    ['reset', 'Reset / recharge requirement', 'e.g. Replace flare, recharge flashlight'],
  ],
  key: [['targetLock', 'Target lock / door ID', 'Lock, door or container'], ['copies', 'Key copy count', 'number']],
  document: [
    ['format', 'Material / format', ['Book', 'Laminated map', 'Loose paper', 'Sticky note', 'Sticker', 'Other']],
    ['assetUrl', 'Print / asset file link', 'Printable PDF or image URL'],
    ['quantity', 'Print quantity', 'number'], ['replenishment', 'Replenishment', 'When to replace used or collected copies'],
  ],
  currency: [['quantity', 'Bill / coin count', 'number'], ['totalValue', 'Total value', 'number']],
  consumable: [
    ['quantity', 'Stock count', 'number'], ['dietary', 'Allergen / dietary info', 'Food ingredients, allergens or dietary needs'],
    ['expiration', 'Expiration date', 'date'], ['restockThreshold', 'Restock threshold', 'number'],
  ],
  prop: [['dimensions', 'Dimensions / storage footprint', 'e.g. 2 m plank; bulky crate'], ['quantity', 'Quantity', 'number']],
};

export default function PhysicalItemDetails({ item, types, onChange }) {
  const prefix = useId();
  const fields = item.physicalDetails?.[item.type] || {};
  const update = (key, value) => onChange({ physicalDetails: { ...(item.physicalDetails || {}), [item.type]: { ...fields, [key]: value } } });
  const asset = fields.assetUrl;
  const printable = typeof asset === 'string' && /^https?:\/\//i.test(asset);
  return <section className="prop-details" aria-label="Type-specific prop details">
    <ItemClassificationFields item={item} types={types} onChange={onChange} detailsOnly />
    <div className="isect prop-detail-fields">
      <SectionLabel>{types[item.type]?.label || 'Prop'} details</SectionLabel>
      {(PROP_FIELDS[item.type] || []).map(([key, label, input]) => <label className="prop-detail-field" key={key} htmlFor={`${prefix}-${key}`}>
        <span>{label}</span>
        {Array.isArray(input) ? <select className="field-input" id={`${prefix}-${key}`} value={fields[key] || ''} onChange={event => update(key, event.target.value)}>
          <option value="">Not specified</option>{input.map(option => <option key={option}>{option}</option>)}
        </select> : <input className="field-input" id={`${prefix}-${key}`} type={['number', 'date'].includes(input) ? input : 'text'} min={input === 'number' ? 0 : undefined} step={input === 'number' ? 'any' : undefined}
          placeholder={['number', 'date'].includes(input) ? undefined : input} value={fields[key] ?? ''}
          onChange={event => update(key, input === 'number' && event.target.value !== '' ? Math.max(0, Number(event.target.value)) : event.target.value)} />}
      </label>)}
      {printable && <a className="linkbtn" href={asset} target="_blank" rel="noreferrer">Open print asset ↗</a>}
    </div>
  </section>;
}
