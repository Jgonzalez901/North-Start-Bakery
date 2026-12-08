const STORAGE_KEYS = {
  favorites: "nsb_favorites",
  category: "nsb_active_category",
  draftNote: "nsb_order_note"
};

const MENU_ITEMS = [
  { id: "country-sourdough", name: "Country Sourdough", category: "bread", price: 8.5, note: "Heritage wheat, 36-hour ferment" },
  { id: "seeded-rye", name: "Seeded Hearth Rye", category: "bread", price: 9.0, note: "Fresh-milled rye, toasted flax" },
  { id: "butter-croissant", name: "Butter Croissant", category: "pastry", price: 4.5, note: "Laminated daily before dawn" },
  { id: "cardamom-bun", name: "Cardamom Morning Bun", category: "pastry", price: 4.75, note: "Twisted brioche, freshly ground spice" },
  { id: "weekend-box", name: "Weekend Bread Box", category: "preorder", price: 24.0, note: "2 loaves + 2 pastries for Saturday pickup" }
];

const CATEGORY_LABELS = [
  { id: "all", label: "All Bakes" },
  { id: "bread", label: "Hearth Breads" },
  { id: "pastry", label: "Morning Pastries" },
  { id: "preorder", label: "Pre-Order Boxes" }
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getFavorites() {
  return readJson(STORAGE_KEYS.favorites, []);
}

function toggleFavorite(itemId) {
  const current = getFavorites();
  const updated = current.includes(itemId)
    ? current.filter((id) => id !== itemId)
    : [...current, itemId];

  writeJson(STORAGE_KEYS.favorites, updated);
  syncFavoritesSummary(updated);
  return updated;
}

function syncFavoritesSummary(favoriteIds) {
  const names = MENU_ITEMS
    .filter((item) => favoriteIds.includes(item.id))
    .map((item) => item.name);

  const note = names.length
    ? `Interested in: ${names.join(", ")}.`
    : "";

  localStorage.setItem(STORAGE_KEYS.draftNote, note);

  const summary = document.querySelector("#favorites-summary");
  if (summary) {
    summary.textContent = names.length
      ? `Saved for your order (${names.length}): ${names.join(", ")}`
      : "No saved items yet. Save a bake to pre-fill your order form.";
  }
}

function renderFilters(container, activeCategory, onSelect) {
  container.innerHTML = "";
  CATEGORY_LABELS.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = cat.label;
    btn.className = cat.id === activeCategory ? "filter-btn is-active" : "filter-btn";
    btn.setAttribute("aria-pressed", String(cat.id === activeCategory));
    btn.addEventListener("click", () => onSelect(cat.id));
    container.appendChild(btn);
  });
}

function renderMenu(container, activeCategory) {
  const favorites = getFavorites();
  const visible = activeCategory === "all"
    ? MENU_ITEMS
    : MENU_ITEMS.filter((item) => item.category === activeCategory);

  container.innerHTML = "";
  visible.forEach((item) => {
    const isSaved = favorites.includes(item.id);
    const card = document.createElement("article");
    card.className = "menu-card";
    card.innerHTML = `
      <h3>${item.name} — $${item.price.toFixed(2)}</h3>
      <p>${item.note}</p>
      <button type="button" class="save-btn" aria-pressed="${isSaved}">
        ${isSaved ? "Saved to Order" : "Save for Order"}
      </button>
    `;

    card.querySelector(".save-btn").addEventListener("click", () => {
      toggleFavorite(item.id);
      renderMenu(container, activeCategory);
    });

    container.appendChild(card);
  });
}

function initMenuFeature() {
  const filterWrap = document.querySelector("#menu-filters");
  const listWrap = document.querySelector("#menu-list");
  if (!filterWrap || !listWrap) return;

  let activeCategory = localStorage.getItem(STORAGE_KEYS.category) || "all";

  const update = (nextCategory) => {
    activeCategory = nextCategory;
    localStorage.setItem(STORAGE_KEYS.category, activeCategory);
    renderFilters(filterWrap, activeCategory, update);
    renderMenu(listWrap, activeCategory);
  };

  syncFavoritesSummary(getFavorites());
  update(activeCategory);
}

function setFieldError(input, message) {
  const errorEl = document.querySelector(`#${input.id}-error`);
  input.setAttribute("aria-invalid", message ? "true" : "false");
  if (errorEl) errorEl.textContent = message;
}

function validateOrderForm(form) {
  const nameInput = form.querySelector("#customer-name");
  const emailInput = form.querySelector("#customer-email");
  const messageInput = form.querySelector("#order-message");

  let valid = true;

  const name = nameInput.value.trim();
  if (name.length < 2) {
    setFieldError(nameInput, "Enter your name (at least 2 characters).");
    valid = false;
  } else {
    setFieldError(nameInput, "");
  }

  const email = emailInput.value.trim();
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) {
    setFieldError(emailInput, "Enter a valid email like alex@example.com.");
    valid = false;
  } else {
    setFieldError(emailInput, "");
  }

  const message = messageInput.value.trim();
  if (message.length < 10) {
    setFieldError(messageInput, "Add at least 10 characters (items, quantity, or pickup day).");
    valid = false;
  } else {
    setFieldError(messageInput, "");
  }

  return valid;
}

function initOrderForm() {
  const form = document.querySelector("#order-form");
  if (!form) return;

  const messageInput = form.querySelector("#order-message");
  const statusEl = document.querySelector("#form-status");
  const savedDraft = localStorage.getItem(STORAGE_KEYS.draftNote);

  if (savedDraft && messageInput && !messageInput.value.trim()) {
    messageInput.value = savedDraft;
  }

  if (messageInput) {
    messageInput.addEventListener("input", () => {
      localStorage.setItem(STORAGE_KEYS.draftNote, messageInput.value);
    });
  }

  form.setAttribute("novalidate", "");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validateOrderForm(form)) {
      if (statusEl) statusEl.textContent = "Fix the highlighted fields above—your entries are still here.";
      return;
    }

    if (statusEl) {
      statusEl.textContent = "Order inquiry validated and ready for North Star Bakery.";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initMenuFeature();
  initOrderForm();
});
