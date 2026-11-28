import React from 'react';
import { Link } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';

export default function HomePage() {
  const user = useTracker(() => Meteor.user(), []);
  return (
    <div>
      <div className="p-5 mb-4 bg-light rounded-3 text-center">
        <img src="/logo/OMD_logo_large.svg" alt="OpenMetaDesign" style={{ maxWidth: 360, width: '100%' }} className="mb-4" />
        <p className="fs-4">Design, visualize and discuss collaborative design processes.</p>
        {user
          ? <Link className="btn btn-default btn-lg" to="/projects">Go to the projects</Link>
          : <Link className="btn btn-default btn-lg" to="/login">Login / Register</Link>}
      </div>
      <div className="row text-center">
        <div className="col-md-4"><h4>Activities</h4><p>Describe the activities of a process through the seven elements of activity theory, and how much the community participates in each one.</p></div>
        <div className="col-md-4"><h4>Flows</h4><p>Connect activities with the flows of information, money and materials between them.</p></div>
        <div className="col-md-4"><h4>Contradictions</h4><p>Find and discuss the contradictions between the elements of your activities.</p></div>
      </div>
    </div>
  );
}
