CREATE DATABASE IF NOT EXISTS it_support;
USE it_support;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  department VARCHAR(120) NOT NULL DEFAULT 'General',
  role ENUM('Employee', 'IT Support', 'Admin') NOT NULL DEFAULT 'Employee',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  category ENUM('Network', 'Hardware', 'Software', 'Account', 'Other') NOT NULL DEFAULT 'Other',
  status ENUM('Open', 'In Progress', 'Resolved', 'Pending') NOT NULL DEFAULT 'Open',
  priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
  requester_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ticket_requester FOREIGN KEY (requester_id) REFERENCES users(id)
    ON DELETE SET NULL
);

INSERT IGNORE INTO users (id, name, email, department, role) VALUES
(1, 'Munkhtuya', 'munkhtuya@example.com', 'IT', 'IT Support'),
(2, 'Anu', 'anu@example.com', 'Finance', 'Employee'),
(3, 'Temuulen', 'temuulen@example.com', 'Human Resources', 'Employee');

INSERT INTO tickets (title, description, category, status, priority, requester_id)
SELECT 'Internet Connection Problem', 'Unable to connect to office Wi-Fi.', 'Network', 'Open', 'High', 2
WHERE NOT EXISTS (SELECT 1 FROM tickets WHERE title = 'Internet Connection Problem');

INSERT INTO tickets (title, description, category, status, priority, requester_id)
SELECT 'Printer Not Working', 'The shared printer is not responding.', 'Hardware', 'In Progress', 'Medium', 3
WHERE NOT EXISTS (SELECT 1 FROM tickets WHERE title = 'Printer Not Working');

INSERT INTO tickets (title, description, category, status, priority, requester_id)
SELECT 'Software Installation', 'Need help installing approved software.', 'Software', 'Resolved', 'Low', 2
WHERE NOT EXISTS (SELECT 1 FROM tickets WHERE title = 'Software Installation');

INSERT INTO tickets (title, description, category, status, priority, requester_id)
SELECT 'Email Login Problem', 'Unable to sign in to work email.', 'Account', 'Pending', 'Medium', 3
WHERE NOT EXISTS (SELECT 1 FROM tickets WHERE title = 'Email Login Problem');


CREATE TABLE IF NOT EXISTS ticket_activity (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT NOT NULL,
  actor_id INT NULL,
  action VARCHAR(80) NOT NULL,
  old_value TEXT NULL,
  new_value TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ticket_activity_ticket_created (ticket_id, created_at),
  CONSTRAINT fk_activity_ticket FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
  CONSTRAINT fk_activity_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);
