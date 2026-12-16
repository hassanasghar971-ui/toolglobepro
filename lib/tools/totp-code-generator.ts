export const totpCodeGeneratorTool = {
  slug: "totp-code-generator",
  name: "2FA Code Generator",
  h1: "Free 2FA Code Generator: TOTP Codes Online",
  tagline: "Turn a setup key into a live login code, right in your browser.",
  metaTitle: "Free Online 2FA Code Generator, No Sign-Up",
  metaDescription:
    "Get 2FA codes from a setup key or otpauth link online. Free, no sign-up, nothing uploaded or saved. Test codes, check clock drift, many accounts.",
  category: "security-tools",
  icon: "key",
  keywords: [
    "2fa code generator",
    "totp generator online",
    "two-factor code online",
    "otpauth link",
    "setup key to code",
    "authenticator code in browser",
    "test totp code",
    "rfc 6238 generator",
  ],
  intro:
    "Free 2FA Code Generator is a free online tool that turns a setup key into the six-digit code a login asks for, right in your browser. There is no sign-up, nothing is uploaded, nothing is saved, and it stays free forever. Paste one key or fifty, watch the countdown, copy the code, and use the test tools when you are building or debugging two-factor login.",
  howTo: [
    "Open My codes and paste a setup key, a line like Name: KEY, or an otpauth link. Use one line per account.",
    "Check the options if a site asks for something other than 6 digits, 30 seconds and SHA-1.",
    "Read the code and the seconds left. Tap Copy next to the account to copy the digits without the space.",
    "Type the code into the site before the bar runs out. A new code appears on its own.",
    "Use Make a test key or Check a code when you are building or debugging your own two-factor login.",
  ],
  sections: [
    {
      heading: "What a time-based code is",
      paragraphs: [
        "A time-based one-time code is a short number that changes every 30 seconds. It is worked out from two things: a shared secret key and the current time. The site and your device both know the key, so both can work out the same number without talking to each other.",
        "This is the method described in RFC 6238. The key is usually written in Base32, which uses the letters A to Z and the digits 2 to 7. This tool reads that key, does the calculation with the Web Crypto features built into your browser, and shows the result.",
      ],
    },
    {
      heading: "Where the setup key comes from",
      paragraphs: [
        "When a site offers two-factor login, it shows a QR code. Next to it there is usually a link such as Can't scan the code or Enter a setup key. That link shows the same secret as text. Paste that text on its own line, or put a name before it, for example Work email: KEY.",
        "Some sites give an otpauth link instead. It carries the name, the digits, the seconds and the algorithm, so you can paste it as it is. This tool does not read QR pictures, so it needs the text version.",
      ],
    },
    {
      heading: "Testing two-factor login in your own project",
      paragraphs: [
        "If you build a login system, you often need a key and a matching code to test with. Make a test key creates a random key of 16, 26 or 32 characters and the matching otpauth link, and shows the code it produces right now.",
        "Check a code takes a key and a code from another device and tells you whether they fit, and whether the code is one step old or one step ahead. The fixed-time option lets you compare against the published RFC test values, because the codes then stop changing.",
      ],
    },
    {
      heading: "When a site says the code is wrong",
      paragraphs: [
        "The most common cause is a wrong clock. Codes are tied to the time, so a device that is a minute out will make codes the site refuses. Turn on automatic date and time, then try again with a fresh code.",
        "The next causes are the settings. Most sites use 6 digits, 30 seconds and SHA-1, but some use 8 digits, 60 seconds or SHA-256. Use Check a code to see whether the code you have matches a nearby step.",
      ],
    },
    {
      heading: "Privacy and honest limits",
      paragraphs: [
        "The calculation runs on your device. Keys and codes are not uploaded, and they are not saved: close the page and the list is gone. Only your option choices are remembered in this browser.",
        "Pasting a real key into any web page is a risk, and you only have our word that this one sends nothing. For accounts that matter, a dedicated authenticator app is the safer home for the key. This page suits testing, a spare device, and your own projects. It cannot recover a lost key, so keep the backup codes each site gives you.",
      ],
    },
  ],
  faqs: [
    {
      q: "What does this 2FA code generator do?",
      a: "It reads a setup key and shows the one-time code that a site expects at this moment, with a countdown to the next code. It makes time-based codes (TOTP) only.",
    },
    {
      q: "Where do I find the setup key for my account?",
      a: "On the site's two-factor setup page, look for a link under the QR code such as Can't scan the code or Enter the key manually. It shows the secret as letters and digits.",
    },
    {
      q: "Is it safe to paste my real key here?",
      a: "The calculation happens in your browser and nothing is sent or saved, but you cannot check that from the outside without technical tools. For important accounts, keep the key in a dedicated authenticator app and use this page for testing.",
    },
    {
      q: "Why does the site reject my code?",
      a: "Usually the device clock is off by more than a few seconds, or the site uses different settings such as 8 digits, 60 seconds or SHA-256. Check the options, turn on automatic time, and use Check a code to see if a nearby step matches.",
    },
    {
      q: "Does it keep my keys for next time?",
      a: "No. Keys and codes disappear when you close or reload the page. Only the digit, seconds and algorithm choices are remembered in this browser.",
    },
    {
      q: "Can I get codes for many accounts at once?",
      a: "Yes. Put one account on each line, up to 50. Every line shows its own code and countdown, and Copy all copies the names with their current codes.",
    },
    {
      q: "What do 6 digits, 30 seconds and SHA-1 mean?",
      a: "They are the usual defaults. The code has 6 digits, it changes every 30 seconds, and SHA-1 is the maths used to turn the key and time into that number. An otpauth link states them if a site uses something else.",
    },
    {
      q: "Can it read a QR code?",
      a: "No. It needs the key as text. Most sites show the text key beside the QR code.",
    },
    {
      q: "Will it work without an internet connection?",
      a: "The calculation needs no connection once the page is open, so codes keep updating. Opening the page again while offline may fail, because the page itself has to load first.",
    },
  ],
  features: [
    "Live time-based codes (TOTP) with a countdown bar",
    "Many accounts at once, up to 50 lines",
    "Accepts plain keys, Name: KEY lines and otpauth links",
    "6, 7 or 8 digits, 30 or 60 seconds, SHA-1, SHA-256 or SHA-512",
    "Make a random test key with a matching otpauth link",
    "Check a code and see if it is one step old or ahead",
    "Fixed-time mode for testing against published RFC values",
    "Keys and codes are never uploaded or saved",
    "Works on a 360 px phone screen",
  ],
  schemaType: "WebApplication",
  related: [
    "password-generator",
    "hash-generator",
    "jwt-decoder",
    "timestamp-converter",
    "password-strength-checker",
    "file-encryptor",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export default totpCodeGeneratorTool;
