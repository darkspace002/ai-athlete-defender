import React, { useState, useMemo } from "react";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ReferenceArea,
  ResponsiveContainer, CartesianGrid, Legend, LineChart,
} from "recharts";
import {
  Activity, Users, FlaskConical, Settings, ChevronLeft, Moon,
  AlertTriangle, TrendingUp, TrendingDown, CircleDot, CalendarClock,
} from "lucide-react";

/* ─────────────────────────── design tokens ─────────────────────────── */
const T = {
  bg: "#F7F8F5",
  surface: "#FFFFFF",
  ink: "#15201B",
  inkSoft: "#5A6660",
  hairline: "#E3E8E2",
  pitch: "#1E6B4F",
  pitchSoft: "#EAF3EE",
  low: "#2C7A4B",
  mod: "#C07A14",
  high: "#C2362B",
  highSoft: "#FBEDEB",
  modSoft: "#FBF3E4",
  lowSoft: "#EAF4ED",
  imputed: "#9AA8A1",
  mono: "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  sans: "'Sora', 'Segoe UI', system-ui, sans-serif",
};

const bandOf = (p) => (p >= 60 ? "high" : p >= 30 ? "moderate" : "low");
const bandColor = { high: T.high, moderate: T.mod, low: T.low };
const bandBg = { high: T.highSoft, moderate: T.modSoft, low: T.lowSoft };

/* ─────────────────────────── mock data (deterministic) ─────────────────────────── */
// Seeded PRNG so the prototype is stable between reloads
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REGIONS = ["Hamstring", "Knee", "Ankle", "Calf", "Groin / Hip", "Quadriceps"];

function makePlayer(id, name, team, seed, profile) {
  const rnd = mulberry32(seed);
  const days = [];
  let ctl = 320 + rnd() * 60;
  for (let i = 0; i < 32; i++) {
    // profile: "spiking" load climbs late, "steady" stays flat, "recovering" tapers
    const phase =
      profile === "spiking" ? (i > 22 ? 1.45 : 0.95) :
      profile === "recovering" ? (i > 20 ? 0.6 : 1.0) : 1.0;
    const load = Math.round((260 + rnd() * 220) * phase);
    ctl = ctl * 0.965 + load * 0.035; // EWMA-ish chronic load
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

  // localization always sums to 100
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
  return (
    <svg width="80" height="26" aria-hidden="true">
      <path d={path} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

const Pill = ({ band, children }) => (
  <span style={{
    background: bandBg[band], color: bandColor[band], fontFamily: T.mono,
    fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 999,
    letterSpacing: "0.04em", textTransform: "uppercase",
  }}>{children}</span>
);

const SectionLabel = ({ children }) => (
  <div style={{
    fontFamily: T.mono, fontSize: 11, letterSpacing: "0.12em",
    textTransform: "uppercase", color: T.inkSoft, marginBottom: 10,
  }}>{children}</div>
);

/* ─────────────────────────── lower-limb localization (signature) ─────────────────────────── */
function LimbMap({ loc }) {
  const pct = Object.fromEntries(loc);
  const alpha = (name) => {
    const v = pct[name] || 0;
    return v === 0 ? 0.06 : 0.15 + (v / 100) * 0.85;
  };
  const col = (name) => `rgba(194,54,43,${alpha(name)})`;
  const Leg = ({ x, flip }) => (
    <g transform={`translate(${x},0) ${flip ? "scale(-1,1)" : ""}`}>
      {/* thigh */}
      <path d="M10 18 Q24 14 30 22 L26 78 Q18 84 8 78 Z" fill={col("Quadriceps")} stroke={T.hairline} />
      {/* knee */}
      <ellipse cx="17" cy="86" rx="11" ry="9" fill={col("Knee")} stroke={T.hairline} />
      {/* calf */}
      <path d="M9 96 Q18 92 25 96 L22 142 Q16 146 11 142 Z" fill={col("Calf")} stroke={T.hairline} />
      {/* ankle */}
      <ellipse cx="16" cy="150" rx="9" ry="7" fill={col("Ankle")} stroke={T.hairline} />
    </g>
  );
  const LegBack = ({ x, flip }) => (
    <g transform={`translate(${x},0) ${flip ? "scale(-1,1)" : ""}`}>
      <path d="M10 18 Q24 14 30 22 L26 78 Q18 84 8 78 Z" fill={col("Hamstring")} stroke={T.hairline} />
      <ellipse cx="17" cy="86" rx="11" ry="9" fill="rgba(194,54,43,0.05)" stroke={T.hairline} />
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
              {/* pelvis / groin */}
              <path d="M18 2 Q46 -6 74 2 L70 20 Q46 30 22 20 Z"
                fill={label === "Anterior" ? col("Groin / Hip") : "rgba(194,54,43,0.05)"} stroke={T.hairline} />
              <L x={12} flip={false} />
              <L x={86} flip={true} />
            </svg>
            <div style={{ fontFamily: T.mono, fontSize: 10, color: T.inkSoft, letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 4 }}>
              {label}
            </div>
          </div>
        ))}
      </div>
      <div style={{ flex: 1, minWidth: 180 }}>
        {ranked.map(([region, p]) => (
          <div key={region} style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
              <span style={{ color: T.ink, fontWeight: 600 }}>{region}</span>
              <span style={{ fontFamily: T.mono, color: T.high, fontWeight: 600 }}>{p}%</span>
            </div>
            <div style={{ height: 6, background: "#F0E6E4", borderRadius: 3 }}>
              <div style={{ width: `${p}%`, height: 6, background: T.high, borderRadius: 3, opacity: 0.25 + p / 130 }} />
            </div>
          </div>
        ))}
        <div style={{ fontSize: 11, color: T.inkSoft, marginTop: 6 }}>
          Region probabilities from the localization head · sums to 100%
        </div>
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
  const FilterBtn = ({ value, current, set }) => (
    <button onClick={() => set(value)} style={{
      fontFamily: T.mono, fontSize: 12, padding: "5px 12px", borderRadius: 999,
      border: `1px solid ${current === value ? T.pitch : T.hairline}`,
      background: current === value ? T.pitchSoft : T.surface,
      color: current === value ? T.pitch : T.inkSoft, cursor: "pointer",
    }}>{value}</button>
  );
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: T.sans, fontSize: 26, fontWeight: 700, color: T.ink, margin: 0 }}>
            Morning risk snapshot
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, color: T.inkSoft, fontSize: 13 }}>
            <CalendarClock size={14} />
            Predictions as of <span style={{ fontFamily: T.mono }}>Thu 11 Jun 2026 · 00:00 batch run</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["All", "Team A", "Team B"].map((v) => <FilterBtn key={v} value={v} current={teamFilter} set={setTeamFilter} />)}
          <span style={{ width: 1, background: T.hairline }} />
          {["All", "High", "Moderate", "Low"].map((v) => <FilterBtn key={v} value={v} current={bandFilter} set={setBandFilter} />)}
        </div>
      </div>

      {missing > 0 && (
        <div style={{
          display: "flex", alignItems: "center", gap: 8, background: T.modSoft,
          border: `1px solid #EAD9B8`, borderRadius: 10, padding: "10px 14px",
          fontSize: 13, color: "#7A5210", marginBottom: 16,
        }}>
          <AlertTriangle size={15} />
          {missing} player{missing > 1 ? "s have" : " has"} not submitted today's wellness check-in — those days will be imputed at the next run.
        </div>
      )}

      <div style={{ background: T.surface, border: `1px solid ${T.hairline}`, borderRadius: 14, overflow: "hidden" }}>
        <div style={{
          display: "grid", gridTemplateColumns: "2.2fr 1fr 1.2fr 1.4fr 1.1fr 1fr",
          padding: "10px 18px", borderBottom: `1px solid ${T.hairline}`,
          fontFamily: T.mono, fontSize: 10.5, letterSpacing: "0.1em",
          textTransform: "uppercase", color: T.inkSoft,
        }}>
          <span>Player</span><span>Risk</span><span>Top region</span>
          <span>ACWR · 14d</span><span>Data window</span><span>Check-in</span>
        </div>
        {rows.map((p) => (
          <button key={p.id} onClick={() => onOpen(p)} style={{
            display: "grid", gridTemplateColumns: "2.2fr 1fr 1.2fr 1.4fr 1.1fr 1fr",
            alignItems: "center", width: "100%", textAlign: "left",
            padding: "13px 18px", border: "none", borderBottom: `1px solid ${T.hairline}`,
            background: "transparent", cursor: "pointer",
          }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#FBFCFA")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <span>
              <span style={{ fontWeight: 600, color: T.ink, fontSize: 14 }}>{p.name}</span>
              <span style={{ fontFamily: T.mono, fontSize: 11, color: T.inkSoft, marginLeft: 8 }}>{p.team}</span>
            </span>
            <span>
              {p.daysAvailable < 32 ? (
                <span style={{ fontFamily: T.mono, fontSize: 12, color: T.inkSoft }}>—</span>
              ) : (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontFamily: T.mono, fontSize: 17, fontWeight: 600, color: bandColor[p.band] }}>{p.risk}%</span>
                  <Pill band={p.band}>{p.band}</Pill>
                </span>
              )}
            </span>
            <span style={{ fontSize: 13, color: T.ink }}>
              {p.daysAvailable < 32 ? <span style={{ color: T.inkSoft }}>building history</span> : p.loc[0][0]}
            </span>
            <span><Sparkline days={p.days} color={bandColor[p.band]} /></span>
            <span style={{ fontFamily: T.mono, fontSize: 12, color: p.daysAvailable < 32 ? T.mod : T.inkSoft }}>
              {p.daysAvailable}/32{p.imputedCount > 0 && p.daysAvailable === 32 ? ` · ${p.imputedCount} imp.` : ""}
            </span>
            <span>
              <CircleDot size={14} style={{ color: p.checkedInToday ? T.low : T.mod, verticalAlign: "-2px" }} />
              <span style={{ fontSize: 12, color: T.inkSoft, marginLeft: 5 }}>{p.checkedInToday ? "today" : "missing"}</span>
            </span>
          </button>
        ))}
      </div>
      <div style={{ fontSize: 12, color: T.inkSoft, marginTop: 12 }}>
        Players with fewer than 32 days of history show no score — the model needs the full window before its first prediction.
      </div>
    </div>
  );
}

/* ─────────────────────────── player detail (S2) ─────────────────────────── */
function PlayerDetail({ p, onBack }) {
  const chartData = p.days.map((d) => ({ ...d, name: `D${d.day}` }));
  const Card = ({ children, style }) => (
    <div style={{ background: T.surface, border: `1px solid ${T.hairline}`, borderRadius: 14, padding: 20, ...style }}>
      {children}
    </div>
  );
  return (
    <div>
      <button onClick={onBack} style={{
        display: "inline-flex", alignItems: "center", gap: 6, background: "none",
        border: "none", color: T.inkSoft, fontSize: 13, cursor: "pointer", padding: 0, marginBottom: 16,
      }}>
        <ChevronLeft size={15} /> Roster
      </button>

      {/* header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: T.sans, fontSize: 26, fontWeight: 700, color: T.ink, margin: 0 }}>{p.name}</h1>
          <div style={{ fontFamily: T.mono, fontSize: 12, color: T.inkSoft, marginTop: 4 }}>
            {p.team} · {p.historicalInjuries} previous injuries · window {p.daysAvailable}/32 days
            {p.imputedCount > 0 && ` · ${p.imputedCount} imputed`}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: T.mono, fontSize: 44, fontWeight: 700, lineHeight: 1, color: bandColor[p.band] }}>
            {p.risk}<span style={{ fontSize: 20 }}>%</span>
          </div>
          <div style={{ marginTop: 6 }}><Pill band={p.band}>{p.band} risk · next 24h</Pill></div>
        </div>
      </div>

      {/* risk spectrum bar */}
      <div style={{ position: "relative", height: 8, borderRadius: 4, marginBottom: 28, background: `linear-gradient(90deg, ${T.low}, ${T.mod} 45%, ${T.high})`, opacity: 0.9 }}>
        <div style={{
          position: "absolute", left: `${p.risk}%`, top: -4, width: 2, height: 16,
          background: T.ink, transform: "translateX(-1px)",
        }} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 16, marginBottom: 16 }}>
        <Card>
          <SectionLabel>Injury localization — lower limb</SectionLabel>
          <LimbMap loc={p.loc} />
        </Card>
        <Card>
          <SectionLabel>Contributing factors</SectionLabel>
          {p.factors.map((f, i) => (
            <div key={i} style={{ display: "flex", gap: 10, padding: "10px 0", borderBottom: i < p.factors.length - 1 ? `1px solid ${T.hairline}` : "none" }}>
              {f.icon === "up" ? <TrendingUp size={16} style={{ color: T.high, marginTop: 2 }} /> :
               f.icon === "down" ? <TrendingDown size={16} style={{ color: T.mod, marginTop: 2 }} /> :
               <Activity size={16} style={{ color: T.low, marginTop: 2 }} />}
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5, color: T.ink }}>{f.label}</div>
                <div style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 2 }}>{f.detail}</div>
              </div>
            </div>
          ))}
          <div style={{ marginTop: 14, padding: "10px 12px", background: T.pitchSoft, borderRadius: 8, fontSize: 12.5, color: T.pitch }}>
            Suggested focus: targeted eccentric loading + sleep hygiene review before next high-intensity session.
          </div>
        </Card>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <SectionLabel>Daily load & ACWR — 32-day window · shaded band = safe zone 0.80–1.30</SectionLabel>
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke={T.hairline} vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fontFamily: T.mono, fill: T.inkSoft }} interval={3} axisLine={false} tickLine={false} />
            <YAxis yAxisId="load" tick={{ fontSize: 10, fontFamily: T.mono, fill: T.inkSoft }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="acwr" orientation="right" domain={[0, 2]} tick={{ fontSize: 10, fontFamily: T.mono, fill: T.inkSoft }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ fontFamily: T.mono, fontSize: 12, border: `1px solid ${T.hairline}`, borderRadius: 8 }} />
            <ReferenceArea yAxisId="acwr" y1={0.8} y2={1.3} fill={T.pitch} fillOpacity={0.07} />
            <Bar yAxisId="load" dataKey="load" name="Daily load" radius={[3, 3, 0, 0]}>
              {chartData.map((d, i) => (
                <cell key={i} />
              ))}
            </Bar>
            <Line yAxisId="acwr" dataKey="acwr" name="ACWR" stroke={T.high} strokeWidth={2}
              dot={(props) => {
                const { cx, cy, payload, index } = props;
                return payload.imputed
                  ? <circle key={index} cx={cx} cy={cy} r={3.5} fill="#fff" stroke={T.imputed} strokeWidth={1.5} />
                  : <circle key={index} cx={cx} cy={cy} r={2} fill={T.high} />;
              }} />
            <Legend wrapperStyle={{ fontSize: 12, fontFamily: T.mono }} />
          </ComposedChart>
        </ResponsiveContainer>
        <div style={{ fontSize: 11.5, color: T.inkSoft, marginTop: 4 }}>
          Hollow points mark days reconstructed by Random Forest imputation (player missed the check-in).
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <SectionLabel>Acute vs chronic load (ATL · CTL28)</SectionLabel>
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke={T.hairline} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fontFamily: T.mono, fill: T.inkSoft }} interval={5} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fontFamily: T.mono, fill: T.inkSoft }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontFamily: T.mono, fontSize: 12, border: `1px solid ${T.hairline}`, borderRadius: 8 }} />
              <Line dataKey="atl" name="ATL (7d)" stroke={T.mod} strokeWidth={2} dot={false} />
              <Line dataKey="ctl" name="CTL (28d)" stroke={T.pitch} strokeWidth={2} dot={false} />
              <Legend wrapperStyle={{ fontSize: 12, fontFamily: T.mono }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <SectionLabel>Wellness composite — self-reported</SectionLabel>
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke={T.hairline} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fontFamily: T.mono, fill: T.inkSoft }} interval={5} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 10, fontFamily: T.mono, fill: T.inkSoft }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontFamily: T.mono, fontSize: 12, border: `1px solid ${T.hairline}`, borderRadius: 8 }} />
              <Line dataKey="sleep" name="Sleep (h)" stroke="#3D6FA8" strokeWidth={2} dot={false} />
              <Line dataKey="soreness" name="Soreness" stroke={T.high} strokeWidth={1.6} dot={false} />
              <Line dataKey="readiness" name="Readiness" stroke={T.low} strokeWidth={1.6} dot={false} />
              <Legend wrapperStyle={{ fontSize: 12, fontFamily: T.mono }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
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
      width: 40, height: 40, borderRadius: 10, marginBottom: 6,
      background: active ? T.pitchSoft : "transparent",
      color: active ? T.pitch : T.inkSoft, cursor: "pointer",
    }}>
      <Icon size={18} />
    </div>
  );
  return (
    <div style={{ display: "flex", minHeight: "100vh", background: T.bg, fontFamily: T.sans, color: T.ink }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap');
        * { box-sizing: border-box; }
        button:focus-visible { outline: 2px solid ${T.pitch}; outline-offset: 2px; }
      `}</style>
      {/* rail */}
      <aside style={{
        width: 64, borderRight: `1px solid ${T.hairline}`, background: T.surface,
        display: "flex", flexDirection: "column", alignItems: "center", padding: "16px 0",
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10, background: T.pitch, color: "#fff",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: T.mono, fontWeight: 700, fontSize: 13, marginBottom: 22,
        }}>AD</div>
        <NavItem icon={Activity} label="Risk dashboard" active />
        <NavItem icon={Users} label="Players & teams" />
        <NavItem icon={Moon} label="Wellness check-ins" />
        <NavItem icon={FlaskConical} label="Demo console" />
        <div style={{ flex: 1 }} />
        <NavItem icon={Settings} label="Settings" />
      </aside>

      <main style={{ flex: 1, padding: "28px 32px", maxWidth: 1180, margin: "0 auto", width: "100%" }}>
        {selected
          ? <PlayerDetail p={selected} onBack={() => setSelected(null)} />
          : <Roster onOpen={setSelected} />}
        <footer style={{ marginTop: 32, paddingTop: 16, borderTop: `1px solid ${T.hairline}`, fontFamily: T.mono, fontSize: 11, color: T.inkSoft }}>
          Athlete AI Defender · GRAD 2 prototype · simulated SoccerMon data · model: xgboost_injury_model.json · next batch run 00:00
        </footer>
      </main>
    </div>
  );
}
