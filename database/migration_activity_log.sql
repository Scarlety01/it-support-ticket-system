
-- Run once against the existing it_support database.
-- Additive migration: preserves existing users and tickets.

CREATE TABLE IF NOT EXISTS ticket_activity (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT NOT NULL,
  actor_id INT NULL,
  action VARCHAR(80) NOT NULL,
  old_value TEXT NULL,
  new_value TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ticket_activity_ticket_created (ticket_id, created_at),
  CONSTRAINT fk_activity_ticket
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
  CONSTRAINT fk_activity_actor
    FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);
