// Load Pnotify
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
PNotify.prototype.options.styling = "bootstrap3";
PNotify.prototype.options.styling = "fontawesome";
// jquery
import { $ } from 'meteor/jquery';
// Random id
import {  Random } from 'meteor/random';
// Date and time pickers
import { inlineDateTimePicker, pickedDate, dateTimeWidget, formSession } from '/imports/platform/api.js';
import { projectItem, lastEditor, savedOrSaid, combineResults } from '../item_forms.js';
// Load Projects and Settings
import { Projects } from '/imports/platform/api.js';
import { Settings } from '/imports/platform/api.js';
import { shown } from '../shown_activity.js';

/*****************************************************************************/
/* ActivityEdit: Event Handlers */
/*****************************************************************************/
Template.OmdActivityEdit.events({
    'click #save-activity-button': function(event, template) {
        event.preventDefault();
        // An existing activity: the form helper saves the changed fields,
        // each with the value it started from (platform 0.4)
        if (this.mode == "edit") {
            template.form.save().then(function(result) {
                if (savedOrSaid(result, { saved: 'Activity successfully edited.', icon: 'icomoon-activity' })) {
                    Modal.hide();
                }
            }).catch(function(error) {
                savedOrSaid({ status: 'error' }, { failed: 'There was an error in editing the activity', icon: 'icomoon-activity' });
                console.log(error);
            });
            return;
        }
        // Load data from the form
        var thisProcessTitle = $('#new-process-title').val();
        var thisProcessId = _.find(shown.project.processes, function(item) {
            return item.title == thisProcessTitle;
        });
        thisProcessId = thisProcessId.id;
        var thisActivityId = $('#activity-id').data('id');
        var thisActivityNumber = $('#activity-number').data('id');
        var newTitle = $('#new-title').val();
        var newDescription = $('#new-description').val();
        var newSubject = $('#new-subject').val();
        var newSubjectId = $('#new-subject').data('id');
        var newObject = $('#new-object').val();
        var newObjectId = $('#new-object').data('id');
        var newOutcome = $('#new-outcome').val();
        var newOutcomeId = $('#new-outcome').data('id');
        var newTools = $('#new-tools').val();
        var newToolsId = $('#new-tools').data('id');
        var newRoles = $('#new-roles').val();
        var newRolesId = $('#new-roles').data('id');
        var newRules = $('#new-rules').val();
        var newRulesId = $('#new-rules').data('id');
        var newCommunity = $('#new-community').val();
        var newCommunityId = $('#new-community').data('id');
        var newParticipation = $('#new-participation').val();
        var newTimeStart = pickedDate(Template.instance().startPicker);
        var newTimeEnd = pickedDate(Template.instance().endPicker);
        // Format data from the form as an object
        const activityData = {
            "processId": thisProcessId,
            "processTitle": thisProcessTitle,
            "title": newTitle,
            "description": newDescription,
            "id": thisActivityId,
            "number": thisActivityNumber,
            "subject": {
                "title": "subject",
                "description": newSubject,
                "id": newSubjectId
            },
            "object": {
                "title": "object",
                "description": newObject,
                "id": newObjectId
            },
            "outcome": {
                "title": "outcome",
                "description": newOutcome,
                "id": newOutcomeId
            },
            "tools": {
                "title": "tools",
                "description": newTools,
                "id": newToolsId
            },
            "rules": {
                "title": "rules",
                "description": newRules,
                "id": newRulesId
            },
            "roles": {
                "title": "roles",
                "description": newRoles,
                "id": newRolesId
            },
            "community": {
                "title": "community",
                "description": newCommunity,
                "id": newCommunityId
            },
            "time": {
                "start": newTimeStart,
                "end": newTimeEnd
            },
            "participation": newParticipation
        }

        // Add a new activity
        if (this.mode == "add") {
            // Validate and save new data
            Meteor.call('addActivity', this.project._id, thisProcessId, activityData, function(error, result) {
                if (error) {
                    var errorNotice = new PNotify({
                        type: 'error',
                        title: 'Error',
                        text: 'There was an error in adding the activity',
                        icon: 'icomoon-activity',
                        addclass: 'pnotify stack-topright',
                        animate: {
                            animate: true,
                            in_class: 'slideInDown',
                            out_class: 'slideOutUp'
                        },
                        buttons: {
                            closer: true,
                            sticker: false
                        }
                    });
                    errorNotice.get().click(function() {
                        errorNotice.remove();
                    });
                } else {
                    // Close the modal, since there is no activity any longer
                    Modal.hide('OmdFlow');
                    // Notification
                    var successNotice = new PNotify({
                        type: 'success',
                        title: 'Success',
                        text: 'Activity successfully added.',
                        icon: 'icomoon-activity',
                        addclass: 'pnotify stack-topright',
                        animate: {
                            animate: true,
                            in_class: 'slideInDown',
                            out_class: 'slideOutUp'
                        },
                        buttons: {
                            closer: true,
                            sticker: false
                        }
                    });
                    successNotice.get().click(function() {
                        successNotice.remove();
                    });
                }
            });
        }
    }
});

/*****************************************************************************/
/* ActivityEdit: Helpers */
/*****************************************************************************/
Template.OmdActivityEdit.helpers({
    data: function() {
        // Return helper values for the template
        return {
            "project": shown.project,
            "process": shown.process,
            "activity": function() {
                if (this.mode == "edit") {
                    return shown.activity;
                } else {
                    shown.activity = {
                        "processId": shown.process.id,
                        "processTitle": shown.process.title,
                        "title": "A new activity",
                        "description": "Write here a description of the activity.",
                        "number": "",
                        "subject": {
                            "title": "subject",
                            "description": "Who is doing the activity?",
                            "id": Random.id()
                        },
                        "object": {
                            "title": "object",
                            "description": "What is the object of the activity?",
                            "id": Random.id()
                        },
                        "outcome": {
                            "title": "outcome",
                            "description": "What is the outcome of the activity?",
                            "id": Random.id()
                        },
                        "tools": {
                            "title": "tools",
                            "description": "Which are the tools, knowledge and systems used in the activity?",
                            "id": Random.id()
                        },
                        "rules": {
                            "title": "rules",
                            "description": "Which are the rules followed in the activity?",
                            "id": Random.id()
                        },
                        "roles": {
                            "title": "roles",
                            "description": "How is the work in the activity organized into roles?",
                            "id": Random.id()
                        },
                        "community": {
                            "title": "community",
                            "description": "Which is the greater community where the activity takes place?",
                            "id": Random.id()
                        },
                        "time": {
                            "start": new Date(),
                            "end": new Date()
                        },
                        "participation": "Full control"
                    }
                }
                return shown.activity;
            },
            "mode": this.mode
        }
    }
});

/*****************************************************************************/
/* ActivityEdit: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdActivityEdit.onCreated(function() {
    // Access projects
    Meteor.subscribe('projects');
    // Load contents (already loaded in activity.js)
    shown.project = this.data.project;
    shown.process = this.data.process;
    shown.activity = this.data.activity;
});

Template.OmdActivityEdit.onRendered(function() {
    // Date and time pickers for start and end
    this.startPicker = inlineDateTimePicker(this.find('#new-time-start'), shown.activity.time.start);
    this.endPicker = inlineDateTimePicker(this.find('#new-time-end'), shown.activity.time.end);
    // Enable all select2 selects
    $(".select2").select2();
    // Select2 for participation level
    $("#new-participation").select2({
        data: ["No participation",
            "Indirect participation",
            "Consultative participation",
            "Shared control",
            "Full control"
        ],
        allowClear: false,
        dropdownAutoWidth : true
    });
    // Select2 for process
    $("#new-process-title").select2({
        data: ["Customer activities",
            "Front-Office activities",
            "Back-Office activities",
            "Support activities"
        ],
        allowClear: false,
        dropdownAutoWidth : true
    });
    // An existing activity: the form rules (platform 0.4, formSession): the
    // values copied when the form opens, the fields others change followed
    // live (not the ones being edited), the others' "is editing" markers,
    // the changed fields saved with the value they started from. A new
    // process is a move (moveActivity), the other fields an update.
    if (this.data.mode == "edit") {
        const projectId = this.data.project._id;
        const activityId = this.data.activity.id;
        this.form = formSession(this, {
            projectId: projectId,
            kind: 'activities',
            itemId: activityId,
            read: () => projectItem(projectId, 'activities', activityId),
            root: () => this.find('.activity-edit'),
            changedBy: () => lastEditor(projectId),
            widgets: {
                'time.start': dateTimeWidget(this.startPicker, this.find('#new-time-start')),
                'time.end': dateTimeWidget(this.endPicker, this.find('#new-time-end'))
            },
            save: function(changes) {
                const saves = [];
                const fields = Object.assign({}, changes);
                if (fields.processTitle) {
                    saves.push(Meteor.callAsync('moveActivity', projectId, activityId, fields.processTitle));
                    delete fields.processTitle;
                }
                if (Object.keys(fields).length) {
                    saves.push(Meteor.callAsync('updateItem', projectId, 'activities', activityId, fields));
                }
                return Promise.all(saves).then(combineResults);
            }
        });
    }
});

Template.OmdActivityEdit.onDestroyed(function() {});
