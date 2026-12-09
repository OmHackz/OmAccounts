import { requireAuth } from "./guard.js";
import { post } from "./api.js";
import { initTheme } from "./theme.js";
import { initials, formatDate } from "./utils.js";
import { connectedApps } from "./apps.config.js";
import { AVATAR_COLORS } from "./validators.js";

const user = await requireAuth();
if (user) {
  initTheme();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  document.getElementById("dashboard-greeting").textContent = `${greeting}, ${user.displayName || user.username} 👋`;
  document.getElementById("dashboard-date").textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
  }).format(new Date());
  document.getElementById("member-since").textContent = formatDate(user.createdAt);
  const days = Math.max(0, Math.floor((Date.now() - new Date(user.createdAt).getTime()) / 86400000));
  document.getElementById("account-age").textContent = `${days} day${days === 1 ? "" : "s"}`;
  document.getElementById("public-profile-link").href = `/@${encodeURIComponent(user.username)}`;

  const summary = document.getElementById("profile-summary");
  summary.replaceChildren();
  const avatar = document.createElement("span");
  avatar.className = "avatar avatar-md";
  avatar.dataset.avatar = String(Math.max(0, AVATAR_COLORS.indexOf(user.avatarColor)));
  avatar.textContent = initials(user.displayName);
  const copy = document.createElement("div");
  const name = document.createElement("strong");
  name.textContent = user.displayName || user.username;
  const handle = document.createElement("p");
  handle.className = "muted";
  handle.textContent = `@${user.username}`;
  const edit = document.createElement("a");
  edit.className = "btn btn-ghost";
  edit.href = "/settings#profile";
  edit.textContent = "Edit profile";
  copy.append(name, handle, edit);
  summary.append(avatar, copy);

  let completeness = 0;
  const checks = [];
  if (user.displayName) { completeness += 34; checks.push(["Done", "Display name"]); }
  else checks.push(["Missing", "Display name"]);
  if (user.bio) { completeness += 33; checks.push(["Done", "Bio"]); }
  else checks.push(["Missing", "Bio"]);
  if (user.avatarColor && user.avatarColor !== "#6366f1") { completeness += 33; checks.push(["Done", "Custom avatar"]); }
  else checks.push(["Missing", "Custom avatar"]);
  document.getElementById("completeness-value").textContent = `${completeness}%`;
  document.getElementById("completeness-ring").dataset.completeness =
    completeness >= 100 ? "100" : completeness >= 67 ? "67" : completeness >= 34 ? "34" : "0";
  const checklist = document.getElementById("completeness-checklist");
  checklist.replaceChildren();
  checks.forEach(([status, label]) => {
    const item = document.createElement("li");
    item.textContent = `${status}: ${label}`;
    checklist.appendChild(item);
  });

  const appsGrid = document.getElementById("apps-grid");
  appsGrid.replaceChildren();
  connectedApps.forEach((app) => {
    const card = document.createElement("article");
    card.className = "app-card";
    const icon = document.createElement("span");
    icon.className = "app-card-icon";
    const iconElement = document.createElement("i");
    iconElement.className = app.icon;
    icon.appendChild(iconElement);
    const title = document.createElement("strong");
    title.textContent = app.name;
    const description = document.createElement("p");
    description.className = "muted";
    description.textContent = app.description;
    const link = document.createElement("a");
    link.className = "btn btn-ghost";
    link.href = app.url;
    link.textContent = "Open";
    card.append(icon, title, description, link);
    appsGrid.appendChild(card);
  });
  const hint = document.createElement("article");
  hint.className = "app-card";
  hint.innerHTML = '<span class="app-card-icon"><i class="fa-solid fa-plus"></i></span><strong>Add your app</strong><p class="muted">Add a subdomain app to this list.</p>';
  appsGrid.appendChild(hint);

  document.querySelectorAll("[data-dashboard-logout]").forEach((button) => {
    button.addEventListener("click", async () => {
      await post("/api/logout", {}).catch(() => {});
      sessionStorage.setItem("om_signed_out", "1");
      location.assign("/landing");
    });
  });
}
