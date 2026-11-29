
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
}) {
  return (
    <div className="pivo-form-field">
      <label htmlFor={id}>{label}</label>

      <div className="pivo-input-group">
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
        />
      </div>
    </div>
  );
}

export default FormInput;
