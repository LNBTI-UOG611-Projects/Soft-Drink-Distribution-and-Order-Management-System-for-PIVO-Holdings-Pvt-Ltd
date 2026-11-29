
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
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="pivo-form-field">
      <label htmlFor={id}>{label}</label>

      <div className="pivo-input-group">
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
        />

        <button
          type="button"
          className="pivo-password-toggle"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={
            showPassword ? 'Hide password' : 'Show password'
          }
          aria-pressed={showPassword}
          aria-controls={id}
        >
          {showPassword ? <FaEyeSlash /> : <FaEye />}
        </button>
      </div>
    </div>
  );
}

export default PasswordInput;
