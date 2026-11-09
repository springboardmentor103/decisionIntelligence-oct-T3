
INSERT INTO categories (name) VALUES
    ('Career'),
    ('Education'),
    ('Technology'),
    ('Travel'),
    ('Finance'),
    ('Lifestyle')
ON CONFLICT (name) DO NOTHING;
