// Design studies have their own model and cash estimate. They don't report
// a proof score, permit status or vendor-priced shell to the atlas optimizer.
export type Home = {
  slug: string; title: string; tagline: string; story: string; plan: string;
  stats: string[][]; images: string[][]; files: string[][]; cost: string; phase: string;
  note: string; terms: string;
}

export const homes: Home[] = [
  {
    slug: "ocotillo-court-v2", title: "Ocotillo Court II",
    tagline: "A courtyard for long suppers and a lookout for the last light.",
    story: "Slip through the cedar gate and pull up a chair under the slatted roof. The kitchen opens to a long table, a mesquite shades the garden bench, and seventeen steps take you above the courtyard walls for sunset.",
    plan: "Both bedrooms, two baths and a study nook sit on one level. A detached 320 ft² workshop closes the west side of the garden, keeping sawdust out of the house. The 100 ft² lookout stands apart, so the whole ground floor works from day one.",
    stats: [["1,056 ft²","House"],["2 / 2","Beds / baths"],["576 ft²","Courtyard"]],
    cost: "$322,665", phase: "With the full courtyard and shop, deferring the lookout brings the estimate to $303,115. Phasing another $3,000 of finishes brings it to $299,665.",
    note: "The lookout needs its own wind, bracing, stair and footing design. The model flags 84 service segments at 18 wall plates. Resolve those routes before framing.",
    images: [["gate","The south gate at golden hour"],["patio","Dining under the cedar ramada"],["bench","The garden bench and mesquite"],["court","The stair to the lookout"],["sky","The view from the upper deck"],["overview","House, shop and garden from above"],["living","Inside the living room"],["plan","Furnished ground floor"],["frame","The frame and independent tower"]],
    files: [["book.pdf","Design book, plans & budget"],["cash.csv","Cash allowances"],["review.csv","Plate crossings"]],
    terms: "tower courtyard studio workshop lookout alpine texas garden compound 2 bedroom 2 bath ocotillo court v2"
  },
  {
    slug: "mesa-house-v2", title: "Mesa House II",
    tagline: "A deep front porch, three bedrooms and a quiet place to read.",
    story: "Start the morning on a porch that runs the full width of the house. Inside, the kitchen looks across the long dining table toward the front windows. Upstairs, a west-facing reading room catches the last light over the desert.",
    plan: "A simple 28 × 36 ft footprint holds three upstairs bedrooms, a full bath on each floor and a downstairs studio for drawing or making. The 224 ft² porch is extra. The gross floor figure counts both floor plates before subtracting the stair opening.",
    stats: [["2,016 ft²","Gross floors"],["3 / 2","Beds / baths"],["1","Flex studio"]],
    cost: "$326,182", phase: "A $55,000 lot at the same site cost and $7,500 in confirmed savings on the porch, cabinetry and studio would put the study at $299,557.",
    note: "The wall bracing study assumes two qualifying sheathed faces. Hold-downs, diaphragm openings, the stair posts and foundation transfer still need site-specific engineering.",
    images: [["evening","The south porch at sunset"],["kitchen","The kitchen and garden door"],["west","Shaded west windows"],["main","Furnished ground floor"],["upper","Three bedrooms and the reading room"],["frame","Floor framing and roof trusses"],["systems","Electrical, plumbing and mechanical routes"]],
    files: [["drawings.pdf","16 drawing sheets"],["calculations.pdf","Structural review"],["wind.pdf","Wind assumptions & equations"],["cash.csv","Cash allowances"]],
    terms: "mesa house v2 gable alpine texas porch studio timber family workshop 3 bedroom 2 bath"
  }
];
export const media = (h: Home) => "/studies/" + h.slug + "/";
export const url = (h: Home) => "/projects/" + h.slug + "/";
