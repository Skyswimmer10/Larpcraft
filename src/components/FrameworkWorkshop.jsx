import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useGame } from '../state/store.jsx';
import { questionAnswer } from '../lib/narrativeMemory.js';
import { wizardScopeKey } from '../lib/storyWizardCore.js';
import { workshopExample, workshopFields } from '../lib/frameworkWorkshop.js';
import { substituteRoles } from '../lib/narrativeGraph.js';
import { useStoryWizardDraft } from './useStoryWizardDraft.js';
import { PrimIcon } from './bits.jsx';
import { ExampleToggleButton, useFrameworkExample } from './FrameworkExampleButton.jsx';
import './FrameworkWorkshop.css';

const REVIEW = 'review';
const contour = [[50, 26], [150, 49], [250, 70], [350, 43], [450, 12]];
const path = 'M0 26H50C94 26 116 49 150 49S215 70 250 70 314 43 350 43 418 12 450 12H500';

function WorkshopTimeline({ model, activeId, status, onOpen }) {
  return <nav className={`fws-timeline${model.unit === 'beat' && !model.timeline ? ' fws-linear' : ''}`} aria-label={model.unit === 'beat' ? 'Story beats' : 'Workshop steps'}>
    {model.timeline === 'descent' && <svg className="fws-curve" aria-hidden="true" viewBox="0 0 500 78" preserveAspectRatio="none">
      <path className="fws-area" d={path + 'V78H0Z'} />
      <path className="fws-stroke" d={path} />
      {contour.map(([x, y], index) => <circle key={x} className={model.sections[index].id === activeId ? 'active' : undefined} cx={x} cy={y} r="3.2" />)}
    </svg>}
    <ol className="fws-steps" style={{ '--fws-columns': model.sections.length }}>
      {model.sections.map((section, index) => <li key={section.id}><button className="fws-step" type="button" aria-current={section.id === activeId ? 'step' : undefined} onClick={() => onOpen(section.id)}>
        <span className="fws-step-index" aria-hidden="true">{index + 1}</span>
        <strong>{section.title}</strong><small>{status(section)}</small>
      </button></li>)}
    </ol>
  </nav>;
}

function WorkshopField({ field, value, update, onBlur, hint }) {
  if (field.picker === 'select') return <label className="nw-field fws-field">{field.label}
    <select className="field-input" value={value || ''} onChange={event => update(field.key, event.target.value)}>
      <option value="">Choose an option</option>{field.choices.map(option => <option key={option.label}>{option.label}</option>)}
    </select>
    {field.choices.find(option => option.label === value)?.description && <small>{field.choices.find(option => option.label === value).description}</small>}
  </label>;
  if (field.choices) return <fieldset className="fws-choices"><legend>{field.label}</legend><div>
    {field.choices.map(option => {
      const { label, description } = option;
      return <button className="btn" key={label} type="button" aria-pressed={value === label} onClick={() => update(field.key, value === label ? '' : label)}>
        <strong>{label}</strong>{description && <small>{description}</small>}
      </button>;
    })}
  </div></fieldset>;
  const props = { className: 'field-input', value: value || '', onChange: event => update(field.key, event.target.value), onBlur, placeholder: field.placeholder };
  return <label className="nw-field fws-field">{field.label}{hint && <small>{hint}</small>}{field.input === 'short' ? <input {...props} /> : <textarea {...props} rows={2} />}</label>;
}

const ordinaryRole = label => label?.toLowerCase().replace(/^the\s+/, '').trim();

function roleBindings(model, roles) {
  const fields = model.sections.flatMap(workshopFields).filter(field => field.role);
  return Object.fromEntries(roles.flatMap(role => {
    const field = fields.find(item => ordinaryRole(item.role) === ordinaryRole(role.label || role.original));
    return field ? [[role.id, field.key]] : [];
  }));
}

function WorkshopRoles({ roles, onEdit, onBlur }) {
  return <details className="fws-detail"><summary>Match other story roles <span className="fws-muted">· optional</span></summary>
    {roles.map(role => <label className="nw-field fws-field" key={role.id}>{role.label || role.original}<input className="field-input" value={role.replacement || ''} onChange={event => onEdit(role.id, event.target.value)} onBlur={onBlur} placeholder="Name a person, place or thing" /></label>)}
  </details>;
}

export default function FrameworkWorkshop({ model, source, focusLabel, focus, scope, questions, answers, roles = [], initialTitle, initialContext, target, targetId, session, sessions, purposeOptions, onPurposeChange, onSessionChange, onClose, onBack, onSave, onDone, result }) {
  const id = useId();
  const game = useGame();
  const dispatch = useDispatch();
  const previewMode = useFrameworkExample();
  const bindings = roleBindings(model, roles);
  const initialAnswers = Object.fromEntries(roles.filter(role => bindings[role.id] && role.replacement).map(role => [bindings[role.id], role.replacement]));
  const draftId = JSON.stringify([source.id, focus, wizardScopeKey(scope), targetId, session?.record.sessionId || session?.record.title || '']);
  const editor = useStoryWizardDraft(game.frameworkWorkshopDrafts?.[draftId] || {
    id: draftId,
    workspace: { targetId, scopeKey: wizardScopeKey(scope), sessionId: session?.record.sessionId },
    title: initialTitle, context: initialContext, answers: { ...initialAnswers, ...answers }, roles,
    step: model.sections[0].id, returnToReview: false,
  }, dispatch, 'SAVE_FRAMEWORK_WORKSHOP_DRAFT');
  const { draft } = editor;
  const dialog = useRef(null);
  const main = useRef(null);
  const [example, setExample] = useState(() => previewMode ? workshopExample(model) : null);
  const working = example || draft;
  const reviewing = working.step === REVIEW;
  const stepIndex = model.sections.findIndex(section => section.id === working.step);
  const section = model.sections[Math.max(0, stepIndex)];
  const previous = model.sections[stepIndex - 1];
  const next = model.sections[stepIndex + 1];
  const values = working.answers;
  const currentRoles = (working.roles || roles).map(role => bindings[role.id] ? { ...role, replacement: values[bindings[role.id]] || '' } : role);
  const secondaryRoles = currentRoles.filter(role => !bindings[role.id]);
  const started = item => workshopFields(item).some(field => values[field.key]?.trim());
  const complete = fields => fields.every(field => field.optional || values[field.key]?.trim());
  const status = step => (step.variants ? step.variants.some(variant => complete(variant.fields)) : complete(step.fields)) ? 'Complete' : started(step) ? 'Started' : 'Unset';
  const variant = section.variants?.find(item => item.id === working.pattern);
  const visibleFields = variant?.fields || section.fields;
  const variantGroups = section.variants ? [...new Set(section.variants.map(item => item.group))] : [];
  const finished = model.sections.filter(item => status(item) === 'Complete').length;
  const missingTarget = !!targetId && !target;
  const fieldKeys = new Set(model.sections.flatMap(step => workshopFields(step).map(field => field.key)));
  const earlier = questions.filter(row => fieldKeys.has(row.key)
    ? row.choiceAnswerKey && (values[row.textAnswerKey] || answers[row.textAnswerKey])
    : questionAnswer(row, values) || questionAnswer(row, answers));

  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    element.showModal();
    return () => { element.close(); previousFocus?.focus?.(); };
  }, []);
  useEffect(() => {
    main.current?.scrollTo(0, 0);
    main.current?.focus();
  }, [working.step, !!example]);

  const change = (update, key) => example ? setExample(update) : editor.transition(update, key);
  const go = (step, fromReview = false, pattern) => {
    editor.endGroup();
    const update = current => ({ ...current, step, returnToReview: fromReview, pattern: pattern ?? current.pattern });
    if (example) setExample(update);
    else editor.synchronize(update);
  };
  const update = (key, value) => change(current => ({ ...current, answers: { ...current.answers, [key]: value } }), key);
  const updateTitle = value => change(current => ({ ...current, title: value }), 'title');
  const toggleExample = previewMode?.clear || (() => setExample(current => current ? null : workshopExample(model)));
  const leave = action => {
    if (!result) editor.persist();
    action();
  };
  const save = includeLibrary => {
    if (!draft.title.trim() || missingTarget || example || result) return;
    if (onSave(includeLibrary, { title: draft.title, context: draft.context, answers: draft.answers, questions, roles: currentRoles })) {
      editor.stopSaving();
      dispatch({ type: 'REMOVE_FRAMEWORK_WORKSHOP_DRAFT', id: draftId });
    }
  };
  const archetype = model.archetypes && source.phases.find(item => item.key === values.archetype);
  const archetypeHints = archetype ? {
    strength: archetype.descriptions.adult,
    activeShadow: archetype.adultActiveShadow + ' · ' + archetype.descriptions.adultActiveShadow,
    passiveShadow: archetype.adultPassiveShadow + ' · ' + archetype.descriptions.adultPassiveShadow,
  } : {};
  const renderField = field => <WorkshopField key={field.key} field={field} value={values[field.key]} hint={archetypeHints[field.key]} update={update} onBlur={editor.endGroup} />;
  const carried = previous && workshopFields(previous).map(field => values[field.key]?.trim()).filter(Boolean).at(-1);
  const editRole = (id, replacement) => change(current => ({ ...current, roles: (current.roles || roles).map(role => role.id === id ? { ...role, replacement } : role) }), id);
  const answerList = (fields, summary = false) => fields.filter(field => values[field.key]?.trim()).map(field => <p key={field.key}><span className="fws-muted">{(summary ? field.summaryLabel : null) || field.label} · </span>{values[field.key]}</p>);
  const compareAnswers = panels => panels.map(panel => <section key={panel.title} aria-label={panel.title}><h4>{panel.title}</h4>{panel.fields.some(field => values[field.key]?.trim()) ? answerList(panel.fields) : <p className="fws-muted">Unset</p>}</section>);

  return createPortal(<dialog className="narrative-wizard fws-wizard" ref={dialog} aria-labelledby={id} onClick={event => event.stopPropagation()} onCancel={event => { event.preventDefault(); event.stopPropagation(); leave(onClose); }}>
    <div className="nw-shell">
      <header className="nw-header fws-header">
        <div><small><PrimIcon icon={source.icon || 'book'} size={16} /> {focusLabel}</small><h2 id={id}>{model.label || source.label || source.name || source.title}</h2></div>
        <div className="fws-actions">
          {!result && model.exampleTitle && <ExampleToggleButton active={!!example} onToggle={toggleExample} />}
          <button className="btn" type="button" onClick={() => leave(onClose)}>Close</button>
        </div>
      </header>
      <div className="fws-scroll" ref={main} tabIndex={-1}>
        {result ? <main className="fws-review"><h3>Saved {result.existing ? 'your changes' : 'your version'}</h3><p>Open the saved node to revisit the result and its answers.</p><button type="button" className="btn primary" onClick={onDone}>Done</button></main> : <>
          <WorkshopTimeline model={model} activeId={reviewing ? '' : section.id} status={status} onOpen={step => go(step, reviewing || working.returnToReview)} />
          {reviewing ? <main className="fws-review">
            <h3>{model.reviewTitle || 'Review your arc'}</h3>
            <label className="nw-field fws-field">Name this version<input className="field-input" value={working.title} onChange={event => updateTitle(event.target.value)} onBlur={editor.endGroup} placeholder={model.exampleTitle || 'Working title'} /></label>
            <p className="fws-muted">{example ? 'Example outline · return to your draft to save your work.' : target ? 'Updates ' + target.title + ' in this game.' : 'Creates an editable node on this narrative canvas.'}</p>
            {missingTarget && <p role="alert">The original destination is unavailable. Your draft is retained.</p>}
            <ol className="fws-review-list">{model.sections.map(item => {
              const entries = workshopFields(item).filter(field => values[field.key]?.trim());
              return <li key={item.id}>
                <div><h4>{item.title}</h4>{entries.length ? item.panels ? <div className="fws-pair">{compareAnswers(item.panels)}</div> : answerList(entries, true) : <p className="fws-muted">Unset</p>}</div>
                <div className="fws-review-edits">
                  {item.variants?.filter(pattern => pattern.fields.some(field => values[field.key]?.trim())).map(pattern => <button className="btn" key={pattern.id} type="button" onClick={() => go(item.id, true, pattern.id)}>Edit {pattern.title}</button>)}
                  <button className="btn" type="button" aria-label={'Edit ' + item.title} onClick={() => go(item.id, true)}>{item.variants && entries.length ? 'Open pattern picker' : 'Edit'}</button>
                </div>
              </li>;
            })}</ol>
            <details className="fws-detail"><summary>Background{earlier.length ? ' and earlier answers' : ' · optional'}</summary>
              <label className="nw-field fws-field">Background<textarea className="field-input" value={working.context} onChange={event => change(current => ({ ...current, context: event.target.value }), 'context')} onBlur={editor.endGroup} /></label>
              {earlier.map(row => <label className="nw-field fws-field" key={row.key}>{substituteRoles(row.prompt, currentRoles)}
                {row.choiceAnswerKey && values[row.choiceAnswerKey] && <small>{values[row.choiceAnswerKey]}</small>}
                <textarea className="field-input" rows={2} value={values[row.textAnswerKey || row.key] || ''} onChange={event => update(row.textAnswerKey || row.key, event.target.value)} onBlur={editor.endGroup} />
              </label>)}
            </details>
            {!example && secondaryRoles.length > 0 && <WorkshopRoles roles={secondaryRoles} onEdit={editRole} onBlur={editor.endGroup} />}
            {!example && !session && <details className="fws-detail"><summary>Change purpose</summary><label className="nw-field fws-field">What are you creating?<select className="field-input" value={focus} onChange={event => leave(() => onPurposeChange(event.target.value))}>{purposeOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label></details>}
            {sessions.length > 1 && <details className="fws-detail"><summary>Other saved versions</summary><label className="nw-field fws-field">Continue a saved version<select className="field-input" value="" onChange={event => leave(() => onSessionChange(event.target.value))}><option value="" disabled>Select a version</option>{sessions.map((item, index) => <option key={index} value={index}>{item.record.title || item.record.sourceLabel}</option>)}</select></label></details>}
          </main> : <div className="fws-workspace">
            <main className="fws-editor">
              <p className="fws-muted">{model.unit === 'beat' ? 'Beat' : 'Step'} {Math.max(0, stepIndex) + 1} of {model.sections.length} · {section.title}</p>
              <h3>{section.prompt}</h3>
              {variantGroups.length > 0 && <label className="nw-field fws-field">Language pattern<select className="field-input" value={variant?.id || ''} onChange={event => {
                const pattern = event.target.value;
                if (example) setExample(current => ({ ...current, pattern }));
                else editor.synchronize(current => ({ ...current, pattern }));
              }}><option value="">Choose a pattern</option>{variantGroups.map(group => <optgroup key={group} label={group}>{section.variants.filter(item => item.group === group).map(item => <option key={item.id} value={item.id}>{item.title} {item.fields.some(field => values[field.key]?.trim()) ? '· started' : ''}</option>)}</optgroup>)}</select>{variant?.hint && <small>{variant.hint}</small>}</label>}
              {section.panels
                ? <div className="fws-pair">{section.panels.map(panel => <section key={panel.title} aria-label={panel.title}><h4>{panel.title}</h4>{panel.fields.map(renderField)}</section>)}</div>
                : visibleFields.map(renderField)}
              {stepIndex === 0 && !example && secondaryRoles.length > 0 && <WorkshopRoles roles={secondaryRoles} onEdit={editRole} onBlur={editor.endGroup} />}
              {section.optional?.length > 0 && <details className="fws-detail" key={section.id}><summary>{section.optionalLabel || 'Scene detail'} <span className="fws-muted">· optional</span></summary>{section.optional.map(renderField)}</details>}
            </main>
            <aside className="fws-preview" aria-label="Live outline">
              <h3>{model.previewTitle || 'Live outline'}</h3><p className="fws-muted" aria-live="polite">{finished} of {model.sections.length} {model.unit}s complete</p>
              {carried && <div className="fws-carried"><small>From {previous.title}</small><p>{carried}</p></div>}
              {visibleFields.some(field => values[field.key]?.trim()) ? <div className="fws-current">
                {section.panels ? compareAnswers(section.panels) : model.unit === 'beat' ? visibleFields.filter(field => values[field.key]?.trim()).map((field, index) => <p key={field.key}>{index === 0 ? <strong>{values[field.key]}</strong> : <>→ {values[field.key]}</>}</p>) : answerList(visibleFields)}
              </div> : <p className="fws-muted">{model.unit === 'beat' ? 'Add an event and its consequence to see how this beat reads.' : 'Your answers will appear here as you write.'}</p>}
            </aside>
          </div>}
        </>}
      </div>
      {!result && <footer className="nw-footer fws-footer">
        <button type="button" className="btn" onClick={() => {
          if (working.returnToReview) go(REVIEW);
          else if (reviewing) go(model.sections.at(-1).id);
          else if (previous) go(previous.id);
          else leave(previewMode?.clear || onBack);
        }}>{reviewing ? 'Back to steps' : previous || working.returnToReview ? 'Back' : 'Catalogue'}</button>
        <span role="status">{example ? 'Example' : editor.kept ? 'Draft kept locally' : 'Keeping draft…'}</span>
        <div className="fws-actions">
          {!example && <button type="button" className="btn" onClick={editor.undo} disabled={!editor.canUndo}>Undo</button>}
          {reviewing ? example ? <span className="fws-muted">Example changes stay here.</span>
            : <><button className="btn" type="button" disabled={!draft.title.trim() || missingTarget} onClick={() => save(true)}>Save to library + game</button><button className="btn primary" type="button" disabled={!draft.title.trim() || missingTarget} onClick={() => save(false)}>{questions.some(row => questionAnswer(row, draft.answers)) || draft.context.trim() || target ? 'Save to game' : 'Save blank template to game'}</button></>
            : <>{next && !working.returnToReview && <button className="btn" type="button" onClick={() => go(REVIEW)}>Review</button>}
              <button className="btn primary" type="button" onClick={() => go(working.returnToReview ? REVIEW : next?.id || REVIEW)}>{working.returnToReview ? 'Return to review' : next ? 'Next: ' + next.title : 'Review'}</button></>}
        </div>
      </footer>}
    </div>
  </dialog>, document.body);
}
