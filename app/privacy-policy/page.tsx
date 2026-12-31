import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import LegalLayout from "@/components/layout/LegalLayout";

export const metadata = buildMetadata({
  title: "Privacy Policy",
  description:
    "How ToolGlobe Pro handles your data: browser-side processing, the few tools that need an outside service, hosting logs and your privacy rights.",
  path: "/privacy-policy",
  keywords: ["privacy policy", "toolglobe pro privacy"],
});

export default function PrivacyPolicyPage() {
  return (
    <LegalLayout title="Privacy Policy" description="How ToolGlobe Pro handles your data." path="/privacy-policy">
      <p>
        This policy explains what information {SITE.name} (&quot;we&quot;, &quot;us&quot;) handles when you visit{" "}
        {SITE.url} and use our tools, and the choices you have. The short version: file and text tools run on your device; a few network tools, such as IP lookup, use outside services.
      </p>
      <h2>1. The content you process</h2>
      <p>
        Text and files you enter into our file and text tools are processed locally in your browser. We do not upload, receive, store or inspect them.
      </p>
      <p>
        A few tools are different by nature, because they need the internet to answer:
      </p>
      <ul>
        <li>
          <strong>My IP Address &amp; Location Finder.</strong> Your browser contacts ipwho.is, a third-party geolocation service, which receives your IP address. If you look up another address, that address is sent to it too.
        </li>
        <li>
          <strong>DNS lookup.</strong> The domain you type is sent to an outside DNS service.
        </li>
        <li>
          <strong>Password breach check.</strong> Only a short prefix of a hash of the password is sent, never the password itself.
        </li>
        <li>
          <strong>Read-aloud features.</strong> These may use online voices provided by your browser or device.
        </li>
      </ul>
      <p>
        Outside services that are contacted over the internet can see your IP address and handle data under their own privacy policies.
      </p>
      <p>
        Tools that can use your camera or microphone, such as the Screen &amp; Webcam Recorder and the ID &amp; Passport Photo Maker, do so only after your browser asks for your permission. The pictures and sound stay on your device and are used only inside that tool.
      </p>
      <h2>2. Information we and our providers collect</h2>
      <ul>
        <li>
          <strong>Technical logs.</strong> Our hosting provider (Vercel) may automatically record standard request data such as IP address, browser type, pages requested and timestamps for security and reliability.
        </li>
        <li>
          <strong>Local storage on your device.</strong> We store your theme preference. Some tools also remember the options you picked last time, and the Typing Speed Test keeps your recent scores. These stay in your browser, are not sent to us and are not used to identify you. You can clear them at any time in your browser settings.
        </li>
        <li>
          <strong>Messages you send us.</strong> If you contact us by email or WhatsApp, we receive what you choose to send and use it only to reply.
        </li>
      </ul>
      <p>You do not need an account to use {SITE.name}, and we do not ask you to create one.</p>
      <h2>3. Advertising</h2>
      <p>
        {SITE.name} currently shows no advertising and loads no advertising scripts. We may apply to join an advertising programme such as Google AdSense in the future. If we do, advertising partners such as Google may use cookies and similar technologies to deliver and measure ads. Before any ads appear, we will update this policy, and where the law requires it we will show a consent choice first. We will not describe ads as running until they are.
      </p>
      <h2>4. Your rights</h2>
      <p>
        We hold very little personal data: mainly the messages you send us. Hosting logs are processed on the basis of our legitimate interest in keeping the site secure and reliable. Depending on where you live, including the EU, EEA, UK, Switzerland and California, you may have the right to access, correct, erase, restrict or port personal data we hold about you, to object to processing, and to complain to your local data protection authority. California residents may also ask what personal information we hold and ask us to delete it, and may use an authorised agent. We do not sell personal information, and we will not discriminate against you for exercising your rights. To make a request, use our <Link href="/contact">contact page</Link> or the email below. Because the site is hosted on a global network, data such as your IP address may be processed outside your country under appropriate safeguards.
      </p>
      <h2>5. Children</h2>
      <p>
        Our tools are general-purpose and not directed at children under 13 (or under 16 where local law sets a higher age). We do not knowingly collect personal information from children.
      </p>
      <h2>6. Retention and security</h2>
      <p>
        We keep very little: hosting logs are retained for the period set by our provider, and messages you send are kept only as long as needed to respond. Pages are served over HTTPS, and file and text tools run client-side, which reduces the data exposed in the first place.
      </p>
      <h2>7. Changes to this policy</h2>
      <p>
        We may update this policy as the site evolves, for example if we start showing ads. Material changes will be reflected on this page.
      </p>
      <h2>8. Contact</h2>
      <p>
        Questions or requests: <a href={`mailto:${SITE.owner.email}`}>{SITE.owner.email}</a> or via WhatsApp on {SITE.owner.whatsapp[0].display}. Operator: {SITE.owner.name}.
      </p>
    </LegalLayout>
  );
}
