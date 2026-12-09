const stackId = "toast-stack";

function ensureStack() {
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }
  return stack;
}

export function toast(type, message) {
  const stack = ensureStack();
  while (stack.children.length >= 3) stack.firstElementChild.remove();
  const item = document.createElement("div");
  item.className = `toast ${type}`;
  item.setAttribute("role", type === "error" ? "alert" : "status");
  const icon = document.createElement("i");
  icon.className = type === "error"
    ? "fa-solid fa-circle-exclamation"
    : type === "success"
      ? "fa-solid fa-circle-check"
      : "fa-solid fa-circle-info";
  icon.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.textContent = message;
  item.append(icon, text);
  stack.appendChild(item);
  window.setTimeout(() => item.remove(), 4000);
}

export function openModal(id) {
  const dialog = document.getElementById(id);
  if (dialog && typeof dialog.showModal === "function") dialog.showModal();
}

export function closeModal(id) {
  const dialog = document.getElementById(id);
  if (dialog && typeof dialog.close === "function") dialog.close();
}

export function setLoading(button, loading) {
  if (!button) return;
  button.disabled = loading;
  button.setAttribute("aria-busy", String(loading));
  button.classList.toggle("loading", loading);
}

export function showFieldError(input, message) {
  const field = input.closest(".field");
  if (field) {
    field.classList.remove("valid");
    field.classList.add("invalid");
  }
  input.setAttribute("aria-invalid", "true");
  const error = document.getElementById(input.getAttribute("aria-describedby"));
  if (error) error.textContent = message;
}

export function clearFieldError(input) {
  const field = input.closest(".field");
  if (field) field.classList.remove("invalid");
  input.removeAttribute("aria-invalid");
  const error = document.getElementById(input.getAttribute("aria-describedby"));
  if (error) error.textContent = "";
}
