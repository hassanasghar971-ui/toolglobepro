export const webcamMicrophoneTestTool = {
  slug: "webcam-microphone-test",
  name: "Webcam & Microphone Test",
  h1: "Webcam and Microphone Test: Check Your Camera, Mic and More",
  tagline: "Test your camera, microphone, speakers, screen and keyboard before an important call.",
  metaTitle: "Free Webcam & Mic Test Online, No Sign-Up",
  metaDescription:
    "Free online webcam and microphone test: check your camera, mic, speakers, screen and keyboard. No sign-up, nothing is uploaded. Works in your browser.",
  category: "web-utility-tools",
  icon: "eye",
  keywords: [
    "webcam test",
    "microphone test",
    "mic test online",
    "camera test",
    "speaker test",
    "keyboard test",
    "dead pixel test",
    "multi touch test",
  ],
  intro:
    "Free Forever, no sign-up and no download. Open the page, press Start and see in a few seconds whether your camera, microphone, speakers, screen and keyboard work. Everything runs in your browser, so your picture, your voice and your key presses are never uploaded.",
  howTo: [
    "Pick a test with the tabs: Webcam, Microphone, Speakers, Screen and touch or Keyboard.",
    "Press the Start button and allow access when your browser asks for the camera or microphone.",
    "Watch the live result: the camera picture and light readout, the microphone level bar, the left and right speaker tones, or the keys lighting up.",
    "Use the extra buttons when you need them: take a camera snapshot, record and play back a short mic clip, or run the full-screen colour test.",
    "Press Copy report or Download report to keep the result, then Stop so the camera and microphone switch off.",
  ],
  sections: [
    {
      heading: "Why test your devices before a call",
      paragraphs: [
        "Most call problems are small: the wrong microphone is selected, the browser has the camera blocked, or the room is too dark. Finding that out two minutes before a meeting is stressful, so a quick check first saves you.",
        "This page puts the usual checks in one place. You do not need an account, and you can run each test as often as you like.",
      ],
    },
    {
      heading: "What each test checks",
      paragraphs: [
        "The webcam test shows a live picture, the picture size your camera really delivers, the speed in frames per second and a simple light check. You can switch between the front and back camera, mirror the picture and save a snapshot.",
        "The microphone test shows a live level bar, a peak marker and a waveform. You can record a short clip and play it back to hear exactly what other people would hear. The speaker test plays a tone on the left, the right or both sides, plus a pitch sweep from 20 Hz to 20 kHz.",
        "The screen test fills the display with solid colours so stuck pixels stand out, shows your screen size and estimates the refresh rate, and has a touch pad that counts fingers. The keyboard test lights up each key you press on a standard 104-key layout.",
      ],
    },
    {
      heading: "If the camera or microphone does not work",
      paragraphs: [
        "If the page says access is blocked, tap the lock icon next to the address, open Site settings and allow the camera or microphone for this site. If it says the device is in use, close other apps or tabs that might be using it, such as a video call app.",
        "If the level bar stays flat while you talk, check the mute switch on a headset, pick another microphone in the list and make sure the system volume for input is not at zero.",
      ],
    },
    {
      heading: "What this test cannot do",
      paragraphs: [
        "It shows what your browser receives, so it cannot repair hardware or change system settings. The refresh rate is an estimate. A phone's on-screen keyboard does not send real key presses, so the keyboard test needs a physical keyboard. Some keys are taken by the system before a web page can see them.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my camera or microphone recorded or uploaded?",
      a: "No. The picture and sound stay in your browser. The test clip is kept in memory only until you remove it or close the page, and nothing is sent to a server.",
    },
    {
      q: "Why does my browser ask for permission?",
      a: "Browsers always ask before a page can use a camera or microphone. Press Allow so the test can show a live picture or level. You can take the permission back at any time in Site settings.",
    },
    {
      q: "Why does it say my camera or microphone is blocked?",
      a: "You probably pressed Block once. Tap the lock icon next to the address, open Site settings, switch Camera or Microphone to Allow, and press Start again.",
    },
    {
      q: "What does 'could not be started' mean?",
      a: "Another app or tab is probably using the device, for example a video call app. Close it and try again. On some computers a privacy switch or a system setting can also block the camera.",
    },
    {
      q: "What do the microphone levels mean?",
      a: "Quiet means sound arrives but is weak, Good means normal speech, Loud means very strong sound and Too loud means the signal may be clipping. If you stay in the Good zone when you talk, other people will usually hear you clearly.",
    },
    {
      q: "How does the dead pixel test work?",
      a: "The screen fills with one solid colour at a time. A pixel that stays black on a white screen or keeps a different colour than its neighbours is stuck or dead. The test only shows the problem. It cannot fix a pixel.",
    },
    {
      q: "Can I test my phone's keyboard?",
      a: "Not the on-screen keyboard, because it does not send real key presses to web pages. Connect a USB or Bluetooth keyboard to test its keys.",
    },
    {
      q: "Does it work on iPhone and Mac?",
      a: "The camera, microphone, speaker and keyboard tests work in current Safari. Full-screen mode and some audio features are more limited on iPhone and iPad, so the colour test may keep the address bar visible.",
    },
  ],
  features: [
    "Live camera preview with front or back camera, mirror and quality options",
    "Picture size, frames per second and light check",
    "Camera snapshot saved as a PNG",
    "Microphone level bar, peak marker and waveform",
    "Record a short clip, play it back and download it",
    "Left, right and both-side speaker tones plus a pitch sweep",
    "Full-screen colour test for stuck pixels and screen details",
    "Multi-touch pad that counts your fingers",
    "Keyboard test on a 104-key layout with a copyable report",
  ],
  schemaType: "WebApplication",
  related: [
    "browser-info",
    "screen-webcam-recorder",
    "typing-speed-test",
    "online-teleprompter",
    "color-contrast-checker",
    "ip-lookup",
  ],
  datePublished: "2026-12-17",
  dateModified: "2026-12-17",
};

export default webcamMicrophoneTestTool;
