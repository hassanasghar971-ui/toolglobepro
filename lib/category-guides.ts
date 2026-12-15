export interface CategoryGuideItem {
  slug: string;
  when: string;
}

export interface CategoryGuide {
  slug: string;
  title: string;
  description: string;
  items: CategoryGuideItem[];
}

export const CATEGORY_GUIDES: Record<string, CategoryGuide> = {
  "social-media-tools": {
    slug: "social-media-tools",
    title: "Social Media Tools Guide",
    description:
      "Format captions, plan threads, check safe zones, calculate engagement, and estimate YouTube earnings.",
    items: [
      { slug: "social-media-character-counter", when: "Check post and caption lengths against platform limits." },
      { slug: "whatsapp-link-generator", when: "Create direct click-to-chat WhatsApp links with pre-filled messages." },
      { slug: "shorts-tiktok-safe-zone-checker", when: "Keep key visuals and text clear of UI overlays on Shorts and TikTok." },
      { slug: "linkedin-post-formatter", when: "Format LinkedIn posts for clean line breaks and readability." },
      { slug: "instagram-caption-line-break-generator", when: "Preserve clean spacing and line breaks in Instagram captions." },
      { slug: "utm-link-builder", when: "Tag campaign links with UTM parameters to track social traffic." },
      { slug: "carousel-post-maker", when: "Plan and structure multi-slide social carousel posts." },
      { slug: "thread-post-splitter", when: "Split long thoughts into numbered social thread posts." },
      { slug: "hashtag-set-manager", when: "Organize and reuse targeted hashtag sets across campaigns." },
      { slug: "link-in-bio-page-builder", when: "Build a clean link-in-bio destination for social profiles." },
      { slug: "engagement-rate-calculator", when: "Measure likes, comments, and interactions against reach or followers." },
      { slug: "youtube-earnings-calculator", when: "Use it to estimate YouTube ad income, a sponsorship price or the views you need." },
    ],
  },
  "text-tools": {
    slug: "text-tools",
    title: "Text Tools Guide",
    description:
      "Clean, split, merge, redact, inspect, and extract text or contact links right in your browser.",
    items: [
      { slug: "text-file-splitter", when: "Split large text files into smaller parts." },
      { slug: "text-redactor", when: "Mask or remove sensitive text before sharing." },
      { slug: "readability-score-checker", when: "Check reading ease and sentence clarity in drafts." },
      { slug: "text-csv-file-merger", when: "Combine multiple text or CSV files into one output." },
      { slug: "fancy-text-generator", when: "Create styled Unicode text variants for headings and bios." },
      { slug: "duplicate-line-remover", when: "Remove repeated lines from lists, logs, or word banks." },
      { slug: "email-phone-link-extractor", when: "Extract email addresses and phone numbers from pasted text." },
    ],
  },
};

export function getCategoryGuide(categorySlug: string): CategoryGuide | undefined {
  return CATEGORY_GUIDES[categorySlug];
}

export default CATEGORY_GUIDES;
