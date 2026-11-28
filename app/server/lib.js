import { Meteor } from 'meteor/meteor';
import { Random } from 'meteor/random';
import moment from 'moment';
import { detailedDiff } from 'deep-object-diff';
import {
  Projects,
  EditStats,
  CommentStats,
  ProjectStats,
  InvitedUsersToProjects,
} from '../lib/collections/index.js';

// Fields of a project that are tracked in the version history
const TRACKED_FIELDS = [
  'title', 'description', 'license', 'release', 'community', 'designers',
  'processes', 'separators', 'flows', 'contradictions',
];

export function requireLogin(ctx) {
  if (!ctx.userId) {
    throw new Meteor.Error('not-authorized', 'You must be logged in.');
  }
}

export async function getUser(userId) {
  return Meteor.users.findOneAsync(userId, { fields: { username: 1, profile: 1, emails: 1 } });
}

export async function isAdmin(userId) {
  if (!userId) return false;
  return Roles.userIsInRoleAsync(userId, 'admin');
}

export async function requireAdmin(ctx) {
  requireLogin(ctx);
  if (!(await isAdmin(ctx.userId))) {
    throw new Meteor.Error('not-authorized', 'Only administrators can do this.');
  }
}

// Owner, administrators and invited users can edit a project
export async function canEditProject(userId, project) {
  if (!userId || !project) return false;
  if (project.createdByID === userId) return true;
  if (await isAdmin(userId)) return true;
  const invited = await InvitedUsersToProjects.findOneAsync({ projectId: project._id });
  return !!(invited && (invited.users || []).some((u) => u.userId === userId));
}

// Load a project and check that the current user can edit it
export async function loadEditableProject(ctx, projectId) {
  requireLogin(ctx);
  const project = await Projects.findOneAsync(projectId);
  if (!project) throw new Meteor.Error('not-found', 'Project not found.');
  if (!(await canEditProject(ctx.userId, project))) {
    throw new Meteor.Error('not-authorized', 'You do not have permission to edit this project.');
  }
  return project;
}

const plain = (obj) => JSON.parse(JSON.stringify(obj));

// Apply changes to a project, store the version diff, update the list of
// users that have worked on the project, and record the edit in the stats.
export async function saveProjectChange(userId, before, changes) {
  const user = await getUser(userId);
  const now = new Date();
  const after = { ...before, ...changes };

  const pick = (p) => plain(Object.fromEntries(TRACKED_FIELDS.map((k) => [k, p[k]])));
  const differences = detailedDiff(pick(before), pick(after));

  const versionNumber = (before.versionsCount || (before.versions || []).length) + 1;

  await Projects.updateAsync(before._id, {
    $set: {
      ...changes,
      lastUpdatedAt: now,
      lastUpdatedBy: user.username,
      lastUpdatedByID: userId,
      versionsCount: versionNumber,
    },
    $push: {
      versions: {
        number: versionNumber,
        id: Random.id(),
        diff: JSON.stringify(differences),
        updatedAt: now,
        updatedAtBy: user.username,
        updatedAtByID: userId,
      },
    },
  });

  // Keep a list of the users that edited the project
  const alreadyListed = (before.users || []).some((u) => u.id === userId);
  if (!alreadyListed) {
    await Projects.updateAsync(before._id, {
      $push: { users: { id: userId, username: user.username } },
    });
  }

  await EditStats.insertAsync({ projectId: before._id, value: 1, date: now });
  await resampleStats(before._id);
}

// Aggregate edits and comments over time, for the activity chart
export async function resampleStats(projectId) {
  const edits = await EditStats.find({ projectId }, { sort: { date: 1 } }).fetchAsync();
  const comments = await CommentStats.find({ projectId }, { sort: { date: 1 } }).fetchAsync();
  const all = [...edits, ...comments];
  if (all.length === 0) return;

  const times = all.map((e) => new Date(e.date).getTime());
  const span = moment.duration(Math.max(...times) - Math.min(...times));
  // More than 4 months: by month. More than a week: by day. Otherwise: by hour
  const unit = span.asMonths() > 4 ? 'month' : span.asDays() > 7 ? 'day' : 'hour';

  const bucket = (list) => {
    const map = new Map();
    list.forEach((e) => {
      const key = moment(e.date).startOf(unit).valueOf();
      map.set(key, (map.get(key) || 0) + (e.value || 1));
    });
    return [...map.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([key, value]) => ({ value, date: new Date(key) }));
  };

  await ProjectStats.upsertAsync(
    { projectId },
    {
      $set: {
        projectId,
        unit,
        dataByTopic: [
          { topic: 1, topicName: 'Edits', dates: bucket(edits) },
          { topic: 2, topicName: 'Comments', dates: bucket(comments) },
        ],
      },
    },
  );
}

// ---- Helpers on the project structure -------------------------------------

export function findActivity(project, activityId) {
  for (const process of project.processes) {
    const index = (process.activities || []).findIndex((a) => a.id === activityId);
    if (index !== -1) {
      return { process, index, activity: process.activities[index] };
    }
  }
  return null;
}

export function allActivities(project) {
  return project.processes.flatMap((p) => p.activities || []);
}

// Compute the level of a contradiction. See Karanasios, Riisla & Simeonova (2017):
// same element -> primary; same activity -> secondary; both are the "object"
// of different activities -> tertiary; otherwise quaternary.
export function contradictionLevel(project, firstNode, secondNode) {
  if (firstNode === secondNode) return 'primary';
  const locate = (elementId) => {
    for (const activity of allActivities(project)) {
      for (const slot of ['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community']) {
        if (activity[slot] && activity[slot].id === elementId) {
          return { activityId: activity.id, slot };
        }
      }
    }
    return null;
  };
  const first = locate(firstNode);
  const second = locate(secondNode);
  if (!first || !second) {
    throw new Meteor.Error('invalid-node', 'The selected activity elements do not exist.');
  }
  if (first.activityId === second.activityId) return 'secondary';
  if (first.slot === 'object' && second.slot === 'object') return 'tertiary';
  return 'quaternary';
}
