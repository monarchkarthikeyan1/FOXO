# DynamicForm — a JSON-schema-driven form builder

A React component that renders a complete form from a JSON object:

```jsx
<DynamicForm schema={schema} onSubmit={handleSubmit} />
```

There is no markup anywhere for `email`, `age` or `role`. Field types and
validation rules are looked up in registries, so a different schema produces a
different form with no code change, and a new field type or rule is a single
entry in a lookup table.

The demo app also ships:

- **Light/dark theme toggle** — top-right of the page, remembers your choice.
- **A playground** — paste or edit any schema and watch the form redraw as you
  type; your edits are saved locally and survive a refresh.

## Run it

```bash
npm install
npm run dev     # demo at http://localhost:5173
npm test        # 18 validation tests, plain node --test, no test runner deps
npm run build
```

The demo renders **two different schemas side by side** from the same
component, and below them the **playground**.

## Architecture

Rendering and validation both walk the same idea: look up behaviour by
`field.type`, never branch on `field.name`. Two registries, no exceptions.

```mermaid
flowchart TD
    Schema["JSON schema<br/>{ fields: [...] }"]

    subgraph Render["Rendering (React)"]
        App["App.jsx<br/>demo shell, theme toggle, playground"]
        DynamicForm["DynamicForm.jsx<br/>state: values · errors · touched · submitAttempted"]
        Field["Field.jsx<br/>label · help · error · layout"]
        Controls["controls.jsx<br/>one control per type"]
    end

    subgraph Core["Validation core (no React — runs in Node too)"]
        FieldTypes["fieldTypes.js<br/>registry: coerce · isEmpty · compare · layout"]
        Validation["validation.js<br/>rules: required · min/max · pattern · equalsField ..."]
    end

    Schema --> App --> DynamicForm
    DynamicForm -->|one per field| Field --> Controls
    Field -->|looks up type| FieldTypes
    DynamicForm -->|revalidate on change/blur/submit| Validation
    Validation -->|type-aware compare, isEmpty| FieldTypes
    DynamicForm -->|onSubmit values| Consumer["caller's onSubmit(values)"]

    style Core fill:#00000010,stroke:#8884
    style Render fill:#00000005,stroke:#8884
```

**Why it stays schema-driven:**

| Layer | File | Responsibility |
| --- | --- | --- |
| Field types | `src/lib/fieldTypes.js` | Empty value, coercion, emptiness, comparison, implicit rules, layout |
| Rules | `src/lib/validation.js` | One pure function per rule, run when its key exists on the field |
| Controls | `src/components/controls.jsx` | One component per type, all with identical props |
| Field wrapper | `src/components/Field.jsx` | Label/help/error chrome, branches on *layout* (stacked/inline/group), never on name |
| Renderer | `src/components/DynamicForm.jsx` | Walks `schema.fields`, looks each field up, owns form state |
| Demo shell | `src/App.jsx` | Two schema panels, the playground, the theme toggle |

`DynamicForm` never asks *which* field it is rendering — only what type it is:

```jsx
{fields.map((field) => (
  <Field key={field.name} field={field} ... />
))}
```

The validation core (`fieldTypes.js` + `validation.js`) imports no React. It
runs unchanged in Node — which is how the tests exercise it — and could run on
a server against the same schema to double-check a submission.

**Theme is a styling concern, not a component concern.** Every color in
`styles.css` is a custom property on `:root`; `:root[data-theme='dark']`
overrides them. `App.jsx`'s `ThemeToggle` only ever flips
`document.documentElement.dataset.theme` and writes the choice to
`localStorage` — no component branches on theme.

## Schema reference

```json
{
  "fields": [
    { "name": "email", "type": "email", "required": true },
    { "name": "age", "type": "number", "min": 18, "max": 99 },
    { "name": "role", "type": "select", "options": ["Intern", "Engineer", "Manager"] }
  ]
}
```

**Types:** `text`, `email`, `password`, `textarea`, `number`, `date`, `select`,
`radio`, `checkbox`. An unknown type falls back to a text box with a visible
note rather than blanking the form.

**Validation keys:** `required`, `min`, `max`, `minLength`, `maxLength`,
`pattern`, `equalsField`. `email`, `number` and option membership are implied by
the type.

**Presentation keys:** `label` (defaults to a humanised `name` — `attendee_name`
becomes "Attendee name"), `placeholder`, `help`, `options`, `defaultValue`,
`rows`, `step`, `autoComplete`.

**Messages:** every rule has a default message. Override per field with
`"messages": { "required": "We need your email." }` or, for the common case,
`"patternMessage": "…"`. A message may also be a function of the rule context.

`options` accepts `["Intern"]` or `[{ "label": "Standard — ₹1,200", "value": "standard" }]`.

## Validation behaviour

- **Timing.** A field shows its error once it has been blurred, or once submit
  has been attempted. It never shouts at you mid-keystroke on first entry;
  after that, the error clears as soon as the value becomes valid.
- **First failure wins,** in a fixed order: `required` → type-implied checks →
  `min`, `max`, `minLength`, `maxLength`, `pattern`, `equalsField`. One message
  per field, so errors never stack.
- **Empty optional fields pass.** Constraints apply to values, not to absence —
  an empty optional `age` with `min: 18` is valid; a blank required one is not.
- **`0` is a value, `false` is not.** For numbers, zero counts as filled in. For
  a checkbox, `required` means "must be ticked".
- **Patterns match the whole value.** `[A-Z]{3}-\d{4}` is compiled as
  `^(?:[A-Z]{3}-\d{4})$`, so schema validation agrees with the browser's native
  `pattern` attribute, which is also passed through to the input.
- **`min`/`max` are type-aware.** Numbers compare numerically, dates compare in
  calendar order, both inclusive at the boundary.
- **Cross-field rules stay fresh.** The whole form revalidates on every change,
  so `equalsField` (confirm-password) updates when *either* field changes.
- **On a failed submit,** focus moves to the first invalid field and a count is
  announced through a live region. `onSubmit(values)` fires only when the form
  is clean.

Accessibility comes from the same loop: label/control association, `aria-invalid`,
`aria-describedby` wiring errors and help text to the control, `role="alert"` on
messages, a `fieldset`/`legend` for radio groups, and visible focus rings.

## Extending it

**A new field type** — say a colour picker. Two entries, no other edits:

```js
// src/lib/fieldTypes.js
colour: withBase({ defaultValue: () => '#000000' }),

// src/components/controls.jsx
colour: makeInput('color'),
```

**A new rule** — say `divisibleBy`. Two entries:

```js
// src/lib/validation.js
divisibleBy: (ctx) => (Number(ctx.value) % ctx.param === 0 ? null : fail('divisibleBy', ctx)),
// add a default message, then list 'divisibleBy' in RULE_ORDER
```

Rules receive `{ value, param, field, values, schema }`, so cross-field rules
need no special plumbing — `equalsField` is written the same way as `min`.

## Tests

`npm test` runs 18 cases over the validation core with Node's built-in test
runner — boundaries, empty-optional skipping, checkbox-required, full-match
patterns, date ordering, cross-field matching, message overrides, rule order,
unknown types, and initial values. No test framework is installed, so the
command works straight after `npm install`.

## Trade-offs

- **Flat schemas.** No nested objects or arrays of repeating groups. The rule
  and type registries would carry over; the value paths would need to become
  dotted keys, which is the next thing I would build.
- **One error per field** rather than a list. Fewer, clearer messages; the
  validator returns early, so collecting all failures would be a small change.
- **`visibleIf` conditionals** (show a field only when another has a value) are
  not implemented. They would be one predicate evaluated in the render loop and
  a skip in `validateForm`.
- **No form library.** The state machine here is about eighty lines; pulling in
  react-hook-form would have hidden the part the brief is actually asking to see.

## Layout

```
src/
  components/
    DynamicForm.jsx   the component — state, timing, the render loop
    Field.jsx         label, help text, error, layout per type
    controls.jsx      one control per field type
  lib/
    fieldTypes.js     field type registry (no React)
    validation.js     rules, validateField, validateForm (no React)
  schemas/index.js    the two demo schemas and the brief's example
  App.jsx             demo: two schemas side by side, theme toggle, playground
  styles.css          all color as CSS custom properties (light + dark theme)
tests/
  validation.test.js
```
