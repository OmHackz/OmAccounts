import { requireAuth } from "./guard.js";
import { get, post } from "./api.js";
import { initTheme } from "./theme.js";
import { AVATAR_COLORS, validatePassword, passwordStrength } from "./validators.js";
import { toast, setLoading, showFieldError, clearFieldError, openModal, closeModal } from "./ui.js";

const user = await requireAuth();
if (user) {
  initTheme();
  document.getElementById("displayName").value = user.displayName || "";
  let selectedColor = user.avatarColor;
  try {
    const profileData = await get(`/api/profile?u=${encodeURIComponent(user.username)}`);
    document.getElementById("displayName").value = profileData.profile.displayName || "";
    document.getElementById("bio").value = profileData.profile.bio || "";
    document.getElementById("bio-count").textContent =
      `${(profileData.profile.bio || "").length} / 160`;
    selectedColor = profileData.profile.avatarColor;
  } catch {}

  const swatches = document.getElementById("color-swatches");
  AVATAR_COLORS.forEach((color) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "color-swatch";
    button.setAttribute("aria-label", `Use avatar color ${color}`);
    button.dataset.avatar = String(AVATAR_COLORS.indexOf(color));
    if (color === selectedColor) button.classList.add("selected");
    button.addEventListener("click", () => {
      selectedColor = color;
      swatches.querySelectorAll("button").forEach((item) => item.classList.remove("selected"));
      button.classList.add("selected");
    });
    swatches.appendChild(button);
  });

  const bio = document.getElementById("bio");
  bio.addEventListener("input", () => document.getElementById("bio-count").textContent =
    `${bio.value.length} / 160`);

  document.getElementById("profile-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const displayName = document.getElementById("displayName").value.trim();
    const bioValue = bio.value.trim();
    if (!displayName || displayName.length > 30) {
      showFieldError(document.getElementById("displayName"), "Display name must be 1–30 characters.");
      return;
    }
    const button = document.getElementById("profile-submit");
    setLoading(button, true);
    try {
      const data = await post("/api/update", { action: "profile", displayName, bio: bioValue, avatarColor: selectedColor });
      Object.assign(user, data.user);
      toast("success", "Profile updated");
    } catch (error) {
      toast("error", error.message || "Could not update profile.");
    } finally {
      setLoading(button, false);
    }
  });

  document.querySelectorAll(".password-eye").forEach((button) => {
    button.addEventListener("click", () => {
      const input = button.closest(".input-wrap").querySelector("input");
      input.type = input.type === "password" ? "text" : "password";
    });
  });
  document.getElementById("newPassword").addEventListener("input", (event) => {
    document.getElementById("password-strength").dataset.score =
      String(passwordStrength(event.target.value));
  });
  document.getElementById("password-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    clearFieldError(document.getElementById("currentPassword"));
    clearFieldError(document.getElementById("newPassword"));
    clearFieldError(document.getElementById("confirmPassword"));
    const passwordError = validatePassword(newPassword, user.username) || validatePassword(newPassword, user.email);
    if (passwordError) {
      showFieldError(document.getElementById("newPassword"), passwordError);
      return;
    }
    if (newPassword !== confirmPassword) {
      showFieldError(document.getElementById("confirmPassword"), "Passwords do not match.");
      return;
    }
    const button = document.getElementById("password-submit");
    setLoading(button, true);
    try {
      await post("/api/update", { action: "password", currentPassword, newPassword });
      toast("success", "Password changed");
      document.getElementById("password-form").reset();
    } catch (error) {
      toast("error", error.message || "Could not change password.");
      if (error.field) showFieldError(document.getElementById(error.field), error.message);
    } finally {
      setLoading(button, false);
    }
  });

  async function logout() {
    await post("/api/logout", {}).catch(() => {});
    sessionStorage.setItem("om_signed_out", "1");
    location.assign("/landing");
  }
  document.getElementById("logout-button").addEventListener("click", logout);

  document.getElementById("delete-open").addEventListener("click", () => openModal("delete-dialog"));
  document.getElementById("delete-cancel").addEventListener("click", () => closeModal("delete-dialog"));
  const deletePassword = document.getElementById("delete-password");
  const deleteUsername = document.getElementById("delete-username");
  const deleteSubmit = document.getElementById("delete-submit");
  function syncDelete() {
    deleteSubmit.disabled = !deletePassword.value || deleteUsername.value.trim().toLowerCase() !== user.username;
  }
  deletePassword.addEventListener("input", syncDelete);
  deleteUsername.addEventListener("input", syncDelete);
  document.getElementById("delete-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    setLoading(deleteSubmit, true);
    try {
      await post("/api/update", {
        action: "delete",
        password: deletePassword.value,
        confirmUsername: deleteUsername.value.trim()
      });
      closeModal("delete-dialog");
      location.assign("/landing");
    } catch (error) {
      toast("error", error.message || "Could not delete account.");
      if (error.field) showFieldError(document.getElementById(error.field === "password" ? "delete-password" : "delete-username"), error.message);
    } finally {
      setLoading(deleteSubmit, false);
    }
  });
}
