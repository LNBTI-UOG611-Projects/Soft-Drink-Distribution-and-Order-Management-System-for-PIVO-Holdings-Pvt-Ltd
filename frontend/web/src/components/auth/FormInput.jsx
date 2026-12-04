
function FormInput({
  id,
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  icon: Icon,
  autoComplete,
  required = false,
  error = '',
}) {
  return (
    <div className="pivo-form-field">
      <label htmlFor={id}>{label}</label>

      <div className={`pivo-input-group ${error ? 'has-error' : ''}`}>
        {Icon && (
          <Icon
            className="pivo-input-icon"
            aria-hidden="true"
          />
        )}

        <input
          id={id}
          name={id}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
      </div>

      {error && (
        <p id={`${id}-error`} className="pivo-error-message" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default FormInput;
