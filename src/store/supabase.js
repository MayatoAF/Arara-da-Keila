import { createClient } from '@supabase/supabase-js';
import { compressImage } from '../lib/images.js';
import { uid } from '../lib/util.js';

const BUCKET = 'product-photos';

// Modo real: vitrine e dashboard leem/escrevem no Supabase.
// Somente a chave pública (anon) vai para o navegador; as regras de acesso
// (RLS) no banco decidem o que cada um pode fazer.
export function createSupabaseStore(url, anonKey) {
  const db = createClient(url, anonKey);
  const check = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

  return {
    mode: 'supabase',
    async listPublic() {
      return check(await db.from('products').select('*').neq('status', 'draft').order('created_at', { ascending: false })) || [];
    },
    async listAll() {
      return check(await db.from('products').select('*').order('created_at', { ascending: false })) || [];
    },
    async getSettings() {
      const rows = check(await db.from('store_settings').select('*').eq('id', 1).limit(1));
      return rows?.[0] || null;
    },
    async saveSettings(settings) {
      const { id, updated_at, ...rest } = settings;
      return check(await db.from('store_settings').upsert({ id: 1, ...rest }).select().single());
    },
    async saveProduct(product, newFiles = []) {
      const id = product.id || uid();
      const uploaded = [];
      for (const file of newFiles) {
        const blob = await compressImage(file);
        const path = `products/${id}/${uid()}.jpg`;
        const { error } = await db.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
        if (error) throw new Error(`Falha ao subir foto: ${error.message}`);
        const { data } = db.storage.from(BUCKET).getPublicUrl(path);
        uploaded.push({ url: data.publicUrl, path });
      }
      const photos = (product.photos || []).map((f) => (f && f.pending !== undefined ? uploaded[f.pending] : f)).filter(Boolean);
      const { created_at, updated_at, ...rest } = product;
      const payload = { ...rest, id, photos: photos.slice(0, 8) };
      return check(await db.from('products').upsert(payload).select().single());
    },
    async deleteProduct(id, allProducts = []) {
      const target = allProducts.find((p) => p.id === id);
      check(await db.from('products').delete().eq('id', id));
      // Apaga as fotos do Storage, exceto as compartilhadas com uma cópia.
      const stillUsed = new Set(allProducts.filter((p) => p.id !== id).flatMap((p) => (p.photos || []).map((f) => f.path).filter(Boolean)));
      const paths = (target?.photos || []).map((f) => f.path).filter((path) => path && !stillUsed.has(path));
      if (paths.length) await db.storage.from(BUCKET).remove(paths).catch(() => {});
    },
    async addInterest(interest) {
      const { error } = await db.from('interests').insert({
        product_id: interest.product_id || null,
        product_title: interest.product_title,
        total: interest.total,
        source: interest.source,
      });
      if (error) console.warn('Interesse não registrado:', error.message);
    },
    // Gerenciamento de usuários: passa pela Edge Function admin-users,
    // que confere no servidor se quem chamou é admin. A chave secreta
    // nunca vem para o navegador.
    async users(action, payload = {}) {
      // fetch direto (sem functions.invoke) para não enviar o header
      // x-client-info, que a função não libera no CORS e o navegador bloqueia.
      const { data: sessionData } = await db.auth.getSession();
      const token = sessionData.session?.access_token;
      let res;
      try {
        res = await fetch(`${url}/functions/v1/admin-users`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: anonKey,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ action, ...payload }),
        });
      } catch {
        throw new Error('Não consegui falar com o servidor de usuários. Confira sua conexão e tente de novo.');
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.error) {
        throw new Error(data?.error || 'Não consegui falar com o servidor de usuários. A função admin-users já foi publicada no Supabase?');
      }
      return data;
    },
    async listInterests() {
      return check(await db.from('interests').select('*').order('created_at', { ascending: false }).limit(200)) || [];
    },
    auth: {
      async currentUser() {
        const { data } = await db.auth.getSession();
        return data.session?.user || null;
      },
      async signIn(email, password) {
        const { data, error } = await db.auth.signInWithPassword({ email, password });
        if (error) throw new Error('E-mail ou senha incorretos.');
        return data.user;
      },
      async signOut() { await db.auth.signOut(); },
      async isAdmin(user) {
        if (!user?.email) return false;
        const { data, error } = await db.from('admin_users').select('email').ilike('email', user.email).limit(1);
        return !error && data.length > 0;
      },
    },
  };
}
