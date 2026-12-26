import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  Activity,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  Eye,
  Gauge,
  Info,
  LocateFixed,
  MapPin,
  Menu,
  Navigation,
  Radio,
  RefreshCw,
  ShieldAlert,
  SunMedium,
  Thermometer,
  Wind,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type WeatherSnapshot = {
  temperature: number;
  apparent: number;
  humidity: number;
  wind: number;
  direction: number;
  precipitation: number;
  weatherCode: number;
  time: string;
  source: "OpenWeather" | "Open-Meteo" | "Sin datos";
};

type ForecastDay = {
  date: string;
  label: string;
  code: number;
  max: number;
  min: number;
  rain: number;
};

type Storm = {
  id: string;
  name: string;
  distance: number;
  bearing: string;
  speed: number;
  intensity: "Baja" | "Moderada" | "Alta" | "Severa";
  eta: string;
  x: number;
  y: number;
  driftX: number;
  driftY: number;
  note: string;
  movement?: string;
  source?: "OpenWeather" | "Open-Meteo";
};

type WeatherAlert = {
  id: string;
  title: string;
  source: string;
  description: string;
  start: string | null;
  end: string | null;
  severity: string;
};

const CITY = { lat: -28.4686, lon: -65.7795 };

const severityStyles = {
  Baja: { color: "#6de3e2", soft: "rgba(109,227,226,.12)", label: "Baja" },
  Moderada: { color: "#f4c95d", soft: "rgba(244,201,93,.14)", label: "Moderada" },
  Alta: { color: "#f28b63", soft: "rgba(242,139,99,.14)", label: "Alta" },
  Severa: { color: "#fb5d5d", soft: "rgba(251,93,93,.16)", label: "Severa" },
};

function weatherIcon(code: number, className = "h-5 w-5") {
  if (code >= 95) return <CloudLightning className={className} />;
  if (code >= 51) return <CloudRain className={className} />;
  if (code === 0) return <SunMedium className={className} />;
  if (code <= 3) return <CloudSun className={className} />;
  return <Cloud className={className} />;
}

function weatherLabel(code: number) {
  if (code >= 95) return "Tormentas";
  if (code >= 80) return "Chaparrones";
  if (code >= 51) return "Lluvia débil";
  if (code === 0) return "Despejado";
  if (code <= 3) return "Parcialmente nublado";
  return "Nublado";
}

function formatSync(iso?: string) {
  if (!iso) return "esperando datos";
  return new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

function formatToday() {
  return new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Argentina/Catamarca" }).format(new Date()).replace(".", "").toUpperCase();
}

function getWindDirection(degrees: number) {
  const directions = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  return directions[Math.round(degrees / 45) % 8];
}

function normalizeForecast(data: any): ForecastDay[] {
  if (!data?.daily?.time) return [];
  return data.daily.time.map((date: string, index: number) => ({
    date,
    label: index === 0 ? "Hoy" : index === 1 ? "Mañana" : new Intl.DateTimeFormat("es-AR", { weekday: "short" }).format(new Date(`${date}T12:00:00`)).replace(".", ""),
    code: data.daily.weather_code[index],
    max: Math.round(data.daily.temperature_2m_max[index]),
    min: Math.round(data.daily.temperature_2m_min[index]),
    rain: data.daily.precipitation_probability_max[index] ?? 0,
  }));
}

function formatAlertTime(iso: string | null) {
  if (!iso) return "Sin horario informado";
  return new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

function RadarOverlay({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  const zoom = 7;
  const latRad = (CITY.lat * Math.PI) / 180;
  const centerX = Math.floor(((CITY.lon + 180) / 360) * 2 ** zoom);
  const centerY = Math.floor(((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * 2 ** zoom);
  const tiles = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: centerX + dx, y: centerY + dy })));
  return <div className="radar-tile-layer" aria-hidden="true">{tiles.map((tile) => <img key={`${tile.x}-${tile.y}`} src={`/api/weather/radar/precipitation_new/${zoom}/${tile.x}/${tile.y}`} alt="" />)}</div>;
}

export default function Home() {
  const [snapshot, setSnapshot] = useState<WeatherSnapshot | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [storms, setStorms] = useState<Storm[]>([]);
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);
  const [alertSource, setAlertSource] = useState("Cargando");
  const [stormSource, setStormSource] = useState<"OpenWeather" | "Open-Meteo" | "Sin radar">("Sin radar");
  const [radarEnabled, setRadarEnabled] = useState(false);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [selectedStormId, setSelectedStormId] = useState<string | null>(null);
  const [forecastMode, setForecastMode] = useState<"temp" | "rain">("temp");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const selectedStorm = storms.find((storm) => storm.id === selectedStormId) ?? storms[0];
  const centerRisk = useMemo(() => storms.some((storm) => storm.distance < 45 && ["Alta", "Severa"].includes(storm.intensity)), [storms]);

  const loadWeather = async () => {
    setLoadingWeather(true);
    try {
      const dashboardResponse = await fetch("/api/weather/dashboard");
      if (dashboardResponse.ok) {
        const dashboard = await dashboardResponse.json();
        setSnapshot(dashboard.current);
        setForecast(dashboard.forecast ?? []);
        setStorms(dashboard.storms ?? []);
        setAlerts(dashboard.alerts ?? []);
        setAlertSource(dashboard.alertSource ?? "OpenWeather");
        setStormSource(dashboard.stormSource ?? "OpenWeather");
        setRadarEnabled(Boolean(dashboard.radar?.enabled));
        setSelectedStormId(dashboard.storms?.[0]?.id ?? null);
        return;
      }

      const params = new URLSearchParams({
        latitude: String(CITY.lat),
        longitude: String(CITY.lon),
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        timezone: "America/Argentina/Catamarca",
        forecast_days: "7",
      });
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
      if (!response.ok) throw new Error("weather request failed");
      const data = await response.json();
      setSnapshot({
        temperature: Math.round(data.current.temperature_2m),
        apparent: Math.round(data.current.apparent_temperature * 10) / 10,
        humidity: Math.round(data.current.relative_humidity_2m),
        wind: Math.round(data.current.wind_speed_10m),
        direction: data.current.wind_direction_10m,
        precipitation: data.current.precipitation,
        weatherCode: data.current.weather_code,
        time: new Date().toISOString(),
        source: "Open-Meteo",
      });
      setForecast(normalizeForecast(data));
      setStorms([]);
      setAlerts([]);
      setAlertSource("Open-Meteo");
      setStormSource("Sin radar");
      setRadarEnabled(false);
    } catch {
      setSnapshot(null);
      setForecast([]);
      setStorms([]);
      setAlerts([]);
      setAlertSource("Sin proveedor");
      setStormSource("Sin radar");
      setRadarEnabled(false);
    } finally {
      setLoadingWeather(false);
    }
  };

  useEffect(() => {
    void loadWeather();
  }, []);

  return (
    <div className="cataclima-shell min-h-screen bg-[#07131f] text-[#ecf6f5]">
      <aside className={`cataclima-sidebar ${mobileNavOpen ? "is-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true"><span /><i /><b /></div>
          <div>
            <div className="brand-name">cataclima</div>
            <div className="brand-caption">alertas tempranas</div>
          </div>
          <button className="mobile-close" onClick={() => setMobileNavOpen(false)} aria-label="Cerrar menú"><X /></button>
        </div>

        <div className="sidebar-location">
          <MapPin className="h-4 w-4 text-[#6de3e2]" />
          <div><strong>Catamarca</strong><span>San Fernando del Valle</span></div>
        </div>

        <nav className="sidebar-nav" aria-label="Navegación principal">
          <button className="nav-item active"><Activity /> <span>Resumen general</span><ChevronRight className="nav-arrow" /></button>
          <button className="nav-item"><ShieldAlert /> <span>Alertas activas</span>{alerts.length > 0 && <span className="nav-count">{alerts.length}</span>}</button>
          <button className="nav-item"><Radio /> <span>Radar de tormentas</span></button>
          <button className="nav-item"><CalendarDays /> <span>Pronóstico extendido</span></button>
        </nav>

        <div className="sidebar-bottom">
          <div className="mini-status"><span className="status-dot" /><div><strong>Sistema operativo</strong><small>Última sincronización {formatSync(snapshot?.time)}</small></div></div>
          <div className="sidebar-help"><Info className="h-4 w-4" /><span>Cataclima combina datos meteorológicos con señales locales para anticipar cambios.</span></div>
          <div className="sidebar-version">CATACLIMA / PANEL 01.0</div>
        </div>
      </aside>

      {mobileNavOpen && <button className="mobile-overlay" onClick={() => setMobileNavOpen(false)} aria-label="Cerrar navegación" />}

      <main className="cataclima-main">
        <header className="topbar">
          <div className="topbar-title"><button className="mobile-menu" onClick={() => setMobileNavOpen(true)} aria-label="Abrir menú"><Menu /></button><div><p className="eyebrow">MONITOREO LOCAL / {formatToday()}</p><h1>El cielo cambia. Vos lo ves venir.</h1></div></div>
          <div className="topbar-actions"><div className="live-pill"><span className="status-dot" /> <span>Monitoreo en vivo</span></div><Button variant="ghost" size="icon" className="top-icon"><Bell /></Button><div className="avatar">LG</div></div>
        </header>

        <section className={`risk-banner ${centerRisk ? "risk-active" : ""}`}>
          <div className="risk-icon"><ShieldAlert /></div>
          <div className="risk-copy"><span>RIESGO PARA EL CENTRO</span><strong>{centerRisk ? "Tormenta intensa aproximándose" : "Sin riesgo inmediato"}</strong><p>{centerRisk && selectedStorm ? `La ${selectedStorm.name.toLowerCase()} se acerca desde el ${selectedStorm.bearing}. Tiempo estimado: ${selectedStorm.eta}.` : storms.length ? "Las señales detectadas se mantienen fuera del umbral de impacto." : "No se detectan tormentas cercanas con la fuente disponible."}</p></div>
          <div className="risk-meta"><span className="risk-meter"><i /><i /><i /><i /></span><span>nivel {centerRisk ? "alto" : "bajo"}</span></div>
          <Button variant="ghost" className="risk-link">Ver detalle <ChevronRight /></Button>
        </section>

        <div className="content-grid">
          <section className="current-card panel-card">
            <div className="section-heading"><div><p className="eyebrow">CONDICIONES ACTUALES</p><h2>Ahora en la ciudad</h2></div><button className="refresh-control" onClick={() => void loadWeather()} disabled={loadingWeather}><RefreshCw className={loadingWeather ? "spin" : ""} /> Actualizar</button></div>
            <div className="current-main"><div className="current-temp">{snapshot?.temperature ?? "—"}{snapshot && <span>°C</span>}</div><div className="current-condition">{weatherIcon(snapshot?.weatherCode ?? 0, "h-10 w-10 text-[#f4c95d]")}<div><strong>{snapshot ? weatherLabel(snapshot.weatherCode) : "Esperando datos"}</strong><span>{snapshot ? `Sensación de ${snapshot.apparent}°` : "Consulta en curso"}</span></div></div></div>
            <div className="metric-row"><div className="metric"><Droplets /><div><span>Humedad</span><strong>{snapshot ? `${snapshot.humidity}%` : "—"}</strong></div></div><div className="metric"><Wind /><div><span>Viento</span><strong>{snapshot ? `${snapshot.wind} km/h ` : "— "}{snapshot && <em>{getWindDirection(snapshot.direction)}</em>}</strong></div></div><div className="metric"><CloudRain /><div><span>Precipitación</span><strong>{snapshot ? `${snapshot.precipitation} mm` : "—"}</strong></div></div></div>
            <div className="data-note"><span className="source-dot" /> Fuente: {snapshot?.source ?? "Cargando"} <span className="note-separator" /> Actualizado {formatSync(snapshot?.time)}</div>
          </section>

          <section className="map-card panel-card">
            <div className="section-heading map-heading"><div><p className="eyebrow">RADAR DE TORMENTAS</p><h2>Qué se mueve cerca</h2></div><div className="map-controls"><button className="map-control active"><Eye /> Riesgo</button><button className="map-control"><LocateFixed /> Centro</button></div></div>
            <div className="radar-map" role="img" aria-label="Mapa estilizado de tormentas alrededor del centro de Catamarca">
              <RadarOverlay enabled={radarEnabled} /><div className="map-grid-lines" /><div className="map-river" /><div className="map-road road-a" /><div className="map-road road-b" /><div className="map-road road-c" />
              <div className="map-label label-north">VALLE CENTRAL</div><div className="map-label label-east">HUAYCAMA</div><div className="map-label label-south">EL PORTEZUELO</div>
              <div className="radar-ring ring-one" /><div className="radar-ring ring-two" /><div className="radar-ring ring-three" />
              <div className="center-marker"><span className="center-pulse" /><div><MapPin /> <strong>Centro</strong><small>San Fernando</small></div></div>
              {storms.map((storm) => { const severity = severityStyles[storm.intensity]; return <button key={storm.id} className={`storm-cell ${selectedStormId === storm.id ? "selected" : ""}`} style={{ left: `${storm.x}%`, top: `${storm.y}%`, "--storm-color": severity.color, "--storm-soft": severity.soft } as CSSProperties} onClick={() => setSelectedStormId(storm.id)} aria-label={`Seleccionar ${storm.name}`}><span className="storm-core" /><span className="storm-halo" /><span className="storm-tooltip">{storm.name}<b>{storm.distance} km / {severity.label}</b></span></button> })}
              {!storms.length && <div className="map-empty-state"><CloudRain /> <strong>Sin tormentas detectadas</strong><span>La fuente no reporta células cercanas.</span></div>}
              <div className="map-scale"><span /><b>0</b><b>10</b><b>20 km</b></div>
              <div className="map-legend"><span><i className="legend-dot high" /> Alta</span><span><i className="legend-dot moderate" /> Moderada</span><span><i className="legend-dot low" /> Baja</span></div>
            </div>
            <div className="map-data-strip"><div><span className="live-dot" /> CAPAS DE TORMENTA <strong>{radarEnabled ? "EN VIVO" : "SIN RADAR"}</strong></div><span>{radarEnabled ? <><a className="data-link" href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">Datos: RainViewer</a> · señales estimadas por viento/modelo</> : "No hay capa radar disponible para esta consulta"}</span></div>
          </section>

          <section className="storm-detail panel-card">
            {selectedStorm ? <><div className="section-heading"><div><p className="eyebrow">OBJETO SELECCIONADO</p><h2>{selectedStorm.name}</h2></div><Badge className="severity-badge" style={{ color: severityStyles[selectedStorm.intensity].color, background: severityStyles[selectedStorm.intensity].soft, borderColor: `${severityStyles[selectedStorm.intensity].color}33` }}>{selectedStorm.intensity}</Badge></div>
            <div className="storm-summary"><div className="storm-distance"><strong>{selectedStorm.distance}</strong><span>km al centro</span></div><div className="storm-direction"><Navigation style={{ transform: `rotate(${selectedStorm.bearing === "E" ? 90 : selectedStorm.bearing === "NE" ? 45 : 180}deg)` }} /><div><span>Dirección estimada</span><strong>Desde el {selectedStorm.bearing}</strong></div></div></div>
            <div className="storm-stats"><div><span>Velocidad</span><strong>{selectedStorm.speed} <small>km/h</small></strong></div><div><span>Tiempo estimado</span><strong>{selectedStorm.eta}</strong></div></div>
            <p className="storm-note"><CircleAlert /> {selectedStorm.note}</p><p className="storm-note"><Info /> Dirección y ETA estimados con viento/modelo; no son una trayectoria oficial de radar.</p></> : <div className="empty-detail"><CloudRain /><h2>Sin objeto seleccionado</h2><p>Cuando haya una señal cercana aparecerá aquí su distancia, intensidad y dirección estimada.</p></div>}
          </section>

          <section className="forecast-card panel-card">
            <div className="section-heading"><div><p className="eyebrow">PRÓXIMOS 7 DÍAS</p><h2>Pronóstico extendido</h2></div><div className="segmented-control"><button className={forecastMode === "temp" ? "active" : ""} onClick={() => setForecastMode("temp")}>Temperatura</button><button className={forecastMode === "rain" ? "active" : ""} onClick={() => setForecastMode("rain")}>Lluvia</button></div></div>
            <div className="forecast-list">
              {forecast.length ? forecast.slice(0, 7).map((day) => (
                <div className="forecast-day" key={day.date}>
                  <div className="forecast-day-label"><strong>{day.label}</strong><span>{new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" }).format(new Date(`${day.date}T12:00:00`))}</span></div>
                  <div className="forecast-icon">{weatherIcon(day.code, "h-5 w-5")}</div>
                  {forecastMode === "temp" ? <>
                    <div className="temp-bar"><span style={{ width: `${Math.min(100, Math.max(14, (day.max - 15) * 4))}%` }} /></div>
                    <div className="forecast-temp"><strong>{day.max}°</strong><span>{day.min}°</span></div>
                  </> : <>
                    <div className="rain-bar"><span style={{ width: `${Math.max(3, day.rain)}%` }} /></div>
                    <div className="forecast-temp"><strong>{day.rain}%</strong><span>lluvia</span></div>
                  </>}
                </div>
              )) : <div className="forecast-empty">Esperando el pronóstico real…</div>}
            </div>
          </section>

          <section className="alerts-card panel-card">
            <div className="section-heading"><div><p className="eyebrow">CENTRO DE ALERTAS</p><h2>Atención recomendada</h2></div><Badge variant="outline" className="official-badge">{alerts.length ? <><ShieldAlert /> {alerts.length} activa{alerts.length === 1 ? "" : "s"}</> : <><Check /> Sin alertas oficiales</>}</Badge></div>
            {alerts.length ? alerts.map((alert) => <div className="alert-item alert-info" key={alert.id}><div className="alert-bullet"><CloudLightning /></div><div><div className="alert-item-top"><strong>{alert.title}</strong><span>{formatAlertTime(alert.end)}</span></div><p>{alert.description}</p><span className="alert-source">{alert.source} · {alert.severity} · VIGENTE DESDE {formatAlertTime(alert.start)}</span></div><ChevronRight className="alert-chevron" /></div>) : <div className="alert-item alert-info"><div className="alert-bullet"><Info /></div><div><div className="alert-item-top"><strong>Sin alertas oficiales activas</strong><span>Consulta actual</span></div><p>{alertSource === "OpenWeather" ? "OpenWeather no reporta alertas gubernamentales vigentes para el centro de Catamarca." : "El proveedor de condiciones actual no entrega alertas oficiales gubernamentales en esta consulta."}</p><span className="alert-source">FUENTE: {alertSource.toUpperCase()}</span></div></div>}
            <Button variant="ghost" className="all-alerts">Fuente de datos: {alertSource} <ChevronRight /></Button>
          </section>
        </div>

        <footer className="main-footer"><span><Gauge /> Umbral de riesgo del centro: 45 km</span><span><Info /> Cataclima es informativo y no reemplaza indicaciones oficiales.</span><span>Fuente de señales: {stormSource} · Datos actualizados automáticamente</span></footer>
      </main>
    </div>
  );
}
