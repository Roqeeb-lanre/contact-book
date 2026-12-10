import { useRef, useState } from 'react';
import Avatar from './Avatar';
import { CameraIcon, TrashIcon } from './Icons';
import { resizePhoto } from '../utils/photo';

// Choose, change or remove a contact's photo. The picture is shrunk in the browser before saving.
export default function PhotoPicker({ name, value, onChange }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const choose = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be chosen again later
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange(await resizePhoto(file));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-picker">
      <Avatar name={name || '?'} photo={value} size="lg" />
      <div>
        <div className="photo-actions">
          <button type="button" className="btn btn-sm" onClick={() => input.current?.click()} disabled={busy}>
            <CameraIcon size={16} /> {busy ? 'Preparing…' : value ? 'Change photo' : 'Add photo'}
          </button>
          {value && (
            <button type="button" className="btn btn-sm btn-danger" onClick={() => onChange('')}>
              <TrashIcon size={16} /> Remove
            </button>
          )}
        </div>
        <p className="hint">JPG, PNG or WebP. It's cropped to a square and made smaller automatically.</p>
        {error && <p className="error-text">{error}</p>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} hidden />
    </div>
  );
}
