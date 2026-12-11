const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const weatherContainer = document.getElementById("weather-container");

async function searchCity() {
    const city = cityInput.value.trim();

    if (city === "") {
        weatherContainer.innerHTML = "<h2>Please enter a city name.</h2>";
        return;
    }

    try {
        const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
        );

        const data = await response.json();

        if (!data.results) {
            weatherContainer.innerHTML = "<h2>City not found.</h2>";
            return;
        }

        const location = data.results[0];

        weatherContainer.innerHTML = `
            <h2>${location.name}, ${location.country}</h2>
            <p>Latitude: ${location.latitude}</p>
            <p>Longitude: ${location.longitude}</p>
        `;

    } catch (error) {
        weatherContainer.innerHTML = "<h2>Something went wrong. Try again.</h2>";
        console.error(error);
    }
}

searchBtn.addEventListener("click", searchCity);
