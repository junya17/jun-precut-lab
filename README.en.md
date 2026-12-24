# jun-precut-lab

**Parametric precut and construction planning for residential carpentry.**

A browser-based experimental tool translating practical Japanese residential carpentry knowledge into geometry, part lists and dimensioned drawings. It grew from more than 20 years of hands-on carpentry experience.

[日本語](README.md) | English

- Version: **0.5.0**
- [Existing hosted demo](https://jun-precut-lab.jun12.chatgpt.site) — currently owner-restricted; use the local instructions below if access is unavailable.
- Status: **Experimental**. Not a certified manufacturing drawing, structural engineering tool or building-code compliance checker.

## Features

| Tool | Capabilities |
|---|---|
| Winder stairs | 90-degree turns, 3/4/6 treads, left/right; tread polygons, edge lengths, interior angles, newel housing positions, enlarged joinery drawings, stringer insertion and nosing |
| Machining allowance | 0–30 mm on outer boundaries only; independent X/Y measured deviations, trim amount, insertion shortfall and gap warnings; four contours and stock-size CSV |
| Straight stairs | Rise, going, pitch and per-step coordinates |
| House CAD | One wall, one opening and one ceiling zone; studs, framing and one-sided boards; 2D and projected 3D, part list CSV/JSON |
| Other tools | Stud spacing, sheet material take-off, approximate stock cutting layout, local saving and printing |

## Run locally

Static HTML, CSS and JavaScript. No backend, third-party runtime packages or API keys are required.

With Python 3, run from the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8000. Calculations run in the browser. Saved inputs are stored in localStorage; no cloud sync or backup is provided.

## Winder geometry and site fitting

The model splits a 90-degree corner into equal angular sectors and intersects their boundaries with the outer square and inner newel profile. Nosing is represented by translating the leading boundary towards the preceding step. Only the outer boundary receives machining allowance; the inner newel polygon and nosing reference line stay fixed.

Let W be the design distance from newel centre to outer face, D the specified stringer insertion depth, A the outer allowance (0–30 mm), and E the measured distance minus the design distance (positive = wider, negative = narrower, independently for X/Y).

- Shipping edge = W + D + A
- Site target edge = W + E + D
- Trim = max(0, A − E)
- Shortfall = max(0, E − A)
- Theoretical insertion = min(D, max(0, D + A − E))
- Gap = max(0, E − A − D)

For D = 15 mm and A = 10 mm, an E of +5 mm yields 5 mm trim and 15 mm insertion. An E of +15 mm yields a 5 mm shortfall and 10 mm theoretical insertion, with a hold warning.

## Architecture

- `dist/calc.js`: pure stair, panel and stock calculation functions
- `dist/house.js`: shared XYZ part and joint data model
- `dist/winder-drawing.js`: dimensioned SVG drawings
- `dist/house-view.js`: 2D/3D projection and export
- `dist/app.js`: interactive inputs, results, CSV and local persistence
- `test*.cjs`: dependency-free regression tests

The house coordinate system uses millimetres: X along the wall, Y into the room, Z up, from the lower front-left corner. Parts have IDs, material types, XYZ origins and dimensions, orientation and joinery metadata. A winder adapter converts tread polygons to the shared schema; interactive placement of stairs into the house model is not implemented.

## Test

Node.js 22 or newer is recommended; no npm dependencies.

```sh
npm test
# or
node test.cjs
node test-house.cjs
node test-allowance.cjs
```

Checks cover straight stairs, sheet and stock calculations, winder geometry and mirror invariance, 36 joinery/nosing configurations, 10 house/adapter checks and 216 allowance/site-error combinations plus generated-view integration. These tests do not prove physical assembly or regulatory compliance.

## Limitations and safety

- The site model only shifts parallel outer faces while keeping the newel and angular references fixed. Out-of-square walls, curvature and displaced newels are not modelled.
- Structural strength, load paths, joint capacity, code and fire-resistance compliance, tool radius, blade kerf, manufacturing tolerances, machine-specific constraints, detailed riser/nosing joints, assembly sequence and physical collision checks are unverified.
- House CAD is a single-wall and ceiling-zone non-structural prototype. Complete structural design, fire-rated details, board edge support, hangers, services and fastening specifications are not included.
- Stock sizes are rectangular bounding boxes, not an optimised nesting or manufacturing solution.
- Interior polygon angles are not saw settings. Do not use these outputs alone to cut or route real components. Verify site dimensions, design details and manufacturer specifications with qualified parties.

## License

No open-source license is granted for this repository. No general permission to use, modify, or redistribute is granted. See [license policy and options](docs/license-options.md).

## Roadmap

Multi-wall floor-plan layouts, assembly/clearance validation and DXF/BIM integration are planned, not implemented.
