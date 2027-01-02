// File path: lib/tools/fraction-calculator.ts (verify exact path in your repo)
import type { ToolDefinition } from "@/lib/types";
export const fractionCalculatorTool: ToolDefinition = {
  slug: "fraction-calculator",
  name: "Fraction Calculator",
  h1: "Free Fraction Calculator: Add, Subtract, Multiply, Divide and Simplify",
  tagline: "Type two fractions, pick an operation, and see the answer with the working.",
  metaTitle: "Free Fraction Calculator, No Sign-Up",
  metaDescription:
    "Add, subtract, multiply, divide, compare and simplify fractions and mixed numbers, with the working shown. Free online, no sign-up.",
  category: "math-calculators",
  icon: "hash",
  keywords: [
    "fraction calculator",
    "add fractions",
    "subtract fractions",
    "multiply fractions",
    "divide fractions",
    "mixed number calculator",
    "simplify fractions",
    "decimal to fraction",
    "compare fractions",
    "fraction calculator with steps",
  ],
  intro:
    "This free fraction calculator adds, subtracts, multiplies, divides and compares two fractions or mixed numbers, and shows each step of the working. It can also simplify one fraction, turn it into a mixed number, a decimal and a percent, and turn a decimal such as 0.375 into an exact fraction. It is free, needs no sign-up, and works everything out in your browser.",
  howTo: [
    "Choose a tab: Calculate, Simplify or Decimal to fraction.",
    "Type each fraction in three boxes: whole number, top number and bottom number. For 3/4, leave the whole number empty. Tap Load example to see a finished answer at once.",
    "On the Calculate tab, pick Add, Subtract, Multiply, Divide or Compare.",
    "Read the answer, the mixed number, the decimal and the percent. Tap Copy next to any row.",
    "Open the working to see each step, or copy a share link to send the same numbers to someone else.",
  ],
  sections: [
    {
      heading: "How to type a fraction or a mixed number",
      paragraphs: [
        "Each fraction has three boxes. A plain fraction such as 3/4 needs only the top number 3 and the bottom number 4. A mixed number such as 2 3/4 also needs the whole number 2.",
        "To make a number negative, tap the Negative button under the fraction. A whole number on its own, such as 5, works too: type only the whole number.",
      ],
    },
    {
      heading: "Adding and subtracting fractions",
      paragraphs: [
        "To add or subtract fractions, both need the same bottom number. The calculator finds the smallest bottom number they share, rewrites both fractions with it, adds or subtracts the top numbers, and then simplifies.",
        "For 3/4 plus 5/6 the shared bottom number is 12, so the sum is 9/12 plus 10/12, which is 19/12 or 1 7/12.",
      ],
    },
    {
      heading: "Multiplying, dividing and comparing",
      paragraphs: [
        "Multiplying works across: top times top, and bottom times bottom. Dividing is the same as multiplying by the flipped second fraction, so 3/4 divided by 5/6 is 3/4 times 6/5, which is 9/10.",
        "Compare uses cross-multiplication, so you can see which of two fractions is bigger without turning them into decimals first.",
      ],
    },
    {
      heading: "Simplifying and decimals",
      paragraphs: [
        "A fraction is in simplest form when no number above 1 divides both the top and the bottom. The Simplify tab divides both by their largest shared factor and shows the mixed number, the decimal and the percent as well.",
        "The Decimal to fraction tab writes your digits over a power of ten and simplifies, so 0.375 becomes 3/8. It also finds the closest simple fraction up to a bottom number you choose, so 0.333333 can show as 1/3.",
      ],
    },
    {
      heading: "Worked examples and repeating decimals",
      paragraphs: [
        "To subtract 1 5/6 from 2 3/4, first write both as single fractions: 11/4 and 11/6. With a shared bottom number of 12 they become 33/12 and 22/12, so the answer is 11/12.",
        "To multiply 1 1/2 by 2 2/3, write them as 3/2 and 8/3. Multiplying across gives 24/6, which simplifies to 4.",
        "A fraction in simplest form has a decimal that ends only when its bottom number has no prime factors other than 2 and 5. So 3/8 is exactly 0.375, while 5/6 is 0.8333 and continues forever.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I enter a mixed number such as 2 3/4?",
      a: "Type 2 in Whole number, 3 in Top number and 4 in Bottom number. For a plain fraction like 3/4, leave Whole number empty.",
    },
    {
      q: "How does the calculator add fractions with different bottom numbers?",
      a: "It finds the smallest bottom number both fractions share, rewrites each fraction with it, adds the top numbers and then simplifies. The working card lists each of these steps.",
    },
    {
      q: "Why does dividing by a fraction flip it?",
      a: "Dividing by a number is the same as multiplying by its flipped form. Dividing by 5/6 is the same as multiplying by 6/5, and the working shows that step.",
    },
    {
      q: "Does it always give the simplest form?",
      a: "Yes. Every answer is divided by the largest number that fits both the top and the bottom. If a step was needed, the working says by what number it divided.",
    },
    {
      q: "What does Compare do?",
      a: "It tells you which of two fractions is bigger, using cross-multiplication. It also shows each fraction as a decimal so you can check the result.",
    },
    {
      q: "How does Decimal to fraction work?",
      a: "It writes your digits over 1 followed by one zero per decimal place, then simplifies. So 0.75 becomes 75/100, which is 3/4. It also shows the closest simple fraction with a bottom number up to your chosen limit.",
    },
    {
      q: "Why does a decimal say it repeats forever?",
      a: "Some fractions, such as 1/3 or 7/12, have decimals that never end. The page shows a rounded version and says so, while the fraction itself stays exact.",
    },
    {
      q: "Is there a limit on the size of the numbers?",
      a: "Each box takes up to four digits. If a result would be too big to work out exactly, the page tells you instead of showing a number that could be wrong.",
    },
    {
      q: "Are my numbers saved or uploaded?",
      a: "No. Everything is worked out in your browser. Only the tab and options are saved on your device. The share link holds your numbers in plain text, so send it only to people you trust.",
    },
  ],
  features: [
    "Add, subtract, multiply, divide and compare two fractions",
    "Mixed numbers and negative numbers",
    "Step-by-step working for every answer",
    "Always shown in simplest form",
    "Answer as a mixed number, decimal and percent",
    "Simplify tab for a single fraction",
    "Decimal to exact fraction, plus closest simple fraction",
    "Copy any row, or copy a share link",
    "Numbers are never saved or uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "scientific-calculator",
    "unit-converter",
    "number-to-words-converter",
    "gpa-calculator",
    "aspect-ratio-calculator",
  ],
  datePublished: "2026-12-25",
  dateModified: "2027-01-02",
};
export default fractionCalculatorTool;
