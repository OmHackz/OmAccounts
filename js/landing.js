import { initNavbar } from "./navbar.js";
import { toast } from "./ui.js";

await initNavbar();

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

document.querySelectorAll(".faq-question").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".faq-item");
    const open = item.classList.toggle("open");
    button.setAttribute("aria-expanded", String(open));
  });
});

const copyButton = document.querySelector(".copy-code");
copyButton?.addEventListener("click", async () => {
  const code = document.querySelector(".code-card code")?.textContent || "";
  try {
    await navigator.clipboard.writeText(code);
    toast("success", "SDK example copied");
  } catch {
    toast("error", "Could not copy the example");
  }
});

const signedOut = sessionStorage.getItem("om_signed_out");
if (signedOut) {
  sessionStorage.removeItem("om_signed_out");
  toast("success", "You've been signed out");
}
