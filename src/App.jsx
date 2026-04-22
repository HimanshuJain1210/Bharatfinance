import { useState, useCallback } from "react";

const CATEGORIES = [
  { id: "market",       label: "Share Market",       icon: "📈", query: "India NSE BSE Sensex Nifty stock market", color: "#00c48c" },
  { id: "direct_tax",   label: "Direct Tax",          icon: "🏦", query: "India income tax TDS direct tax ITR",    color: "#4a9eff" },
  { id: "indirect_tax", label: "Indirect Tax / GST",  icon: "📋", query: "India GST indirect tax customs duty",    color: "#f4a600" },
  { id: "budget",       label: "Union Budget",        icon: "💰", query: "India Union Budget 2025 finance ministry",color: "#ff6b35" },
  { id: "policy",       label: "RBI / SEBI Policy",   icon: "📜", query: "RBI SEBI India policy repo rate regulation", color: "#c084fc" },
  { id: "economy",      label: "Economy & Macro",     icon: "🇮🇳", query: "India economy GDP inflation fiscal 2025", color: "#fb7185" },
];

const POSITIVE = ["rise","surge","gain","growth","high","record","rally","up","boost","profit","positive","strong","recover","increase","bull","jumps","climbs"];
const NEGATIVE  = ["fall","drop","crash","loss","low","decline","down","weak","cut","bear","deficit","concern","risk","fear","slips","plunges","tumbles"];

function guessImpact(text = "") {
  const t = text.toLowerCase();
  let p = 0, n = 0;
  POSITIVE.forEach(w => { if (t.includes(w)) p++; });
  NEGATIVE.forEach(w =>  { if (t.includes(w)) n++; });
  return p > n ? "Positive" : n > p ? "Negative" : "Neutral";
}

function impactColor(imp) {
  return imp === "Positive" ? "#00c48c" : imp === "Negative" ? "#ff4d6d" : "#f4a600";
}

function timeAgo(dateStr) {
  try {
    const diff = Date.now() - new Date(dateStr).getTime();
    const hrs = Math.floor(diff / 3600000);
    if (hrs < 1)  return "Just now";
    if (hrs < 24) return `${hrs}h ago`;
    const d = Math.floor(hrs / 24);
    if (d < 7)    return `${d}d ago`;
    return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  } catch { return ""; }
}

function stripHtml(html = "") {
  return html.replace(/<[^>]*>/g, "").replace(/&[a-z]+;/gi, " ").trim();
}

function parseRssXml(xmlString) {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, "text/xml");
    return Array.from(doc.querySelectorAll("item")).slice(0, 10).map(item => {
      const get = tag => item.querySelector(tag)?.textContent?.trim() || "";
      const title = get("title").replace(/ - [^-]+$/, "").trim();
      const link  = get("link") || item.querySelector("guid")?.textContent || "#";
      const desc  = stripHtml(get("description"));
      const date  = get("pubDate");
      const src   = get("source") || "";
      return { title, link, description: desc, date, source: src, impact: guessImpact(title + " " + desc) };
    }).filter(i => i.title);
  } catch { return []; }
}

async function fetchRss(query) {
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;

  const proxies = [
    async () => {
      const r = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(rssUrl)}`);
      const j = await r.json();
      if (!j.contents) throw new Error("empty");
      return parseRssXml(j.contents);
    },
    async () => {
      const r = await fetch(`https://corsproxy.io/?${encodeURIComponent(rssUrl)}`);
      const xml = await r.text();
      return parseRssXml(xml);
    },
    async () => {
      const r = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}&count=10`);
      const j = await r.json();
      if (j.status !== "ok" || !j.items?.length) throw new Error("no items");
      return j.items.map(item => ({
        title:       item.title?.replace(/ - [^-]+$/, "").trim(),
        link:        item.link,
        description: stripHtml(item.description || ""),
        date:        item.pubDate,
        source:      item.author || "Google News",
        impact:      guessImpact(item.title + " " + (item.description || "")),
      }));
    },
  ];

  for (const proxy of proxies) {
    try {
      const items = await proxy();
      if (items && items.length > 0) return items;
    } catch (_) { /* try next */ }
  }
  throw new Error("All proxies failed. Please try again.");
}

export default function App() {
  const [activeId, setActiveId]         = useState(null);
  const [news, setNews]                 = useState([]);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState(null);
  const [searchInput, setSearchInput]   = useState("");

  const loadNews = useCallback(async (query, catId) => {
    setActiveId(catId); setLoading(true); setError(null); setNews([]);
    try {
      const items = await fetchRss(query);
      if (!items.length) throw new Error("No articles found. Try a different search.");
      setNews(items);
    } catch (e) {
      setError(e.message || "Could not fetch news.");
    } finally { setLoading(false); }
  }, []);

  const handleSearch = () => {
    if (!searchInput.trim()) return;
    loadNews(searchInput.trim() + " India finance", "search");
  };

  const activeCat = CATEGORIES.find(c => c.id === activeId);

  return (
    <div style={{ minHeight: "100vh", background: "#0b0f1a", fontFamily: "'Segoe UI',system-ui,sans-serif", color: "#dde3ef", margin: 0 }}>

      {/* Header */}
      <div style={{ background: "linear-gradient(90deg,#0d1f3c,#0f172a)", borderBottom: "2px solid #1e3a5f", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ background: "linear-gradient(180deg,#ff9933 33%,#fff 33%,#fff 66%,#138808 66%)", borderRadius: "8px", width: "34px", height: "34px", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "900", fontSize: "16px", color: "#0b0f1a" }}>₹</div>
          <div>
            <div style={{ fontWeight: "800", fontSize: "18px", color: "#f0f4ff" }}>Bharat Finance Tracker</div>
            <div style={{ fontSize: "10px", color: "#4a6fa5", letterSpacing: "1.5px" }}>POWERED BY GOOGLE NEWS · 100% FREE</div>
          </div>
        </div>
        <div style={{ background: "rgba(0,196,140,0.1)", border: "1px solid rgba(0,196,140,0.3)", borderRadius: "20px", padding: "5px 14px", fontSize: "11px", color: "#00c48c" }}>🟢 LIVE</div>
      </div>

      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "24px 16px" }}>

        {/* Search */}
        <div style={{ display: "flex", gap: "10px", marginBottom: "24px" }}>
          <input value={searchInput} onChange={e => setSearchInput(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSearch()}
            placeholder="Search: Nifty 50, GST rate, RBI rate cut, income tax slab..."
            style={{ flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid #1e3a5f", borderRadius: "10px", padding: "11px 16px", fontSize: "14px", color: "#dde3ef", fontFamily: "inherit", outline: "none" }} />
          <button onClick={handleSearch} disabled={!searchInput.trim() || loading}
            style={{ background: searchInput.trim() ? "linear-gradient(135deg,#1e5fa5,#2d82e0)" : "#1a2a3a", border: "none", borderRadius: "10px", padding: "11px 22px", color: searchInput.trim() ? "#fff" : "#4a6fa5", fontWeight: "700", cursor: "pointer", fontSize: "14px", fontFamily: "inherit", minWidth: "90px" }}>
            {loading && activeId === "search" ? "…" : "Search"}
          </button>
        </div>

        {/* Categories */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(138px,1fr))", gap: "10px", marginBottom: "28px" }}>
          {CATEGORIES.map(cat => (
            <button key={cat.id} onClick={() => loadNews(cat.query, cat.id)} disabled={loading}
              style={{ background: activeId === cat.id ? `${cat.color}18` : "rgba(255,255,255,0.03)", border: `1px solid ${activeId === cat.id ? cat.color + "60" : "#1e2d42"}`, borderRadius: "12px", padding: "14px 10px", textAlign: "center", cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s", opacity: loading ? 0.6 : 1 }}>
              <div style={{ fontSize: "22px", marginBottom: "6px" }}>{cat.icon}</div>
              <div style={{ fontSize: "12px", fontWeight: "600", color: activeId === cat.id ? cat.color : "#7a93b5", lineHeight: "1.3" }}>{cat.label}</div>
            </button>
          ))}
        </div>

        {/* Landing */}
        {!activeId && !loading && (
          <div style={{ textAlign: "center", padding: "50px 20px", border: "1px dashed #1e3a5f", borderRadius: "16px" }}>
            <div style={{ fontSize: "44px", marginBottom: "12px" }}>🇮🇳</div>
            <h2 style={{ color: "#4a9eff", margin: "0 0 8px", fontWeight: "700" }}>Select a Category or Search</h2>
            <p style={{ color: "#4a6fa5", fontSize: "14px", maxWidth: "380px", margin: "0 auto", lineHeight: "1.6" }}>
              Real-time Indian finance news via Google News. Completely free — no API key, no payment required.
            </p>
            <div style={{ marginTop: "20px", display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "center" }}>
              {["Nifty 50 today", "GST Council 2025", "RBI repo rate", "New income tax slab"].map(s => (
                <span key={s} onClick={() => setSearchInput(s)}
                  style={{ background: "rgba(74,158,255,0.08)", border: "1px solid rgba(74,158,255,0.2)", borderRadius: "20px", padding: "5px 12px", fontSize: "12px", color: "#4a9eff", cursor: "pointer" }}>
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Spinner */}
        {loading && (
          <div style={{ textAlign: "center", padding: "50px" }}>
            <div style={{ width: "36px", height: "36px", border: "3px solid #1e3a5f", borderTop: "3px solid #4a9eff", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 14px" }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } } * { box-sizing: border-box; margin: 0; padding: 0; }`}</style>
            <p style={{ color: "#4a6fa5", fontSize: "14px" }}>Fetching latest Indian finance news…</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div style={{ background: "rgba(255,77,109,0.08)", border: "1px solid rgba(255,77,109,0.25)", borderRadius: "12px", padding: "16px 20px", color: "#ff4d6d", fontSize: "14px", lineHeight: "1.6" }}>
            ⚠️ {error}
          </div>
        )}

        {/* News feed */}
        {!loading && news.length > 0 && (
          <>
            <div style={{ marginBottom: "16px", fontSize: "13px", color: "#7a93b5", letterSpacing: "1px" }}>
              {news.length} LATEST ARTICLES
              {activeCat && <span style={{ color: activeCat.color, marginLeft: "8px" }}>· {activeCat.label}</span>}
              {activeId === "search" && <span style={{ color: "#4a9eff", marginLeft: "8px" }}>· "{searchInput}"</span>}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {news.map((item, i) => (
                <a key={i} href={item.link} target="_blank" rel="noopener noreferrer"
                  style={{ textDecoration: "none", display: "block", background: "rgba(255,255,255,0.025)", border: "1px solid #1e2d42", borderLeft: `3px solid ${impactColor(item.impact)}`, borderRadius: "12px", padding: "16px 20px", transition: "background 0.2s", cursor: "pointer" }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}
                  onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.025)"}>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "8px", flexWrap: "wrap" }}>
                    <span style={{ background: `${impactColor(item.impact)}18`, border: `1px solid ${impactColor(item.impact)}40`, borderRadius: "4px", padding: "2px 8px", fontSize: "10px", color: impactColor(item.impact), fontWeight: "700" }}>
                      {item.impact === "Positive" ? "▲" : item.impact === "Negative" ? "▼" : "●"} {item.impact?.toUpperCase()}
                    </span>
                    {item.source && <span style={{ fontSize: "11px", color: "#4a6fa5" }}>📰 {item.source}</span>}
                    <span style={{ fontSize: "11px", color: "#4a6fa5", marginLeft: "auto" }}>🕐 {timeAgo(item.date)}</span>
                  </div>
                  <div style={{ fontSize: "15px", fontWeight: "600", color: "#dde3ef", lineHeight: "1.5", marginBottom: "6px" }}>{item.title}</div>
                  {item.description && (
                    <div style={{ fontSize: "12px", color: "#5a7090", lineHeight: "1.5", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                      {item.description.slice(0, 220)}
                    </div>
                  )}
                  <div style={{ marginTop: "8px", fontSize: "11px", color: "#2d5a9a" }}>Click to read full article →</div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
