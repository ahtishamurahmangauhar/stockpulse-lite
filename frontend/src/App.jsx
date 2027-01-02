import { useState } from "react";
import { Logo } from "./Component/icons.jsx";
import ThemeToggle from "./Component/ThemeToggle.jsx";
import Assistant from "./pages/Assistant.jsx";
import Overview from "./pages/Overview.jsx";
import Predictions from "./pages/Predictions.jsx";
import Products from "./pages/Products.jsx";

const PAGES = [
  ["overview", "Overview", Overview],
  ["products", "Products", Products],
  ["predictions", "Predictions", Predictions],
  ["assistant", "Assistant", Assistant],
];

export default function App() {
  const [tab, setTab] = useState("overview");
  // Lives here so the conversation survives a visit to another page.
  const [chat, setChat] = useState([]);
  const Page = PAGES.find(([id]) => id === tab)[2];

  const header = (
    <header className="topbar">
      <div className="brand"><Logo /><span>StockPulse Lite</span></div>
      <nav className="nav" aria-label="Main">
        {PAGES.map(([id, label]) => (
          <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>
      <ThemeToggle />
    </header>
  );

  return <Page header={header} chat={chat} setChat={setChat} />;
}
