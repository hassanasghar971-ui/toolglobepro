export const FUEL_TEXT = {
  title: "Fuel Economy Converter",
  introTitle: "Convert fuel economy, then see what a drive costs",
  introBody:
    "Pick petrol or electric, type your numbers and the answer appears straight away. Four small calculators share this page: Convert, Trip cost, Compare cars and Range. A working example is already filled in, so you can see how it behaves before typing anything.",
  familyTitle: "What do you drive?",
  familyNote: "Switching this resets the units and puts in a fresh example.",
  families: [
    { id: "fuel", label: "Petrol, diesel or gas" },
    { id: "electric", label: "Electric" },
  ],
  tabs: [
    { id: "convert", label: "Convert" },
    { id: "trip", label: "Trip cost" },
    { id: "compare", label: "Compare cars" },
    { id: "range", label: "Range" },
  ],
  distanceOptions: [
    { id: "km", label: "Kilometres" },
    { id: "mi", label: "Miles" },
  ],
  btnExample: "Load example",
  btnPaste: "Paste number",
  btnClear: "Clear fields",
  btnSwap: "Swap units",
  btnCopy: "Copy result",
  btnDownload: "Download .txt",
  btnShare: "Share",
  btnReset: "Reset all",
  btnResetArmed: "Tap again to reset",

  lblValue: "Fuel economy value",
  lblFrom: "From unit",
  lblTo: "To unit",
  resultLabel: "Result",
  allUnitsTitle: "The same figure in every unit",
  sampleTitle: (from: string, to: string): string => "Common values: " + from + " to " + to,
  directionNote: (inverse: boolean): string =>
    inverse
      ? "For this unit, a higher number means a more efficient car."
      : "For this unit, a lower number means a more efficient car.",

  lblDistance: "Trip distance",
  lblDistanceUnit: "Distance unit",
  lblConsumption: "Your car's fuel economy",
  lblConsumptionUnit: "Unit of that figure",
  lblPrice: "Price",
  hintPrice: "Optional. Leave it empty to see only how much fuel or energy is needed.",
  lblPriceUnit: "Price is",
  lblCurrency: "Currency symbol (optional)",
  lblPeople: "Sharing the cost between",
  roundTrip: "Round trip (distance counted twice)",
  perUnit: (label: string): string => "per " + label,
  lblTotalDistance: "Distance counted",
  lblFuelNeeded: "Fuel needed",
  lblEnergyNeeded: "Energy needed",
  lblTotalCost: "Total cost",
  lblPerPerson: "Each person pays",
  lblPerKm: "Cost per km",
  lblPerMile: "Cost per mile",
  noPriceNote: "Add a price to see the cost. The amount needed is shown above.",

  lblYearly: "Distance you drive in a year",
  lblCarA: "Car A (your car)",
  lblCarB: "Car B",
  lblConsumptionB: "Car B's fuel economy",
  lblAmountYear: "Fuel or energy per year",
  lblCostYear: "Cost per year",
  lblPer100: "Cost per 100 km",
  lblFiveYears: "Saving over 5 years",
  verdictSame: "Both cars use about the same.",
  verdictCost: (who: string, saving: string, pct: string): string =>
    who + " costs " + saving + " less per year, which is " + pct + "% less fuel or energy.",
  verdictFuel: (who: string, pct: string): string => who + " uses " + pct + "% less fuel or energy.",

  lblTank: "Tank or battery size",
  lblTankUnit: "Unit of the tank",
  lblRangeKm: "Range in kilometres",
  lblRangeMiles: "Range in miles",
  rangeNote:
    "A rough guide for steady driving. Real range falls with speed, load, hills, cold weather and traffic, so keep a reserve.",

  limitsTitle: "What this calculator can do, and its limits",
  limits: [
    "It calculates; it does not measure. For your true figure, fill the tank, reset the trip meter, drive, refill, then divide the distance by the fuel added.",
    "Results are estimates. Real fuel use changes with speed, load, weather, traffic and tyre pressure.",
    "A US gallon is 3.785 litres and a UK (imperial) gallon is 4.546 litres, so choose the right mpg.",
    "Miles are converted at 1.609344 km.",
    "Fuel and electricity prices are typed by you. The page never looks up prices or exchange rates.",
    "Tolls, parking, servicing and tyre wear are not included.",
    "Electric figures use the energy you enter. Charging losses count only if your figure already includes them.",
    "Numbers go up to 1,000,000 and the cost can be shared between up to 100 people.",
    "Your choices (tab, units, currency) are saved in this browser. The numbers you type are not.",
    "Labels are English for now. Urdu and Arabic digits are understood.",
  ],

  errorText: (code: string): string => {
    if (code === "value") return "Enter a fuel economy value above 0.";
    if (code === "distance") return "Enter a trip distance above 0.";
    if (code === "consumption") return "Enter your car's fuel economy as a number above 0.";
    if (code === "consumptionB") return "Enter Car B's fuel economy as a number above 0.";
    if (code === "price") return "The price must be a number, 0 or more. Leave it empty if you do not need the cost.";
    if (code === "people") return "People must be a whole number from 1 to 100.";
    if (code === "tank") return "Enter the tank or battery size as a number above 0.";
    if (code === "yearly") return "Enter the distance you drive in a year, above 0.";
    return "Check the numbers and try again.";
  },

  sumTitle: "Fuel economy results (ToolGlobe Pro)",
  sumConsumption: "Fuel economy",
  noticeExample: "Example loaded.",
  noticeCleared: "Fields cleared.",
  copied: "Copied to the clipboard.",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  nothingToCopy: "Enter valid numbers first, then there is a result to copy.",
  downloaded: "Saved as fuel-economy-results.txt.",
  resetDone: "Everything is back to the starting values.",
  resetArm: "Tap Reset all again to clear your choices and numbers.",
  pasted: (n: string): string => "Pasted " + n + ".",
  noNumber: "No number was found in the clipboard.",
  pasteFailed: "The browser did not allow reading the clipboard. Paste into the box by hand.",
};
