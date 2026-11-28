import React, { useEffect, useState } from 'react';
import { Meteor } from 'meteor/meteor';
import Modal from '../common/Modal.jsx';
import DiscussionPanel from '../common/DiscussionPanel.jsx';
import { allActivities, errorText } from '../common/helpers.js';
import { ELEMENT_LABELS } from '../../../imports/vizConstants.js';

const SLOTS = ['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community'];

const LEVEL_HELP = {
  primary: 'Primary contradiction: inside one element of an activity.',
  secondary: 'Secondary contradiction: between two elements of the same activity.',
  tertiary: 'Tertiary contradiction: between the objects of two different activities.',
  quaternary: 'Quaternary contradiction: between elements of two different activities.',
};

export default function ContradictionModal({ project, mode, contradictionId, canEdit, onClose }) {
  const activities = allActivities(project);
  const elements = activities.flatMap((a) => SLOTS.map((s) => ({ id: a[s].id, activity: a, slot: s })));
  const existing = mode === 'edit' ? (project.contradictions || []).find((c) => c.id === contradictionId) : null;
  const [tab, setTab] = useState('details');
  const [title, setTitle] = useState(existing ? existing.title : '');
  const [description, setDescription] = useState(existing ? existing.description : '');
  const [firstNode, setFirstNode] = useState(existing ? existing.firstNode : elements[0] ? elements[0].id : '');
  const [secondNode, setSecondNode] = useState(existing ? existing.secondNode : elements[1] ? elements[1].id : elements[0] ? elements[0].id : '');
  const [level, setLevel] = useState(existing ? existing.level : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // The server computes the level of the contradiction from the two elements
  useEffect(() => {
    if (!firstNode || !secondNode) return;
    Meteor.callAsync('contradictionLevel', project._id, firstNode, secondNode)
      .then(setLevel)
      .catch(() => setLevel(''));
  }, [project._id, firstNode, secondNode]);

  if (mode === 'edit' && !existing) {
    return <Modal title="Contradiction" onClose={onClose}><p>This contradiction does not exist anymore.</p></Modal>;
  }

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const data = { title, description, firstNode, secondNode };
    try {
      if (mode === 'edit') await Meteor.callAsync('updateContradiction', project._id, contradictionId, data);
      else await Meteor.callAsync('addContradiction', project._id, data);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await Meteor.callAsync('deleteContradiction', project._id, contradictionId);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const optionLabel = (el) => `#${el.activity.number} ${el.activity.title} · ${ELEMENT_LABELS[el.slot]}: ${el.activity[el.slot].description || '(empty)'}`;

  return (
    <Modal title={mode === 'edit' ? 'Contradiction' : 'Add a contradiction'} onClose={onClose} icon={<i className="fa-solid fa-triangle-exclamation me-2" style={{ color: '#63dfff' }} />}>
      {mode === 'edit' && (
        <ul className="nav nav-tabs mb-3">
          <li className="nav-item"><button type="button" className={`nav-link ${tab === 'details' ? 'active' : ''}`} onClick={() => setTab('details')}>Details</button></li>
          <li className="nav-item"><button type="button" className={`nav-link ${tab === 'discussion' ? 'active' : ''}`} onClick={() => setTab('discussion')}>Discussion</button></li>
          {canEdit && <li className="nav-item"><button type="button" className={`nav-link ${tab === 'delete' ? 'active' : ''}`} onClick={() => setTab('delete')}>Delete</button></li>}
        </ul>
      )}
      {error && <div className="alert alert-danger">{error}</div>}

      {tab === 'details' && elements.length === 0 && (
        <div className="alert alert-info">A contradiction connects two activity elements. Add an activity first.</div>
      )}

      {tab === 'details' && elements.length > 0 && (
        <form onSubmit={submit}>
          <p className="text-muted">A contradiction is a tension between two elements of the activities.</p>
          <fieldset disabled={!canEdit || busy}>
            <div className="mb-3">
              <label className="form-label">Title</label>
              <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
            </div>
            <div className="mb-3">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} required />
            </div>
            <div className="mb-3">
              <label className="form-label">First element</label>
              <select className="form-select" value={firstNode} onChange={(e) => setFirstNode(e.target.value)}>
                {elements.map((el) => <option key={el.id} value={el.id}>{optionLabel(el)}</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label">Second element</label>
              <select className="form-select" value={secondNode} onChange={(e) => setSecondNode(e.target.value)}>
                {elements.map((el) => <option key={el.id} value={el.id}>{optionLabel(el)}</option>)}
              </select>
            </div>
            {level && <div className="alert alert-info py-2">{LEVEL_HELP[level]}</div>}
          </fieldset>
          {canEdit && (
            <button className="btn btn-default" type="submit" disabled={busy}>
              <i className="fa-solid fa-floppy-disk orange-button" /> {mode === 'edit' ? 'Save changes' : 'Add contradiction'}
            </button>
          )}
        </form>
      )}

      {tab === 'discussion' && (
        <DiscussionPanel projectId={project._id} elementId={contradictionId} elementType="contradiction" elementDescription={existing.title} />
      )}

      {tab === 'delete' && (
        <div>
          <p>Do you want to delete the contradiction <strong>{existing.title}</strong>?</p>
          <button className="btn btn-danger" onClick={remove} disabled={busy}>
            <i className="fa-solid fa-trash" /> Delete the contradiction
          </button>
        </div>
      )}
    </Modal>
  );
}
