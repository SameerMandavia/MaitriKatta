-- Deleted dishes stay in the table for order history. They let go of their category, so that
-- an otherwise empty category can be deleted. Every live dish still needs one.
ALTER TABLE dishes MODIFY category_id BIGINT NULL;
ALTER TABLE dishes ADD CONSTRAINT ck_dishes_category CHECK (category_id IS NOT NULL OR deleted_at IS NOT NULL);
