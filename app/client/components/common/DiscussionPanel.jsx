import React, { useState } from 'react';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { Discussions } from '../../../lib/collections/index.js';
import { formatDate, errorText } from './helpers.js';

// Comments attached to an activity, a flow or a contradiction
export default function DiscussionPanel({ projectId, elementId, elementType, elementDescription }) {
  const roomId = `${projectId}-${elementId}`;
  const { discussion, userId, isAdmin } = useTracker(() => ({
    discussion: Discussions.findOne({ roomId }),
    userId: Meteor.userId(),
    isAdmin: !!Meteor.userId() && Roles.userIsInRole(Meteor.userId(), 'admin'),
  }), [roomId]);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await Meteor.callAsync('addComment', projectId, elementId, elementType, elementDescription, body);
      setBody('');
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };

  const remove = async (commentId) => {
    try {
      await Meteor.callAsync('deleteComment', roomId, commentId);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const comments = discussion ? discussion.comments : [];
  return (
    <div className="discussion-panel">
      {comments.length === 0 && <p className="text-muted">No comments yet. Start the discussion!</p>}
      {comments.map((c) => (
        <div key={c.commentId} className="card mb-2">
          <div className="card-body py-2">
            <div className="small text-muted">
              <strong>@{c.createdBy}</strong> · {formatDate(c.createdAt)}
              {(c.createdByID === userId || isAdmin) && (
                <button type="button" className="btn btn-link btn-sm text-danger float-end p-0" onClick={() => remove(c.commentId)}>
                  delete
                </button>
              )}
            </div>
            <div style={{ whiteSpace: 'pre-wrap' }}>{c.body}</div>
          </div>
        </div>
      ))}
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form onSubmit={send}>
        <textarea className="form-control mb-2" rows={3} placeholder="Write a comment..." value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} />
        <button className="btn btn-default" type="submit" disabled={busy || !body.trim()}>
          <i className="fa-solid fa-comment orange-button" /> Comment
        </button>
      </form>
    </div>
  );
}
