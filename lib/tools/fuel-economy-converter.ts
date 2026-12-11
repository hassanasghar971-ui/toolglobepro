export const fuelEconomyConverterTool = {
  slug: "fuel-economy-converter",
  name: "Fuel Economy Converter",
  h1: "Fuel Economy Converter: MPG, km/L, L/100 km and Trip Cost",
  tagline: "Switch between mpg, km/L and L/100 km, then see what a trip, a tank or a second car will cost.",
  metaTitle: "Free MPG to L/100km Converter, No Sign-Up",
  metaDescription:
    "Free online fuel economy converter. Change mpg, km/L and L/100 km, then work out trip cost and range. No sign-up, nothing uploaded.",
  category: "unit-converters",
  icon: "zap",
  keywords: [
    "mpg to l/100km",
    "km/l to mpg converter",
    "fuel economy converter",
    "fuel cost calculator",
    "trip cost calculator",
    "mpg uk to us",
    "electric car cost per mile",
    "how far can I drive on a tank",
  ],
  intro:
    "This free online fuel economy converter turns mpg into L/100 km and back in a second. It also understands km/L, miles per litre, US and UK gallons, and the common electric-car units such as kWh/100 km and miles per kWh. Once you have your figure, switch tabs to work out what a trip will cost, how far a full tank will take you, or how much a second car would save you every year. It is free forever, needs no sign-up, and every number is worked out inside your browser, so nothing you type is uploaded.",
  howTo: [
    "Choose Petrol, diesel or gas, or Electric, at the top of the tool.",
    "On Convert, type your figure, pick the unit you have and the unit you want. The answer and the same figure in every other unit appear at once.",
    "Open Trip cost, enter the distance, your car's fuel economy and the price. Tick Round trip or pick how many people share the cost if you need to.",
    "Use Range to see how far a full tank or battery should go, and Compare cars to see how much a more efficient car saves in a year.",
    "Tap Copy result, Download .txt or Share to take the answer with you.",
  ],
  sections: [
    {
      heading: "Why fuel economy numbers look so different around the world",
      paragraphs: [
        "The United States quotes miles per US gallon. The United Kingdom quotes miles per imperial gallon, and an imperial gallon is about 20 percent bigger, so the very same car shows a bigger number in the UK. Most of Europe and Australia use litres per 100 km, and many countries in Asia use kilometres per litre. A car that does 30 mpg in the US is 36 mpg in the UK, 7.84 L/100 km and 12.75 km/L.",
        "There is one more trap. Miles per gallon and km/L measure distance per fuel, so a higher number is better. L/100 km measures fuel per distance, so a lower number is better. That is why you cannot simply multiply one into the other. The tool divides instead: for US mpg, 235.215 divided by the mpg gives L/100 km, and for UK mpg the number is 282.481.",
      ],
    },
    {
      heading: "Four small calculators on one page",
      paragraphs: [
        "Convert shows your figure in every unit at once, plus a table of common values. Trip cost turns a distance, your fuel economy and a fuel price into the amount of fuel needed, the total cost, the cost per person and the cost per km or mile. Compare cars shows what two cars would cost over a year of driving. Range tells you how far a full tank or battery should take you.",
        "Electric cars work the same way. Switch to Electric and use kWh/100 km, km/kWh, miles/kWh, Wh/km or Wh/mile, with an electricity price per kWh.",
      ],
    },
    {
      heading: "What this page does not do",
      paragraphs: [
        "It does not look up fuel prices or exchange rates, because you type the price yourself. It does not measure your real consumption either. For that, fill the tank, reset the trip meter, drive as usual, refill, and divide the distance by the fuel you added. Tolls, parking and servicing are not included, and every result is an estimate.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I convert mpg to L/100 km?",
      a: "Divide 235.215 by your US mpg, or 282.481 by your UK mpg. For example, 30 mpg (US) is about 7.84 L/100 km. The tool does this for you and also shows km/L, miles per litre and gallons per 100 miles.",
    },
    {
      q: "Why are US and UK mpg different?",
      a: "The gallons are different sizes. A US gallon is 3.785 litres and a UK gallon is 4.546 litres, so the same car gets a bigger mpg number in UK gallons. 30 US mpg is about 36 UK mpg.",
    },
    {
      q: "Is a higher or lower number better?",
      a: "For mpg, km/L and miles per kWh, higher is better. For L/100 km, kWh/100 km, Wh/km and gallons per 100 miles, lower is better. The result card tells you which way it goes for the unit you picked.",
    },
    {
      q: "How is the trip cost worked out?",
      a: "The tool multiplies the distance by your fuel economy to get the fuel needed, then multiplies that by the price you enter. Round trip doubles the distance, and you can split the total between up to 100 people. Tolls and parking are not included.",
    },
    {
      q: "Does it work for electric cars?",
      a: "Yes. Choose Electric to use kWh/100 km, km/kWh, miles/kWh, Wh/km and Wh/mile, with a price per kWh. Home and public charging usually cost different amounts, and charging losses are only counted if your figure already includes them.",
    },
    {
      q: "How far can I go on a full tank?",
      a: "Open the Range tab, enter the tank size and your fuel economy. It gives the distance in km and miles. Real range drops with speed, heavy loads, hills, cold weather and traffic, so keep a reserve.",
    },
    {
      q: "Why is my real fuel economy worse than the official number?",
      a: "Official figures come from lab tests with gentle, steady driving. Real roads add traffic, hills, air conditioning and higher speeds. To find your own number, fill up, reset the trip meter, drive, refill, and divide the distance by the litres added.",
    },
    {
      q: "Is anything uploaded or saved?",
      a: "Nothing is uploaded; everything is calculated in your browser. Your tab, units and currency symbol are remembered on this device, but the numbers you type are not. There are no live fuel prices, so you type the price yourself in any currency.",
    },
  ],
  features: [
    "mpg (US), mpg (UK), km/L, L/100 km, miles per litre and gallons per 100 miles",
    "Electric units: kWh/100 km, km/kWh, miles/kWh, Wh/km, Wh/mile and kWh/100 mi",
    "Your figure shown in every unit at once, with a table of common values",
    "Trip cost with round trip and cost sharing for up to 100 people",
    "Cost per km and per mile",
    "Compare two cars over a year of driving",
    "Range on a full tank or battery",
    "Free forever, no sign-up, nothing uploaded, understands Urdu and Arabic digits",
  ],
  schemaType: "WebApplication",
  related: [
    "unit-converter",
    "percentage-calculator",
    "compound-interest-calculator",
    "emi-calculator",
    "cooking-measurement-converter",
  ],
  datePublished: "2026-12-16",
  dateModified: "2026-12-16",
};

export default fuelEconomyConverterTool;
