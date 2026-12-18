export const averageCalculatorTool = {
  slug: "average-calculator",
  name: "Average Calculator",
  h1: "Free Average Calculator: Mean, Median, Mode and Standard Deviation",
  tagline: "Paste a list of numbers and get every average, with the working shown.",
  metaTitle: "Free Average Calculator, No Sign-Up",
  metaDescription:
    "Find the mean, median, mode, range and standard deviation of any list of numbers, plus a weighted average. Free online, no sign-up.",
  category: "math-calculators",
  icon: "trending-up",
  keywords: [
    "average calculator",
    "mean median mode calculator",
    "standard deviation calculator",
    "weighted average calculator",
    "range calculator",
    "quartile calculator",
    "variance calculator",
    "find the average of numbers",
    "outlier calculator",
  ],
  intro:
    "This is a Free Forever average calculator that works out the mean, median and mode of any list of numbers, together with the range, quartiles, standard deviation, variance and a simple outlier check. Paste a column from a spreadsheet or type numbers separated by spaces or commas, and the answers appear straight away with the working written out underneath, so you can follow every step. A second tab handles a weighted average, where some values count for more than others. Everything runs online in your browser with no sign-up, and the numbers you type are never sent anywhere.",
  howTo: [
    "Choose the Mean, median, mode tab for a plain list, or Weighted average if each number has its own weight.",
    "Type or paste your numbers into the box. Separate them with spaces, commas, semicolons or new lines, and use a dot for decimals.",
    "Read the three large tiles for the mean, median and mode, then scroll down for the range, quartiles and standard deviation.",
    "Change the decimal places or the quartile method if you need to match a textbook or a spreadsheet.",
    "Open the working to see each step, then copy one result, copy everything, download a CSV file, or copy a link to the same numbers.",
  ],
  sections: [
    {
      heading: "What you get from one list of numbers",
      paragraphs: [
        "Most people arrive wanting one figure, usually the mean. A list of numbers can say much more, so the page shows the whole picture at once: how many numbers there are, their sum, the mean, the median, the mode, the smallest and largest values and the range between them.",
        "Below those come the lower and upper quartiles, the interquartile range, two kinds of standard deviation and variance, and a short list of values that sit unusually far from the rest. Each row has its own Copy button, and a working section explains how every figure was reached.",
      ],
    },
    {
      heading: "Mean, median or mode: which one fits",
      paragraphs: [
        "The mean adds everything up and divides by the count. It uses every value, which is useful, but one very large or very small number can drag it away from what feels typical.",
        "The median is the middle value once the list is in order. It barely moves when one number is extreme, which is why it is often used for things like house prices or waiting times. The mode is the value that appears most often, and a list can have more than one mode or none at all. Seeing all three side by side shows quickly whether a list is evenly spread or lopsided.",
      ],
    },
    {
      heading: "Sample or population standard deviation",
      paragraphs: [
        "Standard deviation describes how spread out the numbers are. The population version divides by the count and fits a list that contains everyone or everything you care about. The sample version divides by one less than the count and fits a list that is only a sample taken from a larger group.",
        "This page shows both so you can pick the one your course, report or spreadsheet formula expects. If you are unsure, the sample figure is the usual choice for survey or experiment data.",
      ],
    },
    {
      heading: "How a weighted average works",
      paragraphs: [
        "In a weighted average each value is multiplied by its weight, those products are added, and the total is divided by the sum of the weights. A value with a bigger weight pulls the answer toward itself.",
        "Weights can be plain numbers or end with a percent sign, and they do not have to add up to 100. The page also shows the plain average with the weights ignored, so you can see how much the weighting changes the answer.",
      ],
    },
    {
      heading: "Honest notes about limits and privacy",
      paragraphs: [
        "The calculator handles up to 5,000 numbers at a time and tells you when anything was left out. A comma separates numbers, so a value such as 1,234 is read as two numbers; write 1234 instead. Quartiles can be calculated in more than one accepted way, which is why there is a choice of method.",
        "Your numbers stay in the browser tab. They are not uploaded and not saved between visits; only your option choices are remembered. This is a checking aid for everyday work, not a substitute for statistical software.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is the average the same as the mean?",
      a: "In everyday use, yes: add the numbers and divide by how many there are. Strictly, the median and the mode are also kinds of average, which is why all three are shown together.",
    },
    {
      q: "What happens if two numbers appear equally often?",
      a: "Then the list has more than one mode and all of them are shown, separated by commas. If every number appears only once, the page says there is no mode.",
    },
    {
      q: "Why does my spreadsheet show a different quartile?",
      a: "There is more than one accepted way to work out quartiles. Switch between Median of halves and Excel style to see both results, then use the one that matches your source.",
    },
    {
      q: "Which standard deviation should I use?",
      a: "Use the sample figure when your numbers are a sample from a bigger group, and the population figure when your list is the whole group. Both are listed so you can choose.",
    },
    {
      q: "How does the outlier check decide?",
      a: "It flags values more than 1.5 times the interquartile range below the lower quartile or above the upper quartile. It is a common rule of thumb and needs at least four numbers. A flagged value is worth a second look, not proof of a mistake.",
    },
    {
      q: "Can I paste numbers that have thousands separators?",
      a: "Not directly. A comma is treated as a separator between numbers, so 1,234 becomes 1 and 234. Remove the separators first and use a dot for decimals.",
    },
    {
      q: "Do the weights have to add up to 100?",
      a: "No. The calculation divides by the total of the weights, so any non-negative weights work, as long as they do not all equal zero. A weight may end with a percent sign.",
    },
    {
      q: "Are my numbers stored or sent anywhere?",
      a: "No. The work happens in your browser and your numbers are not saved between visits. A link made with Copy link carries the numbers in plain text, so share it only when that is fine.",
    },
    {
      q: "How many numbers can I enter?",
      a: "Up to 5,000 numbers and 100,000 characters at once. If you go over, the extra entries are left out and a message tells you so.",
    },
  ],
  features: [
    "Mean, median and mode in three large tiles",
    "Range, smallest and largest values",
    "Lower and upper quartiles with two methods",
    "Sample and population standard deviation and variance",
    "Simple outlier check",
    "Weighted average with a plain-average comparison",
    "Step-by-step working for every result",
    "Copy one row, copy all, download CSV or copy a link",
    "No sign-up, no upload, free forever",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "scientific-calculator",
    "fraction-calculator",
    "chart-maker",
    "gpa-calculator",
    "compound-interest-calculator",
  ],
  datePublished: "2026-12-26",
  dateModified: "2026-12-26",
};

export default averageCalculatorTool;
