import React from 'react';

export function AboutPage() {
  return (
    <div>
      <h1 className="project-title">About OpenMetaDesign</h1>
      <p>
        OpenMetaDesign is a tool to design, visualize and discuss collaborative design processes: the activities that
        take place, how much the community participates in them, the flows of resources between them, and the
        contradictions that appear.
      </p>
      <p>It was created by Massimo Menichinelli and it is released under the AGPL-3.0 license.</p>
      <p><a href="https://github.com/openp2pdesign/OpenMetaDesign" target="_blank" rel="noreferrer">Source code on GitHub</a></p>
    </div>
  );
}

export function HelpPage() {
  return (
    <div>
      <h1 className="project-title">Help</h1>
      <h5>Projects</h5>
      <p>Create a project in the Projects page. A project has four processes: customer, front-office, back-office and support activities.</p>
      <h5>Activities</h5>
      <p>An activity has seven elements (subject, object, outcome, tools, rules, roles and community), a level of participation and a time interval.</p>
      <h5>Flows</h5>
      <p>A flow is a resource that goes from one activity to another: information, money or materials.</p>
      <h5>Contradictions</h5>
      <p>A contradiction is a tension between two activity elements. Its level (primary to quaternary) is computed from the two elements you choose.</p>
      <h5>The visualization</h5>
      <p>Drag to pan, Ctrl or Cmd + mouse wheel to zoom. Click an activity, a flow or a contradiction to open it.</p>
    </div>
  );
}
