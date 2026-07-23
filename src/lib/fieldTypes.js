/**
 * Field type registry.
 *
 * Everything a field type knows about *behaviour* lives here: what its empty
 * value looks like, how a raw DOM value becomes a stored value, how two values
 * compare for min/max, and which implicit validators apply to it.
 *
 * There is deliberately no React in this file — the validation core runs fine
 * in Node (see tests/) or on a server. Presentation lives in
 * ../components/controls.jsx, keyed by the same type names.
 *
 * To add a field type: add an entry here, and a control in controls.jsx.
 * Nothing in DynamicForm changes.
 */

const isBlank = (value) =>
  value === undefined || value === null || String(value).trim() === '';

/** Compare helpers used by the `min` / `max` rules. */
const numericCompare = (a, b) => Number(a) - Number(b);
const stringCompare = (a, b) => String(a).localeCompare(String(b));

/** Defaults every type inherits, so an entry only states what differs. */
const base = {
  /** Value used when the form initialises. */
  defaultValue: () => '',
  /** Raw value from the DOM -> value stored in form state. */
  coerce: (raw) => raw,
  /** Does this count as "not filled in" for the `required` rule? */
  isEmpty: isBlank,
  /** Validators that apply to every field of this type, before schema rules. */
  implicitRules: [],
  /** How the label and control are arranged. */
  layout: 'stacked',
  /** Ordering for min/max. */
  compare: numericCompare,
};

const withBase = (type) => ({ ...base, ...type });

export const fieldTypes = {
  text: withBase({}),

  email: withBase({
    implicitRules: ['email'],
  }),

  password: withBase({}),

  textarea: withBase({}),

  date: withBase({
    // ISO dates (YYYY-MM-DD) sort correctly as strings.
    compare: stringCompare,
  }),

  number: withBase({
    // '' stays '' so an untouched optional number is not 0 or NaN.
    coerce: (raw) => (isBlank(raw) ? '' : Number(raw)),
    isEmpty: (value) => value === '' || value === null || value === undefined,
    implicitRules: ['number'],
  }),

  select: withBase({
    implicitRules: ['oneOf'],
  }),

  radio: withBase({
    implicitRules: ['oneOf'],
    layout: 'group',
  }),

  checkbox: withBase({
    defaultValue: () => false,
    coerce: (raw) => Boolean(raw),
    // An unchecked box is empty, so `required` means "must be ticked".
    isEmpty: (value) => value !== true,
    layout: 'inline',
  }),
};

export const hasFieldType = (type) =>
  Object.prototype.hasOwnProperty.call(fieldTypes, type);

/** Unknown types fall back to `text` so one bad entry never blanks the form. */
export const getFieldType = (type) => fieldTypes[type] ?? fieldTypes.text;

/** Options may be `["Intern"]` or `[{ label, value }]`; normalise to objects. */
export const normalizeOptions = (options = []) =>
  options.map((option) =>
    option !== null && typeof option === 'object'
      ? { label: String(option.label ?? option.value), value: option.value }
      : { label: String(option), value: option },
  );

/** "firstName" / "first_name" -> "First name". Overridden by `field.label`. */
export const humanize = (name = '') => {
  const spaced = String(name)
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .trim()
    .toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export const labelFor = (field) => field.label ?? humanize(field.name);
