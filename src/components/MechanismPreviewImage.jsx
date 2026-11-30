import React, { useEffect, useRef, useState } from 'react';
import { imagePreviewCache, preparedImageSource } from '../lib/imagePreviews.js';

export default function MechanismPreviewImage({ source, maxSize = 480, style }) {
  const element = useRef(null);
  const [visible, setVisible] = useState(false);
  const [preview, setPreview] = useState(null);
  const [failed, setFailed] = useState(false);
  const [nativeFailure, setNativeFailure] = useState(null);
  const prepared = preparedImageSource(source, maxSize);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      root: element.current.closest('.mechanism-browser-main, .mechanism-browser-editor'),
      rootMargin: '240px',
    });
    observer.observe(element.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setPreview(null);
    setFailed(false);
    if (!visible || !source || prepared) return;
    const lease = imagePreviewCache.acquire(source, maxSize);
    lease.ready.then(url => { if (!cancelled && url) setPreview({ source, url }); }, () => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; lease.release(); };
  }, [source, maxSize, visible, prepared]);

  return <span ref={element} className="mechanism-preview-image">
    {visible && prepared
      ? <img src={nativeFailure === prepared ? source : prepared} alt="" draggable={false} decoding="async" loading="lazy" style={style} onError={() => setNativeFailure(prepared)} />
      : visible && preview?.source === source
      ? <img src={preview.url} alt="" draggable={false} decoding="async" style={style} />
      : <span className="dim">{failed ? 'Preview unavailable' : 'Loading preview…'}</span>}
  </span>;
}
