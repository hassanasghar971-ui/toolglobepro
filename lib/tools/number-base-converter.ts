export const numberBaseConverterTool = {
  slug: "number-base-converter",
  name: "Number Base Converter",
  h1: "Number Base Converter: Binary, Decimal, Hex and Octal",
  tagline: "Turn any whole number into binary, octal, decimal, hex or any base from 2 to 36.",
  metaTitle: "Free Binary to Decimal Converter Online",
  metaDescription:
    "Free online binary, decimal, hex and octal converter for whole numbers, any base 2 to 36, with two's complement bits. No sign-up, runs in your browser.",
  category: "encoding-decoding-tools",
  icon: "hash",
  keywords: [
    "binary to decimal converter",
    "decimal to binary",
    "hex to decimal",
    "decimal to hex converter",
    "binary to hex",
    "number base converter",
    "octal converter",
    "twos complement calculator",
  ],
  intro:
    "Free Forever, no sign-up, and nothing is uploaded. Type a whole number and see it in binary, octal, decimal and hexadecimal at once, plus any other base from 2 to 36. Paste a whole list to convert it in one go, or open the bit view to flip single bits and read the two's complement value. It all runs in your browser, so it is quick and copes with very large numbers too.",
  howTo: [
    "Type or paste a whole number into the box. Plain digits work, and so do the prefixes 0x, 0b and 0o, with spaces, commas or underscores for readability.",
    "Check the Read my number as chips. Auto-detect follows the prefix and falls back to decimal. Pick Binary, Octal, Decimal, Hex or any base from 2 to 36 when your number has no prefix.",
    "Read the results. Binary, octal, decimal and hexadecimal appear together, with the size in bits and bytes.",
    "Tap Copy on any row, or Use as input to carry on from that result in its own base.",
    "Switch to Convert a list for many numbers at once, or to Bits and two's complement to tap individual bits.",
  ],
  sections: [
    {
      heading: "How base conversion works",
      paragraphs: [
        "Every number system is positional. In decimal each place is worth ten times the one to its right, and in binary each place is worth two times the one to its right. So binary 1101 means 8 + 4 + 0 + 1, which is 13. Hexadecimal uses sixteen symbols, 0 to 9 and then A to F, so the hex number FF means 15 x 16 + 15, which is 255.",
        "Going the other way, you divide by the new base again and again and read the remainders backwards. This converter does all of that for you with exact big-number arithmetic, so a long number is not rounded the way it would be in a spreadsheet.",
      ],
    },
    {
      heading: "Where hex, binary and octal show up",
      paragraphs: [
        "Each hex digit stands for exactly four bits and each octal digit for three, which is why programmers like them. You meet hex in colour codes, memory addresses and checksums. You meet binary in flags, masks and network addresses. You meet octal in Unix file permissions, where 755 is 111 101 101 in binary.",
        "Seeing all four forms side by side makes it easy to check homework, debug a bit mask or confirm that a value you copied from a datasheet means what you think it means.",
      ],
    },
    {
      heading: "Two's complement and signed numbers",
      paragraphs: [
        "Computers store negative whole numbers in two's complement. With 8 bits, 11111111 is 255 when read as unsigned and -1 when read as signed, and 10000000 is 128 unsigned but -128 signed. The Bits tab shows both readings together, lets you choose 8, 16, 32 or 64 bits, and lets you flip each bit with a tap.",
      ],
    },
    {
      heading: "What this converter does not do",
      paragraphs: [
        "It converts whole numbers only, so fractions such as 0.1 and floating-point formats are out of scope. It also converts numbers rather than text: to turn a word or sentence into binary, use the text to binary converter instead. Numbers can be up to 2,000 digits long.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I convert binary to decimal?",
      a: "Type the binary digits, choose Binary (2) in the Read my number as chips or start with 0b, and read the Decimal row. By hand, add up the powers of two for every 1 digit: 1101 is 8 + 4 + 1, which is 13.",
    },
    {
      q: "How do I convert decimal to hexadecimal?",
      a: "Choose Decimal (10), type the number and read the Hexadecimal row. For example, 255 becomes FF. Turn off Uppercase letters if you prefer ff.",
    },
    {
      q: "What do the prefixes 0x, 0b and 0o mean?",
      a: "They tell you which base a number is written in: 0x is hexadecimal, 0b is binary and 0o is octal. With Auto-detect the tool reads the prefix for you. You can also add the prefixes to the output with the Add 0b, 0o, 0x chip.",
    },
    {
      q: "Can I convert numbers with a decimal point, like 0.5?",
      a: "No. This converter handles whole numbers only. If you type a decimal point you get a clear message instead of a wrong answer.",
    },
    {
      q: "How large a number can I convert?",
      a: "Up to 2,000 digits. The tool uses exact big-integer arithmetic, so there is no rounding at 15 or 16 digits the way there is in many calculators.",
    },
    {
      q: "What does the Bits and two's complement tab show?",
      a: "It shows a number as 8, 16, 32 or 64 individual bits that you can flip, along with its unsigned value, its signed two's complement value, and its binary, hex and octal forms. Invert, Negate and the shift buttons are there for quick bit experiments.",
    },
    {
      q: "Does this convert text to binary?",
      a: "No, it converts numbers between bases. To turn letters and words into binary, use the text to binary converter on this site.",
    },
    {
      q: "Is anything uploaded or saved?",
      a: "Nothing is uploaded. The numbers you type stay in the page and are not saved. Only your option choices, such as the selected tab and Group digits, are remembered in your browser.",
    },
  ],
  features: [
    "Binary, octal, decimal and hex shown together",
    "Any base from 2 to 36",
    "Exact big numbers up to 2,000 digits",
    "Understands 0x, 0b and 0o prefixes and separators",
    "Convert a list of up to 2,000 numbers at once",
    "Bit grid for 8, 16, 32 and 64 bits",
    "Signed and unsigned two's complement readout",
    "Copy, Use as input, Download .txt and Share",
    "Free Forever, no sign-up, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "text-to-binary-converter",
    "ip-subnet-calculator",
    "base64-converter",
    "color-converter",
    "timestamp-converter",
    "unit-converter",
  ],
  datePublished: "2026-12-17",
  dateModified: "2026-12-17",
};

export default numberBaseConverterTool;
