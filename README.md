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
1. Sign up at openweathermap.org and copy your key from **API keys**.
2. Open the site and paste the key under **API key settings**.

A new key can take a while to start working.

## About the API key
This is a static site, so any key written into `script.js` is visible to everyone.
By default each visitor enters their own key, which stays in their browser.

## Run locally
Open `index.html`, or run `python -m http.server` and visit http://localhost:8000.

## Deploy on GitHub Pages
Repository **Settings → Pages → Deploy from a branch → main / (root) → Save**.

The last forecast day may cover only part of the day, because the free forecast
spans 120 hours from now.
