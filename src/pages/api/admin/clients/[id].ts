import type { APIRoute } from 'astro';
import { supabaseAdmin } from '../../../../lib/supabase-server';
import { requireAuth } from '../../../../lib/admin-auth';
import { CAMPOS_CLIENTE, filtrarCampos } from '../../../../lib/admin-campos';
import type { Database } from '../../../../types/database';

export const GET: APIRoute = async ({ params, request }) => {
  const unauthorized = await requireAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = params;
  const { data, error } = await supabaseAdmin
    .from('clients')
    .select('*')
    .eq('id', id!)
    .single();

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: error.code === 'PGRST116' ? 404 : 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

export const PUT: APIRoute = async ({ request, params }) => {
  const unauthorized = await requireAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = params;
  try {
    const body = filtrarCampos(await request.json(), CAMPOS_CLIENTE);
    if (Object.keys(body).length === 0) {
      return new Response(JSON.stringify({ error: 'No hay campos para actualizar' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const { data, error } = await supabaseAdmin
      .from('clients')
      .update(body as Database['public']['Tables']['clients']['Update'])
      .eq('id', id!)
      .select()
      .single();

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ params, request }) => {
  const unauthorized = await requireAuth(request);
  if (unauthorized) return unauthorized;

  const { id } = params;
  const { error } = await supabaseAdmin.from('clients').delete().eq('id', id!);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
