"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";

function ExtraSkeleton() {
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 p-6 dark:border-slate-800">
      <div className="h-6 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-24 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-10 w-36 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

const PercentageCalculatorTool = dynamic(() => import("./PercentageCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const PomodoroTimerTool = dynamic(() => import("./PomodoroTimerTool"), { loading: () => <ExtraSkeleton /> });
const SocialMediaCharacterCounterTool = dynamic(() => import("./SocialMediaCharacterCounterTool"), { loading: () => <ExtraSkeleton /> });
const EmiCalculatorTool = dynamic(() => import("./EmiCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const MetaTagGeneratorTool = dynamic(() => import("./MetaTagGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const BrowserInfoTool = dynamic(() => import("./BrowserInfoTool"), { loading: () => <ExtraSkeleton /> });
const TextFileSplitterTool = dynamic(() => import("./TextFileSplitterTool"), { loading: () => <ExtraSkeleton /> });
const WhatsappLinkGeneratorTool = dynamic(() => import("./WhatsappLinkGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const ShortsTiktokSafeZoneCheckerTool = dynamic(() => import("./ShortsTiktokSafeZoneCheckerTool"), { loading: () => <ExtraSkeleton /> });
const LinkedinPostFormatterTool = dynamic(() => import("./LinkedinPostFormatterTool"), { loading: () => <ExtraSkeleton /> });
const OnlineTeleprompterTool = dynamic(() => import("./OnlineTeleprompterTool"), { loading: () => <ExtraSkeleton /> });
const ImageToWebpConverterTool = dynamic(() => import("./ImageToWebpConverterTool"), { loading: () => <ExtraSkeleton /> });
const InstagramCaptionLineBreakGeneratorTool = dynamic(() => import("./InstagramCaptionLineBreakGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const JsonToCsvConverterTool = dynamic(() => import("./JsonToCsvConverterTool"), { loading: () => <ExtraSkeleton /> });
const AgeCalculatorTool = dynamic(() => import("./AgeCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const UtmLinkBuilderTool = dynamic(() => import("./UtmLinkBuilderTool"), { loading: () => <ExtraSkeleton /> });
const ColorContrastCheckerTool = dynamic(() => import("./ColorContrastCheckerTool"), { loading: () => <ExtraSkeleton /> });
const IpSubnetCalculatorTool = dynamic(() => import("./IpSubnetCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const TextToBinaryConverterTool = dynamic(() => import("./TextToBinaryConverterTool"), { loading: () => <ExtraSkeleton /> });
const TextRedactorTool = dynamic(() => import("./TextRedactorTool"), { loading: () => <ExtraSkeleton /> });
const CompoundInterestCalculatorTool = dynamic(() => import("./CompoundInterestCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const CookingMeasurementConverterTool = dynamic(() => import("./CookingMeasurementConverterTool"), { loading: () => <ExtraSkeleton /> });
const RandomNamePickerTool = dynamic(() => import("./RandomNamePickerTool"), { loading: () => <ExtraSkeleton /> });
const JwtDecoderTool = dynamic(() => import("./JwtDecoderTool"), { loading: () => <ExtraSkeleton /> });
const ReadabilityScoreCheckerTool = dynamic(() => import("./ReadabilityScoreCheckerTool"), { loading: () => <ExtraSkeleton /> });
const TextCsvFileMergerTool = dynamic(() => import("./TextCsvFileMergerTool"), { loading: () => <ExtraSkeleton /> });
const SvgToPngConverterTool = dynamic(() => import("./SvgToPngConverterTool"), { loading: () => <ExtraSkeleton /> });
const TypingSpeedTestTool = dynamic(() => import("./TypingSpeedTestTool"), { loading: () => <ExtraSkeleton /> });
const VideoToGifMakerTool = dynamic(() => import("./VideoToGifMakerTool"), { loading: () => <ExtraSkeleton /> });
const ZipCreatorExtractorTool = dynamic(() => import("./ZipCreatorExtractorTool"), { loading: () => <ExtraSkeleton /> });
const ScreenWebcamRecorderTool = dynamic(() => import("./ScreenWebcamRecorderTool"), { loading: () => <ExtraSkeleton /> });
const IdPassportPhotoMakerTool = dynamic(() => import("./IdPassportPhotoMakerTool"), { loading: () => <ExtraSkeleton /> });
const ImagesToGifMakerTool = dynamic(() => import("./ImagesToGifMakerTool"), { loading: () => <ExtraSkeleton /> });
const FancyTextGeneratorTool = dynamic(() => import("./FancyTextGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const TimeZoneConverterTool = dynamic(() => import("./TimeZoneConverterTool"), { loading: () => <ExtraSkeleton /> });
const ImageResizerTool = dynamic(() => import("./ImageResizerTool"), { loading: () => <ExtraSkeleton /> });
const ImageCropperTool = dynamic(() => import("./ImageCropperTool"), { loading: () => <ExtraSkeleton /> });
const PhotoWatermarkMakerTool = dynamic(() => import("./PhotoWatermarkMakerTool"), { loading: () => <ExtraSkeleton /> });
const FileEncryptorTool = dynamic(() => import("./FileEncryptorTool"), { loading: () => <ExtraSkeleton /> });
const CsvCleanerTool = dynamic(() => import("./CsvCleanerTool"), { loading: () => <ExtraSkeleton /> });
const PhotoBlurRedactTool = dynamic(() => import("./PhotoBlurRedactTool"), { loading: () => <ExtraSkeleton /> });
const ImageColorPickerTool = dynamic(() => import("./ImageColorPickerTool"), { loading: () => <ExtraSkeleton /> });
const CarouselPostMakerTool = dynamic(() => import("./CarouselPostMakerTool"), { loading: () => <ExtraSkeleton /> });
const ThreadPostSplitterTool = dynamic(() => import("./ThreadPostSplitterTool"), { loading: () => <ExtraSkeleton /> });
const HashtagSetManagerTool = dynamic(() => import("./HashtagSetManagerTool"), { loading: () => <ExtraSkeleton /> });
const LinkInBioPageBuilderTool = dynamic(() => import("./LinkInBioPageBuilderTool"), { loading: () => <ExtraSkeleton /> });
const EngagementRateCalculatorTool = dynamic(() => import("./EngagementRateCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const RegexTesterTool = dynamic(() => import("./RegexTesterTool"), { loading: () => <ExtraSkeleton /> });
const MorseCodeTranslatorTool = dynamic(() => import("./MorseCodeTranslatorTool"), { loading: () => <ExtraSkeleton /> });
const NumberToWordsConverterTool = dynamic(() => import("./NumberToWordsConverterTool"), { loading: () => <ExtraSkeleton /> });
const ScientificCalculatorTool = dynamic(() => import("./ScientificCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const BmiCalculatorTool = dynamic(() => import("./BmiCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const TextToSpeechReaderTool = dynamic(() => import("./TextToSpeechReaderTool"), { loading: () => <ExtraSkeleton /> });
const OnlineNotepadTool = dynamic(() => import("./OnlineNotepadTool"), { loading: () => <ExtraSkeleton /> });
const DownloadTimeCalculatorTool = dynamic(() => import("./DownloadTimeCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const FuelEconomyConverterTool = dynamic(() => import("./FuelEconomyConverterTool"), { loading: () => <ExtraSkeleton /> });
const WorkHoursCalculatorTool = dynamic(() => import("./WorkHoursCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const RandomNumberGeneratorTool = dynamic(() => import("./RandomNumberGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const CssGradientGeneratorTool = dynamic(() => import("./CssGradientGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const DateCalculatorTool = dynamic(() => import("./DateCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const PasswordStrengthCheckerTool = dynamic(() => import("./PasswordStrengthCheckerTool"), { loading: () => <ExtraSkeleton /> });
const NumberBaseConverterTool = dynamic(() => import("./NumberBaseConverterTool"), { loading: () => <ExtraSkeleton /> });
const SchemaMarkupGeneratorTool = dynamic(() => import("./SchemaMarkupGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const DuplicateLineRemoverTool = dynamic(() => import("./DuplicateLineRemoverTool"), { loading: () => <ExtraSkeleton /> });
const WebcamMicrophoneTestTool = dynamic(() => import("./WebcamMicrophoneTestTool"), { loading: () => <ExtraSkeleton /> });
const GpaCalculatorTool = dynamic(() => import("./GpaCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const PrivacyPolicyGeneratorTool = dynamic(() => import("./PrivacyPolicyGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const CitationGeneratorTool = dynamic(() => import("./CitationGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const DnsLookupTool = dynamic(() => import("./DnsLookupTool"), { loading: () => <ExtraSkeleton /> });
const AspectRatioCalculatorTool = dynamic(() => import("./AspectRatioCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const XmlToJsonConverterTool = dynamic(() => import("./XmlToJsonConverterTool"), { loading: () => <ExtraSkeleton /> });
const FaviconGeneratorTool = dynamic(() => import("./FaviconGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const ColorPaletteGeneratorTool = dynamic(() => import("./ColorPaletteGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const YoutubeSeoGeneratorTool = dynamic(() => import("./YoutubeSeoGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const RobotsTxtGeneratorTool = dynamic(() => import("./RobotsTxtGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const CronExpressionGeneratorTool = dynamic(() => import("./CronExpressionGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const InvisibleTextGeneratorTool = dynamic(() => import("./InvisibleTextGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const VatGstCalculatorTool = dynamic(() => import("./VatGstCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const TipCalculatorTool = dynamic(() => import("./TipCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const RomanNumeralConverterTool = dynamic(() => import("./RomanNumeralConverterTool"), { loading: () => <ExtraSkeleton /> });
const HtmlEntityEncoderDecoderTool = dynamic(() => import("./HtmlEntityEncoderDecoderTool"), { loading: () => <ExtraSkeleton /> });
const JsonYamlConverterTool = dynamic(() => import("./JsonYamlConverterTool"), { loading: () => <ExtraSkeleton /> });
const MarkdownTableGeneratorTool = dynamic(() => import("./MarkdownTableGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const SleepCycleCalculatorTool = dynamic(() => import("./SleepCycleCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const ImageToPdfConverterTool = dynamic(() => import("./ImageToPdfConverterTool"), { loading: () => <ExtraSkeleton /> });
const ProfitMarginCalculatorTool = dynamic(() => import("./ProfitMarginCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const PlatformFeeCalculatorTool = dynamic(() => import("./PlatformFeeCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const EmailPhoneLinkExtractorTool = dynamic(() => import("./EmailPhoneLinkExtractorTool"), { loading: () => <ExtraSkeleton /> });
const YoutubeEarningsCalculatorTool = dynamic(() => import("./YoutubeEarningsCalculatorTool"), { loading: () => <ExtraSkeleton /> });

export const EXTRA_TOOL_MAP: Record<string, ComponentType<Record<string, unknown>>> = {
  "percentage-calculator": PercentageCalculatorTool,
  "pomodoro-timer": PomodoroTimerTool,
  "social-media-character-counter": SocialMediaCharacterCounterTool,
  "emi-calculator": EmiCalculatorTool,
  "meta-tag-generator": MetaTagGeneratorTool,
  "browser-info": BrowserInfoTool,
  "text-file-splitter": TextFileSplitterTool,
  "whatsapp-link-generator": WhatsappLinkGeneratorTool,
  "shorts-tiktok-safe-zone-checker": ShortsTiktokSafeZoneCheckerTool,
  "linkedin-post-formatter": LinkedinPostFormatterTool,
  "online-teleprompter": OnlineTeleprompterTool,
  "image-to-webp-converter": ImageToWebpConverterTool,
  "instagram-caption-line-break-generator": InstagramCaptionLineBreakGeneratorTool,
  "json-to-csv-converter": JsonToCsvConverterTool,
  "age-calculator": AgeCalculatorTool,
  "utm-link-builder": UtmLinkBuilderTool,
  "color-contrast-checker": ColorContrastCheckerTool,
  "ip-subnet-calculator": IpSubnetCalculatorTool,
  "text-to-binary-converter": TextToBinaryConverterTool,
  "text-redactor": TextRedactorTool,
  "compound-interest-calculator": CompoundInterestCalculatorTool,
  "cooking-measurement-converter": CookingMeasurementConverterTool,
  "random-name-picker": RandomNamePickerTool,
  "jwt-decoder": JwtDecoderTool,
  "readability-score-checker": ReadabilityScoreCheckerTool,
  "text-csv-file-merger": TextCsvFileMergerTool,
  "svg-to-png-converter": SvgToPngConverterTool,
  "typing-speed-test": TypingSpeedTestTool,
  "video-to-gif-maker": VideoToGifMakerTool,
  "zip-creator-extractor": ZipCreatorExtractorTool,
  "screen-webcam-recorder": ScreenWebcamRecorderTool,
  "id-passport-photo-maker": IdPassportPhotoMakerTool,
  "images-to-gif-maker": ImagesToGifMakerTool,
  "fancy-text-generator": FancyTextGeneratorTool,
  "time-zone-converter": TimeZoneConverterTool,
  "image-resizer": ImageResizerTool,
  "image-cropper": ImageCropperTool,
  "photo-watermark-maker": PhotoWatermarkMakerTool,
  "file-encryptor": FileEncryptorTool,
  "csv-cleaner": CsvCleanerTool,
  "photo-blur-redact": PhotoBlurRedactTool,
  "image-color-picker": ImageColorPickerTool,
  "carousel-post-maker": CarouselPostMakerTool,
  "thread-post-splitter": ThreadPostSplitterTool,
  "hashtag-set-manager": HashtagSetManagerTool,
  "link-in-bio-page-builder": LinkInBioPageBuilderTool,
  "engagement-rate-calculator": EngagementRateCalculatorTool,
  "regex-tester": RegexTesterTool,
  "morse-code-translator": MorseCodeTranslatorTool,
  "number-to-words-converter": NumberToWordsConverterTool,
  "scientific-calculator": ScientificCalculatorTool,
  "bmi-calculator": BmiCalculatorTool,
  "text-to-speech-reader": TextToSpeechReaderTool,
  "online-notepad": OnlineNotepadTool,
  "download-time-calculator": DownloadTimeCalculatorTool,
  "fuel-economy-converter": FuelEconomyConverterTool,
  "work-hours-calculator": WorkHoursCalculatorTool,
  "random-number-generator": RandomNumberGeneratorTool,
  "css-gradient-generator": CssGradientGeneratorTool,
  "date-calculator": DateCalculatorTool,
  "password-strength-checker": PasswordStrengthCheckerTool,
  "number-base-converter": NumberBaseConverterTool,
  "schema-markup-generator": SchemaMarkupGeneratorTool,
  "duplicate-line-remover": DuplicateLineRemoverTool,
  "webcam-microphone-test": WebcamMicrophoneTestTool,
  "gpa-calculator": GpaCalculatorTool,
  "privacy-policy-generator": PrivacyPolicyGeneratorTool,
  "citation-generator": CitationGeneratorTool,
  "dns-lookup": DnsLookupTool,
  "aspect-ratio-calculator": AspectRatioCalculatorTool,
  "xml-to-json-converter": XmlToJsonConverterTool,
  "favicon-generator": FaviconGeneratorTool,
  "color-palette-generator": ColorPaletteGeneratorTool,
  "youtube-seo-generator": YoutubeSeoGeneratorTool,
  "robots-txt-generator": RobotsTxtGeneratorTool,
  "cron-expression-generator": CronExpressionGeneratorTool,
  "invisible-text-generator": InvisibleTextGeneratorTool,
  "vat-gst-calculator": VatGstCalculatorTool,
  "tip-calculator": TipCalculatorTool,
  "roman-numeral-converter": RomanNumeralConverterTool,
  "html-entity-encoder-decoder": HtmlEntityEncoderDecoderTool,
  "json-yaml-converter": JsonYamlConverterTool,
  "markdown-table-generator": MarkdownTableGeneratorTool,
  "sleep-cycle-calculator": SleepCycleCalculatorTool,
  "image-to-pdf-converter": ImageToPdfConverterTool,
  "profit-margin-calculator": ProfitMarginCalculatorTool,
  "platform-fee-calculator": PlatformFeeCalculatorTool,
  "email-phone-link-extractor": EmailPhoneLinkExtractorTool,
  "youtube-earnings-calculator": YoutubeEarningsCalculatorTool,
};

export default EXTRA_TOOL_MAP;
