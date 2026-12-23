CREATE TABLE IF NOT EXISTS employees (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    name VARCHAR(120) NOT NULL,

    email VARCHAR(190) NOT NULL UNIQUE,

    role VARCHAR(120) NOT NULL,

    department VARCHAR(120),

    phone VARCHAR(40),

    status ENUM(
        'Active',
        'Inactive',
        'On Leave'
    ) DEFAULT 'Active',

    image_key VARCHAR(500) DEFAULT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_department(department)
);
