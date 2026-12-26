import type { Express, Request, Response } from "express";

const CITY = { lat: -28.4686, lon: -65.7795, name: "San Fernando del Valle de Catamarca" };
const OPENWEATHER_BASE = "https://api.openweathermap.org";
const OPEN_METEO_BASE = "https://api.open-meteo.com/v1/forecast";
const RAINVIEWER_API = "https://api.rainviewer.com/public/weather-maps.json";
const RADAR_LAYERS = new Set(["precipitation_new", "clouds_new", "wind_new", "temp_new"]);

const ringPoints = [
  { id: "east", name: "Señal Este", lat: -28.4686, lon: -65.42, direction: "E" },
  { id: "northeast", name: "Señal Nordeste", lat: -28.22, lon: -65.52, direction: "NE" },
  { id: "northwest", name: "Señal Noroeste", lat: -28.20, lon: -66.05, direction: "NO" },
  { id: "west", name: "Señal Oeste", lat: -28.47, lon: -66.14, direction: "O" },
  { id: "southwest", name: "Señal Sudoeste", lat: -28.82, lon: -66.03, direction: "SO" },
  { id: "south", name: "Señal Sur", lat: -28.85, lon: -65.78, direction: "S" },
  { id: "southeast", name: "Señal Sudeste", lat: -28.75, lon: -65.42, direction: "SE" },
];

type OpenWeatherCurrent = {
  dt: number;
  temp: number;
  feels_like: number;
  humidity: number;
  wind_speed: number;
  wind_deg?: number;
  rain?: { "1h"?: number };
  weather?: Array<{ id: number; description?: string }>;
};

type OpenWeatherAlert = {
  sender_name?: string;
  event?: string;
  start?: number;
  end?: number;
  description?: string;
  tags?: string[];
};

function apiKey() {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) throw new Error("OPENWEATHER_API_KEY is not configured");
  return key;
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${OPENWEATHER_BASE}${path}`);
  if (!response.ok) throw new Error(`OpenWeather responded with ${response.status}`);
  return response.json() as Promise<T>;
}

async function fetchExternalJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`External weather source responded with ${response.status}`);
  return response.json() as Promise<T>;
}

function toWeatherCode(id = 800) {
  if (id >= 200 && id < 300) return 95;
  if (id >= 300 && id < 600) return id >= 500 ? 61 : 51;
  if (id >= 600 && id < 700) return 71;
  if (id === 800) return 0;
  if (id === 801 || id === 802) return 2;
  return 3;
}

function bearingFromCenter(lat: number, lon: number) {
  const radians = Math.PI / 180;
  const y = Math.sin((lon - CITY.lon) * radians) * Math.cos(lat * radians);
  const x = Math.cos(CITY.lat * radians) * Math.sin(lat * radians) - Math.sin(CITY.lat * radians) * Math.cos(lat * radians) * Math.cos((lon - CITY.lon) * radians);
  const degrees = (Math.atan2(y, x) / radians + 360) % 360;
  return Math.round(degrees);
}

function compass(degrees: number) {
  const directions = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  return directions[Math.round(degrees / 45) % 8];
}

function distanceKm(lat: number, lon: number) {
  const earth = 6371;
  const radians = Math.PI / 180;
  const dLat = (lat - CITY.lat) * radians;
  const dLon = (lon - CITY.lon) * radians;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(CITY.lat * radians) * Math.cos(lat * radians) * Math.sin(dLon / 2) ** 2;
  return Math.round(earth * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function severityFor(weatherId: number, rain = 0, wind = 0): "Baja" | "Moderada" | "Alta" | "Severa" {
  if (weatherId >= 211 || rain >= 15 || wind >= 22) return "Severa";
  if (weatherId >= 200 || rain >= 5 || wind >= 14) return "Alta";
  if (weatherId >= 500 || rain > 0 || wind >= 8) return "Moderada";
  return "Baja";
}

function pointToStorm(point: (typeof ringPoints)[number], weather: OpenWeatherCurrent) {
  const weatherId = weather.weather?.[0]?.id ?? 800;
  const rain = weather.rain?.["1h"] ?? 0;
  const wind = weather.wind_speed ?? 0;
  const isConvective = weatherId >= 200 && weatherId < 600 || rain > 0 || wind >= 14;
  if (!isConvective) return null;

  const bearing = bearingFromCenter(point.lat, point.lon);
  const distance = distanceKm(point.lat, point.lon);
  const movement = compass(weather.wind_deg ?? bearing);
  const intensity = severityFor(weatherId, rain, wind);
  const speed = Math.max(12, Math.round(wind * 3.6));
  const etaHours = speed > 0 ? distance / speed : 99;
  const eta = etaHours < 1 ? `${Math.max(20, Math.round(etaHours * 60))}–${Math.max(35, Math.round(etaHours * 60 + 15))} min` : `${Math.ceil(etaHours)} h aprox.`;
  const x = 50 + ((point.lon - CITY.lon) / 0.72) * 43;
  const y = 56 - ((point.lat - CITY.lat) / 0.7) * 43;

  return {
    id: `ow-${point.id}`,
    name: point.name,
    distance,
    bearing: point.direction,
    movement,
    speed,
    intensity,
    eta,
    x: Math.min(92, Math.max(8, x)),
    y: Math.min(90, Math.max(10, y)),
    note: weatherId >= 200 && weatherId < 300
      ? "Actividad convectiva detectada por OpenWeather. La trayectoria se estima con el viento reportado en el punto."
      : "Precipitación o viento significativo detectado. Confirmar evolución con la capa radar.",
    source: "OpenWeather",
  };
}

function normalizeCurrent(current: OpenWeatherCurrent) {
  const weatherId = current.weather?.[0]?.id ?? 800;
  return {
    temperature: Math.round(current.temp),
    apparent: Math.round(current.feels_like * 10) / 10,
    humidity: Math.round(current.humidity),
    wind: Math.round(current.wind_speed * 3.6),
    direction: current.wind_deg ?? 0,
    precipitation: current.rain?.["1h"] ?? 0,
    weatherCode: toWeatherCode(weatherId),
    time: new Date((current.dt ?? Math.floor(Date.now() / 1000)) * 1000).toISOString(),
    source: "OpenWeather",
  };
}

function normalizeDaily(daily: Array<{ dt: number; weather?: Array<{ id: number }>; temp?: { max?: number; min?: number }; pop?: number }>) {
  return daily.slice(0, 7).map((day, index) => {
    const date = new Date(day.dt * 1000).toISOString().slice(0, 10);
    return {
      date,
      label: index === 0 ? "Hoy" : index === 1 ? "Mañana" : new Intl.DateTimeFormat("es-AR", { weekday: "short" }).format(new Date(`${date}T12:00:00`)).replace(".", ""),
      code: toWeatherCode(day.weather?.[0]?.id ?? 800),
      max: Math.round(day.temp?.max ?? 0),
      min: Math.round(day.temp?.min ?? 0),
      rain: Math.round((day.pop ?? 0) * 100),
    };
  });
}

type OpenMeteoResponse = {
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
  };
};

function openMeteoUrl(lat: number, lon: number) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "America/Argentina/Catamarca",
    forecast_days: "7",
  });
  return `${OPEN_METEO_BASE}?${params}`;
}

function normalizeOpenMeteoCurrent(current: OpenMeteoResponse["current"]) {
  return {
    temperature: Math.round(current.temperature_2m),
    apparent: Math.round(current.apparent_temperature * 10) / 10,
    humidity: Math.round(current.relative_humidity_2m),
    wind: Math.round(current.wind_speed_10m),
    direction: current.wind_direction_10m,
    precipitation: current.precipitation,
    weatherCode: current.weather_code,
    time: new Date(current.time).toISOString(),
    source: "Open-Meteo",
  };
}

function normalizeOpenMeteoDaily(daily: OpenMeteoResponse["daily"]) {
  return daily.time.map((date, index) => ({
    date,
    label: index === 0 ? "Hoy" : index === 1 ? "Mañana" : new Intl.DateTimeFormat("es-AR", { weekday: "short" }).format(new Date(`${date}T12:00:00`)).replace(".", ""),
    code: daily.weather_code[index],
    max: Math.round(daily.temperature_2m_max[index]),
    min: Math.round(daily.temperature_2m_min[index]),
    rain: daily.precipitation_probability_max[index] ?? 0,
  }));
}

function meteoSeverity(code: number, precipitation: number, wind: number): "Baja" | "Moderada" | "Alta" | "Severa" {
  if (code >= 95 || precipitation >= 8 || wind >= 55) return "Severa";
  if (code >= 80 || precipitation >= 3 || wind >= 35) return "Alta";
  if (code >= 51 || precipitation > 0 || wind >= 22) return "Moderada";
  return "Baja";
}

function pointToMeteoStorm(point: (typeof ringPoints)[number], weather: OpenMeteoResponse["current"]) {
  const isConvective = weather.weather_code >= 80 || weather.precipitation > 0.2 || weather.wind_speed_10m >= 30;
  if (!isConvective) return null;
  const distance = distanceKm(point.lat, point.lon);
  const speed = Math.max(12, Math.round(weather.wind_speed_10m));
  const etaHours = distance / speed;
  const eta = etaHours < 1 ? `${Math.max(20, Math.round(etaHours * 60))}–${Math.max(35, Math.round(etaHours * 60 + 15))} min` : `${Math.ceil(etaHours)} h aprox.`;
  const x = 50 + ((point.lon - CITY.lon) / 0.72) * 43;
  const y = 56 - ((point.lat - CITY.lat) / 0.7) * 43;
  return {
    id: `om-${point.id}`,
    name: point.name,
    distance,
    bearing: point.direction,
    movement: compass(weather.wind_direction_10m),
    speed,
    intensity: meteoSeverity(weather.weather_code, weather.precipitation, weather.wind_speed_10m),
    eta,
    x: Math.min(92, Math.max(8, x)),
    y: Math.min(90, Math.max(10, y)),
    note: "Señal de precipitación o tormenta según Open-Meteo. La dirección y el ETA son estimaciones basadas en el viento del punto.",
    source: "Open-Meteo",
  };
}

async function getOpenMeteoDashboard() {
  const center = await fetchExternalJson<OpenMeteoResponse>(openMeteoUrl(CITY.lat, CITY.lon));
  const signals = await Promise.allSettled(ringPoints.map(async (point) => {
    const response = await fetchExternalJson<OpenMeteoResponse>(openMeteoUrl(point.lat, point.lon));
    return pointToMeteoStorm(point, response.current);
  }));
  const storms = signals.flatMap((result) => result.status === "fulfilled" && result.value ? [result.value] : []).sort((a, b) => a.distance - b.distance);
  return {
    city: CITY,
    current: normalizeOpenMeteoCurrent(center.current),
    forecast: normalizeOpenMeteoDaily(center.daily),
    alerts: [],
    alertSource: "Open-Meteo",
    storms,
    stormSource: "Open-Meteo",
    radar: { enabled: true, source: "RainViewer", layer: "precipitation" },
  };
}

export async function getWeatherDashboard() {
  try {
    const key = apiKey();
    const oneCall = await fetchJson<{
      current: OpenWeatherCurrent;
      daily?: Array<{ dt: number; weather?: Array<{ id: number }>; temp?: { max?: number; min?: number }; pop?: number }>;
      alerts?: OpenWeatherAlert[];
    }>(`/data/3.0/onecall?lat=${CITY.lat}&lon=${CITY.lon}&exclude=minutely,hourly&units=metric&lang=sp&appid=${encodeURIComponent(key)}`);

    const signals = await Promise.allSettled(ringPoints.map(async (point) => {
      const current = await fetchJson<OpenWeatherCurrent>(`/data/2.5/weather?lat=${point.lat}&lon=${point.lon}&units=metric&lang=sp&appid=${encodeURIComponent(key)}`);
      return pointToStorm(point, current);
    }));

    const storms = signals.flatMap((result) => result.status === "fulfilled" && result.value ? [result.value] : []).sort((a, b) => a.distance - b.distance);
    return {
      city: CITY,
      current: normalizeCurrent(oneCall.current),
      forecast: normalizeDaily(oneCall.daily ?? []),
      alerts: (oneCall.alerts ?? []).map((alert, index) => ({
        id: `ow-alert-${index}`,
        title: alert.event ?? "Alerta meteorológica",
        source: alert.sender_name ?? "OpenWeather / agencia nacional",
        description: alert.description ?? "Se recibió una alerta meteorológica para el área.",
        start: alert.start ? new Date(alert.start * 1000).toISOString() : null,
        end: alert.end ? new Date(alert.end * 1000).toISOString() : null,
        severity: alert.tags?.join(", ") || "Oficial",
      })),
      alertSource: "OpenWeather",
      storms,
      stormSource: "OpenWeather",
      radar: { enabled: true, source: "RainViewer", layer: "precipitation" },
    };
  } catch (error) {
    console.warn("[Weather] OpenWeather unavailable; using Open-Meteo fallback:", error instanceof Error ? error.message : error);
    return getOpenMeteoDashboard();
  }
}

let rainViewerFrame: { host: string; path: string; expiresAt: number } | null = null;

async function latestRainViewerFrame() {
  if (rainViewerFrame && rainViewerFrame.expiresAt > Date.now()) return rainViewerFrame;
  const metadata = await fetchExternalJson<{ host: string; radar?: { past?: Array<{ path: string }> } }>(RAINVIEWER_API);
  const frame = metadata.radar?.past?.at(-1);
  if (!frame?.path || !metadata.host) throw new Error("RainViewer radar frame unavailable");
  rainViewerFrame = { host: metadata.host, path: frame.path, expiresAt: Date.now() + 5 * 60 * 1000 };
  return rainViewerFrame;
}

async function proxyRadarTile(req: Request, res: Response) {
  try {
    const layer = String(req.params.layer);
    const z = Number(req.params.z);
    const x = Number(req.params.x);
    const y = Number(req.params.y);
    if (!RADAR_LAYERS.has(layer) || ![z, x, y].every(Number.isInteger) || z < 0 || z > 7 || x < 0 || y < 0) {
      res.status(400).json({ error: "invalid_radar_tile" });
      return;
    }
    const frame = await latestRainViewerFrame();
    const response = await fetch(`${frame.host}${frame.path}/256/${z}/${x}/${y}/2/1_1.png`);
    if (!response.ok) {
      res.status(response.status).end();
      return;
    }
    res.set("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    res.type("png").send(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.status(503).json({ error: "radar_unavailable" });
  }
}

export function registerWeatherRoutes(app: Express) {
  let dashboardCache: { expiresAt: number; data: Awaited<ReturnType<typeof getWeatherDashboard>> } | null = null;
  let dashboardPromise: Promise<Awaited<ReturnType<typeof getWeatherDashboard>>> | null = null;
  app.get("/api/weather/dashboard", async (_req, res) => {
    try {
      res.set("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
      if (dashboardCache && dashboardCache.expiresAt > Date.now()) {
        res.json(dashboardCache.data);
        return;
      }
      dashboardPromise ??= getWeatherDashboard();
      const data = await dashboardPromise;
      dashboardCache = { data, expiresAt: Date.now() + 120_000 };
      dashboardPromise = null;
      res.json(data);
    } catch (error) {
      dashboardPromise = null;
      console.error("[Weather] All weather providers failed:", error instanceof Error ? error.message : error);
      res.status(503).json({ error: "weather_provider_unavailable" });
    }
  });
  app.get("/api/weather/radar/:layer/:z/:x/:y", proxyRadarTile);
}
