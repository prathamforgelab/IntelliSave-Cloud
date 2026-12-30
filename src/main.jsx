import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, AlertCircle, Check, Clock3, Home, LogOut, Plug, RefreshCw, ShieldCheck, Zap } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import "./styles.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const HA_DOCS = "https://developers.home-assistant.io/docs/api/rest/";

function AuthGate({ mode, setMode, onSubmit, busy, error, message }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return <main className="live-auth-shell"><section className="live-auth-card">
    <div className="live-brand-mark"><Zap size={23} fill="currentColor"/></div>
    <div className="live-eyebrow">INTELLISAVE CLOUD · SECURE ACCOUNT</div>
    <h1>{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
    <p>Your connected energy readings and history are private to your account.</p>
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(email, password); }}>
      <label>Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)}/></label>
      <label>Password<input type="password" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} required value={password} onChange={(e) => setPassword(e.target.value)}/></label>
      {error && <p className="live-error" role="alert">{error}</p>}
      {message && <p className="live-success" role="status">{message}</p>}
      <button className="live-primary" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</button>
    </form>
    <button className="live-link-button" onClick={() => setMode(mode === "signup" ? "signin" : "signup")}>
      {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
    </button>
  </section></main>;
}

function toKwh(state) {
  const value = Number(state?.state);
  const unit = String(state?.attributes?.unit_of_measurement || "").trim().toLowerCase();
  if (!Number.isFinite(value) || value < 0) throw new Error("The energy entity did not return a non-negative number.");
  if (unit === "kwh") return value;
  if (unit === "wh") return value / 1000;
  if (unit === "mwh") return value * 1000;
  throw new Error(`Unsupported energy unit “${unit || "missing"}”. Choose a Home Assistant energy sensor reported in kWh, Wh, or MWh.`);
}

function toWatts(state) {
  if (!state) return null;
  const value = Number(state.state);
  const unit = String(state.attributes?.unit_of_measurement || "").trim().toLowerCase();
  if (!Number.isFinite(value) || value < 0) throw new Error("The power entity did not return a non-negative number.");
  if (unit === "w" || unit === "watt" || unit === "watts") return value;
  if (unit === "kw") return value * 1000;
  throw new Error(`Unsupported power unit “${unit || "missing"}”. Choose a Home Assistant power sensor reported in W or kW.`);
}

function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState("signin");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [home, setHome] = useState(null);
  const [readings, setReadings] = useState([]);
  const [homeLoading, setHomeLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [token, setToken] = useState("");
  const [homeName, setHomeName] = useState("My Home");
  const [baseUrl, setBaseUrl] = useState("");
  const [energyEntityId, setEnergyEntityId] = useState("");
  const [powerEntityId, setPowerEntityId] = useState("");

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); if (!next) setToken(""); });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    setHomeLoading(true); setError("");
    (async () => {
      const { data: found, error: homeError } = await supabase.from("intellisave_homes").select("*").eq("user_id", session.user.id).maybeSingle();
      if (homeError) throw homeError;
      let current = found;
      if (!current) {
        const { data: created, error: createError } = await supabase.from("intellisave_homes").insert({ user_id: session.user.id, name: "My Home" }).select("*").single();
        if (createError) throw createError;
        current = created;
      }
      const { data: history, error: readingsError } = await supabase.from("intellisave_readings").select("id,energy_kwh,power_watts,measured_at,source").eq("user_id", session.user.id).eq("home_id", current.id).order("measured_at", { ascending: false }).limit(30);
      if (readingsError) throw readingsError;
      if (!cancelled) {
        setHome(current); setHomeName(current.name); setBaseUrl(current.ha_base_url || "");
        setEnergyEntityId(current.energy_entity_id || ""); setPowerEntityId(current.power_entity_id || ""); setReadings(history || []);
      }
    })().catch((err) => { if (!cancelled) setError(err.message || "Could not load your home data."); })
      .finally(() => { if (!cancelled) setHomeLoading(false); });
    return () => { cancelled = true; };
  }, [session]);

  const authenticate = async (email, password) => {
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
      : await supabase.auth.signInWithPassword({ email, password });
    setAuthBusy(false);
    if (result.error) setAuthError(result.error.message);
    else if (authMode === "signup" && !result.data.session) setAuthMessage("Check your inbox to confirm your email address, then sign in.");
  };

  const saveSettings = async () => {
    setError(""); setNotice("");
    let parsed;
    try { parsed = new URL(baseUrl.trim()); } catch { setError("Enter the full Home Assistant URL, including https://."); return; }
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) { setError("Use a public HTTPS Home Assistant URL. Do not put a username, password, or token in the URL."); return; }
    if (!energyEntityId.trim()) { setError("Enter the Home Assistant energy sensor entity ID."); return; }
    setSaving(true);
    const payload = { user_id: session.user.id, name: homeName.trim() || "My Home", ha_base_url: parsed.origin, energy_entity_id: energyEntityId.trim(), power_entity_id: powerEntityId.trim() || null };
    const { data, error: saveError } = await supabase.from("intellisave_homes").upsert(payload, { onConflict: "user_id" }).select("*").single();
    setSaving(false);
    if (saveError) setError(saveError.message);
    else { setHome(data); setBaseUrl(data.ha_base_url); setNotice("Home Assistant settings saved to your account."); }
  };

  const syncReadings = async () => {
    setError(""); setNotice("");
    if (!home?.ha_base_url || !home.energy_entity_id) { setError("Save your Home Assistant URL and energy entity first."); return; }
    if (!token.trim()) { setError("Paste a Home Assistant long-lived access token to sync. It stays in this tab and is not saved to the database."); return; }
    setSyncing(true);
    try {
      const getState = async (entityId) => {
        const response = await fetch(`${home.ha_base_url}/api/states/${encodeURIComponent(entityId)}`, { headers: { Authorization: `Bearer ${token.trim()}`, Accept: "application/json" } });
        if (!response.ok) throw new Error(response.status === 401 ? "Home Assistant rejected the token. Check it and try again." : response.status === 404 ? `Entity “${entityId}” was not found.` : `Home Assistant returned HTTP ${response.status}.`);
        return response.json();
      };
      const energyState = await getState(home.energy_entity_id);
      const powerState = home.power_entity_id ? await getState(home.power_entity_id) : null;
      const { data: saved, error: insertError } = await supabase.from("intellisave_readings").insert({
        user_id: session.user.id,
        home_id: home.id,
        energy_kwh: toKwh(energyState),
        power_watts: toWatts(powerState),
        measured_at: energyState.last_updated || new Date().toISOString(),
        source: "home_assistant"
      }).select("id,energy_kwh,power_watts,measured_at,source").single();
      if (insertError) throw insertError;
      setReadings((current) => [saved, ...current].slice(0, 30));
      setNotice(`Reading synced from ${home.energy_entity_id}.`);
    } catch (err) {
      setError(err.message || "Could not sync the Home Assistant reading. Check the URL, sensor, token and CORS settings.");
    } finally { setSyncing(false); }
  };

  const latest = readings[0];
  const chartRows = useMemo(() => [...readings].reverse().slice(-12), [readings]);
  const latestEnergy = latest ? Number(latest.energy_kwh).toFixed(3) : "—";
  const latestPower = latest?.power_watts == null ? "—" : `${Number(latest.power_watts).toLocaleString(undefined, { maximumFractionDigits: 1 })} W`;

  if (!supabase) return <main className="live-auth-shell"><section className="live-auth-card"><h1>Setup required</h1><p>Configure the Supabase URL and publishable key in Vercel, then redeploy.</p></section></main>;
  if (authLoading) return <main className="live-auth-shell"><section className="live-auth-card"><h1>Loading IntelliSave…</h1></section></main>;
  if (!session) return <AuthGate mode={authMode} setMode={(mode) => { setAuthMode(mode); setAuthError(""); setAuthMessage(""); }} onSubmit={authenticate} busy={authBusy} error={authError} message={authMessage}/>;

  return <div className="live-shell">
    <aside className="live-sidebar">
      <a className="live-brand" href="#overview"><span className="live-brand-mark"><Zap size={22} fill="currentColor"/></span><span><b>intelli<span>save</span></b><small>CLOUD ENERGY</small></span></a>
      <div className="live-home"><Home size={18}/><div><small>YOUR HOME</small><b>{home?.name || homeName}</b></div></div>
      <nav className="live-nav"><a className="selected" href="#overview"><Activity size={17}/> Overview</a><a href="#connect"><Plug size={17}/> Connect meter</a></nav>
      <div className="live-spacer"/>
      <div className="live-connection"><ShieldCheck size={18}/><div><b>{home?.ha_base_url ? "Home Assistant configured" : "No source connected"}</b><small>{home?.energy_entity_id || "Connect an energy sensor"}</small></div></div>
      <button className="live-signout" onClick={async () => { setToken(""); await supabase.auth.signOut(); }}><LogOut size={17}/> Sign out</button>
    </aside>

    <main className="live-main" id="overview">
      <header className="live-header"><div className="live-mobile-brand"><Zap size={19} fill="currentColor"/> intelli<span>save</span></div><div className="live-account">Signed in · {session.user.email}</div></header>
      <section className="live-content">
        <div className="live-welcome"><div><div className="live-eyebrow">LIVE ENERGY MONITORING</div><h1>{home?.name || "Your home"}</h1><p>Readings appear here after you connect an actual Home Assistant energy sensor.</p></div>
          <button className="live-primary" onClick={syncReadings} disabled={syncing || homeLoading || !home?.energy_entity_id}><RefreshCw size={16} className={syncing ? "spin" : ""}/>{syncing ? "Syncing…" : "Sync now"}</button></div>

        {error && <div className="live-alert" role="alert"><AlertCircle size={18}/><span>{error}</span></div>}
        {notice && <div className="live-notice" role="status"><Check size={17}/>{notice}</div>}

        <div className="live-metrics">
          <article className="live-metric"><span>Latest meter total</span><b>{latestEnergy}<small> kWh</small></b><small>{latest ? new Date(latest.measured_at).toLocaleString() : "Waiting for a real sensor reading"}</small></article>
          <article className="live-metric"><span>Current power</span><b>{latestPower}</b><small>{home?.power_entity_id ? "Home Assistant sensor" : "Optional power sensor not configured"}</small></article>
          <article className="live-metric"><span>Saved readings</span><b>{readings.length}</b><small>Private to your account</small></article>
        </div>

        <section className="live-card live-chart-card"><div className="live-card-head"><div><h2>Meter history</h2><p>Real Home Assistant readings saved to your account</p></div><Clock3 size={19}/></div>
          {chartRows.length ? <div className="live-history">{chartRows.map((reading) => <div className="live-reading" key={reading.id}><div><b>{Number(reading.energy_kwh).toFixed(3)} kWh</b><small>{new Date(reading.measured_at).toLocaleString()}</small></div><span>{reading.power_watts == null ? "Power unavailable" : `${Number(reading.power_watts).toLocaleString()} W`}</span></div>)}</div>
            : <div className="live-empty"><Activity size={31}/><b>No readings yet</b><span>Connect a real meter sensor below, then choose Sync now.</span></div>}
        </section>

        <section className="live-card live-connect-card" id="connect"><div className="live-card-head"><div><h2>Connect Home Assistant</h2><p>Read-only sensor sync. IntelliSave does not control appliances.</p></div><Plug size={19}/></div>
          <div className="live-form-grid">
            <label>Home name<input value={homeName} onChange={(e) => setHomeName(e.target.value)} maxLength={80}/></label>
            <label>Home Assistant URL<input type="url" placeholder="https://home.example.com" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)}/></label>
            <label>Energy entity ID<input placeholder="sensor.home_energy_total" value={energyEntityId} onChange={(e) => setEnergyEntityId(e.target.value)}/></label>
            <label>Power entity ID <small>optional</small><input placeholder="sensor.home_power" value={powerEntityId} onChange={(e) => setPowerEntityId(e.target.value)}/></label>
            <label className="live-token-field">Long-lived access token<input type="password" autoComplete="off" placeholder="Paste token for this tab’s session" value={token} onChange={(e) => setToken(e.target.value)}/><small>Used only for this browser session; never stored in Supabase.</small></label>
          </div>
          <div className="live-connect-actions"><button className="live-primary" onClick={saveSettings} disabled={saving || homeLoading}>{saving ? "Saving…" : "Save connection settings"}</button><button className="live-secondary" onClick={syncReadings} disabled={syncing || saving || homeLoading || !home?.energy_entity_id}><RefreshCw size={15}/>{syncing ? "Syncing…" : "Connect & sync"}</button></div>
          <div className="live-help"><b>Before syncing:</b> Home Assistant must be reachable over HTTPS, the entered entity must expose a numeric kWh/Wh/MWh sensor, and its HTTP CORS allow-list must include <code>https://intellisave-cloud.vercel.app</code>. Create a long-lived token in your Home Assistant profile. <a href={HA_DOCS} target="_blank" rel="noreferrer">Home Assistant REST API documentation ↗</a></div>
        </section>
        <footer className="live-footer">Real data only · No estimates or sample appliances are shown</footer>
      </section>
    </main>
  </div>;
}

createRoot(document.getElementById("root")).render(<App/>);
