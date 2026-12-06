// The edit statistics of a project: one line per topic (edits, comments)
// over time, drawn with ECharts (only the modules it needs).
import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import {
    GridComponent,
    TooltipComponent,
    LegendComponent
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import moment from 'moment';

// Load Projects and Projects Stats
import { Projects } from '../../../../lib/collections/projects.js';
import { ProjectStats } from '../../../../lib/collections/projectstats.js';

echarts.use([
    LineChart,
    GridComponent,
    TooltipComponent,
    LegendComponent,
    CanvasRenderer
]);

const dateFormat = 'DD-MM-YYYY HH:mm';

// A Bootstrap CSS variable (such as --bs-primary), or the fallback if it is
// not set
const cssVar = function(name, fallback) {
    const value = getComputedStyle(document.documentElement)
        .getPropertyValue(name).trim();
    return value || fallback;
};

// The chart's colours and font, read from the page when the chart is created
const chartTheme = function(element) {
    return {
        // One colour per topic, in the order of dataByTopic
        lines: [
            cssVar('--bs-primary', '#0d6efd'),
            cssVar('--bs-success', '#198754'),
            cssVar('--bs-warning', '#ffc107'),
            cssVar('--bs-danger', '#dc3545')
        ],
        text: cssVar('--bs-secondary-color', '#6c757d'),
        axis: cssVar('--bs-border-color', '#dee2e6'),
        background: cssVar('--bs-body-bg', '#fff'),
        font: getComputedStyle(element).fontFamily
    };
};

// The ECharts series of a ProjectStats document (none without one)
const statsSeries = function(stats) {
    if (!stats || !stats.dataByTopic) {
        return [];
    }
    return stats.dataByTopic.map(function(topic) {
        return {
            type: 'line',
            name: topic.topicName,
            smooth: true,
            showSymbol: false,
            data: (topic.dates || []).map(function(point) {
                return [new Date(point.date).getTime(), point.value];
            })
        };
    });
};

// The options that do not depend on the data
const baseOptions = function(theme) {
    return {
        color: theme.lines,
        textStyle: {
            fontFamily: theme.font
        },
        grid: {
            left: 40,
            right: 40,
            top: 40,
            bottom: 40,
            containLabel: true
        },
        legend: {
            top: 0,
            textStyle: {
                color: theme.text
            }
        },
        tooltip: {
            trigger: 'axis',
            backgroundColor: theme.background,
            borderColor: theme.axis,
            textStyle: {
                color: cssVar('--bs-body-color', '#212529')
            },
            formatter: function(params) {
                if (!params.length) {
                    return '';
                }
                const lines = params.map(function(param) {
                    return param.marker +
                        echarts.format.encodeHTML(param.seriesName) +
                        ': <strong>' + param.value[1] + '</strong>';
                });
                return moment(params[0].value[0]).format(dateFormat) +
                    '<br>' + lines.join('<br>');
            }
        },
        xAxis: {
            type: 'time',
            splitNumber: 3,
            axisLine: {
                lineStyle: {
                    color: theme.axis
                }
            },
            axisLabel: {
                color: theme.text,
                hideOverlap: true,
                formatter: function(value) {
                    return moment(value).format(dateFormat);
                }
            },
            splitLine: {
                show: true,
                lineStyle: {
                    color: theme.axis,
                    type: 'dashed'
                }
            }
        },
        yAxis: {
            type: 'value',
            minInterval: 1,
            axisLabel: {
                color: theme.text
            },
            splitLine: {
                lineStyle: {
                    color: theme.axis,
                    type: 'dashed'
                }
            }
        },
        series: []
    };
};

/*****************************************************************************/
/* ProjectActivityViz: Event Handlers */
/*****************************************************************************/
Template.ProjectActivityViz.events({});

/*****************************************************************************/
/* ProjectActivityViz: Helpers */
/*****************************************************************************/
Template.ProjectActivityViz.helpers({});

/*****************************************************************************/
/* ProjectActivityViz: Lifecycle Hooks */
/*****************************************************************************/
Template.ProjectActivityViz.onCreated(function() {
    Meteor.subscribe('projects');
    Meteor.subscribe('projectstats');
    // Get project ID
    thisProjectID = this.data._id;
});

Template.ProjectActivityViz.onRendered(function() {
    const instance = this;
    const container = instance.find('#js-chart-container');

    // The chart's height is half its width
    let width = 0;
    const fitChart = function() {
        const newWidth = container.clientWidth;
        if (newWidth === width) {
            return;
        }
        width = newWidth;
        container.style.height = Math.round(width / 2) + 'px';
        if (instance.chart) {
            instance.chart.resize();
        }
    };
    fitChart();

    instance.chart = echarts.init(container);
    instance.chart.setOption(baseOptions(chartTheme(container)));

    // Follow the width of the column (window resize, sidebar...)
    instance.resizeObserver = new ResizeObserver(fitChart);
    instance.resizeObserver.observe(container);

    // Redraw the lines when the project's stats change
    instance.autorun(function() {
        const projectId = Template.currentData()._id;
        const stats = ProjectStats.findOne({
            'projectId': projectId
        });
        instance.chart.setOption({
            series: statsSeries(stats)
        }, {
            replaceMerge: ['series']
        });
    });
});

Template.ProjectActivityViz.onDestroyed(function() {
    if (this.resizeObserver) {
        this.resizeObserver.disconnect();
    }
    if (this.chart) {
        this.chart.dispose();
    }
});
