const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const weatherContainer = document.getElementById("weather-container");
const currentLocation = document.getElementById("current-location");

// Convert weather codes into descriptions and icons
function getWeatherInfo(code) {
    if (code === 0) return { description: "Clear Sky", icon: "☀️" };
    if (code <= 2) return { description: "Partly Cloudy", icon: "🌤️" };
    if (code === 3) return { description: "Overcast", icon: "☁️" };
    if (code <= 48) return { description: "Foggy", icon: "🌫️" };
    if (code <= 67) return { description: "Rainy", icon: "🌧️" };
    if (code <= 77) return { description: "Snowy", icon: "❄️" };
    if (code <= 82) return { description: "Rain Showers", icon: "🌦️" };
    if (code <= 86) return { description: "Snow Showers", icon: "🌨️" };
    return { description: "Thunderstorm", icon: "⛈️" };
}

// Calculate distance between two locations
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;

    return R * 2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
    );
}

// Find and display nearby cities
async function loadNearbyCities(latitude, longitude) {
    const nearbyGrid = document.getElementById("nearby-cities-grid");

    nearbyGrid.innerHTML = "<p>Finding nearby cities...</p>";

    try {
        const query = `
            [out:json][timeout:30];
            (
                node["place"~"city|town"](around:50000,${latitude},${longitude});
                way["place"~"city|town"](around:50000,${latitude},${longitude});
            );
            out center tags;
        `;

        const response = await fetch(
            "https://overpass.kumi.systems/api/interpreter",
            {
                method: "POST",
                body: query
            }
        );

        const data = await response.json();

        const places = data.elements
    .map(place => {
        const lat = place.lat ?? place.center?.lat;
        const lon = place.lon ?? place.center?.lon;

        if (!place.tags.name || lat == null || lon == null) {
            return null;
        }

        const distance = getDistance(
            latitude,
            longitude,
            lat,
            lon
        );

        return {
            name: place.tags.name,
            latitude: lat,
            longitude: lon,
            type: place.tags.place,
            population: Number(place.tags.population) || 0,
            distance: distance
        };
    })
    .filter(place =>
        place &&
        place.distance > 5
    );

const uniquePlaces = [
    ...new Map(
        places.map(place => [place.name, place])
    ).values()
]
.sort((a, b) => {
    if (a.type !== b.type) {
        return a.type === "city" ? -1 : 1;
    }

    if (a.population !== b.population) {
        return b.population - a.population;
    }

    return a.distance - b.distance;
})
.slice(0, 5);

        const results = await Promise.all(
            uniquePlaces.map(async place => {
                const weatherResponse = await fetch(
                    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&timezone=auto`
                );

                const weather = await weatherResponse.json();

                return {
                    ...place,
                    temperature: weather.current.temperature_2m,
                    weatherInfo: getWeatherInfo(weather.current.weather_code)
                };
            })
        );

        nearbyGrid.innerHTML = results.map(place => `
    <div class="city-card">
        <span>${place.name}</span>
        <span>${place.weatherInfo.icon}</span>
        <span>${place.temperature}°C</span>
        <small>${Math.round(place.distance)} km away</small>
    </div>
`).join("");

    } catch (error) {
    console.error("Nearby cities error:", error);
    nearbyGrid.innerHTML = `<p>Error: ${error.message}</p>`;
}
}


// Search for a city
async function searchCity() {
    const city = cityInput.value.trim();

    if (city === "") {
        weatherContainer.innerHTML = "<h2>Please enter a city name.</h2>";
        return;
    }

    weatherContainer.innerHTML = "<h2>Loading weather information...</h2>";

    try {
        // Get city coordinates
        const geoResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
        );

        if (!geoResponse.ok) {
            throw new Error("Could not find location.");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            weatherContainer.innerHTML = "<h2>City not found.</h2>";
            return;
        }

        const location = geoData.results[0];
        loadNearbyCities(location.latitude, location.longitude);
        
        // Move map to searched city
weatherMap.setView(
    [location.latitude, location.longitude],
    10
);

// Add location marker
if (cityMarker) {
    weatherMap.removeLayer(cityMarker);
}

cityMarker = L.marker([
    location.latitude,
    location.longitude
]).addTo(weatherMap);

cityMarker.bindPopup(
    `${location.name}, ${location.country}`
).openPopup();

        // Get weather information
        const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`
        );

        if (!weatherResponse.ok) {
            throw new Error("Could not retrieve weather data.");
        }

        const weatherData = await weatherResponse.json();
        const current = weatherData.current;

        const weatherInfo = getWeatherInfo(current.weather_code);
         // Display 7-day forecast
const forecastGrid = document.getElementById("forecast-grid");

forecastGrid.innerHTML = weatherData.daily.time.map((date, index) => {
    const forecastInfo = getWeatherInfo(weatherData.daily.weather_code[index]);

    const day = new Date(date).toLocaleDateString("en-US", {
        weekday: "short"
    });

    return `
        <div class="forecast-item">
            <h3>${day}</h3>
            <div style="font-size: 30px; margin: 10px 0;">
                ${forecastInfo.icon}
            </div>
            <p>${forecastInfo.description}</p>
            <p>High: ${weatherData.daily.temperature_2m_max[index]}°C</p>
            <p>Low: ${weatherData.daily.temperature_2m_min[index]}°C</p>
            <p>Rain: ${weatherData.daily.precipitation_probability_max[index] ?? 0}%</p>
        </div>
    `;
}).join("");

        // Display hourly forecast
const hourlyGrid = document.getElementById("hourly-grid");

const hourly = weatherData.hourly;
const currentTimeIndex = hourly.time.findIndex(time => time >= weatherData.current.time);

hourlyGrid.innerHTML = hourly.time.slice(currentTimeIndex, currentTimeIndex + 24).map((time, index) => {

    const dataIndex = currentTimeIndex + index;
    const hourlyInfo = getWeatherInfo(hourly.weather_code[dataIndex]);

    const hour = new Date(time).toLocaleTimeString("en-US", {
        hour: "numeric",
        hour12: true
    });

    return `
        <div class="hourly-item">
            <h4>${hour}</h4>
            <div style="font-size: 28px; margin: 10px 0;">
                ${hourlyInfo.icon}
            </div>
            <h3>${hourly.temperature_2m[dataIndex]}°C</h3>
            <p>Rain: ${hourly.precipitation_probability[dataIndex]}%</p>
        </div>
    `;
}).join("");

        // Rain Probability Chart
const rainProbabilities = hourly.precipitation_probability.slice(
    currentTimeIndex,
    currentTimeIndex + 24
);

const rainLabels = hourly.time.slice(
    currentTimeIndex,
    currentTimeIndex + 24
).map(time => new Date(time).toLocaleTimeString("en-US", {
    hour: "numeric",
    hour12: true
}));

const rainCanvas = document.getElementById("rainChart");

if (window.rainChartInstance) {
    window.rainChartInstance.destroy();
}

window.rainChartInstance = new Chart(rainCanvas, {
    type: "line",
    data: {
        labels: rainLabels,
        datasets: [{
            label: "Rain Probability (%)",
            data: rainProbabilities,
            borderColor: "#FACC15",
            backgroundColor: "rgba(250, 204, 21, 0.15)",
            fill: true,
            tension: 0.4
        }]
    },
    options: {
        responsive: true,
        scales: {
            y: {
                beginAtZero: true,
                max: 100,
                ticks: {
                    color: "#ffffff"
                }
            },
            x: {
                ticks: {
                    color: "#ffffff"
                }
            }
        },
        plugins: {
            legend: {
                labels: {
                    color: "#ffffff"
                }
            }
        }
    }
});
        
        // Update location
        currentLocation.textContent = `${location.name}, ${location.country}`;

        // Display weather information
        weatherContainer.innerHTML = `
            <h2>${location.name}, ${location.country}</h2>

            <div class="weather-placeholder">
                ${weatherInfo.icon}
            </div>

            <h1 style="color: #FACC15; font-size: 55px;">
                ${current.temperature_2m}°C
            </h1>

            <h3>${weatherInfo.description}</h3>

            <div class="weather-details">

                <div>
                    <h4>Feels Like</h4>
                    <p>${current.apparent_temperature}°C</p>
                </div>

                <div>
                    <h4>Humidity</h4>
                    <p>${current.relative_humidity_2m}%</p>
                </div>

                <div>
                    <h4>Wind Speed</h4>
                    <p>${current.wind_speed_10m} km/h</p>
                </div>

                <div>
                    <h4>Pressure</h4>
                    <p>${current.surface_pressure} hPa</p>
                </div>

            </div>
        `;

    } catch (error) {
        weatherContainer.innerHTML = `
            <h2>Unable to retrieve weather information.</h2>
            <p>Please try again.</p>
        `;

        console.error(error);
    }
}


// Search button
searchBtn.addEventListener("click", searchCity);

// Search when Enter is pressed
cityInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        searchCity();
    }
});

// Initialize Global Weather Map
const weatherMap = L.map("weather-map").setView([20, 0], 2);
let cityMarker;

// Load dark map tiles
L.tileLayer("https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=cb1_5ot3_2_41114aa25983c18672eac04c", {
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    maxZoom: 20
}).addTo(weatherMap);
