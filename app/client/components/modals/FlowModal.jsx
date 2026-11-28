import React, { useState } from 'react';
import { Meteor } from 'meteor/meteor';
import Modal from '../common/Modal.jsx';
import DiscussionPanel from '../common/DiscussionPanel.jsx';
import { allActivities, errorText } from '../common/helpers.js';
import { FLOW_TYPES } from '../../../lib/schemas.js';

export default function FlowModal({ project, mode, flowId, canEdit, onClose }) {
  const activities = allActivities(project);
  const existing = mode === 'edit' ? (project.flows || []).find((f) => f.id === flowId) : null;
  const [tab, setTab] = useState('details');
  const [title, setTitle] = useState(existing ? existing.title : '');
  const [description, setDescription] = useState(existing ? existing.description || '' : '');
  const [resource, setResource] = useState(existing ? existing.resource : '');
  const [type, setType] = useState(existing ? existing.type : FLOW_TYPES[0]);
  const [weight, setWeight] = useState(existing ? existing.weight : 0);
  const [firstNode, setFirstNode] = useState(existing ? existing.firstNode : activities[0] ? activities[0].id : '');
  const [secondNode, setSecondNode] = useState(existing ? existing.secondNode : activities[1] ? activities[1].id : activities[0] ? activities[0].id : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (mode === 'edit' && !existing) {
    return <Modal title="Flow" onClose={onClose}><p>This flow does not exist anymore.</p></Modal>;
  }

  const label = (a) => `#${a.number} ${a.title} (${a.processTitle})`;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const data = { title, description, resource, type, weight: Number(weight), firstNode, secondNode };
    try {
      if (mode === 'edit') await Meteor.callAsync('updateFlow', project._id, flowId, data);
      else await Meteor.callAsync('addFlow', project._id, data);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await Meteor.callAsync('deleteFlow', project._id, flowId);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={mode === 'edit' ? 'Flow' : 'Add a flow'} onClose={onClose} icon={<i className="fa-solid fa-shuffle me-2" style={{ color: '#73f17b' }} />}>
      {mode === 'edit' && (
        <ul className="nav nav-tabs mb-3">
          <li className="nav-item"><button type="button" className={`nav-link ${tab === 'details' ? 'active' : ''}`} onClick={() => setTab('details')}>Details</button></li>
          <li className="nav-item"><button type="button" className={`nav-link ${tab === 'discussion' ? 'active' : ''}`} onClick={() => setTab('discussion')}>Discussion</button></li>
          {canEdit && <li className="nav-item"><button type="button" className={`nav-link ${tab === 'delete' ? 'active' : ''}`} onClick={() => setTab('delete')}>Delete</button></li>}
        </ul>
      )}
      {error && <div className="alert alert-danger">{error}</div>}

      {tab === 'details' && (activities.length < 2 && mode === 'add' ? (
        <div className="alert alert-info">A flow connects two activities. Add at least one activity first (it can also connect an activity to itself).</div>
      ) : null)}

      {tab === 'details' && activities.length >= 1 && (
        <form onSubmit={submit}>
          <p className="text-muted">A flow is a resource that moves from one activity to another.</p>
          <fieldset disabled={!canEdit || busy}>
            <div className="mb-3">
              <label className="form-label">Title</label>
              <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
            </div>
            <div className="mb-3">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Resource</label>
                <input className="form-control" value={resource} onChange={(e) => setResource(e.target.value)} required />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">Type of resource</label>
                <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
                  {FLOW_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label">Weight (amount of the resource)</label>
              <input className="form-control" type="number" min="0" step="any" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </div>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">From the activity</label>
                <select className="form-select" value={firstNode} onChange={(e) => setFirstNode(e.target.value)}>
                  {activities.map((a) => <option key={a.id} value={a.id}>{label(a)}</option>)}
                </select>
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">To the activity</label>
                <select className="form-select" value={secondNode} onChange={(e) => setSecondNode(e.target.value)}>
                  {activities.map((a) => <option key={a.id} value={a.id}>{label(a)}</option>)}
                </select>
              </div>
            </div>
          </fieldset>
          {canEdit && (
            <button className="btn btn-default" type="submit" disabled={busy}>
              <i className="fa-solid fa-floppy-disk orange-button" /> {mode === 'edit' ? 'Save changes' : 'Add flow'}
            </button>
          )}
        </form>
      )}

      {tab === 'discussion' && (
        <DiscussionPanel projectId={project._id} elementId={flowId} elementType="flow" elementDescription={existing.title} />
      )}

      {tab === 'delete' && (
        <div>
          <p>Do you want to delete the flow <strong>{existing.title}</strong>?</p>
          <button className="btn btn-danger" onClick={remove} disabled={busy}>
            <i className="fa-solid fa-trash" /> Delete the flow
          </button>
        </div>
      )}
    </Modal>
  );
}
