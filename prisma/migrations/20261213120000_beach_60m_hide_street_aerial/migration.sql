-- The beach is 60 m from the hotel, not 200 m (home page "to the beach").
UPDATE "Setting"
SET "value" = jsonb_set("value", '{beachDistanceM}', '60'::jsonb),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'hotel' AND "value" ? 'beachDistanceM';

-- The aerial "hotel and its street at the edge of the park" leaves the site: off /gallery and out of the
-- exterior photos the menu picks from. It stays in the admin media library. Same as assets/real-photos/catalog.json.
UPDATE "Media"
SET "inGallery" = false, "category" = 'unsorted'
WHERE "checksum" = 'b3203cb8d5b264aeef8bfb1883aaaf4cc33013009dc6b6484ab319c945856bd3'
   OR "sourceFile" = 'real/palasi 3/DJI_20261117141929_0815_D.jpg.jpg';
