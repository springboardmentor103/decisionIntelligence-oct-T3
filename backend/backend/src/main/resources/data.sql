INSERT INTO categories (name)
SELECT 'Career'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Career');

INSERT INTO categories (name)
SELECT 'Education'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Education');

INSERT INTO categories (name)
SELECT 'Technology'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Technology');

INSERT INTO categories (name)
SELECT 'Travel'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Travel');

INSERT INTO categories (name)
SELECT 'Finance'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Finance');

INSERT INTO categories (name)
SELECT 'Lifestyle'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Lifestyle');
