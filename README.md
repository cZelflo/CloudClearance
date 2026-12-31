# CloudClearance

The aviation bot for Discord: decoded METAR and TAF, runway wind, airports, real flights, and live VATSIM and IVAO traffic. It answers in English or French.

[Website](https://czelflo.github.io/CloudClearance/) · [Add to Discord](https://discord.com/oauth2/authorize?client_id=1040365486153662474) · [Support server](https://discord.com/invite/gPuvyGdUpa)

The website also has a [METAR and TAF decoder](https://czelflo.github.io/CloudClearance/decoder.html).

This repository contains the website, not the bot's code.

## Commands

| Command | What it does |
|---|---|
| `/metar`, `/taf` | Current weather and forecast, decoded |
| `/compare` | Weather of two or three airports, side by side |
| `/runway` | Headwind and crosswind on each runway |
| `/airportinfo` | Runways, frequencies and navaids |
| `/flightstatus` | A real flight: times, delay, gate and progress |
| `/vatsim`, `/ivao` | Live traffic and controllers, by airport or callsign |
| `/events` | Upcoming VATSIM events |
| `/convert` | Altitude, distance, speed, pressure, temperature and fuel |
| `/favorite` | Saves your airport, so `/metar` alone is enough |
| `/utc`, `/help`, `/info`, `/ping` | UTC time, help and information |

For flight simulation only. Never use it for real-world navigation.

## License

MIT, see [LICENSE.md](LICENSE.md). The fonts in `assets/fonts` have their own licence, in `assets/fonts/LICENSES.txt`.
