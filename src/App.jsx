import { useEffect, useMemo, useState } from 'react';
import DynamicForm from './components/DynamicForm.jsx';
import {
  applicationSchema,
  registrationSchema,
  briefExampleSchema,
} from './schemas/index.js';
import { fieldTypes } from './lib/fieldTypes.js';
import { RULE_ORDER } from './lib/validation.js';

const pretty = (value) => JSON.stringify(value, null, 2);

const THEME_KEY = 'dynamic-form-builder:theme';

function getInitialTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
    >
      <span className="theme-toggle__icon" aria-hidden="true">
        {isDark ? '☀' : '☾'}
      </span>
      {isDark ? 'Light' : 'Dark'}
    </button>
  );
}

function SchemaPanel({ schema }) {
  const [submission, setSubmission] = useState(null);

  return (
    <section className="panel">
      <header className="panel__head">
        <h2>{schema.title}</h2>
        <p>{schema.description}</p>
      </header>

      <DynamicForm
        schema={schema}
        onSubmit={setSubmission}
        submitLabel="Submit"
        showReset
      />

      {submission ? (
        <div className="output" role="status">
          <p className="output__label">Submitted values</p>
          <pre>{pretty(submission)}</pre>
        </div>
      ) : null}

      <details className="source">
        <summary>The schema behind this form</summary>
        <pre>{pretty(schema)}</pre>
      </details>
    </section>
  );
}

const PLAYGROUND_KEY = 'dynamic-form-builder:playground-schema';

function Playground() {
  const [text, setText] = useState(
    () => localStorage.getItem(PLAYGROUND_KEY) ?? pretty(briefExampleSchema),
  );
  const [submission, setSubmission] = useState(null);

  useEffect(() => {
    localStorage.setItem(PLAYGROUND_KEY, text);
  }, [text]);

  const { schema, error } = useMemo(() => {
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed?.fields)) {
        return { schema: null, error: 'The schema needs a "fields" array.' };
      }
      return { schema: parsed, error: null };
    } catch (parseError) {
      return { schema: null, error: parseError.message };
    }
  }, [text]);

  return (
    <section className="playground">
      <div className="playground__editor">
        <div className="playground__editor-head">
          <label htmlFor="schema-input">Edit the schema</label>
          <button
            type="button"
            className="link-button"
            onClick={() => setText(pretty(briefExampleSchema))}
          >
            Reset to example
          </button>
        </div>
        <p className="help">
          Your edits are saved locally and survive a refresh. Change the
          schema and the form redraws — nothing here knows what an email or a
          role is.
        </p>
        <textarea
          id="schema-input"
          className="control control--code"
          spellCheck="false"
          rows={22}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        {error ? <p className="error">{error}</p> : null}
      </div>

      <div className="playground__result">
        <p className="output__label">Rendered form</p>
        {schema ? (
          <DynamicForm
            key={text}
            schema={schema}
            onSubmit={setSubmission}
            submitLabel="Submit"
          />
        ) : (
          <p className="help">Fix the JSON above to see the form.</p>
        )}
        {submission ? (
          <div className="output" role="status">
            <p className="output__label">Submitted values</p>
            <pre>{pretty(submission)}</pre>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default function App() {
  return (
    <div className="page">
      <header className="masthead">
        <ThemeToggle />
        <p className="eyebrow">JSON-schema-driven form builder</p>
        <h1>
          One component.
          <br />
          Any schema.
        </h1>
        <p className="lede">
          Every form below is the same <code>&lt;DynamicForm /&gt;</code>,
          handed a different JSON object. There is no markup anywhere for
          “email” or “role” — field types and validation rules are looked up in
          registries, so a new schema needs no code, and a new field type or
          rule is one entry.
        </p>
        <dl className="stats">
          <div>
            <dt>Field types</dt>
            <dd>{Object.keys(fieldTypes).join(', ')}</dd>
          </div>
          <div>
            <dt>Schema rules</dt>
            <dd>required, {RULE_ORDER.join(', ')}</dd>
          </div>
        </dl>
      </header>

      <div className="side-by-side">
        <SchemaPanel schema={applicationSchema} />
        <SchemaPanel schema={registrationSchema} />
      </div>

      <h2 className="section-title">Or write your own</h2>
      <Playground />

      <footer className="footer">
        <p>
          Errors appear when a field is blurred or when submit is attempted, and
          clear as soon as the value is valid.
        </p>
      </footer>
    </div>
  );
}
