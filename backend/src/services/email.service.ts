/**
 * Email Service — usa Nodemailer con Gmail (gratis)
 * 
 * Configuración Gmail:
 * 1. Ve a https://myaccount.google.com/security
 * 2. Activa "Verificación en 2 pasos"
 * 3. Ve a "Contraseñas de aplicaciones"
 * 4. Crea una contraseña para "Otra (nombre personalizado)" → "Dulceria"
 * 5. Copia esa contraseña de 16 dígitos al .env como EMAIL_PASS
 */

import nodemailer from 'nodemailer';
import { query } from '../config/database.js';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return transporter;
}

async function getAlertConfig() {
  const result = await query('SELECT * FROM alert_config WHERE id = 1');
  return result.rows[0];
}

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  try {
    const t = getTransporter();
    await t.sendMail({
      from: process.env.EMAIL_FROM || 'La Casa de los Dulces <noreply@dulceria.com>',
      to,
      subject,
      html,
    });
    console.log(`✅ Email enviado a ${to}`);
    return true;
  } catch (err) {
    console.error('❌ Error enviando email:', err);
    return false;
  }
}

const emailStyle = `
  font-family: 'Nunito', Arial, sans-serif;
  max-width: 600px; margin: 0 auto;
  background: #fff8fb; border-radius: 16px; overflow: hidden;
`;

export async function sendLowStockEmailAlert(productName: string, currentStock: number): Promise<void> {
  const config = await getAlertConfig();
  if (!config?.email_enabled || !config?.email) return;

  const statusColor = currentStock === 0 ? '#dc2626' : '#f59e0b';
  const statusText = currentStock === 0 ? '🔴 AGOTADO' : '🟡 STOCK BAJO';

  const html = `
    <div style="${emailStyle}">
      <div style="background: linear-gradient(135deg, #d63384, #f472b6); padding: 30px; text-align: center;">
        <h1 style="color: white; font-size: 24px; margin: 0;">🍬 La Casa de los Dulces</h1>
        <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0;">Alerta de Inventario</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: ${statusColor};">${statusText}</h2>
        <p style="font-size: 16px; color: #4a1628;">
          El producto <strong>${productName}</strong> tiene <strong style="color: ${statusColor};">${currentStock} unidades</strong> en stock.
        </p>
        <a href="${process.env.FRONTEND_URL || 'http://localhost:4200'}/admin/inventory"
           style="display:inline-block; background: linear-gradient(135deg,#d63384,#f472b6); color: white;
                  padding: 12px 24px; border-radius: 50px; text-decoration: none; font-weight: bold; margin-top: 16px;">
          Ver Inventario →
        </a>
      </div>
      <div style="background: #fce4f0; padding: 16px; text-align: center; font-size: 12px; color: #888;">
        La Casa de los Dulces © ${new Date().getFullYear()}
      </div>
    </div>
  `;

  await sendEmail(config.email, `⚠️ Alerta de Stock: ${productName}`, html);
}

export async function sendNewOrderEmail(orderId: number, customerName: string, total: number, items: string): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) return;

  const html = `
    <div style="${emailStyle}">
      <div style="background: linear-gradient(135deg, #d63384, #f472b6); padding: 30px; text-align: center;">
        <h1 style="color: white; font-size: 24px; margin: 0;">🍬 La Casa de los Dulces</h1>
        <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0;">¡Nuevo Pedido Recibido!</p>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #d63384;">Pedido #${orderId}</h2>
        <p><strong>Cliente:</strong> ${customerName}</p>
        <p><strong>Total:</strong> $${total.toFixed(2)}</p>
        <div style="background: #fce4f0; padding: 16px; border-radius: 12px; margin: 16px 0;">
          <pre style="font-family: inherit; margin: 0;">${items}</pre>
        </div>
        <a href="${process.env.FRONTEND_URL || 'http://localhost:4200'}/admin/orders"
           style="display:inline-block; background: linear-gradient(135deg,#d63384,#f472b6); color: white;
                  padding: 12px 24px; border-radius: 50px; text-decoration: none; font-weight: bold;">
          Ver Pedidos →
        </a>
      </div>
      <div style="background: #fce4f0; padding: 16px; text-align: center; font-size: 12px; color: #888;">
        La Casa de los Dulces © ${new Date().getFullYear()}
      </div>
    </div>
  `;

  await sendEmail(adminEmail, `🛍️ Nuevo Pedido #${orderId} — ${customerName}`, html);
}

export async function sendOrderConfirmationEmail(customerEmail: string, orderId: number, pickupTime: string): Promise<void> {
  const html = `
    <div style="${emailStyle}">
      <div style="background: linear-gradient(135deg, #d63384, #f472b6); padding: 30px; text-align: center;">
        <h1 style="color: white; font-size: 24px; margin: 0;">🍬 La Casa de los Dulces</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: #d63384;">¡Tu pedido está confirmado! 🎉</h2>
        <p>Hola, tu pedido <strong>#${orderId}</strong> ha sido recibido.</p>
        <p>📅 <strong>Hora de recogida:</strong> ${pickupTime}</p>
        <p>📍 Dirección de recogida: <strong>La Casa de los Dulces</strong></p>
        <p style="color: #888; font-size: 14px;">Te avisaremos cuando tu pedido esté listo.</p>
      </div>
      <div style="background: #fce4f0; padding: 16px; text-align: center; font-size: 12px; color: #888;">
        La Casa de los Dulces © ${new Date().getFullYear()} — Gracias por tu compra 🍭
      </div>
    </div>
  `;

  await sendEmail(customerEmail, `✅ Pedido #${orderId} Confirmado — La Casa de los Dulces`, html);
}
