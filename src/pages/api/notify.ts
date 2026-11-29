import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { adminDb, json } from '../../lib/admin-db';
import { escapeHtml } from '../../lib/html';
import { SITE_URL } from '../../lib/constants';

// Estados en los que ya se avisó (o el proyecto pasó de largo): no se reenvía nada.
type FilaCliente = { id: string; name: string | null; project_type: string | null; access_code: string | null; status: string };

const YA_NOTIFICADO = ['deploy', 'finalizado'];

export const POST: APIRoute = async ({ request }) => {
  const RESEND_API_KEY = import.meta.env.RESEND_API_KEY || process.env.RESEND_API_KEY;
  const WEBHOOK_URL = import.meta.env.NOTIFICATION_WEBHOOK_URL || process.env.NOTIFICATION_WEBHOOK_URL;
  const EMAIL_TO = import.meta.env.NOTIFICATION_EMAIL_TO || process.env.NOTIFICATION_EMAIL_TO || import.meta.env.CONTACT_EMAIL || process.env.CONTACT_EMAIL;

  try {
    const body = await request.json().catch(() => null);
    const projectId = body?.projectId;
    const accessCode = body?.accessCode;

    if (
      typeof projectId !== 'string' || typeof accessCode !== 'string' ||
      !projectId || projectId.length > 64 ||
      !accessCode.trim() || accessCode.length > 64
    ) {
      return json({ error: 'Datos inválidos' }, 400);
    }

    // 0. Verificar que el código de acceso corresponde a ese cliente (service role).
    const { data: clienteRow, error: lookupError } = await adminDb
      .from('clients')
      .select('*')
      .eq('id', projectId)
      .eq('access_code', accessCode.trim().toUpperCase())
      .maybeSingle();

    const cliente = clienteRow as unknown as FilaCliente | null;

    if (lookupError) {
      console.error('Notify: error buscando cliente:', lookupError.message);
      return json({ error: 'Error interno del servidor' }, 500);
    }
    if (!cliente) {
      return json({ error: 'No autorizado' }, 403);
    }

    // Idempotente: si ya estaba en deploy o más avanzado, no se reenvía.
    if (YA_NOTIFICADO.includes(cliente.status)) {
      return json({ success: true, alreadyNotified: true }, 200);
    }

    // Marcar 'deploy' sólo si sigue sin estarlo (evita doble aviso por carreras).
    const { data: actualizado, error: updateError } = await adminDb
      .from('clients')
      .update({ status: 'deploy' } as never)
      .eq('id', cliente.id)
      .not('status', 'in', '(deploy,finalizado)')
      .select('id');

    if (updateError) {
      console.error('Notify: error actualizando estado:', updateError.message);
      return json({ error: 'Error interno del servidor' }, 500);
    }
    if (!actualizado || actualizado.length === 0) {
      return json({ success: true, alreadyNotified: true }, 200);
    }

    const results: { webhook?: boolean; email?: boolean; statusUpdated?: boolean } = { statusUpdated: true };
    // Datos del registro de la base, no del body.
    const projectName = String(cliente.name ?? '');
    const code = String(cliente.access_code ?? '');
    const serviceType = String(cliente.project_type ?? '');
    const safeName = escapeHtml(projectName);
    const safeCode = escapeHtml(code);
    const safeService = escapeHtml(serviceType);

    // 1. Send Webhook Notification
    if (WEBHOOK_URL) {
      const message = `🔔 **[SelvaUploader] Carga de Cliente Finalizada**\n\n` +
                      `• **Cliente/Empresa:** ${projectName}\n` +
                      `• **Código de Acceso:** \`${code}\`\n` +
                      `• **Servicio Contratado:** ${serviceType}\n` +
                      `• **Estatus del Portal:** Completado / Listo para Deploy\n\n` +
                      `Accede a tu panel para descargar los activos y ver los detalles.`;

      try {
        const res = await fetch(WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: message,       // Slack / Mattermost format
            content: message     // Discord format
          })
        });
        results.webhook = res.ok;
      } catch (err) {
        console.error('Error sending webhook:', err);
        results.webhook = false;
      }
    }

    // 2. Send Email Notification via Resend SDK
    if (RESEND_API_KEY && EMAIL_TO) {
      try {
        const resend = new Resend(RESEND_API_KEY);
        const { error: sendError } = await resend.emails.send({
          from: 'SelvaUploader <onboarding@resend.dev>',
          to: EMAIL_TO,
          subject: `🔔 ¡Carga Finalizada! Cliente: ${projectName.replace(/\s+/g, ' ')}`,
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
<h2 style="color: #102D35; margin-top: 0;">¡Nueva carga completada!</h2>
              <p>El cliente <strong>${safeName}</strong> ha finalizado el proceso de carga de activos e información en su portal.</p>
              <hr style="border: 0; border-top: 1px solid #C8D6D6; margin: 20px 0;" />
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; border-radius: 0;">
                <tr>
                  <td style="padding: 6px 0; color: #4D6369; font-weight: bold; width: 150px;">Cliente:</td>
                  <td style="padding: 6px 0; color: #102D35;">${safeName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #4D6369; font-weight: bold;">Código de Acceso:</td>
                  <td style="padding: 6px 0; color: #102D35; font-family: Arial, Helvetica, sans-serif;">${safeCode}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #4D6369; font-weight: bold;">Servicio:</td>
                  <td style="padding: 6px 0; color: #102D35; text-transform: capitalize;">${safeService}</td>
                </tr>
              </table>
              <hr style="border: 0; border-top: 1px solid #C8D6D6; margin: 20px 0;" />
              <p style="margin-bottom: 0; text-align: center;">
                <a href="${SITE_URL}/admin" style="display: inline-block; background-color: #D9FA57; color: #102D35; font-weight: bold; padding: 10px 20px; border-radius: 0; text-decoration: none;">
                  Ir al Panel de Administración
                </a>
              </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      `
        });
        results.email = !sendError;
      } catch (err) {
        console.error('Error sending email via Resend SDK:', err);
        results.email = false;
      }
    }

    return new Response(JSON.stringify({ success: true, results }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    console.error('Notification API Error:', err);
    return json({ error: 'Error interno del servidor' }, 500);
  }
};
