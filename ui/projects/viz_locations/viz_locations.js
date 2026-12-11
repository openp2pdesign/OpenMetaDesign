// Import Leaflet
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
// Import collections
import { Projects } from '/imports/platform/api.js';
import { Activities } from '/imports/product/both.js';
import { ActivityElements } from '/imports/product/both.js';
import { Flows } from '/imports/product/both.js';
import { Contradictions } from '/imports/product/both.js';
import { Settings, currentProjectId, redrawFrom } from '/imports/platform/api.js';
import { Random } from 'meteor/random';
/*****************************************************************************/
/* VizLocations: Event Handlers */
/*****************************************************************************/
Template.OmdVizLocations.events({
    'click .activity-button': function(event) {
        event.preventDefault();
        // Check the data embedded in the button
        item = event.currentTarget.outerHTML;
        dataActivityMode = $(item).attr("data-activity-mode");
        dataProcessId = $(item).attr("data-process-id");
        dataActivityId = $(item).attr("data-activity-id");
        if (dataActivityMode == "edit") {
            // Edit button
            Modal.show('OmdActivity', function() {
                return {
                    "project": currentProjectId(),
                    "process": dataProcessId,
                    "activity": dataActivityId,
                    "mode": "edit"
                }
            });
        } else if (dataActivityMode == "add") {
            // Add button
            Modal.show('OmdActivity', function() {
                return {
                    "project": currentProjectId(),
                    "process": dataProcessId,
                    "activity": dataActivityId,
                    "mode": "add"
                }
            });
        }
    },
    'click .activities-without-location': function(event) {
        event.preventDefault();
        var thisActivityId = event.target.getAttribute('data-id');
        var thisActivityData = Activities.findOne({
            '_id': thisActivityId
        });
        Modal.show('OmdActivity', function(event) {
            return {
                "project": currentProjectId(),
                "process": thisActivityData.processId,
                "activity": thisActivityData.activityData.id,
                "mode": "edit"
            }
        });
    },
});

/*****************************************************************************/
/* VizLocations: Helpers */
/*****************************************************************************/
Template.OmdVizLocations.helpers({
    data: function() {
        return Projects.findOne({
            '_id': currentProjectId()
        });
    },
    activitiesWithoutLocation: function() {
        var activitiesWithoutLocation = [];
        var activitiesToMap = Activities.find({
            'projectId': currentProjectId()
        }).fetch();
        for (activity in activitiesToMap) {
            // If the activity hasn't a location
            if (typeof activitiesToMap[activity].activityData.location == "undefined") {
                activitiesWithoutLocation.push(activitiesToMap[activity].activityData);
            }
        }
        return activitiesWithoutLocation;
    },
});

/*****************************************************************************/
/* VizLocations: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdVizLocations.onCreated(function() {
    // Access this specific project
    self.subscription = Meteor.subscribe('projects');
    thisProject = this.data;
});

Template.OmdVizLocations.onRendered(function() {
    var instance = this;
    // Tooltips for the activites in the map tab
    $('.activities-without-location').tooltip({
        trigger: 'hover',
        placement: 'top'
    });
    // Add the Locations map
    var locationsMap = L.map('locationsMap').setView([39.223841, 9.121661], 3);
    instance.locationsMap = locationsMap;
    // Tiles: http://leaflet-extras.github.io/leaflet-providers/preview/#filter=Esri.WorldGrayCanvas
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 16,
        attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    }).addTo(locationsMap);
    var activityIcon = L.icon({
        iconUrl: '/product/map/activityIconShadow.svg',
        iconSize: [38, 95],
        popupAnchor: [0, -7]
    });
    var markersGroup = null;
    // Zoom to the markers; with none (no activity has a location) Leaflet
    // throws "Bounds are not valid", so keep the default view
    var fitMarkers = function() {
        if (markersGroup && markersGroup.getBounds().isValid()) {
            locationsMap.fitBounds(markersGroup.getBounds());
        }
    };
    // Fix the Locations map size when the tab is shown, and zoom to the
    // markers (the handler goes with the page: onDestroyed)
    instance.tabNamespace = 'shown.bs.tab.omdLocations' + Random.id();
    $(document).on(instance.tabNamespace, 'a[data-bs-toggle="tab"]', function(event) {
        var target = $(event.target).attr("href") // activated tab
        if (target === '#view-locations') {
            locationsMap.invalidateSize();
            fitMarkers();
        }
    });
    // REACTIVE VIZ: the markers, redrawn by the platform's redrawFrom
    // (platform 0.4) in this template's autorun (it stops when the page
    // closes: a plain Tracker.autorun went on adding markers to the maps of
    // the pages visited before), only when the activities' places, numbers
    // or titles change. Each draw replaces the markers (before, each change
    // added all of them again: markers piled up); the view (zoom and centre)
    // is fitted to the markers the first time, and kept as the user left it
    // when someone else's edit arrives.
    var projectId = currentProjectId();
    redrawFrom(instance, {
        data: function() {
            return Activities.find({
                'projectId': projectId
            }, {
                fields: {
                    'processId': 1,
                    'activityData.id': 1,
                    'activityData.number': 1,
                    'activityData.title': 1,
                    'activityData.location.latitude': 1,
                    'activityData.location.longitude': 1
                },
                sort: { '_id': 1 }
            }).fetch();
        },
        draw: function(activitiesToMap, context) {
            if (markersGroup) {
                markersGroup.remove();
                markersGroup = null;
            }
            var markersArray = [];
            activitiesToMap.forEach(function(activity) {
                var location = activity.activityData.location;
                // Only the activities that have a place
                if (!location || typeof location.latitude !== "number" || typeof location.longitude !== "number") return;
                var marker = new L.Marker(new L.LatLng(location.latitude, location.longitude), {
                    icon: activityIcon
                });
                marker.activityData = activity.activityData;
                marker.processId = activity.processId;
                // Open the activity's modal
                marker.on('click', function() {
                    var thisActivityId = this.activityData.id;
                    var thisProcessId = this.processId;
                    Modal.show('OmdActivity', function() {
                        return {
                            "project": currentProjectId(),
                            "process": thisProcessId,
                            "activity": thisActivityId,
                            "mode": "edit"
                        }
                    });
                });
                markersArray.push(marker);
            });
            if (markersArray.length > 0) {
                // Add the markers to a group and set the view to contain all markers
                markersGroup = L.featureGroup(markersArray).addTo(locationsMap);
            }
            if (context.first) {
                instance.fitTimer = setTimeout(fitMarkers, 1000);
            }
        },
        keep: function() {
            return { center: locationsMap.getCenter(), zoom: locationsMap.getZoom() };
        },
        restore: function(kept) {
            if (kept) locationsMap.setView(kept.center, kept.zoom, { animate: false });
        }
    });
});

Template.OmdVizLocations.onDestroyed(function() {
    // The tab handler and the map go with the page
    if (this.tabNamespace) $(document).off(this.tabNamespace);
    if (this.fitTimer) clearTimeout(this.fitTimer);
    if (this.locationsMap) this.locationsMap.remove();
});
