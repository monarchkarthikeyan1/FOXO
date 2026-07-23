/**
 * Demo schemas. These are plain data — no imports, no functions, nothing the
 * component depends on. They could equally arrive from an API response.
 */

export const applicationSchema = {
  title: 'Engineering application',
  description: 'Text, email, number with bounds, select, textarea, checkbox.',
  fields: [
    {
      name: 'fullName',
      type: 'text',
      required: true,
      minLength: 2,
      maxLength: 60,
      placeholder: 'Ada Lovelace',
    },
    {
      name: 'email',
      type: 'email',
      required: true,
      messages: { required: 'We need an email to send the outcome to.' },
    },
    {
      name: 'age',
      type: 'number',
      min: 18,
      max: 99,
      help: 'Optional, but must be between 18 and 99 if given.',
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      options: ['Intern', 'Engineer', 'Manager'],
    },
    {
      name: 'experience',
      label: 'Years of experience',
      type: 'number',
      required: true,
      min: 0,
      max: 40,
    },
    {
      name: 'github',
      label: 'GitHub profile',
      type: 'text',
      pattern: 'https://github\\.com/[A-Za-z0-9-]+',
      patternMessage: 'Use the full profile URL, like https://github.com/ada.',
    },
    {
      name: 'about',
      label: 'Why this role',
      type: 'textarea',
      maxLength: 300,
      rows: 4,
    },
    {
      name: 'terms',
      label: 'Everything above is accurate',
      type: 'checkbox',
      required: true,
      messages: { required: 'Confirm your details before submitting.' },
    },
  ],
};

export const registrationSchema = {
  title: 'Workshop registration',
  description:
    'Radio group, date bounds, pattern, and a field that must match another.',
  fields: [
    {
      name: 'attendee_name',
      type: 'text',
      required: true,
      minLength: 2,
    },
    {
      name: 'workEmail',
      type: 'email',
      required: true,
    },
    {
      name: 'ticket',
      type: 'radio',
      required: true,
      options: [
        { label: 'Standard — ₹1,200', value: 'standard' },
        { label: 'Workshop — ₹2,400', value: 'workshop' },
        { label: 'Student — ₹600', value: 'student' },
      ],
    },
    {
      name: 'attendDate',
      label: 'Day you will attend',
      type: 'date',
      required: true,
      min: '2026-08-01',
      max: '2026-08-31',
      help: 'The workshop runs through August 2026.',
    },
    {
      name: 'seats',
      type: 'number',
      required: true,
      min: 1,
      max: 6,
      defaultValue: 1,
    },
    {
      name: 'accessCode',
      type: 'text',
      pattern: '[A-Z]{3}-\\d{4}',
      placeholder: 'SRM-2027',
      patternMessage: 'Three capital letters, a hyphen, then four digits.',
    },
    {
      name: 'password',
      type: 'password',
      required: true,
      minLength: 8,
      help: 'Used for the attendee portal.',
    },
    {
      name: 'confirmPassword',
      type: 'password',
      required: true,
      equalsField: 'password',
    },
    {
      name: 'dietary',
      label: 'Meal preference',
      type: 'select',
      options: ['No preference', 'Vegetarian', 'Vegan', 'Jain'],
    },
    {
      name: 'newsletter',
      label: 'Send me future workshop invites',
      type: 'checkbox',
    },
  ],
};

/** The schema exactly as it appears in the brief, used by the playground. */
export const briefExampleSchema = {
  fields: [
    { name: 'email', type: 'email', required: true },
    { name: 'age', type: 'number', min: 18, max: 99 },
    { name: 'role', type: 'select', options: ['Intern', 'Engineer', 'Manager'] },
  ],
};
