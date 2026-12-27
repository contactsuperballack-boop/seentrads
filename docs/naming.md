# Naming guide

One rule for every product image and product tag.

## Product tags
`ST-<TYPE>-<NNN>`, three digits, never reused.

| Type | Meaning | Example |
|------|---------|---------|
| JAL | Jalabiya | ST-JAL-006 |
| CAP | Hulla cap | ST-CAP-001 |
| FAB | Fabric | ST-FAB-001 |
| TEX | Textile | ST-TEX-002 |

Product names on the site read `<Type> <TAG>`, for example `Hulla Cap ST-CAP-001`. The tag is the same in the website, the Google Sheet and the assistant.

## Image files
`st-<type>-<nnn>[-view].webp`, all lowercase, in `assets/img/`.

- Main image: `st-cap-001.webp`
- Extra views of the same product: `st-cap-001-detail.webp`, `st-cap-001-back.webp`, `st-cap-001-side.webp`
- Showroom variant: `st-cap-001-showroom.webp`
- Showroom wall art: `st-showroom-art-1.webp`

Rules: webp, max 1100px wide, no spaces, no capitals, never rename a file once live (the site, alt text and links point to it). Alt text for each file goes in `images/image-alt-text.json`.

## Adding new photos
Only the existing catalogue is sold, so new photos are extra views of existing tags. Name them with the tag plus a view word, then tell the assistant which tag they belong to.

## Cap studio (busts and videos)
Photos of caps on busts: `assets/img/st-cap-bust-<design>-<view>.webp` (views: front, side, side2, back).
Turntable videos: `assets/video/st-cap-bust-<design>.mp4` with a poster `assets/video/st-cap-bust-<design>.webp`.
Wall cards: `st-cap-bust-<design>-card.webp` (3:4 crop of the front view, used in the 3D showroom).
Designs: bw, floral, lattice, bluegold, goldolive, browndiamond, chevron, brownfelt, greyfelt. To add a design or view, add the files and one line to the `D` list in the cap studio script in `index.html`. Videos are muted, h264, under 300 KB each.
