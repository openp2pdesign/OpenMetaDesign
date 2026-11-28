import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import {
  Projects, Discussions, ProjectStats, InvitedUsersToProjects,
} from '../../../lib/collections/index.js';
import ProcessViz from '../viz/ProcessViz.jsx';
import ProjectActivityChart from '../viz/ProjectActivityChart.jsx';
import DataTabs from '../viz/DataTabs.jsx';
import ActivityModal from '../modals/ActivityModal.jsx';
import FlowModal from '../modals/FlowModal.jsx';
import ContradictionModal from '../modals/ContradictionModal.jsx';
import EditFieldModal from '../modals/EditFieldModal.jsx';
import InviteModal from '../modals/InviteModal.jsx';
import Modal from '../common/Modal.jsx';
import { formatDate, errorText } from '../common/helpers.js';
import { PARTICIPATION_LEVELS } from '../../../lib/schemas.js';
import { PARTICIPATION_VALUE } from '../../../imports/vizConstants.js';

function EditButton({ field, canEdit, onEdit }) {
  if (!canEdit) return null;
  return (
    <button type="button" className="btn btn-link p-0 field-edit" title={`Edit ${field}`} onClick={() => onEdit(field)}>
      <i className="fa-solid fa-pen-to-square orange-button" />
    </button>
  );
}

export default function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [modal, setModal] = useState(null);
  const [error, setError] = useState('');

  const {
    ready, project, discussions, stats, invited, userId, isAdmin,
  } = useTracker(() => {
    const handle = Meteor.subscribe('project', id);
    const uid = Meteor.userId();
    return {
      ready: handle.ready(),
      project: Projects.findOne(id),
      discussions: Discussions.find({ projectId: id }).fetch(),
      stats: ProjectStats.findOne({ projectId: id }),
      invited: InvitedUsersToProjects.findOne({ projectId: id }),
      userId: uid,
      isAdmin: !!uid && Roles.userIsInRole(uid, 'admin'),
    };
  }, [id]);

  if (!ready || !project || !project.processes) {
    return (
      <div className="d-flex justify-content-center mt-5">
        {ready ? <div className="alert alert-warning">This project does not exist, or you cannot see it.</div> : <div className="spinner-border" />}
      </div>
    );
  }

  const isOwner = !!userId && project.createdByID === userId;
  const canEdit = isOwner || isAdmin || (!!userId && !!invited && invited.users.some((u) => u.userId === userId));
  const close = () => setModal(null);

  const removeProject = async () => {
    try {
      await Meteor.callAsync('deleteProject', project._id);
      navigate('/projects');
    } catch (err) {
      setError(errorText(err));
    }
  };

  const edit = (field) => setModal({ type: 'field', field });

  return (
    <div className="viz">
      <div className="d-flex justify-content-between align-items-start flex-wrap">
        <h1 className="project-title">
          {project.title}
          <EditButton field="title" canEdit={canEdit} onEdit={edit} />
        </h1>
        <div>
          {(isOwner || isAdmin) && (
            <>
              <button className="btn btn-default me-2" onClick={() => setModal({ type: 'invite' })}>
                <i className="fa-solid fa-user-plus orange-button" /> Invite users
              </button>
              <button className="btn btn-outline-danger" onClick={() => setModal({ type: 'deleteProject' })}>
                <i className="fa-solid fa-trash" /> Delete project
              </button>
            </>
          )}
        </div>
      </div>
      <p className="text-muted">
        Created by <strong>@{project.createdBy}</strong> on {formatDate(project.createdAt)} ·
        last updated by @{project.lastUpdatedBy} on {formatDate(project.lastUpdatedAt)}
      </p>
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row">
        <div className="col-md-8">
          <h5>Description <EditButton field="description" canEdit={canEdit} onEdit={edit} /></h5>
          <p style={{ whiteSpace: 'pre-wrap' }}>{project.description}</p>
          <h5>Community <EditButton field="community" canEdit={canEdit} onEdit={edit} /></h5>
          <p style={{ whiteSpace: 'pre-wrap' }}>{project.community}</p>
          <h5>Designers <EditButton field="designers" canEdit={canEdit} onEdit={edit} /></h5>
          <p style={{ whiteSpace: 'pre-wrap' }}>{project.designers}</p>
        </div>
        <div className="col-md-4">
          <h5>License <EditButton field="license" canEdit={canEdit} onEdit={edit} /></h5>
          <p><a href={project.license.url} target="_blank" rel="noreferrer">{project.license.title}</a></p>
          <h5>Release <EditButton field="release" canEdit={canEdit} onEdit={edit} /></h5>
          <p>{project.release}</p>
          <h5>Participants</h5>
          <p>{(project.users || []).map((u) => `@${u.username}`).join(', ')}</p>
        </div>
      </div>

      <hr />
      <div className="mb-3">
        {canEdit && (
          <>
            <button className="btn btn-default me-2" onClick={() => setModal({ type: 'activity', mode: 'add' })}>
              <i className="fa-solid fa-plus orange-button" /> Add activity
            </button>
            <button className="btn btn-default me-2" onClick={() => setModal({ type: 'flow', mode: 'add' })}>
              <i className="fa-solid fa-shuffle orange-button" /> Add flow
            </button>
            <button className="btn btn-default me-2" onClick={() => setModal({ type: 'contradiction', mode: 'add' })}>
              <i className="fa-solid fa-triangle-exclamation orange-button" /> Add contradiction
            </button>
          </>
        )}
        <span className="ms-2 small text-muted">
          Level of participation:{' '}
          {PARTICIPATION_LEVELS.map((l) => {
            const c = ((100 - PARTICIPATION_VALUE[l]) * 255) / 100;
            return (
              <span key={l} className="me-2">
                <span className="legend-box" style={{ background: `rgb(${c},${c},${c})` }} /> {l}
              </span>
            );
          })}
        </span>
      </div>

      <ProcessViz
        project={project}
        canEdit={canEdit}
        onAddActivity={(processId) => setModal({ type: 'activity', mode: 'add', processId })}
        onEditActivity={(activityId) => setModal({ type: 'activity', mode: 'edit', activityId })}
        onEditFlow={(flowId) => setModal({ type: 'flow', mode: 'edit', flowId })}
        onEditContradiction={(contradictionId) => setModal({ type: 'contradiction', mode: 'edit', contradictionId })}
      />

      <h4>Activity in the project</h4>
      <ProjectActivityChart stats={stats} />

      <h4 className="mt-4">Data</h4>
      <DataTabs
        project={project}
        discussions={discussions}
        onOpenActivity={(activityId, initialTab) => setModal({ type: 'activity', mode: 'edit', activityId, initialTab })}
        onOpenFlow={(flowId) => setModal({ type: 'flow', mode: 'edit', flowId })}
        onOpenContradiction={(contradictionId) => setModal({ type: 'contradiction', mode: 'edit', contradictionId })}
      />

      {modal && modal.type === 'activity' && (
        <ActivityModal key={`${modal.mode}-${modal.activityId}`} project={project} canEdit={canEdit} onClose={close} {...modal} />
      )}
      {modal && modal.type === 'flow' && (
        <FlowModal key={`${modal.mode}-${modal.flowId}`} project={project} canEdit={canEdit} onClose={close} {...modal} />
      )}
      {modal && modal.type === 'contradiction' && (
        <ContradictionModal key={`${modal.mode}-${modal.contradictionId}`} project={project} canEdit={canEdit} onClose={close} {...modal} />
      )}
      {modal && modal.type === 'field' && <EditFieldModal project={project} field={modal.field} onClose={close} />}
      {modal && modal.type === 'invite' && <InviteModal project={project} onClose={close} />}
      {modal && modal.type === 'deleteProject' && (
        <Modal title="Delete this project?" onClose={close} size="md">
          <p>This will delete <strong>{project.title}</strong> with all its activities, flows, contradictions and discussions. This cannot be undone.</p>
          <button className="btn btn-danger" onClick={removeProject}><i className="fa-solid fa-trash" /> Delete the project</button>
        </Modal>
      )}
    </div>
  );
}
