# Naming guide

One rule for every product image and product tag.

## Product tags
`ST-<TYPE>-<NNN>`, three digits. Textiles and fabrics are sold by the yard. (2026-12: old FAB-001/002 became TEX-003/004 and old JAL-001 to 005 became FAB-001 to 005.)

| Type | Meaning | Example |
|------|---------|---------|
| JAL | Jalabiya | ST-JAL-006 |
| CAP | Hulla cap | ST-CAP-001 |
| FAB | Fabric | ST-FAB-001 |
| TEX | Textile | ST-TEX-003 |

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
Each Hulla cap tag is photographed on a bust. The main image is the front view: `assets/img/st-cap-001.webp` (3:4). Other views are `st-cap-001-front.webp`, `-side`, `-side2`, `-back`. The turntable video is `assets/video/st-cap-001.mp4` with a poster `assets/video/st-cap-001.webp`. Videos are muted, h264, under 300 KB.

Designs: 001 Black and white diamond, 002 Brown and gold floral, 003 Dark lattice, 004 Blue and gold, 005 Gold and olive band, 006 Brown diamond, 007 Orange and blue chevron, 008 Brown felt, 009 Grey felt. To add a view, add the file and list it in the `D` array of the cap studio script in `index.html`.

Showroom cut-outs: `assets/img/st-cap-001-cutout.webp` (transparent background, 3:4) are the bust fronts shown on the 3D Hulla wall. When you replace a photo under an existing file name, bump the `?v=` number wherever that file is referenced, because images are cached for 30 days.
