// yyyy-MM-ddTHH:mm in local time, for <input type="datetime-local">
export function toInputValue(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function errorText(error) {
  if (!error) return '';
  return error.reason || error.message || String(error);
}

export function allActivities(project) {
  return (project.processes || []).flatMap((p) => p.activities || []);
}
