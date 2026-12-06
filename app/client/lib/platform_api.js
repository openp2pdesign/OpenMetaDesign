// The client-only part of imports/platform/api.js
export { tabTooltips } from './tab_tooltips.js';
export { inlineDateTimePicker, pickedDate } from './datetimepicker.js';
export { Tables } from './tables.js';
import './modal.js';
// Modal: Modal.show(templateName, data), Modal.hide() (client/lib/modal.js)
export const Modal = globalThis.Modal;
