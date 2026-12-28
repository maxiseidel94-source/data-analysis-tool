// Step 6 · Report: notes, full report preview, open and download.
import { h, field, button, remembered } from './dom.js';

export const TITLE = 'Your report';
export const LEAD = 'Put everything together: add your conclusions, then open the full report to print or save it as PDF, or download it.';

const SECTION_TITLE = '6 · Report: notes and conclusions';

export function render(ctx) {
  const area = h('span', { class: 'export-area', id: 'full-export', 'aria-live': 'polite' });
  const frame = h('iframe', { id: 'report-preview', title: 'Preview of the full report', class: 'preview-frame', sandbox: '' });
  const make = () => {
    ctx.state.notes = remembered('notes', '');
    const html = ctx.fullReport();
    frame.srcdoc = html;
    return html;
  };
  const open = () => {
    ctx.download(make(), 'full-report.html', area);
    ctx.state.reportMade = true;
    ctx.refreshNav();
  };
  const overview = ctx.steps.filter((s) => s.id !== 'report').map((s) => {
    const st = s.mod.status(ctx);
    return h('li', {}, h('span', { class: `dot ${st}`, 'aria-hidden': 'true' }), ` ${s.label}: `,
      st === 'optional' ? 'optional, no topic chosen' : st === 'empty' ? 'nothing yet' : st === 'warn' ? 'done, but something needs attention' : 'done');
  });
  const notesField = field({ id: 'notes', label: 'Your conclusions and notes (optional)', kind: 'textarea', rows: 6, placeholder: 'What did you find out? What should readers keep in mind?' });
  notesField.querySelector('textarea').addEventListener('input', (e) => { ctx.state.notes = e.target.value; });
  queueMicrotask(make);
  return h('div', { class: 'cards' },
    h('section', { class: 'card' }, h('h2', {}, 'What is in the report'), h('ul', { class: 'overview' }, overview),
      h('p', { class: 'muted' }, 'Each step is one section. Steps where nothing was done are listed with a short note.')),
    h('section', { class: 'card' }, notesField,
      h('div', { class: 'buttons' },
        button('Open the full report', open, { id: 'report-open', class: 'primary' }),
        button('Update preview', make, { id: 'report-refresh', class: 'secondary' })),
      area),
    h('section', { class: 'card' }, h('h2', {}, 'Preview'), frame));
}

export function section(ctx) {
  const notes = (ctx.state.notes || '').trim();
  return {
    title: SECTION_TITLE,
    blocks: [{ heading: 'Conclusions', note: notes || 'No notes were written.' }],
  };
}

export function status(ctx) {
  return ctx.state.reportMade ? 'done' : 'empty';
}
