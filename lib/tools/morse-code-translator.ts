export const morseCodeTranslatorTool = {
  slug: "morse-code-translator",
  name: "Morse Code Translator",
  h1: "Morse Code Translator: Text to Morse and Back, With Sound, Light and Download",
  tagline: "Turn text into Morse code and Morse into text, then play it, flash it, buzz it or save it as audio.",
  metaTitle: "Free Morse Code Translator, No Sign-Up",
  metaDescription:
    "Free online Morse code translator: text to Morse and back, play the sound, flash or vibrate, download a WAV file. No sign-up, runs in your browser.",
  category: "encoding-decoding-tools",
  icon: "zap",
  keywords: [
    "morse code translator",
    "text to morse code",
    "morse code to text",
    "morse code generator",
    "morse code audio",
    "morse code sound download",
    "morse code converter",
    "morse code chart",
    "sos in morse code",
    "learn morse code",
    "morse code wav file",
    "morse code light signal",
  ],
  intro:
    "This is a Free Forever Morse code translator that runs in your browser. Type a message and the Morse code appears as you type, or paste Morse and read it as text. Then go further than most converters: play it as a beep at the speed you choose, flash the screen, buzz your phone, or save the sound as a WAV file. Your text is never uploaded, there is no sign-up, and nothing to install.",
  howTo: [
    "Pick a direction: Text to Morse, or Morse to text.",
    "Type or paste your message, open a .txt file, or tap Load example to see it work straight away.",
    "In Morse to text, use the keypad for dots, dashes and gaps, so you do not have to hunt for symbols on a phone keyboard.",
    "Choose how the Morse looks: plain dots and dashes, bullets, or underscores, with a slash or three spaces between words.",
    "Tap Play to hear it. Change the speed, pitch and volume, then copy the result, download the .txt or WAV file, or share it.",
  ],
  sections: [
    {
      heading: "Two directions, one clear way to read Morse",
      paragraphs: [
        "Morse code writes each letter as a short pattern of dots and dashes. To decode it, a translator has to know where one letter ends and the next begins. That is why Morse text uses a space between letters and a slash, or three spaces, between words. Without those gaps there is no single correct reading, so this tool asks for them and tells you when a group of signals is not a known character.",
        "The output of Text to Morse follows the same rules, so you can copy it, paste it back into Morse to text, and get your message again. The Swap button does exactly that in one tap. Dots and dashes typed as bullets, long dashes or underscores are understood as well, which helps when a chat app has changed your characters.",
      ],
    },
    {
      heading: "Hear it, see it, feel it",
      paragraphs: [
        "Play turns your message into beeps. Speed is measured in words per minute using the standard word PARIS, so 20 means what other Morse tools mean by 20. You can also change the pitch and the volume, and save the result as a WAV audio file that plays in any app or can be used as a ringtone or a video sound.",
        "The screen light flashes with the signal, and on Android Chrome the Vibrate button buzzes the message against your hand. The light flashes quickly at high speeds, so there is a switch to turn it off.",
      ],
    },
    {
      heading: "Learner spacing and the chart",
      paragraphs: [
        "If you are learning Morse, hearing every letter fast but with extra pause between letters is a proven way to start. That is called Farnsworth spacing, and the tool offers it at 15, 10 and 5 words per minute overall. The Morse chart lists every supported character, and tapping one adds it to your message.",
      ],
    },
    {
      heading: "What it covers, and what it does not",
      paragraphs: [
        "It covers the Latin alphabet, digits, common punctuation, a few accented letters, and prosigns such as SOS typed as an angle-bracket word. It does not cover Arabic, Urdu, Cyrillic or Chinese Morse, and it is not a radio tool: it creates and reads Morse, it does not transmit it.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this Morse code translator free, and do I need an account?",
      a: "It is free forever, with no sign-up and no account. Everything runs in your browser, so there is nothing to install.",
    },
    {
      q: "Is my text uploaded anywhere?",
      a: "No. The translating, the sound and the WAV file are all made on your own device. Only your settings, such as speed and pitch, are remembered in this browser.",
    },
    {
      q: "How do I separate letters and words when typing Morse?",
      a: "Put one space between letters, and a slash or three spaces between words. For example, ... --- ... / .... . .-.. .-.. --- reads SOS HELLO.",
    },
    {
      q: "Which characters are supported?",
      a: "Letters A to Z, digits 0 to 9, common punctuation such as full stop, comma, question mark and at sign, and the accented letters Ä Ö Ü É Ñ Å Ç. Characters without a Morse code are skipped and listed so you can see what was left out.",
    },
    {
      q: "What does words per minute mean?",
      a: "Speed uses the standard word PARIS, which takes 50 time units. At 20 words per minute one unit lasts 60 milliseconds, a dot is one unit and a dash is three units. That is the same convention other Morse tools and training programs use.",
    },
    {
      q: "What is Farnsworth spacing?",
      a: "It keeps each letter at full speed but lengthens the pauses between letters and words. Learners use it to recognise whole letter sounds instead of counting dots. Pick a lower overall speed to turn it on.",
    },
    {
      q: "Can I download the sound?",
      a: "Yes. Download WAV saves a mono 16-bit audio file at the speed, pitch and volume you set, for messages up to 10 minutes. It plays in any music or video app.",
    },
    {
      q: "Why do I hear nothing when I tap Play?",
      a: "Check that your phone is not in silent mode and that the media volume is up. Browsers only start sound after a tap, so tap Play once more if it did not start. The light and the progress bar show whether it is running.",
    },
  ],
  features: [
    "Text to Morse and Morse to text, with one-tap Swap",
    "Morse keypad for dots, dashes and gaps on a phone",
    "Play with speed, pitch and volume controls",
    "Screen light and Android vibration",
    "Download the sound as a WAV file",
    "Farnsworth learner spacing",
    "Tap-to-insert Morse chart",
    "Copy, .txt download and share",
  ],
  schemaType: "WebApplication",
  maxFileMB: 1,
  related: ["text-to-binary-converter", "base64-converter", "url-encoder-decoder", "fancy-text-generator", "case-converter", "typing-speed-test"],
  datePublished: "2026-12-13",
  dateModified: "2026-12-13",
};

export default morseCodeTranslatorTool;
