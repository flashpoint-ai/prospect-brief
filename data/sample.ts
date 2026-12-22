import type { Brief } from "../lib/brief.ts";

/** Everything here is made up: the company, its competitors, the pages and the quotes. */
export const sample: Brief = {
  prospect: "Larkfield Pet",
  market: "Fresh dog food by subscription",
  headline: "Dog owners like the food. They leave because of the freezer.",
  findings: [
    {
      headline: "Storage beats price as the top complaint",
      detail: "Reviewers praise the food, then describe a freezer they can't close. One forum thread about it has 212 replies, more than any thread about cost.",
      sources: ["s1", "s2"],
    },
    {
      headline: "Two rivals now ship smaller boxes",
      detail: "Tallow & Tail moved to weekly boxes that fit one shelf. Bramble Bowls sells a shelf-stable topper for $29 a month to people who don't want frozen food.",
      sources: ["s3", "s4"],
    },
    {
      headline: "Your smallest box is still two weeks of food",
      detail: "The size guide starts at 14 meals. For a large dog, that's most of a home freezer.",
      sources: ["s5"],
    },
    {
      headline: "Pausing is easier than fixing it",
      detail: "Your help page answers \"no room\" with a pause button. Customers with a storage problem are being shown the way out.",
      sources: ["s6"],
    },
  ],
  beliefs: [
    { belief: "Customers who pause are trying to save money.", question: "Thinking of the last time you paused or canceled a pet food subscription, what was the main reason?" },
    { belief: "Fewer, bigger deliveries are more convenient.", question: "Which would suit your home better: one large box every two weeks, or one small box every week?" },
  ],
  sources: [
    { id: "s1", title: "Larkfield Pet reviews", url: "https://reviews.example.com/larkfield-pet", quote: "She loves it, but I had to throw out our own food to make room in the freezer." },
    { id: "s2", title: "Where do you keep it all?", url: "https://forum.example.org/fresh-food/where-do-you-keep-it", quote: "Where do you keep it all? (212 replies) Most active thread this year" },
    { id: "s3", title: "Tallow & Tail: how it works", url: "https://tallowandtail.example.com/how-it-works", quote: "Every box now arrives weekly and fits on a single freezer shelf." },
    { id: "s4", title: "Bramble Bowls: toppers", url: "https://bramblebowls.example.com/toppers", quote: "Shelf-stable toppers, $29 a month. No freezer needed." },
    { id: "s5", title: "Larkfield Pet size guide", url: "https://larkfieldpet.example.com/sizes", quote: "Our starter box includes 14 meals, delivered frozen." },
    { id: "s6", title: "Larkfield Pet help: I have too much food", url: "https://larkfieldpet.example.com/help/too-much-food", quote: "No room? You can pause your plan at any time from your account." },
  ],
  from: "Sam Ortiz, Fieldnote Studio, sam@example.com",
  date: "December 2026",
};
