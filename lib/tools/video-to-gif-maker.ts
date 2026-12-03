export const videoToGifMakerTool = {
  slug: "video-to-gif-maker",
  name: "Video to GIF Maker",
  h1: "Free Video to GIF Maker: No Watermark, No Sign-Up",
  tagline:
    "Turn a video clip into a GIF right in your browser. Trim it, resize it, add a caption and save it, with no watermark.",
  metaTitle: "Free Online Video to GIF Maker, No Watermark",
  metaDescription:
    "Free online video to GIF maker, no sign-up and no watermark. Trim, resize, add a caption and save a GIF. Runs in your browser, your video is not uploaded.",
  category: "converters",
  icon: "refresh",
  keywords: [
    "video to gif",
    "video to gif no watermark",
    "mp4 to gif",
    "make a gif from a video",
    "video to gif with caption",
    "mov to gif",
    "webm to gif",
    "boomerang gif maker",
    "reverse gif maker",
  ],
  intro:
    "Free forever, with no sign-up and no watermark. Pick a video, choose the few seconds you want, and the GIF is made right here in your browser. You can trim to the exact frame, pick a size and speed, crop to a square or a tall shape, add a caption, loop it forever or play it once, and even play it backwards or as a boomerang. Your video is never uploaded, so private clips stay private.",
  howTo: [
    "Tap Open video, or drop a file onto the page. MP4, WebM and MOV work in most browsers.",
    "Scrub the video and use Set start here and Set end here to mark the part you want. Preview loop shows it playing on repeat.",
    "Pick a preset (Chat, Balanced, High quality or Maximum), or adjust width, frames per second, speed, crop and colours yourself.",
    "Add a caption if you like, and choose Reverse or Boomerang for a different feel.",
    "Check the rough file size, then press Make GIF. Cancel stops it at any moment.",
    "Download the GIF, share it where your browser allows, or press Make GIF again with other settings.",
  ],
  features: [
    "No watermark, no sign-up, no daily limit",
    "Trim to the exact moment with set-start and set-end buttons",
    "Width up to 1280 px and up to 30 frames per second",
    "Speed from 0.25x to 4x, plus Reverse and Boomerang",
    "Caption with position, size and colour",
    "Crop to square, 16:9, 9:16, 4:3 or 4:5",
    "Smaller-file mode that skips unchanged areas",
    "Runs in a background worker with progress and Cancel",
  ],
  sections: [
    {
      heading: "A GIF maker with no watermark and no account",
      paragraphs: [
        "A lot of GIF makers let you try the tool and then stamp their logo on the result, cap the length, or ask you to sign up before you can save. This one does none of that. There is no watermark, no account, no daily limit and nothing to install. You open the page, choose a video and download the GIF.",
        "It works because everything happens on your own device. The page reads your video, picks out the frames, and builds the GIF in your browser. Nothing is sent to a server, which also means it costs us nothing to run, and that is why we can keep it free for good.",
      ],
    },
    {
      heading: "Getting a good-looking GIF",
      paragraphs: [
        "GIFs are a very old format, and they get big fast. The best GIFs are short, so aim for two to six seconds. Start with the Balanced preset. If the file is too large to send in a chat, switch to Chat (small), or lower the width and the frames per second. A width of 480 pixels and 12 frames per second looks smooth enough for most clips.",
        "Colours matter too. A GIF can hold at most 256 colours per frame. Light dithering helps gradients such as skies and skin look smoother, while turning it off gives a smaller file. Smaller-file mode is on by default, and it skips the parts of the picture that did not change from one frame to the next.",
      ],
    },
    {
      heading: "Trim, speed, reverse and boomerang",
      paragraphs: [
        "Drag the start and end sliders, or scrub the video and press Set start here and Set end here to land on the exact frame. Preview loop plays your selection over and over so you can check it before you make anything.",
        "Speed changes how fast the action plays, from a slow-motion quarter speed to four times faster. Reverse plays the clip backwards. Boomerang plays it forwards and then back again, which is great for short, funny moments. Boomerang doubles the frame count, so it takes a little longer and makes a bigger file.",
      ],
    },
    {
      heading: "Limits worth knowing about",
      paragraphs: [
        "You can open videos up to 600 MB, but what really decides whether a video works is your browser. If a file will not play in the preview, the GIF maker cannot read it either. MP4 and WebM are the safest. The GIF itself can be up to 1280 pixels on its longest side and up to 900 frames.",
        "Making a GIF means jumping to each frame in turn, so long, large or high-frame-rate GIFs take a while, especially on a phone. GIFs have no sound. Very large GIFs can fail on devices with little memory, and the page tells you when your settings look too big.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this video to GIF maker really free?",
      a: "Yes. It is free forever, with no sign-up, no daily limit and no watermark on your GIF.",
    },
    {
      q: "Is my video uploaded anywhere?",
      a: "No. The video is read and turned into a GIF inside your browser. Nothing is sent to a server, stored or logged.",
    },
    {
      q: "Which video formats work?",
      a: "Anything your browser can play. MP4 (H.264) and WebM work almost everywhere. MOV files from an iPhone play in Safari and in most recent browsers, but some desktop browsers cannot play them.",
    },
    {
      q: "How do I make the GIF file smaller?",
      a: "Pick the Chat (small) preset, lower the width or the frames per second, use fewer colours, turn dithering off, keep Smaller file switched on, or choose a shorter part of the video.",
    },
    {
      q: "Why is my GIF bigger than the video?",
      a: "GIF is an old format that compresses far less well than MP4. A short GIF can easily be larger than the video it came from. A shorter clip and a smaller width help the most.",
    },
    {
      q: "Does the GIF have sound?",
      a: "No. GIF files cannot hold audio. If you need sound, keep the video as an MP4.",
    },
    {
      q: "Can I add text to my GIF?",
      a: "Yes. Type a caption, then choose the top, middle or bottom, a size and a colour. Use Save this frame (PNG) to check how it looks before you make the whole GIF.",
    },
    {
      q: "Why did it stop or fail on my phone?",
      a: "A GIF needs a lot of memory. Try a lower width, fewer frames per second or a shorter clip. Closing other tabs also helps. If you press Cancel, nothing is saved.",
    },
  ],
  schemaType: "WebApplication",
  maxFileMB: 600,
  related: ["svg-to-png-converter", "image-to-webp-converter", "image-compressor"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default videoToGifMakerTool;
