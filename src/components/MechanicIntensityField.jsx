import React from 'react';

export default function MechanicIntensityField({ field, value, onChange }) {
  return <fieldset className="mechanic-intensity"><legend>{field.label}</legend><div>
    {field.options.map((option, index) => <button key={option} type="button" aria-pressed={String(value || field.options[0]).toLowerCase() === option.toLowerCase()}
      style={{ '--intensity': (index + 1) / field.options.length }} onClick={() => onChange(option)}><small>{index + 1}</small>{option}</button>)}
  </div></fieldset>;
}
