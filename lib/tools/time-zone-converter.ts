export const timeZoneConverterTool = {
  slug: "time-zone-converter",
  name: "Time Zone Converter",
  h1: "Free Time Zone Converter and Meeting Planner Online",
  tagline:
    "See one time in up to 12 cities, spot who is awake, and pick a meeting hour that works for everyone.",
  metaTitle: "Free Time Zone Converter Online, No Sign-Up",
  metaDescription:
    "Convert any time between cities and find the best meeting hour. Free online time zone converter, no sign-up, with .ics calendar file. Runs in your browser.",
  category: "time-date-tools",
  icon: "clock",
  keywords: [
    "time zone converter",
    "time zone meeting planner",
    "pst to pkt converter",
    "est to gmt converter",
    "world time converter",
    "convert time between cities",
    "best time to meet across time zones",
    "free online time zone converter",
    "time difference calculator",
    "add meeting to calendar ics",
  ],
  intro:
    "Pick a time in your own city and see it in New York, London, Karachi, Tokyo or anywhere else you add, side by side. Colour bars show who is at work and who is asleep, and one tap finds the best hour for everyone. It is free forever, needs no sign-up, and runs in your browser, so your cities and meeting details stay on your phone.",
  howTo: [
    "Your own time zone is picked up automatically. Choose the date and time you have in mind, or tap Now.",
    "Add the cities you need. Search by name, or tap a quick list such as Pakistan, UK, USA.",
    "Read each card: it shows the local time, the date, whether it is the same day, and the hour difference from your base city.",
    "Check the colour bars. Green is work hours, yellow is early or late, grey is night.",
    "Tap Find best time, or tap one of the suggested hours, to move your time to a slot that suits most people.",
    "Tap Copy on a city, Copy all cities, Share, or Download .ics to add the meeting to your calendar.",
  ],
  features: [
    "Compare up to 12 cities at once",
    "Live clock, or any date and time you choose",
    "Daylight saving handled for the date you pick",
    "Colour bars for work hours, early or late, and night",
    "Find best time button for meetings across regions",
    "Copy one city or all cities in one tap",
    "Download an .ics calendar file with the correct UTC time",
    "Quick lists for Pakistan, UK and USA, Gulf, Europe and more",
    "Free forever, no sign-up, runs in your browser",
  ],
  sections: [
    {
      heading: "Converting a time between two cities",
      paragraphs: [
        "The quickest way to answer a question like what is 3 PM Pakistan time in New York is to put your own city as the base, set the time, and add the other city. Both clocks appear next to each other, along with the date, so you can see straight away when the answer falls on the next or previous day.",
        "The tool starts from your device's own time zone, so there is nothing to select first. If you are planning for someone else, tap Make base on their city and every other card recalculates around it.",
      ],
    },
    {
      heading: "Why the gap between two cities changes",
      paragraphs: [
        "Many countries move their clocks for daylight saving, but not on the same dates. The United States and Europe switch on different weekends, so the gap between New York and London shrinks by an hour for a few weeks in spring and again in autumn. Countries such as Pakistan, India and Japan do not change their clocks at all.",
        "Because the tool works from the exact date you pick, it uses the rule that applies on that day. If you plan a call weeks ahead, set the real date instead of relying on the usual gap.",
      ],
    },
    {
      heading: "Finding a meeting time across regions",
      paragraphs: [
        "A call between California, London and Karachi rarely has a perfect hour. The planner row shows all 24 hours of the day for every city, so you can see where the green work-hour blocks overlap and where they do not.",
        "Find best time scores each hour by how many people are in their workday, and moves your chosen time to the best one. When nobody lines up, it picks the hour with the fewest people outside their normal day, and you can tap any suggested hour to try it.",
      ],
    },
    {
      heading: "Sharing the result",
      paragraphs: [
        "Copy all cities gives you a short list with the weekday, date, time and UTC offset for each place, ready to paste into WhatsApp, Slack or email. The Download .ics button creates a calendar event that stores the exact moment in UTC, so Google Calendar, Apple Calendar and Outlook show it correctly for each person.",
        "Your city list and your 12 or 24-hour choice are remembered on your own device. Meeting names and times are never saved or sent anywhere.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I convert PKT to EST, or any time zone to another?",
      a: "Make your own city the base, set the date and time, then add the other city. Its card shows the converted time and date right away, including whether it falls on the next or previous day.",
    },
    {
      q: "Does it handle daylight saving time?",
      a: "Yes. It uses the date you pick, so it applies the clock rules for that day. Check the date carefully when you plan a call in spring or autumn, because the gap between some cities changes then.",
    },
    {
      q: "How do I find a good meeting time for people in different countries?",
      a: "Add every city, then tap Find best time. It moves your chosen time to the hour when the most people are in their 9 AM to 6 PM workday. The suggested hours underneath can be tapped to try other options.",
    },
    {
      q: "Can I add the meeting to my calendar?",
      a: "Yes. Type a meeting name, choose the length, and tap Download .ics. Open the file and your calendar app will add the event at the correct moment for your own time zone.",
    },
    {
      q: "Is this time zone converter free, and do I need to sign up?",
      a: "It is free forever, with no account, no sign-up and no limit on use. Everything runs in your browser, so your cities and meeting details are not uploaded.",
    },
    {
      q: "How many cities can I compare?",
      a: "Up to 12 at once. The list offers about 70 well-known cities plus UTC. If your town is missing, add a city that shares the same time zone and daylight saving rules.",
    },
    {
      q: "Why does my time look an hour off on some dates?",
      a: "A daylight saving change is probably happening in one of the cities around that date. If you pick a time that the clocks skip, the tool shows the nearest valid time.",
    },
    {
      q: "Can I use 24-hour time?",
      a: "Yes. Switch between 12-hour and 24-hour with the buttons under the date and time. The choice is remembered on your device.",
    },
  ],
  schemaType: "WebApplication",
  related: [
    "timestamp-converter",
    "age-calculator",
    "pomodoro-timer",
  ],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default timeZoneConverterTool;
