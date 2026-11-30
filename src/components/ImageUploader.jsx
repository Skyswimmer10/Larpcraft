import React, { useRef, useState } from 'react';
import { useDispatch } from '../state/store.jsx';
import { Thumb } from './bits.jsx';
import ImageCropDialog from './ImageCropDialog.jsx';

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'];
const MODEL_EXT = /\.(glb|gltf|obj|fbx|stl)$/i;
const MAX_BYTES = 8 * 1024 * 1024; // keep IndexedDB happy

function classify(file) {
  if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) return 'svg';
  if (IMAGE_TYPES.includes(file.type)) return 'photo';
  if (MODEL_EXT.test(file.name)) return 'model';
  return null;
}

// Drag-and-drop uploader for the details panel. Accepts prop/location photos,
// SVG diagrams and 3D render exports. On upload the file immediately becomes
// the entity's primary thumbnail (gallery card / location reference image) —
// pure state update, no refresh. Pass dispatchOverride to target the library
// store instead of the active project.
export default function ImageUploader({ coll, entity, dispatchOverride, field = 'image', onImage, label = 'Add image', allowCrop = false, compact = false }) {
  const projDispatch = useDispatch();
  const dispatch = dispatchOverride ?? projDispatch;
  const image = entity[field];
  const setImage = (img) => (onImage ? onImage(img) : dispatch({ type: 'SET_IMAGE', coll, id: entity.id, field, image: img }));
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState(null);
  const [pendingCrop, setPendingCrop] = useState(null);

  function handleFiles(files) {
    const file = files?.[0];
    if (!file) return;
    const kind = classify(file);
    if (!kind) { setError(`"${file.name}" isn't a supported format. Use PNG/JPG/WebP, SVG, or a 3D export (.glb .gltf .obj .stl).`); return; }
    if (file.size > MAX_BYTES) { setError(`"${file.name}" is over 8 MB. Export a smaller render for the thumbnail.`); return; }
    setError(null);

    if (kind === 'model') {
      // Store metadata + badge; full model preview is a later feature.
      setImage({ kind, name: file.name, size: file.size });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const nextImage = { kind, name: file.name, dataUrl: reader.result };
      if (allowCrop && kind === 'photo' && file.type !== 'image/gif') setPendingCrop(nextImage);
      else setImage(nextImage);
    };
    reader.onerror = () => setError(`Couldn't read "${file.name}". Try again.`);
    reader.readAsDataURL(file);
  }

  return (
    <div className={`uploader-wrap${compact ? ' uploader-compact' : ''}`}>
      <div
        className={`uploader${drag ? ' drag' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        role="button" tabIndex={0}
        title={compact ? 'Click to choose an image, or drop one here' : undefined}
        onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); inputRef.current?.click(); } }}
      >
        <div className="upreview"><Thumb image={image} type={entity.type || 'location'} big /></div>
        <div className="uphint">
          <b>{image ? `Replace — ${label.toLowerCase()}` : label}</b>
          {!compact && <span>Drop a photo, SVG or 3D export here — or click to browse</span>}
        </div>
        <input
          ref={inputRef} type="file" hidden
          accept="image/*,.svg,.glb,.gltf,.obj,.fbx,.stl"
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
        />
      </div>
      {image && (
        <div className="upmeta">
          <span className="mono">{image.name}</span>
          <button type="button" className="linkbtn" aria-label={`Remove ${label.toLowerCase()}`} title={`Remove ${label.toLowerCase()}`} onClick={() => setImage(null)}>{compact ? '×' : 'Remove'}</button>
        </div>
      )}
      {error && <div className="uperror">{error}</div>}
      {pendingCrop && (
        <ImageCropDialog
          source={pendingCrop}
          onCancel={() => setPendingCrop(null)}
          onKeepOriginal={(nextImage) => { setImage(nextImage); setPendingCrop(null); }}
          onCrop={(nextImage) => { setImage(nextImage); setPendingCrop(null); }}
        />
      )}
    </div>
  );
}
