import './styles.css';
import { store, IS_DEMO } from './store/index.js';
import { safeStorage, toast, photoUrl, onlyDigits } from './lib/util.js';
import { header, footer, bagBar } from './ui/components.js';
import { homeView, detailView, bagView, favoritesView } from './ui/storefront.js';
import { adminShell, loginView, dashboardView, productsView, productFormView, settingsView, interestsView, usersView } from './ui/admin.js';

const app = document.getElementById('app');

const state = {
  settings: null,
  publicProducts: [],
  allProducts: [],
  interests: [],
  user: null,
  isAdmin: false,
  bag: safeStorage.get('arara_bag', []),
  favorites: safeStorage.get('arara_favorites', []),
  filters: { q: '', category: '', size: '', condition: '', maxPrice: '', sort: 'featured', showSold: false, favOnly: false },
  adminQuery: '',
  adminStatus: '',
  photoIndex: 0,
  form: null, // { product, photoItems: [{preview, saved?|file?}], error }
  loginError: '',
  settingsError: '',
  users: [],
  usersError: '',
  usersLoading: false,
  usersLoaded: false,
  editingUserId: null,
  loaded: false,
  loadError: '',
};

function parseRoute() {
  const hash = location.hash.replace(/^#/, '') || '/';
  const [path] = hash.split('#');
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'peca') return { name: 'detail', id: decodeURIComponent(parts[1] || '') };
  if (parts[0] === 'sacola') return { name: 'bag' };
  if (parts[0] === 'favoritos') return { name: 'favorites' };
  if (parts[0] === 'admin') {
    if (parts[1] === 'produtos') return { name: 'admin-products' };
    if (parts[1] === 'novo') return { name: 'admin-new' };
    if (parts[1] === 'editar') return { name: 'admin-edit', id: decodeURIComponent(parts[2] || '') };
    if (parts[1] === 'config') return { name: 'admin-settings' };
    if (parts[1] === 'interesses') return { name: 'admin-interests' };
    if (parts[1] === 'usuarios') return { name: 'admin-users' };
    return { name: 'admin' };
  }
  return { name: 'home' };
}

async function refreshPublic() {
  state.settings = await store.getSettings();
  state.publicProducts = await store.listPublic();
}
async function refreshAdmin() {
  state.allProducts = await store.listAll();
  state.interests = await store.listInterests().catch(() => []);
}

async function loadUsers() {
  state.usersLoading = true;
  state.usersError = '';
  try {
    const data = await store.users('list');
    state.users = data.users || [];
    state.usersError = '';
    state.usersLoaded = true;
  } catch (err) { state.usersError = err.message; }
  state.usersLoading = false;
  render();
}

function persistLocal() {
  safeStorage.set('arara_bag', state.bag);
  safeStorage.set('arara_favorites', state.favorites);
}

function render() {
  const route = parseRoute();
  document.body.classList.toggle('modal-open', route.name === 'detail' || route.name === 'bag');
  let content = '';
  const isAdminRoute = route.name.startsWith('admin');

  if (state.loadError) {
    content = `<section class="section narrow"><div class="panel">
      <h1>Ops, algo falhou ao abrir a loja</h1>
      <p>${state.loadError}</p>
      <button class="btn btn-primary" onclick="location.reload()">Recarregar a loja</button></div></section>`;
  } else if (!state.loaded) {
    content = '<section class="section narrow"><p class="muted">Abrindo a arara…</p></section>';
  } else if (route.name === 'home' || route.name === 'detail' || route.name === 'bag') {
    content = homeView({ products: state.publicProducts, settings: state.settings, filters: state.filters, favorites: state.favorites, bag: state.bag });
    if (route.name === 'detail') {
      const product = state.publicProducts.find((p) => p.id === route.id)
        || (state.isAdmin ? state.allProducts.find((p) => p.id === route.id) : null);
      content += detailView({ product, settings: state.settings, favorites: state.favorites, bag: state.bag, photoIndex: state.photoIndex });
    } else if (route.name === 'bag') {
      content += bagView({ products: state.publicProducts, settings: state.settings, bag: state.bag });
    }
  } else if (route.name === 'favorites') {
    content = favoritesView({ products: state.publicProducts, favorites: state.favorites, settings: state.settings, bag: state.bag });
  } else if (isAdminRoute) {
    if (!state.user || !state.isAdmin) {
      content = state.user && !state.isAdmin
        ? `<section class="section narrow"><div class="panel"><h1>Sem permissão</h1>
           <p>Este e-mail não está na lista de administradoras da loja.</p>
           <button class="btn" data-action="sign-out">Sair</button></div></section>`
        : loginView({ isDemo: IS_DEMO, error: state.loginError });
    } else {
      let inner = '';
      let key = 'dashboard';
      if (route.name === 'admin') inner = dashboardView({ products: state.allProducts, interests: state.interests, isDemo: IS_DEMO });
      else if (route.name === 'admin-products') { key = 'products'; inner = productsView({ products: state.allProducts, query: state.adminQuery, status: state.adminStatus }); }
      else if (route.name === 'admin-new' || route.name === 'admin-edit') {
        key = route.name === 'admin-new' ? 'new' : 'products';
        ensureForm(route);
        inner = productFormView({ product: state.form.product, photoItems: state.form.photoItems, error: state.form.error });
      } else if (route.name === 'admin-settings') { key = 'settings'; inner = settingsView({ settings: state.settings || {}, error: state.settingsError }); }
      else if (route.name === 'admin-interests') { key = 'interests'; inner = interestsView({ interests: state.interests }); }
      else if (route.name === 'admin-users') {
        key = 'users';
        if (!IS_DEMO && !state.usersLoaded && !state.usersLoading) loadUsers();
        inner = usersView({ users: state.users, isDemo: IS_DEMO, error: state.usersError, loading: state.usersLoading, editingId: state.editingUserId, currentEmail: state.user?.email });
      }
      content = adminShell({ route: key, user: state.user, isDemo: IS_DEMO, content: inner });
    }
  }

  app.innerHTML = `
    ${header({ settings: state.settings, bagCount: state.bag.length, isDemo: IS_DEMO, user: state.user, isAdmin: state.isAdmin })}
    <main class="container">${content}</main>
    ${footer({ settings: state.settings })}
    ${!isAdminRoute && route.name !== 'bag'
      ? bagBar({ items: state.bag.map((id) => state.publicProducts.find((p) => p.id === id)).filter(Boolean) })
      : ''}`;
  bindForms(route);
}

function ensureForm(route) {
  const wantedId = route.name === 'admin-edit' ? route.id : null;
  if (state.form && state.form.forId === wantedId) return;
  const product = wantedId
    ? { ...(state.allProducts.find((p) => p.id === wantedId) || {}) }
    : { title: '', category: 'Vestidos', size: 'M', condition: 'Seminova', status: 'draft', price: '', old_price: '', description: '', measures: '', featured: false, photos: [] };
  state.form = {
    forId: wantedId,
    product,
    photoItems: (product.photos || []).map((photo) => ({ preview: photoUrl(photo), saved: photo })),
    error: '',
  };
}

function bindForms(route) {
  const filters = document.getElementById('filters');
  if (filters) {
    filters.addEventListener('input', () => {
      const data = new FormData(filters);
      state.filters = {
        q: data.get('q') || '', category: data.get('category') || '', size: data.get('size') || '',
        condition: data.get('condition') || '', maxPrice: data.get('maxPrice') || '',
        sort: data.get('sort') || 'featured', showSold: data.get('showSold') === 'on',
        favOnly: data.get('favOnly') === 'on',
      };
      const active = document.activeElement;
      const name = active?.name;
      const pos = active?.selectionStart;
      render();
      const next = document.querySelector(`#filters [name="${name}"]`);
      if (next) { next.focus(); if (pos != null && next.setSelectionRange) next.setSelectionRange(pos, pos); }
    });
    filters.addEventListener('submit', (e) => e.preventDefault());
  }

  const adminFilters = document.getElementById('admin-filters');
  if (adminFilters) {
    adminFilters.addEventListener('input', () => {
      const data = new FormData(adminFilters);
      state.adminQuery = data.get('q') || '';
      state.adminStatus = data.get('status') || '';
      const name = document.activeElement?.name;
      render();
      document.querySelector(`#admin-filters [name="${name}"]`)?.focus();
    });
    adminFilters.addEventListener('submit', (e) => e.preventDefault());
  }

  const login = document.getElementById('login-form');
  if (login) login.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(login);
    try {
      state.user = await store.auth.signIn(data.get('email'), data.get('password'));
      state.isAdmin = await store.auth.isAdmin(state.user);
      state.loginError = '';
      if (state.isAdmin) await refreshAdmin();
    } catch (err) { state.loginError = err.message; }
    render();
  });

  const photoInput = document.getElementById('photo-input');
  if (photoInput) photoInput.addEventListener('change', () => {
    const files = [...photoInput.files];
    for (const file of files) {
      if (state.form.photoItems.length >= 8) { toast('Máximo de 8 fotos por peça.'); break; }
      state.form.photoItems.push({ preview: URL.createObjectURL(file), file });
    }
    syncFormFromDom();
    render();
  });

  const productForm = document.getElementById('product-form');
  if (productForm) productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    syncFormFromDom();
    const intent = e.submitter?.value;
    const p = { ...state.form.product };
    if (intent === 'publish') p.status = 'published';
    const files = [];
    p.photos = state.form.photoItems.map((item) => {
      if (item.saved) return item.saved;
      files.push(item.file);
      return { pending: files.length - 1 };
    });
    try {
      await store.saveProduct(p, files);
      state.form = null;
      await Promise.all([refreshPublic(), refreshAdmin()]);
      toast(intent === 'publish' ? 'Peça publicada na vitrine.' : 'Peça salva.');
      location.hash = '#/admin/produtos';
    } catch (err) {
      state.form.error = err.message;
      render();
    }
  });

  const settingsForm = document.getElementById('settings-form');
  if (settingsForm) settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(settingsForm);
    const whatsapp = onlyDigits(data.get('whatsapp'));
    const settings = {
      ...state.settings,
      store_name: data.get('store_name'),
      whatsapp: whatsapp.length <= 11 ? `55${whatsapp}` : whatsapp,
      instagram: data.get('instagram') || '',
      notice: data.get('notice') || '',
      pix: data.get('pix') || '',
      pickup_delivery: data.get('pickup_delivery') || '',
    };
    try {
      state.settings = await store.saveSettings(settings);
      state.settingsError = '';
      toast('Configurações salvas. A vitrine já reflete.');
    } catch (err) { state.settingsError = err.message; }
    render();
  });

  const createUser = document.getElementById('create-user-form');
  if (createUser) createUser.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(createUser);
    try {
      await store.users('create', {
        email: data.get('email'), password: data.get('password'),
        make_admin: data.get('make_admin') === 'on',
      });
      toast('Usuário cadastrado.');
      state.usersLoaded = false;
      await loadUsers();
    } catch (err) { state.usersError = err.message; render(); }
  });

  document.querySelectorAll('.user-edit-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(form);
      try {
        await store.users('update', {
          id: form.dataset.id, email: data.get('email'),
          password: data.get('password') || undefined,
          is_admin: data.get('is_admin') === 'on',
        });
        toast('Usuário atualizado.');
        state.editingUserId = null;
        state.usersLoaded = false;
        await loadUsers();
      } catch (err) { state.usersError = err.message; render(); }
    });
  });
}

// Mantém o que foi digitado ao reordenar/remover fotos (a tela é redesenhada).
function syncFormFromDom() {
  const form = document.getElementById('product-form');
  if (!form || !state.form) return;
  const data = new FormData(form);
  Object.assign(state.form.product, {
    title: data.get('title'), category: data.get('category'), size: data.get('size'),
    condition: data.get('condition'), status: data.get('status'),
    price: Number(data.get('price')) || '',
    old_price: data.get('old_price') ? Number(data.get('old_price')) : null,
    description: data.get('description'), measures: data.get('measures'),
    featured: data.get('featured') === 'on',
  });
}

async function recordInterest(product, source, total) {
  try {
    await store.addInterest({ product_id: IS_DEMO ? null : product?.id, product_title: product?.title || 'Sacola', total, source });
    if (state.isAdmin) state.interests = await store.listInterests().catch(() => state.interests);
  } catch { /* interesse é bônus; nunca bloqueia a compra */ }
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const { action, id } = el.dataset;

  if (action === 'close-modal') {
    if (e.target === el) location.hash = '#/';
  } else if (action === 'filter-category') {
    state.filters.category = el.dataset.value || '';
    render();
  } else if (action === 'filter-size') {
    state.filters.size = el.dataset.value || '';
    render();
  } else if (action === 'filter-favorites') {
    state.filters.favOnly = !state.filters.favOnly;
    render();
  } else if (action === 'filter-hide-sold') {
    state.filters.showSold = !state.filters.showSold;
    render();
  } else if (action === 'clear-filters') {
    state.filters = { q: '', category: '', size: '', condition: '', maxPrice: '', sort: 'featured', showSold: false, favOnly: false };
    render();
  } else if (action === 'copy-message') {
    const field = document.getElementById('bag-message');
    if (field) {
      field.select();
      try { await navigator.clipboard.writeText(field.value); toast('Mensagem copiada.'); }
      catch { document.execCommand?.('copy'); toast('Mensagem selecionada — é só copiar.'); }
    }
  } else if (action === 'toggle-fav') {
    state.favorites = state.favorites.includes(id) ? state.favorites.filter((f) => f !== id) : [...state.favorites, id];
    persistLocal(); render();
  } else if (action === 'toggle-bag') {
    state.bag = state.bag.includes(id) ? state.bag.filter((b) => b !== id) : [...state.bag, id];
    persistLocal(); render();
    toast(state.bag.includes(id) ? 'Adicionada à sacola.' : 'Removida da sacola.');
  } else if (action === 'photo-prev' || action === 'photo-next' || action === 'photo-go') {
    const route = parseRoute();
    const p = state.publicProducts.find((x) => x.id === route.id);
    const total = p?.photos?.length || 1;
    if (action === 'photo-go') state.photoIndex = Number(el.dataset.index);
    else state.photoIndex = (state.photoIndex + (action === 'photo-next' ? 1 : -1) + total) % total;
    render();
  } else if (action === 'buy-one') {
    const p = state.publicProducts.find((x) => x.id === id);
    if (p) recordInterest(p, 'product', Number(p.price));
  } else if (action === 'buy-bag') {
    const items = state.bag.map((bid) => state.publicProducts.find((p) => p.id === bid)).filter(Boolean);
    recordInterest({ id: null, title: items.map((p) => p.title).join(', ') }, 'bag',
      items.reduce((s, p) => s + Number(p.price || 0), 0));
  } else if (action === 'demo-sign-in') {
    state.user = await store.auth.signIn();
    state.isAdmin = true;
    await refreshAdmin();
    render();
  } else if (action === 'sign-out') {
    await store.auth.signOut();
    state.user = null; state.isAdmin = false; state.form = null;
    location.hash = '#/';
    render();
  } else if (action === 'set-status') {
    const p = state.allProducts.find((x) => x.id === id);
    if (!p) return;
    await store.saveProduct({ ...p, status: el.dataset.status }, []);
    await Promise.all([refreshPublic(), refreshAdmin()]);
    toast('Status atualizado.');
    render();
  } else if (action === 'duplicate') {
    const p = state.allProducts.find((x) => x.id === id);
    if (!p) return;
    const { id: _drop, created_at, updated_at, ...copy } = p;
    await store.saveProduct({ ...copy, title: `${p.title} (cópia)`, status: 'draft' }, []);
    await refreshAdmin();
    toast('Cópia criada como rascunho.');
    render();
  } else if (action === 'delete') {
    const p = state.allProducts.find((x) => x.id === id);
    if (!confirm(`Excluir "${p?.title}" de vez?`)) return;
    await store.deleteProduct(id, state.allProducts);
    state.bag = state.bag.filter((b) => b !== id);
    state.favorites = state.favorites.filter((f) => f !== id);
    persistLocal();
    await Promise.all([refreshPublic(), refreshAdmin()]);
    toast('Peça excluída.');
    render();
  } else if (action === 'clear-demo' || action === 'restore-demo') {
    if (action === 'clear-demo' && !confirm('Limpar a demonstração e deixar a arara vazia?')) return;
    if (action === 'clear-demo') await store.clearDemo(); else await store.restoreDemo();
    state.bag = []; state.favorites = []; persistLocal();
    await Promise.all([refreshPublic(), refreshAdmin()]);
    toast(action === 'clear-demo' ? 'Demo limpa. Arara vazia.' : 'Peças de exemplo restauradas.');
    render();
  } else if (action === 'user-edit') {
    state.editingUserId = state.editingUserId === id ? null : id;
    render();
  } else if (action === 'user-delete') {
    if (!confirm(`Remover o acesso de ${el.dataset.email}? A pessoa não conseguirá mais entrar no dashboard.`)) return;
    try {
      await store.users('delete', { id });
      toast('Usuário removido.');
      state.editingUserId = null;
      state.usersLoaded = false;
      await loadUsers();
    } catch (err) { state.usersError = err.message; render(); }
  } else if (action.startsWith('photo-') && state.form) {
    syncFormFromDom();
    const i = Number(el.dataset.index);
    const items = state.form.photoItems;
    if (action === 'photo-remove') items.splice(i, 1);
    if (action === 'photo-left' && i > 0) [items[i - 1], items[i]] = [items[i], items[i - 1]];
    if (action === 'photo-right' && i < items.length - 1) [items[i + 1], items[i]] = [items[i], items[i + 1]];
    render();
  }
});

document.addEventListener('keydown', (e) => {
  const route = parseRoute();
  if (e.key === 'Escape' && (route.name === 'detail' || route.name === 'bag')) location.hash = '#/';
});

window.addEventListener('hashchange', () => {
  state.photoIndex = 0;
  if (!parseRoute().name.startsWith('admin')) state.form = null;
  render();
  const anchor = location.hash.split('#')[2];
  if (anchor) document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
  else window.scrollTo({ top: 0 });
});

window.addEventListener('error', () => {
  if (!state.loaded) {
    state.loadError = 'Tente recarregar. Se continuar, avise a loja pelo WhatsApp.';
    render();
  }
});

(async () => {
  render();
  try {
    await refreshPublic();
    state.user = await store.auth.currentUser();
    if (state.user) {
      state.isAdmin = await store.auth.isAdmin(state.user);
      if (state.isAdmin) await refreshAdmin();
    }
    state.loaded = true;
  } catch (err) {
    state.loadError = IS_DEMO
      ? 'Não foi possível abrir a demonstração neste aparelho.'
      : 'Não foi possível carregar a loja agora. Verifique a conexão e recarregue.';
    console.error(err);
  }
  render();
})();
