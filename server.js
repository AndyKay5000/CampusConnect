
require("dotenv").config();
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "campusconnect.json");

fs.mkdirSync(DATA_DIR, { recursive: true });

function loadData() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = { admins: [], events: [], announcements: [], nextId: 1 };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

let db = loadData();

function saveData() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

const username = process.env.ADMIN_USERNAME || "admin";
const password = process.env.ADMIN_PASSWORD || "ChangeThisPassword123!";

if (!db.admins.some(a => a.username === username)) {
  db.admins.push({
    id: db.nextId++,
    username,
    password_hash: bcrypt.hashSync(password, 12)
  });
  saveData();
}

const appSessionSecret =
  process.env.SESSION_SECRET || "development-only-change-this-secret";

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));

app.use(session({
  secret: appSessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 2 * 60 * 60 * 1000
  }
}));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false
});

const categories = ["Academic", "Career", "Sports", "Social", "Other"];
const clean = (v, max) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

const fail = (res, message, status = 400) =>
  res.status(status).json({ error: message });

const requireAdmin = (req, res, next) =>
  req.session.admin ? next() : fail(res, "Administrator login required.", 401);

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", app: "CampusConnect" })
);

app.get("/api/events", (req, res) => {
  const q = clean(req.query.q, 100).toLowerCase();
  const category = clean(req.query.category, 30);

  let events = db.events;

  if (q) {
    events = events.filter(e =>
      [e.title, e.description, e.location]
        .some(value => value.toLowerCase().includes(q))
    );
  }

  if (categories.includes(category)) {
    events = events.filter(e => e.category === category);
  }

  res.json([...events].sort((a, b) =>
    a.event_date.localeCompare(b.event_date)
  ));
});

app.get("/api/announcements", (req, res) => {
  res.json([...db.announcements].reverse());
});

app.post("/api/login", loginLimiter, (req, res) => {
  const user = clean(req.body.username, 60);
  const pass = typeof req.body.password === "string"
    ? req.body.password : "";

  const admin = db.admins.find(a => a.username === user);

  if (!admin || !bcrypt.compareSync(pass, admin.password_hash)) {
    return fail(res, "Invalid username or password.", 401);
  }

  req.session.regenerate(err => {
    if (err) return fail(res, "Could not start session.", 500);

    req.session.admin = { id: admin.id, username: admin.username };
    res.json({ authenticated: true, username: admin.username });
  });
});

app.get("/api/session", (req, res) =>
  res.json({
    authenticated: !!req.session.admin,
    username: req.session.admin?.username || null
  })
);

app.post("/api/logout", requireAdmin, (req, res) => {
  req.session.destroy(() => res.json({ loggedOut: true }));
});

app.post("/api/events", requireAdmin, (req, res) => {
  const title = clean(req.body.title, 100);
  const description = clean(req.body.description, 1000);
  const event_date = clean(req.body.event_date, 10);
  const location = clean(req.body.location, 120);
  const category = clean(req.body.category, 30);

  if (!title || !description ||
      !/^\d{4}-\d{2}-\d{2}$/.test(event_date) ||
      !location || !categories.includes(category)) {
    return fail(res, "Complete all fields with a valid date and category.");
  }

  const event = {
    id: db.nextId++,
    title,
    description,
    event_date,
    location,
    category
  };

  db.events.push(event);
  saveData();
  res.status(201).json(event);
});

app.delete("/api/events/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const index = db.events.findIndex(e => e.id === id);

  if (index === -1) return fail(res, "Event not found.", 404);

  db.events.splice(index, 1);
  saveData();
  res.json({ deleted: true });
});

app.post("/api/announcements", requireAdmin, (req, res) => {
  const title = clean(req.body.title, 100);
  const body = clean(req.body.body, 1500);

  if (!title || !body) {
    return fail(res, "Enter an announcement title and message.");
  }

  const announcement = {
    id: db.nextId++,
    title,
    body,
    created_at: new Date().toISOString()
  };

  db.announcements.push(announcement);
  saveData();
  res.status(201).json(announcement);
});

app.delete("/api/announcements/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const index = db.announcements.findIndex(a => a.id === id);

  if (index === -1) return fail(res, "Announcement not found.", 404);

  db.announcements.splice(index, 1);
  saveData();
  res.json({ deleted: true });
});

app.use(express.static(path.join(__dirname, "public")));

app.get("*", (req, res) =>
  res.sendFile(path.join(__dirname, "public", "index.html"))
);

app.listen(PORT, () =>
  console.log(`CampusConnect running at http://localhost:${PORT}`)
);
