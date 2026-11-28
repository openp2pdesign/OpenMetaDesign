import React, { useState } from 'react';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import Modal from '../common/Modal.jsx';
import { InvitedUsersToProjects } from '../../../lib/collections/index.js';
import { errorText } from '../common/helpers.js';

export default function InviteModal({ project, onClose }) {
  const invited = useTracker(() => InvitedUsersToProjects.findOne({ projectId: project._id }), [project._id]);
  const [text, setText] = useState(invited ? invited.users.map((u) => u.username).join(', ') : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await Meteor.callAsync('updateInvitedUsersToProject', project._id, text.split(/[,\s]+/).filter(Boolean));
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal title="Invite users to this project" onClose={onClose}>
      <form onSubmit={submit}>
        <p className="text-muted">Invited users can edit the project. Write their usernames, separated by commas.</p>
        {error && <div className="alert alert-danger">{error}</div>}
        <input className="form-control mb-3" value={text} onChange={(e) => setText(e.target.value)} placeholder="username1, username2" />
        <button className="btn btn-default" type="submit" disabled={busy}>
          <i className="fa-solid fa-floppy-disk orange-button" /> Save
        </button>
      </form>
    </Modal>
  );
}
