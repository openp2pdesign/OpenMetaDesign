import React, { useMemo, useState } from 'react';
import { Meteor } from 'meteor/meteor';
import Modal from '../common/Modal.jsx';
import DiscussionPanel from '../common/DiscussionPanel.jsx';
import { toInputValue, errorText } from '../common/helpers.js';
import { PARTICIPATION_LEVELS } from '../../../lib/schemas.js';
import { ELEMENT_LABELS, ELEMENT_QUESTIONS } from '../../../imports/vizConstants.js';

const SLOTS = ['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community'];

const PARTICIPATION_HELP = {
  'No participation': 'The community is not involved in this activity.',
  'Indirect participation': 'The community is involved indirectly (for example, through data about its behavior).',
  'Consultative participation': 'The community is consulted, but others take the decisions.',
  'Shared control': 'The community and the designers take decisions together.',
  'Full control': 'The community fully controls this activity.',
};

export default function ActivityModal({ project, mode, activityId, processId, canEdit, initialTab, onClose }) {
  const existing = useMemo(() => {
    if (mode !== 'edit') return null;
    for (const p of project.processes) {
      const found = (p.activities || []).find((a) => a.id === activityId);
      if (found) return found;
    }
    return null;
  }, [project, mode, activityId]);

  const now = toInputValue(new Date());
  const [tab, setTab] = useState(initialTab || 'details');
  const [title, setTitle] = useState(existing ? existing.title : '');
  const [description, setDescription] = useState(existing ? existing.description : '');
  const [process, setProcess] = useState(existing ? existing.processId : processId || project.processes[0].id);
  const [participation, setParticipation] = useState(existing ? existing.participation : PARTICIPATION_LEVELS[0]);
  const [start, setStart] = useState(existing ? toInputValue(existing.time.start) : now);
  const [end, setEnd] = useState(existing ? toInputValue(existing.time.end) : now);
  const [elements, setElements] = useState(() => Object.fromEntries(
    SLOTS.map((s) => [s, existing ? existing[s].description : '']),
  ));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Suggestions: what was written in the same element in other activities
  const suggestions = useMemo(() => {
    const result = Object.fromEntries(SLOTS.map((s) => [s, new Set()]));
    project.processes.forEach((p) => (p.activities || []).forEach((a) => {
      SLOTS.forEach((s) => { if (a[s].description) result[s].add(a[s].description); });
    }));
    return result;
  }, [project]);

  if (mode === 'edit' && !existing) {
    return <Modal title="Activity" onClose={onClose}><p>This activity does not exist anymore.</p></Modal>;
  }

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const data = {
      title,
      description,
      participation,
      processId: process,
      time: { start: new Date(start), end: new Date(end) },
    };
    SLOTS.forEach((s) => { data[s] = { description: elements[s] }; });
    try {
      if (mode === 'edit') await Meteor.callAsync('editActivity', project._id, activityId, data);
      else await Meteor.callAsync('addActivity', project._id, process, data);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await Meteor.callAsync('deleteActivity', project._id, activityId);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const heading = mode === 'edit' ? `Activity #${existing.number}` : 'Add an activity';

  return (
    <Modal title={heading} onClose={onClose}>
      {mode === 'edit' && (
        <ul className="nav nav-tabs mb-3">
          <li className="nav-item"><button type="button" className={`nav-link ${tab === 'details' ? 'active' : ''}`} onClick={() => setTab('details')}>Details</button></li>
          <li className="nav-item"><button type="button" className={`nav-link ${tab === 'discussion' ? 'active' : ''}`} onClick={() => setTab('discussion')}>Discussion</button></li>
          {canEdit && <li className="nav-item"><button type="button" className={`nav-link ${tab === 'delete' ? 'active' : ''}`} onClick={() => setTab('delete')}>Delete</button></li>}
        </ul>
      )}

      {error && <div className="alert alert-danger">{error}</div>}

      {tab === 'details' && (
        <form onSubmit={submit}>
          <fieldset disabled={!canEdit || busy}>
            <div className="mb-3">
              <label className="form-label">Title</label>
              <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
            </div>
            <div className="mb-3">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} required />
            </div>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Process</label>
                <select className="form-select" value={process} onChange={(e) => setProcess(e.target.value)}>
                  {project.processes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">Level of participation</label>
                <select className="form-select" value={participation} onChange={(e) => setParticipation(e.target.value)}>
                  {PARTICIPATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <p className="form-text">{PARTICIPATION_HELP[participation]}</p>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Start</label>
                <input className="form-control" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">End</label>
                <input className="form-control" type="datetime-local" value={end} min={start} onChange={(e) => setEnd(e.target.value)} required />
              </div>
            </div>

            <h6 className="mt-3">Activity elements</h6>
            {SLOTS.map((s) => (
              <div className="mb-3" key={s}>
                <label className="form-label"><strong>{ELEMENT_LABELS[s]}</strong> <span className="text-muted">{ELEMENT_QUESTIONS[s]}</span></label>
                <input
                  className="form-control"
                  list={`suggestions-${s}`}
                  value={elements[s]}
                  onChange={(e) => setElements({ ...elements, [s]: e.target.value })}
                />
                <datalist id={`suggestions-${s}`}>
                  {[...suggestions[s]].map((text) => <option key={text} value={text} />)}
                </datalist>
              </div>
            ))}
          </fieldset>
          {canEdit && (
            <button className="btn btn-default" type="submit" disabled={busy}>
              <i className="fa-solid fa-floppy-disk orange-button" /> {mode === 'edit' ? 'Save changes' : 'Add activity'}
            </button>
          )}
        </form>
      )}

      {tab === 'discussion' && (
        <DiscussionPanel
          projectId={project._id}
          elementId={activityId}
          elementType="activity"
          elementDescription={`#${existing.number} ${existing.title}`}
        />
      )}

      {tab === 'delete' && (
        <div>
          <p>Do you want to delete the activity <strong>#{existing.number} {existing.title}</strong>?</p>
          <p className="text-muted">The flows and contradictions connected to this activity will be deleted too. The project keeps a version history.</p>
          <button className="btn btn-danger" onClick={remove} disabled={busy}>
            <i className="fa-solid fa-trash" /> Delete the activity
          </button>
        </div>
      )}
    </Modal>
  );
}
