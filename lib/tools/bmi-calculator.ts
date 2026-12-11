export const bmiCalculatorTool = {
  slug: "bmi-calculator",
  name: "BMI Calculator",
  h1: "BMI Calculator with Daily Calories, Body Fat and Ideal Weight",
  tagline: "Work out your BMI, healthy weight range, daily calories and body fat in one place.",
  metaTitle: "Free BMI Calculator, No Sign-Up",
  metaDescription:
    "Free online BMI calculator with daily calories, body fat and ideal weight. Metric or imperial, no sign-up, runs in your browser.",
  category: "math-calculators",
  icon: "sparkles",
  keywords: [
    "bmi calculator",
    "free bmi calculator",
    "bmi calculator for men and women",
    "bmi calculator kg cm",
    "bmi calculator lb ft",
    "calorie calculator",
    "tdee calculator",
    "bmr calculator",
    "body fat calculator",
    "ideal weight calculator",
    "healthy weight range",
  ],
  intro:
    "Enter your age, height and weight and you get your BMI, the healthy weight range for your height, your daily calories and more, as you type. This free BMI calculator works in metric or imperial, needs no sign-up, and everything runs in your browser, so your measurements are never uploaded.",
  howTo: [
    "Choose Metric or Imperial, pick male or female, then enter your age, weight and height. Or tap Load example to see how it works.",
    "Read your BMI and healthy weight range on the BMI tab. The colour bar shows where you sit.",
    "Pick your activity level and goal to get a daily calorie target on the Calories tab.",
    "Add waist and neck measurements (and hip for women) to see an estimate of body fat.",
    "Use Copy summary, Download .txt or Share, or save the result to your log to follow your progress over time.",
  ],
  sections: [
    {
      heading: "What this calculator works out",
      paragraphs: [
        "BMI, or body mass index, is your weight divided by your height squared. It is a quick screening number, and it is the one doctors and health sites mention most. Here it comes with the weight range that counts as healthy for your own height, and how many kilograms or pounds separate you from it.",
        "Beyond BMI you get your resting calories (BMR), your maintenance calories for your activity level, and a daily target if you want to lose, keep or gain weight. A simple protein, carb and fat split is included, along with an estimate of how many weeks your goal could take at the pace you choose.",
      ],
    },
    {
      heading: "BMI is a screening number, not a diagnosis",
      paragraphs: [
        "BMI cannot tell muscle from fat. A strong, muscular person can land in the overweight band while being perfectly healthy, and someone with little muscle can look fine on paper. Age, sex and where you carry weight all matter too.",
        "Many South and East Asian health bodies use lower cut-offs, because health risks rise at a lower BMI. You can switch between the standard WHO scale and the Asian cut-offs with one tap. If your result worries you, or you are unsure what it means, a doctor can look at the full picture.",
      ],
    },
    {
      heading: "How the calories are calculated",
      paragraphs: [
        "Resting calories use the Mifflin-St Jeor equation, which is widely used for adults. That number is multiplied by an activity factor to give your maintenance calories. For weight change, the calculator uses the common rule of thumb that about 7,700 calories equal one kilogram of body weight, which is about 3,500 per pound.",
        "To protect you from crash diets, a weight-loss target never goes below 1,200 calories for women or 1,500 for men. If the target had to be raised, you will see a message. Real bodies vary, so treat the numbers as a starting point and adjust after a few weeks.",
      ],
    },
    {
      heading: "Body fat, ideal weight and your log",
      paragraphs: [
        "The body fat estimate uses the US Navy tape-measure method, which needs only a soft tape. It can be off by several percentage points, but it is handy for tracking change over time. The ideal weight tab shows four classic formulas side by side, so you can see the spread instead of trusting a single number.",
        "You can save a result to a small log, one entry per day, and download it as a CSV file that opens in Excel. Your measurements are not remembered between visits, only your settings and the entries you choose to save, and all of it stays in your own browser.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this BMI calculator really free?",
      a: "Yes. It is free forever, with no sign-up and no limit on how often you use it. It runs in your browser, so your height and weight are not uploaded.",
    },
    {
      q: "Is BMI accurate for athletes and muscular people?",
      a: "Not always. BMI only uses height and weight, so it cannot tell muscle from fat. Very muscular people often show as overweight. In that case the body fat tab and a doctor's advice are better guides.",
    },
    {
      q: "Can I use kilograms and centimetres, or pounds and feet?",
      a: "Both. Tap Metric or Imperial and your numbers convert automatically. Results show kilograms and pounds where it helps.",
    },
    {
      q: "What is the difference between the WHO and Asian BMI scales?",
      a: "The WHO scale calls 25 to 29.9 overweight. The Asian cut-offs start the overweight range at 23, because health risks such as type 2 diabetes appear at a lower BMI in many Asian populations. Choose the one your doctor or health body recommends.",
    },
    {
      q: "How are the daily calories worked out?",
      a: "Your resting calories come from the Mifflin-St Jeor formula, then an activity factor is applied to give maintenance calories. For weight loss or gain, about 7,700 calories per kilogram is used. Losing targets never fall below 1,200 calories for women or 1,500 for men.",
    },
    {
      q: "How accurate is the body fat estimate?",
      a: "It uses the US Navy tape method, which is a rough estimate and can be off by several percentage points. Measure the same way each time and use it to watch the trend rather than one exact number.",
    },
    {
      q: "Is my data private?",
      a: "Yes. Nothing is sent to a server. Your height, weight and measurements are not remembered when you leave. Only your settings and the entries you choose to save to the log stay in this browser, and you can clear them at any time.",
    },
    {
      q: "Can I use it for children, teens or during pregnancy?",
      a: "No. This calculator is for adults from 18 to 100. Children and teens need growth charts based on age, and pregnancy changes the numbers completely. Please ask a doctor. These results are estimates and not medical advice.",
    },
  ],
  features: [
    "BMI with a colour gauge and healthy weight range",
    "WHO and Asian BMI scales",
    "Metric and imperial with automatic conversion",
    "Resting, maintenance and daily target calories",
    "Protein, carb and fat split and weeks to goal",
    "Body fat estimate with fat mass and lean mass",
    "Four ideal weight formulas side by side",
    "Progress log with CSV download, copy, .txt and share",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "unit-converter",
    "age-calculator",
    "cooking-measurement-converter",
    "emi-calculator",
    "compound-interest-calculator",
  ],
  datePublished: "2026-12-16",
  dateModified: "2026-12-16",
};

export default bmiCalculatorTool;
