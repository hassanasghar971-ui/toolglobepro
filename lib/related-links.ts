import { getAllTools, getToolBySlug, getToolsByCategory } from "@/lib/tools";
import type { ToolDefinition } from "@/lib/types";

/*
  Builds the "More free tools" list for one tool page.

  Order: the tool's own curated related slugs first, then the next
  two tools in the same category (wrapping round at the end of the
  category), then further category neighbours, then any tool.

  Because every tool links to the two tools after it in its category,
  every tool is linked from the two tools before it. Nothing is random,
  so the server and the browser always produce the same list.
*/

export const RELATED_LIMIT = 6;
const REQUIRED_NEIGHBOURS = 2;

export function getPageRelatedTools(
  tool: ToolDefinition,
  limit = RELATED_LIMIT
): ToolDefinition[] {
  const peers = getToolsByCategory(tool.category);
  const count = peers.length;
  const start = peers.findIndex((t) => t.slug === tool.slug);

  const required: ToolDefinition[] = [];
  if (start >= 0 && count > REQUIRED_NEIGHBOURS) {
    for (let step = 1; step <= REQUIRED_NEIGHBOURS; step += 1) {
      const peer = peers[(start + step) % count];
      if (peer && peer.slug !== tool.slug) required.push(peer);
    }
  }
  const requiredSlugs = new Set<string>(required.map((t) => t.slug));

  const picked: ToolDefinition[] = [];
  const seen = new Set<string>([tool.slug]);
  const add = (candidate?: ToolDefinition): boolean => {
    if (!candidate) return false;
    if (seen.has(candidate.slug)) return false;
    if (picked.length >= limit) return false;
    seen.add(candidate.slug);
    picked.push(candidate);
    return true;
  };

  const curatedRoom = Math.max(0, limit - required.length);
  let curatedCount = 0;
  for (const slug of tool.related ?? []) {
    if (curatedCount >= curatedRoom) break;
    if (requiredSlugs.has(slug)) continue;
    if (add(getToolBySlug(slug))) curatedCount += 1;
  }

  for (const peer of required) add(peer);

  if (start >= 0) {
    for (let step = REQUIRED_NEIGHBOURS + 1; step < count; step += 1) {
      if (picked.length >= limit) break;
      add(peers[(start + step) % count]);
    }
  }

  for (const any of getAllTools()) {
    if (picked.length >= limit) break;
    add(any);
  }

  return picked;
}
