import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame, useDispatch, useLibrary, useLibraryDispatch } from '../state/store.jsx';
import { locateGraph } from '../state/reducer.js';
import { FRAMEWORK_TYPES } from '../data/seed.js';
import { genId } from '../data/csvSchemas.js';
import { availableNarrativeFocus, narrativePurposeOptions } from '../data/narrativeGuidance.js';
import { VALUES_STEPS, VALUES_PURPOSES, VALUES_COPY as C, VALUES_OPTIONS as O } from '../data/humanValuesWizard.js';
import { createValuesDraft, valuesSteps, valuesInFocus, editValues, keepValuesAnswer, valuesSuggestions, addValuesRow, addCustomValue, valuesSummary, valuesOutput, valuesChecks, valuesFieldLabel, valuesStepFor, valuesImportText, importValuesModel, refreshValuesImports, valuesQuestions, valuesAnswers } from '../lib/humanValuesWizard.js';
import { copyDraft, getPath, wizardScopeKey, wizardEntities, savedWizardModels, wizardSessionRecord } from '../lib/storyWizardCore.js';
import { createWizardNode, appendWizardResult, reviseWizardResult, wizardLibraryRecord } from '../lib/narrativeWizard.js';
import { savedWizardSession } from '../lib/narrativeMemory.js';
import { visibleCanvasPlacement } from './FlowCanvas.jsx';
import { useStoryWizardDraft } from './useStoryWizardDraft.js';
import FrameworkExampleButton, { useFrameworkExample } from './FrameworkExampleButton.jsx';
import { ValuesText, ValuesSelect, ValuesToggle, ValueStateTrack, ValuesCustomEditor, ValuesStateEditor, ValuesRatings } from './HumanValuesControls.jsx';
import './FateWizard.css';
import './HumanValuesWizard.css';

function initialDraft(game, props) {
  const targetId = props.session?.targetId || props.initialTargetId || '';
  const draft = Object.values(game.valuesWizardDrafts || {}).filter(draft => draft.workspace?.scopeKey === wizardScopeKey(props.gameScope) && (draft.workspace?.targetId || '') === targetId && (!props.session || draft.workspace?.sessionId === props.session.record.sessionId)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
  if (draft?.schemaVersion > 1) throw new Error(C.unavailable);
  return draft ? copyDraft(draft) : createValuesDraft({ record: props.session?.record, answers: props.session?.answers, preferences: game.valuesWizardPreferences, customLibrary: game.humanValuesLibrary, purpose: props.session?.record.focus || availableNarrativeFocus(props.initialPurpose || game.valuesWizardPreferences?.lastPurpose, 'values'), targetId, scope: props.gameScope });
}
export default function HumanValuesWizard(props) {
  const game = useGame();
  const example = useFrameworkExample();
  const [initial] = useState(() => { try { return { draft: example?.draft || initialDraft(game, props) }; } catch (error) { return { error: error.message }; } });
  return initial.error ? <ValuesUnavailable error={initial.error} onClose={props.onClose} /> : <ValuesEditor {...props} initial={initial.draft} />;
}
function ValuesUnavailable({ error, onClose }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; el.showModal(); return () => el.close(); }, []);
  return createPortal(<dialog ref={ref} className="narrative-wizard" onCancel={event => { event.preventDefault(); onClose(); }}><div className="nw-main"><p>{error}</p><button type="button" className="btn" onClick={onClose}>{C.close}</button></div></dialog>, document.body);
}
function ValuesEditor({ initial, session, sessions = [], onContinueSession, onClose, onBack, onSaved }) {
  const example = useFrameworkExample();
  const headingId = example ? 'values-example-title' : 'values-title';
  const game = useGame(), library = useLibrary(), dispatch = useDispatch(), libraryDispatch = useLibraryDispatch();
  const editor = useStoryWizardDraft(initial, dispatch, 'SAVE_VALUES_DRAFT'), { draft, transition } = editor;
  const [finished, setFinished] = useState(null), [draftKey, setDraftKey] = useState(''), [modelKey, setModelKey] = useState(''), [importKey, setImportKey] = useState('');
  const [replacement, setReplacement] = useState(null);
  const dialog = useRef(null), main = useRef(null), busy = useRef(false);
  const advanced = draft.meta.depth === 'advanced', steps = valuesSteps(draft), step = steps.some(row => row.key === draft.lastStep) ? draft.lastStep : 'review';
  const preferences = game.valuesWizardPreferences || {}, scope = draft.workspace.scope || { coll: 'nodes' }, graph = locateGraph(game, scope), target = graph.nodes[draft.workspace.targetId];
  const record = wizardSessionRecord(target, draft.workspace, 'humanValues'), locked = !!draft.locks[step], active = valuesInFocus(draft), checks = valuesChecks(draft), output = valuesOutput(draft);
  const entities = useMemo(() => wizardEntities(game), [game.nodes, game.masterNodes, game.locations, game.items, game.teams, game.players]);
  const models = useMemo(() => savedWizardModels(game, 'humanValues'), [game.nodes, game.masterNodes]);
  const imports = useMemo(() => [...savedWizardModels(game, 'fate'), ...savedWizardModels(game, 'kolbLearningCycle')], [game.nodes, game.masterNodes]);
  const entityOptions = entities.map(entity => ({ value: entity.key, label: `${entity.name} · ${entity.type}` }));
  const stale = Object.entries(draft.fieldMeta).filter(([path, meta]) => meta.stale && getPath(draft, path));
  const edit = (path, value) => {
    if (path === 'meta.purpose' && (record || !value)) return;
    transition(current => editValues(current, path, value), typeof value === 'string' ? path : null);
    const preference = { 'meta.depth': 'lastDepth', 'meta.purpose': 'lastPurpose', 'output.format': 'lastFormat' }[path];
    if (preference) dispatch({ type: 'SET_VALUES_PREFERENCES', preferences: { ...preferences, [preference]: value } });
  };
  const go = key => edit('lastStep', key);
  const focusValue = (index, replaceIndex) => {
    const value = draft.values[index];
    transition(current => {
      if (replaceIndex !== undefined) current = editValues(current, `values.${replaceIndex}.column`, 'watch');
      return editValues(current, `values.${index}.column`, 'inPlay');
    });
    dispatch({ type: 'SET_VALUES_PREFERENCES', preferences: { ...preferences, usage: { ...preferences.usage, [value.id]: (preferences.usage?.[value.id] || 0) + 1 } } });
    setReplacement(null);
  };
  const next = () => go(steps[steps.findIndex(row => row.key === step) + 1]?.key || 'review');
  const close = () => { editor.persist(); onClose(); };
  const previous = () => { const index = steps.findIndex(row => row.key === step); index > 0 ? go(steps[index - 1].key) : close(); };
  useEffect(() => { const before = document.activeElement, el = dialog.current; el.showModal(); return () => { el.close(); before?.focus?.(); }; }, []);
  useEffect(() => {
    main.current?.scrollTo(0, 0); main.current?.focus();
    const nav = dialog.current?.querySelector('.hv-stepper'), current = nav?.querySelector('[aria-current]');
    if (current && nav.scrollWidth > nav.clientWidth) nav.scrollLeft += current.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - current.clientWidth) / 2;
  }, [step]);
  useEffect(() => { editor.synchronize(current => refreshValuesImports(current, imports)); }, [imports]);
  const text = (label, path, rows = 3) => <ValuesText label={label} value={getPath(draft, path)} onChange={value => edit(path, value)} rows={rows} />;
  const select = (label, path, options, disabled = false) => <ValuesSelect label={label} value={getPath(draft, path)} options={options} disabled={disabled} onChange={value => edit(path, value)} />;
  const toggle = (label, path) => <ValuesToggle label={label} checked={getPath(draft, path)} onChange={value => edit(path, value)} />;
  const addRow = (type, index) => transition(current => addValuesRow(current, type, index));
  const removeRow = (path, id) => edit(path, getPath(draft, path).filter(row => row.id !== id));
  const fresh = model => {
    const saved = model && savedWizardSession(model.node, library, model.record);
    const next = createValuesDraft({ record: saved?.record, answers: saved?.answers, preferences, customLibrary: game.humanValuesLibrary, purpose: saved?.record.focus || draft.meta.purpose, scope });
    next.workspace = { targetId: '', scope, scopeKey: wizardScopeKey(scope), sessionId: null }; next.lastStep = 'setup';
    if (model) next.title = `${model.record.title} — copy`;
    editor.replace(next);
  };
  const save = includeLibrary => {
    if (example || busy.current || !draft.title.trim() || (draft.workspace.targetId && !target)) return;
    const id = record?.resultId || genId(graph.nodes, `${game.meta.prefix}-N-`);
    let node = createWizardNode({ source: FRAMEWORK_TYPES.humanValues, type: 'framework', title: draft.title, context: draft.context, focus: draft.meta.purpose, questions: valuesQuestions(draft), answers: valuesAnswers(draft), valuesDraft: draft, id, position: visibleCanvasPlacement({ x: 100, y: 100 }), characterTemplate: game.meta.characterCardTemplate });
    if (record?.sessionId) node.narrativeWizard.sessionId = record.sessionId;
    if (target) node = record ? reviseWizardResult({ ...target, narrativeWizard: { ...record, answers: savedWizardSession(target, library, record)?.answers || record.answers } }, node, FRAMEWORK_TYPES.humanValues) : appendWizardResult(target, node);
    const action = target ? { type: 'GRAPH_UPDATE_NODE', scope, id: target.id, patch: { ...(record ? { title: node.title, name: node.name } : {}), body: node.body, description: node.description, ...(node.characterProfile ? { characterProfile: node.characterProfile } : {}), ...(node.characterCanvas ? { characterCanvas: node.characterCanvas } : {}), narrativeWizard: node.narrativeWizard, narrativeWizardHistory: node.narrativeWizardHistory, ...(node.questions ? { questions: node.questions } : {}), ...(node.sub ? { sub: node.sub } : {}) } } : { type: 'GRAPH_ADD_NODE', scope, node };
    busy.current = true; editor.stopSaving(); dispatch({ type: 'BATCH', actions: [action, { type: 'REMOVE_VALUES_DRAFT', id: draft.id }] });
    if (includeLibrary) { const coll = node.kind === 'character' ? 'narrative' : 'concepts'; libraryDispatch({ type: 'ADD_ENTITY', ...wizardLibraryRecord(node, genId(library[coll] || {}, coll === 'narrative' ? 'LIB-NAR-' : 'LIB-CPT-N')) }); }
    setFinished({ id: node.id, library: includeLibrary });
  };
  return createPortal(<dialog ref={dialog} className="narrative-wizard fate-wizard human-values-wizard" aria-labelledby={headingId} onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }} onBlurCapture={editor.endGroup} onKeyDown={event => { if (!(event.ctrlKey || event.metaKey)) return; if (event.key === 'Enter' && !finished) { event.preventDefault(); event.stopPropagation(); next(); } if (event.key.toLowerCase() === 'z') { event.preventDefault(); event.stopPropagation(); event.shiftKey ? editor.redo() : editor.undo(); } }}>
    <div className="nw-shell"><header className="nw-header"><div><small>{C.title}</small><h2 id={headingId}>{finished ? C.saved : VALUES_STEPS.find(row => row.key === step).name}</h2></div><div className="fw-header-actions">{!finished && <><fieldset className="fw-mode"><legend>{C.depth}</legend>{['simple', 'advanced'].map(depth => <label key={depth} className={draft.meta.depth === depth ? 'selected' : ''}><input type="radio" name={headingId + '-depth'} checked={draft.meta.depth === depth} onChange={() => edit('meta.depth', depth)} />{C[depth]}</label>)}</fieldset><button type="button" className="btn" aria-label={C.undo} disabled={!editor.canUndo} onClick={editor.undo}>↶</button><button type="button" className="btn" aria-label={C.redo} disabled={!editor.canRedo} onClick={editor.redo}>↷</button><FrameworkExampleButton sourceId="humanValues" focus={draft.meta.purpose} /></>}<button type="button" className="btn" onClick={close}>{C.close}</button></div></header>
      {!finished && <nav className="fw-stepper hv-stepper" aria-label="Human Values steps">{steps.map((row, index) => <button type="button" key={row.key} aria-current={step === row.key ? 'step' : undefined} onClick={() => go(row.key)}><b>{index + 1}</b><span>{row.name}</span></button>)}</nav>}
      <div className="fw-body"><aside className="fw-context"><b>{C.contextRail}</b><p>{advanced ? C.advancedHelp : C.simpleHelp}</p>{draft.setup.stakeholders.map(person => <details key={person.key}><summary>{entities.find(entity => entity.key === person.key)?.name || C.missingEntity}</summary><p>{entities.find(entity => entity.key === person.key)?.description}</p></details>)}{active.map(value => <button type="button" className="hv-pinned" key={value.id} onClick={() => go('shifts')}><b>{value.label}</b><span>{value.from || C.unset} → {value.to || C.unset}</span></button>)}{steps.map(row => <div className={`fw-context-card${row.key === step ? ' current' : ''}`} key={row.key}><button type="button" onClick={() => go(row.key)}><b>{row.name}{draft.locks[row.key] ? ' · 🔒' : ''}</b><span>{valuesSummary(draft, row.key) || C.previewEmpty}</span></button></div>)}<small role="status">{editor.kept ? C.kept : C.keeping}</small></aside>
        <main className="nw-main fw-main hv-main" ref={main} tabIndex={-1}>
          {finished ? <><h3>{finished.library ? C.savedBoth : C.savedGame}</h3><button type="button" className="btn primary" onClick={() => { onSaved?.(finished.id); onClose(); }}>{C.done}</button></> : <>
            <details className="hv-context-mobile"><summary>{C.allContext}</summary>{steps.map(row => <section key={row.key}><b>{row.name}</b><p>{valuesSummary(draft, row.key)}</p></section>)}</details>
            <div className="hv-section-head"><p className="nw-guidance">{step === 'setup' ? C.simpleHelp : [draft.context, draft.setup.event, active.map(value => value.label).join(' · ')].filter(Boolean).join(' — ') || C.simpleHelp}</p><button type="button" className="btn" aria-pressed={locked} onClick={() => edit(`locks.${step}`, !locked)}>{locked ? C.unlock : C.lock}</button></div>
            <fieldset className="hv-content" disabled={locked}><legend>{VALUES_STEPS.find(row => row.key === step).name}</legend>
              {step === 'setup' && <>
                {sessions.length > 1 && <ValuesSelect label={C.savedWizard} value={sessions.findIndex(item => item.record.sourceId === session?.record.sourceId && (item.record.sessionId ? item.record.sessionId === session?.record.sessionId : item.record.title === session?.record.title))} options={sessions.map((item, value) => ({ value, label: `${item.record.sourceLabel} — ${item.record.title}` }))} onChange={value => { if (value !== '') { editor.persist(); onContinueSession(value); } }} />}
                {text(C.name, 'title', 1)}{select(C.purpose, 'meta.purpose', narrativePurposeOptions(draft.meta.purpose), !!record)}{text(C.context, 'context')}{text(C.event, 'setup.event')}{select(C.eventType, 'setup.eventType', O.eventType)}
                <ValuesSelect label={C.destination} value={target ? JSON.stringify([scope.coll || 'nodes', ...(scope.parentPath || (scope.parentId ? [scope.parentId] : [])), target.id]) : ''} disabled={!!record} options={[{ value: '', label: C.newResult }, ...entities.filter(entity => ['nodes', 'masterNodes'].includes(entity.ref.coll)).map(entity => ({ value: entity.key, label: `${entity.name} · ${entity.type}` }))]} onChange={value => { const entity = entities.find(row => row.key === value); edit('workspace', entity ? { ...draft.workspace, targetId: entity.ref.path.at(-1), scope: { coll: entity.ref.coll, parentPath: entity.ref.path.slice(0, -1) }, scopeKey: wizardScopeKey({ coll: entity.ref.coll, parentPath: entity.ref.path.slice(0, -1) }), sessionId: null, sourceTitle: null } : { ...draft.workspace, targetId: '', sessionId: null, sourceTitle: null }); }} />
                <details><summary>{C.drafts}</summary><ValuesSelect label={C.drafts} value={draftKey} options={Object.values(game.valuesWizardDrafts || {}).filter(row => row.id !== draft.id && row.schemaVersion === 1).map(row => ({ value: row.id, label: row.title || C.previewEmpty }))} onChange={setDraftKey} /><button type="button" className="btn" disabled={!draftKey} onClick={() => { const kept = game.valuesWizardDrafts[draftKey]; if (kept?.schemaVersion === 1) editor.replace(copyDraft(kept)); }}>{C.drafts}</button><button type="button" className="btn" onClick={() => fresh()}>{C.fresh}</button><p>{C.draftHelp}</p></details>
                {models.length > 0 && <details><summary>{C.copy}</summary><ValuesSelect label={C.copy} value={modelKey} options={models.map(row => ({ value: row.key, label: `${row.entity.name} · ${row.record.title}` }))} onChange={setModelKey} /><button type="button" className="btn" disabled={!modelKey} onClick={() => fresh(models.find(row => row.key === modelKey))}>{C.copyAction}</button></details>}
                {advanced && <>
                  <ValuesSelect label={C.mode} value={draft.meta.mode} options={[{ value: 'build', label: C.build }, { value: 'diagnose', label: C.diagnose }]} onChange={value => { if (value) edit('meta.mode', value); }} />
                  {draft.meta.mode === 'diagnose' && <>{select(C.source, 'meta.source', entityOptions)}<p>{C.diagnoseHelp}</p><details open><summary>{C.sourceDescription}</summary><p className="fw-source-description">{entities.find(row => row.key === draft.meta.source)?.description}</p></details></>}
                  <ValuesSelect label={C.stakeholders} value="" options={entityOptions.filter(row => !draft.setup.stakeholders.some(person => person.key === row.value))} onChange={value => { if (value) edit('setup.stakeholders', [...draft.setup.stakeholders, { key: value, role: O.role[0] }]); }} />{draft.setup.stakeholders.map((person, index) => <div className="hv-person" key={person.key}><b>{entities.find(entity => entity.key === person.key)?.name || C.missingEntity}</b>{select(C.role, `setup.stakeholders.${index}.role`, O.role)}<button type="button" className="linkbtn" onClick={() => edit('setup.stakeholders', draft.setup.stakeholders.filter(row => row.key !== person.key))}>{C.remove}</button></div>)}{text(C.otherStakeholders, 'setup.others', 2)}{select(C.reality, 'setup.reality', O.reality)}{text(C.organizer, 'organizer')}
                  {imports.length > 0 && <details><summary>{C.import}</summary><p>{C.importHelp}</p><ValuesSelect label={C.importPick} value={importKey} options={imports.map(row => ({ value: row.key, label: `${row.record.sourceLabel} · ${row.record.title}` }))} onChange={setImportKey} />{imports.find(row => row.key === importKey) && <><p>{valuesImportText(imports.find(row => row.key === importKey))}</p>{['context', 'setup.event'].map(path => <button type="button" className="btn" key={path} onClick={() => transition(current => importValuesModel(current, path, imports.find(row => row.key === importKey)))}>{path === 'context' ? C.importContext : C.importEvent}</button>)}</>}</details>}
                </>}
                <details><summary>{C.preferences}</summary><button type="button" className="btn" onClick={() => dispatch({ type: 'SET_VALUES_PREFERENCES', preferences: {} })}>{C.clearPreferences}</button></details><button type="button" className="linkbtn" onClick={() => { editor.persist(); onBack(); }}>{C.chooseSource}</button>
              </>}
              {step === 'values' && <>
                <h3>{VALUES_PURPOSES[draft.meta.purpose][0]}</h3>
                <div className="hv-focus-summary"><strong role="status">{active.length} of 3 values in focus</strong>{!!active.length && <ul aria-label="Values in focus">{active.map(value => <li key={value.id}>{value.label}</li>)}</ul>}</div>
                <p>{active.length >= 3 ? 'Choose another value to replace one in focus.' : C.limit}</p>
                <div className="hv-library">{draft.values.map((value, index) => <section className={`hv-library-card ${value.column}`} key={value.id}>
                  <b>{value.label}</b><small>{value.states.join(' · ')}</small><p>{value.description}</p>
                  <div className="hv-value-actions">
                    {value.column === 'inPlay' ? <button type="button" className="btn" aria-label={`Move ${value.label} out of focus`} onClick={() => { edit(`values.${index}.column`, 'watch'); setReplacement(null); }}>Move to later</button>
                      : <button type="button" className="btn" aria-label={`Focus on ${value.label}`} onClick={() => active.length < 3 ? focusValue(index) : setReplacement(replacement === index ? null : index)}>{active.length < 3 ? 'Put in focus' : 'Replace a value'}</button>}
                    {advanced && value.column !== 'inPlay' && <button type="button" className="linkbtn" onClick={() => edit(`values.${index}.column`, value.column === 'irrelevant' ? 'watch' : 'irrelevant')}>{value.column === 'irrelevant' ? C.watch : C.irrelevant}</button>}
                  </div>
                  {replacement === index && active.length >= 3 && value.column !== 'inPlay' && <fieldset className="hv-replace">
                    <legend>Make room for {value.label}</legend>
                    {active.map(previous => <button key={previous.id} type="button" className="btn" onClick={() => focusValue(index, draft.values.findIndex(item => item.id === previous.id))}>Replace {previous.label}</button>)}
                  </fieldset>}
                </section>)}</div><p>{C.laterHelp}</p>
                <details><summary>{C.suggestions}</summary><p>{C.suggestHelp}</p>{valuesSuggestions(draft).map(row => <div className="hv-suggestion" key={row.id}><b>{row.label}</b><button type="button" className="btn" onClick={() => transition(current => editValues(current, row.path, row.proposed, { source: 'suggested', dependencies: ['meta.purpose'] }))}>{C.accept}</button></div>)}</details>
                <ValuesCustomEditor onAdd={definition => { transition(current => addCustomValue(current, definition)); dispatch({ type: 'ADD_HUMAN_VALUE', definition }); }} />
              </>}
              {step === 'shifts' && <><h3>{VALUES_PURPOSES[draft.meta.purpose][1]}</h3>{!active.length && <button type="button" className="btn" onClick={() => go('values')}>{C.noValues}</button>}{draft.values.map((value, index) => value.column === 'inPlay' && <section className="hv-value" key={value.id} data-value-id={value.id}><header><h3>{value.label}</h3><small>{value.description}</small></header>{text(C.who, `values.${index}.who`, 1)}{text(C.why, `values.${index}.why`)}<ValueStateTrack value={value} advanced={advanced} onChange={(part, next) => edit(`values.${index}.${part}`, next)} />{select(C.intent, `values.${index}.intent`, O.intent)}<p>{C.intentHelp}</p>{text(C.triggered, `values.${index}.triggered`, 2)}{advanced && <>{select(C.interaction, `values.${index}.interaction`, O.interaction)}<ValuesRatings value={value} onChange={(part, next) => edit(`values.${index}.${part}`, next)} /><details><summary>{C.views}</summary>{value.views.map((view, viewIndex) => <div className="hv-row" key={view.id}>{text(C.person, `values.${index}.views.${viewIndex}.person`, 1)}{text(C.actual, `values.${index}.views.${viewIndex}.actual`, 2)}{text(C.perceived, `values.${index}.views.${viewIndex}.perceived`, 2)}{text(C.viewMeaning, `values.${index}.views.${viewIndex}.meaning`, 2)}<button type="button" className="linkbtn" onClick={() => removeRow(`values.${index}.views`, view.id)}>{C.remove}</button></div>)}<button type="button" className="btn" onClick={() => addRow('view', index)}>{C.addView}</button></details><ValuesStateEditor value={value} onChange={next => edit(`values.${index}.states`, next)} /></>}<details><summary>{C.notes}</summary>{text(C.notes, `values.${index}.note`)}</details></section>)}</>}
              {step === 'chain' && <>{text(C.implications, 'chain.anchor')}{draft.chain.rows.map((row, index) => <div className="hv-row" key={row.id}><b>{index + 1}</b>{text(C.implication, `chain.rows.${index}.text`, 2)}{select(C.inPlay, `chain.rows.${index}.valueId`, active.map(value => ({ value: value.id, label: value.label })))}<button type="button" className="linkbtn" onClick={() => removeRow('chain.rows', row.id)}>{C.remove}</button></div>)}<button type="button" className="btn" disabled={draft.chain.rows.length >= 12} onClick={() => addRow('chain')}>{C.addImplication}</button>{text(C.decisive, 'chain.decisive')}{text(C.smallEvent, 'chain.smallEvent')}</>}
              {step === 'reveal' && <>{toggle(C.suspense, 'reveal.enabled')}{draft.reveal.enabled && <>{select(C.uncertainty, 'reveal.uncertainty', O.uncertainty)}{text(C.omens, 'reveal.omens')}</>}{text(C.information, 'reveal.information')}{toggle(C.irony, 'reveal.irony')}<p>{C.revealHelp}</p>{draft.reveal.rows.map((row, index) => <div className="hv-row" key={row.id}>{text(C.timing, `reveal.rows.${index}.timing`, 1)}{text(C.revealText, `reveal.rows.${index}.text`, 2)}{select(C.revealLevel, `reveal.rows.${index}.level`, O.revealLevel)}<fieldset className="hv-known"><legend>{C.knownBy}</legend>{O.knowledge.map(who => <ValuesToggle key={who} label={who} checked={row.knownBy.includes(who)} onChange={checked => edit(`reveal.rows.${index}.knownBy`, checked ? [...row.knownBy, who] : row.knownBy.filter(value => value !== who))} />)}</fieldset><button type="button" className="linkbtn" onClick={() => removeRow('reveal.rows', row.id)}>{C.remove}</button></div>)}<button type="button" className="btn" disabled={draft.reveal.rows.length >= 12} onClick={() => addRow('reveal')}>{C.addReveal}</button></>}
              {step === 'choices' && <>{toggle(C.choiceEnabled, 'choices.enabled')}<p>{C.choiceHelp}</p>{draft.choices.enabled && <>{text(C.chooser, 'choices.chooser', 1)}{text(C.choiceAnchor, 'choices.anchor')}{select(C.visibility, 'choices.visibility', O.visibility)}<p>{C.choiceNoScore}</p>{draft.choices.options.map((row, index) => <section className="hv-row" key={row.id}><h4>{C.option} {index + 1}</h4>{text(C.optionName, `choices.options.${index}.label`, 2)}{active.map(value => <React.Fragment key={value.id}>{text(`${value.label}: ${C.effect}`, `choices.options.${index}.effects.${value.id}`, 2)}</React.Fragment>)}{select(C.reversibility, `choices.options.${index}.reversibility`, O.reversibility)}<button type="button" className="linkbtn" onClick={() => removeRow('choices.options', row.id)}>{C.remove}</button></section>)}<button type="button" className="btn" disabled={draft.choices.options.length >= 4} onClick={() => addRow('choices')}>{C.addOption}</button></>}</>}
              {step === 'review' && <>
                {text(C.name, 'title', 1)}{advanced && select(C.format, 'output.format', O.formats)}<ValuesText label={draft.meta.mode === 'diagnose' ? C.gapReport : draft.meta.purpose === 'character' ? C.characterOutput : C.output} value={output} onChange={value => edit('output.text', value)} rows={12} /><p>{C.outputHelp}</p>{draft.output.text !== undefined && <><p>{C.edited}</p><button type="button" className="btn" onClick={() => { if (window.confirm(C.confirmRebuild)) edit('output.text', undefined); }}>{C.rebuild}</button></>}
                {advanced && <details><summary>{C.arc}</summary><p>{C.beatHelp}</p>{draft.arc.map((beat, index) => <section className="hv-row" key={beat.id}><h4>{C.beat} {index + 1}</h4>{text(C.beatName, `arc.${index}.label`, 2)}{select(C.act, `arc.${index}.act`, entities.filter(entity => entity.ref.coll === 'masterNodes').map(entity => ({ value: entity.key, label: entity.name })))}{active.map(value => <React.Fragment key={value.id}>{select(`${value.label}: ${C.state}`, `arc.${index}.states.${value.id}`, [...new Set([...value.states, beat.states[value.id]].filter(Boolean))])}</React.Fragment>)}<button type="button" className="linkbtn" onClick={() => removeRow('arc', beat.id)}>{C.remove}</button></section>)}<button type="button" className="btn" disabled={draft.arc.length >= 12} onClick={() => addRow('arc')}>{C.addBeat}</button></details>}
                <details><summary>{C.checks} ({checks.length})</summary>{checks.length ? checks.map(row => <div key={row.id}><p>{row.message}</p><button type="button" className="linkbtn" onClick={() => go(row.step)}>{C.jump}</button><button type="button" className="linkbtn" onClick={() => edit('dismissed', [...draft.dismissed, row.id])}>{C.keep}</button></div>) : <p>{C.noChecks}</p>}</details>
                {advanced && <>{text(C.organizer, 'organizer')}{text(C.feedback, 'feedback')}<p>{C.feedbackHelp}</p></>}
                {Object.keys(draft.legacy).length > 0 && <details><summary>{C.legacy}</summary><p>{C.legacyHelp}</p>{Object.entries(draft.legacy).map(([key, answer]) => <p key={key}>{String(answer)}</p>)}</details>}
              </>}
              <details><summary>{C.notes}</summary>{text(C.notes, `notes.${step}`)}</details>
            </fieldset>
            {stale.length > 0 && <section className="fw-stale"><h4>{C.reviewField}</h4><p>{C.staleHelp}</p>{stale.map(([path, meta]) => <div key={path}><b>{valuesFieldLabel(draft, path)}</b>{meta.external ? <p>{imports.some(row => row.key === meta.external.key) ? meta.external.label : C.missingSource}</p> : Object.entries(meta.basedOn || {}).filter(([dependency, before]) => JSON.stringify(before) !== JSON.stringify(getPath(draft, dependency) ?? null)).map(([dependency, before]) => <p key={dependency}>{C.changedFrom}: {typeof before === 'string' ? before : JSON.stringify(before)}<br />{C.changedTo}: {typeof getPath(draft, dependency) === 'string' ? getPath(draft, dependency) : JSON.stringify(getPath(draft, dependency))}</p>)}<button type="button" className="btn" onClick={() => { const model = meta.external && imports.find(row => row.key === meta.external.key); transition(current => keepValuesAnswer(current, path, model ? valuesImportText(model) : null)); }}>{C.keep}</button><button type="button" className="linkbtn" onClick={() => { const destination = valuesStepFor(path); if (!advanced && !VALUES_STEPS.find(row => row.key === destination)?.simple) edit('meta.depth', 'advanced'); go(destination); }}>{C.jump}</button>{meta.external && imports.some(row => row.key === meta.external.key) && <button type="button" className="btn" onClick={() => transition(current => importValuesModel(current, path, imports.find(row => row.key === meta.external.key)))}>{C.updateImport}</button>}</div>)}</section>}
            <details className="fw-inline-preview"><summary>{C.preview}</summary><p>{output || C.previewEmpty}</p></details>
          </>}
        </main>{!finished && <aside className="fw-live-preview"><small>{C.preview}</small><p>{output || C.previewEmpty}</p>{active.map(value => <div className="hv-pinned" key={value.id}><b>{value.label}</b><span>{value.from || C.unset} → {value.to || C.unset}</span></div>)}</aside>}
      </div>{!finished && <footer className="nw-footer"><button type="button" className="btn" onClick={previous}>{C.back}</button><span>{example ? 'Example · temporary' : editor.kept ? C.kept : C.keeping}</span>{step === 'review' ? <><button type="button" className="btn" disabled={!!example || !draft.title.trim() || locked || (draft.workspace.targetId && !target)} onClick={() => save(false)}>{C.saveGame}</button><button type="button" className="btn primary" disabled={!!example || !draft.title.trim() || locked || (draft.workspace.targetId && !target)} onClick={() => save(true)}>{C.saveLibrary}</button></> : <><button type="button" className="btn" onClick={() => go('review')}>{C.reviewNow}</button><button type="button" className="btn primary" onClick={next}>{C.next}</button></>}</footer>}
    </div>
  </dialog>, document.body);
}
