// Arara da Keila — gerenciamento de usuários do dashboard.
//
// Por que esta função existe: criar/remover login exige a chave secreta
// (service_role) do Supabase, que NUNCA pode ir para o site/GitHub.
// Ela fica só aqui, no servidor, injetada pela plataforma nas variáveis
// SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY.
//
// Quem pode usar: somente quem já está logado E tem o e-mail na tabela
// public.admin_users. Sem login = 401; logado sem ser admin = 403.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}
const fail = (error: string, status = 400) => json({ error }, status);

// Chave secreta nova (sb_secret_...) vai só no apikey; Bearer só para JWT antigo.
const serviceHeaders: Record<string, string> = {
  apikey: SERVICE_KEY,
  'Content-Type': 'application/json',
  ...(SERVICE_KEY.startsWith('eyJ') ? { Authorization: `Bearer ${SERVICE_KEY}` } : {}),
};

async function api(path: string, init: RequestInit = {}): Promise<{ status: number; data: any }> {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: { ...serviceHeaders, ...(init.headers as Record<string, string> | undefined) },
  });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  return { status: res.status, data };
}

const norm = (email: unknown) => String(email ?? '').trim().toLowerCase();
const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

async function listAdminEmails(): Promise<string[]> {
  const { status, data } = await api('/rest/v1/admin_users?select=email');
  if (status !== 200 || !Array.isArray(data)) throw new Error('admin_users');
  return data.map((r: any) => norm(r.email));
}

async function addAdmin(email: string): Promise<void> {
  const { status } = await api('/rest/v1/admin_users', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ email }),
  });
  if (status >= 300) throw new Error('add_admin');
}

async function removeAdmin(email: string): Promise<void> {
  const { status } = await api(`/rest/v1/admin_users?email=eq.${encodeURIComponent(email)}`, {
    method: 'DELETE',
  });
  if (status >= 300) throw new Error('remove_admin');
}

async function getAuthUser(id: string): Promise<any | null> {
  const { status, data } = await api(`/auth/v1/admin/users/${encodeURIComponent(id)}`);
  return status === 200 ? data : null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return fail('Método não permitido.', 405);
  if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY) {
    return fail('Função de usuários não configurada no servidor.', 500);
  }

  // 1) Exige login válido.
  const auth = req.headers.get('Authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return fail('Você precisa estar logado para gerenciar usuários.', 401);

  const meRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` },
  });
  if (!meRes.ok) return fail('Sessão inválida ou expirada. Entre de novo.', 401);
  const me = await meRes.json().catch(() => null);
  const myEmail = norm(me?.email);
  if (!me?.id || !myEmail) return fail('Sessão inválida ou expirada. Entre de novo.', 401);

  // 2) Só admin gerencia usuários.
  let admins: string[];
  try {
    admins = await listAdminEmails();
  } catch {
    return fail('Não consegui conferir as permissões agora. Tente de novo.', 500);
  }
  if (!admins.includes(myEmail)) {
    return fail('Só quem é admin da loja pode gerenciar usuários.', 403);
  }

  let body: any;
  try { body = await req.json(); } catch { return fail('Pedido inválido.'); }
  const action = body?.action;

  try {
    if (action === 'list') {
      const { status, data } = await api('/auth/v1/admin/users?page=1&per_page=1000');
      if (status !== 200) return fail('Não consegui listar os usuários agora.', 500);
      const users = (data?.users ?? []).map((u: any) => ({
        id: u.id,
        email: u.email,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at ?? null,
        is_admin: admins.includes(norm(u.email)),
      }));
      users.sort((a: any, b: any) => String(a.email).localeCompare(String(b.email)));
      return json({ ok: true, users });
    }

    if (action === 'create') {
      const email = norm(body.email);
      const password = String(body.password ?? '');
      const makeAdmin = body.make_admin !== false;
      if (!validEmail(email)) return fail('Informe um e-mail válido.');
      if (password.length < 8) return fail('A senha precisa ter pelo menos 8 caracteres.');
      const { status, data } = await api('/auth/v1/admin/users', {
        method: 'POST',
        body: JSON.stringify({ email, password, email_confirm: true }),
      });
      if (status >= 300) {
        const msg = String(data?.msg ?? data?.message ?? data?.error_code ?? '');
        if (status === 422 || /already|exists|registered/i.test(msg)) {
          return fail('Já existe um usuário com esse e-mail. Edite o usuário existente em vez de cadastrar de novo.', 409);
        }
        return fail('Não consegui cadastrar esse usuário. Confira o e-mail e a senha e tente de novo.', 500);
      }
      if (makeAdmin) await addAdmin(email);
      return json({ ok: true, user: { id: data.id, email: data.email, is_admin: makeAdmin } });
    }

    if (action === 'update') {
      const id = String(body.id ?? '');
      if (!id) return fail('Usuário não informado.');
      const target = await getAuthUser(id);
      if (!target) return fail('Usuário não encontrado.', 404);
      const oldEmail = norm(target.email);
      const wasAdmin = admins.includes(oldEmail);

      const newEmail = body.email !== undefined ? norm(body.email) : oldEmail;
      if (!validEmail(newEmail)) return fail('Informe um e-mail válido.');
      const password = body.password ? String(body.password) : '';
      if (password && password.length < 8) return fail('A nova senha precisa ter pelo menos 8 caracteres.');
      const isAdmin = body.is_admin !== undefined ? Boolean(body.is_admin) : wasAdmin;

      // Proteções: não tirar o próprio acesso nem deixar a loja sem admin.
      if (id === me.id && !isAdmin) {
        return fail('Você não pode remover o seu próprio acesso de admin.');
      }
      if (wasAdmin && !isAdmin && admins.length <= 1) {
        return fail('A loja precisa de pelo menos um admin. Cadastre outro admin antes de remover este.');
      }

      if (newEmail !== oldEmail || password) {
        const payload: Record<string, unknown> = {};
        if (newEmail !== oldEmail) { payload.email = newEmail; payload.email_confirm = true; }
        if (password) payload.password = password;
        const { status, data } = await api(`/auth/v1/admin/users/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        if (status >= 300) {
          const msg = String(data?.msg ?? data?.message ?? data?.error_code ?? '');
          if (status === 422 || /already|exists|registered/i.test(msg)) {
            return fail('Já existe outro usuário com esse e-mail.', 409);
          }
          return fail('Não consegui salvar as alterações desse usuário.', 500);
        }
      }

      // Ajusta a lista de admins para o e-mail resultante.
      if (isAdmin) {
        if (oldEmail !== newEmail && wasAdmin) await removeAdmin(oldEmail);
        await addAdmin(newEmail);
      } else if (wasAdmin) {
        await removeAdmin(oldEmail);
      }
      return json({ ok: true, user: { id, email: newEmail, is_admin: isAdmin } });
    }

    if (action === 'delete') {
      const id = String(body.id ?? '');
      if (!id) return fail('Usuário não informado.');
      if (id === me.id) return fail('Você não pode remover o seu próprio usuário.');
      const target = await getAuthUser(id);
      if (!target) return fail('Usuário não encontrado.', 404);
      const { status } = await api(`/auth/v1/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (status >= 300) return fail('Não consegui remover esse usuário.', 500);
      await removeAdmin(norm(target.email));
      return json({ ok: true });
    }

    return fail('Ação desconhecida.');
  } catch {
    return fail('Algo falhou ao gerenciar usuários. Tente de novo em instantes.', 500);
  }
});
