/**
 * Presentation layer of the field registry: one control per type name in
 * ../lib/fieldTypes.js. Every control receives the same props, so DynamicForm
 * renders them without knowing which one it picked.
 *
 * Props: { field, id, name, value, onChange, onBlur, invalid, describedBy }
 * `onChange` is called with the raw value; coercion happens in the registry.
 */

import { normalizeOptions } from '../lib/fieldTypes.js';

/** Native constraint attributes, so the browser agrees with our validator. */
const nativeConstraints = (field) => ({
  required: field.required || undefined,
  min: field.min,
  max: field.max,
  minLength: field.minLength,
  maxLength: field.maxLength,
  pattern: typeof field.pattern === 'string' ? field.pattern : undefined,
  step: field.step,
  placeholder: field.placeholder,
  autoComplete: field.autoComplete,
});

const makeInput = (inputType) =>
  function InputControl({
    field,
    id,
    name,
    value,
    onChange,
    onBlur,
    invalid,
    describedBy,
  }) {
    return (
      <input
        className="control"
        type={inputType}
        id={id}
        name={name}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        {...nativeConstraints(field)}
      />
    );
  };

function TextareaControl({
  field,
  id,
  name,
  value,
  onChange,
  onBlur,
  invalid,
  describedBy,
}) {
  return (
    <textarea
      className="control control--textarea"
      id={id}
      name={name}
      rows={field.rows ?? 4}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      {...nativeConstraints(field)}
    />
  );
}

function SelectControl({
  field,
  id,
  name,
  value,
  onChange,
  onBlur,
  invalid,
  describedBy,
}) {
  return (
    <select
      className="control control--select"
      id={id}
      name={name}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      required={field.required || undefined}
    >
      <option value="">{field.placeholder ?? 'Choose one'}</option>
      {normalizeOptions(field.options).map((option) => (
        <option key={String(option.value)} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function CheckboxControl({
  field,
  id,
  name,
  value,
  onChange,
  onBlur,
  invalid,
  describedBy,
}) {
  return (
    <input
      className="control control--checkbox"
      type="checkbox"
      id={id}
      name={name}
      checked={value === true}
      onChange={(event) => onChange(event.target.checked)}
      onBlur={onBlur}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      required={field.required || undefined}
    />
  );
}

function RadioControl({
  field,
  id,
  name,
  value,
  onChange,
  onBlur,
  invalid,
  describedBy,
}) {
  return (
    <div
      className="radio-group"
      role="radiogroup"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    >
      {normalizeOptions(field.options).map((option, index) => {
        const optionId = `${id}-${index}`;
        return (
          <label className="radio" key={String(option.value)} htmlFor={optionId}>
            <input
              type="radio"
              id={optionId}
              name={name}
              value={option.value}
              checked={String(value) === String(option.value)}
              onChange={(event) => onChange(event.target.value)}
              onBlur={onBlur}
            />
            <span>{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}

export const controls = {
  text: makeInput('text'),
  email: makeInput('email'),
  password: makeInput('password'),
  number: makeInput('number'),
  date: makeInput('date'),
  textarea: TextareaControl,
  select: SelectControl,
  checkbox: CheckboxControl,
  radio: RadioControl,
};

export const getControl = (type) => controls[type] ?? controls.text;
