// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import MechanismPreviewImage from './MechanismPreviewImage.jsx';

it('shows native prepared images only near the viewport and restores them without browser image conversion', () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  let visibility;
  vi.stubGlobal('IntersectionObserver', class { constructor(callback) { visibility = callback; } observe() {} disconnect() {} });
  const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  const source = '/images/outdoor/rt1-multi-rope-bucket-suspension.webp';
  try {
    act(() => root.render(<MechanismPreviewImage source={source} />));
    expect(host.querySelector('img')).toBeNull();
    act(() => visibility([{ isIntersecting: true }]));
    const thumbnail = host.querySelector('img').getAttribute('src');
    expect(thumbnail).toContain('/thumbs/');
    act(() => visibility([{ isIntersecting: false }]));
    expect(host.querySelector('img')).toBeNull();
    act(() => visibility([{ isIntersecting: true }]));
    expect(host.querySelector('img').getAttribute('src')).toBe(thumbnail);
    act(() => root.render(<MechanismPreviewImage source={source} maxSize={960} />));
    expect(host.querySelector('img').getAttribute('src')).toContain('/previews/');
    act(() => host.querySelector('img').dispatchEvent(new Event('error')));
    expect(host.querySelector('img').getAttribute('src')).toBe(source);
    const upload = '/api/local-assets/' + 'a'.repeat(64) + '.png';
    act(() => root.render(<MechanismPreviewImage source={upload} />));
    expect(host.querySelector('img').getAttribute('src')).toBe(upload + '.480.webp');
    expect(fetch).not.toHaveBeenCalled();
  } finally { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); }
});
