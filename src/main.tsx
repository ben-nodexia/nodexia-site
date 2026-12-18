import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./theme.css";
import App from "./App";
import KivuStore from "./pages/KivuStore";
import CeiUcb from "./pages/CeiUcb";
import Mboka from "./pages/Mboka";
import Kazilangu from "./pages/Kazilangu";
import NewsletterPage from "./pages/NewsletterPage";
import AdminPage from "./pages/AdminPage";

// Sous-domaine admin.nodexia.cv (ou mail.nodexia.cv, /admin, /mail) -> Portail Admin (Commandes + 20 boîtes + Newsletter).
const path = window.location.pathname.replace(/\/+$/, "");
const host = window.location.hostname.toLowerCase();
const isAdminPortal =
  host.startsWith("admin.") ||
  host.startsWith("mail.") ||
  path === "/admin" ||
  path.startsWith("/admin/") ||
  path === "/mail" ||
  path.startsWith("/mail/");

const Page = isAdminPortal
  ? AdminPage
  : path === "/newsletter" || path.startsWith("/newsletter/")
  ? NewsletterPage
  : path === "/projets/kazilangu"
  ? Kazilangu
  : path === "/projets/kivu-store"
  ? KivuStore
  : path === "/projets/cei-ucb"
  ? CeiUcb
  : path === "/projets/mboka"
  ? Mboka
  : App;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Page />
  </StrictMode>
);
