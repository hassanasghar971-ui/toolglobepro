export const fileEncryptorTool = {
  slug: "file-encryptor",
  name: "File Encryptor",
  h1: "Encrypt Files and Messages Online: Free, No Sign-Up",
  tagline: "Lock any file or message with a password, right in your browser.",
  metaTitle: "Encrypt Files with a Password, Free Online",
  metaDescription:
    "Lock any file or message with a password using AES-256 in your browser. Free online, no sign-up, nothing is uploaded, and no limits on how often you use it.",
  category: "security-tools",
  icon: "lock",
  keywords: [
    "encrypt files online",
    "password protect a file",
    "file encryptor",
    "encrypt file with password",
    "aes-256 file encryption online",
    "lock files with password",
    "encrypt text message online",
    "decrypt file online",
    "free file encryption no sign up",
  ],
  intro:
    "Free Forever, no watermark and no sign-up. Pick a file, type a password, and get back a locked copy that nobody can open without that password. Pick the locked file later, type the same password, and the original comes back with its name intact. Everything happens inside your browser tab, so your file is never uploaded anywhere. Use it on a photo, a spreadsheet, a video or a ZIP you already made, before you email it or park it in cloud storage.",
  howTo: [
    "Choose Lock to protect something, or Unlock to open a file that was locked here. Use the Text tab for short messages.",
    "Add your files with Choose files, or drag them onto the box. The page scrolls to the password step for you.",
    "Type a password, or tap Generate to make a strong one. Copy it into your password manager straight away.",
    "When locking, type the password again and tick the box that confirms you saved it.",
    "Tap Lock files. A progress bar shows each file, and you can Cancel at any time.",
    "Download each result, or use Download all. On phones that support it, Share sends the file to another app.",
  ],
  sections: [
    {
      heading: "Lock files and messages before they leave your device",
      paragraphs: [
        "Most people look for a file locker the night before sending something sensitive: a scan of an ID card, a tax spreadsheet, a signed contract saved as an image, a family video you do not want sitting in a cloud preview. Email, chat apps and shared drives are convenient, but they keep copies you cannot see. If you lock the file first, then even when a link leaks or an account is shared, what people find is unreadable noise.",
        "The Text tab does the same job for short messages. You get a block of letters and numbers that you can paste into any chat or email. The other person pastes it back here with the password and reads the message. It suits guest Wi-Fi details, a door code, or anything you would rather not leave as plain text in a chat history.",
      ],
    },
    {
      heading: "How the lock works, in plain words",
      paragraphs: [
        "The tool uses AES-256-GCM, a widely trusted kind of encryption, through the security features already built into your browser. Your password is first stretched into a key using PBKDF2 with hundreds of thousands of rounds, which makes guessing slow. The file is then cut into one-megabyte pieces, and each piece is locked and checked on its own. If anyone changes, cuts or reorders the file, the check fails and the tool tells you, instead of handing back broken data.",
        "The original file name, size and type are locked inside as well. That means the locked copy can carry any name you like, and the real name returns when you unlock it.",
      ],
    },
    {
      heading: "Choosing a password you will not lose",
      paragraphs: [
        "There is no password reset, because we never see your password or your file. If the password is lost, the file stays locked for good. Save it in a password manager, or write it down somewhere safe, before you delete the original.",
        "A long phrase beats a short, complicated one. Four or five unrelated words are easy to remember and hard to guess. The Generate button builds a random password for you, and the strength meter gives a rough estimate. Treat the meter as a guide, not a promise.",
      ],
    },
    {
      heading: "Honest limits you should know about",
      paragraphs: [
        "You can lock up to 20 files at a time, up to 600 MB each and 1 GB in total. Those are caps, not guarantees. The finished files are held in your device memory, so a phone may stop sooner than a laptop. If that happens, try fewer or smaller files, or use a computer.",
        "Locked files use this tool's own format, so they open here and nowhere else. They are not ZIP passwords and other apps will not read them. If this site were ever offline you could not unlock them, so for anything irreplaceable keep the original too. The lock protects what is inside the file, not the fact that a file exists, and it cannot help if your device already has spyware that records your typing.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is the File Encryptor really free?",
      a: "Yes. It is free to use as often as you like, with no account, no watermark and no trial period. The site is supported by a small number of ads.",
    },
    {
      q: "Is my file uploaded anywhere?",
      a: "No. The file is read, locked and saved entirely inside your browser tab. Your password and your file never leave the page.",
    },
    {
      q: "What happens if I forget the password?",
      a: "The file cannot be opened. There is no reset, no back door and no support team that can recover it, because we never receive your password. Save it in a password manager before you delete the original.",
    },
    {
      q: "Can I open a locked file in other apps or archive tools?",
      a: "No. Files locked here use this tool's own format and open only here. They are not ZIP passwords, so other apps will not recognise them.",
    },
    {
      q: "How strong is the lock?",
      a: "The file is locked with AES-256-GCM, and the key comes from your password through PBKDF2 with SHA-256 and at least 600,000 rounds. In practice the weak point is the password itself, so use a long phrase or the generated password.",
    },
    {
      q: "How big can the files be, and does it work on a phone?",
      a: "Up to 20 files per run, 600 MB each and 1 GB in total. Those are caps, not promises. The result is held in memory, so phones reach their limit sooner than computers. Try fewer or smaller files if the browser stops.",
    },
    {
      q: "Why does it say wrong password or damaged file?",
      a: "Either the password does not match, or the file was changed or cut short after it was locked. Check the password first, including capital letters and spaces. If you copied the file between devices, copy it again.",
    },
    {
      q: "Does the locked file hide the name and size?",
      a: "The real name, type and size are locked inside the file, and you can also give the locked copy a generic name. The rough size of the file stays visible, and the fact that a file exists is not hidden.",
    },
  ],
  features: [
    "AES-256-GCM encryption with a key made from your password",
    "Lock or unlock up to 20 files per run, 600 MB each",
    "Text tab for short messages you can paste anywhere",
    "Password generator with copy, show, hide and paste buttons",
    "Strength estimate and a saved-password confirmation",
    "Original file name locked inside and restored on unlock",
    "Detects wrong passwords, edited files and cut-off files",
    "Standard or Strong key setup",
    "Progress bar and Cancel while it works",
    "Download, Download all, Share and Copy summary",
    "Built-in self-test you can run in one tap",
    "Options remembered, password never stored",
  ],
  schemaType: "WebApplication",
  maxFileMB: 600,
  related: ["password-generator", "hash-generator", "image-metadata-remover", "text-redactor"],
  datePublished: "2026-11-28",
  dateModified: "2026-11-28",
};

export default fileEncryptorTool;
