# Question of the day cards

Turns one question into an Instagram set for @raamihoststrivia:

1. `1-question.png`: the question
2. `2-answer.png`: the answer and one fact
3. `3-third.png`: a picture on the theme of the answer, as a city study, a drawing or a collage
4. `caption.txt` to paste, and `credits.txt` to keep

Images are 1080 x 1350. The gold border lines up from slide to slide, so post them in order as one carousel. Nothing here posts to Instagram.

This is offline tooling. The website does not import it.

## Run it

```bash
cd cards
bun install
bunx playwright install chromium   # first time only
node render.mjs example            # try the placeholder set
node render.mjs /path/to/a/set     # writes to /path/to/a/set/out
```

Cloud threads already have Playwright and Chromium, so they can skip both installs.

## Where sets live

This repo is public, so question sets stay out of it. The script refuses any folder inside the repo except `example/`. Project threads keep sets in `/mnt/project-files/instagram-cards/sets/`.

## Writing a set

Copy `example/` and edit `set.json`. `question`, `answer` and `third` are required. `note`, `tags` and `prompt` (the caption's call to action) are optional. `picture_text` is alt text for the third picture; the script ignores it, and it goes in the Notion row's `Picture text`.

**City study** (`"form": "study"`): `map` is an SVG that fills a 654 x 734 space. Color it with the brand variables, such as `var(--plantation)`. `inset`, `key` and `overlay` are optional; `overlay` is an SVG with `viewBox="0 0 1080 1000"` for lines that cross the layout. `source` is required.

**Drawing** (`"form": "drawing"`): `art` is one SVG with `viewBox="0 0 1080 1000"` that fills the card between the title and the border, for charts, scale comparisons and diagrams. `source` is required. The script reports text that is too small for a phone or too close to the edge.

**Collage** (`"form": "collage"`): `pieces` are drawn in order, back to front, in a 1080 x 836 space.

```json
{ "file": "street.jpg", "treatment": "duotone", "x": 0, "y": 0, "w": 1080,
  "crop": [0, 0, 2000, 1500], "rotate": 0,
  "credit": "Artist, title, year. Museum", "license": "CC0", "source": "https://..." }
```

- `duotone` prints a picture in green and cream. `cutout` drops a pale backing; adjust `threshold` (default 175) if it keeps too much or too little. `plain` leaves it alone.
- `tint` swaps the cream for another brand color, and works on a cutout too. `black` and `white` (defaults 30 and 225) set the darkest and lightest levels, for a faded scan.
- `outline` adds the cream scissor-cut edge that cutouts have.
- A piece can be an SVG you drew. Give it the license `Original`.
- `labels` take `text`, `x`, `y` and an optional `to` point.

## Image rights

The account promotes a business, so every piece needs a source, a credit and one of these licenses: `CC0`, `Public domain`, `CC BY 4.0`, or `Original` for art drawn for the set. The script stops without them. CC BY credits are added to the caption.

Two sources that can be downloaded directly, with CC0 marked per item:

- The Met: `https://storage.googleapis.com/gcs-public-data--met/<object id>/0.jpg`
- Smithsonian Open Access: `https://smithsonian-open-access.s3-us-west-2.amazonaws.com`

Karma is licensed under the SIL Open Font License (`fonts/OFL.txt`).
