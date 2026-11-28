// Shared schemas for OpenMetaDesign, ported from the original collections.
// One change: fields that collection2 filled with autoValue (createdBy,
// createdAt...) are now set explicitly by the server methods, because Meteor 3
// does not allow synchronous user lookups inside autoValue functions.
import SimpleSchema from 'simpl-schema';

// simpl-schema 3.x no longer ships SimpleSchema.RegEx, so URLs are checked here.
// The error type 'invalidUrl' is turned into a readable message by the server.
function urlValidator() {
  if (this.value === undefined || this.value === null || this.value === '') return undefined;
  try {
    const url = new URL(this.value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'invalidUrl';
  } catch (e) {
    return 'invalidUrl';
  }
  return undefined;
}

export const ACTIVITY_ELEMENTS = ['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community'];

export const PARTICIPATION_LEVELS = [
  'No participation',
  'Indirect participation',
  'Consultative participation',
  'Shared control',
  'Full control',
];

export const FLOW_TYPES = [
  'information or digital resources',
  'financial resources',
  'material resources',
];

export const LocationSchema = new SimpleSchema({
  street: { type: String, max: 100, optional: true },
  number: { type: Number, optional: true },
  city: { type: String, max: 100, optional: true },
  postalcode: { type: String, max: 50, optional: true },
  country: { type: String, max: 50, optional: true },
  url: { type: String, optional: true, custom: urlValidator },
  latitude: { type: Number, optional: true },
  longitude: { type: Number, optional: true },
  address: { type: String, optional: true },
  geocodedData: { type: Object, optional: true, blackbox: true },
});

export const TimeIntervalSchema = new SimpleSchema({
  start: { type: Date },
  end: { type: Date },
  startLocation: { type: LocationSchema, optional: true },
  endLocation: { type: LocationSchema, optional: true },
});

export const CommentSchema = new SimpleSchema({
  commentId: { type: String },
  body: { type: String },
  createdBy: { type: String },
  createdByID: { type: String },
  createdAt: { type: Date },
});

export const DiscussionSchema = new SimpleSchema({
  projectId: { type: String },
  roomId: { type: String },
  attachedTo: { type: String },
  attachedToDescription: { type: String },
  icon: { type: String },
  comments: { type: Array },
  'comments.$': CommentSchema,
  numberOfComments: { type: Number, defaultValue: 0 },
});

export const ContradictionSchema = new SimpleSchema({
  id: { type: String, optional: true },
  title: { type: String, max: 100 },
  description: { type: String },
  level: { type: String },
  firstNode: { type: String },
  secondNode: { type: String },
  discussion: { type: String, optional: true },
});

export const FlowSchema = new SimpleSchema({
  id: { type: String, optional: true },
  title: { type: String, max: 100 },
  description: { type: String, optional: true },
  resource: { type: String },
  type: { type: String, allowedValues: FLOW_TYPES },
  weight: { type: Number, defaultValue: 0 },
  firstNode: { type: String },
  secondNode: { type: String },
  discussion: { type: String, optional: true },
});

export const ActivityElementSchema = new SimpleSchema({
  id: { type: String },
  title: { type: String },
  description: { type: String },
});

export const ActivitySchema = new SimpleSchema({
  id: { type: String },
  number: { type: Number, defaultValue: 1 },
  processId: { type: String },
  processTitle: { type: String },
  title: { type: String, max: 100 },
  description: { type: String },
  subject: { type: ActivityElementSchema },
  object: { type: ActivityElementSchema },
  outcome: { type: ActivityElementSchema },
  tools: { type: ActivityElementSchema },
  rules: { type: ActivityElementSchema },
  roles: { type: ActivityElementSchema },
  community: { type: ActivityElementSchema },
  time: { type: TimeIntervalSchema },
  location: { type: LocationSchema, optional: true },
  discussion: { type: String, optional: true },
  participation: { type: String, allowedValues: PARTICIPATION_LEVELS },
});

export const ProcessSchema = new SimpleSchema({
  id: { type: String },
  title: { type: String, max: 100 },
  activities: { type: Array, optional: true },
  'activities.$': ActivitySchema,
  discussion: { type: String, optional: true },
});

export const SeparatorSchema = new SimpleSchema({
  id: { type: String },
  first: { type: String },
  second: { type: String },
  text: { type: String, max: 140 },
});

export const LicenseSchema = new SimpleSchema({
  title: { type: String, max: 100 },
  url: { type: String, custom: urlValidator },
  discussion: { type: String, optional: true },
});

export const VersionSchema = new SimpleSchema({
  number: { type: Number, defaultValue: 0 },
  id: { type: String },
  diff: { type: String, optional: true },
  updatedAt: { type: Date },
  updatedAtBy: { type: String },
  updatedAtByID: { type: String },
});

export const ProjectSchema = new SimpleSchema({
  title: { type: String, max: 200 },
  description: { type: String, max: 1024 },
  license: { type: LicenseSchema },
  release: { type: String, max: 10 },
  createdBy: { type: String },
  createdByID: { type: String },
  createdAt: { type: Date },
  lastUpdatedAt: { type: Date },
  lastUpdatedBy: { type: String },
  lastUpdatedByID: { type: String },
  versions: { type: Array },
  'versions.$': VersionSchema,
  versionsCount: { type: Number },
  designers: { type: String },
  community: { type: String, max: 1024 },
  processes: { type: Array },
  'processes.$': ProcessSchema,
  separators: { type: Array },
  'separators.$': SeparatorSchema,
  flows: { type: Array, optional: true },
  'flows.$': FlowSchema,
  contradictions: { type: Array, optional: true },
  'contradictions.$': ContradictionSchema,
  activitiesCount: { type: Number, defaultValue: 0 },
  discussions: { type: Array, optional: true },
  'discussions.$': { type: Object, blackbox: true },
  users: { type: Array, optional: true },
  'users.$': { type: Object, blackbox: true },
});
