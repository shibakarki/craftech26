import { createRoot } from "react-dom/client";
import { Buffer } from "buffer";
import App from "./App.tsx";
import "./index.css";

// Prismarine libs expect Node's Buffer. Provide a browser-safe polyfill.
(globalThis as any).Buffer = Buffer;

createRoot(document.getElementById("root")!).render(<App />);

