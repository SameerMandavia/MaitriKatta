-- Starter menu. Prices and stock are placeholders for the owner to confirm.
-- image_url points at files in the frontend's /public/images/dishes folder.

INSERT INTO categories (name, slug, display_order) VALUES
    ('Starters', 'starters', 1),
    ('Main Course', 'main-course', 2),
    ('Breads', 'breads', 3),
    ('Rice and Biryani', 'rice-and-biryani', 4),
    ('Desserts', 'desserts', 5),
    ('Beverages', 'beverages', 6);

INSERT INTO dishes (category_id, name, description, price_paise, veg, stock_quantity, popular, image_url)
SELECT c.id, d.name, d.description, d.price_paise, d.veg, d.stock, d.popular, CONCAT('/images/dishes/', d.image)
FROM categories c
JOIN (
    SELECT 'Paneer Tikka' AS name, 'Cottage cheese cubes marinated in spiced yoghurt and chargrilled with peppers and onion.' AS description, 24900 AS price_paise, 1 AS veg, 25 AS stock, 1 AS popular, 'paneer-tikka.jpg' AS image
    UNION ALL
    SELECT 'Chicken Tikka', 'Boneless chicken in a Kashmiri chilli and yoghurt marinade, cooked in the tandoor.', 28900, 0, 25, 1, 'chicken-tikka.jpg'
    UNION ALL
    SELECT 'Hara Bhara Kebab', 'Pan-fried spinach, pea and potato patties with green chutney.', 19900, 1, 25, 0, 'hara-bhara-kebab.jpg'
    UNION ALL
    SELECT 'Samosa (2 pcs)', 'Crisp pastry filled with spiced potato and peas, served with tamarind chutney.', 6000, 1, 50, 1, 'samosa.jpg'
    UNION ALL
    SELECT 'Kothimbir Vadi', 'Maharashtrian coriander and gram flour cakes, steamed and then fried until crisp.', 12900, 1, 30, 0, 'kothimbir-vadi.jpg'
    UNION ALL
    SELECT 'Amritsari Fish Fry', 'Fish fillets in an ajwain and gram flour batter, fried until golden.', 32900, 0, 15, 0, 'amritsari-fish-fry.jpg'
) d
WHERE c.slug = 'starters';

INSERT INTO dishes (category_id, name, description, price_paise, veg, stock_quantity, popular, image_url)
SELECT c.id, d.name, d.description, d.price_paise, d.veg, d.stock, d.popular, CONCAT('/images/dishes/', d.image)
FROM categories c
JOIN (
    SELECT 'Butter Chicken' AS name, 'Tandoori chicken simmered in a silky tomato, butter and cream gravy.' AS description, 34900 AS price_paise, 0 AS veg, 30 AS stock, 1 AS popular, 'butter-chicken.jpg' AS image
    UNION ALL
    SELECT 'Paneer Butter Masala', 'Soft paneer in a mildly sweet tomato and cashew gravy.', 28900, 1, 30, 1, 'paneer-butter-masala.jpg'
    UNION ALL
    SELECT 'Dal Makhani', 'Black lentils and kidney beans slow-cooked with butter and cream.', 23900, 1, 30, 1, 'dal-makhani.jpg'
    UNION ALL
    SELECT 'Dal Tadka', 'Yellow lentils tempered with ghee, cumin, garlic and red chilli.', 17900, 1, 40, 0, 'dal-tadka.jpg'
    UNION ALL
    SELECT 'Chole Masala', 'Chickpeas in a tangy onion and tomato gravy with whole spices.', 19900, 1, 30, 0, 'chole-masala.jpg'
    UNION ALL
    SELECT 'Palak Paneer', 'Paneer in a smooth spinach gravy with garlic and garam masala.', 26900, 1, 25, 0, 'palak-paneer.jpg'
    UNION ALL
    SELECT 'Baingan Bharta', 'Fire-roasted aubergine mashed with onion, tomato and green chilli.', 20900, 1, 20, 0, 'baingan-bharta.jpg'
    UNION ALL
    SELECT 'Kadai Chicken', 'Chicken tossed with peppers, onion and freshly ground kadai masala.', 32900, 0, 25, 0, 'kadai-chicken.jpg'
    UNION ALL
    SELECT 'Mutton Rogan Josh', 'Slow-cooked Kashmiri mutton curry with fennel and dried ginger.', 42900, 0, 15, 0, 'mutton-rogan-josh.jpg'
) d
WHERE c.slug = 'main-course';

INSERT INTO dishes (category_id, name, description, price_paise, veg, stock_quantity, popular, image_url)
SELECT c.id, d.name, d.description, d.price_paise, d.veg, d.stock, d.popular, CONCAT('/images/dishes/', d.image)
FROM categories c
JOIN (
    SELECT 'Tandoori Roti' AS name, 'Whole wheat flatbread baked in the tandoor.' AS description, 2500 AS price_paise, 1 AS veg, 100 AS stock, 0 AS popular, 'tandoori-roti.jpg' AS image
    UNION ALL
    SELECT 'Butter Naan', 'Soft leavened bread brushed with butter.', 5000, 1, 100, 0, 'butter-naan.jpg'
    UNION ALL
    SELECT 'Garlic Naan', 'Tandoor-baked naan topped with garlic and coriander.', 6500, 1, 100, 1, 'garlic-naan.jpg'
    UNION ALL
    SELECT 'Lachha Paratha', 'Flaky, layered whole wheat paratha.', 6000, 1, 60, 0, 'lachha-paratha.jpg'
    UNION ALL
    SELECT 'Aloo Paratha', 'Whole wheat paratha stuffed with spiced potato, served with curd.', 9900, 1, 40, 0, 'aloo-paratha.jpg'
) d
WHERE c.slug = 'breads';

INSERT INTO dishes (category_id, name, description, price_paise, veg, stock_quantity, popular, image_url)
SELECT c.id, d.name, d.description, d.price_paise, d.veg, d.stock, d.popular, CONCAT('/images/dishes/', d.image)
FROM categories c
JOIN (
    SELECT 'Chicken Biryani' AS name, 'Basmati rice layered with marinated chicken, saffron and fried onion. Served with raita.' AS description, 29900 AS price_paise, 0 AS veg, 30 AS stock, 1 AS popular, 'chicken-biryani.jpg' AS image
    UNION ALL
    SELECT 'Mutton Biryani', 'Dum-cooked basmati rice with tender mutton and whole spices. Served with raita.', 39900, 0, 15, 0, 'mutton-biryani.jpg'
    UNION ALL
    SELECT 'Vegetable Biryani', 'Seasonal vegetables and basmati rice cooked on dum with mint and saffron.', 23900, 1, 25, 0, 'vegetable-biryani.jpg'
    UNION ALL
    SELECT 'Jeera Rice', 'Basmati rice tempered with ghee and cumin.', 14900, 1, 40, 0, 'jeera-rice.jpg'
    UNION ALL
    SELECT 'Steamed Rice', 'Plain steamed basmati rice.', 10900, 1, 50, 0, 'steamed-rice.jpg'
) d
WHERE c.slug = 'rice-and-biryani';

INSERT INTO dishes (category_id, name, description, price_paise, veg, stock_quantity, popular, image_url)
SELECT c.id, d.name, d.description, d.price_paise, d.veg, d.stock, d.popular, CONCAT('/images/dishes/', d.image)
FROM categories c
JOIN (
    SELECT 'Gulab Jamun (2 pcs)' AS name, 'Warm milk dumplings soaked in cardamom and rose syrup.' AS description, 7900 AS price_paise, 1 AS veg, 40 AS stock, 1 AS popular, 'gulab-jamun.jpg' AS image
    UNION ALL
    SELECT 'Rasmalai (2 pcs)', 'Soft chenna discs in chilled saffron milk.', 10900, 1, 30, 0, 'rasmalai.jpg'
    UNION ALL
    SELECT 'Gajar Halwa', 'Grated carrot slow-cooked with milk, ghee and dry fruits.', 11900, 1, 20, 0, 'gajar-halwa.jpg'
    UNION ALL
    SELECT 'Shrikhand', 'Strained sweet yoghurt with saffron and cardamom.', 9900, 1, 25, 0, 'shrikhand.jpg'
) d
WHERE c.slug = 'desserts';

INSERT INTO dishes (category_id, name, description, price_paise, veg, stock_quantity, popular, image_url)
SELECT c.id, d.name, d.description, d.price_paise, d.veg, d.stock, d.popular, CONCAT('/images/dishes/', d.image)
FROM categories c
JOIN (
    SELECT 'Masala Chai' AS name, 'Milk tea brewed with ginger, cardamom and cloves.' AS description, 3000 AS price_paise, 1 AS veg, 100 AS stock, 0 AS popular, 'masala-chai.jpg' AS image
    UNION ALL
    SELECT 'Sweet Lassi', 'Thick churned yoghurt drink, lightly sweetened.', 7900, 1, 40, 0, 'sweet-lassi.jpg'
    UNION ALL
    SELECT 'Mango Lassi', 'Yoghurt blended with Alphonso mango pulp.', 9900, 1, 40, 1, 'mango-lassi.jpg'
    UNION ALL
    SELECT 'Masala Chaas', 'Spiced buttermilk with roasted cumin and mint.', 4900, 1, 50, 0, 'masala-chaas.jpg'
) d
WHERE c.slug = 'beverages';

INSERT INTO stock_movements (dish_id, quantity_change, quantity_after, reason, note)
SELECT id, stock_quantity, stock_quantity, 'INITIAL', 'Opening stock' FROM dishes;
