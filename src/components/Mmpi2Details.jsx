import React from 'react';
import { MMPI2_ARCHETYPES, MMPI2_MASKS, MMPI2_PSY5, MMPI2_CONTENT } from '../data/mmpi2Framework.js';

export default function Mmpi2Details({ framework }) {
  return <div className="profile-domain-details">
    <p className="hint">{framework.usage}</p>
    <section className="profile-detail"><h4>Two ways to begin</h4><p>Begin blank or choose one of 39 archetype presets. Seven shared steps lead through three behaviour screens, a public mask, optional details and an editable review. Paired controls, scenes and short scales keep all 29 original prompts. Quick form puts everything on one page.</p><p>The Gentle ceiling caps intensity at High. Dramatic allows stronger struggles. Dark unlocks darker material. Scales 5 and 0 add flavour and never determine a code type.</p></section>
    <section className="profile-detail"><h4>Ten character dimensions</h4>{framework.phases.map(scale => <details key={scale.key}><summary>{scale.key} {scale.abbr} · {scale.name}{scale.flavour?' · flavour':''}</summary><p>{scale.short}</p>{Object.entries(scale.bands).map(([key,text])=><p key={key}><b>{key[0].toUpperCase()+key.slice(1)}:</b> {text}</p>)}<p><b>Hidden strength:</b> {scale.strength}</p><p><b>Stress tell:</b> {scale.tell}</p><small>Reference name: {scale.real}</small></details>)}</section>
    <section className="profile-detail"><h4>The mask</h4>{MMPI2_MASKS.map(mask=><p key={mask.key}><b>{mask.name}:</b> {mask.detail}</p>)}<p>Thickness and self-awareness distinguish a deliberate performance from self-deception. The True Self stays intact while the Public Face changes.</p></section>
    <section className="profile-detail"><h4>39 archetype profiles</h4>{MMPI2_ARCHETYPES.map(card=><details key={card.key}><summary>{card.name} · {card.key}{card.composite?' · composite':''}</summary><p>{card.summary}</p>{['want','fear','stress','conflict','relationships','hook'].filter(k=>card[k]).map(k=><p key={k}><b>{k[0].toUpperCase()+k.slice(1)}:</b> {card[k]}</p>)}</details>)}</section>
    <section className="profile-detail"><h4>Optional depth</h4><p>Five modifiers: {Object.values(MMPI2_PSY5).join(' · ')}.</p><p>Choose up to three signature themes from {Object.keys(MMPI2_CONTENT).length} content scales. Facets explain why a dimension is high. Specific fears, an admitted or hidden vice, stressors, a want and a wound create playable hooks.</p><p>Relationship tendencies suggest whom to seek and where friction might arise. Shared goals, history and deliberate choices can override them.</p></section>
    <section className="profile-detail"><h4>Source</h4><p>{framework.source}</p><p>Invented character controls with no psychometric validity. No official test items or clinical scoring keys are used.</p></section>
  </div>;
}
