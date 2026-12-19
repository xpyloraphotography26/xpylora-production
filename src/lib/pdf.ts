import { BookingItem, QuoteItem } from '../types';
import { formatLKR, getColomboToday } from './utils';

const esc = (s: unknown) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Generates a standalone dark-blue luxury Quotation or Invoice PDF print window
 * with zero website navbar leakage and exact background color preservation.
 */
export function openDarkBlueQuotePdf(q: QuoteItem, docType: 'QUOTATION' | 'INVOICE' = 'QUOTATION') {
  const origin = window.location.origin;
  const sub = q.lines.reduce((s, l) => s + l.qty * l.unit_price, 0);
  const total = Math.max(0, sub - (q.discount || 0));
  const ribbonText = q.status === 'confirmed' ? 'PAID / CONFIRMED' : docType === 'INVOICE' ? 'UNPAID' : q.status.toUpperCase();
  const ribbonBg = q.status === 'confirmed' ? '#10B981' : docType === 'INVOICE' ? '#EF4444' : '#D3AF70';
  const ribbonColor = q.status === 'confirmed' || docType === 'INVOICE' ? '#FFFFFF' : '#050D1C';

  const rows = q.lines
    .map(
      (ln) => `
      <tr>
        <td>${esc(ln.description)}</td>
        <td class="num">${ln.qty}</td>
        <td class="num">${Number(ln.unit_price || 0).toLocaleString()}</td>
        <td class="num gold">${(ln.qty * ln.unit_price).toLocaleString()}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>XPYLORA ${docType} ${esc(q.quote_number)}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body {
    margin: 0;
    padding: 0;
    background: #071326;
    color: #F7F2E9;
    font-family: 'Segoe UI', Arial, sans-serif;
  }
  .page {
    position: relative;
    min-height: 297mm;
    padding: 36px 40px;
    background: linear-gradient(160deg, #050D1C 0%, #0B1A30 55%, #071326 100%);
    overflow: hidden;
  }
  .ribbon {
    position: absolute;
    top: 24px;
    right: -46px;
    transform: rotate(45deg);
    background: ${ribbonBg};
    color: ${ribbonColor};
    padding: 6px 56px;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.14em;
    box-shadow: 0 4px 12px rgba(0,0,0,0.4);
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid rgba(211,175,112,0.55);
    padding-bottom: 20px;
    margin-bottom: 26px;
  }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand img { height: 54px; width: auto; }
  .brand h1 { margin: 0; font-size: 22px; letter-spacing: 0.1em; color: #E5CA95; font-family: Georgia, serif; }
  .brand p { margin: 3px 0 0; font-size: 11px; color: #94A3B8; }
  .doc-meta { text-align: right; padding-right: 16px; }
  .doc-type { font-size: 12px; letter-spacing: 0.24em; color: #D3AF70; font-weight: 700; }
  .doc-no { font-family: monospace; font-size: 18px; font-weight: 700; color: #F7F2E9; margin-top: 4px; }
  .doc-sub { font-size: 11px; color: #94A3B8; margin-top: 2px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
  .card {
    background: rgba(16, 35, 63, 0.72);
    border: 1px solid rgba(211, 175, 112, 0.28);
    border-radius: 12px;
    padding: 16px 18px;
  }
  .card h3 {
    margin: 0 0 8px;
    font-size: 10px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #D3AF70;
  }
  .card p { margin: 3px 0; font-size: 12.5px; color: #F7F2E9; }
  .card .muted { color: #94A3B8; font-size: 11.5px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; border-radius: 12px; overflow: hidden; }
  thead th {
    background: rgba(211, 175, 112, 0.18);
    color: #E5CA95;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    padding: 12px 14px;
    text-align: left;
    border-bottom: 1px solid rgba(211, 175, 112, 0.35);
  }
  tbody td {
    padding: 12px 14px;
    font-size: 12.5px;
    color: #F7F2E9;
    border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  .num { text-align: right; white-space: nowrap; }
  .gold { color: #E5CA95; font-weight: 600; }
  .totals {
    margin-top: 22px;
    margin-left: auto;
    width: 280px;
    background: rgba(16, 35, 63, 0.85);
    border: 1px solid rgba(211, 175, 112, 0.38);
    border-radius: 12px;
    padding: 14px 18px;
  }
  .t-row { display: flex; justify-content: space-between; font-size: 12.5px; margin: 6px 0; color: #CBD5E1; }
  .t-grand {
    display: flex;
    justify-content: space-between;
    font-size: 17px;
    font-weight: 700;
    color: #E5CA95;
    border-top: 1px solid rgba(211,175,112,0.35);
    padding-top: 10px;
    margin-top: 10px;
  }
  .notes {
    margin-top: 26px;
    background: rgba(5, 13, 28, 0.65);
    border-left: 3px solid #D3AF70;
    border-radius: 8px;
    padding: 14px 16px;
    font-size: 11.5px;
    color: #CBD5E1;
    white-space: pre-line;
    line-height: 1.6;
  }
  .footer {
    margin-top: 32px;
    padding-top: 14px;
    border-top: 1px solid rgba(255,255,255,0.12);
    display: flex;
    justify-content: space-between;
    font-size: 10.5px;
    color: #94A3B8;
  }
</style>
</head>
<body>
  <div class="page">
    <div class="ribbon">${esc(ribbonText)}</div>
    <div class="header">
      <div class="brand">
        <img src="${origin}/brand/logo-white.png" alt="XPYLORA" />
        <div>
          <h1>XPYLORA PRODUCTION</h1>
          <p>Where Creativity Meets the Lens · Gampaha, Sri Lanka · Island-Wide Service</p>
          <p>070 688 8055 / 071 035 7910 · xpyloraphotography26@gmail.com</p>
        </div>
      </div>
      <div class="doc-meta">
        <div class="doc-type">${docType}</div>
        <div class="doc-no">${esc(q.quote_number)}</div>
        <div class="doc-sub">Version ${q.version} · ${esc(getColomboToday())}</div>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <h3>Prepared For</h3>
        <p style="font-size:15px;font-weight:700;color:#E5CA95;">${esc(q.client_name)}</p>
        <p class="muted">${esc(q.client_phone)}</p>
      </div>
      <div class="card">
        <h3>Event Details</h3>
        <p><strong>${esc(q.event_type)}</strong></p>
        <p class="muted">${esc(q.event_date)} · ${esc(q.venue || 'Venue TBD')} (${esc(q.coverage_hours)})</p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="num" style="width:70px;">Qty</th>
          <th class="num" style="width:120px;">Unit (LKR)</th>
          <th class="num" style="width:130px;">Amount (LKR)</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="totals">
      <div class="t-row"><span>Subtotal</span><span>${formatLKR(sub)}</span></div>
      <div class="t-row"><span>Discount</span><span>- ${formatLKR(q.discount || 0)}</span></div>
      <div class="t-grand"><span>Total</span><span>${formatLKR(total)}</span></div>
    </div>

    ${q.notes ? `<div class="notes"><strong style="color:#E5CA95;">Terms & Notes</strong>\n${esc(q.notes)}</div>` : ''}

    <div class="footer">
      <span>Valid until: ${esc(q.valid_until || '14 days from issue')} · Official Dark Edition PDF</span>
      <span>xpyloraproduction.pages.dev</span>
    </div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 300); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=940,height=780');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}

/**
 * Generates a standalone dark-blue luxury Payment Receipt PDF for a booking.
 */
export function openDarkBlueReceiptPdf(b: BookingItem) {
  const origin = window.location.origin;
  const paid = b.payments.reduce((s, p) => s + (p.amount || 0), 0);
  const balance = Math.max(0, (b.total_amount || 0) - paid);
  const payRows =
    b.payments.length > 0
      ? b.payments
          .map(
            (p, idx) =>
              `<tr><td>${idx + 1}</td><td>${esc(p.received_date)}</td><td>${esc(p.note || 'Payment')}</td><td class="num gold">${formatLKR(p.amount)}</td></tr>`
          )
          .join('')
      : `<tr><td colspan="4" style="color:#94A3B8;">No payments recorded yet.</td></tr>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>XPYLORA Receipt ${esc(b.reference_code)}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { margin: 0; padding: 0; background: #071326; color: #F7F2E9; font-family: 'Segoe UI', Arial, sans-serif; }
  .page { min-height: 297mm; padding: 38px 42px; background: linear-gradient(160deg, #050D1C 0%, #0B1A30 60%, #071326 100%); }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid rgba(211,175,112,0.55); padding-bottom: 18px; margin-bottom: 24px; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand img { height: 52px; }
  .brand h1 { margin: 0; font-size: 20px; color: #E5CA95; font-family: Georgia, serif; letter-spacing: 0.08em; }
  .brand p { margin: 3px 0 0; font-size: 11px; color: #94A3B8; }
  .badge { background: ${balance === 0 && paid > 0 ? '#10B981' : '#D3AF70'}; color: ${balance === 0 && paid > 0 ? '#FFFFFF' : '#050D1C'}; padding: 5px 14px; border-radius: 99px; font-size: 11px; font-weight: 800; letter-spacing: 0.12em; }
  .card { background: rgba(16,35,63,0.72); border: 1px solid rgba(211,175,112,0.28); border-radius: 12px; padding: 16px 18px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th { background: rgba(211,175,112,0.18); color: #E5CA95; padding: 10px 12px; text-align: left; font-size: 11px; text-transform: uppercase; }
  td { padding: 10px 12px; font-size: 12.5px; border-bottom: 1px solid rgba(255,255,255,0.08); }
  .num { text-align: right; }
  .gold { color: #E5CA95; font-weight: 600; }
  .sum { margin-top: 22px; margin-left: auto; width: 290px; background: rgba(16,35,63,0.85); border: 1px solid rgba(211,175,112,0.38); border-radius: 12px; padding: 14px 18px; font-size: 13px; }
  .sum div { display: flex; justify-content: space-between; margin: 6px 0; }
  .sum .bal { border-top: 1px solid rgba(211,175,112,0.35); padding-top: 10px; font-size: 16px; font-weight: 700; color: #E5CA95; }
  .foot { margin-top: 32px; font-size: 11px; color: #94A3B8; text-align: center; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 14px; }
</style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div class="brand">
        <img src="${origin}/brand/logo-white.png" alt="XPYLORA" />
        <div>
          <h1>XPYLORA PRODUCTION</h1>
          <p>Gampaha, Sri Lanka · Island-Wide Service · 070 688 8055</p>
        </div>
      </div>
      <div style="text-align:right;">
        <div class="badge">${balance === 0 && paid > 0 ? 'PAID IN FULL' : 'PAYMENT RECEIPT'}</div>
        <div style="font-family:monospace;font-size:14px;margin-top:6px;">${esc(b.reference_code)}</div>
      </div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;font-size:13px;">
        <div>
          <strong style="color:#E5CA95;">Received From:</strong> ${esc(b.client_name)}<br/>
          <span style="color:#94A3B8;">${esc(b.phone)}</span>
        </div>
        <div style="text-align:right;">
          <strong style="color:#E5CA95;">Event:</strong> ${esc(b.event_type)}<br/>
          <span style="color:#94A3B8;">${esc(b.event_date)} · ${esc(b.location)}</span>
        </div>
      </div>
    </div>

    <table>
      <thead><tr><th>#</th><th>Date</th><th>Description</th><th class="num">Amount</th></tr></thead>
      <tbody>${payRows}</tbody>
    </table>

    <div class="sum">
      <div><span>Contract Total</span><span>${formatLKR(b.total_amount)}</span></div>
      <div><span>Total Paid</span><span style="color:#6EE7B7;">${formatLKR(paid)}</span></div>
      <div class="bal"><span>Balance Due</span><span>${formatLKR(balance)}</span></div>
    </div>

    <div class="foot">Thank you for choosing XPYLORA Production! Issued on ${esc(getColomboToday())}.</div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 300); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=740');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}
