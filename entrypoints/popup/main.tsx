import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./style.css";
import { StorageClient, StorageProvider } from "./utils/storage.tsx";
import hiraginoFont from "./assets/fonts/Hiragino Kaku Gothic Pro W3.otf";

const storageClient = new StorageClient();
console.log(hiraginoFont);
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <StorageProvider storageClient={storageClient}>
      <link
        rel="prefetch"
        href={hiraginoFont}
        as="font"
        crossOrigin="anonymous"
        type="font/otf"
      />

      <App />
    </StorageProvider>
  </React.StrictMode>
);
