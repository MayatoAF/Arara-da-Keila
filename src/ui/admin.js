import { esc, money, photoUrl, STATUSES, CATEGORIES, SIZES, CONDITIONS } from '../lib/util.js';
import { statusBadge, emptyState } from './components.js';

export function adminShell({ route, user, isDemo, content }) {
  const link = (href, label, key) => `<a href="${href}" class="${route === key ? 'active' : ''}">${label}</a>`;
  return `
  <section class="admin">
    <aside class="admin-side">
      <h1>Dashboard</h1>
      <p class="muted">${esc(user?.email || '')}${isDemo ? ' · demonstração local' : ''}</p>
      <nav aria-label="Dashboard">
        ${link('#/admin', 'Visão geral', 'dashboard')}
        ${link('#/admin/produtos', 'Publicações', 'products')}
        ${link('#/admin/novo', 'Nova peça', 'new')}
        ${link('#/admin/interesses', 'Interesses', 'interests')}
        ${link('#/admin/config', 'Configurações', 'settings')}
        <a href="#/">Ver a loja</a>
        <button class="link-btn" data-action="sign-out">Sair</button>
      </nav>
    </aside>
    <div class="admin-main">${content}</div>
  </section>`;
}

export function loginView({ isDemo, error }) {
  return `
  <section class="section narrow">
    <div class="panel">
      <h1>Área da Keila</h1>
      ${isDemo
        ? `<p>Você está no <strong>modo demonstração local</strong>: sem Supabase conectado, o dashboard abre neste aparelho para testar tudo. Na loja ao vivo, aqui entra o login com e-mail e senha da Keila.</p>
           <button class="btn btn-primary btn-block" data-action="demo-sign-in">Entrar na demonstração</button>`
        : `<form id="login-form" class="form">
             <label>E-mail<input type="email" name="email" required autocomplete="username" /></label>
             <label>Senha<input type="password" name="password" required autocomplete="current-password" /></label>
             ${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}
             <button class="btn btn-primary btn-block" type="submit">Entrar</button>
           </form>`}
    </div>
  </section>`;
}

const bar = (label, value, max) => `
  <div class="bar-row"><span>${esc(label)}</span>
    <div class="bar"><i style="width:${max ? Math.round((value / max) * 100) : 0}%"></i></div>
    <strong>${value}</strong></div>`;

export function dashboardView({ products, interests, isDemo }) {
  const by = (s) => products.filter((p) => p.status === s);
  const sum = (list) => list.reduce((a, p) => a + Number(p.price || 0), 0);
  const cats = CATEGORIES.map((c) => [c, products.filter((p) => p.category === c).length]).filter(([, n]) => n);
  const maxCat = Math.max(1, ...cats.map(([, n]) => n));
  const maxStatus = Math.max(1, ...Object.keys(STATUSES).map((s) => by(s).length));
  return `
    <div class="section-head"><h2>Visão geral</h2><a class="btn btn-primary" href="#/admin/novo">+ Nova peça</a></div>
    <div class="kpis">
      <article><span>Publicadas</span><strong>${by('published').length}</strong></article>
      <article><span>Rascunhos</span><strong>${by('draft').length}</strong></article>
      <article><span>Reservadas</span><strong>${by('reserved').length}</strong></article>
      <article><span>Vendidas</span><strong>${by('sold').length}</strong></article>
      <article><span>Valor em estoque</span><strong>${money(sum([...by('published'), ...by('reserved')]))}</strong></article>
      <article><span>Valor vendido</span><strong>${money(sum(by('sold')))}</strong></article>
      <article><span>Interesses no WhatsApp</span><strong>${interests.length}</strong></article>
    </div>
    <div class="panels">
      <div class="panel"><h3>Peças por status</h3>${Object.keys(STATUSES).map((s) => bar(STATUSES[s], by(s).length, maxStatus)).join('')}</div>
      <div class="panel"><h3>Peças por categoria</h3>${cats.length ? cats.map(([c, n]) => bar(c, n, maxCat)).join('') : '<p class="muted">Nenhuma peça ainda.</p>'}</div>
    </div>
    ${isDemo ? `<div class="panel danger-zone"><h3>Demonstração local</h3>
      <p>Os dados de exemplo vivem só neste aparelho.</p>
      <div class="actions">
        <button class="btn btn-ghost" data-action="restore-demo">Restaurar peças de exemplo</button>
        <button class="btn btn-danger" data-action="clear-demo">Limpar a demo (arara vazia)</button>
      </div></div>` : ''}`;
}

export function productsView({ products, query, status }) {
  const list = products.filter((p) =>
    (!status || p.status === status) &&
    (!query || p.title.toLowerCase().includes(query.toLowerCase())));
  return `
    <div class="section-head"><h2>Publicações</h2><a class="btn btn-primary" href="#/admin/novo">+ Nova peça</a></div>
    <form class="filters" id="admin-filters">
      <label>Buscar<input type="search" name="q" value="${esc(query)}" placeholder="Nome da peça" /></label>
      <label>Status<select name="status"><option value="">Todos</option>
        ${Object.entries(STATUSES).map(([v, l]) => `<option value="${v}" ${status === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select></label>
    </form>
    ${list.length ? `<div class="table-wrap"><table class="table">
      <thead><tr><th>Peça</th><th>Status</th><th>Preço</th><th>Ações</th></tr></thead>
      <tbody>${list.map((p) => `<tr>
        <td><div class="row-product">${p.photos?.[0] ? `<img src="${esc(photoUrl(p.photos[0]))}" alt="" />` : ''}
          <div><strong>${esc(p.title)}</strong><p class="muted">${esc(p.category)} · Tam. ${esc(p.size)}</p></div></div></td>
        <td>${statusBadge(p.status)}</td>
        <td>${money(p.price)}</td>
        <td><div class="row-actions">
          <a class="btn btn-small" href="#/admin/editar/${esc(p.id)}">Editar</a>
          <button class="btn btn-small btn-ghost" data-action="duplicate" data-id="${esc(p.id)}">Duplicar</button>
          ${p.status === 'draft' ? `<button class="btn btn-small btn-primary" data-action="set-status" data-id="${esc(p.id)}" data-status="published">Publicar</button>` : ''}
          ${p.status === 'published' ? `<button class="btn btn-small btn-ghost" data-action="set-status" data-id="${esc(p.id)}" data-status="reserved">Reservar</button>
          <button class="btn btn-small btn-ghost" data-action="set-status" data-id="${esc(p.id)}" data-status="sold">Vender</button>` : ''}
          ${p.status === 'reserved' ? `<button class="btn btn-small btn-primary" data-action="set-status" data-id="${esc(p.id)}" data-status="sold">Vender</button>
          <button class="btn btn-small btn-ghost" data-action="set-status" data-id="${esc(p.id)}" data-status="published">Liberar</button>` : ''}
          ${p.status === 'sold' ? `<button class="btn btn-small btn-ghost" data-action="set-status" data-id="${esc(p.id)}" data-status="published">Republicar</button>` : ''}
          <button class="btn btn-small btn-danger" data-action="delete" data-id="${esc(p.id)}">Excluir</button>
        </div></td></tr>`).join('')}
      </tbody></table></div>`
    : emptyState('Nenhuma publicação aqui', 'Crie a primeira peça ou ajuste a busca.', '<a class="btn btn-primary" href="#/admin/novo">Nova peça</a>')}`;
}

const sel = (name, items, current) =>
  `<select name="${name}">${items.map((i) => `<option ${i === current ? 'selected' : ''}>${esc(i)}</option>`).join('')}</select>`;

export function productFormView({ product: p, photoItems, error }) {
  return `
    <div class="section-head"><h2>${p.id ? 'Editar peça' : 'Nova peça'}</h2><a href="#/admin/produtos">← Publicações</a></div>
    <form id="product-form" class="form panel">
      <label>Título<input name="title" required maxlength="90" value="${esc(p.title || '')}" placeholder="Ex.: Vestido midi floral" /></label>
      <div class="form-grid">
        <label>Categoria${sel('category', CATEGORIES, p.category)}</label>
        <label>Tamanho${sel('size', SIZES, p.size)}</label>
        <label>Estado${sel('condition', CONDITIONS, p.condition)}</label>
        <label>Status<select name="status">${Object.entries(STATUSES).map(([v, l]) =>
          `<option value="${v}" ${p.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Preço (R$)<input name="price" type="number" min="0.01" step="0.01" required value="${esc(p.price ?? '')}" /></label>
        <label>Preço antigo (opcional)<input name="old_price" type="number" min="0" step="0.01" value="${esc(p.old_price ?? '')}" /></label>
      </div>
      <label>Descrição<textarea name="description" rows="4" maxlength="1200" placeholder="Tecido, caimento, detalhes, qualquer marquinha…">${esc(p.description || '')}</textarea></label>
      <label>Medidas (opcional)<input name="measures" maxlength="160" value="${esc(p.measures || '')}" placeholder="Ex.: busto 92 cm, comprimento 105 cm" /></label>
      <label class="check"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''} /> Destaque na página inicial</label>

      <fieldset class="photos-field">
        <legend>Fotos (até 8 — a primeira é a capa)</legend>
        <div class="photo-grid">
          ${photoItems.map((item, i) => `
            <figure class="photo-item">
              <img src="${esc(item.preview)}" alt="Foto ${i + 1}" />
              ${i === 0 ? '<figcaption>Capa</figcaption>' : ''}
              <div class="photo-actions">
                <button type="button" data-action="photo-left" data-index="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Mover foto ${i + 1} para a esquerda">←</button>
                <button type="button" data-action="photo-right" data-index="${i}" ${i === photoItems.length - 1 ? 'disabled' : ''} aria-label="Mover foto ${i + 1} para a direita">→</button>
                <button type="button" data-action="photo-remove" data-index="${i}" aria-label="Remover foto ${i + 1}">✕</button>
              </div>
            </figure>`).join('')}
        </div>
        <label class="upload">Adicionar fotos
          <input type="file" id="photo-input" accept="image/*" multiple ${photoItems.length >= 8 ? 'disabled' : ''} />
        </label>
        <p class="muted">As fotos são comprimidas automaticamente antes de salvar, para caber no plano gratuito.</p>
      </fieldset>
      ${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}
      <div class="actions">
        <button class="btn btn-primary" type="submit" name="intent" value="save">Salvar</button>
        <button class="btn" type="submit" name="intent" value="publish">Salvar e publicar</button>
        <a class="btn btn-ghost" href="#/admin/produtos">Cancelar</a>
      </div>
    </form>`;
}

export function settingsView({ settings: s, error }) {
  return `
    <div class="section-head"><h2>Configurações da loja</h2></div>
    <form id="settings-form" class="form panel">
      <label>Nome da loja<input name="store_name" required value="${esc(s.store_name || '')}" /></label>
      <label>WhatsApp (com DDD)<input name="whatsapp" required inputmode="tel" value="${esc(s.whatsapp || '')}" placeholder="51 98343-9093" /></label>
      <label>Instagram (opcional)<input name="instagram" value="${esc(s.instagram || '')}" placeholder="@arara.da.keila" /></label>
      <label>Aviso no topo da loja<input name="notice" maxlength="140" value="${esc(s.notice || '')}" /></label>
      <label>Pagamento / Pix<textarea name="pix" rows="2">${esc(s.pix || '')}</textarea></label>
      <label>Retirada e entrega<textarea name="pickup_delivery" rows="2">${esc(s.pickup_delivery || '')}</textarea></label>
      ${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}
      <button class="btn btn-primary" type="submit">Salvar configurações</button>
    </form>`;
}

export function interestsView({ interests }) {
  return `
    <div class="section-head"><h2>Interesses de compra</h2></div>
    <p class="muted">Cliques no botão de WhatsApp. Não é pedido pago — é o sinal de que alguém chamou para comprar.</p>
    ${interests.length ? `<div class="table-wrap"><table class="table">
      <thead><tr><th>Quando</th><th>Peça</th><th>Total</th><th>Origem</th></tr></thead>
      <tbody>${interests.map((i) => `<tr>
        <td>${new Date(i.created_at).toLocaleString('pt-BR')}</td>
        <td>${esc(i.product_title)}</td><td>${money(i.total)}</td>
        <td>${i.source === 'bag' ? 'Sacola' : 'Peça'}</td></tr>`).join('')}
      </tbody></table></div>`
    : emptyState('Nenhum interesse ainda', 'Quando alguém clicar para comprar no WhatsApp, aparece aqui.')}`;
}
