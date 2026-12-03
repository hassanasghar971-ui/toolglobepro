import type { ToolDefinition } from "@/lib/types";

export const typingSpeedTestTool: ToolDefinition = {
  slug: "typing-speed-test",
  name: "Typing Speed Test",
  h1: "Free Typing Speed Test: Check Your WPM Online",
  tagline:
    "Measure your typing speed and accuracy in a timed or word-count test, or practise with your own text.",
  metaTitle: "Free Typing Speed Test Online, No Sign-Up",
  metaDescription:
    "Free online typing speed test, no sign-up needed. Measure WPM and accuracy in timed or word tests, or use your own text. Runs in your browser, no upload.",
  category: "web-utility-tools",
  icon: "zap",
  keywords: [
    "typing speed test",
    "wpm test",
    "typing test 1 minute",
    "typing test with punctuation",
    "typing test custom text",
    "check typing speed online",
    "typing accuracy test",
    "typing test no sign up",
  ],
  intro:
    "This free typing speed test needs no sign-up and is free forever. Pick a time or a word count, type the text shown, and get your words per minute, accuracy and a speed graph. It runs in your browser, and your text and scores stay on your device.",
  howTo: [
    "Choose a test: Timed (15 seconds to 2 minutes) or Word count (10 to 100 words).",
    "Pick the text: common words (with optional punctuation and numbers), sentences, or your own text.",
    "Click the typing box and start typing. The timer begins with your first key.",
    "Read your result: net WPM, raw WPM, accuracy, consistency and the speed graph.",
    "Press Practice missed words to drill the words you got wrong, or Try again to beat your best.",
  ],
  sections: [
    {
      heading: "A simple typing speed test that works in any browser",
      paragraphs: [
        "Typing speed matters for office work, coding, writing, customer support and study. This test shows you where you stand in about a minute. There is nothing to install and no account to create. Choose a time limit or a number of words, click the box and type. The text on screen turns green when you type a character correctly and red when you do not, so you can see your mistakes as they happen.",
        "When the test ends you get your result straight away: net words per minute, raw words per minute, accuracy, how steady your speed was, and a small graph of your speed for every second. Your best score for each type of test is remembered on this device, so you can see whether you are really improving.",
      ],
    },
    {
      heading: "How WPM and accuracy are worked out",
      paragraphs: [
        "Typing tests use a standard rule: five characters, including spaces, count as one word. Raw WPM is everything you typed divided by five, divided by the minutes taken. Net WPM, the main number shown here, counts only the characters that match the text, so mistakes you leave in lower your score.",
        "Accuracy is the share of key presses that were correct. A mistake you fix with Backspace still counts as a wrong key press, because it still cost you time. This is why high accuracy is the best path to a higher speed: slowing down a little to avoid errors usually raises your net WPM.",
      ],
    },
    {
      heading: "Practise with punctuation, numbers or your own text",
      paragraphs: [
        "Plain words are a good warm-up, but real writing has capital letters, commas, full stops and numbers. Switch on Punctuation and Numbers to practise those keys. Choose Sentences if you prefer natural lines of text, or paste your own: an email you write every week, code comments, a language you are learning, or a speech.",
        "After each test, Practice missed words builds a short drill from the words you got wrong. Type it a few times and then go back to a normal test. Short, regular sessions of five or ten minutes work better than one long session once a week.",
      ],
    },
    {
      heading: "Private by design",
      paragraphs: [
        "The test runs entirely in your browser. The text you paste, the keys you press and your scores are never sent to a server. Your recent results are stored only in your own browser, and you can clear them at any time. You can also download your history as a CSV file or copy a result to share with a teacher or a friend.",
        "A few honest notes: phone keyboards with predictive text or auto-correct can change what you type, so for the fairest score use a physical keyboard. Pasting into the typing box is blocked on purpose. This is a practice tool, not an official certificate for job applications.",
      ],
    },
  ],
  faqs: [
    {
      q: "What is a good typing speed?",
      a: "It depends on the job and your experience. As a rough guide, under 40 WPM is a steady beginner pace, 40 to 60 is good for everyday work, and above 70 or 80 is fast. Accuracy matters as much as speed.",
    },
    {
      q: "How is WPM calculated here?",
      a: "Five characters, spaces included, count as one word. Net WPM is the number of correctly typed characters divided by five, divided by the minutes taken. Raw WPM counts every character you typed, right or wrong.",
    },
    {
      q: "Why is my net WPM lower than my raw WPM?",
      a: "Raw WPM includes mistakes. Net WPM counts only the characters that match the text, so any mistakes you left in lower it. Fixing errors with Backspace takes time, which also lowers the speed.",
    },
    {
      q: "How is accuracy measured?",
      a: "Accuracy is correct key presses divided by all key presses. A mistake you correct with Backspace still counts against you, because you pressed a wrong key first.",
    },
    {
      q: "Can I use my own text?",
      a: "Yes. Choose Your own text, paste or write it, or open a .txt file up to 1 MB. The text is limited to 20,000 characters. Curly quotes and long dashes are changed to plain ones so they are easy to type.",
    },
    {
      q: "Is my text or my score uploaded anywhere?",
      a: "No. Everything happens in your browser. Recent results are stored only on this device, and you can clear them with the Clear history button.",
    },
    {
      q: "Why can I not paste into the typing box?",
      a: "Pasting would make the test meaningless, so it is blocked on purpose. You can still paste your own practice text in the custom text box above.",
    },
    {
      q: "What does consistency mean?",
      a: "Consistency shows how steady your speed was from second to second. A higher number means an even pace. It needs a test of at least five seconds to be shown.",
    },
  ],
  features: [
    "Timed tests (15 sec to 2 min) and word-count tests",
    "Common words with optional punctuation and numbers, sentences, or your own text",
    "WPM, raw WPM, accuracy, consistency and a speed graph",
    "Practice missed words and personal best tracking",
    "Copy, share or download your result and history",
    "Runs in your browser, nothing is uploaded",
  ],
  schemaType: "WebApplication",
  maxFileMB: 1,
  related: ["browser-info", "word-counter", "pomodoro-timer"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default typingSpeedTestTool;
