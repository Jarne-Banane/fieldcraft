// Short editorial names and concept descriptions. Measurements and prices come from project files.
export const designs: Record<string, [string, string]> = {
  "cielo-vista-16x32-cabin": [
    "Cielo Vista",
    "A gabled cabin with a glass front that opens the living space to the desert horizon.",
  ],
  "terlingua-12x16-basecamp": [
    "Terlingua Basecamp",
    "A compact weekend cabin with a wood stove, built-in bed and a kitchenette tucked into one corner.",
  ],
  "bigbend-24x32-pueblo-hacienda": [
    "Pueblo Hacienda",
    "Deep openings shade the windows of this flat-roofed home. Scuppers channel rainwater off the roof.",
  ],
  "rimshot-cantilever-observatory": [
    "Rim-Shot Observatory",
    "A glass lookout reaches beyond the ridge, with a rooftop deck for stargazing.",
  ],
  "terlingua-20ft-glass-dormer-tipi": [
    "Glass Dormer Tipi",
    "A south-facing glass dormer brings daylight into a steep, insulated timber frame.",
  ],
  "chihuahuan-12x24-outpost": [
    "Chihuahuan Outpost",
    "A seven-foot porch shades the long side of this studio and extends the living space outside.",
  ],
  "desert-micro-shelter": [
    "Mojave Micro-Shelter",
    "A single-room retreat built around a compact pier foundation and a raised shed roof.",
  ],
  "fibonacci-spiral-dome": [
    "Fibonacci Spiral Dome",
    "A spiral of timber rafters draws the eye up to a glazed opening at the center of the roof.",
  ],
  "two-story-micro-cabin-12x16": [
    "Two-Story Micro Cabin",
    "A sleeping loft stacks a second level above a small desert footprint.",
  ],
  "terlingua-courtyard-tower": [
    "Courtyard Tower",
    "A walled court shelters outdoor life from the wind. The tower opens to a rooftop terrace.",
  ],
  "ocotillo-24-hyperboloid": [
    "Ocotillo Pavilion",
    "Straight timbers cross to form a curved shade screen around a glazed pavilion.",
  ],
  "mccoys-hack-12x16-dry-cabin": [
    "McCoy’s Hack",
    "A dry cabin sized around stock lumber lengths from the yard in Alpine, Texas.",
  ],
  "bigbend-24x32-hacienda": [
    "Big Bend Hacienda",
    "A two-bedroom home with deep eaves to shade the south-facing windows.",
  ],
  "two-tier-central-cube-tipi": [
    "Two-Tier Tipi",
    "A timber canopy rises in two stages around a central utility core.",
  ],
  "desert-solar-ramada-carport": [
    "Solar Ramada",
    "Six steel posts support a solar canopy that shelters a vehicle from the midday sun.",
  ],
};

export function conceptImage(slug: string) {
  return designs[slug]
    ? `/concepts/${slug}.webp`
    : `/projects/${slug}/preview.png`;
}
