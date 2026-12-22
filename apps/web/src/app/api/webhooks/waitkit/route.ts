import { handleWaitkitWebhookRequest } from "@estud/api";

export const maxDuration = 30;

export async function POST(req: Request) {
  return handleWaitkitWebhookRequest(req);
}
