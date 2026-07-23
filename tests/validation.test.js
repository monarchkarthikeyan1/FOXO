import test from 'node:test';
import assert from 'node:assert/strict';

import {
  validateField,
  validateForm,
  initialValuesFor,
} from '../src/lib/validation.js';

const check = (field, value, values = {}) =>
  validateField(field, { [field.name]: value, ...values }, { fields: [field] });

test('required rejects blank and whitespace-only text', () => {
  const field = { name: 'fullName', type: 'text', required: true };
  assert.ok(check(field, ''));
  assert.ok(check(field, '   '));
  assert.equal(check(field, 'Ada'), null);
});

test('required on a checkbox means it must be ticked', () => {
  const field = { name: 'terms', type: 'checkbox', required: true };
  assert.ok(check(field, false));
  assert.equal(check(field, true), null);
});

test('an optional empty field skips its other rules', () => {
  const field = { name: 'age', type: 'number', min: 18, max: 99 };
  assert.equal(check(field, ''), null);
});

test('zero counts as a filled-in number, not an empty one', () => {
  const field = { name: 'experience', type: 'number', required: true, min: 0 };
  assert.equal(check(field, 0), null);
});

test('number min and max are inclusive at the boundary', () => {
  const field = { name: 'age', type: 'number', min: 18, max: 99 };
  assert.ok(check(field, 17));
  assert.equal(check(field, 18), null);
  assert.equal(check(field, 99), null);
  assert.ok(check(field, 100));
});

test('number rejects a value that is not a number', () => {
  const field = { name: 'age', type: 'number' };
  assert.ok(check(field, 'twelve'));
});

test('email checks the address shape', () => {
  const field = { name: 'email', type: 'email', required: true };
  assert.ok(check(field, 'ada@'));
  assert.ok(check(field, 'ada@example'));
  assert.ok(check(field, 'ada example.com'));
  assert.equal(check(field, 'ada@example.com'), null);
});

test('select only accepts a listed option', () => {
  const field = {
    name: 'role',
    type: 'select',
    options: ['Intern', 'Engineer', 'Manager'],
  };
  assert.ok(check(field, 'Founder'));
  assert.equal(check(field, 'Engineer'), null);
});

test('radio accepts object options by value', () => {
  const field = {
    name: 'ticket',
    type: 'radio',
    options: [
      { label: 'Standard', value: 'standard' },
      { label: 'Student', value: 'student' },
    ],
  };
  assert.ok(check(field, 'Standard'));
  assert.equal(check(field, 'standard'), null);
});

test('pattern is matched against the whole value', () => {
  const field = { name: 'accessCode', type: 'text', pattern: '[A-Z]{3}-\\d{4}' };
  assert.ok(check(field, 'srm-2027'));
  assert.ok(check(field, 'xSRM-2027x'));
  assert.equal(check(field, 'SRM-2027'), null);
});

test('minLength and maxLength count characters', () => {
  const field = { name: 'bio', type: 'text', minLength: 2, maxLength: 5 };
  assert.ok(check(field, 'a'));
  assert.ok(check(field, 'abcdef'));
  assert.equal(check(field, 'abc'), null);
});

test('date min and max compare calendar order', () => {
  const field = {
    name: 'attendDate',
    type: 'date',
    min: '2026-08-01',
    max: '2026-08-31',
  };
  assert.ok(check(field, '2026-07-31'));
  assert.ok(check(field, '2026-09-01'));
  assert.equal(check(field, '2026-08-15'), null);
});

test('equalsField compares against another field', () => {
  const field = { name: 'confirmPassword', type: 'password', equalsField: 'password' };
  assert.ok(check(field, 'hunter22', { password: 'hunter2' }));
  assert.equal(check(field, 'hunter2', { password: 'hunter2' }), null);
});

test('a schema message overrides the default text', () => {
  const field = {
    name: 'email',
    type: 'email',
    required: true,
    messages: { required: 'We need your email.' },
  };
  assert.equal(check(field, ''), 'We need your email.');
});

test('required is reported before any other rule', () => {
  const field = { name: 'age', type: 'number', required: true, min: 18 };
  assert.match(check(field, ''), /required/i);
});

test('an unknown field type falls back to text instead of throwing', () => {
  const field = { name: 'mystery', type: 'colour-picker', required: true };
  assert.ok(check(field, ''));
  assert.equal(check(field, 'blue'), null);
});

test('validateForm returns only the fields that failed', () => {
  const schema = {
    fields: [
      { name: 'email', type: 'email', required: true },
      { name: 'age', type: 'number', min: 18, max: 99 },
      { name: 'role', type: 'select', options: ['Intern', 'Engineer'] },
    ],
  };
  const errors = validateForm(schema, {
    email: 'ada@example.com',
    age: 12,
    role: '',
  });
  assert.deepEqual(Object.keys(errors), ['age']);
});

test('initial values come from the field type or the schema default', () => {
  const schema = {
    fields: [
      { name: 'fullName', type: 'text' },
      { name: 'seats', type: 'number', defaultValue: 1 },
      { name: 'newsletter', type: 'checkbox' },
    ],
  };
  assert.deepEqual(initialValuesFor(schema), {
    fullName: '',
    seats: 1,
    newsletter: false,
  });
  assert.equal(initialValuesFor(schema, { fullName: 'Ada' }).fullName, 'Ada');
});
