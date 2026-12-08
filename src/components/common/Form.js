import React from 'react';

export const FormField = ({ label, children, required, error }) => (
  <div className={`form-field ${error ? 'has-error' : ''}`}>
    {label && (
      <label className="form-label">
        {label}
        {required && <span className="required">*</span>}
      </label>
    )}
    {children}
    {error && <span className="form-error">{error}</span>}
  </div>
);

export const Input = ({ label, required, error, ...props }) => (
  <FormField label={label} required={required} error={error}>
    <input className="form-input" {...props} />
  </FormField>
);

export const Select = ({ label, required, error, options, placeholder, ...props }) => (
  <FormField label={label} required={required} error={error}>
    <select className="form-select" {...props}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((opt) => (
        <option key={opt.value ?? opt} value={opt.value ?? opt}>
          {opt.label ?? opt}
        </option>
      ))}
    </select>
  </FormField>
);

export const Textarea = ({ label, required, error, ...props }) => (
  <FormField label={label} required={required} error={error}>
    <textarea className="form-textarea" {...props} />
  </FormField>
);

export const FormRow = ({ children }) => <div className="form-row">{children}</div>;

export const FormActions = ({ children }) => <div className="form-actions">{children}</div>;
