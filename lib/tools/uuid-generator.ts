export const uuidGeneratorTool = {
  slug: "uuid-generator",
  name: "UUID Generator",
  h1: "Free Online UUID Generator: Make and Check UUIDs, ULIDs and Short IDs",
  tagline: "Make one ID or a thousand, then check any ID to see its version and time.",
  metaTitle: "Free Online UUID Generator, No Sign-Up",
  metaDescription:
    "Make UUID v4, v7, ULID or short IDs in bulk, or check what an ID is. Free online tool, no sign-up, nothing is uploaded.",
  category: "developer-tools",
  icon: "hash",
  keywords: [
    "uuid generator",
    "guid generator",
    "uuid v4 generator",
    "uuid v7 generator",
    "ulid generator",
    "bulk uuid generator",
    "uuid validator",
    "uuid checker",
    "nanoid style generator",
    "random id generator",
    "online uuid generator",
  ],
  intro:
    "This is a free online UUID generator for database rows, test data, file names and API calls, and it runs entirely in your browser. Pick UUID v4 (fully random), UUID v7 (starts with the time, so lists sort in order), a ULID or a short URL-safe ID. Choose how many you need, up to 1,000 at once, then copy the list or download it. A second tab checks IDs you paste in and tells you the version, the variant and, for v7, v1 and ULID, the time hidden inside. It is Free Forever, needs no sign-up, and nothing you type or make leaves your device.",
  howTo: [
    "Open the Make IDs tab and choose the kind of ID: UUID v4, UUID v7, ULID or Short ID.",
    "Type how many you need, from 1 to 1,000. For a Short ID, also choose the length.",
    "Set the style: capital letters, hyphens, curly braces, and whether the list is one per line, comma separated or a JSON list.",
    "Press Copy all, or Download to save a text or JSON file. Use the Copy button on a row to take just one ID.",
    "To inspect IDs you already have, open Check IDs, paste them, and read the version, variant and time for each one.",
  ],
  sections: [
    {
      heading: "Which kind of ID should you pick?",
      paragraphs: [
        "UUID v4 is the everyday choice. Almost all of its 128 bits are random, so it carries no information and has no order. If you just need a unique label, v4 is fine.",
        "UUID v7 puts the time in milliseconds at the front, followed by random bits. New IDs sort after older ones, which many databases like because new rows land at the end of an index instead of all over it. A ULID does a similar job in 26 characters that are easy to read aloud. A Short ID is a compact string for URLs and invite codes. It looks like a NanoID-style value, but it is not a UUID.",
      ],
    },
    {
      heading: "How the IDs are made in your browser",
      paragraphs: [
        "The random parts come from the secure random generator built into your browser, the same one used for encryption keys. Nothing is requested from a server, so the page keeps working on a slow connection.",
        "With 122 random bits in a v4 UUID, an accidental repeat is so unlikely that ordinary projects never see one. The page cannot check your own database, though, so keep a unique constraint on the column anyway.",
      ],
    },
    {
      heading: "Making a lot of IDs at once",
      paragraphs: [
        "Set the number to anything up to 1,000 and the whole list appears at once. v7 and ULID batches are sorted, so they stay in order when you paste them into a spreadsheet or a seed file.",
        "Choose the layout that matches where the IDs are going: one per line for a text file or spreadsheet column, comma separated for a SQL list, or a JSON list for code. Download saves exactly what you see in the text box.",
      ],
    },
    {
      heading: "Checking an ID you already have",
      paragraphs: [
        "Paste IDs one per line, or separated by commas, quotes or curly braces. The checker accepts UUIDs with or without hyphens, the urn:uuid: form, and 26-character ULIDs. For each one it shows the standard form, the version, the variant, and any repeats in your list.",
        "For UUID v7, UUID v1 and ULID, it also shows the time stored inside, in UTC. The nil UUID (all zeros) and the max UUID (all f) are recognised as special values. You can copy the valid ones or download the results as a CSV file for a spreadsheet.",
      ],
    },
    {
      heading: "Honest limits",
      paragraphs: [
        "This page does not make name-based UUIDs (v3 and v5) or v6 and v8. A time inside an ID comes from the clock of the device that made it, so a wrong clock gives a wrong time. A valid shape does not prove an ID is unused or who made it. IDs are labels, not secrets, so do not use them as passwords or access keys. The tool handles 1,000 IDs per batch and 500 per check.",
      ],
    },
  ],
  faqs: [
    {
      q: "What is a UUID and what is it used for?",
      a: "A UUID is a 128-bit label written as 32 hex characters in groups, like 550e8400-e29b-41d4-a716-446655440000. Programs use it to name database rows, files, orders and events without asking a central server for the next number.",
    },
    {
      q: "Should I use UUID v4 or v7 for a database?",
      a: "v4 is purely random, which is simple but scatters new rows across an index. v7 starts with the time, so new rows are added near the end, which many databases handle more smoothly. If you want to sort by creation time without an extra column, v7 helps.",
    },
    {
      q: "Can two generated IDs ever be the same?",
      a: "In theory yes, in practice almost never for v4 and v7, because of the amount of random data in each. This page cannot see your existing data, so keep a unique rule on the column to catch the rare repeat.",
    },
    {
      q: "Is a UUID the same as a GUID?",
      a: "They are the same idea. GUID is the name used in Microsoft tools, and they often show it in capitals inside curly braces. Turn on Capital letters and Curly braces here to match that style.",
    },
    {
      q: "Are my IDs sent or stored anywhere?",
      a: "No. IDs are made on your device and are not uploaded. This browser remembers only your option choices, like the kind and the count, never the IDs you make or paste.",
    },
    {
      q: "How many IDs can I make at once?",
      a: "Up to 1,000 per batch. For more, press Make new IDs again and download each batch, or ask your own code to generate them directly.",
    },
    {
      q: "What does the Check IDs tab tell me?",
      a: "It tells you whether each item is a valid UUID or ULID, its standard written form, the version and variant for UUIDs, the stored time for v7, v1 and ULID, and whether the same ID appears twice. For invalid items it explains what is wrong.",
    },
    {
      q: "Why does a v7 ID or ULID show a time, and is it right?",
      a: "Those IDs store the creation time in their first characters. The time shown is only as correct as the clock of the device that made the ID. A UUID v4 has no time, so none is shown for it.",
    },
    {
      q: "Can I use these IDs as passwords or secret tokens?",
      a: "No. IDs are meant to label things, and v7 and ULID even reveal when they were made. Use a tool and a length designed for secrets when you need one.",
    },
  ],
  features: [
    "UUID v4, UUID v7, ULID and short URL-safe IDs in one page",
    "Bulk mode: 1 to 1,000 IDs at once",
    "Capital letters, hyphens and curly braces for UUIDs",
    "One per line, comma separated or JSON list layouts",
    "Copy one, Copy all, or download a text or JSON file",
    "Checker for UUIDs and ULIDs with version and variant",
    "Shows the time stored in v7, v1 and ULID IDs, in UTC",
    "Spots repeats, the nil UUID and the max UUID, with CSV download",
    "Works on a phone, and nothing is uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "hash-generator",
    "password-generator",
    "timestamp-converter",
    "base64-converter",
    "json-formatter",
    "jwt-decoder",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export default uuidGeneratorTool;
