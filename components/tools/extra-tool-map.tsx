"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

function ExtraSkeleton() {
  return <div className="card animate-pulse" style={{ minHeight: 240 }} aria-busy="true" />;
}

const PercentageCalculatorTool = dynamic(() => import("./PercentageCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const PomodoroTimerTool = dynamic(() => import("./PomodoroTimerTool"), { loading: () => <ExtraSkeleton /> });
const SocialMediaCharacterCounterTool = dynamic(() => import("./SocialMediaCharacterCounterTool"), { loading: () => <ExtraSkeleton /> });
const EmiCalculatorTool = dynamic(() => import("./EmiCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const MetaTagGeneratorTool = dynamic(() => import("./MetaTagGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const BrowserInfoTool = dynamic(() => import("./BrowserInfoTool"), { loading: () => <ExtraSkeleton /> });
const TextFileSplitterTool = dynamic(() => import("./TextFileSplitterTool"), { loading: () => <ExtraSkeleton /> });
const WhatsAppLinkGeneratorTool = dynamic(() => import("./WhatsAppLinkGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const ShortsSafeZoneCheckerTool = dynamic(() => import("./ShortsSafeZoneCheckerTool"), { loading: () => <ExtraSkeleton /> });
const LinkedInPostFormatterTool = dynamic(() => import("./LinkedInPostFormatterTool"), { loading: () => <ExtraSkeleton /> });
const TeleprompterTool = dynamic(() => import("./TeleprompterTool"), { loading: () => <ExtraSkeleton /> });
const WebpConverterTool = dynamic(() => import("./WebpConverterTool"), { loading: () => <ExtraSkeleton /> });
const CaptionLineBreakTool = dynamic(() => import("./CaptionLineBreakTool"), { loading: () => <ExtraSkeleton /> });
const JsonToCsvTool = dynamic(() => import("./JsonToCsvTool"), { loading: () => <ExtraSkeleton /> });
const AgeCalculatorTool = dynamic(() => import("./AgeCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const UtmBuilderTool = dynamic(() => import("./UtmBuilderTool"), { loading: () => <ExtraSkeleton /> });
const ContrastCheckerTool = dynamic(() => import("./ContrastCheckerTool"), { loading: () => <ExtraSkeleton /> });
const SubnetCalculatorTool = dynamic(() => import("./SubnetCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const TextBinaryConverterTool = dynamic(() => import("./TextBinaryConverterTool"), { loading: () => <ExtraSkeleton /> });
const TextRedactorTool = dynamic(() => import("./TextRedactorTool"), { loading: () => <ExtraSkeleton /> });
const CompoundInterestTool = dynamic(() => import("./CompoundInterestTool"), { loading: () => <ExtraSkeleton /> });
const CookingConverterTool = dynamic(() => import("./CookingConverterTool"), { loading: () => <ExtraSkeleton /> });
const RandomPickerTool = dynamic(() => import("./RandomPickerTool"), { loading: () => <ExtraSkeleton /> });
const JwtDecoderTool = dynamic(() => import("./JwtDecoderTool"), { loading: () => <ExtraSkeleton /> });
const ReadabilityCheckerTool = dynamic(() => import("./ReadabilityCheckerTool"), { loading: () => <ExtraSkeleton /> });
const FileMergerTool = dynamic(() => import("./FileMergerTool"), { loading: () => <ExtraSkeleton /> });
const SvgConverterTool = dynamic(() => import("./SvgConverterTool"), { loading: () => <ExtraSkeleton /> });
const TypingSpeedTool = dynamic(() => import("./TypingSpeedTool"), { loading: () => <ExtraSkeleton /> });
const VideoGifTool = dynamic(() => import("./VideoGifTool"), { loading: () => <ExtraSkeleton /> });
const ZipTool = dynamic(() => import("./ZipTool"), { loading: () => <ExtraSkeleton /> });
const RecorderTool = dynamic(() => import("./RecorderTool"), { loading: () => <ExtraSkeleton /> });
const PhotoMakerTool = dynamic(() => import("./PhotoMakerTool"), { loading: () => <ExtraSkeleton /> });
const ImagesGifTool = dynamic(() => import("./ImagesGifTool"), { loading: () => <ExtraSkeleton /> });
const FancyTextTool = dynamic(() => import("./FancyTextTool"), {
  loading: () => <ExtraSkeleton />,
});
const TimeZoneTool = dynamic(() => import("./TimeZoneTool"), {
  loading: () => <ExtraSkeleton />,
});
const ImageResizeTool = dynamic(() => import("./ImageResizeTool"), {
  loading: () => <ExtraSkeleton />,
});
const ImageCropTool = dynamic(() => import("./ImageCropTool"), {
  loading: () => <ExtraSkeleton />,
});
const WatermarkTool = dynamic(() => import("./WatermarkTool"), { loading: () => <ExtraSkeleton /> });
const FileCryptoTool = dynamic(() => import("./FileCryptoTool"), { loading: () => <ExtraSkeleton /> });
const CsvCleanerTool = dynamic(() => import("./CsvCleanerTool"), { loading: () => <ExtraSkeleton /> });
const PhotoRedactTool = dynamic(() => import("./PhotoRedactTool"), {
  loading: () => <ExtraSkeleton />,
});
const ImageColorPickerTool = dynamic(() => import("./ImageColorPickerTool"), {
  loading: () => <ExtraSkeleton />,
});
const CarouselPostMakerTool = dynamic(() => import("./CarouselPostMakerTool"), {
  loading: () => <ExtraSkeleton />,
});
const ThreadSplitterTool = dynamic(() => import("./ThreadSplitterTool"), {
  loading: () => <ExtraSkeleton />,
});
const HashtagSetManagerTool = dynamic(() => import("./HashtagSetManagerTool"), {
  loading: () => <ExtraSkeleton />,
});
const LinkInBioBuilderTool = dynamic(() => import("./LinkInBioBuilderTool"), {
  loading: () => <ExtraSkeleton />,
});
const EngagementRateCalculatorTool = dynamic(() => import("./EngagementRateCalculatorTool"), {
  loading: () => <ExtraSkeleton />,
});
const RegexTesterTool = dynamic(() => import("./RegexTesterTool"), { loading: () => <ExtraSkeleton /> });

export const EXTRA_TOOL_COMPONENTS: Record<string, ComponentType> = {
  "percentage-calculator": PercentageCalculatorTool,
  "pomodoro-timer": PomodoroTimerTool,
  "social-media-character-counter": SocialMediaCharacterCounterTool,
  "emi-calculator": EmiCalculatorTool,
  "meta-tag-generator": MetaTagGeneratorTool,
  "browser-info": BrowserInfoTool,
  "text-file-splitter": TextFileSplitterTool,
  "whatsapp-link-generator": WhatsAppLinkGeneratorTool,
  "shorts-tiktok-safe-zone-checker": ShortsSafeZoneCheckerTool,
  "linkedin-post-formatter": LinkedInPostFormatterTool,
  "online-teleprompter": TeleprompterTool,
  "image-to-webp-converter": WebpConverterTool,
  "instagram-caption-line-break-generator": CaptionLineBreakTool,
  "json-to-csv-converter": JsonToCsvTool,
  "age-calculator": AgeCalculatorTool,
  "utm-link-builder": UtmBuilderTool,
  "color-contrast-checker": ContrastCheckerTool,
  "ip-subnet-calculator": SubnetCalculatorTool,
  "text-to-binary-converter": TextBinaryConverterTool,
  "text-redactor": TextRedactorTool,
  "compound-interest-calculator": CompoundInterestTool,
  "cooking-measurement-converter": CookingConverterTool,
  "random-name-picker": RandomPickerTool,
  "jwt-decoder": JwtDecoderTool,
  "readability-score-checker": ReadabilityCheckerTool,
  "text-csv-file-merger": FileMergerTool,
  "svg-to-png-converter": SvgConverterTool,
  "typing-speed-test": TypingSpeedTool,
  "video-to-gif-maker": VideoGifTool,
  "zip-creator-extractor": ZipTool,
  "screen-webcam-recorder": RecorderTool,
  "id-passport-photo-maker": PhotoMakerTool,
  "images-to-gif-maker": ImagesGifTool,
  "fancy-text-generator": FancyTextTool,
  "time-zone-converter": TimeZoneTool,
  "image-resizer": ImageResizeTool,
  "image-cropper": ImageCropTool,
  "photo-watermark-maker": WatermarkTool,
  "file-encryptor": FileCryptoTool,
  "csv-cleaner": CsvCleanerTool,
  "photo-blur-redact": PhotoRedactTool,
  "image-color-picker": ImageColorPickerTool,
  "carousel-post-maker": CarouselPostMakerTool,
  "thread-post-splitter": ThreadSplitterTool,
  "hashtag-set-manager": HashtagSetManagerTool,
  "link-in-bio-page-builder": LinkInBioBuilderTool,
  "engagement-rate-calculator": EngagementRateCalculatorTool,
  "regex-tester": RegexTesterTool,
};

export const extraToolComponents = EXTRA_TOOL_COMPONENTS;

export function getExtraToolComponent(slug: string): ComponentType | undefined {
  return EXTRA_TOOL_COMPONENTS[slug];
}

export default EXTRA_TOOL_COMPONENTS;
export type GuideItem = { slug: string; when: string };

const GUIDES = {
  "image-tools": [
    { slug: "image-compressor", when: "Shrinking photos so they email, upload or fit a form limit. Handles many photos at once and can give you a ZIP." },
    { slug: "image-to-webp-converter", when: "Turning JPG and PNG photos into WebP for lighter web pages. Older Safari versions cannot create WebP files." },
    { slug: "id-passport-photo-maker", when: "Making an ID or passport photo at the size your form asks for. It does not detect faces, so check the rules for your country." },
    { slug: "image-resizer", when: "Setting an exact width and height in pixels, for a profile picture, a banner or a page layout." },
    { slug: "image-cropper", when: "Trimming a photo to the part that matters, or to a shape that fits where it will be used." },
    { slug: "photo-watermark-maker", when: "Stamping a watermark on photos before you share them, with up to 50 photos in one go." },
  ],
  "converters": [
    { slug: "image-format-converter", when: "Changing an image from one format to another, such as PNG to JPG or JPG to WebP." },
    { slug: "svg-to-png-converter", when: "Exporting an SVG logo or icon as a PNG that every app and form accepts." },
    { slug: "video-to-gif-maker", when: "Turning a short video clip into an animated GIF for chats and posts." },
    { slug: "images-to-gif-maker", when: "Putting several still photos in a row to make an animated GIF slideshow." },
  ],
  "social-media-tools": [
    { slug: "social-media-character-counter", when: "Checking a post against a platform's character limit before you publish it." },
    { slug: "whatsapp-link-generator", when: "Making a click-to-chat link that opens a WhatsApp conversation with your number." },
    { slug: "shorts-tiktok-safe-zone-checker", when: "Checking that captions and faces in a vertical video are not hidden under app buttons." },
    { slug: "linkedin-post-formatter", when: "Laying out a long LinkedIn post so the paragraphs and spacing read well." },
    { slug: "instagram-caption-line-break-generator", when: "Keeping blank lines and line breaks in an Instagram caption, so it does not collapse into one block." },
    { slug: "carousel-post-maker", when: "Turning text or a quote into swipeable slides or a quote image for Instagram, LinkedIn or Stories." },
    { slug: "thread-post-splitter", when: "Cutting a long text into numbered posts that fit the character limit of X, Threads, Bluesky or Mastodon." },
    { slug: "hashtag-set-manager", when: "Cleaning, saving and mixing your own hashtag sets so you can paste the right group within an app's tag limit." },
    { slug: "link-in-bio-page-builder", when: "Building a simple link page from your photo, links and social buttons, as one file you can host yourself." },
    { slug: "engagement-rate-calculator", when: "Checking how your posts perform, comparing them, and working out ad cost and return from numbers you type in." },
  ],
  "text-tools": [
    { slug: "word-counter", when: "Counting words, characters and sentences while you write or edit a draft." },
    { slug: "case-converter", when: "Switching a block of text to upper case, lower case, title case and similar styles." },
    { slug: "text-diff-checker", when: "Comparing two versions of a text to see exactly what was added, removed or changed." },
    { slug: "fancy-text-generator", when: "Making decorative text for a bio or a post. It works with English letters and digits only." },
  ],
  "time-date-tools": [
    { slug: "timestamp-converter", when: "Turning a Unix timestamp into a readable date, or a date back into a timestamp." },
    { slug: "age-calculator", when: "Finding someone's exact age, or the gap between two dates, in years, months and days." },
    { slug: "time-zone-converter", when: "Picking a meeting time that works across cities. It covers about 70 cities." },
  ],
  "seo-tools": [
    { slug: "slug-generator", when: "Turning a page title into a clean, readable URL slug." },
    { slug: "meta-tag-generator", when: "Writing the title, description and share-preview tags for a page, with length checks." },
    { slug: "utm-link-builder", when: "Tagging campaign links so your analytics shows which post or email brought the visit." },
  ],
  "math-calculators": [
    { slug: "percentage-calculator", when: "Everyday percentage questions, such as discounts, tips and how much something changed." },
    { slug: "emi-calculator", when: "Checking the monthly payment and total interest on a fixed-rate loan, with a full schedule." },
    { slug: "compound-interest-calculator", when: "Seeing how savings or an investment could grow over time. It is an estimate, not financial advice." },
  ],
  "developer-tools": [
    { slug: "base64-converter", when: "Encoding text to Base64, or decoding a Base64 string back to readable text." },
    { slug: "json-formatter", when: "Tidying messy JSON so it is readable, and checking that it is valid." },
    { slug: "jwt-decoder", when: "Looking inside a JSON Web Token to read its header and claims while you debug." },
    { slug: "regex-tester", when: "Testing a pattern against real text, seeing every match and group, and trying a replacement before you use it in code." },
  ],
  "generators": [
    { slug: "qr-code-generator", when: "Creating a QR code for a link, a text or a Wi-Fi network that people can scan." },
    { slug: "lorem-ipsum-generator", when: "Filling a mock-up with placeholder text of the length you need." },
    { slug: "random-name-picker", when: "Drawing a winner, or choosing who goes first, fairly from a list of names." },
  ],
  "file-tools": [
    { slug: "text-file-splitter", when: "Cutting a huge text, CSV or log file into smaller pieces that open or import easily." },
    { slug: "text-csv-file-merger", when: "Joining several text or CSV files into one file." },
    { slug: "zip-creator-extractor", when: "Packing files into a ZIP, or opening a standard ZIP to take files out. Password-protected ZIPs are not supported." },
  ],
  "web-utility-tools": [
    { slug: "browser-info", when: "Checking your browser, screen size and supported features before you report a bug." },
    { slug: "typing-speed-test", when: "Measuring how fast and how accurately you type." },
    { slug: "screen-webcam-recorder", when: "Recording your webcam, or your screen on a computer, straight from the browser." },
  ],
  "security-tools": [
    { slug: "password-generator", when: "Creating a strong random password for a new account." },
    { slug: "hash-generator", when: "Creating a SHA-256 or MD5 hash, for example to compare two values." },
    { slug: "file-encryptor", when: "Locking a file or text with a password so only someone who knows it can open it. There is no recovery if the password is lost." },
  ],
  "data-tools": [
    { slug: "csv-to-json", when: "Converting a spreadsheet export into JSON for an app or an API." },
    { slug: "json-to-csv-converter", when: "Turning JSON data into a CSV file you can open in a spreadsheet." },
    { slug: "csv-cleaner", when: "Removing duplicate rows and tidying a messy CSV before you import it." },
  ],
  "privacy-tools": [
    { slug: "image-metadata-remover", when: "Stripping EXIF data, such as location and camera details, from a photo before you post it." },
    { slug: "text-redactor", when: "Hiding emails, phone numbers and similar details in text. It finds patterns, so read the result before you share it." },
    { slug: "photo-blur-redact", when: "Blurring or blocking out faces and text in a photo." },
  ],
  "productivity-tools": [
    { slug: "pomodoro-timer", when: "Working in focused bursts with short breaks." },
    { slug: "online-teleprompter", when: "Reading a script on screen while you record a video." },
  ],
  "design-color-tools": [
    { slug: "color-converter", when: "Converting a colour between formats such as HEX and RGB." },
    { slug: "color-contrast-checker", when: "Checking whether text and background colours are readable enough under the WCAG 2.x guidelines." },
    { slug: "image-color-picker", when: "Getting the HEX or RGB code of a colour in a photo, or pulling a palette out of a picture." },
  ],
  "network-tools": [
    { slug: "ip-lookup", when: "Seeing your public IP address and where it appears to be. This tool has to contact a server to do it." },
    { slug: "ip-subnet-calculator", when: "Working out network ranges, masks and usable addresses for an IPv4 subnet." },
  ],
  "encoding-decoding-tools": [
    { slug: "url-encoder-decoder", when: "Making a URL or query string safe to send, or reading one that is full of percent codes." },
    { slug: "text-to-binary-converter", when: "Turning text into binary, or binary back into text. It is not encryption." },
  ],
  "unit-converters": [
    { slug: "unit-converter", when: "Converting values between everyday units." },
    { slug: "cooking-measurement-converter", when: "Switching recipe amounts between cups, grams and spoons." },
  ],
  "document-text-helpers": [
    { slug: "markdown-previewer", when: "Writing Markdown and seeing how it will look as you type." },
    { slug: "readability-score-checker", when: "Checking how easy an English text is to read." },
  ],
} as { [key: string]: GuideItem[] };

export function getCategoryGuide(categorySlug: string) {
  return GUIDES[categorySlug] ?? [];
}
