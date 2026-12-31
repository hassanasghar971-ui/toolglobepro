import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { itemListSchema } from "@/lib/schema";
import { getActiveCategories, getAllTools, toSummary } from "@/lib/tools";
import type { FaqItem } from "@/lib/types";
import JsonLd from "@/components/seo/JsonLd";
import Icon from "@/components/ui/Icon";
import FaqList from "@/components/ui/FaqList";
import ToolExplorer from "@/components/home/ToolExplorer";
import CategoryGrid from "@/components/home/CategoryGrid";
import AdSlot from "@/components/ads/AdSlot";

// Set to true only when ads are approved and the Privacy Policy has been updated.
const ADS_ACTIVE: boolean = false;

const POPULAR_TOOLS = [
  { slug: "word-counter", label: "Word Counter" },
  { slug: "json-formatter", label: "JSON Formatter" },
  { slug: "image-compressor", label: "Image Compressor" },
  { slug: "qr-code-generator", label: "QR Code Generator" },
  { slug: "password-generator", label: "Password Generator" },
  { slug: "ip-lookup", label: "My IP Address" },
];

export const metadata = buildMetadata({
  title: `${SITE.name} – Free Online Tools That Run in Your Browser`,
  absoluteTitle: true,
  description:
    "Free online tools: word counter, JSON formatter, image tools, QR codes and more. No sign-up. File and text tools run on your device.",
  path: "/",
  keywords: [
    "free online tools",
    "browser based tools",
    "word counter",
    "json formatter",
    "password generator",
    "base64 encoder",
    "private online utilities",
  ],
});

const HOME_FAQS: FaqItem[] = [
  {
    q: "Are the tools on ToolGlobe Pro really free?",
    a: "Yes. Every tool is free to use with no account, no trial period and no limit on how often you use it. Pro in the name means professional-quality tools, not a paid plan: there is no premium tier and nothing is locked. The site currently shows no ads. If that ever changes, it will be to help cover hosting and development time, and the Privacy Policy will be updated first.",
  },
  {
    q: "Are my files or text uploaded to your servers?",
    a: "No. File and text tools process your content inside your browser using your own device's memory and processor. A few network tools, such as IP lookup, send the details they need to outside services, and that is stated on their pages.",
  },
  {
    q: "How big can the files be?",
    a: "It depends on the tool, and the file tools list their own limit on the page. A few go up to 600MB: the image compressor, the text file splitter, CSV to JSON and the file encryptor each take files up to 600MB, while the file merger counts 600MB across all of its files together. The ZIP tool creates archives up to 1GB in total. Photo tools such as the resizer, cropper and watermark maker take up to 50MB per photo, because each photo is fully decoded in memory. CSV cleaning takes up to 25MB, JSON to CSV up to 50MB, and pasted-text tools have smaller limits. These are caps, not promises: file tools run in your device's memory, so a phone reaches its limit sooner than a laptop.",
  },
  {
    q: "Do I need to install anything?",
    a: "Nothing at all. The tools work in current versions of Chrome, Edge, Firefox and Safari. A few features need specific support, for example screen recording needs a computer browser, and each tool says so on its page.",
  },
  {
    q: "How can I suggest a new tool or report a bug?",
    a: "Use the contact page to email or WhatsApp the developer directly. Real requests from real users decide what gets built next.",
  },
];

export default function HomePage() {
  const tools = getAllTools();
  const summaries = tools.map(toSummary);
  const categories = getActiveCategories();
  // Only link to tools that exist.
  const popular = POPULAR_TOOLS.filter((p) => tools.some((t) => t.slug === p.slug));

  return (
    <>
      <JsonLd
        data={itemListSchema(
          "ToolGlobe Pro tools",
          tools.map((t) => ({ name: t.name, path: `/tools/${t.slug}` })),
        )}
      />
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-brand-50 via-white to-white dark:from-brand-950/40 dark:via-slate-950 dark:to-slate-950"
        />
        <div className="mx-auto max-w-6xl px-4 py-8 text-center sm:px-6 sm:py-24">
          <p className="chip mx-auto">
            <Icon name="lock" size={14} /> Private by design · Runs in your browser
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 sm:mt-6 sm:text-5xl dark:text-white">
            Free online tools that{" "}
            <span className="bg-linear-to-r from-brand-600 to-cyan-500 bg-clip-text text-transparent">
              never upload your files
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-slate-600 sm:mt-5 sm:text-lg sm:leading-8 dark:text-slate-400">
            Word counters, JSON formatters, image tools and more. File and text tools run on your
            device; a few network tools, such as IP lookup, use outside services.
          </p>
          <nav aria-label="Popular tools" className="mx-auto mt-5 max-w-2xl">
            <ul className="flex flex-wrap justify-center gap-2">
              {popular.map((p) => (
                <li key={p.slug}>
                  <Link href={`/tools/${p.slug}`} className="chip py-2 hover:text-brand-700">
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-8">
            <a href="#tools" className="btn-primary px-6 py-3 text-base">
              Browse all tools <Icon name="arrow-right" size={18} />
            </a>
            <Link href="/about" className="btn-secondary px-6 py-3 text-base">
              How it works
            </Link>
          </div>
          <ul className="mx-auto mt-8 grid max-w-3xl gap-3 text-sm text-slate-600 sm:mt-10 sm:grid-cols-3 dark:text-slate-400">
            {[
              { icon: "shield", text: "No sign-up, no tracking of your content" },
              { icon: "zap", text: "No upload wait for file and text tools" },
              {
                icon: "upload",
                text: "Large files on selected tools, up to 600MB (ZIP archives up to 1GB)",
              },
            ].map((b) => (
              <li key={b.text} className="flex items-center justify-center gap-2">
                <Icon
                  name={b.icon as "shield" | "zap" | "upload"}
                  size={18}
                  className="text-brand-600 dark:text-brand-400"
                />
                {b.text}
              </li>
            ))}
          </ul>
        </div>
      </section>
      {/* Tool explorer */}
      <section id="tools" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          All tools
        </h2>
        <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-400">
          Pick a tool and start straight away. Use the filters or search to narrow things down.
        </p>
        <div className="mt-8">
          <ToolExplorer
            tools={summaries}
            categories={categories.map((c) => ({ slug: c.slug, name: c.name, count: c.count }))}
          />
        </div>
      </section>
      {ADS_ACTIVE && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <AdSlot slot="inline" />
        </div>
      )}
      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Browse by category
        </h2>
        <div className="mt-8">
          <CategoryGrid categories={categories} />
        </div>
      </section>
      {/* Editorial content */}
      <section className="border-t border-slate-200 bg-slate-50 py-14 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="article mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="mt-0!">Online tools without the usual trade-offs</h2>
          <p>
            Many free online utilities ask you to upload your document to a server you know nothing
            about, wait for it to come back, and hope nobody keeps a copy. That is a poor deal when
            you are working with a client contract, a private dataset or an unreleased draft.
          </p>
          <p>
            ToolGlobe Pro takes a different approach. File and text tools do their work inside your
            browser tab, and several of the larger tools use background workers so that a big file
            does not freeze the page. A few network tools, such as IP lookup, use outside services,
            and they say so on their pages.
          </p>
          <p>
            The collection is built for the jobs people actually search for every day: checking an
            essay against a word limit, tidying a JSON response before sending it to a teammate,
            creating a strong password, or turning a headline into a clean URL slug. Each tool
            page includes plain-English guidance, so you understand what the result means and not
            only how to get it.
          </p>
          <p>
            ToolGlobe Pro is independently built and maintained by {SITE.owner.name}. If something
            doesn&apos;t work the way you expect, or there is a tool you wish existed, the{" "}
            <Link href="/contact">contact page</Link> goes straight to the developer.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <FaqList faqs={HOME_FAQS} title="Frequently asked questions" />
      </section>
    </>
  );
}
