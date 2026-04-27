import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Home, Copy, RotateCcw, Plus, Trash2 } from "lucide-react";
import "./styles.css";

const DEFAULT_SERVICES = {
  lawn: { label: "Weekly Lawn Care", tier: "Essentials", price: 85, freq: 28, frequencyLabel: "visits/year" },
  leaf: { label: "Leaf Cleanup", tier: "Essentials", price: 425, freq: 2, frequencyLabel: "cleanups/year" },
  filter: { label: "Filter Cleaning / Inspection", tier: "Essentials", price: 95, freq: 1, frequencyLabel: "visits/year" },
  gutter: { label: "Gutter Cleaning", tier: "Home Care", price: 250, freq: 1, frequencyLabel: "cleanings/year" },
  pressure: { label: "Pressure Washing", tier: "Home Care", price: 525, freq: 1, frequencyLabel: "washes/year" },
  mulch: { label: "Mulch / Bed Refresh", tier: "Home Care", price: 1250, freq: 1, frequencyLabel: "jobs/year" },
  dryer: { label: "Dryer Vent Cleaning", tier: "Home Care", price: 225, freq: 1, frequencyLabel: "cleanings/year" },
  hvac: { label: "HVAC Tune-Up", tier: "Premium", price: 275, freq: 2, frequencyLabel: "tune-ups/year" },
  pest: { label: "Pest Control", tier: "Premium", price: 160, freq: 2, frequencyLabel: "visits/year" },
  duct: { label: "Duct Cleaning", tier: "Premium", price: 1200, freq: 1, frequencyLabel: "jobs/year" },
};

const SIZE_MULTIPLIER = { Small: 0.8, Medium: 1, Large: 1.25 };
const CONDITION_MULTIPLIER = { Good: 1, Average: 1.1, Rough: 1.25, Neglected: 1.4 };
const COMPLEXITY_MULTIPLIER = { Easy: 1, Normal: 1.15, Hard: 1.35, Extreme: 1.6 };
const HANDYMAN_RATE = 85;
const MONTHLY_BUFFER_DEFAULT = 100;

function money(n) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number.isFinite(n) ? n : 0);
}

function makeRows() {
  return Object.entries(DEFAULT_SERVICES).map(([key, service]) => ({
    key,
    ...service,
    active: true,
    size: "Medium",
    complexity: "Normal",
  }));
}

function serviceAnnual(row, globalCondition = "Average") {
  if (!row.active) return 0;
  const sizeMult = SIZE_MULTIPLIER[row.size] || 1;
  const complexityMult = COMPLEXITY_MULTIPLIER[row.complexity] || 1;
  const conditionMult = CONDITION_MULTIPLIER[globalCondition] || 1;
  return Number(row.price || 0) * Number(row.freq || 0) * sizeMult * complexityMult * conditionMult;
}

function App() {
  const [tab, setTab] = useState("tiers");
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [propertySize, setPropertySize] = useState("Medium");
  const [condition, setCondition] = useState("Average");
  const [buffer, setBuffer] = useState(MONTHLY_BUFFER_DEFAULT);
  const [rows, setRows] = useState(makeRows());
  const [customRows, setCustomRows] = useState([
    { id: crypto.randomUUID(), name: "Custom service", price: 100, freq: 1, size: "Medium", complexity: "Normal", active: true }
  ]);
  const [copied, setCopied] = useState(false);

  const updateRow = (key, patch) => setRows(rows.map(r => r.key === key ? { ...r, ...patch } : r));
  const resetRows = () => setRows(makeRows());

  const tierMath = useMemo(() => {
    const essentialsAnnual = rows.filter(r => r.tier === "Essentials").reduce((s, r) => s + serviceAnnual(r, condition), 0);
    const homeAnnualAdd = rows.filter(r => r.tier === "Home Care").reduce((s, r) => s + serviceAnnual(r, condition), 0);
    const premiumAnnualAdd = rows.filter(r => r.tier === "Premium").reduce((s, r) => s + serviceAnnual(r, condition), 0);

    const monthlyBuffer = Number(buffer || 0);
    const tier1 = essentialsAnnual / 12 + monthlyBuffer;
    const tier2 = (essentialsAnnual + homeAnnualAdd) / 12 + monthlyBuffer;
    const tier3 = (essentialsAnnual + homeAnnualAdd + premiumAnnualAdd) / 12 + monthlyBuffer + (HANDYMAN_RATE * 2);

    return {
      annual: { tier1: essentialsAnnual, tier2: essentialsAnnual + homeAnnualAdd, tier3: essentialsAnnual + homeAnnualAdd + premiumAnnualAdd },
      monthly: {
        tier1: Math.ceil(tier1 / 5) * 5,
        tier2: Math.ceil(tier2 / 5) * 5,
        tier3: Math.ceil(tier3 / 5) * 5,
      }
    };
  }, [rows, condition, buffer]);

  const customAnnual = useMemo(() => {
    return customRows.reduce((sum, row) => {
      if (!row.active) return sum;
      return sum + serviceAnnual({ ...row, active: true }, condition);
    }, 0);
  }, [customRows, condition]);

  const customMonthly = Math.ceil(((customAnnual / 12) + Number(buffer || 0)) / 5) * 5;

  const addCustom = () => {
    setCustomRows([...customRows, { id: crypto.randomUUID(), name: "Custom service", price: 100, freq: 1, size: propertySize, complexity: "Normal", active: true }]);
  };
  const updateCustom = (id, patch) => setCustomRows(customRows.map(r => r.id === id ? { ...r, ...patch } : r));
  const removeCustom = (id) => setCustomRows(customRows.filter(r => r.id !== id));

  const quoteText = tab === "tiers"
    ? `RESTO HOME & GROUNDS MONTHLY QUOTE\n\nCustomer: ${customer}\nPhone: ${phone}\nAddress: ${address}\nProperty Size: ${propertySize}\nCondition: ${condition}\n\nTier 1 - Essentials: ${money(tierMath.monthly.tier1)}/month\nTier 2 - Home Care: ${money(tierMath.monthly.tier2)}/month\nTier 3 - Premium Care: ${money(tierMath.monthly.tier3)}/month\n\nTier 1 includes: lawn care, leaf cleanups, filter cleaning/inspection.\nTier 2 includes Tier 1 plus gutter cleaning, pressure washing, mulch/bed refresh, and dryer vent cleaning.\nTier 3 includes Tier 2 plus HVAC tune-ups, pest control, duct cleaning, and 2 hours/month handyman credit.`
    : `RESTO HOME & GROUNDS CUSTOM MONTHLY QUOTE\n\nCustomer: ${customer}\nPhone: ${phone}\nAddress: ${address}\nCondition: ${condition}\n\nCustom Plan: ${money(customMonthly)}/month\nAnnual Service Value: ${money(customAnnual)}\n\nServices:\n${customRows.filter(r => r.active).map(r => `• ${r.name}: ${r.freq} × ${money(r.price)} × ${r.size} × ${r.complexity}`).join("\n")}`;

  const copyQuote = async () => {
    await navigator.clipboard.writeText(quoteText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <main className="app">
      <section className="hero">
        <div>
          <div className="eyebrow"><Home size={16} /> Resto Home & Grounds</div>
          <h1>Monthly Quote Tool</h1>
          <p>Default tier plans plus a custom plan tab. Enter property info, adjust occurrences, and quote monthly pricing.</p>
        </div>
        <button className="lightButton" onClick={copyQuote}><Copy size={18} /> {copied ? "Copied" : "Copy Quote"}</button>
      </section>

      <section className="customerGrid card">
        <label>Customer<input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="Customer name" /></label>
        <label>Phone<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone" /></label>
        <label className="wide">Address<input value={address} onChange={e => setAddress(e.target.value)} placeholder="Property address" /></label>
        <label>Property Size<select value={propertySize} onChange={e => setPropertySize(e.target.value)}><option>Small</option><option>Medium</option><option>Large</option></select></label>
        <label>Condition<select value={condition} onChange={e => setCondition(e.target.value)}>{Object.keys(CONDITION_MULTIPLIER).map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Monthly Buffer<input type="number" value={buffer} onChange={e => setBuffer(e.target.value)} /></label>
      </section>

      <div className="tabs">
        <button className={tab === "tiers" ? "active" : ""} onClick={() => setTab("tiers")}>Tier Plans</button>
        <button className={tab === "custom" ? "active" : ""} onClick={() => setTab("custom")}>Custom Plan</button>
      </div>

      {tab === "tiers" && (
        <section className="layout">
          <div className="left">
            <div className="sectionHead"><h2>Default Service Sheet</h2><button onClick={resetRows}><RotateCcw size={16} /> Reset Defaults</button></div>
            {rows.map(row => (
              <div className="rowCard" key={row.key}>
                <div className="rowTop">
                  <label className="check"><input type="checkbox" checked={row.active} onChange={e => updateRow(row.key, { active: e.target.checked })} /> {row.label}</label>
                  <span className="pill">{row.tier}</span>
                  <strong>{money(serviceAnnual(row, condition))}/yr</strong>
                </div>
                <div className="inputs">
                  <label>Price<input type="number" value={row.price} onChange={e => updateRow(row.key, { price: Number(e.target.value) })} /></label>
                  <label>{row.frequencyLabel}<input type="number" value={row.freq} onChange={e => updateRow(row.key, { freq: Number(e.target.value), active: Number(e.target.value) > 0 })} /></label>
                  <label>Size<select value={row.size} onChange={e => updateRow(row.key, { size: e.target.value })}><option>Small</option><option>Medium</option><option>Large</option></select></label>
                  <label>Complexity<select value={row.complexity} onChange={e => updateRow(row.key, { complexity: e.target.value })}><option>Easy</option><option>Normal</option><option>Hard</option><option>Extreme</option></select></label>
                </div>
              </div>
            ))}
          </div>
          <aside className="summary card">
            <h2>Final Monthly Plans</h2>
            <div className="tier"><span>Tier 1 Essentials</span><strong>{money(tierMath.monthly.tier1)}/mo</strong><small>{money(tierMath.annual.tier1)}/yr value</small></div>
            <div className="tier best"><span>Tier 2 Home Care</span><strong>{money(tierMath.monthly.tier2)}/mo</strong><small>{money(tierMath.annual.tier2)}/yr value · no handyman included</small></div>
            <div className="tier"><span>Tier 3 Premium Care</span><strong>{money(tierMath.monthly.tier3)}/mo</strong><small>{money(tierMath.annual.tier3)}/yr value + 2 hrs/mo handyman credit</small></div>
          </aside>
        </section>
      )}

      {tab === "custom" && (
        <section className="layout">
          <div className="left">
            <div className="sectionHead"><h2>Custom Plan Builder</h2><button onClick={addCustom}><Plus size={16} /> Add Service</button></div>
            {customRows.map(row => (
              <div className="rowCard" key={row.id}>
                <div className="rowTop">
                  <label className="check"><input type="checkbox" checked={row.active} onChange={e => updateCustom(row.id, { active: e.target.checked })} /> Include</label>
                  <strong>{money(serviceAnnual(row, condition))}/yr</strong>
                  {customRows.length > 1 && <button className="iconBtn" onClick={() => removeCustom(row.id)}><Trash2 size={16} /></button>}
                </div>
                <div className="inputs customInputs">
                  <label>Service Name<input value={row.name} onChange={e => updateCustom(row.id, { name: e.target.value })} /></label>
                  <label>Price<input type="number" value={row.price} onChange={e => updateCustom(row.id, { price: Number(e.target.value) })} /></label>
                  <label>Occurrences<input type="number" value={row.freq} onChange={e => updateCustom(row.id, { freq: Number(e.target.value) })} /></label>
                  <label>Size<select value={row.size} onChange={e => updateCustom(row.id, { size: e.target.value })}><option>Small</option><option>Medium</option><option>Large</option></select></label>
                  <label>Complexity<select value={row.complexity} onChange={e => updateCustom(row.id, { complexity: e.target.value })}><option>Easy</option><option>Normal</option><option>Hard</option><option>Extreme</option></select></label>
                </div>
              </div>
            ))}
          </div>
          <aside className="summary card">
            <h2>Custom Plan Price</h2>
            <div className="tier best"><span>Custom Monthly Plan</span><strong>{money(customMonthly)}/mo</strong><small>{money(customAnnual)}/yr value + monthly buffer</small></div>
            <button className="primary" onClick={copyQuote}><Copy size={18} /> Copy Custom Quote</button>
          </aside>
        </section>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
