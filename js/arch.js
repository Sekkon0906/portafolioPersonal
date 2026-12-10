/* Explorador de arquitecturas: pestañas + detalle de cada pieza */
(function () {
  const arch = document.querySelector('.arch');
  if (!arch) return;
  const detail = arch.querySelector('.arch-detail');

  const dict = () => {
    const lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'es';
    return (window.I18N && window.I18N[lang]) || {};
  };

  arch.querySelectorAll('.arch-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const id = tab.dataset.arch;
      arch.querySelectorAll('.arch-tab').forEach(t => t.classList.toggle('active', t === tab));
      arch.querySelectorAll('.arch-panel').forEach(p => p.classList.toggle('active', p.dataset.arch === id));
      detail.textContent = dict()['arch.hint'] || '';
      detail.classList.remove('on');
    });
  });

  const show = node => {
    arch.querySelectorAll('.arch-node.lit').forEach(n => n.classList.remove('lit'));
    node.classList.add('lit');
    const text = dict()[node.dataset.key];
    if (!text) return;
    detail.innerHTML = `<b>${node.querySelector('b').textContent}</b> — ${text}`;
    detail.classList.add('on');
  };

  arch.querySelectorAll('.arch-node').forEach(node => {
    node.addEventListener('mouseenter', () => show(node));
    node.addEventListener('focus', () => show(node));
    node.addEventListener('click', () => show(node));
  });
})();
