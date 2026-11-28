export const PARTICIPATION_VALUE = {
  'No participation': 0,
  'Indirect participation': 20,
  'Consultative participation': 35,
  'Shared control': 50,
  'Full control': 100,
};

export const FLOW_COLOR = '#73f17b';
export const CONTRADICTION_COLOR = '#63dfff';

// Position of the seven activity elements inside the activity icon.
// Offsets are relative to the left (x) and top (y) of the activity band.
export const ELEMENT_OFFSETS = {
  subject: { dx: 6 + 30 + 5, dy: 12 },
  object: { dx: 35 + 30 + 5, dy: 28 },
  outcome: { dx: 16 + 30 + 5, dy: 28 },
  tools: { dx: 25 + 30 + 5, dy: 12 },
  rules: { dx: -3 + 30 + 5, dy: 28 },
  roles: { dx: 26 + 30 + 5, dy: 45 },
  community: { dx: 6 + 30 + 5, dy: 45 },
};

export const ELEMENT_LABELS = {
  subject: 'Subject',
  object: 'Object',
  outcome: 'Outcome',
  tools: 'Tools',
  rules: 'Rules',
  roles: 'Roles',
  community: 'Community',
};

export const ELEMENT_QUESTIONS = {
  subject: 'Who is doing the activity?',
  object: 'What is the object of the activity?',
  outcome: 'What is the outcome of the activity?',
  tools: 'Which are the tools, knowledge and systems used in the activity?',
  rules: 'Which are the rules followed in the activity?',
  roles: 'How is the work in the activity organized into roles?',
  community: 'Which is the greater community where the activity takes place?',
};
