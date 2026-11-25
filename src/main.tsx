import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./theme.css";
import App from "./App";
import KivuStore from "./pages/KivuStore";
import CeiUcb from "./pages/CeiUcb";
import Mboka from "./pages/Mboka";

// Pages de projet : /projets/<nom>. Tout le reste = page d'accueil.
const path = window.location.pathname.replace(/\/+$/, "");
const Page = path === "/projets/kivu-store" ? KivuStore : path === "/projets/cei-ucb" ? CeiUcb : path === "/projets/mboka" ? Mboka : App;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Page />
  </StrictMode>
);
