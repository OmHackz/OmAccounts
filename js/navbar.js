import { get, post } from "./api.js";
import { initials } from "./utils.js";
import { initTheme } from "./theme.js";

function themeSlider() {
  return `
    <button class="theme-slider" type="button" role="switch" aria-checked="false"
      aria-label="Dark mode" data-theme-switch>
      <i class="fa-solid fa-sun" aria-hidden="true"></i>
      <i class="fa-solid fa-moon" aria-hidden="true"></i>
      <span class="theme-knob" aria-hidden="true"></span>
    </button>`;
}

function logo() {
  return `<a class="nav-logo" href="/landing" aria-label="OmAccounts home">
    <span class="nav-logo-icon"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span>
    <span class="nav-wordmark"><span>Om</span>Accounts</span>
  </a>`;
}

export async function initNavbar() {
  const root = document.getElementById("navbar-root");
  if (!root) return;
  let user = null;
  try {
    const data = await get("/api/session");
    if (data.loggedIn) user = data.user;
  } catch {}

  root.innerHTML = `
    <nav class="floating-nav" aria-label="Main navigation">
      ${logo()}
      <div class="nav-links">
        <a href="/landing#home">Home</a>
        <a href="/landing#features">Features</a>
        <a href="/landing#how">How it works</a>
        <a href="/landing#faq">FAQ</a>
        <a href="/landing#developers">Developers</a>
      </div>
      <div class="nav-actions">
        ${themeSlider()}
        ${user ? `
          <div class="nav-account">
            <button class="avatar avatar-md nav-avatar" type="button" aria-haspopup="menu"
              aria-expanded="false" aria-label="Open account menu">${initials(user.displayName)}</button>
            <div class="account-menu" role="menu">
              <a href="/dashboard" role="menuitem"><i class="fa-solid fa-grid-2"></i> Dashboard</a>
              <a href="/@${encodeURIComponent(user.username)}" role="menuitem"><i class="fa-solid fa-user"></i> My profile</a>
              <a href="/settings" role="menuitem"><i class="fa-solid fa-gear"></i> Settings</a>
              <button type="button" role="menuitem" data-logout><i class="fa-solid fa-right-from-bracket"></i> Log out</button>
            </div>
          </div>` : `
          <a class="btn btn-ghost nav-login" href="/login">Login</a>
          <a class="btn btn-primary" href="/register">Register</a>`}
        <button class="hamburger btn btn-icon" type="button" aria-label="Open menu"
          aria-expanded="false" aria-controls="mobile-nav"><i class="fa-solid fa-bars"></i></button>
      </div>
      <div class="mobile-nav" id="mobile-nav">
        <a href="/landing#home">Home</a>
        <a href="/landing#features">Features</a>
        <a href="/landing#how">How it works</a>
        <a href="/landing#faq">FAQ</a>
        <a href="/landing#developers">Developers</a>
        ${themeSlider()}
        ${user ? `
          <a class="btn btn-ghost" href="/dashboard">Dashboard</a>
          <a class="btn btn-ghost" href="/@${encodeURIComponent(user.username)}">My profile</a>
          <button class="btn btn-danger" type="button" data-logout-mobile>Log out</button>` : `
          <a class="btn btn-ghost" href="/login">Login</a>
          <a class="btn btn-primary" href="/register">Register</a>`}
      </div>
    </nav>`;

  initTheme();
  const nav = root.querySelector(".floating-nav");
  const hamburger = root.querySelector(".hamburger");
  const mobile = root.querySelector(".mobile-nav");
  window.addEventListener("scroll", () => nav.classList.toggle("scrolled", window.scrollY > 20), { passive: true });

  hamburger.addEventListener("click", () => {
    const open = hamburger.getAttribute("aria-expanded") === "true";
    hamburger.setAttribute("aria-expanded", String(!open));
    mobile.classList.toggle("open", !open);
  });
  mobile.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    hamburger.setAttribute("aria-expanded", "false");
    mobile.classList.remove("open");
  }));

  const accountButton = root.querySelector(".nav-avatar");
  const menu = root.querySelector(".account-menu");
  if (accountButton && menu) {
    accountButton.addEventListener("click", () => {
      const open = accountButton.getAttribute("aria-expanded") === "true";
      accountButton.setAttribute("aria-expanded", String(!open));
      menu.classList.toggle("open", !open);
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".nav-account")) {
        menu.classList.remove("open");
        accountButton.setAttribute("aria-expanded", "false");
      }
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      hamburger.setAttribute("aria-expanded", "false");
      mobile.classList.remove("open");
      if (menu) menu.classList.remove("open");
      if (accountButton) accountButton.setAttribute("aria-expanded", "false");
    }
  });

  async function logout() {
    try { await post("/api/logout", {}); } catch {}
    try { sessionStorage.setItem("om_signed_out", "1"); } catch {}
    location.assign("/landing");
  }
  root.querySelectorAll("[data-logout], [data-logout-mobile]").forEach((button) =>
    button.addEventListener("click", logout));
}
