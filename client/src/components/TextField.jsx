import { useState } from 'react';
import { EyeIcon, EyeOffIcon } from './Icons';

// Labelled input with an icon, an error message, and a show/hide toggle for passwords
export default function TextField({ id, label, hint, icon: Icon, type = 'text', error, ...props }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>
        {label} {hint && <span className="hint">{hint}</span>}
      </label>
      <div className="input-wrap">
        {Icon && <Icon size={18} className="input-icon" />}
        <input
          id={id}
          name={id}
          type={isPassword && show ? 'text' : type}
          aria-invalid={!!error}
          className={isPassword ? 'has-toggle' : ''}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className="reveal"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
          </button>
        )}
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
