const STORAGE_KEY = "dorm-marketplace-v1";
const CLAIM_WINDOW_MS = 45 * 1000;

const initialItems = [
  {
    id: 1,
    title: "Linear Algebra Textbook",
    category: "Books",
    pickupSpot: "Dorm B Lobby",
    price: 250,
    seller: "Neha",
    status: "available",
    claimedBy: null,
    claimExpiresAt: null,
    createdAt: Date.now(),
  },
  {
    id: 2,
    title: "Mini Desk Lamp",
    category: "Room",
    pickupSpot: "Dorm C Gate",
    price: 0,
    seller: "Arjun",
    status: "available",
    claimedBy: null,
    claimExpiresAt: null,
    createdAt: Date.now(),
  },
];

const dom = {
  activeUser: document.getElementById("activeUser"),
  activeRole: document.getElementById("activeRole"),
  listingForm: document.getElementById("listingForm"),
  runCollision: document.getElementById("runCollision"),
  collisionResult: document.getElementById("collisionResult"),
  itemsGrid: document.getElementById("itemsGrid"),
  activityFeed: document.getElementById("activityFeed"),
};

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return {
      nextId: 3,
      items: structuredClone(initialItems),
      activity: ["Seeded demo listings"],
    };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.items) || !Array.isArray(parsed.activity)) {
      throw new Error("Corrupt state");
    }
    return parsed;
  } catch (_err) {
    return {
      nextId: 3,
      items: structuredClone(initialItems),
      activity: ["State reset because storage was invalid"],
    };
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getActorName() {
  const trimmed = dom.activeUser.value.trim();
  return trimmed || "Anonymous Student";
}

function addActivity(state, text) {
  const stamp = new Date().toLocaleTimeString();
  state.activity.unshift(`${stamp} - ${text}`);
  state.activity = state.activity.slice(0, 20);
}

function withState(mutator) {
  const state = loadState();
  const result = mutator(state) || {};
  if (!Object.prototype.hasOwnProperty.call(result, "save") || result.save) {
    saveState(state);
  }
  return result;
}

function claimItem(itemId, buyerName) {
  return withState((state) => {
    const item = state.items.find((entry) => entry.id === itemId);
    if (!item) {
      return { ok: false, message: "Item not found" };
    }
    if (item.status !== "available") {
      return { ok: false, message: "Item is no longer available" };
    }

    item.status = "claimed";
    item.claimedBy = buyerName;
    item.claimExpiresAt = Date.now() + CLAIM_WINDOW_MS;
    addActivity(state, `${buyerName} claimed ${item.title}`);

    return { ok: true, message: "Claim successful" };
  });
}

function confirmHandoff(itemId) {
  const actor = getActorName();
  withState((state) => {
    const item = state.items.find((entry) => entry.id === itemId);
    if (!item || item.status !== "claimed") {
      return { save: false };
    }
    item.status = "sold";
    item.claimExpiresAt = null;
    addActivity(state, `${actor} confirmed handoff for ${item.title}`);
    return { ok: true };
  });
  render();
}

function sellerMarkSold(itemId) {
  const actor = getActorName();
  withState((state) => {
    const item = state.items.find((entry) => entry.id === itemId);
    if (!item || item.status === "sold" || item.status === "removed") {
      return { save: false };
    }
    item.status = "sold";
    item.claimExpiresAt = null;
    item.claimedBy = null;
    addActivity(
      state,
      `${actor} marked ${item.title} as sold (hallway sale override)`,
    );
    return { ok: true };
  });
  render();
}

function sellerForceRemove(itemId) {
  const actor = getActorName();
  withState((state) => {
    const item = state.items.find((entry) => entry.id === itemId);
    if (!item || item.status === "removed") {
      return { save: false };
    }
    item.status = "removed";
    item.claimExpiresAt = null;
    item.claimedBy = null;
    addActivity(state, `${actor} removed ${item.title} from marketplace`);
    return { ok: true };
  });
  render();
}

function expireClaims() {
  let changed = false;
  withState((state) => {
    const now = Date.now();
    state.items.forEach((item) => {
      if (
        item.status === "claimed" &&
        item.claimExpiresAt &&
        now >= item.claimExpiresAt
      ) {
        const buyer = item.claimedBy || "Buyer";
        item.status = "available";
        item.claimedBy = null;
        item.claimExpiresAt = null;
        addActivity(
          state,
          `Claim expired for ${item.title}; released from ${buyer}`,
        );
        changed = true;
      }
    });
  });

  if (changed) {
    render();
  }
}

function humanPrice(price) {
  return Number(price) > 0 ? `Rs ${price}` : "Free";
}

function statusPill(status) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return `<span class="pill ${status}">${label}</span>`;
}

function render() {
  const state = loadState();
  const actor = getActorName();
  const role = dom.activeRole.value;

  dom.itemsGrid.innerHTML = "";

  if (state.items.length === 0) {
    dom.itemsGrid.innerHTML =
      "<p class='meta'>No listings yet. Add your first one.</p>";
  }

  state.items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card";

    const remainingMs =
      item.status === "claimed" && item.claimExpiresAt
        ? Math.max(0, item.claimExpiresAt - Date.now())
        : 0;
    const remainingSec = Math.ceil(remainingMs / 1000);

    let actionHtml = "";
    if (item.status === "available" && role === "buyer") {
      actionHtml += `<button class="btn" data-action="claim" data-id="${item.id}">Claim Item</button>`;
    }

    if (item.status === "claimed") {
      actionHtml += `<button class="btn" data-action="handoff" data-id="${item.id}">Confirm Handoff</button>`;
    }

    if (role === "seller" && item.status !== "removed") {
      actionHtml += `<button class="btn warn" data-action="sold" data-id="${item.id}">Mark as Sold</button>`;
      actionHtml += `<button class="btn danger" data-action="remove" data-id="${item.id}">Force Remove</button>`;
    }

    card.innerHTML = `
      <h3>${item.title}</h3>
      <p class="meta">Category: ${item.category}</p>
      <p class="meta">Pickup: ${item.pickupSpot}</p>
      <p class="meta">Seller: ${item.seller}</p>
      <p class="meta">Price: ${humanPrice(item.price)}</p>
      <p class="meta">Status: ${statusPill(item.status)}</p>
      ${
        item.status === "claimed"
          ? `<p class="meta">Claimed by ${item.claimedBy || "Unknown"} | expires in ${remainingSec}s</p>`
          : ""
      }
      <div class="actions">${actionHtml}</div>
    `;

    dom.itemsGrid.appendChild(card);
  });

  dom.activityFeed.innerHTML = state.activity
    .map((entry) => `<li>${entry}</li>`)
    .join("");

  if (role === "buyer" && !actor) {
    dom.activeUser.value = "";
  }
}

function createListing(formEvent) {
  formEvent.preventDefault();
  const actor = getActorName();
  const formData = new FormData(dom.listingForm);

  const title = String(formData.get("title") || "").trim();
  const category = String(formData.get("category") || "").trim();
  const pickupSpot = String(formData.get("pickupSpot") || "").trim();
  const rawPrice = String(formData.get("price") || "").trim();

  const price = rawPrice === "" ? 0 : Number(rawPrice);
  if (!title || !category || !pickupSpot || Number.isNaN(price) || price < 0) {
    return;
  }

  withState((state) => {
    state.items.unshift({
      id: state.nextId,
      title,
      category,
      pickupSpot,
      price,
      seller: actor,
      status: "available",
      claimedBy: null,
      claimExpiresAt: null,
      createdAt: Date.now(),
    });
    state.nextId += 1;
    addActivity(state, `${actor} listed ${title}`);
  });

  dom.listingForm.reset();
  render();
}

function onGridClick(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const action = target.dataset.action;
  const id = Number(target.dataset.id);
  if (!action || Number.isNaN(id)) {
    return;
  }

  if (action === "claim") {
    const claimResult = claimItem(id, getActorName());
    if (!claimResult.ok) {
      dom.collisionResult.textContent = claimResult.message;
    }
    render();
    return;
  }

  if (action === "handoff") {
    confirmHandoff(id);
    return;
  }

  if (action === "sold") {
    sellerMarkSold(id);
    return;
  }

  if (action === "remove") {
    sellerForceRemove(id);
  }
}

async function runConcurrencyCollision() {
  const state = loadState();
  const firstAvailable = state.items.find(
    (item) => item.status === "available",
  );

  if (!firstAvailable) {
    dom.collisionResult.textContent = "No available item for collision test.";
    return;
  }

  const id = firstAvailable.id;

  // Simulate two users hitting claim nearly simultaneously with small random network delays.
  const concurrentClaim = (buyerName) => {
    const delay = 10 + Math.floor(Math.random() * 50);
    return new Promise((resolve) => {
      window.setTimeout(() => {
        resolve({ buyerName, ...claimItem(id, buyerName) });
      }, delay);
    });
  };

  const [r1, r2] = await Promise.all([
    concurrentClaim("Student-A"),
    concurrentClaim("Student-B"),
  ]);

  const winner = r1.ok ? r1.buyerName : r2.ok ? r2.buyerName : "none";
  dom.collisionResult.textContent =
    `Result: ${r1.buyerName}=${r1.ok ? "SUCCESS" : "FAILED"}, ` +
    `${r2.buyerName}=${r2.ok ? "SUCCESS" : "FAILED"}. Winner: ${winner}.`;

  render();
}

function boot() {
  dom.listingForm.addEventListener("submit", createListing);
  dom.itemsGrid.addEventListener("click", onGridClick);
  dom.runCollision.addEventListener("click", runConcurrencyCollision);
  dom.activeUser.addEventListener("input", render);
  dom.activeRole.addEventListener("change", render);

  // Keep claim expiry responsive in UI and logic.
  window.setInterval(() => {
    expireClaims();
    render();
  }, 1000);

  render();
}

boot();
