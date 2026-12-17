const subtitleConverterTool = {
  slug: "subtitle-converter",
  name: "Subtitle Converter",
  h1: "Free Online Subtitle Converter: SRT, VTT and SBV",
  tagline: "Change subtitle formats, fix timing, or pull out plain text, right on your phone.",
  metaTitle: "Free SRT to VTT Converter, No Sign-Up",
  metaDescription:
    "Convert SRT, VTT or SBV subtitles online, shift timing, or save plain text. Free tool, no sign-up, nothing uploaded, many files at once.",
  category: "converters",
  icon: "message",
  keywords: [
    "srt to vtt converter",
    "vtt to srt",
    "subtitle converter online",
    "srt to txt",
    "sbv to srt",
    "shift subtitle timing",
    "subtitle sync",
    "convert subtitles free",
    "subtitle files many at once",
  ],
  intro:
    "This free online subtitle converter turns an SRT file into WebVTT (VTT), SBV or plain text, and turns VTT or SBV back into SRT. It can also move every line earlier or later, and fix the slow drift that happens when subtitles were made for a different frame rate than your video. Free Forever, no sign-up, no watermark. Your files are converted on your own device and are never uploaded, so it is safe for private videos and unreleased work.",
  howTo: [
    "Paste your subtitle text into the box, or tap Pick a file. If you only want to see how it works, tap Load example.",
    "Under Save as, choose SRT, VTT, SBV or Plain text.",
    "If the subtitles are too early or too late, type the number of seconds in the box, or use the plus and minus buttons. A minus sign moves them earlier.",
    "Read the result and the notes under it. Amber notes tell you which lines were left out and why.",
    "Tap Copy or Download file. On the Many files tab you can add several files and download them all in one ZIP.",
  ],
  sections: [
    {
      heading: "SRT, VTT and SBV: what is the difference?",
      paragraphs: [
        "All three are plain text files that hold a number of subtitle lines, each with a start time and an end time. SRT is the most common and is accepted by most video players and editors. WebVTT, usually shown as VTT, is the format web video players expect, and it starts with the word WEBVTT. SBV is a simple format used by YouTube's caption editor.",
        "The tool reads any of the three, even if the file has no header, and writes the one you choose. SRT lines are numbered again from 1, so gaps in the old numbering do not matter.",
      ],
    },
    {
      heading: "Fixing subtitles that are early or late",
      paragraphs: [
        "If every line appears two seconds too soon, type 2 in the seconds box and all lines move later by two seconds. Type -2 to move them earlier. The buttons nudge the number by half a second, one second or five seconds at a time.",
        "If a shift would push a line before the start of the video, the line is held at 0:00. If the whole line would end before 0:00, it is left out and the tool tells you how many.",
      ],
    },
    {
      heading: "Fixing slow drift between subtitles and video",
      paragraphs: [
        "Sometimes subtitles start in step but drift further out as the film plays. This often happens when the subtitles were timed for a video with a different frame rate. Choose the frame rate the subtitles were made for, then your video's frame rate, and every time is stretched to match.",
        "Only four common pairs are offered. If your case is different, use the plain shift and check the end of the video in your player.",
      ],
    },
    {
      heading: "Many files at once",
      paragraphs: [
        "On the Many files tab you can add up to 40 files. Each one is converted with the same options, you can download them one by one, and you can also get all of them in a single ZIP. This is handy for a whole season of episodes or a folder of lesson videos.",
        "Files with the same name are numbered in the ZIP so nothing is overwritten.",
      ],
    },
    {
      heading: "Text encodings and Urdu or Arabic subtitles",
      paragraphs: [
        "Modern files use UTF-8, and the tool tries that first. Older files, especially Urdu, Arabic or Western European ones, may be saved in a Windows code page. If letters look like question marks or odd symbols, choose Windows-1256 for Arabic and Urdu, or Windows-1252 for Western text. The result is always saved as UTF-8.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my subtitle file uploaded anywhere?",
      a: "No. Reading, converting and zipping all happen in your browser on your device. Nothing is sent to a server, and the page keeps working even if you switch off your connection after it has loaded.",
    },
    {
      q: "How do I change SRT to VTT?",
      a: "Paste the SRT text or pick the file, choose VTT under Save as, then copy or download the result. The commas in the times become dots, and WEBVTT is added at the top.",
    },
    {
      q: "Why do some letters look wrong after loading a file?",
      a: "The file was probably saved in an older text encoding. Choose Windows-1256 for Arabic and Urdu, or Windows-1252 for Western languages, under the encoding options, and the text is read again.",
    },
    {
      q: "Can I get just the text without the times?",
      a: "Yes. Choose Plain text under Save as. Each subtitle becomes one line, tags are removed, and the times and numbers are dropped.",
    },
    {
      q: "What is an SBV file?",
      a: "SBV is a small subtitle format used by YouTube's caption editor. Each entry has one line with a start and end time separated by a comma, followed by the text. This tool can read it and write it.",
    },
    {
      q: "How do I move all subtitles two seconds later?",
      a: "Type 2 in the seconds box. For earlier, type -2. You can also tap the plus and minus buttons beside the box to change the number step by step.",
    },
    {
      q: "What do the frame rate options do?",
      a: "They multiply every time by the ratio between two frame rates. Use them only when the lines begin in step but slowly drift. Pick the rate the subtitles were made for first, then the rate of your video.",
    },
    {
      q: "Does it convert ASS files or subtitles inside an MKV or MP4?",
      a: "No. It handles SRT, VTT and SBV text only. It cannot read styled ASS or SSA files, image-based subtitles, or captions stored inside a video file. It also does not transcribe speech or translate.",
    },
    {
      q: "Are there any limits?",
      a: "Each pasted text can be up to 1,000,000 characters, each file up to 2 MB, and the Many files tab takes up to 40 files at a time. Real subtitle files are far smaller than that.",
    },
  ],
  features: [
    "Convert between SRT, VTT and SBV",
    "Save plain text with times removed",
    "Move every line earlier or later",
    "Fix frame rate drift with four common pairs",
    "Many files at once, with one ZIP download",
    "Reads UTF-8 and older Arabic, Urdu and Western encodings",
    "Optional removal of formatting tags",
    "Clear notes about lines that were left out",
    "Private: nothing is uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "video-to-gif-maker",
    "zip-creator-extractor",
    "text-diff-checker",
    "word-counter",
    "image-format-converter",
    "timestamp-converter",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export { subtitleConverterTool };
export default subtitleConverterTool;
