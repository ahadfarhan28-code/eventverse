import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { Toaster } from "sonner";

createRoot(document.getElementById("root")!).render(
  <>
    <App />
    <Toaster 
      position="top-right"
      richColors
      toastOptions={{
        style: {
          background: '#1e293b',
          border: '1px solid #8b5cf6',
          color: '#e2e8f0',
        },
      }}
    />
  </>
);
