export async function get(path) {
  return request(path);
}

export async function post(path, body) {
  return request(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "omaccounts"
    },
    body: JSON.stringify(body)
  });
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(path, {
      credentials: "same-origin",
      ...options,
      signal: controller.signal
    });
    let payload;
    try {
      payload = await response.json();
    } catch {
      throw { code: "NETWORK_ERROR", message: "Could not reach OmAccounts. Please try again." };
    }
    if (!payload.ok) {
      throw payload.error || { code: "SERVER_ERROR", message: "Something went wrong." };
    }
    return payload.data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw { code: "NETWORK_ERROR", message: "The request took too long. Please try again." };
    }
    if (error?.code) throw error;
    throw { code: "NETWORK_ERROR", message: "Could not reach OmAccounts. Please try again." };
  } finally {
    window.clearTimeout(timeout);
  }
}
