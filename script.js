const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const weatherContainer = document.getElementById("weather-container");

searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();

    if (city === "") {
        weatherContainer.innerHTML = "<h2>Please enter a city name.</h2>";
        return;
    }

    weatherContainer.innerHTML = `<h2>You searched for ${city}</h2>`;
});
