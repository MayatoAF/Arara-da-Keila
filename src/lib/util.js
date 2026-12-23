export const CATEGORIES = ['Vestidos', 'Blusas', 'Calças', 'Saias', 'Shorts', 'Casacos', 'Conjuntos', 'Acessórios', 'Outros'];
export const SIZES = ['PP', 'P', 'M', 'G', 'GG', '36', '38', '40', '42', '44', 'Único'];
export const CONDITIONS = ['Nova, com etiqueta', 'Seminova', 'Usada, em ótimo estado', 'Usada, com marcas de uso'];
export const STATUSES = { draft: 'Rascunho', published: 'Publicada', reserved: 'Reservada', sold: 'Vendida' };

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);
export const onlyDigits = (v) => String(v || '').replace(/\D/g, '');

export function waLink(settings, message) {
  const phone = onlyDigits(settings?.whatsapp) || '5551983439093';
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

// Armazenamento local protegido: em alguns Android o acesso pode lançar erro.
// Nunca pode derrubar a tela.
export const safeStorage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }
  },
  remove(key) { try { localStorage.removeItem(key); } catch { /* ignora */ } },
};

export function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

export function photoUrl(photo) {
  if (!photo) return '';
  return typeof photo === 'string' ? photo : (photo.url || '');
}
