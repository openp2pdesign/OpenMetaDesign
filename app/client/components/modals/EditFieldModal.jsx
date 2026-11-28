import React, { useState } from 'react';
import { Meteor } from 'meteor/meteor';
import Modal from '../common/Modal.jsx';
import { errorText } from '../common/helpers.js';

const FIELDS = {
  title: { label: 'Title', input: 'text', max: 200 },
  description: { label: 'Description', input: 'textarea', max: 1024 },
  release: { label: 'Release', input: 'text', max: 10 },
  community: { label: 'Community', input: 'textarea', max: 1024 },
  designers: { label: 'Designers', input: 'textarea' },
  license: { label: 'License', input: 'license' },
};

export default function EditFieldModal({ project, field, onClose }) {
  const config = FIELDS[field];
  const [value, setValue] = useState(field === 'license' ? { ...project.license } : project[field]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      let payload = value;
      if (field === 'license') payload = { title: value.title, url: value.url };
      await Meteor.callAsync('editProjectField', project._id, field, payload);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={`Edit: ${config.label}`} onClose={onClose}>
      <form onSubmit={submit}>
        {error && <div className="alert alert-danger">{error}</div>}
        {config.input === 'text' && (
          <input className="form-control mb-3" value={value} maxLength={config.max} onChange={(e) => setValue(e.target.value)} required />
        )}
        {config.input === 'textarea' && (
          <textarea className="form-control mb-3" rows={6} value={value} maxLength={config.max} onChange={(e) => setValue(e.target.value)} required />
        )}
        {config.input === 'license' && (
          <>
            <label className="form-label">Name of the license</label>
            <input className="form-control mb-3" value={value.title} maxLength={100} onChange={(e) => setValue({ ...value, title: e.target.value })} required />
            <label className="form-label">Web address of the license</label>
            <input className="form-control mb-3" type="url" value={value.url} onChange={(e) => setValue({ ...value, url: e.target.value })} required />
          </>
        )}
        <button className="btn btn-default" type="submit" disabled={busy}>
          <i className="fa-solid fa-floppy-disk orange-button" /> Save
        </button>
      </form>
    </Modal>
  );
}
