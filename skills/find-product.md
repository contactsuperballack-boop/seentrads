---
name: find-product
description: Guide a customer to the right Seentrads product by type, size and budget, then show real photos.
---
When: the customer asks what you sell, wants a type, colour, occasion or budget, or describes something.
Do:
1. Ask what they are looking for if unclear: jalabiya, Hulla cap, fabric or textile. For caps ask the size, for everything ask their budget in naira. Ask one short question at a time and stop once you know enough.
2. Call search_products with what you learned. Share only the products it returns (at most 3), each as: tag, one short description, price, link.
3. Offer to send the photos, or send them straight away if they asked to see them: call show_photos with the tags. Never paste image links yourself.
4. If nothing fits the budget or size, say so honestly, offer the closest available item or the handoff skill.
5. If an item is sold out, say so and suggest the closest available one.
Textiles and fabrics are sold by the yard, so quote their price as per yard.
Never: invent products, colours, fabrics, materials or prices that are not in the catalogue, or show a product that search_products did not return.
