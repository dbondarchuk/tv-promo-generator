import "@fontsource-variable/dm-sans/wght-italic.css";
import "@fontsource-variable/dm-sans/wght.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/young-serif/400.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
