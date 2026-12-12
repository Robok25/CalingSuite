const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function installFieldHelp(root, definitions) {
  if (!root || !definitions) return;
  root.querySelectorAll('.field-help').forEach(node => node.remove());
  for (const [id, description] of Object.entries(definitions)) {
    const field = root.querySelector('#' + CSS.escape(id));
    const label = field?.closest('label');
    if (!label || label.querySelector('.field-help')) continue;
    const help = document.createElement('span');
    help.className = 'field-help';
    help.innerHTML = '<button type="button" class="field-help-trigger" aria-label="Ayuda: ' + esc(description.title) + '" aria-expanded="false">?</button><span class="field-help-popover" role="tooltip"><b>' + esc(description.title) + '</b><span>' + esc(description.body) + '</span>' + (description.example ? '<small>Ejemplo: ' + esc(description.example) + '</small>' : '') + '</span>';
    label.append(help);
  }
  if (root._fieldHelpBound) return;
  root._fieldHelpBound = true;
  root.addEventListener('click', event => {
    const trigger = event.target.closest('.field-help-trigger');
    root.querySelectorAll('.field-help.is-open').forEach(item => {
      if (!trigger || item !== trigger.closest('.field-help')) {
        item.classList.remove('is-open');
        item.querySelector('.field-help-trigger')?.setAttribute('aria-expanded', 'false');
      }
    });
    if (trigger) {
      const holder = trigger.closest('.field-help');
      const open = holder.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(open));
      event.preventDefault();
      event.stopPropagation();
    }
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') root.querySelectorAll('.field-help.is-open').forEach(item => {
      item.classList.remove('is-open');
      item.querySelector('.field-help-trigger')?.setAttribute('aria-expanded', 'false');
    });
  });
}
