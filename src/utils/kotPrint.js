const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const ORDER_TYPE_LABELS = {
  DINE_IN: "Dine-In",
  TAKEAWAY: "Takeaway",
  DELIVERY: "Delivery"
};

export function formatOrderNotesWithMeta(orderType, tableNumber, rawNotes = "") {
  const cleanNotes = String(rawNotes || "").trim();
  const label = ORDER_TYPE_LABELS[orderType] || "Dine-In";
  const cleanTable = orderType === "DINE_IN" ? String(tableNumber || "").trim() : "";
  const tag = cleanTable ? `[${label} · Table ${cleanTable}]` : `[${label}]`;
  if (!cleanNotes) return tag;
  if (cleanNotes.startsWith("[Dine-In") || cleanNotes.startsWith("[Takeaway") || cleanNotes.startsWith("[Delivery")) {
    return cleanNotes;
  }
  return `${tag} ${cleanNotes}`;
}

export function parseOrderMetaFromNotes(notes = "") {
  const raw = String(notes || "").trim();
  let orderType = "DINE_IN";
  let tableNumber = "";
  let instructions = raw;

  const bracketMatch = raw.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (bracketMatch) {
    const meta = bracketMatch[1];
    instructions = bracketMatch[2] || "";
    if (/takeaway/i.test(meta)) orderType = "TAKEAWAY";
    else if (/delivery/i.test(meta)) orderType = "DELIVERY";
    else orderType = "DINE_IN";
    const tableMatch = meta.match(/table\s+([^·|]+)/i);
    if (tableMatch) tableNumber = tableMatch[1].trim();
  } else {
    const tableMatch = raw.match(/table\s+([a-z0-9-]+)/i);
    if (tableMatch) tableNumber = tableMatch[1].trim();
  }

  return { orderType, tableNumber, instructions };
}

export function printKitchenTicket({
  cafeName = "TeaMax Cafe",
  orderNumber = "",
  orderType = "DINE_IN",
  tableNumber = "",
  guestName = "Walk-In Guest",
  notes = "",
  items = [],
  createdAt = new Date()
}) {
  const validItems = (items || []).filter((i) => i && (i.name || i.serviceName || i.productName));
  if (validItems.length === 0) return false;

  const orderLabel = ORDER_TYPE_LABELS[orderType] || String(orderType || "Dine-In");
  const timeStr = new Date(createdAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });

  const rowsHtml = validItems
    .map((item) => {
      const name = item.name || item.serviceName || item.productName || "Item";
      const qty = Math.max(1, Math.floor(Number(item.qty || 1)));
      const note = item.complimentaryRemark ? `<div class="item-note">Note: ${escapeHtml(item.complimentaryRemark)}</div>` : "";
      return `
        <tr>
          <td class="qty">${qty}x</td>
          <td class="item-name">${escapeHtml(name)}${note}</td>
        </tr>
      `;
    })
    .join("");

  const cleanTable = orderType === "DINE_IN" ? String(tableNumber || "").trim() : "";
  const cleanNotes = String(notes || "").trim();

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>KOT ${escapeHtml(orderNumber || "Draft")}</title>
  <style>
    @page { size: 80mm auto; margin: 4mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Courier New", Courier, monospace;
      width: 72mm;
      margin: 0 auto;
      padding: 6px 4px;
      color: #000;
      font-size: 13px;
      line-height: 1.35;
    }
    .center { text-align: center; }
    .cafe { font-size: 15px; font-weight: 800; letter-spacing: 0.5px; }
    .kot-title {
      margin: 6px 0;
      padding: 4px 6px;
      border-top: 2px dashed #000;
      border-bottom: 2px dashed #000;
      font-size: 16px;
      font-weight: 900;
      letter-spacing: 1px;
    }
    .badges {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 8px 0;
      gap: 6px;
    }
    .badge {
      border: 2px solid #000;
      padding: 3px 8px;
      font-weight: 900;
      font-size: 14px;
      text-transform: uppercase;
    }
    .meta { font-size: 12px; margin-bottom: 8px; border-bottom: 1px dashed #000; padding-bottom: 6px; }
    .meta div { display: flex; justify-content: space-between; gap: 8px; }
    table { width: 100%; border-collapse: collapse; margin: 6px 0; }
    th { text-align: left; border-bottom: 1px solid #000; padding: 4px 0; font-size: 12px; }
    td { padding: 6px 0; vertical-align: top; border-bottom: 1px dotted #999; }
    td.qty { width: 38px; font-size: 16px; font-weight: 900; }
    td.item-name { font-size: 15px; font-weight: 700; }
    .item-note { font-size: 11px; font-weight: 400; margin-top: 2px; }
    .notes {
      margin-top: 8px;
      padding: 6px;
      border: 1px dashed #000;
      font-size: 12px;
      font-weight: 700;
    }
    .footer {
      margin-top: 10px;
      text-align: center;
      font-size: 11px;
      border-top: 1px dashed #000;
      padding-top: 6px;
    }
  </style>
</head>
<body>
  <div class="center cafe">${escapeHtml(cafeName)}</div>
  <div class="center kot-title">KITCHEN ORDER TICKET</div>
  <div class="badges">
    <span class="badge">${escapeHtml(orderLabel)}</span>
    ${cleanTable ? `<span class="badge">TABLE ${escapeHtml(cleanTable)}</span>` : ""}
  </div>
  <div class="meta">
    <div><span>Order #:</span><strong>${escapeHtml(orderNumber || "COUNTER KOT")}</strong></div>
    <div><span>Guest:</span><strong>${escapeHtml(guestName || "Walk-In Guest")}</strong></div>
    <div><span>Time:</span><span>${escapeHtml(timeStr)}</span></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>QTY</th>
        <th>ITEM</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
  ${cleanNotes ? `<div class="notes">PREP NOTES: ${escapeHtml(cleanNotes)}</div>` : ""}
  <div class="footer">Total Items: ${validItems.reduce((sum, i) => sum + Math.max(1, Math.floor(Number(i.qty || 1))), 0)}</div>
  <script>
    window.onload = function() {
      window.focus();
      window.print();
      setTimeout(function() { window.close(); }, 300);
    };
  </script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=380,height=600");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
