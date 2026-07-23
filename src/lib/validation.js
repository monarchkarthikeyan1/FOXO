/**
 * Validation core.
 *
 * Rules are data, not code paths. A rule runs when its key is present on a
 * field in the schema — `{ "type": "number", "min": 18 }` runs the `min` rule
 * and nothing else. There is no branch anywhere on a field's *name*.
 *
 * To add a rule: add an entry to `rules`, a default message, and (if it should
 * run before schema constraints) list it in a type's `implicitRules`.
 */

import {
  getFieldType,
  normalizeOptions,
  labelFor,
} from './fieldTypes.js';

/**
 * Schema-supplied constraints, in the order they are checked. First failure
 * wins, so a field never shows two errors at once.
 */
export const RULE_ORDER = [
  'min',
  'max',
  'minLength',
  'maxLength',
  'pattern',
  'equalsField',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DEFAULT_MESSAGES = {
  required: () => 'This field is required.',
  email: () => 'Enter an email address in the form name@example.com.',
  number: () => 'Enter a number.',
  oneOf: () => 'Choose one of the listed options.',
  min: ({ param }) => `Enter ${param} or more.`,
  max: ({ param }) => `Enter ${param} or less.`,
  minLength: ({ param }) =>
    `Use at least ${param} character${param === 1 ? '' : 's'}.`,
  maxLength: ({ param }) =>
    `Use ${param} character${param === 1 ? '' : 's'} or fewer.`,
  pattern: () => 'This value is not in the expected format.',
  equalsField: ({ param, schema }) => {
    const other = fieldsOf(schema).find((f) => f.name === param);
    return `This must match ${other ? labelFor(other) : param}.`;
  },
};

/**
 * A message can be overridden per field:
 *   { "name": "email", "messages": { "required": "We need your email." } }
 * `patternMessage` is supported as shorthand for the common case.
 */
const messageFor = (ruleName, context) => {
  const { field } = context;
  const override =
    field.messages?.[ruleName] ??
    (ruleName === 'pattern' ? field.patternMessage : undefined);
  if (typeof override === 'function') return override(context);
  if (typeof override === 'string') return override;
  return DEFAULT_MESSAGES[ruleName](context);
};

const fail = (ruleName, context) => messageFor(ruleName, context);

/**
 * A pattern from the schema is treated as a full match, so JS validation and
 * the browser's own `pattern` attribute agree. Write `[a-z]+`, not `^[a-z]+$`.
 */
export const toRegExp = (pattern) => {
  if (pattern instanceof RegExp) return pattern;
  return new RegExp(`^(?:${pattern})$`);
};

export const rules = {
  required: (context) => {
    const { field, value } = context;
    if (!field.required) return null;
    return getFieldType(field.type).isEmpty(value)
      ? fail('required', context)
      : null;
  },

  email: (context) =>
    EMAIL_PATTERN.test(String(context.value).trim())
      ? null
      : fail('email', context),

  number: (context) =>
    Number.isFinite(Number(context.value)) ? null : fail('number', context),

  oneOf: (context) => {
    const allowed = normalizeOptions(context.field.options).map((o) => o.value);
    if (allowed.length === 0) return null;
    return allowed.some((option) => String(option) === String(context.value))
      ? null
      : fail('oneOf', context);
  },

  min: (context) => {
    const { field, value, param } = context;
    const compare = getFieldType(field.type).compare;
    return compare(value, param) < 0 ? fail('min', context) : null;
  },

  max: (context) => {
    const { field, value, param } = context;
    const compare = getFieldType(field.type).compare;
    return compare(value, param) > 0 ? fail('max', context) : null;
  },

  minLength: (context) =>
    String(context.value).length < context.param
      ? fail('minLength', context)
      : null,

  maxLength: (context) =>
    String(context.value).length > context.param
      ? fail('maxLength', context)
      : null,

  pattern: (context) =>
    toRegExp(context.param).test(String(context.value))
      ? null
      : fail('pattern', context),

  equalsField: (context) =>
    context.values[context.param] === context.value
      ? null
      : fail('equalsField', context),
};

const fieldsOf = (schema) =>
  Array.isArray(schema?.fields) ? schema.fields : [];

/**
 * Validate one field against the whole form (rules such as `equalsField` need
 * their siblings). Returns an error message, or null when the field is valid.
 */
export function validateField(field, values, schema) {
  const value = values[field.name];
  const type = getFieldType(field.type);
  const base = { field, values, schema, value };

  const requiredError = rules.required({ ...base, param: field.required });
  if (requiredError) return requiredError;

  // An untouched optional field is valid; constraints only apply to a value.
  if (type.isEmpty(value)) return null;

  for (const ruleName of type.implicitRules) {
    const error = rules[ruleName]({ ...base, param: true });
    if (error) return error;
  }

  for (const ruleName of RULE_ORDER) {
    const param = field[ruleName];
    if (param === undefined || param === null) continue;
    const error = rules[ruleName]({ ...base, param });
    if (error) return error;
  }

  return null;
}

/** Validate every field. Returns `{ fieldName: message }` for failures only. */
export function validateForm(schema, values) {
  const errors = {};
  for (const field of fieldsOf(schema)) {
    const error = validateField(field, values, schema);
    if (error) errors[field.name] = error;
  }
  return errors;
}

/** Starting values for a schema, with optional overrides from props. */
export function initialValuesFor(schema, overrides = {}) {
  const values = {};
  for (const field of fieldsOf(schema)) {
    values[field.name] = Object.prototype.hasOwnProperty.call(
      overrides,
      field.name,
    )
      ? overrides[field.name]
      : (field.defaultValue ?? getFieldType(field.type).defaultValue());
  }
  return values;
}

export { fieldsOf };
