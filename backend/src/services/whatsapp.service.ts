/**
 * WhatsApp Service — usa CallMeBot (100% gratis)
 * 
 * Para activar:
 * 1. Agrega +34 644 66 77 09 como contacto "CallMeBot" en WhatsApp
 * 2. Envíale el mensaje: "I allow callmebot to send me messages"
 * 3. Recibirás tu apikey por WhatsApp
 * 4. Pon tu número y apikey en el .env
 * 
 * Documentación: https://www.callmebot.com/blog/free-api-whatsapp-messages/
 */

import axios from 'axios';
import { query } from '../config/database.js';

async function getAlertConfig() {
  const result = await query('SELECT * FROM alert_config WHERE id = 1');
  return result.rows[0];
}

export async function sendWhatsAppAlert(message: string): Promise<boolean> {
  try {
    const config = await getAlertConfig();

    if (!config?.whatsapp_enabled || !config?.whatsapp_number) {
      console.log('📵 WhatsApp no configurado o desactivado');
      return false;
    }

    const apiKey = process.env.CALLMEBOT_API_KEY;
    if (!apiKey) {
      console.warn('⚠️ CALLMEBOT_API_KEY no configurada en .env');
      return false;
    }

    const phone = config.whatsapp_number.replace(/\D/g, ''); // solo dígitos
    const encodedMessage = encodeURIComponent(message);
    const url = `https://api.callmebot.com/whatsapp.php?phone=${phone}&text=${encodedMessage}&apikey=${apiKey}`;

    await axios.get(url, { timeout: 10000 });
    console.log(`✅ WhatsApp enviado a ${phone}`);
    return true;
  } catch (err) {
    console.error('❌ Error enviando WhatsApp:', err);
    return false;
  }
}

export async function sendLowStockAlert(productName: string, currentStock: number): Promise<void> {
  const emoji = currentStock === 0 ? '🔴' : '🟡';
  const status = currentStock === 0 ? 'AGOTADO' : 'STOCK BAJO';
  const message = `${emoji} [La Casa de los Dulces]\n\n⚠️ ALERTA DE INVENTARIO\n\nProducto: ${productName}\nEstado: ${status}\nStock actual: ${currentStock} unidades\n\n🍬 Revisa el dashboard de administración.`;
  await sendWhatsAppAlert(message);
}

export async function sendNewOrderAlert(orderId: number, customerName: string, total: number): Promise<void> {
  const message = `🛍️ [La Casa de los Dulces]\n\n¡NUEVO PEDIDO #${orderId}!\n\nCliente: ${customerName}\nTotal: $${total.toFixed(2)}\n\n📱 Accede al dashboard para ver los detalles.`;
  await sendWhatsAppAlert(message);
}
