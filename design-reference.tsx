import React, { useState } from "react";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ReferenceArea,
  ResponsiveContainer, CartesianGrid, Legend, LineChart, Cell
} from "recharts";
import {
  Activity, Users, FlaskConical, Settings, ChevronLeft, Moon,
  AlertTriangle, TrendingUp, TrendingDown, CalendarClock,
} from "lucide-react";

/* ─────────────────────────── design tokens ─────────────────────────── */
const T = {
  bg: "#F6F7F4",
  surface: "#FFFFFF",
  ink: "#16191C",
  inkSoft: "#6B7470",
  hairline: "#ECEEE8",
  lime: "#C6F12E",
  low: "#1E7A46",
  mod: "#D9930D",
  high: "#D2422F",
  highSoft: "#FBE9E6",
  modSoft: "#FBF2DD",
  lowSoft: "#E7F4EC",
  imputed: "#ECEEE8",
  darkSurface: "#1C211F",
  darkText: "#FFFFFF",
  display: "'Space Grotesk', sans-serif",
  sans: "'Inter', sans-serif",
};

const bandOf = (p) => (p >= 60 ? "high" : p >= 30 ? "moderate" : "low");
const bandColor = { high: T.high, moderate: T.mod, low: T.low };
const bandBg = { high: T.highSoft, moderate: T.modSoft, low: T.lowSoft };

/* ─────────────────────────── mock data (deterministic) ──────���──────────────────── */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePlayer(id, name, team, seed, profile) {
  const rnd = mulberry32(seed);
  const days = [];
  let ctl = 320 + rnd() * 60;
  for (let i = 0; i < 32; i++) {
    const phase =
      profile === "spiking" ? (i > 22 ? 1.45 : 0.95) :
      profile === "recovering" ? (i > 20 ? 0.6 : 1.0) : 1.0;
    const load = Math.round((260 + rnd() * 220) * phase);
    ctl = ctl * 0.965 + load * 0.035;
    const atl = days.length >= 6
      ? Math.round((days.slice(-6).reduce((s, d) => s + d.load, 0) + load) / 7)
      : load;
    const acwr = +(atl / ctl).toFixed(2);
    const imputed = rnd() < (profile === "spiking" ? 0.12 : 0.05);
    days.push({
      day: i + 1,
      load,
      atl,
      ctl: Math.round(ctl),
      acwr,
      sleep: +(profile === "spiking" && i > 24 ? 4.8 + rnd() * 1.2 : 6.5 + rnd() * 2).toFixed(1),
      soreness: Math.round(profile === "spiking" && i > 24 ? 6 + rnd() * 3 : 2 + rnd() * 4),
      stress: Math.round(profile === "spiking" && i > 22 ? 6 + rnd() * 3 : 2 + rnd() * 4),
      readiness: Math.round(profile === "spiking" && i > 24 ? 3 + rnd() * 3 : 6 + rnd() * 3),
      imputed,
    });
  }
  const last = days[days.length - 1];
  const risk =
    profile === "spiking" ? 70 + Math.round(rnd() * 20) :
    profile === "elevated" ? 38 + Math.round(rnd() * 18) :
    6 + Math.round(rnd() * 18);

  let loc;
  if (risk >= 60) loc = [["Hamstring", 58], ["Ankle", 24], ["Knee", 12], ["Calf", 6]];
  else if (risk >= 30) loc = [["Knee", 44], ["Groin / Hip", 31], ["Hamstring", 25]];
  else loc = [["Calf", 40], ["Ankle", 35], ["Knee", 25]];

  const imputedCount = days.filter((d) => d.imputed).length;
  const checkedInToday = rnd() > 0.2;

  const factors = [];
  if (last.acwr > 1.3) factors.push({ icon: "up", label: "ACWR spiked", detail: `${last.acwr} — above the 1.30 safe ceiling` });
  if (last.sleep < 6) factors.push({ icon: "down", label: "Sleep trending down", detail: `${last.sleep} h avg over last 3 nights` });
  if (last.soreness >= 6) factors.push({ icon: "up", label: "Soreness elevated", detail: `Self-reported ${last.soreness}/10 yesterday` });
  if (last.stress >= 6) factors.push({ icon: "up", label: "Stress accumulation", detail: `Rolling 7-day stress sum in top quartile` });
  if (factors.length === 0) factors.push({ icon: "ok", label: "Load well managed", detail: `ACWR ${last.acwr} inside the 0.80–1.30 zone` });

  return {
    id, name, team, risk, band: bandOf(risk), days, loc, factors,
    imputedCount, checkedInToday,
    historicalInjuries: Math.round(rnd() * 4),
    daysAvailable: profile === "new" ? 19 : 32,
  };
}

const PLAYERS = [
  makePlayer("p_07", "Ingrid Bakken", "Team A", 11, "spiking"),
  makePlayer("p_14", "Maren Solheim", "Team A", 23, "spiking"),
  makePlayer("p_02", "Live Andresen", "Team B", 31, "elevated"),
  makePlayer("p_21", "Sofie Nygaard", "Team A", 47, "elevated"),
  makePlayer("p_09", "Thea Lunde", "Team B", 53, "steady"),
  makePlayer("p_18", "Nora Vik", "Team B", 61, "steady"),
  makePlayer("p_05", "Emma Haugen", "Team A", 73, "recovering"),
  makePlayer("p_11", "Julie Strand", "Team B", 83, "steady"),
  makePlayer("p_26", "Selma Dahl", "Team A", 97, "new"),
].sort((a, b) => b.risk - a.risk);

/* ─────────────────────────── small pieces ─────────────────────────── */
const Sparkline = ({ days, color }) => {
  const pts = days.slice(-14).map((d) => d.acwr);
  const min = Math.min(...pts), max = Math.max(...pts);
  const norm = (v) => 22 - ((v - min) / (max - min || 1)) * 18;
  const path = pts.map((v, i) => `${i === 0 ? "M" : "L"}${i * 6},${norm(v)}`).join(" ");
  const lastX = (pts.length - 1) * 6;
  const lastY = norm(pts[pts.length - 1]);
  return (
    <svg width="80" height="26" aria-hidden="true" style={{ overflow: "visible" }}>
      <path d={path} fill="none" stroke={T.ink} strokeWidth="1.5" strokeLinecap="round" opacity={0.2} />
      <circle cx={lastX} cy={lastY} r="3" fill={color} />
    </svg>
  );
};

const Pill = ({ band, children }) => (
  <span style={{
    background: bandBg[band], color: bandColor[band], fontFamily: T.sans,
    fontSize: 11, fontWeight: 500, padding: "4px 10px", borderRadius: 999,
    letterSpacing: "0.08em", textTransform: "uppercase", display: "inline-flex",
    alignItems: "center"
  }}>{children}</span>
);

const SectionLabel = ({ children }) => (
  <div style={{
    fontFamily: T.sans, fontSize: 11, letterSpacing: "0.08em", fontWeight: 500,
    textTransform: "uppercase", color: T.inkSoft, marginBottom: 12,
  }}>{children}</div>
);

/* ─────────────────────────── player detail (S2) ─────────────────────────── */
function PlayerDetail({ p, onBack }) {
  const chartData = p.days.map((d) => ({ ...d, name: `D${d.day}` }));
  const Card = ({ children, style }) => (
    <div style={{ background: T.surface, border: `1px solid ${T.hairline}`, borderRadius: 18, padding: 24, ...style }}>
      {children}
    </div>
  );
  
  /* ─────────────────────────── lower-limb localization (signature) ──────────────────────��──── */
  function LimbMap({ loc }) {
    const pct = Object.fromEntries(loc);
    const alpha = (name) => {
      const v = pct[name] || 0;
      return v === 0 ? 0.06 : 0.15 + (v / 100) * 0.85;
    };
    const col = (name) => `rgba(210,66,47,${alpha(name)})`;
    const Leg = ({ x, flip }) => (
      <g transform={`translate(${x},0) ${flip ? "scale(-1,1)" : ""}`}>
        <path d="M10 18 Q24 14 30 22 L26 78 Q18 84 8 78 Z" fill={col("Quadriceps")} stroke={T.hairline} />
        <ellipse cx="17" cy="86" rx="11" ry="9" fill={col("Knee")} stroke={T.hairline} />
        <path d="M9 96 Q18 92 25 96 L22 142 Q16 146 11 142 Z" fill={col("Calf")} stroke={T.hairline} />
        <ellipse cx="16" cy="150" rx="9" ry="7" fill={col("Ankle")} stroke={T.hairline} />
      </g>
    );
    const LegBack = ({ x, flip }) => (
      <g transform={`translate(${x},0) ${flip ? "scale(-1,1)" : ""}`}>
        <path d="M10 18 Q24 14 30 22 L26 78 Q18 84 8 78 Z" fill={col("Hamstring")} stroke={T.hairline} />
        <ellipse cx="17" cy="86" rx="11" ry="9" fill="rgba(210,66,47,0.05)" stroke={T.hairline} />
        <path d="M9 96 Q18 92 25 96 L22 142 Q16 146 11 142 Z" fill={col("Calf")} stroke={T.hairline} />
        <ellipse cx="16" cy="150" rx="9" ry="7" fill={col("Ankle")} stroke={T.hairline} />
      </g>
    );
    const ranked = [...loc].sort((a, b) => b[1] - a[1]);
    return (
      <div style={{ display: "flex", gap: 28, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 22 }}>
          {[["Anterior", Leg], ["Posterior", LegBack]].map(([label, L]) => (
            <div key={label} style={{ textAlign: "center" }}>
              <svg width="92" height="166" viewBox="0 0 92 166" role="img" aria-label={`${label} lower-limb risk map`}>
                <path d="M18 2 Q46 -6 74 2 L70 20 Q46 30 22 20 Z"
                  fill={label === "Anterior" ? col("Groin / Hip") : "rgba(210,66,47,0.05)"} stroke={T.hairline} />
                <L x={12} flip={false} />
                <L x={86} flip={true} />
              </svg>
              <div style={{ fontFamily: T.sans, fontSize: 10, color: T.inkSoft, letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 4 }}>
                {label}
              </div>
            </div>
          ))}
        </div>
        <div style={{ flex: 1, minWidth: 180 }}>
          {ranked.map(([region, p]) => (
            <div key={region} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: T.ink, fontWeight: 600, fontFamily: T.sans }}>{region}</span>
                <span style={{ fontFamily: T.display, color: T.high, fontWeight: 700 }}>{p}%</span>
              </div>
              <div style={{ height: 6, background: T.highSoft, borderRadius: 3 }}>
                <div style={{ width: `${p}%`, height: 6, background: T.high, borderRadius: 3, opacity: 0.25 + p / 130 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <button onClick={onBack} style={{
        display: "inline-flex", alignItems: "center", gap: 6, background: "none",
        border: "none", color: T.inkSoft, fontSize: 13, cursor: "pointer", padding: 0, marginBottom: 16,
        fontFamily: T.sans, fontWeight: 500
      }}>
        <ChevronLeft size={15} /> Roster
      </button>

      {/* header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: T.display, fontSize: 32, fontWeight: 700, color: T.ink, margin: 0, letterSpacing: "-0.02em" }}>{p.name}</h1>
          <div style={{ fontFamily: T.sans, fontSize: 13, color: T.inkSoft, marginTop: 4 }}>
            {p.team} · {p.historicalInjuries} previous injuries · window <span style={{ fontFamily: T.display, fontWeight: 700 }}>{p.daysAvailable}/32</span> days
            {p.imputedCount > 0 && ` · ${p.imputedCount} imputed`}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: T.display, fontSize: 44, fontWeight: 700, lineHeight: 1, color: bandColor[p.band], letterSpacing: "-0.02em" }}>
            {p.risk}<span style={{ fontSize: 20 }}>%</span>
          </div>
          <div style={{ marginTop: 8 }}><Pill band={p.band}>{p.band} risk · next 24h</Pill></div>
        </div>
      </div>

      <div style={{ position: "relative", height: 6, borderRadius: 3, marginBottom: 28, background: `linear-gradient(90deg, ${T.low}, ${T.mod} 45%, ${T.high})`, opacity: 0.9 }}>
        <div style={{
          position: "absolute", left: `${p.risk}%`, top: -5, width: 3, height: 16, borderRadius: 1.5,
          background: T.ink, transform: "translateX(-1px)",
        }} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 24, marginBottom: 24 }}>
        <Card>
          <SectionLabel>Injury localization — lower limb</SectionLabel>
          <LimbMap loc={p.loc} />
        </Card>
        <Card>
          <SectionLabel>Contributing factors</SectionLabel>
          {p.factors.map((f, i) => (
            <div key={i} style={{ display: "flex", gap: 12, padding: "12px 0", borderBottom: i < p.factors.length - 1 ? `1px solid ${T.hairline}` : "none" }}>
              {f.icon === "up" ? <TrendingUp size={16} style={{ color: T.high, marginTop: 2 }} /> :
               f.icon === "down" ? <TrendingDown size={16} style={{ color: T.mod, marginTop: 2 }} /> :
               <Activity size={16} style={{ color: T.low, marginTop: 2 }} />}
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: T.ink, fontFamily: T.sans }}>{f.label}</div>
                <div style={{ fontSize: 13, color: T.inkSoft, marginTop: 4, fontFamily: T.sans }}>{f.detail}</div>
              </div>
            </div>
          ))}
          <div style={{ marginTop: 16, padding: "12px 16px", background: T.lime, color: T.ink, borderRadius: 12, fontSize: 13, fontFamily: T.sans, fontWeight: 500 }}>
            Suggested focus: targeted eccentric loading + sleep hygiene review before next high-intensity session.
          </div>
        </Card>
      </div>

      <Card style={{ marginBottom: 24 }}>
        <SectionLabel>Daily load & ACWR — 32-day window</SectionLabel>
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke={T.hairline} vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: T.sans, fill: T.inkSoft }} interval={3} axisLine={false} tickLine={false} />
            <YAxis yAxisId="load" tick={{ fontSize: 11, fontFamily: T.display, fill: T.inkSoft }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="acwr" orientation="right" domain={[0, 2]} tick={{ fontSize: 11, fontFamily: T.display, fill: T.inkSoft }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ fontFamily: T.sans, fontSize: 12, border: `1px solid ${T.hairline}`, borderRadius: 12, boxShadow: "none" }} />
            <ReferenceArea yAxisId="acwr" y1={0.8} y2={1.3} fill={T.lime} fillOpacity={0.15} />
            <Bar yAxisId="load" dataKey="load" name="Daily load" fill={T.hairline} radius={[4, 4, 0, 0]}>
              {chartData.map((d, i) => (
                <Cell key={i} fill={T.hairline} />
              ))}
            </Bar>
            <Line yAxisId="acwr" dataKey="acwr" name="ACWR" stroke={T.high} strokeWidth={2.5}
              dot={(props) => {
                const { cx, cy, payload, index } = props;
                return payload.imputed
                  ? <circle key={index} cx={cx} cy={cy} r={4} fill="#fff" stroke={T.inkSoft} strokeWidth={1.5} />
                  : <circle key={index} cx={cx} cy={cy} r={2.5} fill={T.high} />;
              }} />
            <Legend wrapperStyle={{ fontSize: 12, fontFamily: T.sans }} />
          </ComposedChart>
        </ResponsiveContainer>
      </Card>
      
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <Card>
          <SectionLabel>Acute vs chronic load (ATL · CTL28)</SectionLabel>
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke={T.hairline} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: T.sans, fill: T.inkSoft }} interval={5} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fontFamily: T.display, fill: T.inkSoft }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontFamily: T.sans, fontSize: 12, border: `1px solid ${T.hairline}`, borderRadius: 12 }} />
              <Line dataKey="atl" name="ATL (7d)" stroke={T.mod} strokeWidth={2} dot={false} />
              <Line dataKey="ctl" name="CTL (28d)" stroke={T.ink} strokeWidth={2} dot={false} />
              <Legend wrapperStyle={{ fontSize: 12, fontFamily: T.sans }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <SectionLabel>Wellness composite — self-reported</SectionLabel>
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke={T.hairline} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: T.sans, fill: T.inkSoft }} interval={5} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 11, fontFamily: T.display, fill: T.inkSoft }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontFamily: T.sans, fontSize: 12, border: `1px solid ${T.hairline}`, borderRadius: 12 }} />
              <Line dataKey="sleep" name="Sleep (h)" stroke="#3D6FA8" strokeWidth={2} dot={false} />
              <Line dataKey="soreness" name="Soreness" stroke={T.high} strokeWidth={2} dot={false} />
              <Line dataKey="readiness" name="Readiness" stroke={T.low} strokeWidth={2} dot={false} />
              <Legend wrapperStyle={{ fontSize: 12, fontFamily: T.sans }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}

/* ─────────────────────────── roster view (S1) ─────────────────────────── */
function Roster({ onOpen }) {
  const [teamFilter, setTeamFilter] = useState("All");
  const [bandFilter, setBandFilter] = useState("All");
  const rows = PLAYERS.filter(
    (p) => (teamFilter === "All" || p.team === teamFilter) &&
           (bandFilter === "All" || p.band === bandFilter.toLowerCase())
  );
  const missing = PLAYERS.filter((p) => !p.checkedInToday).length;
  const highRiskCount = PLAYERS.filter((p) => p.band === "high").length;
  
  const FilterBtn = ({ value, current, set }) => (
    <button onClick={() => set(value)} style={{
      fontFamily: T.sans, fontSize: 13, fontWeight: 500, padding: "6px 16px", borderRadius: 999,
      border: `1px solid ${current === value ? T.lime : T.hairline}`,
      background: current === value ? T.lime : T.surface,
      color: current === value ? T.ink : T.inkSoft, cursor: "pointer",
      transition: "all 0.15s ease"
    }}>{value}</button>
  );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 32 }}>
        <div>
          <h1 style={{ fontFamily: T.display, fontSize: 28, fontWeight: 700, color: T.ink, margin: 0, letterSpacing: "-0.02em" }}>
            Morning risk snapshot
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, color: T.inkSoft, fontSize: 13, fontFamily: T.sans, fontWeight: 400 }}>
            <CalendarClock size={15} />
            Predictions as of <span style={{ fontFamily: T.display, fontWeight: 700, letterSpacing: "-0.02em", color: T.inkSoft }}>Thu 11 Jun 2026</span> <span style={{ opacity: 0.6 }}>· 00:00 batch run</span>
          </div>
          {missing > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 12, color: T.mod, fontSize: 13, fontFamily: T.sans, fontWeight: 500 }}>
              <AlertTriangle size={14} />
              {missing} player{missing > 1 ? "s have" : " has"} not submitted today's wellness check-in
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontFamily: T.sans, fontSize: 11, fontWeight: 600, color: T.inkSoft, textTransform: "uppercase", letterSpacing: "0.08em" }}>Team</div>
            <div style={{ display: "flex", gap: 8 }}>
              {["All", "Team A", "Team B"].map((v) => <FilterBtn key={v} value={v} current={teamFilter} set={setTeamFilter} />)}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontFamily: T.sans, fontSize: 11, fontWeight: 600, color: T.inkSoft, textTransform: "uppercase", letterSpacing: "0.08em" }}>Risk</div>
            <div style={{ display: "flex", gap: 8 }}>
              {["All", "High", "Moderate", "Low"].map((v) => <FilterBtn key={v} value={v} current={bandFilter} set={setBandFilter} />)}
            </div>
          </div>
        </div>
      </div>

      <div style={{ background: T.darkSurface, color: T.darkText, borderRadius: 18, padding: 24, marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative", overflow: "hidden" }}>
        <svg style={{ position: "absolute", bottom: -20, left: -20, opacity: 0.15 }} width="150" height="150" viewBox="0 0 100 100" fill="none">
          <rect x="10" y="10" width="80" height="80" stroke={T.lime} strokeWidth="2" transform="rotate(15 50 50)" />
          <rect x="20" y="20" width="60" height="60" stroke={T.lime} strokeWidth="2" transform="rotate(30 50 50)" />
        </svg>
        <div style={{ display: "flex", alignItems: "center", gap: 16, zIndex: 1 }}>
          <div style={{ fontFamily: T.display, fontSize: 44, fontWeight: 700, color: T.lime, letterSpacing: "-0.02em", lineHeight: 1 }}>
            {highRiskCount}
          </div>
          <div style={{ fontFamily: T.sans, fontSize: 15, fontWeight: 500, color: T.darkText, opacity: 0.9 }}>
            Players at high risk today
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, zIndex: 1, maxWidth: 420, textAlign: "left" }}>
          <div style={{ fontFamily: T.sans, fontSize: 11, fontWeight: 600, color: T.darkText, opacity: 0.5, textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Suggestion
          </div>
          <div style={{ fontFamily: T.sans, fontSize: 14, color: T.darkText, opacity: 0.7, fontWeight: 400, lineHeight: 1.4 }}>
            Consider adjusting training loads and reviewing sleep hygiene for these athletes before today's session.
          </div>
        </div>
      </div>

      <div style={{ background: T.surface, border: `1px solid ${T.hairline}`, borderRadius: 18, overflow: "hidden" }}>
        <div style={{
          display: "grid", gridTemplateColumns: "2fr 1.5fr 1.2fr 1fr 1.2fr 1fr",
          padding: "24px 24px 16px 24px", borderBottom: `1px solid ${T.hairline}`,
          fontFamily: T.sans, fontSize: 11, fontWeight: 500, letterSpacing: "0.08em",
          textTransform: "uppercase", color: T.inkSoft,
        }}>
          <span>Player</span><span>Risk</span><span>Top region</span>
          <span>ACWR · 14d</span><span>Data window</span><span>Check-in</span>
        </div>
        {rows.map((p, index) => (
          <button key={p.id} onClick={() => onOpen(p)} style={{
            display: "grid", gridTemplateColumns: "2fr 1.5fr 1.2fr 1fr 1.2fr 1fr",
            alignItems: "center", width: "100%", textAlign: "left",
            padding: "16px 24px", border: "none", borderBottom: index === rows.length - 1 ? "none" : `1px solid ${T.hairline}`,
            background: "transparent", cursor: "pointer", transition: "background 0.15s ease"
          }}
            onMouseEnter={(e) => (e.currentTarget.style.background = T.bg)}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <span>
              <div style={{ fontWeight: 600, color: T.ink, fontSize: 15, fontFamily: T.sans }}>{p.name}</div>
              <div style={{ fontFamily: T.sans, fontSize: 12, color: T.inkSoft, marginTop: 2, fontWeight: 400 }}>{p.team}</div>
            </span>
            <span>
              {p.daysAvailable < 32 ? (
                <span style={{ fontFamily: T.display, fontSize: 22, color: T.inkSoft, fontWeight: 700 }}>—</span>
              ) : (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontFamily: T.display, fontSize: 22, fontWeight: 700, color: bandColor[p.band], letterSpacing: "-0.02em" }}>{p.risk}%</span>
                  <Pill band={p.band}>{p.band}</Pill>
                </span>
              )}
            </span>
            <span style={{ fontSize: 14, color: T.ink, fontFamily: T.sans, fontWeight: 500 }}>
              {p.daysAvailable < 32 ? <span style={{ color: T.inkSoft, fontWeight: 400 }}>building history</span> : p.loc[0][0]}
            </span>
            <span><Sparkline days={p.days} color={bandColor[p.band]} /></span>
            <span style={{ fontFamily: T.display, fontSize: 15, color: p.daysAvailable < 32 ? T.mod : T.ink, fontWeight: 700, letterSpacing: "-0.02em", display: "flex", alignItems: "center" }}>
              {p.daysAvailable}/32
              {p.imputedCount > 0 && p.daysAvailable === 32 && (
                <span style={{ 
                  background: T.hairline, color: T.inkSoft, fontSize: 11, fontWeight: 500, 
                  padding: "2px 8px", borderRadius: 999, marginLeft: 10, fontFamily: T.sans, 
                  textTransform: "uppercase", letterSpacing: "0.08em", display: "inline-block" 
                }}>
                  {p.imputedCount} imputed
                </span>
              )}
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {p.checkedInToday ? (
                <><div style={{ width: 8, height: 8, borderRadius: "50%", background: T.hairline }} /><span style={{ fontSize: 13, color: T.inkSoft, fontFamily: T.sans, fontWeight: 400 }}>Today</span></>
              ) : (
                <><div style={{ width: 8, height: 8, borderRadius: "50%", background: T.mod }} /><span style={{ fontSize: 13, color: T.mod, fontFamily: T.sans, fontWeight: 500 }}>Missing</span></>
              )}
            </span>
          </button>
        ))}
      </div>
      <div style={{ fontSize: 13, color: T.inkSoft, marginTop: 16, fontFamily: T.sans, textAlign: "center" }}>
        Players with fewer than 32 days of history show no score — the model needs the full window before its first prediction.
      </div>
    </div>
  );
}

/* ─────────────────────────── shell ─────────────────────────── */
export default function App() {
  const [selected, setSelected] = useState(null);
  
  const NavItem = ({ icon: Icon, label, active }) => (
    <div title={label} style={{
      display: "flex", alignItems: "center", justifyContent: "center",
      width: 44, height: 44, borderRadius: 12, marginBottom: 8,
      background: active ? T.lime : "transparent",
      color: active ? T.ink : T.inkSoft, cursor: "pointer",
      transition: "all 0.15s ease"
    }}>
      <Icon size={20} strokeWidth={active ? 2.5 : 2} />
    </div>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: T.bg, fontFamily: T.sans, color: T.ink }}>
      <aside style={{
        width: 72, borderRight: `1px solid ${T.hairline}`, background: T.surface,
        display: "flex", flexDirection: "column", alignItems: "center", padding: "20px 0",
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12, background: T.ink, color: T.surface,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: T.display, fontWeight: 700, fontSize: 16, marginBottom: 28, letterSpacing: "-0.02em"
        }}>AD</div>
        <NavItem icon={Activity} label="Risk dashboard" active />
        <NavItem icon={Users} label="Players & teams" />
        <NavItem icon={Moon} label="Wellness check-ins" />
        <NavItem icon={FlaskConical} label="Demo console" />
        <div style={{ flex: 1 }} />
        <NavItem icon={Settings} label="Settings" />
      </aside>

      <main style={{ flex: 1, padding: "40px 48px", maxWidth: 1200, margin: "0 auto", width: "100%" }}>
        {selected
          ? <PlayerDetail p={selected} onBack={() => setSelected(null)} />
          : <Roster onOpen={setSelected} />}
      </main>
    </div>
  );
}
