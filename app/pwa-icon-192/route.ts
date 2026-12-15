import { makeIcon } from "@/lib/pwa-icon";

export const dynamic = "force-static";

export function GET() {
  return makeIcon(192, false);
}
