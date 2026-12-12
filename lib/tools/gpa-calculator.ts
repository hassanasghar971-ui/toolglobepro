export const gpaCalculatorTool = {
  slug: "gpa-calculator",
  name: "GPA & CGPA Calculator",
  h1: "GPA and CGPA Calculator: Semester GPA, Cumulative GPA and Targets",
  tagline: "Work out your semester GPA, your CGPA and the grades you need next term.",
  metaTitle: "Free GPA Calculator Online, No Sign-Up",
  metaDescription:
    "Free online GPA and CGPA calculator. Add courses, credits and grades, convert CGPA to percentage and plan your target. No sign-up, nothing uploaded.",
  category: "math-calculators",
  icon: "trending-up",
  keywords: [
    "gpa calculator",
    "cgpa calculator",
    "semester gpa calculator",
    "cumulative gpa calculator",
    "cgpa to percentage",
    "gpa calculator 4.0 scale",
    "college gpa calculator",
    "what gpa do I need",
  ],
  intro:
    "Free Forever, free online and no sign-up: add your courses, credits and grades and see your semester GPA straight away. Switch tabs to combine semesters into a CGPA, convert a CGPA to a percentage, or find the GPA you need next term. Everything is worked out in your browser, so your grades are never uploaded.",
  howTo: [
    "Open the Semester GPA tab and pick the grade scale your school uses, or choose Custom and type your own grade points.",
    "Add each course with its credits and grade. The semester GPA updates as you type, and the result bar at the bottom keeps it in view.",
    "Optional: type your CGPA so far and the credits it covers to see your new cumulative GPA after this semester.",
    "Use All semesters to average several terms, Convert to turn a CGPA into a percentage, or Target planner to see the term GPA you need.",
    "Copy the result, download it as a text file or share it. Your courses stay saved in this browser until you clear them.",
  ],
  sections: [
    {
      heading: "How a GPA is worked out",
      paragraphs: [
        "A GPA is a weighted average. Each course has grade points (for example A- is 3.7 on a common US scale) and credits. Multiply the points by the credits for every course, add those numbers up, then divide by the total credits.",
        "Take 4 credits at A- and 3 credits at B+. That is (4 x 3.7 + 3 x 3.3) / 7 = 24.7 / 7, which is 3.53. A heavier course moves your GPA more than a light one, which is why the calculator asks for credits and not only grades.",
      ],
    },
    {
      heading: "GPA and CGPA: what is the difference?",
      paragraphs: [
        "GPA usually means one term. CGPA, or cumulative GPA, covers every term so far. It is weighted by credits, so it is not always the plain average of your semester GPAs.",
        "If one semester gave you 3.5 over 15 credits and the next gave you 3.0 over 18 credits, your CGPA is 106.5 / 33, which is 3.23. A simple average would say 3.25, so the credit weighting matters.",
      ],
    },
    {
      heading: "Converting a CGPA to a percentage",
      paragraphs: [
        "There is no single official formula. The straight-line method divides your GPA by the top of the scale and multiplies by 100. Some boards use a fixed multiplier instead, such as 9.5 for a 10-point CGPA. A CGPA of 8.5 gives 85 percent on the straight line and 80.75 percent with 9.5.",
        "Always check the rule your university or the place you are applying to publishes. The Convert tab shows the working line so you can see exactly what was done.",
      ],
    },
    {
      heading: "Planning the grade you need next term",
      paragraphs: [
        "The Target planner takes your CGPA, the credits you have earned, the credits you will take and the CGPA you want. It tells you the term GPA you need, plus the best and worst CGPA you could end up with. If the target is out of reach in one term, it says so instead of showing an impossible number.",
      ],
    },
    {
      heading: "What this calculator cannot do",
      paragraphs: [
        "It does not know your school's rules for retakes, pass/fail courses, honours weighting or rounding, and it is not an official transcript. Use it to plan and to check your own arithmetic, then confirm important numbers with your registrar.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I calculate my GPA?",
      a: "Multiply each course's grade points by its credits, add those results, and divide by your total credits. In the calculator, pick your grade scale, add each course with its credits and grade, and the semester GPA appears at once.",
    },
    {
      q: "What is the difference between GPA and CGPA?",
      a: "GPA normally covers one semester. CGPA covers all your semesters together, weighted by credits. Some schools use the words differently, so check how yours does.",
    },
    {
      q: "How do I calculate CGPA from my semester GPAs?",
      a: "Open the All semesters tab and type each semester's GPA and credits. The calculator multiplies each GPA by its credits, adds them up and divides by the total credits, so a heavy semester counts for more than a light one.",
    },
    {
      q: "How do I convert CGPA to a percentage?",
      a: "Open the Convert tab. The straight-line method divides your CGPA by the top of the scale and multiplies by 100. You can also multiply by 9.5 or by your own number. Universities differ, so use the formula your school publishes.",
    },
    {
      q: "What GPA do I need next term to reach my target?",
      a: "Open the Target planner and type your current CGPA, credits earned, credits next term and the CGPA you want. It shows the term GPA you need, and warns you if that is above the top of your scale.",
    },
    {
      q: "My school uses different grade points. Can I change them?",
      a: "Yes. Choose Custom in the grade scale and type your own grade labels and points, up to 15 grades. The presets cover US 4.0, US 4.3, simple A to F, a 4.0 scale with 3.67 steps and a 10-point scale.",
    },
    {
      q: "How do I handle retaken or pass/fail courses?",
      a: "For a pass/fail or withdrawn course, leave the grade empty and it is not counted. For a retake, policies differ: if your school replaces the old grade, remove the old attempt; if it averages both, keep both rows.",
    },
    {
      q: "Are my grades uploaded or saved?",
      a: "Nothing is uploaded. The calculation runs in your browser. Your courses and settings are kept in this browser on this device so they are there next time, and Clear or Reset all removes them.",
    },
  ],
  features: [
    "Semester GPA weighted by credits",
    "Six grade scales: US 4.0, US 4.3, simple A to F, 4.0 with 3.67 steps, 10-point and your own custom scale",
    "Cumulative GPA across up to 20 semesters",
    "Add your earlier CGPA and credits to see your new overall GPA",
    "GPA to percentage, percentage to GPA and scale to scale conversion with the working shown",
    "Target planner with best and worst possible CGPA",
    "Copy, download and share the result",
    "Courses and settings remembered in your browser only",
    "Big touch buttons and a result bar that stays in view on phones",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "pomodoro-timer",
    "word-counter",
    "readability-score-checker",
    "age-calculator",
    "unit-converter",
  ],
  datePublished: "2026-12-17",
  dateModified: "2026-12-17",
};

export default gpaCalculatorTool;
