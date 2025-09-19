import { useState } from "react";

const Home = () => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState({ search: false, weather: false });
  const [error, setError] = useState("");

  const API_KEY = import.meta.env.VITE_API_KEY;

  const formatTime = (unix) => {
    if (!unix) return "";
    return new Date(unix * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const handleInputChange = async (e) => {
    const value = e.target.value;
    setQuery(value);
    setError("");
    setSuggestions([]);
    setWeather(null);
    setForecast([]);

    if (value.length < 2) return;

    setLoading((prev) => ({ ...prev, search: true }));

    try {
      const res = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
          value
        )}&limit=5&appid=${API_KEY}`
      );
      if (!res.ok) throw new Error("API error!");

      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        setError("No city found!");
        setSuggestions([]);
      } else {
        setSuggestions(
          data.map((city) => ({
            name: city.name,
            state: city.state,
            country: city.country,
            lat: city.lat,
            lon: city.lon,
          }))
        );
      }
    } catch (err) {
      console.error(err);
      setError("Something went wrong!");
    } finally {
      setLoading((prev) => ({ ...prev, search: false }));
    }
  };

  const fetchWeatherData = async (lat, lon, name = "", state = "", country = "") => {
    setWeather(null);
    setForecast([]);
    setError("");
    setLoading((prev) => ({ ...prev, weather: true }));

    try {
      const weatherRes = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
      );
      if (!weatherRes.ok) throw new Error("Weather API error!");
      const weatherData = await weatherRes.json();

      setWeather({
        name: name || weatherData.name,
        state,
        country: country || weatherData.sys.country,
        temp: weatherData.main.temp,
        desc: weatherData.weather[0].description,
        icon: weatherData.weather[0].icon,
        feels_like: weatherData.main.feels_like,
        humidity: weatherData.main.humidity,
        wind: weatherData.wind.speed,
        sunrise: weatherData.sys.sunrise,
        sunset: weatherData.sys.sunset,
      });

      const forecastRes = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
      );
      if (!forecastRes.ok) throw new Error("Forecast API error!");
      const forecastData = await forecastRes.json();
      const dailyForecast = forecastData.list.filter((item) =>
        item.dt_txt.includes("12:00:00")
      );
      setForecast(dailyForecast);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch weather data!");
    } finally {
      setLoading((prev) => ({ ...prev, weather: false }));
    }
  };

  const handleCityClick = (city) => {
    setQuery(`${city.name}${city.state ? `, ${city.state}` : ""}, ${city.country}`);
    setSuggestions([]);
    fetchWeatherData(city.lat, city.lon, city.name, city.state, city.country);
  };

  const getCurrentLocationWeather = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude } = position.coords;
        fetchWeatherData(latitude, longitude);
      });
    } else {
      setError("Geolocation not supported");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-900 via-blue-900 to-slate-900 font-['Roboto'] p-6 flex flex-col items-start">
      
      {/* Search Section */}
      <div className="bg-white/90 rounded-2xl shadow-xl p-6 w-full max-w-sm mb-4 hover:shadow-2xl transition-shadow">
        <h1 className="text-2xl font-bold mb-2 text-gray-800 tracking-tight">Weather App</h1>
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={handleInputChange}
            placeholder="Search for a city..."
            className="flex-1 p-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-sky-400 transition text-gray-800 bg-gray-100"
          />
          <button
            onClick={getCurrentLocationWeather}
            className="px-4 py-3 bg-sky-500 text-white rounded-xl hover:bg-sky-600 transition"
          >
            📍
          </button>
        </div>
        {loading.search && <p className="mt-2 text-sky-600">Searching...</p>}
        {error && <p className="mt-2 text-red-500">{error}</p>}
        {suggestions.length > 0 && (
          <ul className="border rounded-xl mt-2 shadow bg-white w-full">
            {suggestions.map((city, idx) => (
              <li
                key={city.name + city.lat + idx}
                className="p-2 cursor-pointer hover:bg-sky-100 rounded-xl transition text-gray-800"
                onClick={() => handleCityClick(city)}
              >
                {city.name}{city.state ? `, ${city.state}` : ""}, {city.country}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Current Weather Card (Top-left) */}
      {weather && (
        <div className="bg-white/90 rounded-2xl shadow-xl p-6 mb-6 w-full max-w-sm hover:shadow-2xl transition-shadow">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {weather.name}{weather.state ? `, ${weather.state}` : ""}, {weather.country}
              </h2>
              <p className="text-4xl font-extrabold mt-2 text-gray-900 drop-shadow-md">
                {weather.temp}°C
              </p>
              <p className="capitalize text-gray-700 mt-1">{weather.desc}</p>
            </div>
            <img
              src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
              alt={weather.desc}
              className="w-20 h-20"
            />
          </div>

          {/* Sunrise & Sunset shifted right */}
          <div className="flex gap-2 mt-4 sm:ml-6">
            <div className="flex-1 flex flex-col items-center p-3 rounded-xl bg-yellow-200/80 shadow hover:brightness-110 transition">
              <span className="text-xs font-semibold text-gray-700">Sunrise</span>
              <span className="text-base font-bold text-yellow-600">{formatTime(weather.sunrise)}</span>
            </div>
            <div className="flex-1 flex flex-col items-center p-3 rounded-xl bg-pink-200/80 shadow hover:brightness-110 transition">
              <span className="text-xs font-semibold text-gray-700">Sunset</span>
              <span className="text-base font-bold text-pink-600">{formatTime(weather.sunset)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Forecast Section shifted slightly right */}
      {forecast.length > 0 && (
        <div className="w-full max-w-4xl sm:ml-6">
          <h3 className="text-xl font-semibold mb-4 text-gray-200">5-Day Forecast</h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            {forecast.map((item, idx) => {
              const weatherMain = item.weather[0].main.toLowerCase();
              let bgColor = "bg-white/80";
              if (weatherMain.includes("cloud")) bgColor = "bg-gray-300/80";
              if (weatherMain.includes("rain")) bgColor = "bg-blue-400/80";
              if (weatherMain.includes("clear")) bgColor = "bg-yellow-300/80";
              if (weatherMain.includes("snow")) bgColor = "bg-blue-100/80";

              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center p-4 rounded-xl shadow-lg cursor-pointer transform transition-all hover:scale-105 hover:brightness-110 ${bgColor}`}
                  title={`Feels like: ${item.main.feels_like}°C, Humidity: ${item.main.humidity}%`}
                >
                  <p className="font-semibold">{new Date(item.dt * 1000).toLocaleDateString([], { weekday: "short" })}</p>
                  <img
                    src={`https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`}
                    alt={item.weather[0].description}
                    className="mx-auto"
                  />
                  <p className="mt-1 font-bold">{Math.round(item.main.temp)}°C</p>
                  <p className="capitalize text-gray-700 text-sm">{item.weather[0].description}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-10 text-gray-400 text-xs text-center w-full">
        &copy; {new Date().getFullYear()} Weather App. Powered by OpenWeatherMap.
      </footer>
    </div>
  );
};

export default Home;
