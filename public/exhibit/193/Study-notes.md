FIELDCRAFT  /  NIGHT SHIFT II
40.0 x 35.86 x 9.33 feet. Open Night-Shift-II.html in a browser. The gallery includes six stills. Select a timber for a rough blank size. The binary 3D file is in meters. The numbered study is for estimating only. Geometry uses feet except stock offsets and blank dimensions in inches. Overlaps, open joints and unsupported details remain.

The 50-stock layout assumes clear nominal 2x8 pine, 20 feet long, actual 1.5 by 7.25 inches, 1/8 inch kerf and 1 inch end trim. Budget includes eight spares. All amounts except the owner's pine offer are unquoted allowances.
Pine 58 x $14 = $812
Hardware and joint plates $325
Finish $280
Eyes and accents $60
Additional framing $225
Bases and anchors $500
Transport and lifting $125
Tools and consumables $65
Tax allowance $160
Subtotal $2,552. With 10 percent reserve $2,807.20. Only $175.27 in additional pretax line items can fit if all added costs also receive 10 percent reserve. Review and permit fees are unknown. Assumes unpaid labor, no lighting. At $25 per hour the assumed 179 shop hours alone would add $4,475 before site labor. Illustrative lighting is separate.

Wind screen, not an approval. Wind.csv gives geometry projections sampled every 5 degrees over a half-turn. The other half has the same projected areas for this simplified model. The two scenarios count overlapping surfaces once or treat each piece as exposed independently. At 60 miles per hour multiply area and vertical first moment by 0.00256 x 60 squared x 1.28 = 11.79648 pounds per square foot. This is a constant flat plate drag sensitivity check. It cannot capture shielding, gust response, uplift or local peak pressures. Neither case is a guaranteed bound. The leg column uses the leg with the largest ground-level first moment for each heading. This is not the moment at any specific joint.

At zero degrees the wind is across the narrow rail spacing. Even the outline case exceeds the illustrative resistance of 2,279 pounds times 1.49 feet if the central rails alone resist overturning and weight is centered. Foot locations alone establish no effective support. A continuous load path from the shells through the knees, feet and ground connections needs design and verification. No verified lateral resistance, connection capacities, footing design or soil data. Do not build from this model. Have a qualified structural engineer evaluate site loads, joint and member capacities, ground anchorage, deterioration, public clearances and climbing risk before fabrication.

Drag comparison https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/shape-effects-on-drag/
Site hazards https://www.asce.org/publications-and-news/asce-hazard-tool/about/

Source uses Node.js. Run npm install and node build.mjs to bundle the included stills and viewer. node wind.mjs 36 recomputes the wind projections. node generate.mjs exports the geometry.
