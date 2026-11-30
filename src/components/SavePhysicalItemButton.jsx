import React, { useEffect, useState } from 'react';
import { useGame, useLibrary, useLibraryDispatch } from '../state/store.jsx';
import { genId } from '../data/csvSchemas.js';
import { physicalItemTemplate } from '../lib/itemTaxonomy.js';
import { PrimIcon } from './bits.jsx';

export default function SavePhysicalItemButton({ item, iconOnly = false }) {
  const game = useGame(), library = useLibrary(), dispatch = useLibraryDispatch();
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (!saved) return; const timer = setTimeout(() => setSaved(false), 4000); return () => clearTimeout(timer); }, [saved]);
  const label = saved ? `${item.name} saved to Physical library` : `Save ${item.name} to Physical library`;
  const save = event => {
    event.stopPropagation();
    const id = genId(library.items || {}, 'LIB-ITM-');
    dispatch({ type: 'ADD_ENTITY', coll: 'items', entity: physicalItemTemplate(item, game, id) });
    setSaved(true);
  };
  const button = <button type="button" className={iconOnly ? 'prop-card-save' : 'btn small prop-footer-save'} aria-label={label} title={label} disabled={saved} onClick={save}>
    <PrimIcon icon={saved ? 'check' : 'save'} size={15} />{!iconOnly && (saved ? 'Saved to Physical library' : 'Save item to Library')}
  </button>;
  return iconOnly ? <>{button}<span role="status" className="prop-save-status">{saved ? label : ''}</span></> : <div className="isect prop-save-footer">{button}</div>;
}
