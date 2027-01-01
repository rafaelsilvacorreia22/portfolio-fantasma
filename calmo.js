'use strict';
// As animações tocam para todo mundo. Quem desligou os "efeitos de animação" no sistema ganha um botão no topo para pausar,
// e a escolha fica guardada. Roda antes do resto para a página já abrir no modo certo.
{
  const raiz = document.documentElement; let calmo = false;
  try { calmo = localStorage.getItem('calmo') === '1'; } catch { }
  raiz.classList.toggle('calmo', calmo);
  addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('header nav');
    if (!nav || !calmo && !matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pausa'; b.title = calmo ? 'Ligar animações' : 'Pausar animações'; b.setAttribute('aria-label', b.title);
    b.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="${calmo ? 'M5 3v12l10-6z' : 'M4 3h3.5v12H4zM10.500 3H14v12h-3.500z'}"/></svg>`;
    b.onclick = () => { try { localStorage.setItem('calmo', calmo ? '0' : '1'); } catch { } location.reload(); };
    nav.append(b);
  });
}
