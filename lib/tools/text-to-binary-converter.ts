export const textToBinaryConverterTool = {
  slug: "text-to-binary-converter",
  name: "Text to Binary Converter",
  h1: "Text to Binary Converter: Free Binary, Hex, Octal and Morse Translator",
  tagline: "Turn text into binary, hex, decimal, octal or Morse code, and decode it back.",
  metaTitle: "Text to Binary Converter: Free Binary, Hex, Octal and Morse Translator",
  metaDescription:
    "Convert text to binary, hex, decimal, octal or Morse code and back again. Handles Unicode, plays Morse as sound, and exports TXT or JSON. Free and private.",
  category: "encoding-decoding-tools",
  icon: "code",
  keywords: [
    "text to binary",
    "binary to text",
    "text to hex converter",
    "hex to text",
    "morse code translator",
    "text to morse code",
    "binary translator",
    "ascii to binary",
    "text to octal",
    "utf-8 to binary",
  ],
  intro:
    "A text to binary converter shows how your words look inside a computer. Type or paste any text and this free tool turns it into binary, hexadecimal, decimal or octal bytes, or into Morse code. Switch direction to decode numbers back into readable text. It understands Unicode, so Urdu, accented letters and emoji work too. Everything runs in your browser, and you can copy, download or share the result.",
  howTo: [
    "Choose a format: Binary, Hex, Decimal, Octal or Morse code.",
    "Pick Text to format to encode, or format to Text to decode, then type, paste or open a .txt file.",
    "For encoding, choose a separator (space, comma, new line or none). For hex you can add a 0x prefix or use capital letters.",
    "Read the result, then copy it, download TXT or JSON, or tap Swap to feed the output back in as input.",
    "In Morse mode, tap Play Morse to hear the message and pick a speed from 10 to 20 words per minute.",
  ],
  sections: [
    {
      heading: "How text becomes binary",
      paragraphs: [
        "Computers store text as numbers. Each character is first given a number by a standard such as Unicode, and then written out as one or more bytes using an encoding called UTF-8. A byte is eight bits, and each bit is a 0 or a 1. The capital letter H, for example, is number 72, which is 01001000 in binary, 48 in hex and 110 in octal.",
        "For plain English letters, digits and common symbols, each character takes exactly one byte. Characters from other writing systems take two to four bytes, and emoji usually take four. This tool shows every byte, so you can see exactly what is stored.",
      ],
    },
    {
      heading: "Binary, hex, decimal and octal side by side",
      paragraphs: [
        "These four formats are different ways to write the same byte values. Binary uses base 2 and is the most literal view. Hex uses base 16 and packs one byte into two digits, which is why programmers use it for colours, memory dumps and network data. Decimal is the everyday number from 0 to 255, and octal uses base 8 with up to three digits.",
        "When decoding, you can paste bytes separated by spaces, commas or new lines, or run together with no separator. Hex input may include 0x or \\x prefixes. If the bytes are not valid UTF-8, the tool says so and marks the broken parts instead of hiding the problem.",
      ],
    },
    {
      heading: "Morse code translator with sound",
      paragraphs: [
        "In Morse mode, letters become dots and dashes with a space between letters and a slash between words. The tool covers A to Z, the digits 0 to 9 and 18 common punctuation marks. Accented letters are reduced to their base letter, so é becomes E, and any symbol Morse cannot show is skipped with a clear warning.",
        "Decoding accepts dots and dashes, as well as typographic dots and dashes copied from other pages. Play Morse uses your device speaker, with timing based on the standard unit, so dashes are three times as long as dots. Playback is limited to the first 600 Morse characters to keep it smooth.",
      ],
    },
    {
      heading: "Limits and privacy",
      paragraphs: [
        "This is a converter for learning, debugging and fun, not encryption. Binary and Morse are easy to reverse, so never use them to hide anything private. The tool accepts up to 200,000 characters or a text file up to 1 MB. Nothing is uploaded, and only your format and option choices are remembered on your own device. Your text is never saved.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I convert text to binary?",
      a: "Choose Binary, pick Text to Binary, and type your text. Each character is turned into one or more bytes, and each byte is shown as eight digits of 0 and 1. For example, the word Hi becomes 01001000 01101001.",
    },
    {
      q: "How do I convert binary back to text?",
      a: "Pick Binary to Text and paste your binary. Groups can be separated by spaces, commas or new lines, or written together with no gaps if the total length is a multiple of eight digits.",
    },
    {
      q: "Does it work with Urdu, accented letters and emoji?",
      a: "Yes. Text is encoded as UTF-8, so characters outside basic English simply use two to four bytes. For example, the letter é becomes the two hex bytes c3 a9.",
    },
    {
      q: "Why does decoding show a replacement symbol?",
      a: "That happens when the bytes are not valid UTF-8 text, for example when you decode hex that is really an image or a different encoding. The tool replaces broken bytes with the \uFFFD symbol and shows a warning.",
    },
    {
      q: "How does the Morse code word gap work?",
      a: "Letters are separated by one space and words by a slash. When decoding, three or more spaces in a row are also treated as a word gap. Unknown groups show as a question mark with a warning.",
    },
    {
      q: "Is my text uploaded or stored?",
      a: "No. All conversion happens in your browser and your text is never sent to a server or saved. Only your chosen format and options are remembered on this device, and Reset clears them.",
    },
  ],
  features: [
    "Binary, hex, decimal, octal and Morse code",
    "Encode and decode in both directions",
    "UTF-8 support for Unicode and emoji",
    "Separator choice, 0x prefix and uppercase hex",
    "Smart decoding that detects separators and prefixes",
    "Play Morse as sound at 10, 15 or 20 WPM",
    "Swap output back into the input",
    "Copy, download TXT or JSON, and share",
    "Open a .txt file or paste from the clipboard",
    "Runs in your browser with no upload",
  ],
  schemaType: "WebApplication",
  maxFileMB: 1,
  related: ["base64-converter", "url-encoder-decoder", "hash-generator"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default textToBinaryConverterTool;
