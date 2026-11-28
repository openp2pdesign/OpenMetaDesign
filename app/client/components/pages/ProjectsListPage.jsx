import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { Projects, InvitedUsersToProjects } from '../../../lib/collections/index.js';
import { formatDate, errorText } from '../common/helpers.js';

export default function ProjectsListPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const { ready, projects, userId, invitedIds } = useTracker(() => {
    const h1 = Meteor.subscribe('projectsList');
    const h2 = Meteor.subscribe('invitedUsersToProjects');
    const uid = Meteor.userId();
    return {
      ready: h1.ready() && h2.ready(),
      projects: Projects.find({}, { sort: { lastUpdatedAt: -1 } }).fetch(),
      userId: uid,
      invitedIds: InvitedUsersToProjects.find({ 'users.userId': uid }).fetch().map((i) => i.projectId),
    };
  }, []);

  const create = async () => {
    setError('');
    try {
      const id = await Meteor.callAsync('createProject');
      navigate(`/projects/${id}`);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const shown = projects
    .filter((p) => (filter === 'mine' ? p.createdByID === userId : filter === 'invited' ? invitedIds.includes(p._id) : true))
    .filter((p) => `${p.title} ${p.description} ${p.createdBy}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap">
        <h1 className="project-title">Projects</h1>
        <button className="btn btn-default" onClick={create}><i className="fa-solid fa-plus orange-button" /> New project</button>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="d-flex mb-3 flex-wrap gap-2">
        <div className="btn-group">
          {[['all', 'All projects'], ['mine', 'My projects'], ['invited', 'Invited to']].map(([key, label]) => (
            <button key={key} className={`btn btn-outline-secondary ${filter === key ? 'active' : ''}`} onClick={() => setFilter(key)}>{label}</button>
          ))}
        </div>
        <input className="form-control w-auto" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {!ready ? <div className="spinner-border" /> : (
        <div className="table-responsive">
          <table className="table table-hover">
            <thead><tr><th>Title</th><th>Description</th><th>Created by</th><th>Activities</th><th>Last update</th></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p._id} className="clickable-row" onClick={() => navigate(`/projects/${p._id}`)}>
                  <td><Link to={`/projects/${p._id}`}>{p.title}</Link></td>
                  <td>{(p.description || '').slice(0, 120)}</td>
                  <td>@{p.createdBy}</td>
                  <td>{p.activitiesCount}</td>
                  <td>{formatDate(p.lastUpdatedAt)}</td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={5} className="text-muted">No projects found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
