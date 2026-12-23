// Peças de demonstração do modo local (sem Supabase). Fotos são ilustrações
// geradas na hora, para a demo funcionar sem internet e sem arquivos extras.
function placeholder(bg, fg, label) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='1000' viewBox='0 0 800 1000'>
    <rect width='800' height='1000' fill='${bg}'/>
    <circle cx='400' cy='430' r='250' fill='${fg}' opacity='0.18'/>
    <path d='M400 210a42 42 0 1 1 42 42c-26 0-42 17-42 42' fill='none' stroke='${fg}' stroke-width='20' stroke-linecap='round'/>
    <path d='M400 294 190 470a24 24 0 0 0 15 43h390a24 24 0 0 0 15-43L400 294z' fill='none' stroke='${fg}' stroke-width='20' stroke-linejoin='round'/>
    <path d='M250 560h300M280 640h240' stroke='${fg}' stroke-width='16' stroke-linecap='round' opacity='0.55'/>
    <text x='400' y='820' text-anchor='middle' font-family='Georgia,serif' font-size='54' fill='${fg}'>${label}</text>
    <text x='400' y='885' text-anchor='middle' font-family='Arial,sans-serif' font-size='30' letter-spacing='6' fill='${fg}' opacity='0.75'>ARARA DA KEILA</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const P = (id, title, category, size, condition, price, old_price, status, featured, bg, fg, days) => ({
  id: `demo-${id}`,
  title, category, size, condition, price, old_price, status, featured,
  description: 'Peça de demonstração para você conhecer a loja. No modo real, aqui entra a descrição que a Keila escrever.',
  measures: 'Medidas de demonstração: confira no WhatsApp.',
  photos: [{ url: placeholder(bg, fg, title.split(' ').slice(0, 2).join(' ')) }, { url: placeholder(fg, bg, 'Detalhe') }],
  created_at: new Date(Date.now() - days * 86400000).toISOString(),
  updated_at: new Date(Date.now() - days * 86400000).toISOString(),
});

export const DEMO_SETTINGS = {
  id: 1,
  store_name: 'Arara da Keila',
  whatsapp: '5551983439093',
  instagram: '',
  pix: 'Pix combinado no WhatsApp',
  pickup_delivery: 'Retirada combinada no WhatsApp; entrega a combinar.',
  notice: 'Peças únicas: gostou, chama no WhatsApp para garantir a sua.',
};

export const DEMO_PRODUCTS = [
  P(1, 'Vestido midi floral', 'Vestidos', 'M', 'Seminova', 59.9, 89.9, 'published', true, '#f3e2d3', '#9a4a2f', 1),
  P(2, 'Blusa de linho areia', 'Blusas', 'P', 'Nova, com etiqueta', 44.9, null, 'published', true, '#e8ecd9', '#4a5d3a', 2),
  P(3, 'Calça jeans reta', 'Calças', '40', 'Usada, em ótimo estado', 69.9, 99.9, 'published', false, '#dbe4ee', '#33506e', 3),
  P(4, 'Saia plissada rosé', 'Saias', 'M', 'Seminova', 39.9, null, 'published', true, '#f6e3e3', '#8c4a56', 4),
  P(5, 'Casaco de lã caramelo', 'Casacos', 'G', 'Usada, em ótimo estado', 119.9, 169.9, 'published', true, '#efe0c8', '#7a5220', 5),
  P(6, 'Shorts de alfaiataria', 'Shorts', '38', 'Seminova', 34.9, null, 'published', false, '#e3e8f0', '#44546e', 6),
  P(7, 'Conjunto viscose verde', 'Conjuntos', 'M', 'Nova, com etiqueta', 79.9, 119.9, 'published', false, '#dcead9', '#2f5d3a', 7),
  P(8, 'Blusa tricot off-white', 'Blusas', 'G', 'Usada, em ótimo estado', 49.9, null, 'reserved', false, '#f1ead9', '#6e5a33', 8),
  P(9, 'Vestido longo festa', 'Vestidos', 'P', 'Seminova', 149.9, 229.9, 'sold', false, '#e6ddf0', '#4c3a6e', 9),
  P(10, 'Calça pantalona preta', 'Calças', '42', 'Usada, em ótimo estado', 54.9, null, 'published', false, '#e2e2e2', '#333333', 10),
  P(11, 'Camisa xadrez flanela', 'Blusas', 'M', 'Usada, com marcas de uso', 29.9, 49.9, 'published', false, '#f0ddd3', '#7a3b2e', 11),
  P(12, 'Saia jeans evasê', 'Saias', '40', 'Seminova', 42.9, null, 'draft', false, '#d9e6f2', '#2e4a6e', 12),
];
