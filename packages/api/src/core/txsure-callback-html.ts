import { createHttpClient } from "@estud/db";
import { FinanceService } from "../modules/finance/finance.service";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getStatusUi(txsureStatus?: string | null, localStatus?: string | null, isCancelPage = false) {
  if (txsureStatus === "approved" || localStatus === "VERIFIED") {
    return {
      badge: "Payment Confirmed",
      title: "Payment Verified!",
      subtitle:
        "Your payment is confirmed via TXSure. Your order details and status are updated below.",
      accent: "#059669",
      bg: "#ECFDF5",
      border: "#A7F3D0",
    };
  }
  if (txsureStatus === "submitted" || localStatus === "SUBMITTED") {
    return {
      badge: "Submitted • Reviewing Receipt",
      title: "Receipt Submitted — Verifying",
      subtitle:
        "TXSure received your transfer proof. Tap Refresh Status below to check once it is approved.",
      accent: "#2563EB",
      bg: "#EFF6FF",
      border: "#BFDBFE",
    };
  }
  if (txsureStatus === "rejected") {
    return {
      badge: "Payment Declined",
      title: "Payment Was Declined",
      subtitle: "The submitted proof was declined. You can start a new payment anytime.",
      accent: "#DC2626",
      bg: "#FEF2F2",
      border: "#FECACA",
    };
  }
  if (isCancelPage || txsureStatus === "canceled" || txsureStatus === "expired") {
    return {
      badge: txsureStatus === "expired" ? "Session Expired" : "Checkout Canceled",
      title: "Checkout Canceled",
      subtitle:
        "No payment was completed yet. You can resume or start a fresh payment below whenever ready.",
      accent: "#475569",
      bg: "#F1F5F9",
      border: "#CBD5E1",
    };
  }
  return {
    badge: "Awaiting Transfer Confirmation",
    title: "Checkout Status",
    subtitle:
      "Complete your Telebirr / CBE transfer on TXSure, then tap Refresh Status below to sync.",
    accent: "#D97706",
    bg: "#FFFBEB",
    border: "#FDE68A",
  };
}

export async function renderTxsureCallbackHtml(
  variant: "success" | "cancel",
  url: URL
): Promise<Response> {
  const rawSessionId =
    url.searchParams.get("session_id") ||
    url.searchParams.get("txsure_session") ||
    url.searchParams.get("checkout_id") ||
    undefined;
  const sessionId =
    rawSessionId && !rawSessionId.includes("{") && !rawSessionId.includes("}")
      ? rawSessionId.trim()
      : undefined;
  const paymentId = url.searchParams.get("payment_id")?.trim() || undefined;

  let data: any = null;
  let errorMsg: string | null = null;

  if (paymentId || sessionId) {
    try {
      const db = createHttpClient();
      const finance = new FinanceService(db);
      data = await finance.syncTxsurePayment({ paymentId, sessionId });
    } catch (err: any) {
      errorMsg = err?.message || "Could not load payment details.";
    }
  }

  const ui = getStatusUi(
    data?.txsureStatus,
    data?.localStatus,
    variant === "cancel"
  );

  const refDisplay =
    data?.txsureReference || data?.paymentReference || sessionId || "N/A";
  const amountDisplay =
    data?.amount !== undefined ? `ETB ${Number(data.amount).toLocaleString()}` : "—";

  const purposeLabel =
    data?.purpose === "LISTING_POST_FEE"
      ? "One-Time Listing Fee"
      : data?.purpose === "EXCHANGE_FEE"
      ? "Item Swap Fee"
      : "Buyer Protected Order";

  const isConfirmed = data?.txsureStatus === "approved" || data?.localStatus === "VERIFIED";
  const isSubmitted = data?.txsureStatus === "submitted" || data?.localStatus === "SUBMITTED";
  const canResumeUrl =
    !isConfirmed && !isSubmitted && data?.checkoutUrl ? data.checkoutUrl : null;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(ui.title)} | Bekise Marketplace</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F8FAFC; color: #0F172A; padding: 20px 14px; }
    .card { max-width: 560px; margin: 16px auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 45px -15px rgba(15,23,42,0.1); }
    .header { padding: 28px 24px 22px; text-align: center; border-bottom: 1px solid #F1F5F9; }
    .badge { display: inline-block; padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; border: 1px solid ${ui.border}; background: ${ui.bg}; color: ${ui.accent}; }
    h1 { margin: 14px 0 8px; font-size: 24px; font-weight: 900; letter-spacing: -0.02em; }
    .sub { margin: 0 auto; max-width: 420px; font-size: 13px; color: #64748B; line-height: 1.5; }
    .body { padding: 22px 24px 26px; display: grid; gap: 16px; }
    .summary { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 18px; padding: 16px; display: grid; gap: 14px; }
    .item-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid #E2E8F0; }
    .purpose { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #94A3B8; }
    .title { font-size: 15px; font-weight: 800; color: #0F172A; margin-top: 2px; }
    .meta-sub { font-size: 12px; color: #64748B; margin-top: 2px; }
    .amount { text-align: right; font-size: 17px; font-weight: 900; color: #0F172A; white-space: nowrap; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    @media (max-width: 480px) { .grid { grid-template-columns: 1fr; } }
    .cell { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 10px 12px; }
    .lbl { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #94A3B8; }
    .val { font-size: 12px; font-weight: 700; color: #0F172A; margin-top: 3px; word-break: break-all; }
    .pin-box { background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 16px; padding: 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .pin-code { font-family: monospace; font-size: 24px; font-weight: 900; letter-spacing: 0.2em; color: #065F46; background: #FFFFFF; padding: 6px 14px; border-radius: 10px; border: 1px solid #A7F3D0; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 11px 18px; border-radius: 999px; font-size: 12px; font-weight: 800; text-decoration: none; cursor: pointer; border: 1px solid #CBD5E1; background: #FFFFFF; color: #0F172A; }
    .btn-primary { background: #059669; border-color: #059669; color: #FFFFFF; }
    .btn-orange { background: #F97316; border-color: #F97316; color: #FFFFFF; }
    .support { background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 16px; padding: 14px 16px; font-size: 12px; color: #334155; line-height: 1.5; }
    .support strong { color: #0F172A; }
    .err { background: #FEF2F2; border: 1px solid #FECACA; color: #B91C1C; padding: 12px 14px; border-radius: 14px; font-size: 12px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <span class="badge">${escapeHtml(ui.badge)}</span>
      <h1>${escapeHtml(ui.title)}</h1>
      <p class="sub">${escapeHtml(ui.subtitle)}</p>
    </div>
    <div class="body">
      ${errorMsg ? `<div class="err">${escapeHtml(errorMsg)}</div>` : ""}
      ${
        !paymentId && !sessionId
          ? `<div class="err">No checkout session_id or payment_id was included in this link. Return to the Bekise app Activity tab to check your payments.</div>`
          : ""
      }
      ${
        data
          ? `<div class="summary">
        <div class="item-row">
          <div>
            <div class="purpose">${escapeHtml(purposeLabel)}</div>
            <div class="title">${escapeHtml(data.title)}</div>
            <div class="meta-sub">${escapeHtml(data.campusName)}</div>
          </div>
          <div class="amount">${escapeHtml(amountDisplay)}</div>
        </div>
        <div class="grid">
          <div class="cell">
            <div class="lbl">Status</div>
            <div class="val">${escapeHtml(data.txsureStatus)} (${escapeHtml(data.localStatus)})</div>
          </div>
          <div class="cell">
            <div class="lbl">TXSure Reference</div>
            <div class="val">${escapeHtml(refDisplay)}</div>
          </div>
          ${
            data.orderNumber
              ? `<div class="cell"><div class="lbl">Order Number</div><div class="val">${escapeHtml(data.orderNumber)}</div></div>`
              : ""
          }
          <div class="cell">
            <div class="lbl">Session ID</div>
            <div class="val">${escapeHtml(data.txsureSessionId || sessionId || data.paymentId)}</div>
          </div>
        </div>
        ${
          data.handoverPin
            ? `<div class="pin-box">
          <div>
            <div style="font-size:12px;font-weight:800;color:#065F46;">Pickup Code Unlocked</div>
            <div style="font-size:11px;color:#047857;">Show or enter this code only after checking your item.</div>
          </div>
          <div class="pin-code">${escapeHtml(data.handoverPin)}</div>
        </div>`
            : ""
        }
      </div>`
          : ""
      }
      <div class="actions">
        ${
          paymentId || sessionId
            ? `<button type="button" class="btn" onclick="refreshStatus()">Refresh Status</button>`
            : ""
        }
        ${
          canResumeUrl
            ? `<a href="${escapeHtml(canResumeUrl)}" class="btn btn-primary">Complete Payment on TXSure</a>`
            : ""
        }
        ${
          !isConfirmed && !canResumeUrl && data?.productId
            ? `<button type="button" class="btn btn-primary" onclick="retryCheckout()">Try Payment Again</button>`
            : ""
        }
        <button type="button" class="btn btn-orange" onclick="returnToApp()">Return to Bekise App</button>
      </div>
      <div class="support">
        <strong>Taking too long or need help?</strong><br/>
        Share reference <strong style="font-family:monospace;">${escapeHtml(refDisplay)}</strong> with Bekise support:<br/>
        Email: <strong>${escapeHtml(data?.supportContact?.email || "support@bekise.et")}</strong> &bull;
        Telegram: <strong>${escapeHtml(data?.supportContact?.telegram || "@BekiseSupport")}</strong>
        ${
          data?.supportContact?.telebirrSupport
            ? ` &bull; Phone: <strong>${escapeHtml(data.supportContact.telebirrSupport)}</strong>`
            : ""
        }
      </div>
    </div>
  </div>
  <script>
    function refreshStatus() {
      window.location.reload();
    }
    function returnToApp() {
      try { window.close(); } catch (e) {}
      alert("You can now switch back to the Bekise mobile app and check your Activity tab.");
    }
    async function retryCheckout() {
      var purpose = ${JSON.stringify(data?.purpose || "")};
      var productId = ${JSON.stringify(data?.productId || "")};
      var exchangeId = ${JSON.stringify(data?.exchangeId || "")};
      var proc = purpose === "LISTING_POST_FEE"
        ? "products.initiatePostingFeeCheckout"
        : purpose === "EXCHANGE_FEE"
        ? "exchanges.initiateExchangeFeeCheckout"
        : "orders.initiateTxsureEscrowCheckout";
      var body = purpose === "EXCHANGE_FEE"
        ? { "0": { json: { exchangeId: exchangeId } } }
        : { "0": { json: { productId: productId, termsAccepted: true } } };
      try {
        var res = await fetch("/api/trpc/" + proc + "?batch=1", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        var json = await res.json();
        var url = json && json[0] && json[0].result && json[0].result.data && json[0].result.data.json && json[0].result.data.json.checkoutUrl;
        if (url) { window.location.href = url; return; }
      } catch (e) {}
      alert("Could not restart checkout. Please retry from inside the Bekise app.");
    }
  </script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
