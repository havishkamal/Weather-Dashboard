# Weather Dashboard

Search a city to see current conditions and a five-day forecast with charts.

Built with HTML, CSS, JavaScript, [Chart.js](https://www.chartjs.org/) and the
[OpenWeatherMap API](https://openweathermap.org/api) (free plan).

## Features
- City search with current conditions
- Forecast for the next five days, starting tomorrow
- Temperature, high/low and rain-chance charts
- °C / °F toggle, remembers your last city
- Works on phones and desktops

## Setup
Paste your free OpenWeatherMap key into `API_KEY` at the top of `script.js`.
The key is public on a static site, so use a free-plan key only.

## Run locally
Open `index.html`, or run `python -m http.server` and visit http://localhost:8000.

## Deploy on GitHub Pages
Repository **Settings → Pages → Deploy from a branch → main / (root) → Save**.

The last forecast day may cover only part of the day, because the free forecast
spans 120 hours from now.
