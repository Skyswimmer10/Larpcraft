import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame, useDispatch, useLibrary, useLibraryDispatch } from '../state/store.jsx';
import FrameworkExampleButton, { useFrameworkExample } from './FrameworkExampleButton.jsx';
import { locateGraph } from '../state/reducer.js';
import { relationshipEntity } from '../lib/relationships.js';
import { savedWizardSession } from '../lib/narrativeMemory.js';
import { wizardLibraryRecord } from '../lib/narrativeWizard.js';
import { WOJAK_CHARACTER_ID, WOJAK_GROUP_ID, WOJAK_CHARACTER, WOJAK_GROUP, WOJAK_ARCHETYPES, WOJAK_FAMILIES, WOJAK_CHARACTER_FIELDS, WOJAK_PATTERNS, WOJAK_SOURCES, wojakLens, wojakArtwork, wojakPattern, wojakCharacterSummary } from '../data/wojak.js';
import { wojakRef, wojakRecord, wojakCharacters, wojakGroupRoles, wojakRolePairs, wojakParticipant, wojakGroupPreview, initialWojakGroup, buildWojakCharacter, buildWojakGroup } from '../lib/wojakWizard.js';
import { PrimIcon } from './bits.jsx';
import './WojakWizard.css';

const clone = value => JSON.parse(JSON.stringify(value));
export function WojakPortrait({ archetype, fallback }) {
  const art = wojakArtwork(archetype);
  return art ? <span className="wj-artwork" aria-hidden="true" title={art.sourceName}><img src={art.file} alt="" loading="lazy" /></span> : <span className="wj-symbol" aria-hidden="true" title="No matching reference image in the supplied folder">{fallback}</span>;
}
function Field({ label, value, onChange, placeholder, rows }) {
  return <label className="wj-field"><span>{label}</span>{rows ? <textarea className="field-input" rows={rows} value={value || ''} placeholder={placeholder} onChange={event => onChange(event.target.value)} /> : <input className="field-input" value={value || ''} placeholder={placeholder} onChange={event => onChange(event.target.value)} />}</label>;
}
function Choices({ label, icon = 'branches', color = '#9bbbdc', options, value, onChange, detail, onDetail, onFocus }) {
  return <fieldset className="wj-question" style={{ '--wj-accent': color }} onFocus={onFocus}><legend><PrimIcon icon={icon} size={16} />{label}</legend><div className="wj-choices">{options.map((option, index) => <button type="button" key={option} aria-pressed={value === option} onClick={() => onChange(value === option ? '' : option)}><span aria-hidden="true">{['◇', '◈', '✦'][index % 3]}</span>{option}</button>)}</div>
    {onDetail && <details className="wj-detail" open={detail?.trim() ? true : undefined}><summary>Your detail or alternative</summary><Field label="Specific detail" value={detail} onChange={onDetail} rows={2} placeholder="Make this specific to your story…" /></details>}</fieldset>;
}
export function WojakPersonPicker({ label, assignment = {}, game, onChange, onDevelop }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState(''), [active, setActive] = useState(-1);
  const id = useId(), root = useRef(null), people = wojakCharacters(game), current = wojakParticipant(game, assignment);
  const visible = people.filter(person => person.name.toLowerCase().includes(query.toLowerCase()));
  const choose = person => { onChange({ ...assignment, name: person.name, ref: person.ref }); setOpen(false); setQuery(''); setActive(0); };
  return <section className="wj-person-picker" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <label htmlFor={id}>{label}</label><div className="wj-person-search">{current.ref && !current.missing && relationshipEntity(game, current.ref)?.image?.dataUrl && <img src={relationshipEntity(game, current.ref).image.dataUrl} alt="" />}
      <input id={id} className="field-input" role="combobox" aria-expanded={open} aria-controls={id + '-list'} aria-autocomplete="list" aria-activedescendant={open && visible[active] ? id + '-' + active : undefined} value={current.name} placeholder="Find a character or enter a new name…" onFocus={() => { setOpen(true); setQuery(''); setActive(-1); }} onChange={event => { onChange({ ...assignment, name: event.target.value, ref: null }); setQuery(event.target.value); setActive(-1); setOpen(true); }} onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); setActive(index => Math.max(0, Math.min(visible.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))); }
        if (event.key === 'Enter' && open) { event.preventDefault(); if (query && visible.length === 1 && visible[0].name.toLowerCase() === query.toLowerCase()) choose(visible[0]); else if (visible[active]) choose(visible[active]); else setOpen(false); }
      }} /><button type="button" aria-label={`Browse characters for ${label}`} aria-expanded={open} onClick={() => { setOpen(value => !value); setQuery(''); setActive(0); }}>⌄</button></div>
    {open && <div className="wj-person-options" id={id + '-list'} role="listbox" aria-label={`Characters for ${label}`}>{visible.map((person, index) => <button type="button" id={id + '-' + index} key={person.key} role="option" aria-selected={index === active} onMouseDown={event => event.preventDefault()} onClick={() => choose(person)}>{person.node.image?.dataUrl ? <img src={person.node.image.dataUrl} alt="" /> : <PrimIcon icon="user" size={16} />}<span>{person.name}</span><small>{wojakLens(person.archetype)?.name}</small></button>)}{current.name.trim() && !current.ref && <button type="button" role="option" aria-selected="false" onMouseDown={event => event.preventDefault()} onClick={() => setOpen(false)}>＋ New character: {current.name.trim()}</button>}{!visible.length && !current.name.trim() && <p>No characters yet. Enter a new name.</p>}</div>}
    <div className="wj-person-meta"><small>{current.missing ? 'Profile unavailable · choose another or enter a new name' : current.ref ? 'Linked character' : current.name.trim() ? 'New character · created when you save' : 'Existing or new character'}</small>{current.name.trim() && onDevelop && <button type="button" className="linkbtn" onClick={onDevelop}>Develop character ↗</button>}</div>
  </section>;
}

export function WojakWizardButton({ sourceId = WOJAK_GROUP_ID, targetId, scope, label = 'Relationship archetypes', className = 'btn small' }) {
  const [open, setOpen] = useState(false);
  return <><button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>{open && <WojakWizard sourceId={sourceId} targetId={targetId} scope={scope} onClose={() => setOpen(false)} />}</>;
}

export default function WojakWizard(props) {
  const game = useGame(), dispatch = useDispatch(), library = useLibrary(), libraryDispatch = useLibraryDispatch();
  return <WojakWorkshop {...props} environment={{ game, dispatch, library, libraryDispatch }} />;
}
export function WojakWorkshop({ environment, sourceId = WOJAK_CHARACTER_ID, targetId: initialTargetId, scope = { coll: 'nodes' }, record: requestedRecord, anchor, initialName = '', initialArchetype = '', onClose, onSaved, onBack }) {
  const example = useFrameworkExample();
  const { game, dispatch, library, libraryDispatch } = environment;
  const isGroup = sourceId === WOJAK_GROUP_ID, source = isGroup ? WOJAK_GROUP : WOJAK_CHARACTER, graph = locateGraph(game, scope);
  const initialTarget = graph.nodes[initialTargetId], validTarget = initialTarget?.kind === (isGroup ? 'group' : 'character') ? initialTarget : null;
  const [targetId, setTargetId] = useState(validTarget?.id || '');
  const target = graph.nodes[targetId];
  const [record, setRecord] = useState(requestedRecord?.sourceId === sourceId ? requestedRecord : wojakRecord(validTarget, sourceId));
  const draftKey = useRef(JSON.stringify(['wojak', sourceId, scope.coll, scope.parentPath || (scope.parentId ? [scope.parentId] : []), validTarget?.id || '', record?.sessionId || '', anchor?.ref || null, initialName])).current;
  const [draft, setDraft] = useState(() => {
    if (example) return clone(example.draft);
    if (game.groupWizardDrafts?.[draftKey]) return clone(game.groupWizardDrafts[draftKey].content);
    const session = record && validTarget && savedWizardSession(validTarget, library, record);
    if (isGroup) return { ...(record?.wojakDraft ? clone(record.wojakDraft) : initialWojakGroup(anchor ? WOJAK_PATTERNS.find(p => p.roles.some(role => role.archetype === wojakLens(anchor.archetype)?.id))?.id || 'hope' : '', anchor)), title: validTarget?.title || record?.title || '', ...(session ? { answers: session.answers } : {}) };
    return { title: validTarget?.title || initialName, answers: session?.answers || (wojakLens(initialArchetype) ? { archetype: wojakLens(initialArchetype).name } : {}), banks: {} };
  });
  const [family, setFamily] = useState('All'), [query, setQuery] = useState(''), [step, setStep] = useState('people'), [activeField, setActiveField] = useState('');
  const [sideWizard, setSideWizard] = useState(null), [error, setError] = useState(''), [includeLibrary, setIncludeLibrary] = useState(false), [savedNotice, setSavedNotice] = useState('');
  const dialog = useRef(null), latest = useRef(draft), stopped = useRef(false), saveLock = useRef(false);
  latest.current = draft;
  const persist = () => { if (!example && !stopped.current) dispatch({ type: 'SAVE_GROUP_DRAFT', draft: { id: draftKey, sourceId, scope, targetId, content: latest.current } }); };
  const close = () => { persist(); onClose(); };
  useEffect(() => { const previous = document.activeElement, element = dialog.current; element.showModal(); return () => { element.close(); previous?.focus?.(); }; }, []);
  useEffect(() => { const timer = setTimeout(persist, 450); return () => clearTimeout(timer); }, [draft, targetId, dispatch]);
  const edit = update => { stopped.current = false; setError(''); setSavedNotice(''); setDraft(current => typeof update === 'function' ? update(current) : { ...current, ...update }); };
  const answer = (key, value) => { setActiveField(key); edit(current => ({ ...current, answers: { ...current.answers, [key]: value } })); };
  const selected = isGroup ? wojakPattern(draft.answers.pattern) : wojakLens(draft.answers.archetype);
  const catalogue = isGroup ? WOJAK_PATTERNS : WOJAK_ARCHETYPES;
  const visible = catalogue.filter(row => (family === 'All' || (isGroup ? row.size : row.family) === family) && `${row.name} ${row.core || row.detail}`.toLowerCase().includes(query.toLowerCase()));
  const choose = row => {
    if (selected?.id === row.id) return;
    setStep('people');
    if (isGroup) edit(current => {
      const banks = { ...current.banks, [current.answers.pattern || 'none']: { answers: current.answers, participants: current.participants, extraRoles: current.extraRoles } };
      const restored = banks[row.id] || initialWojakGroup(row.id, anchor);
      return { ...current, ...restored, title: current.title, banks };
    });
    else edit(current => ({ ...current, banks: { ...current.banks, [current.answers.archetype || 'custom']: current.answers }, answers: current.banks?.[row.name] || { archetype: row.name, voice: current.answers.voice || '', context: current.answers.context || '' } }));
  };
  const preview = isGroup ? wojakGroupPreview(game, draft) : wojakCharacterSummary({ title: draft.title, answers: draft.answers });
  const roles = isGroup ? wojakGroupRoles(draft) : [];
  const ready = !example && draft.title.trim() && (isGroup ? selected && roles.every(role => wojakParticipant(game, draft.participants?.[role.id]).name.trim()) : selected || draft.answers.customCore?.trim());
  const patchPerson = (key, value) => edit(current => ({ ...current, participants: { ...current.participants, [key]: value } }));
  const save = branch => {
    if (example || saveLock.current) return;
    saveLock.current = true;
    try {
      const id = targetId || 'WOJAK-' + crypto.randomUUID();
      const result = isGroup ? buildWojakGroup(game, { scope, targetId, id, draft, record }) : buildWojakCharacter(game, { scope, targetId, id, title: draft.title, answers: draft.answers, record });
      stopped.current = true;
      dispatch({ type: 'BATCH', actions: [result.action, { type: 'REMOVE_GROUP_DRAFT', id: draftKey }] });
      if (includeLibrary) libraryDispatch({ type: 'ADD_ENTITY', ...wizardLibraryRecord(result.node, 'LIB-WOJAK-' + crypto.randomUUID()) });
      setTargetId(result.node.id); setRecord(result.node.narrativeWizard); onSaved?.(result.node.id);
      if (branch) { setSavedNotice('Character saved. The relationship workshop opens separately.'); setSideWizard({ sourceId: WOJAK_GROUP_ID, anchor: { ref: result.ref, name: draft.title.trim(), archetype: draft.answers.archetype } }); }
      else onClose();
    } catch (reason) { setError(reason.message); }
    finally { saveLock.current = false; }
  };
  return createPortal(<><dialog ref={dialog} className="wj-wizard" aria-label={source.label} onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }}>
    <header className="wj-header"><div><small>{isGroup ? 'Group relationship archetypes' : 'Character framework'} · Wojak</small><h2>{source.label}</h2></div><div className="wj-header-actions"><FrameworkExampleButton sourceId={sourceId} /><details className="wj-about"><summary aria-label="About Wojak frameworks">ⓘ</summary><div><b>Optional storytelling lenses</b><p>{source.summary}</p><p>{source.description}</p>{WOJAK_SOURCES.map(item => <p key={item.label}>{item.url ? <a href={item.url} target="_blank" rel="noreferrer">{item.label}</a> : item.label}</p>)}</div></details><button type="button" className="btn small" onClick={close}>Close</button></div></header>
    <div className="wj-body"><aside className="wj-catalogue" aria-label={isGroup ? 'Relationship pattern catalogue' : 'Archetype catalogue'}><input type="search" className="field-input" aria-label={isGroup ? 'Find a relationship pattern' : 'Find an archetype'} placeholder="Search…" value={query} onChange={event => setQuery(event.target.value)} /><div className="wj-families" role="group" aria-label="Catalogue categories">{['All', ...(isGroup ? ['Dyad', 'Triad', 'Group'] : WOJAK_FAMILIES)].map(key => <button type="button" key={key} aria-pressed={family === key} onClick={() => setFamily(key)}>{key}</button>)}</div><div className="wj-catalogue-list">{visible.map(row => <button type="button" className="wj-lens" key={row.id} style={{ '--wj-accent': row.color }} aria-pressed={selected?.id === row.id} onClick={() => choose(row)}><WojakPortrait archetype={isGroup ? null : row.id} fallback={row.symbol} /><span><b>{row.name}</b><small>{isGroup ? row.size : row.family}</small></span></button>)}{!visible.length && <p>No matches. Try another category or search.</p>}{!isGroup && <button type="button" className="wj-lens wj-custom" aria-pressed={!selected && draft.answers.archetype === 'Custom'} onClick={() => edit(current => ({ ...current, banks: { ...current.banks, [current.answers.archetype || 'custom']: current.answers }, answers: current.banks?.Custom || { archetype: 'Custom', customCore: '' } }))}>＋ Custom archetype</button>}</div><small className="wj-catalogue-note">{isGroup ? 'Patterns guide the arrangement. People can differ from their assigned roles.' : `${WOJAK_ARCHETYPES.length} reference personas + custom. Labels do not set age, gender or ability.`}</small></aside>
      <main className="wj-main"><div className="wj-identity"><Field label={isGroup ? 'Group name' : 'Character name'} value={draft.title} onChange={title => edit({ title })} placeholder={isGroup ? 'Name this group…' : 'Name this character…'} />{targetId && <small>Editing {target?.title || draft.title} · this game</small>}</div>
        {selected ? <section className="wj-selected" style={{ '--wj-accent': selected.color }}><WojakPortrait archetype={isGroup ? null : selected.id} fallback={selected.symbol} /><div><h3>{selected.name}</h3><p>{selected.core || selected.detail}</p></div></section> : <p className="wj-empty">{isGroup ? 'Choose a dyad, triad or group pattern to begin.' : 'Choose an archetype, or create your own. Every detail is optional.'}</p>}
        {!isGroup && (selected || draft.answers.archetype === 'Custom') && <>{!selected && <Field label="Your archetype’s outlook" value={draft.answers.customCore} onChange={value => answer('customCore', value)} rows={2} placeholder="What recognisable outlook does this character express?" />}<div className="wj-character-fields">{WOJAK_CHARACTER_FIELDS.map(field => <Choices key={field.key} label={field.label} icon={field.icon} color={field.color} options={selected?.[field.key] || []} value={draft.answers[field.key]} onChange={value => answer(field.key, value)} detail={draft.answers[field.key + ':detail']} onDetail={value => answer(field.key + ':detail', value)} onFocus={() => setActiveField(field.key)} />)}</div><div className="wj-two"><Field label="Voice · optional" value={draft.answers.voice} onChange={value => answer('voice', value)} rows={2} placeholder="One line or a characteristic way of speaking…" /><Field label="Situation · optional" value={draft.answers.context} onChange={value => answer('context', value)} rows={2} placeholder="Where this side of them becomes visible…" /></div></>}
        {isGroup && selected && <><nav className="wj-tabs" aria-label="Relationship workshop sections">{[['people', 'People & roles'], ['dynamic', 'Friction & change'], ['review', 'Review']].map(([key, label]) => <button type="button" key={key} aria-current={step === key ? 'step' : undefined} onClick={() => setStep(key)}>{label}</button>)}</nav>
          {step === 'people' && <><div className="wj-cast">{roles.map((role, index) => { const person = draft.participants?.[role.id] || {}, suggested = wojakLens(role.archetype); return <article className="wj-role-card" key={role.id} style={{ '--wj-accent': suggested?.color || '#9fbdcd' }}><header><WojakPortrait archetype={role.archetype} fallback={index + 1} /><div><b>{role.name}</b><small>{suggested?.name || 'Additional viewpoint'}</small></div>{index >= selected.roles.length && <button type="button" className="linkbtn" aria-label={`Remove ${role.name}`} onClick={() => edit(current => ({ ...current, extraRoles: current.extraRoles.filter(item => item.id !== role.id) }))}>×</button>}</header><WojakPersonPicker label={`Character for ${role.name}`} assignment={person} game={game} onChange={value => patchPerson(role.id, value)} onDevelop={example ? undefined : () => setSideWizard({ sourceId: WOJAK_CHARACTER_ID, targetId: person.ref?.nodeId, scope: person.ref ? { coll: person.ref.coll, parentPath: person.ref.parentPath } : scope, initialName: person.name, initialArchetype: role.archetype, slot: role.id })} /><Field label="Needs from the others" value={person.need} onChange={need => patchPerson(role.id, { ...person, need })} placeholder={role.need || 'Recognition, safety, freedom…'} /></article>; })}</div>{selected.size === 'Group' && <button type="button" className="btn small" onClick={() => edit(current => ({ ...current, extraRoles: [...(current.extraRoles || []), { id: 'extra-' + crypto.randomUUID(), name: `Additional member ${(current.extraRoles || []).length + 1}`, archetype: '', need: '' }] }))}>＋ Another viewpoint</button>}<p className="wj-help">A role applies in this group. It does not replace a character’s profile.</p></>}
          {step === 'dynamic' && <><div className="wj-dynamic-fields"><Choices label="What do they share?" icon="users" options={['A task they cannot finish alone', 'A place they both want to protect', 'A relationship neither wants to lose', 'Access to a limited resource', 'A promise they made together', 'A problem affecting everyone']} value={draft.answers.shared} onChange={value => answer('shared', value)} /><Choices label="Where do their worldviews collide?" color="#d6a0ad" options={selected.tensions} value={draft.answers.friction} onChange={value => answer('friction', value)} /><Choices label="What could put this to the test?" color="#ddbf85" options={selected.turns} value={draft.answers.trigger} onChange={value => answer('trigger', value)} /><Choices label="What could change?" color="#84c8ad" options={selected.possibilities} value={draft.answers.possibility} onChange={value => answer('possibility', value)} /></div><Field label="Your specific detail · optional" value={draft.answers.detail} onChange={value => answer('detail', value)} rows={3} placeholder="The particular object, promise, incident or disagreement…" /><p className="wj-help">Tests and developments remain possibilities until you make them happen in the story.</p></>}
          {step === 'review' && <><p className="wj-prose">{preview}</p><label className="wj-check"><input type="checkbox" checked={draft.linkRelationships !== false} onChange={event => edit({ linkRelationships: event.target.checked })} />Create or update shared relationship lines between these characters</label>{draft.linkRelationships !== false && <div className="wj-pair-options">{wojakRolePairs(draft).map(pair => <label className="wj-check" key={pair.key}><input type="checkbox" checked={!(draft.excludedPairs || []).includes(pair.key)} onChange={event => edit({ excludedPairs: event.target.checked ? (draft.excludedPairs || []).filter(key => key !== pair.key) : [...(draft.excludedPairs || []), pair.key] })} />{wojakParticipant(game, draft.participants?.[pair.a.id]).name || pair.a.name} ↔ {wojakParticipant(game, draft.participants?.[pair.b.id]).name || pair.b.name}</label>)}</div>}<p className="wj-help">Click a relationship line on the canvas to read its description. The saved group input reopens this workshop.</p></>}
        </>}
        {error && <p className="wj-error" role="alert">{error}</p>}{savedNotice && <p role="status">{savedNotice}</p>}
      </main><aside className="wj-preview" aria-label="Live story preview"><h3>{isGroup ? 'The group so far' : 'The character so far'}</h3>{preview ? preview.split('\n\n').map((paragraph, index) => <p className={`wj-prose${draft.answers[activeField] && paragraph.includes(draft.answers[activeField]) ? ' wj-highlight' : ''}`} key={index}>{paragraph}</p>) : <p className="wj-help">Your choices build the description here.</p>}{isGroup && roles.length > 0 && <div className="wj-mini-cast">{roles.map(role => { const person = wojakParticipant(game, draft.participants?.[role.id]); return person.name ? <span key={role.id}><PrimIcon icon="user" size={13} />{person.name}</span> : null; })}</div>}</aside></div>
    <footer className="wj-footer"><div>{onBack && <button type="button" className="btn small" onClick={() => { persist(); onBack(); }}>Catalogue</button>}<small>{example ? 'Example · temporary' : 'Draft kept locally'}</small></div><div><label className="wj-check"><input type="checkbox" checked={includeLibrary} onChange={event => setIncludeLibrary(event.target.checked)} />Also save to library</label>{!isGroup && <button type="button" className="btn small" disabled={!ready || !!targetId && !target} onClick={() => save(true)}><PrimIcon icon="users" size={15} />Save &amp; explore relationships ↗</button>}<button type="button" className="btn primary" disabled={!ready || !!targetId && !target} onClick={() => save(false)}>{isGroup ? draft.linkRelationships === false ? 'Save group' : 'Save group + relationships' : 'Save character'}</button></div></footer>
  </dialog>{sideWizard && <WojakWorkshop key={sideWizard.slot || 'relationship-branch'} {...sideWizard} environment={environment} scope={sideWizard.scope || scope} onClose={() => setSideWizard(null)} onSaved={id => { if (sideWizard.slot) { const ref = wojakRef(sideWizard.scope || scope, id); patchPerson(sideWizard.slot, { ...draft.participants?.[sideWizard.slot], name: sideWizard.initialName || relationshipEntity(game, ref)?.title || '', ref }); } }} />}</>, document.body);
}
