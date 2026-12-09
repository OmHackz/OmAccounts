import { get } from "./api.js";

try {
  const data = await get("/api/session");
  location.replace(data.loggedIn ? "/dashboard" : "/landing");
} catch {
  location.replace("/landing");
}
