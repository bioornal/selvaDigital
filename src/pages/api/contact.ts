import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { escapeHtml } from '../../lib/html';
import { modalidades, tiposProyecto, validarContacto } from '../../lib/contacto-validacion';
import { obtenerIpCliente } from '../../lib/ip-cliente';

const projectTypeLabels = {
  ...tiposProyecto,
  chatbot: 'Asistente con IA para su web',
  mantenimiento: 'Mantenimiento',
};

// Simple in-memory rate limiting per serverless instance
const RATE_LIMIT_WINDOW = 60 * 1000;
const RATE_LIMIT_MAX = 5;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

export const POST: APIRoute = async (context) => {
  const { request } = context;
  const ip = obtenerIpCliente({ clientAddress: () => context.clientAddress, headers: request.headers });
  if (!checkRateLimit(ip)) {
    return new Response(JSON.stringify({
      message: 'Demasiadas solicitudes. Esperá un minuto e intentá de nuevo.'
    }), { status: 429, headers: { 'Content-Type': 'application/json' } });
  }

  const resultado = validarContacto(await request.json().catch(() => null), Date.now());
  if (resultado.estado === 'descartar') return Response.json({ ok: true });
  if (resultado.estado === 'invalido') return Response.json({ message: 'Revisá los datos del formulario.' }, { status: 400 });

  const RESEND_API_KEY = import.meta.env.RESEND_API_KEY;
  const CONTACT_EMAIL = import.meta.env.CONTACT_EMAIL;
  if (!RESEND_API_KEY || !CONTACT_EMAIL) {
    console.error('Missing RESEND_API_KEY or CONTACT_EMAIL');
    return Response.json({ message: 'Error de configuración del servidor' }, { status: 500 });
  }

  const { nombre, email, mensaje, tipoProyecto, presupuesto, modalidad } = resultado.datos;
  try {
    const resend = new Resend(RESEND_API_KEY);

    const { error } = await resend.emails.send({
      from: 'Selva Digital <onboarding@resend.dev>',
      to: CONTACT_EMAIL,
      replyTo: email,
      subject: `Nuevo mensaje de contacto de ${escapeHtml(nombre)}`,
      html: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#E8F7F5" style="width: 100%; background-color: #E8F7F5; border-collapse: collapse; border-radius: 0; font-family: Arial, Helvetica, sans-serif; color: #102D35;">
          <tr>
            <td align="center" style="padding: 20px; border-radius: 0;">
              <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="width: 100%; max-width: 600px; background-color: #ffffff; border: 1px solid #C8D6D6; border-collapse: collapse; border-radius: 0; font-family: Arial, Helvetica, sans-serif; color: #102D35;">
                <tr>
                  <td bgcolor="#102D35" style="background-color: #102D35; padding: 24px; border-radius: 0; font-family: Arial, Helvetica, sans-serif; font-size: 24px; font-weight: bold; color: #E8F7F5;">selva digital<span style="color: #D9FA57;">.</span></td>
                </tr>
                <tr>
                  <td style="padding: 24px; border-radius: 0; font-family: Arial, Helvetica, sans-serif; color: #102D35; line-height: 1.6;">
<h2 style="color: #102D35; margin-top: 0;">Nuevo mensaje de contacto</h2>
        <p><strong style="color: #4D6369;">Nombre:</strong> ${escapeHtml(nombre)}</p>
        <p><strong style="color: #4D6369;">Email:</strong> ${escapeHtml(email)}</p>
        <p><strong style="color: #4D6369;">Tipo de proyecto:</strong> ${escapeHtml(projectTypeLabels[tipoProyecto])}</p>
        <p><strong style="color: #4D6369;">Presupuesto estimado:</strong> ${presupuesto ? escapeHtml(presupuesto) + ' ARS' : 'No especificado'}</p>
        <p><strong style="color: #4D6369;">Cómo prefiere pagarlo:</strong> ${modalidad ? escapeHtml(modalidades[modalidad]) : 'No especificado'}</p>
        <p><strong style="color: #4D6369;">Mensaje:</strong></p>
        <p>${escapeHtml(mensaje)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      `
    });

    if (error) {
      console.error('Resend error:', error);
      return new Response(JSON.stringify({
        message: 'Error al enviar el mensaje. Intentá de nuevo.'
      }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }

    return Response.json({ ok: true });

  } catch (error) {
    console.error('Endpoint error:', error);
    return new Response(JSON.stringify({
      message: 'Error al procesar la solicitud. Intentá de nuevo.'
    }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
};
