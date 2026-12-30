import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, AirVent, ArrowDownRight, ArrowUpRight, BatteryCharging,
  Bell, Bolt, Check, ChevronDown, CircleHelp, Clock3, CloudSun,
  Coffee, Droplets, Fan, Flame, Home, Lightbulb, Plug, Refrigerator,
  Settings2, ShieldCheck, Sparkles, ThermometerSun, TrendingDown,
  Waves, Zap
} from "lucide-react";
import "./styles.css";

const defaultDevices = [
  { id: "ac", name: "Living room AC", room: "Living room", watts: 920, icon: AirVent, on: true, tag: "High load" },
  { id: "fridge", name: "Smart refrigerator", room: "Kitchen", watts: 145, icon: Refrigerator, on: true, tag: "Always on" },
  { id: "lights", name: "Living room lights", room: "Living room", watts: 48, icon: Lightbulb, on: true, tag: "Lighting" },
  { id: "heater", name: "Water heater", room: "Bathroom", watts: 0, icon: Flame, on: false, tag: "Heating" },
];

const usageBars = [22, 18, 16, 15, 20, 31, 46, 61, 55, 47, 58, 73, 68, 54, 48, 62, 78, 85, 67, 51, 43, 36, 29, 24];
const hours = ["12a", "2a", "4a", "6a", "8a", "10a", "12p", "2p", "4p", "6p", "8p", "10p"];

function readSavedDevices() {
  try {
    const saved = JSON.parse(localStorage.getItem("intellisave-devices") || "null");
    return defaultDevices.map((device) => ({ ...device, on: saved?.[device.id] ?? device.on }));
  } catch {
    return defaultDevices;
  }
}

function App() {
  const [devices, setDevices] = useState(readSavedDevices);
  const [page, setPage] = useState("Overview");
  const [notice, setNotice] = useState("");
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date()).toUpperCase();
  const activeWatts = useMemo(() => devices.reduce((sum, device) => sum + (device.on ? device.watts : 0), 0), [devices]);
  const dailyKwh = 8.4 + activeWatts * 0.0042;
  const dailyCost = dailyKwh * 8.2;

  const toggleDevice = (id) => {
    const next = devices.map((device) => device.id === id ? { ...device, on: !device.on } : device);
    setDevices(next);
    localStorage.setItem("intellisave-devices", JSON.stringify(Object.fromEntries(next.map((device) => [device.id, device.on]))));
    setNotice(`${next.find((device) => device.id === id).name} turned ${next.find((device) => device.id === id).on ? "on" : "off"}`);
    window.setTimeout(() => setNotice(""), 2600);
  };

  const activeCount = devices.filter((device) => device.on).length;
  const suggestions = [
    { icon: AirVent, title: "Set the AC to 24°C", detail: "A slightly higher set point can reduce cooling demand during warm hours.", saving: "Up to 0.8 kWh/day", color: "mint" },
    { icon: Lightbulb, title: "Switch off unused lights", detail: "Your living room lights are on. Turn them off when the room is empty.", saving: "About 0.2 kWh/day", color: "yellow" },
    { icon: Clock3, title: "Schedule the water heater", detail: "Keep it off until you need it, then run a short heating cycle.", saving: "About 1.1 kWh/day", color: "blue" },
  ];

  return (
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={() => setPage("Overview")}>
          <div className="brand-icon"><Zap size={21} fill="currentColor" /></div>
          <div><strong>intelli<span>save</span></strong><small>CLOUD ENERGY</small></div>
        </a>
        <div className="home-switcher"><div className="home-avatar"><Home size={17}/></div><div><span>YOUR HOME</span><b>Pratham’s Home</b></div><ChevronDown size={16}/></div>
        <nav className="nav" aria-label="Main navigation">
          {[{ name: "Overview", icon: Home }, { name: "Appliances", icon: Plug }, { name: "Insights", icon: Activity }].map(({ name, icon: Icon }) => (
            <button key={name} className={page === name ? "nav-link selected" : "nav-link"} onClick={() => setPage(name)}><Icon size={18}/>{name}</button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="connection-card"><div className="connection-icon"><ShieldCheck size={17}/></div><div><b>Demo mode</b><span>No hardware connected</span></div><span className="connection-dot"/></div>
        <button className="nav-link settings" onClick={() => setNotice("Settings are part of the next demo update.")}><Settings2 size={18}/>Settings</button>
        <div className="profile-row"><div className="profile-avatar">PG</div><div><b>Pratham Gupta</b><span>Home owner</span></div><button aria-label="Help" className="help-button" onClick={() => setNotice("All readings and controls on this page are simulated demo data.")}><CircleHelp size={18}/></button></div>
      </aside>

      <main className="main">
        <header className="topbar"><div className="mobile-brand"><div className="brand-icon"><Zap size={19} fill="currentColor"/></div><strong>intelli<span>save</span></strong></div><div className="topbar-note"><span className="pulse-dot"/> Demo dashboard is running</div><button className="icon-button" aria-label="Notifications" onClick={() => setNotice("You’re all caught up.")}><Bell size={18}/><i/></button></header>

        <section className="page-content">
          <div className="welcome-row"><div><div className="eyebrow">{today} <span>·</span> SMART HOME</div><h1>{page === "Overview" ? "Good evening, Pratham" : page}</h1><p>{page === "Overview" ? "Here’s what’s happening with your home energy today." : page === "Appliances" ? "Manage the demo devices in your home." : "Understand your usage and find simple ways to save."}</p></div><button className="date-button"><Clock3 size={16}/> Today <ChevronDown size={15}/></button></div>

          {page === "Overview" && <>
            <div className="metrics-grid">
              <article className="metric-card energy-card"><div className="metric-label">Energy used today <span className="metric-icon"><Zap size={17}/></span></div><div className="metric-value">{dailyKwh.toFixed(1)} <small>kWh</small></div><div className="metric-foot"><span className="trend down"><ArrowDownRight size={15}/> 8.2%</span><span>vs. yesterday</span></div><div className="metric-sparkline"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></article>
              <article className="metric-card"><div className="metric-label">Estimated cost <span className="metric-icon cost"><span>₹</span></span></div><div className="metric-value"><small>₹</small>{dailyCost.toFixed(0)}</div><div className="metric-foot"><span className="soft-tag">Rate ₹8.20 / kWh</span><span>today</span></div></article>
              <article className="metric-card"><div className="metric-label">Active appliances <span className="metric-icon active"><Plug size={16}/></span></div><div className="metric-value">{activeCount}<small> / {devices.length}</small></div><div className="metric-foot"><span className="status-line"><i/> {activeWatts.toLocaleString()} W drawing now</span></div></article>
              <article className="metric-card"><div className="metric-label">Carbon estimate <span className="metric-icon leaf"><Waves size={16}/></span></div><div className="metric-value">{(dailyKwh * 0.71).toFixed(1)} <small>kg</small></div><div className="metric-foot"><span className="trend down"><TrendingDown size={15}/> 5.4%</span><span>vs. yesterday</span></div></article>
            </div>

            <div className="content-grid">
              <section className="panel usage-panel"><div className="panel-heading"><div><h2>Energy consumption</h2><p>Today’s estimated usage by hour</p></div><button className="period-button">Hourly <ChevronDown size={15}/></button></div><div className="usage-summary"><b>{dailyKwh.toFixed(1)} <small>kWh</small></b><span><span className="trend down"><ArrowDownRight size={14}/> 8.2%</span> compared with yesterday</span></div><div className="chart"><div className="chart-y"><span>1.0</span><span>0.7</span><span>0.3</span><span>0</span></div><div className="chart-plot"><div className="gridline one"/><div className="gridline two"/><div className="gridline three"/><div className="bars">{usageBars.map((height, index) => <div className={`bar ${index === 18 ? "current" : ""}`} key={index} style={{ height: `${height}%` }} title={`${hours[index] || `${index}:00`} · ${height} Wh`}/>)}</div><div className="chart-x">{hours.map((hour) => <span key={hour}>{hour}</span>)}</div></div></div><div className="chart-legend"><span><i/>Energy used</span><span><i className="legend-avg"/>Average 0.6 kWh</span></div></section>

              <section className="panel savings-panel"><div className="panel-heading"><div><h2>Saving opportunity</h2><p>Small changes, lower energy use</p></div><div className="spark-icon"><Sparkles size={18}/></div></div><div className="savings-total"><div className="savings-ring"><div><b>12<span>%</span></b><small>potential</small></div></div><div><b>₹{(dailyCost * 0.12).toFixed(0)}<small> / day</small></b><span>possible daily savings</span></div></div><div className="savings-note"><div className="note-icon"><Sparkles size={15}/></div><p>We found <b>3 ideas</b> based on your current demo device settings.</p></div><button className="text-link" onClick={() => setPage("Insights")}>See all recommendations <span>→</span></button></section>
            </div>

            <div className="section-heading"><div><h2>Appliances</h2><p>Quick controls for your home</p></div><button className="text-link" onClick={() => setPage("Appliances")}>View all <span>→</span></button></div>
            <div className="device-grid">{devices.slice(0, 4).map((device) => <DeviceCard key={device.id} device={device} onToggle={toggleDevice}/>)}</div>
          </>}

          {page === "Appliances" && <><div className="appliance-banner"><div className="banner-icon"><BatteryCharging size={22}/></div><div><b>{activeCount} appliances are on</b><span>Current draw: {activeWatts.toLocaleString()} W · Controls are simulated for this demo.</span></div><div className="banner-pulse"/></div><div className="section-heading appliance-heading"><div><h2>All appliances</h2><p>Tap a switch to update the simulated home state.</p></div><span className="device-count">{devices.length} DEVICES</span></div><div className="device-grid full-device-grid">{devices.map((device) => <DeviceCard key={device.id} device={device} onToggle={toggleDevice}/>)}</div><div className="demo-footnote"><ShieldCheck size={17}/> Device state is saved in this browser only. No real appliance is controlled.</div></>}

          {page === "Insights" && <><div className="content-grid insights-grid"><section className="panel usage-panel"><div className="panel-heading"><div><h2>Usage pattern</h2><p>Hourly estimate for today</p></div><button className="period-button">Today <ChevronDown size={15}/></button></div><div className="usage-summary"><b>{dailyKwh.toFixed(1)} <small>kWh</small></b><span><span className="trend down"><ArrowDownRight size={14}/> 8.2%</span> compared with yesterday</span></div><div className="chart large-chart"><div className="chart-y"><span>1.0</span><span>0.7</span><span>0.3</span><span>0</span></div><div className="chart-plot"><div className="gridline one"/><div className="gridline two"/><div className="gridline three"/><div className="bars">{usageBars.map((height, index) => <div className={`bar ${index === 18 ? "current" : ""}`} key={index} style={{ height: `${height}%` }} title={`${hours[index] || `${index}:00`} · ${height} Wh`}/>)}</div><div className="chart-x">{hours.map((hour) => <span key={hour}>{hour}</span>)}</div></div></div><div className="chart-legend"><span><i/>Energy used</span><span><i className="legend-avg"/>Average 0.6 kWh</span></div></section><section className="panel comparison-panel"><div className="panel-heading"><div><h2>At a glance</h2><p>Estimated household impact</p></div><div className="spark-icon"><Activity size={18}/></div></div><div className="compare-row"><span><Bolt size={17}/> Daily energy</span><b>{dailyKwh.toFixed(1)} kWh</b></div><div className="compare-row"><span><span className="rupee-icon">₹</span> Estimated daily cost</span><b>₹{dailyCost.toFixed(0)}</b></div><div className="compare-row"><span><CloudSun size={17}/> Carbon estimate</span><b>{(dailyKwh * 0.71).toFixed(1)} kg</b></div><div className="compare-callout"><TrendingDown size={17}/><span>Projected use is <b>8.2% lower</b> than the previous day.</span></div></section></div><div className="section-heading recommendations-heading"><div><h2>Ideas for your home</h2><p>Suggestions are examples, not measured savings.</p></div><span className="suggestion-label"><Sparkles size={14}/> DEMO INSIGHTS</span></div><div className="recommendation-list">{suggestions.map(({ icon: Icon, title, detail, saving, color }, index) => <article className="recommendation" key={title}><div className={`recommendation-icon ${color}`}><Icon size={20}/></div><div className="recommendation-copy"><div className="recommendation-title"><b>{title}</b>{index === 0 && <span className="recommended">GOOD START</span>}</div><p>{detail}</p><span className="saving-text"><TrendingDown size={14}/>{saving}</span></div><button className="recommendation-action" onClick={() => { setPage("Appliances"); setNotice("Open the appliance controls to try this suggestion."); }}>View device <span>→</span></button></article>)}</div></>}
          <footer className="footer"><span><span className="footer-mark">i</span> IntelliSave Cloud</span><span>Simulated energy data · Built for demonstration</span></footer>
        </section>
      </main>
      {notice && <div className="toast" role="status"><Check size={16}/>{notice}<button aria-label="Dismiss" onClick={() => setNotice("")}>×</button></div>}
    </div>
  );
}

function DeviceCard({ device, onToggle }) {
  const Icon = device.icon;
  return <article className={`device-card ${device.on ? "device-on" : ""}`}><div className="device-top"><div className={`device-icon ${device.id}`}><Icon size={20}/></div><button className={`toggle ${device.on ? "is-on" : ""}`} role="switch" aria-checked={device.on} aria-label={`${device.on ? "Turn off" : "Turn on"} ${device.name}`} onClick={() => onToggle(device.id)}><i/></button></div><div className="device-name">{device.name}</div><div className="device-room">{device.room} <span>·</span> {device.tag}</div><div className="device-bottom"><b>{device.on ? device.watts.toLocaleString() : "0"}<small> W</small></b><span className={device.on ? "device-state is-running" : "device-state"}><i/>{device.on ? "Running" : "Off"}</span></div></article>;
}

createRoot(document.getElementById("root")).render(<App />);

