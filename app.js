const STORAGE_KEYS = {
  API_KEY: "midwest_table_api_key",
  PREFS: "midwest_table_prefs",
  MEAL_PLAN: "midwest_table_plan",
  DISLIKED: "midwest_table_disliked",
  GROCERY_CHECKS: "midwest_table_grocery_checks"
};

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const DEFAULT_PREFS = {
  model: "gemini-3.5-flash-lite",
  servings: 4,
  maxTime: "30",
  diet: "None (Classic Midwest)",
  dislikedIngredients: "",
  extraNotes: ""
};

let state = {
  apiKey: localStorage.getItem(STORAGE_KEYS.API_KEY) || "",
  prefs: { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(STORAGE_KEYS.PREFS) || "{}") },
  mealPlan: JSON.parse(localStorage.getItem(STORAGE_KEYS.MEAL_PLAN) || "[]"),
  dislikedRecipes: JSON.parse(localStorage.getItem(STORAGE_KEYS.DISLIKED) || "[]"),
  groceryChecks: JSON.parse(localStorage.getItem(STORAGE_KEYS.GROCERY_CHECKS) || "{}")
};

// DOM Elements
const els = {
  apiKeyStatusBtn: document.getElementById("apiKeyStatusBtn"),
  apiKeyStatusText: document.getElementById("apiKeyStatusText"),
  generatePlanBtn: document.getElementById("generatePlanBtn"),
  emptyGenerateBtn: document.getElementById("emptyGenerateBtn"),
  clearPlanBtn: document.getElementById("clearPlanBtn"),
  statusBanner: document.getElementById("statusBanner"),
  tabBtns: document.querySelectorAll(".tab-btn"),
  tabPanels: document.querySelectorAll(".tab-panel"),
  mealPlanEmpty: document.getElementById("mealPlanEmpty"),
  mealPlanGrid: document.getElementById("mealPlanGrid"),
  groceryEmpty: document.getElementById("groceryEmpty"),
  groceryCategories: document.getElementById("groceryCategories"),
  groceryCountBadge: document.getElementById("groceryCountBadge"),
  copyGroceryBtn: document.getElementById("copyGroceryBtn"),
  printGroceryBtn: document.getElementById("printGroceryBtn"),
  uncheckAllBtn: document.getElementById("uncheckAllBtn"),
  preferencesForm: document.getElementById("preferencesForm"),
  apiKeyInput: document.getElementById("apiKeyInput"),
  toggleApiKeyBtn: document.getElementById("toggleApiKeyBtn"),
  modelSelect: document.getElementById("modelSelect"),
  servingsInput: document.getElementById("servingsInput"),
  maxTimeSelect: document.getElementById("maxTimeSelect"),
  dietSelect: document.getElementById("dietSelect"),
  dislikedIngredientsInput: document.getElementById("dislikedIngredientsInput"),
  extraNotesInput: document.getElementById("extraNotesInput"),
  dislikedRecipesList: document.getElementById("dislikedRecipesList"),
  noDislikesMsg: document.getElementById("noDislikesMsg"),
  clearDislikesBtn: document.getElementById("clearDislikesBtn"),
  recipeModal: document.getElementById("recipeModal"),
  modalBackdrop: document.getElementById("modalBackdrop"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  modalDayBadge: document.getElementById("modalDayBadge"),
  modalTitle: document.getElementById("modalTitle"),
  modalMeta: document.getElementById("modalMeta"),
  modalDesc: document.getElementById("modalDesc"),
  modalIngredients: document.getElementById("modalIngredients"),
  modalInstructions: document.getElementById("modalInstructions")
};

function init() {
  bindEvents();
  syncPrefsForm();
  renderAll();
}

function bindEvents() {
  els.tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  els.apiKeyStatusBtn.addEventListener("click", () => switchTab("preferences"));
  els.generatePlanBtn.addEventListener("click", handleGenerateWeek);
  els.emptyGenerateBtn.addEventListener("click", handleGenerateWeek);
  els.clearPlanBtn.addEventListener("click", () => {
    state.mealPlan = [];
    state.groceryChecks = {};
    saveState();
    renderAll();
    showStatus("Meal plan cleared.", "success");
  });

  els.toggleApiKeyBtn.addEventListener("click", () => {
    const isPassword = els.apiKeyInput.type === "password";
    els.apiKeyInput.type = isPassword ? "text" : "password";
    els.toggleApiKeyBtn.textContent = isPassword ? "Hide" : "Show";
  });

  els.preferencesForm.addEventListener("submit", (e) => {
    e.preventDefault();
    state.apiKey = els.apiKeyInput.value.trim();
    state.prefs = {
      model: els.modelSelect.value,
      servings: Number(els.servingsInput.value) || 4,
      maxTime: els.maxTimeSelect.value,
      diet: els.dietSelect.value,
      dislikedIngredients: els.dislikedIngredientsInput.value.trim(),
      extraNotes: els.extraNotesInput.value.trim()
    };
    saveState();
    renderApiKeyStatus();
    showStatus("Preferences saved!", "success");
  });

  els.clearDislikesBtn.addEventListener("click", () => {
    state.dislikedRecipes = [];
    saveState();
    renderDislikes();
  });

  els.copyGroceryBtn.addEventListener("click", copyGroceryList);
  els.printGroceryBtn.addEventListener("click", () => window.print());
  els.uncheckAllBtn.addEventListener("click", () => {
    state.groceryChecks = {};
    saveState();
    renderGroceryList();
  });

  els.closeModalBtn.addEventListener("click", closeModal);
  els.modalBackdrop.addEventListener("click", closeModal);
}

function switchTab(tabName) {
  els.tabBtns.forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  els.tabPanels.forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
  localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(state.prefs));
  localStorage.setItem(STORAGE_KEYS.MEAL_PLAN, JSON.stringify(state.mealPlan));
  localStorage.setItem(STORAGE_KEYS.DISLIKED, JSON.stringify(state.dislikedRecipes));
  localStorage.setItem(STORAGE_KEYS.GROCERY_CHECKS, JSON.stringify(state.groceryChecks));
}

function syncPrefsForm() {
  els.apiKeyInput.value = state.apiKey;
  els.modelSelect.value = state.prefs.model;
  els.servingsInput.value = state.prefs.servings;
  els.maxTimeSelect.value = state.prefs.maxTime;
  els.dietSelect.value = state.prefs.diet;
  els.dislikedIngredientsInput.value = state.prefs.dislikedIngredients;
  els.extraNotesInput.value = state.prefs.extraNotes;
}

function showStatus(message, type = "info") {
  els.statusBanner.textContent = message;
  els.statusBanner.className = `status-banner ${type}`;
  els.statusBanner.classList.remove("hidden");
  if (type === "success") {
    setTimeout(() => els.statusBanner.classList.add("hidden"), 4000);
  }
}

function setLoading(isLoading, message = "") {
  els.generatePlanBtn.disabled = isLoading;
  els.emptyGenerateBtn.disabled = isLoading;
  if (isLoading) {
    showStatus(message || "Asking Gemini for Midwest recipes...", "info");
  }
}

function renderAll() {
  renderApiKeyStatus();
  renderMealPlan();
  renderGroceryList();
  renderDislikes();
}

function renderApiKeyStatus() {
  if (state.apiKey) {
    els.apiKeyStatusText.textContent = "Ready";
  } else {
    els.apiKeyStatusText.textContent = "Not Set";
  }
}

function buildPrompt({ singleDay = null, currentPlanTitles = [] } = {}) {
  const { servings, maxTime, diet, dislikedIngredients, extraNotes } = state.prefs;
  const dislikedList = [...state.dislikedRecipes, ...currentPlanTitles].filter(Boolean);

  const countText = singleDay
    ? `1 easy-to-make dinner recipe for ${singleDay}`
    : `a 7-day dinner meal plan (Monday through Sunday)`;

  return `You are a helpful home-cooking assistant specializing in the American Midwest food region (comforting, approachable, practical weeknight meals using common grocery store ingredients).

Create ${countText}.
Requirements:
- Servings: ${servings}
- Total prep + cook time: ${maxTime} minutes or less
- Dietary style: ${diet}
- Disliked ingredients to AVOID completely: ${dislikedIngredients || "None"}
- Extra notes: ${extraNotes || "None"}
- Do NOT suggest any of these disliked or already-planned recipes: ${dislikedList.length ? dislikedList.join(", ") : "None"}

Return ONLY valid JSON matching this exact structure (no markdown code fences):
{
  "meals": [
    {
      "day": "Monday",
      "title": "Recipe Name",
      "timeMinutes": 25,
      "description": "Short 1-sentence appetizing description.",
      "ingredients": [
        { "item": "ground beef", "amount": "1 lb", "category": "Meat & Seafood" }
      ],
      "instructions": [
        "Step 1...",
        "Step 2..."
      ]
    }
  ]
}

Use only these categories for ingredients: "Produce", "Meat & Seafood", "Dairy & Eggs", "Pantry & Dry Goods", "Frozen & Other".`;
}

async function callGemini(prompt) {
  if (!state.apiKey) {
    switchTab("preferences");
    throw new Error("Please enter your free Gemini API key in Preferences first.");
  }

  const model = state.prefs.model || "gemini-3.5-flash-lite";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(state.apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.8
      }
    })
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    const msg = errData?.error?.message || `Gemini API error (${response.status})`;
    throw new Error(msg);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response. Please try again.");
  }

  const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleaned);
}

async function handleGenerateWeek() {
  try {
    setLoading(true, "Generating your 7-day Midwest meal plan with Gemini...");
    const result = await callGemini(buildPrompt());
    if (!Array.isArray(result.meals) || result.meals.length === 0) {
      throw new Error("Unexpected response format from Gemini.");
    }
    state.mealPlan = result.meals.slice(0, 7).map((m, idx) => ({
      ...m,
      day: m.day || DAYS[idx]
    }));
    state.groceryChecks = {};
    saveState();
    renderAll();
    showStatus("Your weekly Midwest meal plan and grocery list are ready!", "success");
  } catch (err) {
    showStatus(err.message, "error");
  } finally {
    setLoading(false);
  }
}

async function handleSwapMeal(index, markDisliked = false) {
  const meal = state.mealPlan[index];
  if (!meal) return;

  if (markDisliked && !state.dislikedRecipes.includes(meal.title)) {
    state.dislikedRecipes.push(meal.title);
    saveState();
    renderDislikes();
  }

  try {
    setLoading(true, `Finding a new ${meal.day} recipe...`);
    const currentTitles = state.mealPlan.map((m) => m.title);
    const result = await callGemini(buildPrompt({ singleDay: meal.day, currentPlanTitles: currentTitles }));
    if (Array.isArray(result.meals) && result.meals[0]) {
      state.mealPlan[index] = { ...result.meals[0], day: meal.day };
      saveState();
      renderAll();
      showStatus(
        markDisliked
          ? `Removed "${meal.title}" and swapped in "${state.mealPlan[index].title}".`
          : `Swapped in "${state.mealPlan[index].title}" for ${meal.day}.`,
        "success"
      );
    }
  } catch (err) {
    showStatus(err.message, "error");
  } finally {
    setLoading(false);
  }
}

function renderMealPlan() {
  if (!state.mealPlan.length) {
    els.mealPlanEmpty.classList.remove("hidden");
    els.mealPlanGrid.classList.add("hidden");
    els.mealPlanGrid.innerHTML = "";
    return;
  }

  els.mealPlanEmpty.classList.add("hidden");
  els.mealPlanGrid.classList.remove("hidden");
  els.mealPlanGrid.innerHTML = "";

  state.mealPlan.forEach((meal, index) => {
    const card = document.createElement("article");
    card.className = "meal-card";
    card.innerHTML = `
      <div>
        <span class="day-badge">${escapeHtml(meal.day)}</span>
        <h3>${escapeHtml(meal.title)}</h3>
        <div class="meal-meta">⏱️ ${escapeHtml(String(meal.timeMinutes || 30))} mins • 🍽️ ${state.prefs.servings} servings</div>
        <p class="meal-desc">${escapeHtml(meal.description || "")}</p>
      </div>
      <div class="meal-actions">
        <button class="btn btn-secondary btn-sm view-btn" type="button">📖 Recipe</button>
        <button class="btn btn-ghost btn-sm swap-btn" type="button">🔄 Swap</button>
        <button class="btn btn-danger-ghost btn-sm dislike-btn" type="button">👎 Dislike</button>
      </div>
    `;

    card.querySelector(".view-btn").addEventListener("click", () => openModal(meal));
    card.querySelector(".swap-btn").addEventListener("click", () => handleSwapMeal(index, false));
    card.querySelector(".dislike-btn").addEventListener("click", () => handleSwapMeal(index, true));
    els.mealPlanGrid.appendChild(card);
  });
}

function buildGroceryData() {
  const categories = {};
  state.mealPlan.forEach((meal) => {
    (meal.ingredients || []).forEach((ing) => {
      const cat = ing.category || "Frozen & Other";
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push({
        key: `${cat}::${ing.item}::${ing.amount}`.toLowerCase(),
        label: `${ing.amount ? ing.amount + " " : ""}${ing.item}`
      });
    });
  });
  return categories;
}

function renderGroceryList() {
  const categories = buildGroceryData();
  const catNames = Object.keys(categories);
  const totalItems = catNames.reduce((sum, c) => sum + categories[c].length, 0);
  els.groceryCountBadge.textContent = String(totalItems);

  if (!totalItems) {
    els.groceryEmpty.classList.remove("hidden");
    els.groceryCategories.classList.add("hidden");
    els.groceryCategories.innerHTML = "";
    return;
  }

  els.groceryEmpty.classList.add("hidden");
  els.groceryCategories.classList.remove("hidden");
  els.groceryCategories.innerHTML = "";

  catNames.forEach((cat) => {
    const card = document.createElement("div");
    card.className = "grocery-card";
    const listHtml = categories[cat]
      .map((item, idx) => {
        const checked = !!state.groceryChecks[item.key];
        const id = `groc-${cat.replace(/\W+/g, "")}-${idx}`;
        return `
          <li class="grocery-item ${checked ? "checked" : ""}">
            <input type="checkbox" id="${id}" data-key="${escapeHtml(item.key)}" ${checked ? "checked" : ""} />
            <label for="${id}">${escapeHtml(item.label)}</label>
          </li>
        `;
      })
      .join("");

    card.innerHTML = `<h3>${escapeHtml(cat)}</h3><ul class="grocery-list">${listHtml}</ul>`;
    card.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const key = e.target.dataset.key;
        state.groceryChecks[key] = e.target.checked;
        saveState();
        e.target.closest(".grocery-item").classList.toggle("checked", e.target.checked);
      });
    });
    els.groceryCategories.appendChild(card);
  });
}

function copyGroceryList() {
  const categories = buildGroceryData();
  const lines = [];
  Object.entries(categories).forEach(([cat, items]) => {
    lines.push(`\n${cat}:`);
    items.forEach((i) => lines.push(`- ${i.label}`));
  });
  navigator.clipboard.writeText(lines.join("\n").trim()).then(() => {
    showStatus("Grocery list copied to clipboard!", "success");
  });
}

function renderDislikes() {
  els.dislikedRecipesList.innerHTML = "";
  if (!state.dislikedRecipes.length) {
    els.noDislikesMsg.classList.remove("hidden");
    return;
  }
  els.noDislikesMsg.classList.add("hidden");
  state.dislikedRecipes.forEach((title, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${escapeHtml(title)}</span>
      <button class="btn btn-ghost btn-sm" type="button">Restore</button>
    `;
    li.querySelector("button").addEventListener("click", () => {
      state.dislikedRecipes.splice(idx, 1);
      saveState();
      renderDislikes();
    });
    els.dislikedRecipesList.appendChild(li);
  });
}

function openModal(meal) {
  els.modalDayBadge.textContent = meal.day;
  els.modalTitle.textContent = meal.title;
  els.modalMeta.textContent = `⏱️ ${meal.timeMinutes || 30} mins • 🍽️ ${state.prefs.servings} servings`;
  els.modalDesc.textContent = meal.description || "";
  els.modalIngredients.innerHTML = (meal.ingredients || [])
    .map((i) => `<li>${escapeHtml((i.amount ? i.amount + " " : "") + i.item)}</li>`)
    .join("");
  els.modalInstructions.innerHTML = (meal.instructions || [])
    .map((step) => `<li>${escapeHtml(step)}</li>`)
    .join("");
  els.recipeModal.classList.remove("hidden");
}

function closeModal() {
  els.recipeModal.classList.add("hidden");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

init();
