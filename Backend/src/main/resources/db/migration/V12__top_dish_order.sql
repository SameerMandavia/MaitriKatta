-- The order of the popular dishes on the homepage. Dishes that nobody has put in order come last.
ALTER TABLE dishes ADD COLUMN popular_position INT NOT NULL DEFAULT 1000 AFTER popular;
