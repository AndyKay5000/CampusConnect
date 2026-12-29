
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const fs = require("fs");
const { Pool } = require("pg");
const PgSession = require("connect-pg-simple")(session);

const app = express();
const PORT = Number(process.env.PORT || 3000);

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing from your .env file.");
}

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is missing from your .env file.");
}

app.set("trust proxy", 1);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "campusconnect.json");

const categories = ["Academic", "Career", "Sports", "Social", "Other"];

const clean = (v, max) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

const fail = (res, message, status = 400) =>
  res.status(status).json({ error: message });

const requireAdmin = (req, res, next) =>
  req.session.admin
    ? next()
    : fail(res, "Administrator login required.", 401);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false
});

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));

app.use(session({
  store: new PgSession({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: true
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 2 * 60 * 60 * 1000
  }
}));

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id SERIAL PRIMARY KEY,
      username VARCHAR(60) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title VARCHAR(100) NOT NULL,
      description VARCHAR(1000) NOT NULL,
      event_date DATE NOT NULL,
      location VARCHAR(120) NOT NULL,
      category VARCHAR(30) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id SERIAL PRIMARY KEY,
      title VARCHAR(100) NOT NULL,
      body VARCHAR(1500) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Import existing local records without overwriting database records.
  fs.mkdirSync(DATA_DIR, { recursive: true });

  if (fs.existsSync(DB_FILE)) {
    const local = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));

    for (const admin of local.admins || []) {
      await pool.query(
        `INSERT INTO admins (id, username, password_hash)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING`,
        [admin.id, admin.username, admin.password_hash]
      );
    }

    for (const event of local.events || []) {
      await pool.query(
        `INSERT INTO events
         (id, title, description, event_date, location, category)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [
          event.id,
          event.title,
          event.description,
          event.event_date,
          event.location,
          event.category
        ]
      );
    }

    for (const item of local.announcements || []) {
      await pool.query(
        `INSERT INTO announcements (id, title, body, created_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [item.id, item.title, item.body, item.created_at]
      );
    }

    // Keep generated IDs above the imported IDs.
    for (const table of ["admins", "events", "announcements"]) {
      await pool.query(
        `SELECT setval(
          pg_get_serial_sequence($1, 'id'),
          GREATEST(COALESCE((SELECT MAX(id) FROM ${table}), 1), 1)
        )`,
        [table]
      );
    }
  }

  // Create the configured administrator if not already present.
  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "ChangeThisPassword123!";

  const existing = await pool.query(
    "SELECT id FROM admins WHERE username = $1",
    [username]
  );

  if (existing.rowCount === 0) {
    const hash = await bcrypt.hash(password, 12);

    await pool.query(
      "INSERT INTO admins (username, password_hash) VALUES ($1, $2)",
      [username, hash]
    );
  }

  console.log("Neon database initialized successfully.");
}

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", app: "CampusConnect", database: "connected" });
  } catch (error) {
    console.error("Health check failed:", error);
    fail(res, "Database connection failed.", 500);
  }
});

app.get("/api/events", async (req, res) => {
  try {
    const q = clean(req.query.q, 100).toLowerCase();
    const category = clean(req.query.category, 30);

    let sql = `
      SELECT id, title, description,
             TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
             location, category
      FROM events
      WHERE (
        LOWER(title) LIKE $1
        OR LOWER(description) LIKE $1
        OR LOWER(location) LIKE $1
      )
    `;

    const values = [`%${q}%`];

    if (categories.includes(category)) {
      values.push(category);
      sql += " AND category = $2";
    }

    sql += " ORDER BY event_date ASC";

    const result = await pool.query(sql, values);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    fail(res, "Could not load events.", 500);
  }
});

app.get("/api/announcements", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM announcements ORDER BY created_at DESC"
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    fail(res, "Could not load announcements.", 500);
  }
});

app.post("/api/login", loginLimiter, async (req, res) => {
  try {
    const user = clean(req.body.username, 60);
    const pass = typeof req.body.password === "string"
      ? req.body.password : "";

    const result = await pool.query(
      "SELECT * FROM admins WHERE username = $1",
      [user]
    );

    const admin = result.rows[0];

    if (!admin || !(await bcrypt.compare(pass, admin.password_hash))) {
      return fail(res, "Invalid username or password.", 401);
    }

    req.session.regenerate(err => {
      if (err) return fail(res, "Could not start session.", 500);

      req.session.admin = {
        id: admin.id,
        username: admin.username
      };

      req.session.save(saveError => {
        if (saveError) return fail(res, "Could not save session.", 500);

        res.json({
          authenticated: true,
          username: admin.username
        });
      });
    });
  } catch (error) {
    console.error(error);
    fail(res, "Login failed.", 500);
  }
});

app.get("/api/session", (req, res) => {
  res.json({
    authenticated: !!req.session.admin,
    username: req.session.admin?.username || null
  });
});

app.post("/api/logout", requireAdmin, (req, res) => {
  req.session.destroy(err => {
    if (err) return fail(res, "Could not log out.", 500);
    res.clearCookie("connect.sid");
    res.json({ loggedOut: true });
  });
});

app.post("/api/events", requireAdmin, async (req, res) => {
  try {
    const title = clean(req.body.title, 100);
    const description = clean(req.body.description, 1000);
    const event_date = clean(req.body.event_date, 10);
    const location = clean(req.body.location, 120);
    const category = clean(req.body.category, 30);

    if (
      !title || !description ||
      !/^\d{4}-\d{2}-\d{2}$/.test(event_date) ||
      !location || !categories.includes(category)
    ) {
      return fail(res, "Complete all fields with a valid date and category.");
    }

    const result = await pool.query(
      `INSERT INTO events
       (title, description, event_date, location, category)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, title, description,
       TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
       location, category`,
      [title, description, event_date, location, category]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    fail(res, "Could not create event.", 500);
  }
});

app.delete("/api/events/:id", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
      return fail(res, "Invalid event ID.");
    }

    const result = await pool.query(
      "DELETE FROM events WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rowCount === 0) {
      return fail(res, "Event not found.", 404);
    }

    res.json({ deleted: true });
  } catch (error) {
    console.error(error);
    fail(res, "Could not delete event.", 500);
  }
});

app.post("/api/announcements", requireAdmin, async (req, res) => {
  try {
    const title = clean(req.body.title, 100);
    const body = clean(req.body.body, 1500);

    if (!title || !body) {
      return fail(res, "Enter an announcement title and message.");
    }

    const result = await pool.query(
      `INSERT INTO announcements (title, body)
       VALUES ($1, $2)
       RETURNING *`,
      [title, body]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    fail(res, "Could not publish announcement.", 500);
  }
});

app.delete("/api/announcements/:id", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
      return fail(res, "Invalid announcement ID.");
    }

    const result = await pool.query(
      "DELETE FROM announcements WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rowCount === 0) {
      return fail(res, "Announcement not found.", 404);
    }

    res.json({ deleted: true });
  } catch (error) {
    console.error(error);
    fail(res, "Could not delete announcement.", 500);
  }
});

app.use(express.static(path.join(__dirname, "public")));

app.get("*", (req, res) =>
  res.sendFile(path.join(__dirname, "public", "index.html"))
);

async function startServer() {
  try {
    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(`CampusConnect running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Could not start CampusConnect:", error);
    process.exit(1);
  }
}

startServer();
