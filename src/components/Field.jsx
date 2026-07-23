/**
 * The wrapper every field shares: label, optional help text, the control from
 * the registry, and the inline error. It branches on the *layout* declared by
 * the field type (stacked / inline / group) — never on a field's name.
 */

import { getFieldType, hasFieldType, labelFor } from '../lib/fieldTypes.js';
import { getControl } from './controls.jsx';

export default function Field({
  field,
  id,
  error,
  showError,
  value,
  onChange,
  onBlur,
}) {
  const { layout } = getFieldType(field.type);
  const Control = getControl(field.type);
  const label = labelFor(field);
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;
  const visibleError = showError ? error : null;

  const describedBy =
    [field.help ? helpId : null, visibleError ? errorId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  const control = (
    <Control
      field={field}
      id={id}
      name={field.name}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      invalid={Boolean(visibleError)}
      describedBy={describedBy}
    />
  );

  const labelText = (
    <>
      {label}
      {field.required ? (
        <span className="required" aria-hidden="true">
          *
        </span>
      ) : null}
    </>
  );

  const help = field.help ? (
    <p className="help" id={helpId}>
      {field.help}
    </p>
  ) : null;

  const message = visibleError ? (
    <p className="error" id={errorId} role="alert">
      {visibleError}
    </p>
  ) : null;

  const unsupported = !hasFieldType(field.type) ? (
    <p className="help help--warn">
      Unknown type “{String(field.type)}” — showing a text box instead.
    </p>
  ) : null;

  if (layout === 'inline') {
    return (
      <div className={`field field--inline${visibleError ? ' is-invalid' : ''}`}>
        <div className="field__row">
          {control}
          <label htmlFor={id}>{labelText}</label>
        </div>
        {help}
        {unsupported}
        {message}
      </div>
    );
  }

  if (layout === 'group') {
    return (
      <fieldset
        className={`field field--group${visibleError ? ' is-invalid' : ''}`}
      >
        <legend>{labelText}</legend>
        {help}
        {control}
        {unsupported}
        {message}
      </fieldset>
    );
  }

  return (
    <div className={`field${visibleError ? ' is-invalid' : ''}`}>
      <label htmlFor={id}>{labelText}</label>
      {help}
      {control}
      {unsupported}
      {message}
    </div>
  );
}
