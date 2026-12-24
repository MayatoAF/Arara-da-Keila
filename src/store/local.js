import { safeStorage, uid } from '../lib/util.js';
import { compressImage, blobToDataUrl } from '../lib/images.js';
import { DEMO_PRODUCTS, DEMO_SETTINGS } from '../lib/seed.js';

const K = { products: 'arara_demo_products', settings: 'arara_demo_settings', interests: 'arara_demo_interests', session: 'arara_demo_session' };

// Modo demonstração: tudo neste aparelho, sem contas e sem custo.
export function createLocalStore() {
  if (safeStorage.get(K.products, null) === null) {
    safeStorage.set(K.products, DEMO_PRODUCTS);
    safeStorage.set(K.settings, DEMO_SETTINGS);
    safeStorage.set(K.interests, []);
  }
  const products = () => safeStorage.get(K.products, []);
  const saveProducts = (list) => {
    if (!safeStorage.set(K.products, list)) throw new Error('Espaço do aparelho cheio para a demonstração. Apague fotos ou limpe a demo.');
  };

  return {
    mode: 'demo',
    async listPublic() { return products().filter((p) => p.status !== 'draft'); },
    async listAll() { return products(); },
    async getSettings() { return safeStorage.get(K.settings, DEMO_SETTINGS); },
    async saveSettings(settings) {
      if (!safeStorage.set(K.settings, settings)) throw new Error('Não foi possível salvar neste aparelho.');
      return settings;
    },
    async saveProduct(product, newFiles = []) {
      const uploaded = [];
      for (const file of newFiles) {
        const blob = await compressImage(file);
        uploaded.push({ url: await blobToDataUrl(blob) });
      }
      const photos = (product.photos || []).map((f) => (f && f.pending !== undefined ? uploaded[f.pending] : f)).filter(Boolean);
      const now = new Date().toISOString();
      const saved = { ...product, photos: photos.slice(0, 8), id: product.id || uid(), updated_at: now, created_at: product.created_at || now };
      const list = products();
      const i = list.findIndex((p) => p.id === saved.id);
      if (i >= 0) list[i] = saved; else list.unshift(saved);
      saveProducts(list);
      return saved;
    },
    async deleteProduct(id) { saveProducts(products().filter((p) => p.id !== id)); },
    async addInterest(interest) {
      const list = safeStorage.get(K.interests, []);
      list.unshift({ ...interest, id: uid(), created_at: new Date().toISOString() });
      safeStorage.set(K.interests, list.slice(0, 200));
    },
    async listInterests() { return safeStorage.get(K.interests, []); },
    async clearDemo() {
      saveProducts([]);
      safeStorage.set(K.interests, []);
      safeStorage.set(K.settings, DEMO_SETTINGS);
    },
    async restoreDemo() {
      saveProducts(DEMO_PRODUCTS);
      safeStorage.set(K.settings, DEMO_SETTINGS);
      safeStorage.set(K.interests, []);
    },
    async users() { throw new Error('Usuários só existem na loja ao vivo.'); },
    auth: {
      async currentUser() { return safeStorage.get(K.session, null); },
      async signIn() {
        const user = { email: 'keila@demonstracao.local', demo: true };
        safeStorage.set(K.session, user);
        return user;
      },
      async signOut() { safeStorage.remove(K.session); },
      async isAdmin(user) { return Boolean(user); },
    },
  };
}
