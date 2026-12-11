// Load Pnotify
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
PNotify.prototype.options.styling = "bootstrap3";
PNotify.prototype.options.styling = "fontawesome";
// jquery
import { $ } from 'meteor/jquery';
// Load Projects and Settings
import { Projects } from '/imports/platform/api.js';
import { Settings } from '/imports/platform/api.js';
import { Activities } from '/imports/product/both.js';
import { Flows } from '/imports/product/both.js';
import { formSession } from '/imports/platform/api.js';
import { projectItem, lastEditor, savedOrSaid } from '../item_forms.js';

// Shared by this file's functions (they were implicit globals, which
// Meteor 3's strict-mode modules don't allow).
let flowData;

/*****************************************************************************/
/* FlowEdit: Event Handlers */
/*****************************************************************************/
Template.OmdFlowEdit.events({
    // Edit the flow
    'click #edit-save-flow-button': function(event, template) {
        event.preventDefault();
        // An existing flow: the form helper saves the changed fields, each
        // with the value it started from (platform 0.4)
        if (thisMode == "edit") {
            template.form.save().then(function(result) {
                savedOrSaid(result, { saved: 'Flow successfully updated.', icon: 'fa fa-random' });
            }).catch(function(error) {
                savedOrSaid({ status: 'error' }, { failed: 'There was an error in updating the flow', icon: 'fa fa-random' });
            });
            return;
        }
        // Get the data from the form
        var newTitle = $('#new-flow-title').val();
        var newDescription = $('#new-flow-description').val();
        var newResource = $('#new-flow-resource').val();
        var newType = $('#new-flow-type').val();
        var newWeight = parseInt($('#new-flow-weight').val());
        var newFirstNode = $('#new-flow-first-node option:selected').data('option');
        var newSecondNode = $('#new-flow-second-node option:selected').data('option');
        // Format data from the form as an object
        flowData = {
            "title": newTitle,
            "description": newDescription,
            "resource": newResource,
            "type": newType,
            "weight": newWeight,
            "firstNode": newFirstNode,
            "secondNode": newSecondNode
        }
        // Add a new flow
        if (thisMode == "add") {
            // Save the flow
            // Validate and save new data
            Meteor.call('addFlow', thisProjectID, flowData, function(error, result) {
                if (error) {
                    var errorNotice = new PNotify({
                        type: 'error',
                        title: 'Error',
                        text: 'There was an error in adding the flow',
                        icon: 'fa fa-random',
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
                    // Add notification
                    var successNotice = new PNotify({
                        type: 'success',
                        title: 'Success',
                        text: 'Flow successfully added.',
                        icon: 'fa fa-random',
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
    },
    });

/*****************************************************************************/
/* FlowEdit: Helpers */
/*****************************************************************************/
Template.OmdFlowEdit.helpers({
    data: function() {
        // The values of the form's opening (a copy: the form helper follows
        // the changes, the template must not)
        const instance = Template.instance();
        if (instance.flowCopy) return instance.flowCopy;
        var thisFlow = {}
        if (thisMode === "edit") {
            // Get the flow data
            var thisFlow = Flows.findOne({
                '_id': this.flowId
            });
            // If there is data... then return it
            if (thisFlow) {
                // Add the data for the nodes
                thisFlow.flowData.firstNodeData = Activities.findOne({
                    '_id': thisFlow.flowData.firstNode
                });
                thisFlow.flowData.secondNodeData = Activities.findOne({
                    '_id': thisFlow.flowData.secondNode
                });
            }
        } else if (thisMode === "add") {
            thisFlow.flowData = {
                "title": "Title of the flow...",
                "type": "information or digital resources",
                "description": "Description of the flow...",
                "resource": "The resource flowing...",
                "weight": 0,
            }
        }
        // Return the data (kept once it is there)
        if (thisFlow && thisFlow.flowData) instance.flowCopy = thisFlow.flowData;
        return thisFlow && thisFlow.flowData;
    },
    activities: function() {
        // Return only the activities in the current project
        return Activities.find({
            'projectId': thisProjectID
        }).fetch();
    },
});


/*****************************************************************************/
/* FlowEdit: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdFlowEdit.onCreated(function () {
    Meteor.subscribe('projects');
    Meteor.subscribe('activities');
    Meteor.subscribe('flows');
    // Load variables
    thisProjectID = this.data.projectId
    thisFlowID = this.data.flowId;
    thisMode = this.data.mode;
});

Template.OmdFlowEdit.onRendered(function () {
    const instance = this;
    // Icons for select2 options
    function optionFormatIcon(icon) {
        var originalOption = icon.element;
        return '<i class="' + $(originalOption).data('icon') + '"></i> ' + icon.text;
    }
    // Enable select2
    $('.select2-dropdown').select2({
        dropdownAutoWidth: true,
        width: '100%',
        templateSelection: optionFormatIcon,
        templateResult: optionFormatIcon,
        allowHtml: true,
        escapeMarkup: function(m) {
            return m;
        }
    });
    // An existing flow: the form rules (platform 0.4, formSession): the
    // values copied when the form opens, followed live, the others' markers
    if (this.data.mode === "edit") {
        const projectId = this.data.projectId;
        const flowId = this.data.flowId;
        this.form = formSession(this, {
            projectId: projectId,
            kind: 'flows',
            itemId: flowId,
            read: () => projectItem(projectId, 'flows', flowId),
            root: () => instance.find('.flow-edit'),
            changedBy: () => lastEditor(projectId)
        });
    }
});

Template.OmdFlowEdit.onDestroyed(function () {
});
