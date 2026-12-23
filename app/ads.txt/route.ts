export const dynamic = "force-static";

export function GET() {
  const raw = process.env.ADS_TXT_CONTENT?.replace(/\\n/g, "\n").trim();
  const body = raw
    ? `${raw}\n`
    : "# ads.txt: no advertising partners are authorised for this site yet.\n";

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
