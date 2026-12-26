import nodemailer from 'nodemailer';
import { config } from '../config.js';

const n = config.notify;
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mad = (v) => `${Number(v).toLocaleString('fr-FR')} MAD`;

const smtpReady = () => Boolean(n.smtpHost && n.smtpUser && n.smtpPass);
const telegramReady = () => Boolean(n.telegramToken && n.telegramChatId);

export const channels = () => ({
  ownerEmail: smtpReady() && Boolean(n.ownerEmail),
  customerEmail: smtpReady(),
  telegram: telegramReady(),
});
export const hasOwnerChannel = () => channels().ownerEmail || channels().telegram;

let transporter;
function mailer() {
  transporter ||= nodemailer.createTransport({
    host: n.smtpHost,
    port: n.smtpPort,
    secure: n.smtpPort === 465,
    auth: { user: n.smtpUser, pass: n.smtpPass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  return transporter;
}
// Adresse d'expéditeur: SMTP_FROM si défini, sinon l'identifiant SMTP s'il ressemble à une adresse e-mail
const from = () => n.smtpFrom || `"${config.business.name}" <${n.smtpUser.includes('@') ? n.smtpUser : n.ownerEmail}>`;

export function orderText(order) {
  const c = order.customer;
  const lines = order.items.map((i) => `• ${i.quantity} × ${i.name} (${mad(i.price * i.quantity)})`);
  return [
    `Nouvelle commande ${order.orderNumber}`,
    '',
    ...lines,
    '',
    `Sous-total: ${mad(order.subtotal)}`,
    `Livraison: ${order.shipping === 0 ? 'offerte' : mad(order.shipping)}`,
    `TOTAL À ENCAISSER: ${mad(order.total)} (paiement à la livraison)`,
    '',
    `Client: ${c.fullName}`,
    `Téléphone: ${c.phone}`,
    c.email ? `E-mail: ${c.email}` : null,
    `Adresse: ${c.address}, ${c.city}`,
    order.note ? `Remarque: ${order.note}` : null,
    '',
    `Gérer la commande: ${config.siteUrl}/admin`,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

async function sendTelegram(text) {
  const res = await fetch(`https://api.telegram.org/bot${n.telegramToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: n.telegramChatId, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Telegram a répondu ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

async function sendOwnerEmail(subject, text) {
  await mailer().sendMail({ from: from(), to: n.ownerEmail, subject, text });
}

function customerEmailContent(order) {
  const b = config.business;
  const rows = order.items
    .map((i) => `<tr><td>${i.quantity} × ${esc(i.name)}</td><td style="text-align:right">${mad(i.price * i.quantity)}</td></tr>`)
    .join('');
  const contact = [b.phone && `Téléphone: ${esc(b.phone)}`, b.email && `E-mail: ${esc(b.email)}`].filter(Boolean).join(' · ');
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#2a2620">
<h2 style="color:#2f4a3a">Merci ${esc(order.customer.fullName)}, nous avons bien reçu votre commande</h2>
<p>Numéro de commande: <strong>${esc(order.orderNumber)}</strong>. Nous allons vous appeler pour confirmer la livraison à ${esc(order.customer.city)}.</p>
<table style="width:100%;border-collapse:collapse">${rows}
<tr><td>Livraison</td><td style="text-align:right">${order.shipping === 0 ? 'Offerte' : mad(order.shipping)}</td></tr>
<tr><td><strong>Total à payer à la livraison</strong></td><td style="text-align:right"><strong>${mad(order.total)}</strong></td></tr></table>
<p>Adresse de livraison: ${esc(order.customer.address)}, ${esc(order.customer.city)}</p>
<p>Suivez votre commande: <a href="${config.siteUrl}/commande/confirmation/${esc(order.orderNumber)}">${config.siteUrl}/commande/confirmation/${esc(order.orderNumber)}</a></p>
<p style="color:#6c6558;font-size:13px">${esc(b.name)}${contact ? ` · ${contact}` : ''}</p></div>`;
  const text = `Merci ${order.customer.fullName}, nous avons bien reçu votre commande ${order.orderNumber}.\nTotal à payer à la livraison: ${mad(order.total)}.\nSuivi: ${config.siteUrl}/commande/confirmation/${order.orderNumber}`;
  return { html, text };
}

// Appelée après chaque commande. Ne lève jamais d'erreur: une panne d'e-mail ne doit pas bloquer la vente.
export async function notifyNewOrder(order) {
  const ch = channels();
  const text = orderText(order);
  const jobs = [];
  if (ch.ownerEmail) jobs.push(['e-mail vendeur', sendOwnerEmail(`Nouvelle commande ${order.orderNumber} (${mad(order.total)})`, text)]);
  if (ch.telegram) jobs.push(['Telegram', sendTelegram(text)]);
  if (ch.customerEmail && order.customer.email) {
    const { html, text: plain } = customerEmailContent(order);
    jobs.push([
      'e-mail client',
      mailer().sendMail({ from: from(), to: order.customer.email, subject: `Votre commande ${order.orderNumber}`, text: plain, html }),
    ]);
  }
  const results = await Promise.allSettled(jobs.map(([, p]) => p));
  results.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`Notification (${jobs[i][0]}) échouée pour ${order.orderNumber}:`, r.reason?.message || r.reason);
  });
}

// Bouton "tester les notifications" dans l'administration
export async function sendTestNotification() {
  const ch = channels();
  const out = {};
  const text = `Test de notification ${config.business.name}: si vous lisez ce message, les nouvelles commandes vous seront bien signalées.`;
  if (ch.ownerEmail) {
    try { await sendOwnerEmail('Test de notification', text); out.email = 'ok'; } catch (e) { out.email = `échec: ${e.message}`; }
  } else out.email = 'non configuré';
  if (ch.telegram) {
    try { await sendTelegram(text); out.telegram = 'ok'; } catch (e) { out.telegram = `échec: ${e.message}`; }
  } else out.telegram = 'non configuré';
  return out;
}
