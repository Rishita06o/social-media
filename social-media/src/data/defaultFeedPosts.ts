import type { FeedPost } from "../types";

/** Curated demo feed: bump when the default catalog content changes. */
export const FEED_SEED_VERSION = 5;

const DEMO = "__pixora_demo__";

const u = (id, w = 900, h = 1100) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=85`;

/** Short sample clips (Google sample bucket; HTTPS). */
const V = {
  blazes:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  escapes:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
  fun: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
  joyrides:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
  meltdowns:
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
};

/**
 * 24 default posts with varied creators and short captions.
 * Most are photos (Unsplash); several include `video` + `image` poster.
 */
export const DEFAULT_FEED_POSTS: FeedPost[] = [
  {
    id: "seed-1",
    userName: "Pixora",
    email: `${DEMO}official`,
    text: "Welcome to Pixora — golden hour over the water. Share what moves you; tap ❤️ to spread the love.",
    image: u("photo-1506905925346-21bda4d32df4"),
    likes: [],
    comments: [
      {
        id: "seed-c1",
        userName: "sam",
        authorKey: `${DEMO}sam`,
        text: "This vibe is everything.",
        replies: [
          {
            id: "seed-r1",
            userName: "Pixora",
            authorKey: `${DEMO}official`,
            text: "Thanks for being here!",
          },
        ],
      },
    ],
  },
  {
    id: "seed-2",
    userName: "AuroraLens",
    email: `${DEMO}aurora`,
    text: "Chasing light in the fjords — cold air, warm tones, endless blue.",
    image: u("photo-1469474968028-56623f02e42e"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-3",
    userName: "CoastlineCo",
    email: `${DEMO}coast`,
    text: "Salt in the air, foam on the sand. Your feed deserves a little ocean.",
    image: u("photo-1507525428034-b723cf961d3e"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-4",
    userName: "NeonNights",
    email: `${DEMO}neon`,
    text: "City after dark — neon, reflections, and energy in motion. ▶ Turn sound on.",
    image: u("photo-1519501025264-65ba15a81390"),
    video: V.blazes,
    likes: [],
    comments: [],
  },
  {
    id: "seed-5",
    userName: "StudioBrew",
    email: `${DEMO}brew`,
    text: "Morning ritual: steam, crema, and the first quiet moment of the day.",
    image: u("photo-1495474472287-4d71bcdd2085"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-6",
    userName: "WildBloom",
    email: `${DEMO}bloom`,
    text: "Macro dreams — petals, pollen, and patience in one frame.",
    image: u("photo-1490750967868-88aa4486c946"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-7",
    userName: "UrbanFrames",
    email: `${DEMO}urban`,
    text: "Geometry in glass and steel — find symmetry where the city breathes.",
    image: u("photo-1480714378408-67cf0d13bc1b"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-8",
    userName: "ForestEcho",
    email: `${DEMO}forest`,
    text: "Forest air in motion — a quiet clip from the trail. Headphones recommended.",
    image: u("photo-1441974231531-c6227db76b6e"),
    video: V.escapes,
    likes: [],
    comments: [],
  },
  {
    id: "seed-9",
    userName: "DesertDrift",
    email: `${DEMO}desert`,
    text: "Dunes like waves frozen in gold — minimal, endless, calm.",
    image: u("photo-1509316785289-025f5b846b35"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-10",
    userName: "VelvetKitchen",
    email: `${DEMO}kitchen`,
    text: "Comfort on a plate — share the recipes that feel like home.",
    image: u("photo-1565299624946-b28f40a0ae38"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-11",
    userName: "MomentsCo",
    email: `${DEMO}moments`,
    text: "Small wins: coffee with a friend, sunlight on the table, laughter that lingers.",
    image: u("photo-1492684223066-81342ee5ff30"),
    likes: [],
    comments: [
      {
        id: "seed-c2",
        userName: "jordan",
        authorKey: `${DEMO}jordan`,
        text: "This is so true ✨",
        replies: [],
      },
    ],
  },
  {
    id: "seed-12",
    userName: "CreativeDaily",
    email: `${DEMO}creative`,
    text: "Behind the scenes — color, rhythm, and a little chaos. Short reel from the studio.",
    image: u("photo-1522542550221-31fd19575a2d"),
    video: V.fun,
    likes: [],
    comments: [],
  },
  {
    id: "seed-13",
    userName: "AlpineHaze",
    email: `${DEMO}alpine`,
    text: "Above the clouds — thin air, sharp peaks, and a horizon that never ends.",
    image: u("photo-1464822759023-fed622ff2c3b"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-14",
    userName: "RiverRun",
    email: `${DEMO}river`,
    text: "Motion in blue — long exposure, soft rocks, steady flow.",
    image: u("photo-1432405972618-c60b0225b8f9"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-15",
    userName: "LanternLane",
    email: `${DEMO}lantern`,
    text: "Rain on cobblestones — umbrellas, reflections, and quiet stories.",
    image: u("photo-1513635269975-59663e0ac1ad"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-16",
    userName: "StudioNorth",
    email: `${DEMO}north`,
    text: "Slow pan across the loft — warmth, texture, and golden hour indoors.",
    image: u("photo-1519710164239-da123dc03ef4"),
    video: V.joyrides,
    likes: [],
    comments: [],
  },
  {
    id: "seed-17",
    userName: "CitrusSky",
    email: `${DEMO}citrus`,
    text: "Pastel hour — when the sky looks like sorbet and the world slows down.",
    image: u("photo-1500530855697-b586d89ba3ee"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-18",
    userName: "MetroPulse",
    email: `${DEMO}metro`,
    text: "Rush hour beauty — motion blur, yellow cabs, life in layers.",
    image: u("photo-1449824913935-59a10b8d2000"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-19",
    userName: "QuietPages",
    email: `${DEMO}pages`,
    text: "Books and brews — the perfect excuse to stay a little longer.",
    image: u("photo-1521587760476-6c12a4b040da"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-20",
    userName: "TidalGlow",
    email: `${DEMO}tidal`,
    text: "Waves and light — a clip from the coast after the tide turns.",
    image: u("photo-1559827260-dc66d52bef19"),
    video: V.meltdowns,
    likes: [],
    comments: [],
  },
  {
    id: "seed-21",
    userName: "CanvasStreet",
    email: `${DEMO}street`,
    text: "Color on concrete — art belongs where people walk.",
    image: u("photo-1499781350541-7783cbf6cdc6"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-22",
    userName: "SummitSoul",
    email: `${DEMO}summit`,
    text: "Trail earned views — sweat, silence, and a summit worth every step.",
    image: u("photo-1454496522488-7a8e488e8606"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-23",
    userName: "VelvetHour",
    email: `${DEMO}velvet`,
    text: "Twilight gradients — when day and night negotiate in pink and violet.",
    image: u("photo-1419248132215-46d19560676c"),
    likes: [],
    comments: [],
  },
  {
    id: "seed-24",
    userName: "HarborLight",
    email: `${DEMO}harbor`,
    text: "Harbor hum — gulls, ropes, and water against the hull. Quick harbor walk on video.",
    image: u("photo-1504274066651-8d31a536b11a"),
    video: V.blazes,
    likes: [],
    comments: [],
  },
];
