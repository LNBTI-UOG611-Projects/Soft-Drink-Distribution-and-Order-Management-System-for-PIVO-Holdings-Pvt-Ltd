
import { useState } from 'react';
import { FaLock, FaEye, FaEyeSlash } from 'react-icons/fa';

function PasswordInput({
  id,
  label,
  placeholder,
  value,
  onChange,
  autoComplete = 'current-password',
  required = false,
  error = '',
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="pivo-form-field">
      <label htmlFor={id}>{label}</label>

      <div className={`pivo-input-group ${error ? 'has-error' : ''}`}>
        <FaLock
          className="pivo-input-icon"
          aria-hidden="true"
        />

        <input
          id={id}
          name={id}
          type={showPassword ? 'text' : 'password'}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />

        <button
          type="button"
          className="pivo-password-toggle"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          aria-pressed={showPassword}
          aria-controls={id}
        >
          {showPassword ? <FaEyeSlash /> : <FaEye />}
        </button>
      </div>

      {error && (
        <p id={`${id}-error`} className="pivo-error-message" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default PasswordInput;
