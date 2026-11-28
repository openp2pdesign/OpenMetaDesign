import React, { useState } from 'react';
import { allActivities, formatDate } from '../common/helpers.js';
import { Discussions } from '../../../lib/collections/index.js';

// Tables with the data of the project: the same data shown in the visualization
export default function DataTabs({ project, discussions, onOpenActivity, onOpenFlow, onOpenContradiction }) {
  const [tab, setTab] = useState('activities');
  const activities = allActivities(project);
  const activityLabel = (id) => {
    const a = activities.find((x) => x.id === id);
    return a ? `#${a.number} ${a.title}` : '(deleted)';
  };

  const openDiscussion = (d) => {
    if (d.icon === 'activity') onOpenActivity(d.attachedTo, 'discussion');
    else if (d.icon === 'flow') onOpenFlow(d.attachedTo);
    else if (d.icon === 'contradiction') onOpenContradiction(d.attachedTo);
  };

  const tabs = [
    ['activities', `Activities (${activities.length})`],
    ['flows', `Flows (${(project.flows || []).length})`],
    ['contradictions', `Contradictions (${(project.contradictions || []).length})`],
    ['discussions', `Discussions (${discussions.length})`],
    ['versions', `Versions (${(project.versions || []).length})`],
    ['json', 'JSON'],
  ];

  return (
    <div>
      <ul className="nav nav-tabs mb-3">
        {tabs.map(([key, label]) => (
          <li className="nav-item" key={key}>
            <button type="button" className={`nav-link ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
          </li>
        ))}
      </ul>

      {tab === 'activities' && (
        <div className="table-responsive">
          <table className="table table-hover">
            <thead><tr><th>#</th><th>Title</th><th>Process</th><th>Participation</th><th>Start</th><th>End</th></tr></thead>
            <tbody>
              {activities.map((a) => (
                <tr key={a.id} className="clickable-row" onClick={() => onOpenActivity(a.id)}>
                  <td>{a.number}</td><td>{a.title}</td><td>{a.processTitle}</td><td>{a.participation}</td>
                  <td>{formatDate(a.time.start)}</td><td>{formatDate(a.time.end)}</td>
                </tr>
              ))}
              {activities.length === 0 && <tr><td colSpan={6} className="text-muted">No activities yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'flows' && (
        <div className="table-responsive">
          <table className="table table-hover">
            <thead><tr><th>Title</th><th>Resource</th><th>Type</th><th>Weight</th><th>From</th><th>To</th></tr></thead>
            <tbody>
              {(project.flows || []).map((f) => (
                <tr key={f.id} className="clickable-row" onClick={() => onOpenFlow(f.id)}>
                  <td>{f.title}</td><td>{f.resource}</td><td>{f.type}</td><td>{f.weight}</td>
                  <td>{activityLabel(f.firstNode)}</td><td>{activityLabel(f.secondNode)}</td>
                </tr>
              ))}
              {(project.flows || []).length === 0 && <tr><td colSpan={6} className="text-muted">No flows yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'contradictions' && (
        <div className="table-responsive">
          <table className="table table-hover">
            <thead><tr><th>Title</th><th>Level</th><th>Description</th></tr></thead>
            <tbody>
              {(project.contradictions || []).map((c) => (
                <tr key={c.id} className="clickable-row" onClick={() => onOpenContradiction(c.id)}>
                  <td>{c.title}</td><td>{c.level}</td><td>{c.description}</td>
                </tr>
              ))}
              {(project.contradictions || []).length === 0 && <tr><td colSpan={3} className="text-muted">No contradictions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'discussions' && (
        <div className="table-responsive">
          <table className="table table-hover">
            <thead><tr><th>About</th><th>Type</th><th>Comments</th><th>Last comment</th></tr></thead>
            <tbody>
              {discussions.map((d) => {
                const last = d.comments[d.comments.length - 1];
                return (
                  <tr key={d._id} className="clickable-row" onClick={() => openDiscussion(d)}>
                    <td>{d.attachedToDescription}</td><td>{d.icon}</td><td>{d.numberOfComments}</td>
                    <td>{last ? `@${last.createdBy}: ${last.body.slice(0, 60)}` : ''}</td>
                  </tr>
                );
              })}
              {discussions.length === 0 && <tr><td colSpan={4} className="text-muted">No discussions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'versions' && (
        <div className="table-responsive">
          <table className="table">
            <thead><tr><th>#</th><th>Date</th><th>Author</th><th>Changes</th></tr></thead>
            <tbody>
              {[...project.versions].reverse().map((v) => (
                <tr key={v.id}>
                  <td>{v.number}</td><td>{formatDate(v.updatedAt)}</td><td>@{v.updatedAtBy}</td>
                  <td>
                    <details>
                      <summary>Show changes</summary>
                      <pre>{v.diff}</pre>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'json' && (
        <pre className="border p-2 bg-light" style={{ maxHeight: 500, overflow: 'auto' }}>
          {JSON.stringify(
            Object.fromEntries(Object.entries(project).filter(([k]) => k !== 'versions')),
            null,
            2,
          )}
        </pre>
      )}
    </div>
  );
}
