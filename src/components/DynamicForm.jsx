/**
 * <DynamicForm schema={...} onSubmit={...} />
 *
 * Renders a whole form from a JSON schema. The component contains no markup
 * for any specific field: it walks `schema.fields`, and for each one looks up
 * behaviour in the field type registry and a control in the control registry.
 * Give it a different schema and you get a different form, no code changes.
 *
 * Error timing: a field shows its error once it has been blurred, or once
 * submit has been attempted — never while it is being typed into for the
 * first time. After that, errors clear as soon as the value becomes valid.
 */

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { getFieldType } from '../lib/fieldTypes.js';
import {
  fieldsOf,
  initialValuesFor,
  validateForm,
} from '../lib/validation.js';
import Field from './Field.jsx';

export default function DynamicForm({
  schema,
  onSubmit,
  initialValues,
  submitLabel = 'Submit',
  resetLabel = 'Reset',
  showReset = false,
  className = '',
}) {
  const uid = useId();
  const formRef = useRef(null);
  const fields = useMemo(() => fieldsOf(schema), [schema]);

  const [values, setValues] = useState(() =>
    initialValuesFor(schema, initialValues),
  );
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // A new schema means a new form: rebuild state from scratch.
  useEffect(() => {
    setValues(initialValuesFor(schema, initialValues));
    setErrors({});
    setTouched({});
    setSubmitAttempted(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema]);

  const fieldId = (name) => `${uid}-${name}`;

  /**
   * Validate everything, then reveal only the errors the user has earned by
   * blurring a field or hitting submit. Revalidating the whole form on every
   * change keeps cross-field rules (equalsField) honest.
   */
  const revalidate = (nextValues, nextTouched, attempted) => {
    const all = validateForm(schema, nextValues);
    const visible = {};
    for (const field of fields) {
      if (attempted || nextTouched[field.name]) {
        visible[field.name] = all[field.name] ?? null;
      }
    }
    setErrors(visible);
    return all;
  };

  const handleChange = (field) => (raw) => {
    const nextValues = {
      ...values,
      [field.name]: getFieldType(field.type).coerce(raw),
    };
    setValues(nextValues);
    if (submitAttempted || touched[field.name]) {
      revalidate(nextValues, touched, submitAttempted);
    }
  };

  const handleBlur = (field) => () => {
    const nextTouched = { ...touched, [field.name]: true };
    setTouched(nextTouched);
    revalidate(values, nextTouched, submitAttempted);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const allTouched = Object.fromEntries(fields.map((f) => [f.name, true]));
    setTouched(allTouched);
    setSubmitAttempted(true);

    const all = revalidate(values, allTouched, true);
    const firstInvalid = fields.find((field) => all[field.name]);

    if (firstInvalid) {
      const control = formRef.current?.querySelector(
        `[name="${CSS.escape(firstInvalid.name)}"]`,
      );
      control?.focus();
      return;
    }

    onSubmit?.(values);
  };

  const handleReset = () => {
    setValues(initialValuesFor(schema, initialValues));
    setErrors({});
    setTouched({});
    setSubmitAttempted(false);
  };

  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <form
      className={`dynamic-form ${className}`.trim()}
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
    >
      {fields.map((field) => (
        <Field
          key={field.name}
          field={field}
          id={fieldId(field.name)}
          value={values[field.name]}
          error={errors[field.name]}
          showError={Boolean(errors[field.name])}
          onChange={handleChange(field)}
          onBlur={handleBlur(field)}
        />
      ))}

      <div className="form-actions">
        <button className="button" type="submit">
          {submitLabel}
        </button>
        {showReset ? (
          <button className="button button--ghost" type="button" onClick={handleReset}>
            {resetLabel}
          </button>
        ) : null}
        <p className="form-status" role="status">
          {submitAttempted && errorCount > 0
            ? `${errorCount} field${errorCount === 1 ? '' : 's'} need${
                errorCount === 1 ? 's' : ''
              } attention`
            : ''}
        </p>
      </div>
    </form>
  );
}
