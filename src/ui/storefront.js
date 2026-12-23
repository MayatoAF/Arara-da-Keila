import { esc, money, photoUrl, waLink, CATEGORIES, SIZES, CONDITIONS } from '../lib/util.js';
import { productCard, emptyState, statusBadge } from './components.js';

export function applyFilters(products, f) {
  let list = products.filter((p) => {
    if (f.q && !`${p.title} ${p.category} ${p.description || ''}`.toLowerCase().includes(f.q.toLowerCase())) return false;
    if (f.category && p.category !== f.category) return false;
    if (f.size && p.size !== f.size) return false;
    if (f.condition && p.condition !== f.condition) return false;
    if (f.maxPrice && Number(p.price) > Number(f.maxPrice)) return false;
    if (!f.showSold && p.status === 'sold') return false;
    return true;
  });
  if (f.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (f.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return list;
}

const options = (items, current, allLabel) =>
  `<option value="">${allLabel}</option>` + items.map((i) => `<option ${i === current ? 'selected' : ''}>${esc(i)}</option>`).join('');

export function homeView({ products, settings, filters, favorites }) {
  const featured = products.filter((p) => p.featured && p.status === 'published');
  const list = applyFilters(products, filters);
  return `
  <section class="hero">
    <div class="hero-text">
      <p class="eyebrow">Brechó de desapego</p>
      <h1>Peças únicas esperando um novo cabide.</h1>
      <p>Garimpe com calma: cada peça é única, revisada e com preço de desapego. Gostou? A compra é direto no WhatsApp da loja.</p>
      <a class="btn btn-primary" href="#garimpo">Começar o garimpo</a>
    </div>
    <div class="hero-art" aria-hidden="true">
      <svg viewBox="0 0 200 150" width="170" height="128" fill="none" stroke="#e9c46a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M100 18a16 16 0 1 1 16 16c-10 0-16 6-16 16"/><path d="M100 50 22 112a9 9 0 0 0 6 16h144a9 9 0 0 0 6-16L100 50z"/>
      </svg><span>Arara da Keila</span></div>
  </section>

  ${featured.length ? `<section class="section"><div class="section-head"><h2>Destaques da arara</h2></div>
    <div class="grid">${featured.map((p) => productCard(p, { favorite: favorites.includes(p.id) })).join('')}</div></section>` : ''}

  <section class="section" id="garimpo">
    <div class="section-head"><h2>Garimpo</h2><p class="muted">${list.length} peça(s) encontrada(s)</p></div>
    <form class="filters" id="filters" aria-label="Buscar e filtrar peças">
      <label>Buscar<input type="search" name="q" value="${esc(filters.q)}" placeholder="Ex.: vestido, jeans…" /></label>
      <label>Categoria<select name="category">${options(CATEGORIES, filters.category, 'Todas')}</select></label>
      <label>Tamanho<select name="size">${options(SIZES, filters.size, 'Todos')}</select></label>
      <label>Estado<select name="condition">${options(CONDITIONS, filters.condition, 'Todos')}</select></label>
      <label>Até (R$)<input type="number" name="maxPrice" min="0" step="1" value="${esc(filters.maxPrice)}" placeholder="Sem limite" /></label>
      <label>Ordenar<select name="sort">
        <option value="recent" ${filters.sort === 'recent' ? 'selected' : ''}>Mais recentes</option>
        <option value="price-asc" ${filters.sort === 'price-asc' ? 'selected' : ''}>Menor preço</option>
        <option value="price-desc" ${filters.sort === 'price-desc' ? 'selected' : ''}>Maior preço</option>
      </select></label>
      <label class="check"><input type="checkbox" name="showSold" ${filters.showSold ? 'checked' : ''} /> Mostrar vendidas</label>
    </form>
    ${list.length
      ? `<div class="grid">${list.map((p) => productCard(p, { favorite: favorites.includes(p.id) })).join('')}</div>`
      : emptyState('Nada por aqui com esses filtros', 'Tente limpar a busca ou escolher outra categoria.')}
  </section>

  <section class="section" id="como-funciona">
    <div class="section-head"><h2>Como funciona</h2></div>
    <div class="steps">
      <article><strong>1. Garimpe</strong><p>Escolha suas peças favoritas e monte a sacola.</p></article>
      <article><strong>2. Chame no WhatsApp</strong><p>O botão de compra já leva a mensagem pronta com as peças e o total.</p></article>
      <article><strong>3. Combine e receba</strong><p>${esc(settings?.pix || 'Pagamento combinado no WhatsApp.')} ${esc(settings?.pickup_delivery || '')}</p></article>
    </div>
  </section>

  <section class="section about">
    <div class="section-head"><h2>Sobre a Arara</h2></div>
    <p>A ${esc(settings?.store_name || 'Arara da Keila')} é o desapego da Keila: roupas dela, em bom estado, procurando novas donas. Peça única significa exatamente isso — quando vende, sai da arara.</p>
  </section>

  <section class="section">
    <div class="section-head"><h2>Perguntas frequentes</h2></div>
    <details><summary>Como pago?</summary><p>${esc(settings?.pix || 'Combinamos no WhatsApp, geralmente Pix.')}</p></details>
    <details><summary>Como recebo?</summary><p>${esc(settings?.pickup_delivery || 'Combinamos retirada ou entrega no WhatsApp.')}</p></details>
    <details><summary>Posso reservar?</summary><p>Chame no WhatsApp e combine. Peça reservada aparece marcada na vitrine.</p></details>
    <details><summary>E se não servir?</summary><p>Confira tamanho e medidas no anúncio e tire dúvidas antes de fechar; por ser desapego de peça única, trocas são combinadas caso a caso.</p></details>
  </section>`;
}

export function detailView({ product: p, settings, favorites, bag, photoIndex }) {
  if (!p) return emptyState('Peça não encontrada', 'Ela pode ter sido removida da arara.', '<a class="btn" href="#/">Voltar ao garimpo</a>');
  const photos = (p.photos || []).map(photoUrl).filter(Boolean);
  const idx = Math.min(photoIndex, Math.max(0, photos.length - 1));
  const message = `Oi! Vi a ${settings?.store_name || 'Arara da Keila'} e quero comprar: ${p.title} (Tam. ${p.size}) por ${money(p.price)}. Ainda está disponível?`;
  const canBuy = p.status === 'published';
  return `
  <p><a href="#/">← Voltar ao garimpo</a></p>
  <section class="detail">
    <div class="gallery">
      <div class="gallery-main">
        ${photos.length ? `<img src="${esc(photos[idx])}" alt="${esc(p.title)} — foto ${idx + 1} de ${photos.length}" />` : '<span class="no-photo">Sem foto</span>'}
        ${photos.length > 1 ? `
          <button class="gallery-btn prev" data-action="photo-prev" aria-label="Foto anterior">‹</button>
          <button class="gallery-btn next" data-action="photo-next" aria-label="Próxima foto">›</button>
          <span class="gallery-count">${idx + 1}/${photos.length}</span>` : ''}
      </div>
      ${photos.length > 1 ? `<div class="thumbs">${photos.map((src, i) =>
        `<button data-action="photo-go" data-index="${i}" class="${i === idx ? 'active' : ''}" aria-label="Ver foto ${i + 1}"><img src="${esc(src)}" alt="" /></button>`).join('')}</div>` : ''}
    </div>
    <div class="detail-info">
      <div class="card-top"><h1>${esc(p.title)}</h1>${statusBadge(p.status)}</div>
      <p class="price big">${money(p.price)} ${p.old_price ? `<s>${money(p.old_price)}</s>` : ''}</p>
      <dl class="specs">
        <div><dt>Categoria</dt><dd>${esc(p.category)}</dd></div>
        <div><dt>Tamanho</dt><dd>${esc(p.size)}</dd></div>
        <div><dt>Estado</dt><dd>${esc(p.condition)}</dd></div>
        ${p.measures ? `<div><dt>Medidas</dt><dd>${esc(p.measures)}</dd></div>` : ''}
      </dl>
      <p>${esc(p.description || '')}</p>
      <div class="actions">
        ${canBuy ? `<a class="btn btn-whats" data-action="buy-one" data-id="${esc(p.id)}" href="${esc(waLink(settings, message))}" target="_blank" rel="noopener">Comprar no WhatsApp</a>` : `<button class="btn" disabled>${p.status === 'reserved' ? 'Peça reservada' : 'Peça vendida'}</button>`}
        <button class="btn btn-ghost" data-action="toggle-bag" data-id="${esc(p.id)}" ${canBuy ? '' : 'disabled'}>${bag.includes(p.id) ? 'Remover da sacola' : 'Adicionar à sacola'}</button>
        <button class="btn btn-ghost" data-action="toggle-fav" data-id="${esc(p.id)}" aria-pressed="${favorites.includes(p.id)}">${favorites.includes(p.id) ? '♥ Favoritada' : '♡ Favoritar'}</button>
      </div>
      <p class="muted">${esc(settings?.pickup_delivery || '')}</p>
    </div>
  </section>`;
}

export function bagView({ products, settings, bag }) {
  const items = bag.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  const total = items.reduce((sum, p) => sum + Number(p.price || 0), 0);
  const lines = items.map((p) => `• ${p.title} (Tam. ${p.size}) — ${money(p.price)}`).join('\n');
  const message = `Oi! Vi a ${settings?.store_name || 'Arara da Keila'} e quero comprar:\n${lines}\nTotal: ${money(total)}. Ainda estão disponíveis?`;
  return `
  <section class="section narrow">
    <div class="section-head"><h1>Sua sacola</h1></div>
    ${items.length ? `
      <ul class="bag-list">${items.map((p) => `
        <li>
          ${p.photos?.[0] ? `<img src="${esc(photoUrl(p.photos[0]))}" alt="" />` : ''}
          <div><a href="#/peca/${esc(p.id)}">${esc(p.title)}</a><p class="muted">Tam. ${esc(p.size)} · ${esc(p.condition)}</p></div>
          <strong>${money(p.price)}</strong>
          <button class="icon-btn" data-action="toggle-bag" data-id="${esc(p.id)}" aria-label="Remover ${esc(p.title)} da sacola">✕</button>
        </li>`).join('')}
      </ul>
      <p class="bag-total">Total <strong>${money(total)}</strong></p>
      <a class="btn btn-whats btn-block" data-action="buy-bag" href="${esc(waLink(settings, message))}" target="_blank" rel="noopener">Comprar pelo WhatsApp</a>
      <p class="muted">A mensagem já vai pronta com as peças e o total. Pagamento e entrega são combinados na conversa.</p>`
    : emptyState('Sacola vazia', 'Garimpe uma peça e adicione aqui.', '<a class="btn btn-primary" href="#/">Ir ao garimpo</a>')}
  </section>`;
}

export function favoritesView({ products, favorites }) {
  const items = favorites.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  return `
  <section class="section">
    <div class="section-head"><h1>Favoritos</h1></div>
    ${items.length
      ? `<div class="grid">${items.map((p) => productCard(p, { favorite: true })).join('')}</div>`
      : emptyState('Nenhum favorito ainda', 'Toque no coração de uma peça para guardar aqui.', '<a class="btn btn-primary" href="#/">Ir ao garimpo</a>')}
  </section>`;
}
