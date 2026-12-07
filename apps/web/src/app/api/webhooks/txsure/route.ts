import { handleTxsureWebhookRequest } from "@estud/api";

export const maxDuration = 60;

export async function POST(req: Request) {
  return handleTxsureWebhookRequest(req);
}
