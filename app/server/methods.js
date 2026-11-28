import { Meteor } from 'meteor/meteor';
import { check } from 'meteor/check';
import { Random } from 'meteor/random';
import {
  Projects,
  Discussions,
  Settings,
  ProjectStats,
  EditStats,
  CommentStats,
  InvitedUsersToProjects,
  Activities,
  ActivityElements,
  Flows,
  Contradictions,
} from '../lib/collections/index.js';
import {
  ProjectSchema,
  ActivitySchema,
  FlowSchema,
  ContradictionSchema,
  ACTIVITY_ELEMENTS,
} from '../lib/schemas.js';
import {
  requireLogin,
  requireAdmin,
  getUser,
  isAdmin,
  loadEditableProject,
  saveProjectChange,
  resampleStats,
  findActivity,
  allActivities,
  contradictionLevel,
} from './lib.js';

function validate(schema, doc) {
  try {
    schema.validate(doc);
  } catch (error) {
    const detail = error.details && error.details[0];
    if (detail && detail.type === 'invalidUrl') {
      throw new Meteor.Error('validation-error', `Invalid web address in "${detail.name}". It must start with http:// or https://`);
    }
    throw new Meteor.Error('validation-error', error.message);
  }
}

// Build the time interval and check it
function buildTime(time) {
  if (!time || !time.start || !time.end) {
    throw new Meteor.Error('validation-error', 'Start and end dates are required.');
  }
  const start = new Date(time.start);
  const end = new Date(time.end);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Meteor.Error('validation-error', 'Invalid dates.');
  }
  if (end < start) {
    throw new Meteor.Error('validation-error', 'The end date cannot be before the start date.');
  }
  return { start, end };
}

function str(value) {
  return typeof value === 'string' ? value : '';
}

Meteor.methods({
  // ---------------------------------------------------------------- projects
  async createProject() {
    requireLogin(this);
    const user = await getUser(this.userId);
    const now = new Date();

    const titles = ['Customer activities', 'Front-Office activities', 'Back-Office activities', 'Support activities'];
    const processes = titles.map((title) => ({ id: Random.id(), title, activities: [] }));
    const separators = [
      ['Customer activities', 'Front-Office activities', 'Line of interaction'],
      ['Front-Office activities', 'Back-Office activities', 'Line of external visibility'],
      ['Back-Office activities', 'Support activities', 'Line of internal interaction'],
    ].map(([first, second, text]) => ({ id: Random.id(), first, second, text }));

    const project = {
      title: 'Title...',
      description: 'Description...',
      license: { title: 'CC-BY', url: 'https://creativecommons.org/licenses/by/4.0/' },
      release: '0.1',
      community: 'Describe the community that will be affected by this project or for which this project is developed for.',
      designers: 'Describe the designers participate in this project.',
      createdBy: user.username,
      createdByID: this.userId,
      createdAt: now,
      lastUpdatedAt: now,
      lastUpdatedBy: user.username,
      lastUpdatedByID: this.userId,
      processes,
      separators,
      flows: [],
      contradictions: [],
      activitiesCount: 0,
      discussions: [],
      users: [{ id: this.userId, username: user.username }],
      versions: [{
        number: 1,
        id: Random.id(),
        diff: 'First version',
        updatedAt: now,
        updatedAtBy: user.username,
        updatedAtByID: this.userId,
      }],
      versionsCount: 1,
    };

    validate(ProjectSchema, project);
    const projectId = await Projects.insertAsync(project);

    await EditStats.insertAsync({ projectId, value: 1, date: now });
    await resampleStats(projectId);
    await InvitedUsersToProjects.insertAsync({ projectId, text: '', users: [] });
    return projectId;
  },

  async deleteProject(projectId) {
    check(projectId, String);
    requireLogin(this);
    const project = await Projects.findOneAsync(projectId);
    if (!project) throw new Meteor.Error('not-found', 'Project not found.');
    if (project.createdByID !== this.userId && !(await isAdmin(this.userId))) {
      throw new Meteor.Error('not-authorized', 'Only the owner can delete a project.');
    }
    await Projects.removeAsync(projectId);
    await Promise.all([
      Activities.removeAsync({ projectId }),
      ActivityElements.removeAsync({ projectId }),
      Flows.removeAsync({ projectId }),
      Contradictions.removeAsync({ projectId }),
      Discussions.removeAsync({ projectId }),
      ProjectStats.removeAsync({ projectId }),
      EditStats.removeAsync({ projectId }),
      CommentStats.removeAsync({ projectId }),
      InvitedUsersToProjects.removeAsync({ projectId }),
    ]);
  },

  async editProjectField(projectId, field, value) {
    check(projectId, String);
    check(field, String);
    const project = await loadEditableProject(this, projectId);
    const allowed = ['title', 'description', 'release', 'community', 'designers', 'license'];
    if (!allowed.includes(field)) {
      throw new Meteor.Error('invalid-field', `The field ${field} cannot be edited.`);
    }
    validate(ProjectSchema.pick(field), { [field]: value });
    await saveProjectChange(this.userId, project, { [field]: value });
    return 'success';
  },

  async editSeparatorText(projectId, separatorId, text) {
    check(projectId, String);
    check(separatorId, String);
    check(text, String);
    const project = await loadEditableProject(this, projectId);
    const separators = project.separators.map((s) => (s.id === separatorId ? { ...s, text } : s));
    validate(ProjectSchema.pick('separators', 'separators.$'), { separators });
    await saveProjectChange(this.userId, project, { separators });
    return 'success';
  },

  // -------------------------------------------------------------- activities
  async addActivity(projectId, processId, data) {
    check(projectId, String);
    check(processId, String);
    check(data, Object);
    const project = await loadEditableProject(this, projectId);
    const process = project.processes.find((p) => p.id === processId);
    if (!process) throw new Meteor.Error('not-found', 'Process not found.');

    const numbers = allActivities(project).map((a) => a.number || 0);
    const activity = {
      id: Random.id(),
      number: (numbers.length ? Math.max(...numbers) : 0) + 1,
      processId: process.id,
      processTitle: process.title,
      title: str(data.title),
      description: str(data.description),
      participation: str(data.participation),
      time: buildTime(data.time),
    };
    ACTIVITY_ELEMENTS.forEach((slot) => {
      activity[slot] = {
        id: Random.id(),
        title: slot,
        description: str(data[slot] && data[slot].description),
      };
    });
    validate(ActivitySchema, activity);

    const processes = project.processes.map((p) => (
      p.id === processId ? { ...p, activities: [...(p.activities || []), activity] } : p
    ));
    await saveProjectChange(this.userId, project, {
      processes,
      activitiesCount: allActivities({ processes }).length,
    });
    return activity.id;
  },

  async editActivity(projectId, activityId, data) {
    check(projectId, String);
    check(activityId, String);
    check(data, Object);
    const project = await loadEditableProject(this, projectId);
    const found = findActivity(project, activityId);
    if (!found) throw new Meteor.Error('not-found', 'Activity not found.');

    const old = found.activity;
    const targetProcessId = str(data.processId) || old.processId;
    const targetProcess = project.processes.find((p) => p.id === targetProcessId);
    if (!targetProcess) throw new Meteor.Error('not-found', 'Process not found.');

    const updated = {
      ...old,
      processId: targetProcess.id,
      processTitle: targetProcess.title,
      title: str(data.title),
      description: str(data.description),
      participation: str(data.participation),
      time: buildTime(data.time),
    };
    // Keep the ids of the activity elements, so flows and contradictions stay valid
    ACTIVITY_ELEMENTS.forEach((slot) => {
      updated[slot] = {
        id: old[slot].id,
        title: slot,
        description: str(data[slot] && data[slot].description),
      };
    });
    validate(ActivitySchema, updated);

    // Remove from the old process, add to the target process (the same one, or another)
    const processes = project.processes.map((p) => {
      const without = (p.activities || []).filter((a) => a.id !== activityId);
      if (p.id === targetProcess.id) {
        // keep the position when staying in the same process
        if (p.id === old.processId) {
          return { ...p, activities: (p.activities || []).map((a) => (a.id === activityId ? updated : a)) };
        }
        return { ...p, activities: [...without, updated] };
      }
      return { ...p, activities: without };
    });
    await saveProjectChange(this.userId, project, { processes });
    return 'success';
  },

  async editActivityLocation(projectId, activityId, location) {
    check(projectId, String);
    check(activityId, String);
    check(location, Object);
    const project = await loadEditableProject(this, projectId);
    const found = findActivity(project, activityId);
    if (!found) throw new Meteor.Error('not-found', 'Activity not found.');
    const updated = { ...found.activity, location };
    validate(ActivitySchema, updated);
    const processes = project.processes.map((p) => (
      p.id === found.process.id
        ? { ...p, activities: p.activities.map((a) => (a.id === activityId ? updated : a)) }
        : p
    ));
    await saveProjectChange(this.userId, project, { processes });
    return 'success';
  },

  async deleteActivity(projectId, activityId) {
    check(projectId, String);
    check(activityId, String);
    const project = await loadEditableProject(this, projectId);
    const found = findActivity(project, activityId);
    if (!found) throw new Meteor.Error('not-found', 'Activity not found.');

    const elementIds = ACTIVITY_ELEMENTS.map((slot) => found.activity[slot].id);
    const processes = project.processes.map((p) => ({
      ...p,
      activities: (p.activities || []).filter((a) => a.id !== activityId),
    }));
    // Remove the flows and contradictions connected to this activity
    const removedFlows = (project.flows || []).filter(
      (f) => f.firstNode === activityId || f.secondNode === activityId,
    );
    const removedContradictions = (project.contradictions || []).filter(
      (c) => elementIds.includes(c.firstNode) || elementIds.includes(c.secondNode),
    );
    const flows = (project.flows || []).filter((f) => !removedFlows.includes(f));
    const contradictions = (project.contradictions || []).filter((c) => !removedContradictions.includes(c));

    await saveProjectChange(this.userId, project, {
      processes,
      flows,
      contradictions,
      activitiesCount: allActivities({ processes }).length,
    });
    const attached = [activityId, ...removedFlows.map((f) => f.id), ...removedContradictions.map((c) => c.id)];
    await Discussions.removeAsync({ projectId, attachedTo: { $in: attached } });
    return 'success';
  },

  // ------------------------------------------------------------------- flows
  async addFlow(projectId, data) {
    check(projectId, String);
    check(data, Object);
    const project = await loadEditableProject(this, projectId);
    const flow = buildFlow(project, data, Random.id());
    await saveProjectChange(this.userId, project, { flows: [...(project.flows || []), flow] });
    return flow.id;
  },

  async updateFlow(projectId, flowId, data) {
    check(projectId, String);
    check(flowId, String);
    check(data, Object);
    const project = await loadEditableProject(this, projectId);
    if (!(project.flows || []).some((f) => f.id === flowId)) {
      throw new Meteor.Error('not-found', 'Flow not found.');
    }
    const flow = buildFlow(project, data, flowId);
    await saveProjectChange(this.userId, project, {
      flows: project.flows.map((f) => (f.id === flowId ? flow : f)),
    });
    return 'success';
  },

  async deleteFlow(projectId, flowId) {
    check(projectId, String);
    check(flowId, String);
    const project = await loadEditableProject(this, projectId);
    await saveProjectChange(this.userId, project, {
      flows: (project.flows || []).filter((f) => f.id !== flowId),
    });
    await Discussions.removeAsync({ projectId, attachedTo: flowId });
    return 'success';
  },

  // ---------------------------------------------------------- contradictions
  async contradictionLevel(projectId, firstNode, secondNode) {
    check(projectId, String);
    check(firstNode, String);
    check(secondNode, String);
    requireLogin(this);
    const project = await Projects.findOneAsync(projectId);
    if (!project) throw new Meteor.Error('not-found', 'Project not found.');
    return contradictionLevel(project, firstNode, secondNode);
  },

  async addContradiction(projectId, data) {
    check(projectId, String);
    check(data, Object);
    const project = await loadEditableProject(this, projectId);
    const contradiction = buildContradiction(project, data, Random.id());
    await saveProjectChange(this.userId, project, {
      contradictions: [...(project.contradictions || []), contradiction],
    });
    return contradiction.id;
  },

  async updateContradiction(projectId, contradictionId, data) {
    check(projectId, String);
    check(contradictionId, String);
    check(data, Object);
    const project = await loadEditableProject(this, projectId);
    if (!(project.contradictions || []).some((c) => c.id === contradictionId)) {
      throw new Meteor.Error('not-found', 'Contradiction not found.');
    }
    const contradiction = buildContradiction(project, data, contradictionId);
    await saveProjectChange(this.userId, project, {
      contradictions: project.contradictions.map((c) => (c.id === contradictionId ? contradiction : c)),
    });
    return 'success';
  },

  async deleteContradiction(projectId, contradictionId) {
    check(projectId, String);
    check(contradictionId, String);
    const project = await loadEditableProject(this, projectId);
    await saveProjectChange(this.userId, project, {
      contradictions: (project.contradictions || []).filter((c) => c.id !== contradictionId),
    });
    await Discussions.removeAsync({ projectId, attachedTo: contradictionId });
    return 'success';
  },

  // ------------------------------------------------------------- discussions
  // Any logged-in user can comment on any element of any project
  async addComment(projectId, elementId, elementType, elementDescription, body) {
    check(projectId, String);
    check(elementId, String);
    check(elementType, String);
    check(elementDescription, String);
    check(body, String);
    requireLogin(this);
    const text = body.trim();
    if (!text) throw new Meteor.Error('validation-error', 'The comment is empty.');
    if (text.length > 2000) throw new Meteor.Error('validation-error', 'The comment is too long.');

    const project = await Projects.findOneAsync(projectId, { fields: { _id: 1 } });
    if (!project) throw new Meteor.Error('not-found', 'Project not found.');
    const user = await getUser(this.userId);
    const now = new Date();
    const roomId = `${projectId}-${elementId}`;
    const comment = {
      commentId: Random.id(),
      body: text,
      createdBy: user.username,
      createdByID: this.userId,
      createdAt: now,
    };

    const existing = await Discussions.findOneAsync({ roomId });
    if (existing) {
      await Discussions.updateAsync(existing._id, {
        $push: { comments: comment },
        $inc: { numberOfComments: 1 },
      });
    } else {
      await Discussions.insertAsync({
        projectId,
        roomId,
        attachedTo: elementId,
        attachedToDescription: elementDescription,
        icon: elementType,
        comments: [comment],
        numberOfComments: 1,
      });
    }
    await CommentStats.insertAsync({ projectId, value: 1, date: now });
    await resampleStats(projectId);
    return comment.commentId;
  },

  async deleteComment(roomId, commentId) {
    check(roomId, String);
    check(commentId, String);
    requireLogin(this);
    const discussion = await Discussions.findOneAsync({ roomId });
    if (!discussion) throw new Meteor.Error('not-found', 'Discussion not found.');
    const comment = discussion.comments.find((c) => c.commentId === commentId);
    if (!comment) throw new Meteor.Error('not-found', 'Comment not found.');
    if (comment.createdByID !== this.userId && !(await isAdmin(this.userId))) {
      throw new Meteor.Error('not-authorized', 'You can only delete your own comments.');
    }
    await Discussions.updateAsync(discussion._id, {
      $pull: { comments: { commentId } },
      $inc: { numberOfComments: -1 },
    });
    return 'success';
  },

  // ------------------------------------------------------------ invited users
  async updateInvitedUsersToProject(projectId, usernames) {
    check(projectId, String);
    check(usernames, [String]);
    requireLogin(this);
    const project = await Projects.findOneAsync(projectId);
    if (!project) throw new Meteor.Error('not-found', 'Project not found.');
    if (project.createdByID !== this.userId && !(await isAdmin(this.userId))) {
      throw new Meteor.Error('not-authorized', 'Only the owner can invite users.');
    }
    const users = [];
    for (const name of new Set(usernames.map((u) => u.trim().toLowerCase()).filter(Boolean))) {
      const found = await Meteor.users.findOneAsync({ username: name }, { fields: { _id: 1 } });
      if (!found) throw new Meteor.Error('not-found', `The user "${name}" does not exist.`);
      users.push({ username: name, userId: found._id });
    }
    await InvitedUsersToProjects.upsertAsync(
      { projectId },
      { $set: { projectId, text: users.map((u) => u.username).join(','), users } },
    );
    return 'success';
  },

  // ------------------------------------------------------------------- users
  async updateProfile({ firstName, lastName, bio }) {
    requireLogin(this);
    check(firstName, String);
    check(lastName, String);
    check(bio, String);
    await Meteor.users.updateAsync(this.userId, {
      $set: {
        'profile.firstName': firstName.slice(0, 100),
        'profile.lastName': lastName.slice(0, 100),
        'profile.bio': bio.slice(0, 1000),
      },
    });
    return 'success';
  },

  async setAdmin(userId, makeAdmin) {
    check(userId, String);
    check(makeAdmin, Boolean);
    await requireAdmin(this);
    if (userId === this.userId) {
      throw new Meteor.Error('invalid', 'You cannot change your own administrator role.');
    }
    if (makeAdmin) {
      await Roles.addUsersToRolesAsync(userId, ['admin']);
    } else {
      await Roles.removeUsersFromRolesAsync(userId, ['admin']);
    }
    return 'success';
  },

  async deleteUser(userId) {
    check(userId, String);
    await requireAdmin(this);
    if (userId === this.userId) {
      throw new Meteor.Error('invalid', 'You cannot delete your own account.');
    }
    await Meteor.users.removeAsync(userId);
    return 'success';
  },

  async updateSettings(GoogleMapsAPIkey, TOS, privacy) {
    check(GoogleMapsAPIkey, String);
    check(TOS, String);
    check(privacy, String);
    await requireAdmin(this);
    const existing = await Settings.findOneAsync();
    const data = { GoogleMapsAPIkey, TOS, privacy };
    if (existing) await Settings.updateAsync(existing._id, { $set: data });
    else await Settings.insertAsync(data);
    return 'success';
  },
});

// ---- builders -------------------------------------------------------------

function buildFlow(project, data, id) {
  const activityIds = allActivities(project).map((a) => a.id);
  const flow = {
    id,
    title: str(data.title),
    description: str(data.description),
    resource: str(data.resource),
    type: str(data.type),
    weight: Number.isFinite(Number(data.weight)) ? Number(data.weight) : 0,
    firstNode: str(data.firstNode),
    secondNode: str(data.secondNode),
  };
  if (!activityIds.includes(flow.firstNode) || !activityIds.includes(flow.secondNode)) {
    throw new Meteor.Error('invalid-node', 'A flow must connect two existing activities.');
  }
  validate(FlowSchema, flow);
  return flow;
}

function buildContradiction(project, data, id) {
  const contradiction = {
    id,
    title: str(data.title),
    description: str(data.description),
    firstNode: str(data.firstNode),
    secondNode: str(data.secondNode),
  };
  contradiction.level = contradictionLevel(project, contradiction.firstNode, contradiction.secondNode);
  validate(ContradictionSchema, contradiction);
  return contradiction;
}
