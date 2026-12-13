import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from './db.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Pending'];
const CATEGORIES = ['Network', 'Hardware', 'Software', 'Account', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const ROLES = ['Employee', 'IT Support', 'Admin'];

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set in .env and contain at least 32 characters.');
}

app.use(helmet());

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map(value => value.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS.'));
  }
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Try again in 15 minutes.'
  }
});

async function recordActivity(connection, {
  ticketId,
  actorId,
  action,
  oldValue = null,
  newValue = null
}) {
  await connection.query(
    `INSERT INTO ticket_activity
      (ticket_id, actor_id, action, old_value, new_value)
     VALUES (?, ?, ?, ?, ?)`,
    [ticketId, actorId, action, oldValue, newValue]
  );
}

// ========================================
// AUTHENTICATION MIDDLEWARE
// ========================================

async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    return res.status(401).json({
      message: 'Please log in first.'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256']
    });

    const userId = Number(decoded.id);

    if (!Number.isInteger(userId) || userId < 1) {
      return res.status(401).json({
        message: 'Invalid authentication token.'
      });
    }

    const [rows] = await pool.query(
      `SELECT id, name, email, role
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );

    if (!rows.length) {
      return res.status(401).json({
        message: 'Account no longer exists. Please log in again.'
      });
    }

    const user = rows[0];

    req.user = {
      id: Number(user.id),
      name: user.name,
      email: user.email,
      role: user.role
    };

    return next();
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError' ||
      error.name === 'NotBeforeError'
    ) {
      return res.status(401).json({
        message: 'Invalid or expired token.'
      });
    }

    return next(error);
  }
}

// ========================================
// ROLE MIDDLEWARE
// ========================================

function requireStaff(req, res, next) {
  if (!['IT Support', 'Admin'].includes(req.user?.role)) {
    return res.status(403).json({
      message: 'Access denied. Staff only.'
    });
  }

  return next();
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'Admin') {
    return res.status(403).json({
      message: 'Access denied. Admin only.'
    });
  }

  return next();
}

// ========================================
// HEALTH CHECK
// ========================================

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');

    res.json({
      status: 'ok',
      database: 'connected'
    });
  } catch {
    res.status(503).json({
      status: 'error',
      database: 'disconnected'
    });
  }
});

// ========================================
// LOGIN
// ========================================

app.post('/api/auth/login', loginLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.'
      });
    }

    const [rows] = await pool.query(
      `SELECT id, name, email, department, role, password_hash
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [String(email).trim().toLowerCase()]
    );

    if (!rows.length || !rows[0].password_hash) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    const user = rows[0];

    const passwordValid = await bcrypt.compare(
      String(password),
      user.password_hash
    );

    if (!passwordValid) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// CURRENT USER
// ========================================

app.get('/api/auth/me', authenticateToken, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, email, department, role, created_at
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    if (!rows.length) {
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

// ========================================
// DASHBOARD
// ========================================

app.get('/api/dashboard', authenticateToken, async (req, res, next) => {
  try {
    let sql = `
      SELECT
        COUNT(*) AS total,
        SUM(status = 'Open') AS open,
        SUM(status = 'In Progress') AS inProgress,
        SUM(status = 'Resolved') AS resolved,
        SUM(status = 'Pending') AS pending
      FROM tickets
    `;

    const params = [];

    if (req.user.role === 'Employee') {
      sql += ' WHERE requester_id = ?';
      params.push(req.user.id);
    }

    const [rows] = await pool.query(sql, params);
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

// ========================================
// GET TICKET ACTIVITY HISTORY
// ========================================

app.get(
  '/api/tickets/:id/history',
  authenticateToken,
  async (req, res, next) => {
    try {
      const ticketId = Number(req.params.id);

      if (!Number.isInteger(ticketId) || ticketId < 1) {
        return res.status(400).json({
          message: 'Invalid ticket ID.'
        });
      }

      const [tickets] = await pool.query(
        'SELECT id, requester_id FROM tickets WHERE id = ?',
        [ticketId]
      );

      if (!tickets.length) {
        return res.status(404).json({
          message: 'Ticket not found.'
        });
      }

      const ticket = tickets[0];

      if (
        req.user.role === 'Employee' &&
        Number(ticket.requester_id) !== Number(req.user.id)
      ) {
        return res.status(403).json({
          message: 'You do not have permission to view this ticket history.'
        });
      }

      if (!['Employee', 'IT Support', 'Admin'].includes(req.user.role)) {
        return res.status(403).json({
          message: 'You do not have permission to view ticket history.'
        });
      }

      const [activities] = await pool.query(
        `SELECT
           a.id,
           a.ticket_id,
           a.actor_id,
           u.name AS actor_name,
           a.action,
           a.old_value,
           a.new_value,
           a.created_at
         FROM ticket_activity a
         LEFT JOIN users u ON u.id = a.actor_id
         WHERE a.ticket_id = ?
         ORDER BY a.created_at ASC, a.id ASC`,
        [ticketId]
      );

      res.json({
        ticket_id: ticketId,
        history: activities
      });
    } catch (error) {
      next(error);
    }
  }
);

// ========================================
// GET TICKETS
// ========================================

app.get('/api/tickets', authenticateToken, async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const category = String(req.query.category || '').trim();
    const priority = String(req.query.priority || '').trim();

    const page = Math.max(
      1,
      Number.parseInt(req.query.page || '1', 10) || 1
    );

    const pageSize = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.pageSize || '20', 10) || 20)
    );

    const paginated =
      req.query.page !== undefined ||
      req.query.pageSize !== undefined;

    const params = [];

    let sql = `
      SELECT t.*, u.name AS requester_name
      FROM tickets t
      LEFT JOIN users u ON u.id = t.requester_id
      WHERE 1 = 1
    `;

    if (req.user.role === 'Employee') {
      sql += ' AND t.requester_id = ?';
      params.push(req.user.id);
    }

    if (search) {
      sql += ` AND (
        t.title LIKE ?
        OR t.description LIKE ?
        OR t.category LIKE ?
      )`;

      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (status && STATUSES.includes(status)) {
      sql += ' AND t.status = ?';
      params.push(status);
    }

    if (category && CATEGORIES.includes(category)) {
      sql += ' AND t.category = ?';
      params.push(category);
    }

    if (priority && PRIORITIES.includes(priority)) {
      sql += ' AND t.priority = ?';
      params.push(priority);
    }

    sql += ' ORDER BY t.created_at DESC, t.id DESC';

    if (paginated) {
      const countSql = sql
        .replace(
          /SELECT t\.\*, u\.name AS requester_name[\s\S]*?FROM tickets t/,
          'SELECT COUNT(*) AS total FROM tickets t'
        )
        .replace('LEFT JOIN users u ON u.id = t.requester_id', '');

      const [countRows] = await pool.query(countSql, params);

      sql += ' LIMIT ? OFFSET ?';

      const [rows] = await pool.query(
        sql,
        [...params, pageSize, (page - 1) * pageSize]
      );

      const total = Number(countRows[0]?.total || 0);

      return res.json({
        data: rows,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      });
    }

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// ========================================
// CREATE TICKET
// ========================================

app.post('/api/tickets', authenticateToken, async (req, res, next) => {
  try {
    const {
      title,
      description = '',
      category = 'Other',
      priority = 'Medium'
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        message: 'Ticket title is required.'
      });
    }

    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: 'Invalid category.'
      });
    }

    if (!PRIORITIES.includes(priority)) {
      return res.status(400).json({
        message: 'Invalid priority.'
      });
    }

    const status = 'Open';
    const requesterId = req.user.id;

    const connection = await pool.getConnection();
    let ticketId;

    try {
      await connection.beginTransaction();

      const [result] = await connection.query(
        `INSERT INTO tickets
          (title, description, category, status, priority, requester_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          String(title).trim(),
          String(description).slice(0, 10000),
          category,
          status,
          priority,
          requesterId
        ]
      );

      ticketId = result.insertId;

      await recordActivity(connection, {
        ticketId,
        actorId: requesterId,
        action: 'created',
        oldValue: null,
        newValue: JSON.stringify({
          title: String(title).trim(),
          status,
          priority
        })
      });

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    const [rows] = await pool.query(
      `SELECT t.*, u.name AS requester_name
       FROM tickets t
       LEFT JOIN users u ON u.id = t.requester_id
       WHERE t.id = ?`,
      [ticketId]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
});
// ========================================
// UPDATE TICKET
// Зөвхөн IT Support болон Admin
// ========================================

app.put(
  '/api/tickets/:id',
  authenticateToken,
  requireStaff,
  async (req, res, next) => {
    let connection;
    let transactionStarted = false;

    try {
      const id = Number(req.params.id);

      const {
        title,
        description = '',
        category,
        status,
        priority,
        requester_id = null
      } = req.body;

      if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
          message: 'Invalid ticket ID.'
        });
      }

      if (
        typeof title !== 'string' ||
        !title.trim() ||
        title.trim().length > 255
      ) {
        return res.status(400).json({
          message: 'Title must be between 1 and 255 characters.'
        });
      }

      if (
        typeof description !== 'string' ||
        description.length > 10000
      ) {
        return res.status(400).json({
          message: 'Description must not exceed 10000 characters.'
        });
      }

      if (
        !CATEGORIES.includes(category) ||
        !STATUSES.includes(status) ||
        !PRIORITIES.includes(priority)
      ) {
        return res.status(400).json({
          message: 'Invalid category, status, or priority.'
        });
      }

      let normalizedRequesterId = null;

      if (requester_id !== null) {
        normalizedRequesterId = Number(requester_id);

        if (
          !Number.isInteger(normalizedRequesterId) ||
          normalizedRequesterId < 1
        ) {
          return res.status(400).json({
            message: 'Invalid requester ID.'
          });
        }
      }

      connection = await pool.getConnection();
      await connection.beginTransaction();
      transactionStarted = true;

      const [beforeRows] = await connection.query(
        'SELECT * FROM tickets WHERE id = ? FOR UPDATE',
        [id]
      );

      if (!beforeRows.length) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(404).json({
          message: 'Ticket not found.'
        });
      }

      const before = beforeRows[0];

      if (normalizedRequesterId !== null) {
        const [users] = await connection.query(
          'SELECT id FROM users WHERE id = ?',
          [normalizedRequesterId]
        );

        if (!users.length) {
          await connection.rollback();
          transactionStarted = false;

          return res.status(400).json({
            message: 'Invalid requester.'
          });
        }
      }

      const updated = {
        title: title.trim(),
        description,
        category,
        status,
        priority,
        requester_id: normalizedRequesterId
      };

      await connection.query(
        `UPDATE tickets
         SET title = ?,
             description = ?,
             category = ?,
             status = ?,
             priority = ?,
             requester_id = ?
         WHERE id = ?`,
        [
          updated.title,
          updated.description,
          updated.category,
          updated.status,
          updated.priority,
          updated.requester_id,
          id
        ]
      );

      const fields = [
        'title',
        'description',
        'category',
        'status',
        'priority',
        'requester_id'
      ];

      for (const field of fields) {
        const oldValue =
          before[field] === null ? null : String(before[field]);

        const newValue =
          updated[field] === null ? null : String(updated[field]);

        if (oldValue !== newValue) {
          await recordActivity(connection, {
            ticketId: id,
            actorId: req.user.id,
            action: `updated_${field}`,
            oldValue,
            newValue
          });
        }
      }

      const [rows] = await connection.query(
        `SELECT t.*, u.name AS requester_name
         FROM tickets t
         LEFT JOIN users u ON u.id = t.requester_id
         WHERE t.id = ?`,
        [id]
      );

      await connection.commit();
      transactionStarted = false;

      return res.json(rows[0]);
    } catch (error) {
      if (connection && transactionStarted) {
        await connection.rollback();
        transactionStarted = false;
      }

      next(error);
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);

// ========================================
// UPDATE TICKET STATUS
// ========================================

app.patch(
  '/api/tickets/:id/status',
  authenticateToken,
  requireStaff,
  async (req, res, next) => {
    let connection;

    try {
      const id = Number(req.params.id);
      const { status } = req.body;

      if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
          message: 'Invalid ticket ID.'
        });
      }

      if (!STATUSES.includes(status)) {
        return res.status(400).json({
          message: 'Invalid status.'
        });
      }

      connection = await pool.getConnection();
      await connection.beginTransaction();

      const [beforeRows] = await connection.query(
        `SELECT status, requester_id, title
         FROM tickets
         WHERE id = ?
         FOR UPDATE`,
        [id]
      );

      if (!beforeRows.length) {
        await connection.rollback();

        return res.status(404).json({
          message: 'Ticket not found.'
        });
      }

      const ticket = beforeRows[0];
      const oldStatus = ticket.status;

      if (oldStatus !== status) {
        await connection.query(
          'UPDATE tickets SET status = ? WHERE id = ?',
          [status, id]
        );

        await recordActivity(connection, {
          ticketId: id,
          actorId: req.user.id,
          action: 'status_changed',
          oldValue: oldStatus,
          newValue: status
        });

        if (ticket.requester_id) {
          const message =
            `Your ticket "${ticket.title}" status changed from ${oldStatus} to ${status}.`;

          await connection.query(
            `INSERT INTO notifications
              (user_id, ticket_id, message)
             VALUES (?, ?, ?)`,
            [ticket.requester_id, id, message]
          );
        }
      }

      await connection.commit();

      res.json({
        message: 'Ticket status updated.',
        oldStatus,
        newStatus: status,
        notificationCreated:
          oldStatus !== status && Boolean(ticket.requester_id)
      });
    } catch (error) {
      if (connection) {
        await connection.rollback();
      }

      next(error);
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);

// ========================================
// DELETE TICKET
// Зөвхөн Admin
// ========================================

app.delete(
  '/api/tickets/:id',
  authenticateToken,
  requireAdmin,
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
          message: 'Invalid ticket ID.'
        });
      }

      const [result] = await pool.query(
        'DELETE FROM tickets WHERE id = ?',
        [id]
      );

      if (!result.affectedRows) {
        return res.status(404).json({
          message: 'Ticket not found.'
        });
      }

      res.json({
        message: 'Ticket deleted.'
      });
    } catch (error) {
      next(error);
    }
  }
);

// ========================================
// GET USERS
// IT Support болон Admin
// ========================================

app.get(
  '/api/users',
  authenticateToken,
  requireStaff,
  async (_req, res, next) => {
    try {
      const [rows] = await pool.query(
        `SELECT id, name, email, department, role, created_at
         FROM users
         ORDER BY id DESC`
      );

      res.json(rows);
    } catch (error) {
      next(error);
    }
  }
);

// ========================================
// CREATE USER
// Зөвхөн Admin
// ========================================

app.post(
  '/api/users',
  authenticateToken,
  requireAdmin,
  async (req, res, next) => {
    try {
      const {
        name,
        email,
        password,
        department = 'General',
        role = 'Employee'
      } = req.body;

      if (
        !name ||
        !String(name).trim() ||
        !email ||
        !String(email).trim() ||
        !password
      ) {
        return res.status(400).json({
          message: 'Name, email, and password are required.'
        });
      }

      if (String(password).length < 8) {
        return res.status(400).json({
          message: 'Password must contain at least 8 characters.'
        });
      }

      if (!ROLES.includes(role)) {
        return res.status(400).json({
          message: 'Invalid role.'
        });
      }

      const passwordHash = await bcrypt.hash(
        String(password),
        12
      );

      const [result] = await pool.query(
        `INSERT INTO users
          (name, email, department, role, password_hash)
         VALUES (?, ?, ?, ?, ?)`,
        [
          String(name).trim(),
          String(email).trim().toLowerCase(),
          department,
          role,
          passwordHash
        ]
      );

      const [rows] = await pool.query(
        `SELECT id, name, email, department, role, created_at
         FROM users
         WHERE id = ?`,
        [result.insertId]
      );

      res.status(201).json(rows[0]);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          message: 'This email is already registered.'
        });
      }

      next(error);
    }
  }
);

// ========================================
// DELETE USER
// Зөвхөн Admin
// ========================================

app.delete(
  '/api/users/:id',
  authenticateToken,
  requireAdmin,
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
          message: 'Invalid user ID.'
        });
      }

      if (id === req.user.id) {
        return res.status(400).json({
          message: 'You cannot delete your own account.'
        });
      }

      const [result] = await pool.query(
        'DELETE FROM users WHERE id = ?',
        [id]
      );

      if (!result.affectedRows) {
        return res.status(404).json({
          message: 'User not found.'
        });
      }

      res.json({
        message: 'User deleted.'
      });
    } catch (error) {
      next(error);
    }
  }
);
// ========================================
// NOTIFICATIONS API
// ========================================

// Хэрэглэгч өөрийн мэдэгдлүүдийг харах
app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const [notifications] = await pool.execute(
      `SELECT
        n.id,
        n.ticket_id,
        n.message,
        n.is_read,
        n.created_at
       FROM notifications n
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 50`,
      [req.user.id]
    );

    const unreadCount = notifications.filter(
      item => !item.is_read
    ).length;

    res.json({
      notifications,
      unreadCount
    });
  } catch (error) {
    console.error('Get notifications error:', error);

    res.status(500).json({
      message: 'Failed to load notifications.'
    });
  }
});

// Нэг мэдэгдлийг уншсан болгох
app.patch(
  '/api/notifications/:id/read',
  authenticateToken,
  async (req, res) => {
    try {
      const notificationId = Number(req.params.id);

      if (
        !Number.isInteger(notificationId) ||
        notificationId <= 0
      ) {
        return res.status(400).json({
          message: 'Invalid notification ID.'
        });
      }

      const [result] = await pool.execute(
        `UPDATE notifications
         SET is_read = TRUE
         WHERE id = ? AND user_id = ?`,
        [notificationId, req.user.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: 'Notification not found.'
        });
      }

      res.json({
        message: 'Notification marked as read.'
      });
    } catch (error) {
      console.error('Mark notification error:', error);

      res.status(500).json({
        message: 'Failed to update notification.'
      });
    }
  }
);

// Бүх мэдэгдлийг уншсан болгох
app.patch(
  '/api/notifications/read-all',
  authenticateToken,
  async (req, res) => {
    try {
      await pool.execute(
        `UPDATE notifications
         SET is_read = TRUE
         WHERE user_id = ?`,
        [req.user.id]
      );

      res.json({
        message: 'All notifications marked as read.'
      });
    } catch (error) {
      console.error('Mark all notifications error:', error);

      res.status(500).json({
        message: 'Failed to update notifications.'
      });
    }
  }
);

// ========================================
// ERROR HANDLER
// Бүх route-ийн дараа байрлана
// ========================================

app.use((error, _req, res, _next) => {
  console.error(error);

  if (error.message === 'Origin not allowed by CORS.') {
    return res.status(403).json({
      message: 'Origin not allowed.'
    });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      message: 'Request body is too large.'
    });
  }

  res.status(500).json({
    message: 'Server error. Check backend logs.'
  });
});

// ========================================
// START SERVER
// ========================================

app.listen(PORT, '0.0.0.0', () => {
  console.log(`IT Support API running on port ${PORT}`);
});