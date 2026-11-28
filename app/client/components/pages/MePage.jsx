import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { Projects } from '../../../lib/collections/index.js';
import { errorText } from '../common/helpers.js';

export default function MePage() {
  const { user, projects } = useTracker(() => {
    Meteor.subscribe('projectsList');
    const uid = Meteor.userId();
    return {
      user: Meteor.user(),
      projects: Projects.find({ createdByID: uid }, { sort: { lastUpdatedAt: -1 } }).fetch(),
    };
  }, []);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [bio, setBio] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user && user.profile) {
      setFirstName(user.profile.firstName || '');
      setLastName(user.profile.lastName || '');
      setBio(user.profile.bio || '');
    }
  }, [user && user._id]);

  if (!user) return null;

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await Meteor.callAsync('updateProfile', { firstName, lastName, bio });
      setMessage('Profile saved.');
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div className="row">
      <div className="col-md-5">
        <h1 className="project-title">@{user.username}</h1>
        <p className="text-muted">{user.emails && user.emails[0] && user.emails[0].address}</p>
        <form onSubmit={save}>
          {error && <div className="alert alert-danger">{error}</div>}
          {message && <div className="alert alert-success">{message}</div>}
          <div className="mb-3"><label className="form-label">First name</label><input className="form-control" value={firstName} onChange={(e) => setFirstName(e.target.value)} required /></div>
          <div className="mb-3"><label className="form-label">Last name</label><input className="form-control" value={lastName} onChange={(e) => setLastName(e.target.value)} required /></div>
          <div className="mb-3"><label className="form-label">Bio</label><textarea className="form-control" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} /></div>
          <button className="btn btn-default" type="submit"><i className="fa-solid fa-floppy-disk orange-button" /> Save</button>
        </form>
      </div>
      <div className="col-md-7">
        <h4>My projects</h4>
        {projects.length === 0 ? <p className="text-muted">You have not created any project yet.</p> : (
          <ul className="list-group">
            {projects.map((p) => (
              <li key={p._id} className="list-group-item"><Link to={`/projects/${p._id}`}>{p.title}</Link></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
