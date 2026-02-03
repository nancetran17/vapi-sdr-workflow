const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");
const sessionButtons = document.querySelectorAll(".session-btn");
const sessions = document.querySelectorAll(".session");
const outboundTabs = document.querySelectorAll("[data-outbound]");
const outboundPanels = document.querySelectorAll("[data-outbound-panel]");
const leadSourceGroups = document.querySelectorAll("[data-lead-source]");
const modal = document.querySelector("[data-modal]");
const modalCancel = document.querySelector("[data-modal-cancel]");
const modalConfirm = document.querySelector("[data-modal-confirm]");
const currentLead = document.querySelector("[data-current-lead]");
const queueEl = document.querySelector("[data-queue]");
const nextLeadButton = document.querySelector("[data-next-lead]");

const storageKey = "vapi-sdr-console";
const storedState = JSON.parse(localStorage.getItem(storageKey) || "{}");

let pendingSourceSwitch = null;
let leadQueue = [
  "Finch AI — Rachel Thompson",
  "Vertex Health — Omar Shah",
  "Nova Retail — Erin Lo",
  "Echo Banking — Luis Morales",
];

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(storedState));
}

function setActiveTab(id) {
  tabPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.id === id);
  });
  tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === id);
  });
}

function setActiveSession(id) {
  sessions.forEach((section) => {
    section.classList.toggle("active", section.id === id);
  });
  sessionButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.session === id);
  });
}

function setOutboundChannel(id) {
  outboundPanels.forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.outboundPanel !== id);
  });
  outboundTabs.forEach((button) => {
    button.classList.toggle("active", button.dataset.outbound === id);
  });
}

function updateQueue() {
  if (!queueEl) return;
  queueEl.innerHTML = "";
  leadQueue.slice(0, 4).forEach((lead) => {
    const tag = document.createElement("span");
    tag.textContent = lead;
    queueEl.appendChild(tag);
  });
}

function nextLead() {
  if (leadQueue.length <= 1) return;
  leadQueue.push(leadQueue.shift());
  currentLead.textContent = leadQueue[0];
  updateQueue();
}

function setScore(scoreInput) {
  const name = scoreInput.dataset.score;
  const value = Number(scoreInput.value);
  const output = document.querySelector(`[data-score-value='${name}']`);
  const result = document.querySelector(`[data-score-result='${name}']`);
  const label = document.querySelector(`[data-sequence-label='${name}']`);
  output.textContent = value;
  const isEnterprise = value > 6;
  const sequenceText = isEnterprise ? "Enterprise Outreach Sequence" : "Disqualification Outreach Sequence";
  result.textContent = sequenceText;
  label.textContent = isEnterprise ? "Enterprise" : "Disqualification";
  result.style.borderColor = isEnterprise ? "rgba(30, 107, 90, 0.35)" : "rgba(201, 125, 36, 0.3)";
  result.style.background = isEnterprise ? "rgba(30, 107, 90, 0.12)" : "rgba(201, 125, 36, 0.1)";
  result.style.color = isEnterprise ? "#0f4a3c" : "#7a4a13";
}

function restoreInputs() {
  document.querySelectorAll("[data-store]").forEach((input) => {
    const key = input.dataset.store;
    const value = storedState[key];
    if (typeof value === "boolean") {
      input.checked = value;
    } else if (value !== undefined) {
      input.value = value;
    }
  });
}

function bindInputs() {
  document.querySelectorAll("[data-store]").forEach((input) => {
    const key = input.dataset.store;
    input.addEventListener("input", () => {
      storedState[key] = input.type === "checkbox" ? input.checked : input.value;
      saveState();
    });
    input.addEventListener("change", () => {
      storedState[key] = input.type === "checkbox" ? input.checked : input.value;
      saveState();
    });
  });
}

function addActionItem(text) {
  if (!text) return;
  const list = document.querySelector("[data-action-list]");
  const items = storedState.actionItems || [];
  items.push({ text, done: false });
  storedState.actionItems = items;
  saveState();
  renderActionItems();
  if (list) {
    list.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function renderActionItems() {
  const list = document.querySelector("[data-action-list]");
  if (!list) return;
  list.innerHTML = "";
  const items = storedState.actionItems || [];
  items.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "action-item";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = item.done;
    checkbox.addEventListener("change", () => {
      item.done = checkbox.checked;
      storedState.actionItems = items;
      saveState();
    });
    const span = document.createElement("span");
    span.textContent = item.text;
    li.appendChild(checkbox);
    li.appendChild(span);
    list.appendChild(li);
  });
}

function resetSection(section) {
  Object.keys(storedState)
    .filter((key) => key.startsWith(section))
    .forEach((key) => {
      storedState[key] = "";
    });
  if (section === "bulletin") {
    storedState.actionItems = [];
  }
  saveState();
  restoreInputs();
  renderActionItems();
}

function initLeadSources() {
  leadSourceGroups.forEach((group) => {
    const buttons = group.querySelectorAll(".sub-tab");
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const newSource = button.dataset.source;
        if (button.classList.contains("active")) return;
        pendingSourceSwitch = { group, newSource };
        modal.classList.add("active");
      });
    });
  });
}

function confirmSourceSwitch() {
  if (!pendingSourceSwitch) return;
  const { group, newSource } = pendingSourceSwitch;
  group.querySelectorAll(".sub-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.source === newSource);
  });
  const panels = group.parentElement.querySelectorAll("[data-source-panel]");
  panels.forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.sourcePanel !== newSource);
  });
  pendingSourceSwitch = null;
  modal.classList.remove("active");
}

function cancelSourceSwitch() {
  pendingSourceSwitch = null;
  modal.classList.remove("active");
}

function setupSearch() {
  const input = document.querySelector("[data-search-input]");
  const button = document.querySelector("[data-search-button]");
  const results = document.querySelector("[data-search-results]");

  function runSearch() {
    if (!results) return;
    const query = input.value.toLowerCase().trim();
    results.innerHTML = "";
    if (!query) {
      results.innerHTML = '<p class="muted">Results will appear here.</p>';
      return;
    }

    const matches = [];
    Object.entries(storedState).forEach(([key, value]) => {
      if (typeof value === "string" && value.toLowerCase().includes(query)) {
        matches.push({ key, value });
      }
    });

    if (!matches.length) {
      results.innerHTML = '<p class="muted">No matches found.</p>';
      return;
    }

    matches.forEach((match) => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `<p class="label">${match.key}</p><p>${match.value}</p>`;
      results.appendChild(card);
    });
  }

  button.addEventListener("click", runSearch);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      runSearch();
    }
  });
}

tabButtons.forEach((button) => {
  button.addEventListener("click", () => setActiveTab(button.dataset.tab));
});

sessionButtons.forEach((button) => {
  button.addEventListener("click", () => setActiveSession(button.dataset.session));
});

outboundTabs.forEach((button) => {
  button.addEventListener("click", () => setOutboundChannel(button.dataset.outbound));
});

document.querySelectorAll("[data-score]").forEach((input) => {
  input.addEventListener("input", () => setScore(input));
  setScore(input);
});

document.querySelectorAll("[data-apply-core]").forEach((button) => {
  button.addEventListener("click", () => {
    const scope = button.dataset.applyCore;
    const core = document.querySelector(`[data-store='${scope}-core']`).value;
    ["email", "linkedin", "call"].forEach((channel) => {
      const field = document.querySelector(`[data-store='${scope}-${channel}']`);
      field.value = core;
      storedState[`${scope}-${channel}`] = core;
    });
    saveState();
  });
});

document.querySelectorAll("[data-reset]").forEach((button) => {
  button.addEventListener("click", () => resetSection(button.dataset.reset));
});

const actionInput = document.querySelector("[data-action-input]");
const actionAdd = document.querySelector("[data-action-add]");
if (actionInput && actionAdd) {
  actionAdd.addEventListener("click", () => {
    addActionItem(actionInput.value.trim());
    actionInput.value = "";
  });
  actionInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addActionItem(actionInput.value.trim());
      actionInput.value = "";
    }
  });
}

modalCancel.addEventListener("click", cancelSourceSwitch);
modalConfirm.addEventListener("click", confirmSourceSwitch);
modal.addEventListener("click", (event) => {
  if (event.target === modal) cancelSourceSwitch();
});

if (nextLeadButton) {
  nextLeadButton.addEventListener("click", nextLead);
}

document.addEventListener("keydown", (event) => {
  const activePanel = document.querySelector(".tab-panel.active");
  const isWorkflow = activePanel && activePanel.id === "workflow";
  if (!isWorkflow) return;
  if (event.key === "Enter") {
    const tag = document.activeElement.tagName.toLowerCase();
    if (tag === "textarea" || tag === "input") return;
    nextLead();
  }
});

restoreInputs();
bindInputs();
renderActionItems();
updateQueue();
initLeadSources();
setupSearch();
