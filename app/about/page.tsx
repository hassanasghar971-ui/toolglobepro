import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { SITE, LEGAL_UPDATED_ISO, whatsappLink } from "@/lib/site";
import { webPageSchema } from "@/lib/schema";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/seo/JsonLd";

export const metadata = buildMetadata({
  title: "About Us: Free, Private Browser Tools",
  description:
    "ToolGlobe Pro is a set of free, private, browser-based tools built by Hassan Asghar. Your files and text stay in your browser, with no sign-up.",
  path: "/about",
  keywords: ["about toolglobe pro", "private online tools", "Hassan Asghar"],
});

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <JsonLd
        data={webPageSchema({
          name: "About ToolGlobe Pro",
          description: "Who builds ToolGlobe Pro and how it works.",
          path: "/about",
          type: "AboutPage",
          modified: LEGAL_UPDATED_ISO,
        })}
      />
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "About", href: "/about" },
        ]}
      />
      <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        About ToolGlobe Pro
      </h1>
      <div className="article">
        <p>
          ToolGlobe Pro started with a simple annoyance: every time I needed a quick utility, such as counting the words in a draft or tidying a block of JSON, the &quot;free&quot; tool I found asked me to upload my data to someone else&apos;s server. For anything remotely sensitive, that never sat right with me.
        </p>
        <p>
          So I built the kind of toolbox I wanted to use myself: fast, clean, free, and honest about what happens to your data. For almost every tool, nothing happens to it. Your text and files stay in your browser.
        </p>
        <h2>How it works</h2>
        <p>
          Modern browsers are far more capable than most people realise. The tools do their work on your own device, and some of the larger ones use Web Workers to keep heavy jobs off the main thread, so a big file is less likely to freeze your tab. Because the work runs on your device, there is no upload queue and no waiting on a remote server.
        </p>
        <p>
          File tools state their own size limit on the page. Some of them accept files up to 600 MB each: the image compressor, the text file splitter, CSV to JSON and the file encryptor. The file merger counts 600 MB across all of its files together, and the file encryptor also stops at 1 GB in total per run. The ZIP tool creates archives up to 1 GB in total and opens ZIP files up to 4 GB. Most other tools are set lower, because photo work needs far more memory than text does. These numbers are caps, not promises: a phone with little free memory may manage less than a laptop, and the tools say so when a file is over their limit.
        </p>
        <h2>What you will find here</h2>
        <p>
          The tools are grouped into categories, so you can browse by task. New tools are added over time, and the home page always shows the full list.
        </p>
        <ul>
          <li>
            <Link href="/category/image-tools">Image Tools</Link> compress, resize, crop, watermark and combine photos, make ID photos and split a picture into a grid.
          </li>
          <li>
            <Link href="/category/converters">Converters</Link> change image formats, turn SVG into PNG, make GIFs, and convert CSV, Excel and subtitle files.
          </li>
          <li>
            <Link href="/category/text-tools">Text Tools</Link> help you count, convert, compare and clean up text.
          </li>
          <li>
            <Link href="/category/document-text-helpers">Document and Text Helpers</Link> cover Markdown, readability checks, citations, reading text aloud and a simple resume builder.
          </li>
          <li>
            <Link href="/category/developer-tools">Developer Tools</Link> handle JSON, Base64, tokens, regular expressions, cron schedules and unique IDs.
          </li>
          <li>
            <Link href="/category/data-tools">Data Tools</Link> clean up and convert CSV, JSON, XML and YAML, and turn numbers into charts.
          </li>
          <li>
            <Link href="/category/encoding-decoding-tools">Encoding and Decoding Tools</Link> work with URLs, binary, Morse code, Roman numerals, number bases and HTML entities.
          </li>
          <li>
            <Link href="/category/security-tools">Security Tools</Link> cover passwords, hashes, file encryption, login codes and email headers.
          </li>
          <li>
            <Link href="/category/privacy-tools">Privacy Tools</Link> remove hidden details from photos and documents, hide personal details in text, blur parts of a photo and clean tracking links.
          </li>
          <li>
            <Link href="/category/file-tools">File Tools</Link> split and merge text files, pack and open ZIP files, make PDFs from photos and scans, and check what a file really is.
          </li>
          <li>
            <Link href="/category/math-calculators">Math Calculators</Link> work out percentages, loans, fractions, averages, tax, margins, zakat and more.
          </li>
          <li>
            <Link href="/category/unit-converters">Unit Converters</Link> change units, recipe measurements, fuel economy, aspect ratios, electricity costs and land areas.
          </li>
          <li>
            <Link href="/category/time-date-tools">Time and Date Tools</Link> handle timestamps, ages, time zones, date gaps, Hijri dates, due dates and sleep cycles.
          </li>
          <li>
            <Link href="/category/seo-tools">SEO Tools</Link> help with slugs, meta tags, campaign links, structured data, favicons and robots.txt.
          </li>
          <li>
            <Link href="/category/social-media-tools">Social Media Tools</Link> help you format posts, check limits, plan hashtags and estimate video earnings.
          </li>
          <li>
            <Link href="/category/generators">Generators</Link> make QR codes, barcodes, placeholder text, random picks and signatures.
          </li>
          <li>
            <Link href="/category/productivity-tools">Productivity Tools</Link> include a focus timer, a teleprompter, a notepad, work-hours and invoice tools, and a freelance rate calculator.
          </li>
          <li>
            <Link href="/category/design-color-tools">Design and Color Tools</Link> convert and check colours, pick colours from photos, build palettes and gradients, and preview colour blindness.
          </li>
          <li>
            <Link href="/category/web-utility-tools">Web Utility Tools</Link> check your browser, typing speed, camera, microphone and screen, and record your screen or webcam.
          </li>
          <li>
            <Link href="/category/network-tools">Network Tools</Link> cover IP addresses, subnets, DNS records, download times and internet speed needs.
          </li>
        </ul>
        <h2>What we stand for</h2>
        <ul>
          <li>
            <strong>Privacy first.</strong> Your content is processed locally. A few tools have to contact an outside service to do their job, such as the IP lookup, the DNS lookup and the password breach check, and reading text aloud may use online voices in some browsers. Where that happens, the tool page says so plainly. Some tools also remember your settings or drafts, but only in your own browser.
          </li>
          <li>
            <strong>Genuinely free.</strong> No accounts, paywalls or daily limits. The &quot;Pro&quot; in the name is just part of the brand: there is no paid plan and no upgrade. The site currently shows no advertising. If that changes to help cover hosting and development time, the Privacy Policy will be updated first.
          </li>
          <li>
            <strong>Useful explanations.</strong> Each tool comes with practical, human-written guidance, so you know what the output means and when to trust it.
          </li>
          <li>
            <strong>No hidden extras.</strong> There is nothing to sign up for, and the site currently loads no advertising scripts. If ads are added later, we will update the Privacy Policy first and show a consent choice where the law requires one. Read the{" "}
            <Link href="/privacy-policy">Privacy Policy</Link> for the details.
          </li>
        </ul>
        <h2>Who is behind it</h2>
        <p>
          ToolGlobe Pro is designed, built and maintained by <strong>{SITE.owner.name}</strong>, an independent web developer. I read every message, so if you spot a bug, want a new tool or have a partnership idea, reach out through the <Link href="/contact">contact page</Link>, by email at <a href={`mailto:${SITE.owner.email}`}>{SITE.owner.email}</a>, or on WhatsApp at{" "}
          <a href={whatsappLink(SITE.owner.whatsapp[0].number)} rel="noopener noreferrer" target="_blank">
            {SITE.owner.whatsapp[0].display}
          </a>
          .
        </p>
      </div>
    </div>
  );
}
