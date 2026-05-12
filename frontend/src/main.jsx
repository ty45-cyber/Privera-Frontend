import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import "@/styles/global.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#0d0f11",
            border: "1px solid rgba(170,255,0,0.2)",
            color: "#e8eaed",
            fontFamily: "'DM Mono', monospace",
            fontSize: "12px",
            borderRadius: "2px",
          },
          success: { iconTheme: { primary: "#aaff00", secondary: "#070809" } },
          error:   { iconTheme: { primary: "#ff3b3b", secondary: "#070809" } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);