# One Life, One Planet

A second game beside [Madrid Libre](../madrid-libre/): the same true-scale city and the same things to do, plus a plan to make it better.
Play it at https://pablomartinezpancorbo.github.io/one-life-one-planet/

- **City plan.** Ask neighbours for support (some have doubts: answer them straight), pay with what you earn, and watch the change appear on real roofs: solar panels, green roofs and living walls, heat pumps, batteries. A transit agreement makes metro and bus rides free.
- **How you travel.** A ledger counts the carbon of walking, driving, trains, buses and flights.
- **Nuclear and fusion, cities.** Plain facts, no promises.

| Fact or figure used | Source |
|---|---|
| Renewables 55.5% of Spain's electricity in 2025 | [Red Eléctrica](https://www.ree.es/en/press-office/news/press-release/2026/03/the-spanish-electricity-system-in-2025-electricity-demand-generation-and-installed-power-capacity-increase) |
| Almaraz extended to June 2030; nuclear closure planned by 2035 | [World Nuclear Association](https://world-nuclear.org/our-association/publications/world-nuclear-outlook-report/spain---world-nuclear-outlook-report) |
| ITER research from 2034 | [Physics World](https://physicsworld.com/iter-fusion-reactor-hit-by-massive-decade-long-delay-and-e5bn-price-hike/) |
| EU countries plan to end fossil boilers by 2040 | [European Parliament](https://www.europarl.europa.eu/legislative-train/theme-a-european-green-deal/file-revision-of-the-energy-performance-of-buildings-directive?sid=9101) |
| Free public transport in Luxembourg since 2020 | [luxembourg.public.lu](https://luxembourg.public.lu/en/living/mobility/public-transport.html) |
| Grams of CO2e per passenger-km (car, bus, flights) | [Our World in Data](https://ourworldindata.org/travel-carbon-footprint), UK government factors |
| Grams of CO2e per passenger-km (trains) | [IEA, as quoted by Google](https://support.google.com/travel/answer/13571996) |

## How it is built

`index.html` is written by `../madrid-libre/tools/planet_page.py`: Madrid Libre's page with a `<base>` pointing at its folder, its own saved games, and `js/planet.js`.
The game's engine, map and translations stay in `madrid-libre/`, so a change there reaches both. Run the script after editing Madrid Libre's `index.html`, and do not edit this one by hand.
