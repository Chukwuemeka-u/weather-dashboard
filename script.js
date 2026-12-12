const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const locationBtn = document.getElementById("location-btn");
const temperatureUnit = document.getElementById("temperature-unit");

// Temperature Conversion
function convertTemperature(celsius) {
    if (temperatureUnit.value === "fahrenheit") {
        return (celsius * 9 / 5) + 32;
    }

    return celsius;
}

function formatTemperature(celsius) {
    const temperature = convertTemperature(celsius);
    const unit = temperatureUnit.value === "fahrenheit" ? "°F" : "°C";

    return `${temperature.toFixed(1)}${unit}`;
}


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

// Generate Weather Insights
function generateWeatherInsights(weatherData) {
    const current = weatherData.current;
    const hourly = weatherData.hourly;
    const daily = weatherData.daily;

    const insights = [];

    // Find the current hour in the forecast
    let startIndex = hourly.time.findIndex(
        time => time >= current.time
    );

    if (startIndex === -1) startIndex = 0;

    // RAIN ANALYSIS - Next 6 hours
    const rainData = hourly.precipitation_probability.slice(
        startIndex,
        startIndex + 6
    );

    const maxRain = Math.max(...rainData.filter(v => v !== null));

    const rainIndex = rainData.indexOf(maxRain);
    const rainTime = hourly.time[startIndex + rainIndex];

    if (maxRain >= 60) {
        insights.push(
            `🌧️ Rain alert: Rain probability reaches ${maxRain}% around ${new Date(rainTime).toLocaleTimeString("en-US", {hour: "numeric", hour12: true})}. Consider carrying an umbrella.`
        );
    } else if (maxRain >= 30) {
        insights.push(
            `🌦️ Rain outlook: There is a ${maxRain}% chance of rain during the next 6 hours, peaking around ${new Date(rainTime).toLocaleTimeString("en-US", {hour: "numeric", hour12: true})}.`
        );
    } else {
        insights.push(
            `☀️ Rain outlook: The highest forecast rain probability over the next 6 hours is only ${maxRain}%. Rain is unlikely during this period.`
        );
    }

    // TEMPERATURE ANALYSIS
    const temperature = current.temperature_2m;
    const todayHigh = daily.temperature_2m_max[0];
    const todayLow = daily.temperature_2m_min[0];

    insights.push(
        `🌡️ Temperature: Currently ${temperature}°C. Today's forecast ranges from ${todayLow}°C to ${todayHigh}°C.`
    );

    // HUMIDITY ANALYSIS
    const humidity = current.relative_humidity_2m;

    if (humidity >= 80) {
        insights.push(
            `💧 Humidity alert: ${humidity}% relative humidity. The air is very humid and may feel sticky.`
        );
    } else if (humidity >= 60) {
        insights.push(
            `💧 Humidity: ${humidity}%. Moisture levels are relatively high.`
        );
    } else if (humidity >= 35) {
        insights.push(
            `💧 Humidity: ${humidity}%. Moisture levels are moderate.`
        );
    } else {
        insights.push(
            `🌵 Humidity: ${humidity}%. The air is relatively dry.`
        );
    }

    // WIND ANALYSIS
    const wind = current.wind_speed_10m;

    if (wind >= 40) {
        insights.push(
            `💨 Wind alert: Wind speed is ${wind} km/h. Conditions are very windy.`
        );
    } else if (wind >= 25) {
        insights.push(
            `💨 Wind conditions: ${wind} km/h. Moderate to strong winds are present.`
        );
    } else if (wind >= 10) {
        insights.push(
            `🍃 Wind conditions: ${wind} km/h. A light to moderate breeze is present.`
        );
    } else {
        insights.push(
            `🍃 Wind conditions: ${wind} km/h. Winds are light.`
        );
    }

    // TOMORROW'S TEMPERATURE COMPARISON
    if (daily.temperature_2m_max.length > 1) {
        const tomorrowHigh = daily.temperature_2m_max[1];
        const difference = tomorrowHigh - todayHigh;

        if (difference >= 2) {
            insights.push(
                `📈 Tomorrow's forecast high is ${tomorrowHigh}°C, which is ${difference.toFixed(1)}°C warmer than today.`
            );
        } else if (difference <= -2) {
            insights.push(
                `📉 Tomorrow's forecast high is ${tomorrowHigh}°C, which is ${Math.abs(difference).toFixed(1)}°C cooler than today.`
            );
        } else {
            insights.push(
                `🌤️ Tomorrow's forecast high is ${tomorrowHigh}°C, similar to today's expected high of ${todayHigh}°C.`
            );
        }
    }

    document.getElementById("weather-insights").innerHTML =
        insights.map(insight =>
            `<div class="insight-card">${insight}</div>`
        ).join("");
}

// Search for a city
async function searchCity() {
    searchBtn.disabled = true;
searchBtn.textContent = "Loading...";
searchBtn.classList.add("loading");
    const city = cityInput.value.trim();

    if (city === "") {
    weatherContainer.innerHTML = "<h2>Please enter a city name.</h2>";

    searchBtn.disabled = false;
    searchBtn.textContent = "Search";
    searchBtn.classList.remove("loading");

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
    weatherContainer.innerHTML = `
        <div class="error-message">
            <h2>📍 City Not Found</h2>
            <p>We couldn't find "${city}".</p>
            <p>Please check the spelling or try another city.</p>
        </div>
    `;
    return;
}

        const location = geoData.results[0];
        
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
        generateWeatherInsights(weatherData);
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
            <p>High: ${formatTemperature(weatherData.daily.temperature_2m_max[index])}</p>
            <p>Low: ${formatTemperature(weatherData.daily.temperature_2m_min[index])}</p>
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
            <h3>${formatTemperature(hourly.temperature_2m[dataIndex])}</h3>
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
                ${formatTemperature(current.temperature_2m)}
            </h1>

            <h3>${weatherInfo.description}</h3>

            <div class="weather-details">

                <div>
                    <h4>Feels Like</h4>
                    ${formatTemperature(current.temperature_2m)}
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
        <div class="error-message">
            <h2>⚠️ Something Went Wrong</h2>
            <p>We couldn't retrieve weather information.</p>
            <p>Please check your internet connection and try again.</p>
        </div>
    `;

    console.error("Weather Dashboard Error:", error);

} finally {
    searchBtn.disabled = false;
    searchBtn.textContent = "Search";
    searchBtn.classList.remove("loading");
}
}

// Detect Current Location
async function detectCurrentLocation() {
    if (!navigator.geolocation) {
        alert("Your browser does not support location detection.");
        return;
    }

    locationBtn.disabled = true;
    locationBtn.textContent = "Detecting...";

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                const response = await fetch(
                    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
                );

                if (!response.ok) {
                    throw new Error("Location lookup failed.");
                }

                const data = await response.json();

                const city =
                    data.city ||
                    data.locality ||
                    data.principalSubdivision;

                if (!city) {
                    throw new Error("Could not identify your city.");
                }

                cityInput.value = city;
                await searchCity();

            } catch (error) {
                alert("Unable to identify your current location. Please try searching manually.");
                console.error(error);
            } finally {
                locationBtn.disabled = false;
                locationBtn.textContent = "📍 My Location";
            }
        },

        (error) => {
            alert("Location access was denied or unavailable. Please enable location permissions.");

            locationBtn.disabled = false;
            locationBtn.textContent = "📍 My Location";
        }
    );
}

// Search button
searchBtn.addEventListener("click", searchCity);

// Update weather when temperature unit changes
temperatureUnit.addEventListener("change", () => {
    if (cityInput.value.trim() !== "") {
        searchCity();
    }
});


// Current Location button
locationBtn.addEventListener("click", detectCurrentLocation);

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
