export const passwordStrengthCheckerTool = {
  slug: "password-strength-checker",
  name: "Password Strength Checker",
  h1: "Password Strength Checker: Test Strength, Crack Time and Leaks",
  tagline: "See how strong a password is, how long it might take to guess, and which parts are predictable.",
  metaTitle: "Free Password Strength Checker, No Sign-Up",
  metaDescription:
    "Free online password strength checker: see crack-time estimates, weak patterns and tips, plus an optional leak check. No sign-up, checked in your browser.",
  category: "security-tools",
  icon: "shield",
  keywords: [
    "password strength checker",
    "how strong is my password",
    "password checker",
    "test password strength",
    "how long to crack my password",
    "password crack time calculator",
    "is my password safe",
    "check if password has been leaked",
  ],
  intro:
    "Wondering how strong your password really is? Type it in and you get a strength rating, an estimate of how long different kinds of attackers would need to guess it, and the weak patterns hiding inside it, like a common word, a year or a keyboard row. The analysis is worked out in your browser, so the password is not uploaded, saved or put in the page address. It is free forever, with no sign-up. You can also check a whole list of passwords at once, and there is an optional leak check that only runs when you press its button.",
  howTo: [
    "Type or paste a password into the box. Tap Show if you want to see exactly what you typed.",
    "Read the strength label and the bar. Very weak and Weak mean a determined attacker would get in quickly.",
    "Look at What the checker noticed to see which parts are predictable, such as words, years or keyboard patterns.",
    "Follow the tips to make it stronger. Longer almost always beats cleverer.",
    "Optional: press Check known breaches to see whether the password appears in leaked lists, or switch to Check a list to test many passwords at once. Copy or download the report, which never includes the password.",
  ],
  sections: [
    {
      heading: "How the strength estimate works",
      paragraphs: [
        "The checker first looks at length and the kinds of characters you used. Then it hunts for predictable chunks: very common passwords, everyday words (including simple swaps like @ for a and 0 for o), years, number or letter runs, keyboard rows and repeated characters. Each predictable chunk is counted as a cheap guess for an attacker, while unpredictable characters are counted at the full size of the character set.",
        "The total is shown in bits. Every extra bit doubles the number of guesses needed, so a few bits of difference matter a lot. The result is an estimate, which is exactly how it should be read.",
      ],
    },
    {
      heading: "Reading the crack times",
      paragraphs: [
        "You see four scenarios: a website login that locks you out after a few tries, a login with no lockout, stolen data protected by a slow hash, and stolen data protected by a fast hash. The speeds are assumptions, shown on every row, and the times are averages, which means half of all possible guesses.",
        "Hardware gets faster every year and sites store passwords in different ways, so treat the numbers as a rough range, not a promise.",
      ],
    },
    {
      heading: "Why length usually beats complexity",
      paragraphs: [
        "A short password with a capital letter and a symbol on the end, like Summer2024!, feels clever but follows a pattern attackers know well. Four or five unrelated random words in a row are easier to remember and usually much harder to guess. The best habit is a long, unique password for every account, kept in a password manager, with two-step login turned on.",
      ],
    },
    {
      heading: "What this checker cannot tell you",
      paragraphs: [
        "Its built-in lists hold a few hundred common passwords and everyday words, not millions, so a password that passes may still be known to attackers. It cannot know personal details like your pet's name or your birthday, which targeted attackers try first. And a strong score does not protect you if you reuse the password, type it into a fake login page or have malware on your device.",
        "The optional leak check asks the Have I Been Pwned service whether a password appears in known breaches. It sends only the first 5 characters of a one-way fingerprint, never the password. A clean result is good news, not a guarantee.",
      ],
    },
  ],
  faqs: [
    {
      q: "How does the password strength checker work?",
      a: "It measures length and character types, then looks for predictable parts such as common passwords, words, years, sequences, keyboard rows and repeats. Predictable parts are counted as cheap guesses. The result is an estimate in bits, a rating from Very weak to Very strong, and crack-time estimates.",
    },
    {
      q: "Is it safe to type my real password here?",
      a: "The analysis runs in your browser and the password is not uploaded, saved or added to the page address. Still, the safest habit with any website is to test a similar password rather than the exact one you use for your bank or email.",
    },
    {
      q: "What does the crack time mean?",
      a: "It is the average time to guess the password under an assumed attacker speed. We show a login with a lockout, a login without one, and stolen data with a slow or a fast hash. Real speeds differ, so use the numbers as rough ranges.",
    },
    {
      q: "Why is a long passphrase better than a short complex password?",
      a: "Each extra character multiplies the guesses needed. Four or five unrelated random words are long, easy to remember and avoid the patterns attackers try first, like a capital at the start and a symbol at the end.",
    },
    {
      q: "What does the leak check send?",
      a: "Only when you press the button, your browser makes a one-way SHA-1 fingerprint of the password and sends its first 5 characters to the Have I Been Pwned range service. The password and the full fingerprint stay on your device. If you prefer not to contact an outside service, simply skip that step.",
    },
    {
      q: "Why does my password score low when it has symbols and numbers?",
      a: "Because symbols and numbers in predictable places add little. Something like Password1! is a common word, a digit and a symbol in the usual spots. The checker shows which parts it found so you can see exactly what to change.",
    },
    {
      q: "Can I check many passwords at once?",
      a: "Yes. Open Check a list, paste up to 200 passwords with one per line and press Check list. You get a summary and a rating for each line number. The results never repeat the passwords themselves.",
    },
    {
      q: "Does a strong score mean my account is safe?",
      a: "No. It means the password is hard to guess. Accounts are also lost through reuse, phishing and malware, so use a different password everywhere, a password manager and two-step login.",
    },
  ],
  features: [
    "Strength rating from Very weak to Very strong",
    "Estimated time to guess under four attacker speeds",
    "Spots common passwords, words, years, sequences, keyboard rows and repeats",
    "Understands simple tricks like @ for a and 0 for o",
    "Plain-language tips to make the password stronger",
    "Optional known-breach check that sends only a 5-character fingerprint prefix",
    "Check up to 200 passwords at once, with line numbers only in the results",
    "Copy, download or share a report that never contains the password",
    "Free forever, no sign-up, works on phones, analysis stays in your browser",
  ],
  schemaType: "WebApplication",
  related: [
    "password-generator",
    "hash-generator",
    "jwt-decoder",
    "text-redactor",
    "base64-converter",
    "url-encoder-decoder",
  ],
  datePublished: "2026-12-17",
  dateModified: "2026-12-17",
};

export default passwordStrengthCheckerTool;
