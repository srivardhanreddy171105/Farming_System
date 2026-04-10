// Open-Meteo used for search (no API key required)
export async function searchLocations(query) {
  if (!query || query.length < 2) return []
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=en&format=json`
  const res = await fetch(url)
  const data = await res.json()
  return (data.results || []).map(r => ({
    id: r.id,
    name: r.name,
    country: r.country,
    state: r.admin1 || '',
    lat: r.latitude,
    lon: r.longitude,
    display: `${r.name}${r.admin1 ? ', ' + r.admin1 : ''}, ${r.country}`,
  }))
}

const WEATHER_API_KEY = import.meta.env.VITE_WEATHER_API_KEY || "";

function getIcon(text) {
  if (!text) return '🌡️';
  const t = text.toLowerCase();
  if (t.includes('sunny') || t.includes('clear')) return '☀️';
  if (t.includes('partly cloudy')) return '⛅';
  if (t.includes('cloudy') || t.includes('overcast')) return '☁️';
  if (t.includes('fog') || t.includes('mist')) return '🌫️';
  if (t.includes('drizzle') || t.includes('rain') || t.includes('shower')) return '🌧️';
  if (t.includes('snow') || t.includes('sleet') || t.includes('ice') || t.includes('blizzard') || t.includes('pellets')) return '❄️';
  if (t.includes('thunder') || t.includes('storm')) return '⛈️';
  return '🌤️';
}

export async function fetchWeather(lat, lon) {
  const url = `https://api.weatherapi.com/v1/forecast.json?key=${WEATHER_API_KEY}&q=${lat},${lon}&days=7&aqi=no&alerts=no`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather fetch failed');
  const d = await res.json();

  const c = d.current;
  const forecastdays = d.forecast?.forecastday || [];

  return {
    temp: Math.round(c.temp_c),
    feelsLike: Math.round(c.feelslike_c),
    humidity: c.humidity,
    wind: Math.round(c.wind_kph),
    rain: c.precip_mm,
    uvIndex: Math.round(c.uv || 0),
    code: c.condition.code,
    desc: c.condition.text,
    icon: getIcon(c.condition.text),
    forecast: forecastdays.map((f) => ({
      date: f.date,
      dayName: new Date(f.date).toLocaleDateString('en-IN', { weekday: 'short' }),
      code: f.day.condition.code,
      icon: getIcon(f.day.condition.text),
      desc: f.day.condition.text,
      max: Math.round(f.day.maxtemp_c),
      min: Math.round(f.day.mintemp_c),
      rainProb: f.day.daily_chance_of_rain || 0,
      rainSum: f.day.totalprecip_mm || 0,
    })),
  };
}
