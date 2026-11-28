import React, { useEffect, useState } from 'react';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { Settings } from '../../../lib/collections/index.js';
import { errorText } from '../common/helpers.js';

export default function AdminPage() {
  const { users, adminIds, settings, me } = useTracker(() => {
    Meteor.subscribe('allUsersAdmin');
    Meteor.subscribe('allRoleAssignments');
    Meteor.subscribe('settings');
    const all = Meteor.users.find({}, { sort: { createdAt: 1 } }).fetch();
    return {
      users: all,
      adminIds: all.filter((u) => Roles.userIsInRole(u._id, 'admin')).map((u) => u._id),
      settings: Settings.findOne(),
      me: Meteor.userId(),
    };
  }, []);

  const [key, setKey] = useState('');
  const [tos, setTos] = useState('');
  const [privacy, setPrivacy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (settings) {
      setKey(settings.GoogleMapsAPIkey || '');
      setTos(settings.TOS || '');
      setPrivacy(settings.privacy || '');
    }
  }, [settings && settings._id]);

  const run = async (method, ...args) => {
    setError('');
    setMessage('');
    try {
      await Meteor.callAsync(method, ...args);
      setMessage('Done.');
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div>
      <h1 className="project-title">Administration</h1>
      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <h4>Users ({users.length})</h4>
      <div className="table-responsive mb-4">
        <table className="table">
          <thead><tr><th>Username</th><th>Name</th><th>Email</th><th>Role</th><th /></tr></thead>
          <tbody>
            {users.map((u) => {
              const admin = adminIds.includes(u._id);
              return (
                <tr key={u._id}>
                  <td>@{u.username}</td>
                  <td>{u.profile && `${u.profile.firstName} ${u.profile.lastName}`}</td>
                  <td>{u.emails && u.emails[0] && u.emails[0].address}</td>
                  <td>{admin ? <span className="badge bg-warning text-dark">admin</span> : 'user'}</td>
                  <td>
                    {u._id !== me && (
                      <>
                        <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => run('setAdmin', u._id, !admin)}>
                          {admin ? 'Remove admin' : 'Make admin'}
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => { if (window.confirm(`Delete the user @${u.username}?`)) run('deleteUser', u._id); }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h4>Settings</h4>
      <form onSubmit={(e) => { e.preventDefault(); run('updateSettings', key, tos, privacy); }}>
        <div className="mb-3"><label className="form-label">Google Maps API key</label><input className="form-control" value={key} onChange={(e) => setKey(e.target.value)} /></div>
        <div className="mb-3"><label className="form-label">Terms of Service (HTML)</label><textarea className="form-control" rows={6} value={tos} onChange={(e) => setTos(e.target.value)} /></div>
        <div className="mb-3"><label className="form-label">Privacy Policy (HTML)</label><textarea className="form-control" rows={6} value={privacy} onChange={(e) => setPrivacy(e.target.value)} /></div>
        <button className="btn btn-default" type="submit"><i className="fa-solid fa-floppy-disk orange-button" /> Save settings</button>
      </form>
    </div>
  );
}
