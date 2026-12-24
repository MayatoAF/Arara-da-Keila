import { esc, money, photoUrl, waLink, STATUSES } from '../lib/util.js';

export const shirtIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>`;
export const bagIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
export const heartIcon = (filled) => `<svg viewBox="0 0 24 24" width="19" height="19" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/></svg>`;
export const checkIcon = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;

export const statusBadge = (status) => `<span class="badge badge-${esc(status)}">${esc(STATUSES[status] || status)}</span>`;

// Etiqueta de preço mostarda, com furinho e balanço — assinatura da lojinha.
export const priceTag = (p, extra = '') => `
  <span class="price-tag ${extra}" aria-label="Preço ${money(p.price)}">
    <i class="price-tag-hole" aria-hidden="true"></i>
    <small>SÓ</small>
    <strong>${money(p.price)}</strong>
    ${p.old_price && Number(p.old_price) > Number(p.price) ? `<s>${money(p.old_price)}</s>` : ''}
  </span>`;

export function productCard(p, { favorite = false, inBag = false, settings = null } = {}) {
  const cover = photoUrl(p.photos?.[0]);
  const off = p.old_price && Number(p.old_price) > Number(p.price)
    ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  const canBuy = p.status === 'published';
  const message = `Oi! Vi a ${settings?.store_name || 'Arara da Keila'} e quero comprar: ${p.title} (Tam. ${p.size}) por ${money(p.price)}. Ainda está disponível?`;
  return `
  <article class="card">
    <div class="card-media-wrap">
      <a class="card-media" href="#/peca/${esc(p.id)}" aria-label="Ver ${esc(p.title)}">
        ${cover ? `<img class="${p.status === 'sold' ? 'is-sold-img' : ''}" src="${esc(cover)}" alt="${esc(p.title)}" loading="lazy" />` : '<span class="no-photo">Sem foto</span>'}
      </a>
      ${off && canBuy ? `<span class="badge badge-off">-${off}%</span>` : ''}
      ${p.status === 'reserved' || p.status === 'sold' ? `<span class="stamp stamp-${esc(p.status)}">${esc(STATUSES[p.status])}</span>` : ''}
      ${(p.photos?.length || 0) > 1 ? `<span class="photo-count">${p.photos.length} fotos</span>` : ''}
      <button class="heart-btn ${favorite ? 'is-fav' : ''}" data-action="toggle-fav" data-id="${esc(p.id)}"
        aria-label="${favorite ? 'Remover dos favoritos' : 'Favoritar'} ${esc(p.title)}" aria-pressed="${favorite}">${heartIcon(favorite)}</button>
    </div>
    <div class="card-body">
      <div class="card-title-row">
        <a class="card-title" href="#/peca/${esc(p.id)}">${esc(p.title)}</a>
        <span class="size-badge">${esc(p.size)}</span>
      </div>
      <p class="card-meta">${esc(p.category)} · ${esc(p.condition)}</p>
      <p class="price">${money(p.price)} ${p.old_price ? `<s>${money(p.old_price)}</s>` : ''}</p>
      <div class="card-actions">
        ${canBuy
          ? `<a class="btn btn-whats btn-buy" data-action="buy-one" data-id="${esc(p.id)}" href="${esc(waLink(settings, message))}" target="_blank" rel="noopener">Comprar</a>`
          : `<span class="btn btn-unavailable" aria-disabled="true">${p.status === 'reserved' ? 'Reservada' : 'Vendida'}</span>`}
        <button class="bag-btn ${inBag ? 'is-in-bag' : ''}" data-action="toggle-bag" data-id="${esc(p.id)}" ${canBuy ? '' : 'disabled'}
          aria-label="${inBag ? 'Remover da sacola' : 'Adicionar à sacola'}: ${esc(p.title)}" aria-pressed="${inBag}">${inBag ? checkIcon : bagIcon}</button>
      </div>
    </div>
  </article>`;
}

export function header({ settings, bagCount, isDemo, user, isAdmin }) {
  return `
  ${isDemo ? '<div class="demo-bar">Modo demonstração local — dados só neste aparelho. Conecte o Supabase para a loja ao vivo.</div>' : ''}
  ${settings?.notice ? `<div class="notice-bar">${esc(settings.notice)}</div>` : ''}
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="#/">
        <span class="brand-mark" aria-hidden="true">${shirtIcon}</span>
        <span class="brand-text"><strong>${esc(settings?.store_name || 'Arara da Keila')}</strong><small>brechó de desapego</small></span>
      </a>
      <nav class="site-nav" aria-label="Navegação principal">
        ${user && isAdmin ? '<span class="owner-badge">modo dono</span>' : ''}
        <a href="#/admin" class="admin-link">${user ? 'Dashboard' : 'Área da Keila'}</a>
        <a href="#/sacola" class="header-bag" aria-label="Sacola com ${bagCount} peça(s)">${bagIcon}${bagCount ? `<span class="bag-count">${bagCount}</span>` : ''}</a>
      </nav>
    </div>
  </header>`;
}

export function bagBar({ items }) {
  if (!items.length) return '';
  const total = items.reduce((sum, p) => sum + Number(p.price || 0), 0);
  return `
  <a class="bag-bar" href="#/sacola" aria-label="Ver sacola com ${items.length} peça(s), total ${money(total)}">
    <span class="bag-bar-icon">${bagIcon}</span>
    <span>${items.length} peça(s) na sacola</span>
    <strong>${money(total)}</strong>
  </a>`;
}

export function footer({ settings }) {
  const insta = settings?.instagram
    ? `<a href="https://instagram.com/${esc(String(settings.instagram).replace('@', ''))}" target="_blank" rel="noopener">Instagram @${esc(String(settings.instagram).replace('@', ''))}</a>` : '';
  return `
  <footer class="site-footer">
    <p>${esc(settings?.store_name || 'Arara da Keila')} · brechó de desapego ${insta ? `· ${insta}` : ''}</p>
    <p class="footer-info">${esc(settings?.pix || 'Pix combinado no WhatsApp')} · ${esc(settings?.pickup_delivery || 'Retirada combinada no WhatsApp.')}</p>
  </footer>`;
}

export const emptyState = (title, text, action = '') => `
  <div class="empty"><h2>${esc(title)}</h2><p>${esc(text)}</p>${action}</div>`;
