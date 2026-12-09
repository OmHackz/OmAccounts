import { get } from "./api.js";
import { initNavbar } from "./navbar.js";
import { formatDate, initials } from "./utils.js";
import { toast } from "./ui.js";
import { connectedApps } from "./apps.config.js";
import { AVATAR_COLORS } from "./validators.js";

await initNavbar();
const username = decodeURIComponent(location.pathname.replace(/^\/@/, ""));
const card = document.getElementById("profile-card");

async function load() {
  try {
    const data = await get(`/api/profile?u=${encodeURIComponent(username)}`);
    render(data.profile);
  } catch (error) {
    if (error.code === "USER_NOT_FOUND") renderNotFound(username);
    else {
      card.innerHTML = '<div class="profile-empty"><h1>Profile unavailable</h1><p class="muted">Please try again later.</p><a class="btn btn-primary" href="/landing">Go home</a></div>';
    }
  } finally {
    card.setAttribute("aria-busy", "false");
  }
}

function render(profile) {
  document.title = `${profile.displayName} (@${profile.username}) - OmAccounts`;
  const meta = document.querySelector('meta[name="description"]');
  meta.setAttribute("content", `${profile.displayName}'s public OmAccounts profile.`);
  const banner = document.createElement("div");
  banner.className = "profile-banner";
  banner.dataset.avatar = String(Math.max(0, AVATAR_COLORS.indexOf(profile.avatarColor)));
  const content = document.createElement("div");
  content.className = "profile-content";
  const avatarWrap = document.createElement("div");
  avatarWrap.className = "profile-avatar-wrap";
  const avatar = document.createElement("span");
  avatar.className = "avatar avatar-lg";
  avatar.dataset.avatar = String(Math.max(0, AVATAR_COLORS.indexOf(profile.avatarColor)));
  avatar.textContent = initials(profile.displayName);
  avatarWrap.appendChild(avatar);

  const nameRow = document.createElement("div");
  nameRow.className = "profile-name-row";
  const name = document.createElement("h1");
  name.textContent = profile.displayName;
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.innerHTML = '<i class="fa-solid fa-circle-check"></i> OmAccounts Member';
  nameRow.append(name, badge);
  const handle = document.createElement("div");
  handle.className = "profile-username";
  const handleText = document.createElement("span");
  handleText.textContent = `@${profile.username}`;
  const copyHandle = document.createElement("button");
  copyHandle.className = "btn btn-icon";
  copyHandle.type = "button";
  copyHandle.setAttribute("aria-label", "Copy profile link");
  copyHandle.innerHTML = '<i class="fa-solid fa-copy"></i>';
  handle.append(handleText, copyHandle);
  const bio = document.createElement("p");
  bio.className = "profile-bio";
  bio.textContent = profile.bio || "This member hasn't added a bio yet.";

  const chips = document.createElement("div");
  chips.className = "profile-chips";
  chips.innerHTML = `<span class="badge"><i class="fa-solid fa-calendar"></i> Joined ${escapeText(formatDate(profile.createdAt))}</span><span class="badge"><i class="fa-solid fa-tag"></i> Member #${profile.memberNumber}</span><span class="badge"><i class="fa-solid fa-globe"></i> account.omhackz.top/@${escapeText(profile.username)}</span>`;
  const stats = document.createElement("div");
  stats.className = "profile-stats";
  const days = Math.max(0, Math.floor((Date.now() - new Date(profile.createdAt).getTime()) / 86400000));
  stats.innerHTML = `<div class="profile-stat"><strong>${days}</strong><br><span class="muted">Days as member</span></div><div class="profile-stat"><strong>#${profile.memberNumber}</strong><br><span class="muted">Member number</span></div><div class="profile-stat"><strong>${connectedApps.length}</strong><br><span class="muted">Configured apps</span></div>`;
  const actions = document.createElement("div");
  actions.className = "profile-actions";
  const copy = document.createElement("button");
  copy.className = "btn btn-primary";
  copy.type = "button";
  copy.innerHTML = '<i class="fa-solid fa-link"></i> Copy profile link';
  const share = document.createElement("button");
  share.className = "btn btn-ghost";
  share.type = "button";
  share.innerHTML = '<i class="fa-solid fa-share-nodes"></i> Share';
  if (!navigator.share) share.hidden = true;
  actions.append(copy, share);
  if (profile.isSelf) {
    const edit = document.createElement("a");
    edit.className = "btn btn-ghost";
    edit.href = "/settings";
    edit.innerHTML = '<i class="fa-solid fa-pencil"></i> Edit profile';
    actions.appendChild(edit);
  }
  content.append(avatarWrap, nameRow, handle, bio, chips, stats, actions);
  card.replaceChildren(banner, content);

  const url = location.href;
  copyHandle.addEventListener("click", () => copyLink(url));
  copy.addEventListener("click", () => copyLink(url));
  share.addEventListener("click", () => navigator.share({ title: document.title, url }).catch(() => {}));
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;" }[char]));
}

async function copyLink(url) {
  try {
    await navigator.clipboard.writeText(url);
    toast("success", "Profile link copied");
  } catch {
    toast("error", "Could not copy the profile link");
  }
}

function renderNotFound(name) {
  card.className = "profile-card";
  card.innerHTML = '<div class="profile-empty"><span class="avatar avatar-lg"><i class="fa-solid fa-user-slash"></i></span><h1>No user called @' +
    escapeText(name) + '</h1><p class="muted">The account may have been deleted or the username may be incorrect.</p><a class="btn btn-primary" href="/landing">Go home</a> <a class="btn btn-ghost" href="/register">Create your account</a></div>';
  document.title = "User not found - OmAccounts";
}

await load();
