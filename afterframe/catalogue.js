/* AFTERFRAME catalogue. Add public YouTube episodes here; IDs only, not private links.
   Update a show's description, artwork or episodes and save this file to your GitHub repo. */
window.AFTERFRAME = {
  publicUrl: "https://watchafterframe.netlify.app/",
  // Public data branch written by the GitHub Actions YouTube sync workflow.
  // Only marked public uploads are added; manual catalogue entries take precedence.
  episodeFeed: "https://raw.githubusercontent.com/Yourhaze89/AfterFrame/afterframe-episode-feed/episodes.json",
  syncNotBefore: "2026-12-27",
  syncExcludedVideoIds: [],
  // Set to { youtubeId: "VALID_VIDEO_ID" } after uploading the app launch trailer publicly.
  appTrailer: null,
  channel: "https://www.youtube.com/@afterframeoriginal",
  // Add confirmed ISO dates (YYYY-MM-DD) when announced. null displays "Date to be announced".
  // Set episode number for confirmed releases; the schedule hides entries once the matching public episode is added below.
  upcoming: [
    { seriesId: "gilded-lies", number: 3, title: "Episode 3: The Other Woman", date: "2026-12-28" },
    { seriesId: "eighteenth-record", number: 1, title: "Series premiere", date: "2026-12-28" },
    { seriesId: "popularity-game", number: 3, title: "Next episode", date: "2026-12-30" },
    { seriesId: "apartment-407", title: "Streaming release", date: null }
  ],
  // Optional: add trailers: [{number:"trailer-1",title:"Official trailer",youtubeId:"VALID_VIDEO_ID",duration:"0:30"}] to a series.
  series: [
    {
      id: "popularity-game",
      studio: "AFTERFRAME",
      title: "The Popularity Game",
      genre: "Teen drama",
      description: "At Westbridge High, popularity is power. A new girl challenges the school's social hierarchy, and every rivalry threatens to expose another secret.",
      hero: "assets/hero.webp",
      poster: "assets/popularity.webp",
      card: "assets/hero.webp",
      theme: "pink",
      episodes: [
        { number: 1, title: "The new girl challenges the school queen", synopsis: "A new arrival shakes up the school's social order.", youtubeId: "pxmNwshUjIQ", duration: "1:37", publishedAt: "2026-12-24T20:00:04Z" },
        { number: 2, title: "Who is actually playing the game?", synopsis: "The stakes rise as the rivalry takes another turn.", youtubeId: "utk0YF4LD1I", duration: "1:28", publishedAt: "2026-12-26T20:00:22Z" }
      ]
    },
    {
      id: "gilded-lies",
      studio: "Plot Twist Studios",
      channel: "https://www.youtube.com/channel/UC3LThNyYPAsKn5j0kjTifHw",
      title: "Gilded Lies",
      genre: "Family drama",
      description: "Behind the glamour of the Whitaker mansion, a powerful family's carefully kept secrets threaten to unravel everything.",
      hero: "assets/gilded.webp", poster: "assets/gilded-portrait.webp", card: "assets/gilded.webp", theme: "gold",
      episodes: [
        { number: 1, title: "They never expected to see her again", synopsis: "An unexpected return threatens the Whitaker family's secrets.", youtubeId: "oNAr_34GjAk", duration: "1:36", publishedAt: "2026-12-23T23:30:16Z" },
        { number: 2, title: "She wasn't supposed to find that", synopsis: "A discovery puts the family's carefully guarded secrets at risk.", youtubeId: "9R1qwDNdfuE", duration: "1:33", publishedAt: "2026-12-26T23:30:12Z" }
      ],
      extras: [
        { number: "bonus-1", isBonus: true, title: "What the Whitakers are hiding will shock you", synopsis: "A shorter Gilded Lies clip from Plot Twist Studios.", youtubeId: "L5txdDM5B_Q", duration: "0:43", publishedAt: "2026-12-24T23:30:21Z" }
      ]
    },
    {
      id: "eighteenth-record",
      studio: "AFTERFRAME",
      title: "The Eighteenth Record",
      genre: "Mystery thriller",
      description: "Nia uncovers something that could change everything. In a world of competing loyalties, discovering the truth comes at a price.",
      hero: "assets/eighteenth.webp", poster: "assets/eighteenth.webp", card: "assets/eighteenth.webp", theme: "teal",
      episodes: []
    },
    {
      id: "apartment-407",
      studio: "AFTERFRAME",
      title: "Who Lived in Apartment 407?",
      genre: "Mystery",
      description: "A university student moves into an apartment with a mysterious past. What happened to the tenant who came before her?",
      hero: "assets/apartment.webp", poster: "assets/apartment.webp", card: "assets/apartment.webp", theme: "red",
      episodes: []
    }
  ]
};
