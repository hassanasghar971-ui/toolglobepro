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
const MorseCodeTranslatorTool = dynamic(() => import("./MorseCodeTranslatorTool"), { loading: () => <ExtraSkeleton /> });
const NumberToWordsTool = dynamic(() => import("./NumberToWordsTool"), { loading: () => <ExtraSkeleton /> });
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
const InvoiceGeneratorTool = dynamic(() => import("./InvoiceGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const SignatureMakerTool = dynamic(() => import("./SignatureMakerTool"), { loading: () => <ExtraSkeleton /> });
const ResumeBuilderTool = dynamic(() => import("./ResumeBuilderTool"), { loading: () => <ExtraSkeleton /> });
const ElectricityBillCalculatorTool = dynamic(() => import("./ElectricityBillCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const FreelanceRateCalculatorTool = dynamic(() => import("./FreelanceRateCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const CsvExcelConverterTool = dynamic(() => import("./CsvExcelConverterTool"), { loading: () => <ExtraSkeleton /> });
const TotpCodeGeneratorTool = dynamic(() => import("./TotpCodeGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const ImageGridSplitterTool = dynamic(() => import("./ImageGridSplitterTool"), { loading: () => <ExtraSkeleton /> });
const DocumentScannerTool = dynamic(() => import("./DocumentScannerTool"), { loading: () => <ExtraSkeleton /> });
const ScreenTestTool = dynamic(() => import("./ScreenTestTool"), { loading: () => <ExtraSkeleton /> });
const InternetSpeedNeedsCalculatorTool = dynamic(() => import("./InternetSpeedNeedsCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const TrackingLinkCleanerTool = dynamic(() => import("./TrackingLinkCleanerTool"), { loading: () => <ExtraSkeleton /> });
const BubbleLevelTool = dynamic(() => import("./BubbleLevelTool"), { loading: () => <ExtraSkeleton /> });
const UuidGeneratorTool = dynamic(() => import("./UuidGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const BarcodeGeneratorTool = dynamic(() => import("./BarcodeGeneratorTool"), { loading: () => <ExtraSkeleton /> });
const SubtitleConverterTool = dynamic(() => import("./SubtitleConverterTool"), { loading: () => <ExtraSkeleton /> });
const ChartMakerTool = dynamic(() => import("./ChartMakerTool"), { loading: () => <ExtraSkeleton /> });
const ZakatCalculatorTool = dynamic(() => import("./ZakatCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const HijriDateConverterTool = dynamic(() => import("./HijriDateConverterTool"), { loading: () => <ExtraSkeleton /> });
const ColorBlindnessSimulatorTool = dynamic(() => import("./ColorBlindnessSimulatorTool"), { loading: () => <ExtraSkeleton /> });
const LandAreaConverterTool = dynamic(() => import("./LandAreaConverterTool"), { loading: () => <ExtraSkeleton /> });
const EmailHeaderAnalyzerTool = dynamic(() => import("./EmailHeaderAnalyzerTool"), { loading: () => <ExtraSkeleton /> });
const FileTypeCheckerTool = dynamic(() => import("./FileTypeCheckerTool"), { loading: () => <ExtraSkeleton /> });
const DocumentMetadataRemoverTool = dynamic(() => import("./DocumentMetadataRemoverTool"), { loading: () => <ExtraSkeleton /> });
const IpAddressConverterTool = dynamic(() => import("./IpAddressConverterTool"), { loading: () => <ExtraSkeleton /> });
const PhotoCollageMakerTool = dynamic(() => import("./PhotoCollageMakerTool"), { loading: () => <ExtraSkeleton /> });
const DueDateCalculatorTool = dynamic(() => import("./DueDateCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const FractionCalculatorTool = dynamic(() => import("./FractionCalculatorTool"), { loading: () => <ExtraSkeleton /> });
const AverageCalculatorTool = dynamic(() => import("./AverageCalculatorTool"), { loading: () => <ExtraSkeleton /> });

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
  "morse-code-translator": MorseCodeTranslatorTool,
  "number-to-words-converter": NumberToWordsTool,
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
  "invoice-generator": InvoiceGeneratorTool,
  "signature-maker": SignatureMakerTool,
  "resume-builder": ResumeBuilderTool,
  "electricity-bill-calculator": ElectricityBillCalculatorTool,
  "freelance-rate-calculator": FreelanceRateCalculatorTool,
  "csv-excel-converter": CsvExcelConverterTool,
  "totp-code-generator": TotpCodeGeneratorTool,
  "image-grid-splitter": ImageGridSplitterTool,
  "document-scanner": DocumentScannerTool,
  "screen-test": ScreenTestTool,
  "internet-speed-needs-calculator": InternetSpeedNeedsCalculatorTool,
  "tracking-link-cleaner": TrackingLinkCleanerTool,
  "bubble-level": BubbleLevelTool,
  "uuid-generator": UuidGeneratorTool,
  "barcode-generator": BarcodeGeneratorTool,
  "subtitle-converter": SubtitleConverterTool,
  "chart-maker": ChartMakerTool,
  "zakat-calculator": ZakatCalculatorTool,
  "hijri-date-converter": HijriDateConverterTool,
  "color-blindness-simulator": ColorBlindnessSimulatorTool,
  "land-area-converter": LandAreaConverterTool,
  "email-header-analyzer": EmailHeaderAnalyzerTool,
  "file-type-checker": FileTypeCheckerTool,
  "document-metadata-remover": DocumentMetadataRemoverTool,
  "ip-address-converter": IpAddressConverterTool,
  "photo-collage-maker": PhotoCollageMakerTool,
  "due-date-calculator": DueDateCalculatorTool,
  "fraction-calculator": FractionCalculatorTool,
  "average-calculator": AverageCalculatorTool,
};

export const extraToolComponents = EXTRA_TOOL_COMPONENTS;

export function getExtraToolComponent(slug: string): ComponentType | undefined {
  return EXTRA_TOOL_COMPONENTS[slug];
}

export default EXTRA_TOOL_COMPONENTS;
