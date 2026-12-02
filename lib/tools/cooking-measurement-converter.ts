export const cookingMeasurementConverterTool = {
  slug: "cooking-measurement-converter",
  name: "Cooking Measurement Converter",
  h1: "Cooking Measurement Converter: Cups to Grams, Oven Temperature and Recipe Units",
  tagline: "Convert cups, grams, ounces, ml and oven settings in seconds. Private and free.",
  metaTitle: "Cooking Converter - Cups to Grams, Oven Temp & Gas Mark",
  metaDescription:
    "Free cooking measurement converter: cups to grams for 32 ingredients, whole recipes, oven temperature, fan oven and gas mark. Runs in your browser.",
  category: "unit-converters",
  icon: "refresh",
  keywords: [
    "cups to grams converter",
    "cooking measurement converter",
    "recipe converter metric to US",
    "oven temperature converter",
    "gas mark to celsius",
    "fan oven temperature converter",
    "grams to cups flour",
    "how many grams in a cup of sugar",
    "tablespoons to grams butter",
    "convert recipe cups to grams",
  ],
  intro:
    "The Cooking Measurement Converter turns cups into grams, ounces into milliliters and Fahrenheit into Celsius without a search for every ingredient. Choose an ingredient, type an amount such as 1 1/2, and get the answer in kitchen fractions as well as decimals. Paste a whole recipe to convert every line at once, check an oven setting including fan oven and gas mark, or open a chart of 32 common ingredients. Everything runs in your browser.",
  howTo: [
    "Open the Converter tab, type an amount (decimals and fractions like 3/4 or 1 1/2 both work) and choose the ingredient.",
    "Pick the units you have and the units you want. Press Swap units to reverse them.",
    "For a full recipe, open the Recipe converter tab, paste the ingredient list and choose metric, US cups or ounces.",
    "For the oven, open the Oven temperature tab and enter degrees Celsius, degrees Fahrenheit or a gas mark.",
    "Copy the result, download the converted recipe, or open the Charts tab to copy a reference table.",
  ],
  sections: [
    {
      heading: "Why a cup is not a fixed weight",
      paragraphs: [
        "A cup measures space, a gram measures mass, and the two only line up for water. One US cup of water weighs about 237 grams, but one cup of all-purpose flour weighs about 125 grams, a cup of granulated sugar about 200 grams, and a cup of butter about 227 grams. That is why recipes written in cups cannot be converted with a single number, and why this converter asks for the ingredient.",
        "Bakers prefer grams because the same weight gives the same result every time. A cup of flour can vary by 20 percent or more depending on whether it was spooned or scooped. If a recipe fails when you use cups, switching to weight is often the fix.",
      ],
    },
    {
      heading: "Convert a whole recipe at once",
      paragraphs: [
        "Paste lines such as 2 1/4 cups all-purpose flour or 1/2 cup butter and the recipe converter reads the amount, the unit and the ingredient name. It then rewrites each line in grams and milliliters, in US cups and spoons, or in ounces and pounds. Lines it cannot read, like 2 large eggs, stay exactly as written, and a short list shows anything that needs a second look.",
        "The converter understands common spellings such as tbsp, tablespoons, tsp, lb, oz, fl oz and unicode fractions like a half or three quarters, and it keeps your bullet points.",
      ],
    },
    {
      heading: "Oven temperatures, fan ovens and gas marks",
      paragraphs: [
        "Recipes from the US use Fahrenheit, most of Europe uses Celsius, and many British recipes use gas marks. The oven tab converts between all three. For example, 180 degrees Celsius is 350 degrees Fahrenheit and gas mark 4, while 200 degrees Celsius is 400 degrees Fahrenheit and gas mark 6.",
        "Because exact conversions give odd numbers such as 356 degrees, the tool also shows the setting you would actually dial in. It also shows a fan oven value, which is normally about 20 degrees Celsius or 25 degrees Fahrenheit lower because the moving air cooks faster.",
      ],
    },
    {
      heading: "US, metric and UK measures are different",
      paragraphs: [
        "A US cup is 236.6 ml, a metric cup is 250 ml, and a UK pint is 568 ml while a US pint is only 473 ml. A US tablespoon is 14.8 ml and a metric tablespoon is 15 ml. The unit lists include all of these so you can match the country your recipe came from. Pick the one that matches the recipe, because the gap can be large when quantities are multiplied.",
      ],
    },
    {
      heading: "Charts you can keep",
      paragraphs: [
        "The Charts tab lists 32 ingredients with the weight of one cup, one tablespoon and one teaspoon, and a quick reference table for any single ingredient from a quarter cup up to a teaspoon. Copy a table straight into a spreadsheet or download it as a CSV file to print and stick on the fridge.",
      ],
    },
    {
      heading: "Honest limits",
      paragraphs: [
        "Ingredient weights are typical averages, not lab measurements. Brands, humidity, how you pack brown sugar and how you scoop flour all change the real weight. The tool does not include the 20 ml Australian tablespoon, or count-based items such as eggs or garlic cloves. Oven values are guides, and real ovens often run hotter or cooler than their dial. Recipe text is limited to 20,000 characters and 300 lines.",
      ],
    },
  ],
  faqs: [
    {
      q: "How many grams are in a cup of flour?",
      a: "About 125 grams for all-purpose flour when it is spooned into the cup and levelled. Scooping directly from the bag packs more flour and can reach 140 grams or more. Bread flour is about 127 grams and whole wheat about 120.",
    },
    {
      q: "Can I convert a whole recipe, not just one ingredient?",
      a: "Yes. Open the Recipe converter tab, paste the ingredient lines, and choose metric, US or ounces. Each line with a recognised amount and unit is rewritten, and unknown lines are left unchanged.",
    },
    {
      q: "What is the difference between a US cup and a metric cup?",
      a: "A US cup holds 236.6 ml and a metric cup holds 250 ml. For small amounts the difference is invisible, but in a recipe that uses four cups it adds up to nearly 55 ml.",
    },
    {
      q: "How do I convert a gas mark to Celsius?",
      a: "Use the Oven temperature tab and pick the gas mark. Gas mark 4 is 180 degrees Celsius or 350 degrees Fahrenheit, gas mark 6 is 200 degrees Celsius, and gas mark 7 is 220. The chart below the calculator lists every mark.",
    },
    {
      q: "Should I lower the temperature for a fan oven?",
      a: "Usually yes. Most guides suggest about 20 degrees Celsius (or 25 degrees Fahrenheit) lower than the recipe says for a conventional oven. The tool shows this value, but check your oven manual because models differ.",
    },
    {
      q: "Is anything uploaded or stored?",
      a: "No. All conversions run in your browser. Only your unit and ingredient choices are remembered on your device. Your recipe text is not saved.",
    },
  ],
  features: [
    "Cups, tablespoons, teaspoons, ml, liters, pints, quarts, gallons, grams, kilograms, ounces and pounds",
    "32 ingredients with typical weights per cup",
    "Fractions in and out: 1/2, 1 1/2 and unicode fractions",
    "Whole recipe converter: metric, US cups or ounces",
    "Oven temperature in Celsius, Fahrenheit, fan oven and gas mark",
    "Reference tables for every ingredient and a one-cup chart",
    "US, metric and UK cup, spoon and pint sizes",
    "Copy result, copy sentence, copy all units, download recipe .txt, CSV charts and Share where supported",
    "100% in your browser, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: ["unit-converter", "percentage-calculator", "pomodoro-timer"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default cookingMeasurementConverterTool;
