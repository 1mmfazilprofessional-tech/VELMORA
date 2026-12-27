# VELMORA demonstration catalogue implementation

This branch adds a structured, generated demonstration catalogue to the existing React application.

## Catalogue structure
- 50 named departments, matching the Infinity Protocol department list.
- 20 generated demonstration product records per department (1,000 generated records), plus the 12 original curated products.
- Generated records have deterministic IDs and names, department-specific subcategories, brands, material concepts, variant options, sample INR pricing, illustrative ratings, product image references, feature descriptions, category-level specifications, dates and sample-availability labels.
- The generated records are sample presentation data. They are not verified commercial listings, live inventory, verified reviews or manufacturer specifications.

## Browse and discovery
- Search indexes product names, brands, departments, subcategories, material and feature metadata; a small synonym map supports common terms.
- Department selection opens a department image/intro and subcategory chips.
- Combined filters include minimum/maximum price, brand, rating, colour, size/configuration, material, feature and sample availability.
- Newest sorting uses generated creation dates.
- Results render 24 products per page.

## Interactive 3D
The showroom includes a Three.js form-study viewer with orbit controls, scroll zoom, lighting toggle, camera reset and fullscreen. The meshes are category-level illustrative geometry, not product-accurate GLB/GLTF models. Product-accurate licensed models remain future asset work.

## Automated checks
`npm run check` runs Vitest catalogue integrity tests followed by the TypeScript and Vite production build.
