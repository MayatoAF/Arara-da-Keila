import { esc, money, photoUrl, waLink, CATEGORIES, SIZES, CONDITIONS } from '../lib/util.js';
import { productCard, emptyState, statusBadge, priceTag, bagIcon, heartIcon, checkIcon } from './components.js';

export function applyFilters(products, f, favorites = []) {
  let list = products.filter((p) => {
    if (f.q && !`${p.title} ${p.category} ${p.description || ''}`.toLowerCase().includes(f.q.toLowerCase())) return false;
    if (f.category && p.category !== f.category) return false;
    if (f.size && p.size !== f.size) return false;
    if (f.condition && p.condition !== f.condition) return false;
    if (f.maxPrice && Number(p.price) > Number(f.maxPrice)) return false;
    if (!f.showSold && p.status === 'sold') return false;
    if (f.favOnly && !favorites.includes(p.id)) return false;
    return true;
  });
  if (f.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (f.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else if (f.sort === 'featured') list.sort((a, b) =>
    (Number(b.featured) - Number(a.featured)) || (new Date(b.created_at) - new Date(a.created_at)));
  else list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return list;
}

const options = (items, current, allLabel) =>
  `<option value="">${allLabel}</option>` + items.map((i) => `<option ${i === current ? 'selected' : ''}>${esc(i)}</option>`).join('');

const hasActiveFilter = (f) => Boolean(f.q || f.category || f.size || f.condition || f.maxPrice || f.favOnly || f.showSold);

export function homeView({ products, settings, filters, favorites, bag = [] }) {
  const published = products.filter((p) => p.status === 'published');
  const featured = published.find((p) => p.featured) || published[0] || null;
  const list = applyFilters(products, filters, favorites);
  const card = (p) => productCard(p, { favorite: favorites.includes(p.id), inBag: bag.includes(p.id), settings });
  return `
  <section class="hero">
    <img class="hero-photo" src="https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?auto=format&fit=crop&w=1600&q=80" alt="" aria-hidden="true" />
    <div class="hero-content">
      <div class="hero-text">
        <p class="hero-badge">Garimpo da semana</p>
        <h1>Roupa boa não aposenta. <em>Troca de dono.</em></h1>
        <p class="hero-sub">Peças do armário procurando um novo corpo pra morar. Preço de desapego, estado descrito sem maquiagem e peça única: gostou, reserva antes que voe.</p>
        <div class="hero-pills">
          <span>${published.length} peça(s) disponíveis</span>
          <span>Peça única, sem reposição</span>
          <span>Compra direto no WhatsApp</span>
        </div>
      </div>
      ${featured ? `
      <a class="polaroid" href="#/peca/${esc(featured.id)}" aria-label="Destaque: ${esc(featured.title)}">
        ${photoUrl(featured.photos?.[0]) ? `<img src="${esc(photoUrl(featured.photos[0]))}" alt="${esc(featured.title)}" />` : '<span class="no-photo">Sem foto</span>'}
        <span class="polaroid-label">Destaque da arara</span>
        <span class="polaroid-title">${esc(featured.title)}</span>
        <span class="polaroid-meta">Tam. ${esc(featured.size)} · ${esc(featured.condition)}</span>
        ${priceTag(featured, 'polaroid-tag')}
      </a>` : ''}
    </div>
  </section>

  <section class="section" id="garimpo">
    <div class="section-head"><h2>Na arara</h2><p class="muted">${list.length} peça(s)</p></div>
    <form class="filters" id="filters" aria-label="Buscar e filtrar peças">
      <input type="hidden" name="category" value="${esc(filters.category)}" />
      <input type="hidden" name="size" value="${esc(filters.size)}" />
      <input type="hidden" name="showSold" value="${filters.showSold ? 'on' : ''}" />
      <input type="hidden" name="favOnly" value="${filters.favOnly ? 'on' : ''}" />
      <div class="filter-row">
        <label class="search-field"><span class="sr-only">Buscar</span>
          <input type="search" name="q" value="${esc(filters.q)}" placeholder="Garimpar: jeans, vestido, bolsa…" /></label>
        <label class="sort-field"><span class="sr-only">Ordenar</span>
          <select name="sort" aria-label="Ordenar">
            <option value="featured" ${filters.sort === 'featured' ? 'selected' : ''}>Destaques</option>
            <option value="price-asc" ${filters.sort === 'price-asc' ? 'selected' : ''}>Menor preço</option>
            <option value="price-desc" ${filters.sort === 'price-desc' ? 'selected' : ''}>Maior preço</option>
            <option value="recent" ${filters.sort === 'recent' ? 'selected' : ''}>Mais recentes</option>
          </select></label>
      </div>
      <div class="chip-row" role="group" aria-label="Categoria">
        <button type="button" class="chip ${!filters.category ? 'chip-cat-active' : ''}" data-action="filter-category" data-value="">Todas</button>
        ${CATEGORIES.map((c) => `<button type="button" class="chip ${filters.category === c ? 'chip-cat-active' : ''}" data-action="filter-category" data-value="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <div class="chip-row" role="group" aria-label="Tamanho">
        <button type="button" class="chip chip-size ${!filters.size ? 'chip-size-active' : ''}" data-action="filter-size" data-value="">Todos</button>
        ${SIZES.map((s) => `<button type="button" class="chip chip-size ${filters.size === s ? 'chip-size-active' : ''}" data-action="filter-size" data-value="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>
      <div class="filter-row filter-row-wrap">
        <button type="button" class="chip chip-toggle ${filters.favOnly ? 'chip-fav-active' : ''}" data-action="filter-favorites" aria-pressed="${Boolean(filters.favOnly)}">${heartIcon(Boolean(filters.favOnly))} Favoritas</button>
        <button type="button" class="chip chip-toggle ${!filters.showSold ? 'chip-hide-active' : ''}" data-action="filter-hide-sold" aria-pressed="${!filters.showSold}">Esconder vendidas</button>
        <label class="pill-field"><span class="sr-only">Estado</span>
          <select name="condition" aria-label="Estado da peça">${options(CONDITIONS, filters.condition, 'Qualquer estado')}</select></label>
        <label class="pill-field pill-price"><span class="sr-only">Preço máximo</span>
          <input type="number" name="maxPrice" min="0" step="1" value="${esc(filters.maxPrice)}" placeholder="Até R$…" aria-label="Preço máximo em reais" /></label>
      </div>
    </form>
    ${list.length
      ? `<div class="grid">${list.map(card).join('')}</div>`
      : `<div class="empty">
          <h2>Nada nesse cabide</h2>
          <p>${hasActiveFilter(filters)
            ? 'Nenhuma peça bate com esse garimpo. Afrouxa um filtro que ela aparece.'
            : 'A arara está vazia por enquanto. Volta daqui a pouco que peça nova pousa.'}</p>
          ${hasActiveFilter(filters) ? '<button type="button" class="btn btn-green" data-action="clear-filters">Limpar filtros</button>' : ''}
        </div>`}
  </section>

  <section class="section" id="como-funciona">
    <div class="section-head"><h2>Como funciona</h2></div>
    <div class="steps">
      <article>
        <span class="step-icon"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></span>
        <h3>1. Garimpa</h3>
        <p>Passa o olho na arara, filtra por categoria e tamanho e favorita o que fizer teu olho brilhar.</p>
      </article>
      <article>
        <span class="step-icon">${bagIcon}</span>
        <h3>2. Monta a sacola</h3>
        <p>Junta as peças na sacola. É tudo peça única: quem chama primeiro, leva.</p>
      </article>
      <article>
        <span class="step-icon"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg></span>
        <h3>3. Compra no WhatsApp</h3>
        <p>Toca em comprar e a mensagem já vai pronta com as peças e o total. ${esc(settings?.pix || 'Pagamento combinado no WhatsApp.')} ${esc(settings?.pickup_delivery || '')}</p>
      </article>
    </div>
    <p class="steps-note">Peças únicas do meu armário, direto comigo no WhatsApp — sem intermediário.</p>
  </section>`;
}

const modal = (label, content) => `
  <div class="modal-overlay" data-action="close-modal">
    <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}">
      <a class="modal-close" href="#/" aria-label="Fechar">✕</a>
      ${content}
    </div>
  </div>`;

export function detailView({ product: p, settings, favorites, bag, photoIndex }) {
  if (!p) return modal('Peça não encontrada', emptyState('Peça não encontrada', 'Ela pode ter sido removida da arara.', '<a class="btn btn-primary" href="#/">Voltar ao garimpo</a>'));
  const photos = (p.photos || []).map(photoUrl).filter(Boolean);
  const idx = Math.min(photoIndex, Math.max(0, photos.length - 1));
  const message = `Oi! Vi a ${settings?.store_name || 'Arara da Keila'} e quero comprar: ${p.title} (Tam. ${p.size}) por ${money(p.price)}. Ainda está disponível?`;
  const canBuy = p.status === 'published';
  const inBag = bag.includes(p.id);
  return modal(p.title, `
    <div class="detail">
      <div class="gallery">
        <div class="gallery-main">
          ${photos.length ? `<img class="${p.status === 'sold' ? 'is-sold-img' : ''}" src="${esc(photos[idx])}" alt="${esc(p.title)} — foto ${idx + 1} de ${photos.length}" />` : '<span class="no-photo">Sem foto</span>'}
          ${photos.length > 1 ? `
            <button class="gallery-btn prev" data-action="photo-prev" aria-label="Foto anterior">‹</button>
            <button class="gallery-btn next" data-action="photo-next" aria-label="Próxima foto">›</button>
            <span class="gallery-count">${idx + 1}/${photos.length}</span>` : ''}
          ${priceTag(p, 'detail-tag')}
        </div>
        ${photos.length > 1 ? `<div class="thumbs">${photos.map((src, i) =>
          `<button data-action="photo-go" data-index="${i}" class="${i === idx ? 'active' : ''}" aria-label="Ver foto ${i + 1}"><img src="${esc(src)}" alt="" /></button>`).join('')}</div>` : ''}
      </div>
      <div class="detail-info">
        <div class="card-title-row"><h1>${esc(p.title)}</h1>${p.status !== 'published' ? statusBadge(p.status) : ''}</div>
        <div class="detail-chips">
          <span>${esc(p.category)}</span><span>Tam. ${esc(p.size)}</span><span>${esc(p.condition)}</span>
          ${p.measures ? `<span>${esc(p.measures)}</span>` : ''}
        </div>
        ${p.description ? `<p class="detail-desc">${esc(p.description)}</p>` : ''}
        <div class="detail-actions">
          ${canBuy
            ? `<a class="btn btn-whats btn-block" data-action="buy-one" data-id="${esc(p.id)}" href="${esc(waLink(settings, message))}" target="_blank" rel="noopener">Comprar pelo WhatsApp</a>`
            : `<button class="btn btn-block" disabled>${p.status === 'reserved' ? 'Peça reservada' : 'Peça vendida'}</button>`}
          <div class="detail-actions-row">
            <button class="btn ${inBag ? 'btn-in-bag' : 'btn-ghost'} btn-grow" data-action="toggle-bag" data-id="${esc(p.id)}" ${canBuy ? '' : 'disabled'} aria-pressed="${inBag}">${inBag ? `${checkIcon} Na sacola` : 'Juntar na sacola'}</button>
            <button class="heart-btn heart-btn-inline ${favorites.includes(p.id) ? 'is-fav' : ''}" data-action="toggle-fav" data-id="${esc(p.id)}" aria-label="${favorites.includes(p.id) ? 'Remover dos favoritos' : 'Favoritar'}" aria-pressed="${favorites.includes(p.id)}">${heartIcon(favorites.includes(p.id))}</button>
          </div>
        </div>
        <p class="muted">${esc(settings?.pickup_delivery || '')}</p>
      </div>
    </div>`);
}

export function bagView({ products, settings, bag }) {
  const items = bag.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  const total = items.reduce((sum, p) => sum + Number(p.price || 0), 0);
  const lines = items.map((p) => `• ${p.title} (Tam. ${p.size}) — ${money(p.price)}`).join('\n');
  const message = `Oi! Vi a ${settings?.store_name || 'Arara da Keila'} e quero comprar:\n${lines}\nTotal: ${money(total)}. Ainda estão disponíveis?`;
  return modal('Sua sacola', `
    <h1 class="modal-title">Sua sacola</h1>
    ${items.length ? `
      <ul class="bag-list">${items.map((p) => `
        <li>
          ${p.photos?.[0] ? `<img src="${esc(photoUrl(p.photos[0]))}" alt="" />` : '<span class="bag-no-photo"></span>'}
          <div class="bag-item-info"><a href="#/peca/${esc(p.id)}">${esc(p.title)}</a><p class="muted">Tam. ${esc(p.size)} · ${esc(p.condition)}</p></div>
          <strong class="bag-item-price">${money(p.price)}</strong>
          <button class="icon-btn" data-action="toggle-bag" data-id="${esc(p.id)}" aria-label="Remover ${esc(p.title)} da sacola">✕</button>
        </li>`).join('')}
      </ul>
      <div class="bag-total-box"><span>Total do desapego</span><strong>${money(total)}</strong></div>
      <a class="btn btn-whats btn-block" data-action="buy-bag" href="${esc(waLink(settings, message))}" target="_blank" rel="noopener">Comprar pelo WhatsApp</a>
      <label class="copy-message">Mensagem pronta (se precisar colar na mão)
        <textarea id="bag-message" readonly rows="4">${esc(message)}</textarea>
      </label>
      <button type="button" class="btn btn-ghost btn-block" data-action="copy-message">Copiar mensagem</button>
      <p class="muted">A mensagem já vai pronta com as peças e o total. Pagamento e entrega são combinados na conversa.</p>`
    : emptyState('Sacola vazia', 'Garimpe uma peça e adicione aqui.', '<a class="btn btn-primary" href="#/">Ir ao garimpo</a>')}`);
}

export function favoritesView({ products, favorites, settings, bag = [] }) {
  const items = favorites.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  return `
  <section class="section">
    <div class="section-head"><h2>Favoritas</h2><p class="muted">${items.length} peça(s)</p></div>
    ${items.length
      ? `<div class="grid">${items.map((p) => productCard(p, { favorite: true, inBag: bag.includes(p.id), settings })).join('')}</div>`
      : emptyState('Nada nesse cabide', 'Toque no coração de uma peça para guardar aqui.', '<a class="btn btn-primary" href="#/">Ir ao garimpo</a>')}
  </section>`;
}
