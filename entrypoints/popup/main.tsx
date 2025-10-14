import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./style.css";
import { StorageClient, StorageProvider } from "./utils/storage.tsx";

const storageClient = new StorageClient();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <StorageProvider storageClient={storageClient}>
      <App />
    </StorageProvider>
  </React.StrictMode>
);
