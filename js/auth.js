import { post, get } from "./api.js";
import { redirectIfAuthed } from "./guard.js";
import { initNavbar } from "./navbar.js";
import { clearFieldError, showFieldError, toast, setLoading } from "./ui.js";
import {
  validateUsername,
  validateEmail,
  validatePassword,
  validateDob,
  passwordStrength
} from "./validators.js";
import { isSafeRedirect } from "./utils.js";

await initNavbar();

const registerForm = document.getElementById("register-form");
const loginForm = document.getElementById("login-form");

if (loginForm) await redirectIfAuthed();
if (registerForm) await redirectIfAuthed();

function preserveRedirect(linkId) {
  const link = document.getElementById(linkId);
  const redirect = new URLSearchParams(location.search).get("redirect");
  if (link && isSafeRedirect(redirect)) {
    link.href += `?redirect=${encodeURIComponent(redirect)}`;
  }
}
preserveRedirect("login-link");
preserveRedirect("register-link");

document.querySelectorAll(".password-eye").forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.closest(".input-wrap").querySelector("input");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.setAttribute("aria-label", show ? "Hide password" : "Show password");
    button.querySelector("i").className = show ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
  });
});

if (registerForm) {
  const dob = document.getElementById("dob");
  const today = new Date();
  const maxYear = today.getUTCFullYear() - 13;
  dob.max = `${maxYear}-${String(today.getUTCMonth() + 1).padStart(2, "0")}-${String(today.getUTCDate()).padStart(2, "0")}`;

  const password = document.getElementById("password");
  const strength = document.getElementById("password-strength");
  const strengthLabel = document.getElementById("strength-label");
  const labels = ["Weak", "Weak", "Fair", "Good", "Strong"];
  password.addEventListener("input", () => {
    const score = passwordStrength(password.value);
    strength.dataset.score = String(score);
    strengthLabel.textContent = labels[score];
  });

  const username = document.getElementById("username");
  let availabilityTimer;
  username.addEventListener("input", () => {
    clearTimeout(availabilityTimer);
    const status = document.getElementById("username-status");
    const error = validateUsername(username.value);
    if (error) {
      showFieldError(username, error);
      status.textContent = "";
      return;
    }
    status.textContent = "...";
    availabilityTimer = setTimeout(async () => {
      try {
        const data = await get(`/api/check?username=${encodeURIComponent(username.value.trim().toLowerCase())}`);
        if (data.available) {
          clearFieldError(username);
          username.closest(".field").classList.add("valid");
          status.textContent = "✓";
        } else {
          showFieldError(username, data.reason === "taken" ? "That username is already taken." : "That username is unavailable.");
          status.textContent = "!";
        }
      } catch {
        status.textContent = "";
      }
    }, 400);
  });

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    registerForm.querySelectorAll("input").forEach(clearFieldError);
    const values = Object.fromEntries(new FormData(registerForm).entries());
    values.username = values.username?.trim().toLowerCase() || "";
    values.email = values.email?.trim().toLowerCase() || "";
    let valid = true;
    const checks = [
      ["username", validateUsername(values.username)],
      ["email", validateEmail(values.email)],
      ["password", validatePassword(values.password, values.username) || validatePassword(values.password, values.email)],
      ["confirmPassword", values.password === values.confirmPassword ? null : "Passwords do not match."],
      ["dob", validateDob(values.dob)]
    ];
    checks.forEach(([name, error]) => {
      if (error) {
        valid = false;
        showFieldError(document.getElementById(name), error);
      }
    });
    if (!valid) return;

    const button = document.getElementById("register-submit");
    setLoading(button, true);
    try {
      await post("/api/register", {
        username: values.username,
        email: values.email,
        password: values.password,
        confirmPassword: values.confirmPassword,
        dob: values.dob,
        remember: document.getElementById("remember").checked
      });
      location.assign("/success?from=register");
    } catch (error) {
      toast("error", error.message || "Could not create your account.");
      if (error.field) showFieldError(document.getElementById(error.field), error.message);
    } finally {
      setLoading(button, false);
    }
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginForm.querySelectorAll("input").forEach(clearFieldError);
    const identifier = document.getElementById("identifier");
    const password = document.getElementById("password");
    const redirectParam = new URLSearchParams(location.search).get("redirect");
    const redirect = isSafeRedirect(redirectParam) ? redirectParam : "/dashboard";
    if (!identifier.value.trim() || !password.value) {
      if (!identifier.value.trim()) showFieldError(identifier, "Enter your email or username.");
      if (!password.value) showFieldError(password, "Enter your password.");
      return;
    }
    const button = document.getElementById("login-submit");
    setLoading(button, true);
    try {
      await post("/api/login", {
        identifier: identifier.value.trim(),
        password: password.value,
        remember: document.getElementById("remember").checked,
        redirect
      });
      location.assign(`/success?redirect=${encodeURIComponent(redirect)}`);
    } catch (error) {
      toast("error", error.code === "ACCOUNT_LOCKED"
        ? "Account temporarily locked. Try again in 15 minutes."
        : error.message || "Could not sign you in.");
      if (error.field) showFieldError(document.getElementById(error.field), error.message);
    } finally {
      setLoading(button, false);
    }
  });
}
