// OpenMetaDesign product: the sub-schemas of a project (processes,
// activities and their elements, flows, contradictions, separators) and the
// fields it adds to the platform's ProjectSchema (projectFields, added by
// both.js with ProjectSchema.extend before the platform attaches it).
import { Random } from 'meteor/random';
import SimpleSchema from 'meteor/aldeed:simple-schema';

// Elaborated from https://gist.github.com/openp2pdesign/dba8cdfa0c4293b2d5e93f6a0835a755

// A schema for a location
export const LocationSchema = new SimpleSchema({
    street: {
        type: String,
        max: 100,
        optional: true
    },
    number: {
        type: Number,
        optional: true
    },
    city: {
        type: String,
        max: 100,
        optional: true
    },
    postalcode: {
        type: String,
        max: 50,
        optional: true
    },
    country: {
        type: String,
        max: 50,
        optional: true
    },
    url: {
        type: String,
        regEx: SimpleSchema.RegEx.Url,
        optional: true
    },
    latitude: {
        type: Number,
        optional: true
    },
    longitude: {
        type: Number,
        optional: true
    },
    address: {
        type: String,
        optional: true
    },
    geocodedData: {
        type: Object,
        optional: true,
        blackbox: true
    }
});


// A schema for a time interval
export const TimeIntervalSchema = new SimpleSchema({
    start: {
        type: Date
    },
    end: {
        type: Date
    },
    startLocation: {
        type: LocationSchema,
        optional: true
    },
    endLocation: {
        type: LocationSchema,
        optional: true
    }
});

// A schema for a contradiction
export const ContradictionSchema = new SimpleSchema({
    id: {
        type: String,
        optional: true
    },
    title: {
        type: String,
        max: 100
    },
    description: {
        type: String,
    },
    level: {
        type: String
    },
    firstNode: {
        type: String
    },
    secondNode: {
        type: String
    },
    discussion: {
        type: String,
        optional: true
    }
});

// A schema for a flow
export const FlowSchema = new SimpleSchema({
    id: {
        type: String,
        optional: true
    },
    title: {
        type: String,
        max: 100
    },
    description: {
        type: String,
        optional: true
    },
    resource: {
        type: String
    },
    type: {
        type: String,
        allowedValues: [
            'information or digital resources',
            'financial resources',
            'material resources'
        ]
    },
    weight: {
        type: Number,
        defaultValue: 0
    },
    firstNode: {
        type: String
    },
    secondNode: {
        type: String
    },
    discussion: {
        type: String,
        optional: true
    }
});

// A schema for an activity element
export const ActivityElementSchema = new SimpleSchema({
    id: {
        type: String
    },
    title: {
        type: String
    },
    description: {
        type: String
    }
});

// A schema for an activity
export const ActivitySchema = new SimpleSchema({
    id: {
        type: String
    },
    number: {
        type: Number,
        defaultValue: 1
    },
    processId: {
        type: String
    },
    processTitle: {
        type: String
    },
    title: {
        type: String,
        max: 100,
    },
    description: {
        type: String,
    },
    subject: {
        type: ActivityElementSchema,
    },
    object: {
        type: ActivityElementSchema,
    },
    outcome: {
        type: ActivityElementSchema,
    },
    tools: {
        type: ActivityElementSchema,
    },
    rules: {
        type: ActivityElementSchema,
    },
    roles: {
        type: ActivityElementSchema,
    },
    community: {
        type: ActivityElementSchema,
    },
    time: {
        type: TimeIntervalSchema
    },
    location: {
        type: LocationSchema,
        optional: true
    },
    discussion: {
        type: String,
        optional: true
    },
    participation: {
        type: String,
        allowedValues: ["No participation",
            "Indirect participation",
            "Consultative participation",
            "Shared control",
            "Full control"
        ]
    }
});

// A schema for a process
export const ProcessSchema = new SimpleSchema({
    id: {
        type: String,
        autoValue: function() {
            return Random.id();
        }
    },
    title: {
        type: String,
        max: 100
    },
    activities: {
        type: Array,
        optional: true
    },
    'activities.$': ActivitySchema,
    discussion: {
        type: String,
        optional: true
    }
});

// A schema for the separator lines between the processes
export const SeparatorSchema = new SimpleSchema({
    id: {
        type: String,
        autoValue: function() {
            return Random.id();
        }
    },
    first: {
        type: String
    },
    second: {
        type: String
    },
    text: {
        type: String,
        max: 140
    },
});

// The product's fields of the project document
export const projectFields = {
    designers: {
        type: String
    },
    community: {
        type: String,
        max: 1024
    },
    processes: {
        type: Array,
    },
    'processes.$': ProcessSchema,
    separators: {
        type: Array,
    },
    'separators.$': SeparatorSchema,
    flows: {
        type: Array,
        optional: true
    },
    'flows.$': {
        type: FlowSchema,
    },
    contradictions: {
        type: Array,
        optional: true
    },
    'contradictions.$': {
        type: ContradictionSchema
    },
    activitiesCount: {
        type: Number,
        defaultValue: 0
    },
};
