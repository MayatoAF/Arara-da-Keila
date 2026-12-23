import { esc, money, photoUrl, STATUSES } from '../lib/util.js';

export const statusBadge = (status) => `<span class="badge badge-${esc(status)}">${esc(STATUSES[status] || status)}</span>`;

export function productCard(p, { favorite = false } = {}) {
  const cover = photoUrl(p.photos?.[0]);
  const off = p.old_price && Number(p.old_price) > Number(p.price)
    ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  return `
  <article class="card">
    <a class="card-media" href="#/peca/${esc(p.id)}" aria-label="Ver ${esc(p.title)}">
      ${cover ? `<img src="${esc(cover)}" alt="${esc(p.title)}" loading="lazy" />` : '<span class="no-photo">Sem foto</span>'}
      ${off ? `<span class="badge badge-off">-${off}%</span>` : ''}
      ${p.status !== 'published' ? statusBadge(p.status) : ''}
    </a>
    <div class="card-body">
      <div class="card-top">
        <a class="card-title" href="#/peca/${esc(p.id)}">${esc(p.title)}</a>
        <button class="icon-btn ${favorite ? 'is-fav' : ''}" data-action="toggle-fav" data-id="${esc(p.id)}"
          aria-label="${favorite ? 'Remover dos favoritos' : 'Favoritar'} ${esc(p.title)}" aria-pressed="${favorite}">♥</button>
      </div>
      <p class="muted">${esc(p.category)} · Tam. ${esc(p.size)} · ${esc(p.condition)}</p>
      <p class="price">${money(p.price)} ${p.old_price ? `<s>${money(p.old_price)}</s>` : ''}</p>
    </div>
  </article>`;
}

export function header({ settings, bagCount, favCount, isDemo, user }) {
  return `
  ${isDemo ? '<div class="demo-bar">Modo demonstração local — dados só neste aparelho. Conecte o Supabase para a loja ao vivo.</div>' : ''}
  ${settings?.notice ? `<div class="notice-bar">${esc(settings.notice)}</div>` : ''}
  <header class="site-header">
    <a class="brand" href="#/">
      <span class="brand-mark" aria-hidden="true">A</span>
      <span><strong>${esc(settings?.store_name || 'Arara da Keila')}</strong><small>brechó de desapego</small></span>
    </a>
    <nav class="site-nav" aria-label="Navegação principal">
      <a href="#/">Garimpar</a>
      <a href="#/#como-funciona">Como funciona</a>
      <a href="#/favoritos">Favoritos${favCount ? ` (${favCount})` : ''}</a>
      <a href="#/sacola" class="bag-link">Sacola${bagCount ? ` (${bagCount})` : ''}</a>
      <a href="#/admin" class="admin-link">${user ? 'Dashboard' : 'Área da Keila'}</a>
    </nav>
  </header>`;
}

export function footer({ settings }) {
  const insta = settings?.instagram
    ? `<a href="https://instagram.com/${esc(String(settings.instagram).replace('@', ''))}" target="_blank" rel="noopener">Instagram @${esc(String(settings.instagram).replace('@', ''))}</a>` : '';
  return `
  <footer class="site-footer">
    <div>
      <strong>${esc(settings?.store_name || 'Arara da Keila')}</strong>
      <p>Brechó de desapego — peças únicas, com carinho e preço justo.</p>
      ${insta}
    </div>
    <div>
      <strong>Pagamento e entrega</strong>
      <p>${esc(settings?.pix || 'Pix combinado no WhatsApp')}</p>
      <p>${esc(settings?.pickup_delivery || 'Retirada combinada no WhatsApp.')}</p>
    </div>
    <div>
      <strong>Atendimento</strong>
      <p>Compra e dúvidas direto no WhatsApp da loja.</p>
      <a href="#/admin">Área da Keila</a>
    </div>
  </footer>`;
}

export const emptyState = (title, text, action = '') => `
  <div class="empty"><h2>${esc(title)}</h2><p>${esc(text)}</p>${action}</div>`;
