
const $ = (s) => document.querySelector(s);

const dialog = $("#admin-dialog");
const statusBox = $("#status");

let eventsCache = [];
let announcementsCache = [];

$("#year").textContent = new Date().getFullYear();

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data;
}

function node(tag, className, text) {
  const el = document.createElement(tag);

  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;

  return el;
}

async function loadEvents() {
  const params = new URLSearchParams();

  if ($("#search").value.trim()) {
    params.set("q", $("#search").value.trim());
  }

  if ($("#category").value) {
    params.set("category", $("#category").value);
  }

  eventsCache = await api(`/api/events?${params}`);

  const host = $("#events-list");
  host.replaceChildren();

  if (!eventsCache.length) {
    host.append(
      node("p", "empty", "No events match your search yet.")
    );
    return;
  }

  eventsCache.forEach(e => {
    const card = node("article", "event-card");

    card.append(
      node("span", "tag", e.category),
      node("h3", "", e.title),
      node("p", "event-meta", `${e.event_date} · ${e.location}`),
      node("p", "", e.description)
    );

    host.append(card);
  });
}

async function loadAnnouncements() {
  announcementsCache = await api("/api/announcements");

  const host = $("#announcements-list");
  host.replaceChildren();

  if (!announcementsCache.length) {
    host.append(
      node("p", "empty", "There are no announcements yet.")
    );
    return;
  }

  announcementsCache.forEach(a => {
    const card = node("article", "announcement-card");

    card.append(
      node("h3", "", a.title),
      node("p", "", a.body)
    );

    host.append(card);
  });
}

async function refresh() {
  await Promise.all([
    loadEvents(),
    loadAnnouncements()
  ]);
}

function showStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.style.color = isError ? "#a32121" : "";
}

async function updateAdminView() {
  const session = await api("/api/session");

  $("#login-view").hidden = session.authenticated;
  $("#manage-view").hidden = !session.authenticated;

  if (session.authenticated) {
    await renderAdminItems();
  }
}

async function renderAdminItems() {
  const host = $("#admin-items");
  host.replaceChildren();

  const [events, announcements] = await Promise.all([
    api("/api/events"),
    api("/api/announcements")
  ]);

  const addRow = (label, id, type) => {
    const row = node("div", "admin-row");

    row.append(node("span", "", label));

    const button = node("button", "delete-button", "Delete");
    button.type = "button";

    button.addEventListener("click", async () => {
      if (!confirm(`Delete "${label}"?`)) return;

      try {
        await api(`/api/${type}/${id}`, {
          method: "DELETE"
        });

        showStatus("Item deleted.");

        await refresh();
        await renderAdminItems();

      } catch (e) {
        showStatus(e.message, true);
      }
    });

    row.append(button);
    host.append(row);
  };

  events.forEach(e =>
    addRow(`Event: ${e.title}`, e.id, "events")
  );

  announcements.forEach(a =>
    addRow(`Notice: ${a.title}`, a.id, "announcements")
  );

  if (!events.length && !announcements.length) {
    host.append(
      node("p", "muted", "No items to manage.")
    );
  }
}

// Event search
$("#search").addEventListener("input", () => {
  loadEvents().catch(e => showStatus(e.message, true));
});

// Event category filter
$("#category").addEventListener("change", () => {
  loadEvents().catch(e => showStatus(e.message, true));
});

// Open administrator panel
$("#admin-open").addEventListener("click", async () => {
  showStatus("");
  dialog.showModal();

  try {
    await updateAdminView();
  } catch (e) {
    showStatus(e.message, true);
  }
});

// Close administrator panel
$("#admin-close").addEventListener("click", () => {
  dialog.close();
});

// Close dialog when clicking outside its content
dialog.addEventListener("click", e => {
  if (e.target === dialog) {
    dialog.close();
  }
});

// Administrator login
$("#login-form").addEventListener("submit", async e => {
  e.preventDefault();

  const formElement = e.currentTarget;
  const form = new FormData(formElement);

  try {
    await api("/api/login", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });

    formElement.reset();

    showStatus("Signed in.");

    await updateAdminView();

  } catch (err) {
    showStatus(err.message, true);
  }
});

// Administrator logout
$("#logout").addEventListener("click", async () => {
  try {
    await api("/api/logout", {
      method: "POST"
    });

    showStatus("Logged out.");

    await updateAdminView();

  } catch (e) {
    showStatus(e.message, true);
  }
});

// Add event
$("#event-form").addEventListener("submit", async e => {
  e.preventDefault();

  const formElement = e.currentTarget;
  const form = new FormData(formElement);

  try {
    await api("/api/events", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });

    formElement.reset();

    showStatus("Event added.");

    await refresh();
    await renderAdminItems();

  } catch (err) {
    showStatus(err.message, true);
  }
});

// Publish announcement
$("#announcement-form").addEventListener("submit", async e => {
  e.preventDefault();

  const formElement = e.currentTarget;
  const form = new FormData(formElement);

  try {
    await api("/api/announcements", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });

    formElement.reset();

    showStatus("Announcement published.");

    await refresh();
    await renderAdminItems();

  } catch (err) {
    showStatus(err.message, true);
  }
});

// Load website content when the page opens
refresh().catch(e =>
  showStatus(`Could not load content: ${e.message}`, true)
);
