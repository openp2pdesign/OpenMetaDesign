// Read-only report, for before deploying the permission checks (branch
// fix/permissions): projects edited by someone who will no longer be able to
// edit them, i.e. a user in project.users[] (who edited it) who is neither
// its owner (createdByID) nor invited to it (invited_users_to_projects).
// The owner (or an admin) can invite them before deploying.
//
// Until fix/permissions, createdBy and createdByID were overwritten by every
// update: they hold whoever edited the project last, not who created it.
// So the report also shows users[0], the first user who edited the project
// (usually its creator), when it differs from createdByID.
//
// It only reads. Run it with mongosh, for example in the mongo container:
//   docker compose exec -T mongo mongosh "mongodb://USER:PASSWORD@localhost:27017/DBNAME" \
//     --quiet --eval "$(cat app/scripts/report-project-access.js)"

// (mongosh: find's second argument is the projection itself)
const projects = db.getCollection('projects').find({}, {
    title: 1, createdBy: 1, createdByID: 1, users: 1, createdAt: 1
}).sort({ createdAt: 1 }).toArray();

const invitedByProject = new Map();
db.getCollection('invited_users_to_projects').find({}, {
    projectId: 1, users: 1
}).forEach(function(doc) {
    invitedByProject.set(doc.projectId, doc.users || []);
});

const name = function(user) {
    return (user.username || '?') + ' (' + user.id + ')';
};

let reported = 0;
let ownerDiffers = 0;
projects.forEach(function(project) {
    const editors = project.users || [];
    const invited = invitedByProject.get(project._id) || [];
    const invitedIds = new Set(invited.map(function(user) { return user.userId; }));
    const outsiders = editors.filter(function(user) {
        return user.id !== project.createdByID && !invitedIds.has(user.id);
    });
    const firstEditor = editors[0];
    const firstEditorDiffers = firstEditor && firstEditor.id !== project.createdByID;
    if (firstEditorDiffers) {
        ownerDiffers++;
    }
    if (!outsiders.length) {
        return;
    }
    reported++;
    print('');
    print('Project ' + project._id + ': ' + JSON.stringify(project.title));
    print('  owner (createdByID): ' + (project.createdBy || '?') + ' (' + project.createdByID + ')');
    if (firstEditorDiffers) {
        print('  first editor (users[0], probably the creator): ' + name(firstEditor));
    }
    print('  invited: ' + (invited.length ? invited.map(function(user) {
        return user.username + ' (' + user.userId + ')';
    }).join(', ') : 'nobody'));
    print('  edited it, but will not be able to edit it: ' + outsiders.map(name).join(', '));
});

print('');
print(projects.length + ' projects; ' + reported + ' with users who edited them but are neither the owner nor invited; ' +
    ownerDiffers + ' whose first editor is not createdByID.');
