// scripts/audit-tools.ts  →  npx tsx scripts/audit-tools.ts
import { tools } from "../lib/tools";

const slugs = new Set(tools.map(t => t.slug));
const seen = new Map<string, string>();
const today = new Date().toISOString().slice(0, 10);

for (const t of tools) {
  const issues: string[] = [];
  if (!t.intro) issues.push("no intro");
  if ((t.howTo?.length ?? 0) < 3) issues.push("howTo < 3");
  if ((t.faqs?.length ?? 0) < 3) issues.push("faqs < 3");
  if ((t.sections?.length ?? 0) < 2) issues.push("sections < 2");
  if ((t.related?.length ?? 0) < 3) issues.push("related < 3");
  for (const r of t.related ?? [])
    if (!slugs.has(r)) issues.push(`broken related: ${r}`);
  if (t.dateModified > today) issues.push("future date");

  const texts = [
    t.metaTitle, t.metaDescription, t.intro,
    ...(t.sections ?? []).flatMap(s => s.paragraphs),
    ...(t.faqs ?? []).map(f => f.a),
  ];
  for (const x of texts.filter(Boolean)) {
    const other = seen.get(x!);
    if (other && other !== t.slug) issues.push(`duplicate text with ${other}`);
    seen.set(x!, t.slug);
  }
  if (issues.length) console.log(t.slug, "→", issues.join("; "));
}
