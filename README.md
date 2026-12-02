# StudyTrip

A trip planner for students: short trips, university exchanges and semesters abroad.
Pick a city on a 3D globe, answer six questions, and get flights, places to stay you can book, a detailed budget and a
day-by-day programme synced with a 3D map.

Destinations: **Japan (Tokyo), South Korea (Seoul) and China (Shanghai)**, plus 24 other cities you can add as stops
(Kyoto, Osaka, Hiroshima, Busan, Jeju, Beijing, Xi'an, Chengdu…).

What it does:

- **One city or a whole route.** From 5 days you choose one city, several cities in the country, or several countries.
  The route is proposed from your interests and the distances, or you compose it yourself in the form ("Choose my cities
  myself"): pick any of the 27 cities in any country, their order and the nights in each. Afterwards you can still add,
  remove or reorder cities, move nights and pick the transport between stops.
- **Flights.** Options with airline, times, total duration, stops and baggage; sorting (best, cheapest, fastest);
  filters (stops, departure time, airlines, checked bag, maximum travel time); a price calendar of the cheapest days;
  "Recommended", "Cheapest" and "Fastest" badges; student and youth fares with their conditions; a price alert box
  (coming in a later version). "Book" opens comparison sites with dates and airports filled in (V1) or books on the
  site through a flight API (V2). The flight you pick replaces the estimate in your budget.
- **Places to stay, live.** Real-time availability and prices around the recommended neighbourhood, booked directly on
  the site (guest details, price check, secure payment form, confirmation). The booking replaces the estimate in the budget.
  Hand-picked places with filters stay available under "Our picks".
- **Budget.** Detailed by item at three levels (budget, mid-range, comfort), live updates, monthly cost of living for long
  stays, "fit my budget" (cheaper level, cheaper stays, cheaper nearby visits) and overspending alerts.
- **Programme.** Morning, lunch, afternoon and evening, drawn on the map; replace or drag stops; add your own spots.
- **Guide.** Restaurants, sights, visas, money, plugs, SIM, apps, phrases, etiquette and emergency numbers per country.
- Dark mode, tabs on mobile, a world base map bundled so the globe works offline.

---

## 1. Run it locally

Requires **Node.js 20 or later** (tested with Node 22).

```bash
npm install
npm run dev          # http://localhost:5173
```

| Command                 | What it does                                               |
| ----------------------- | ---------------------------------------------------------- |
| `npm run build`         | Type-checks, then builds the production site into `dist/`  |
| `npm run preview`       | Serves `dist/` locally (http://localhost:4173)             |
| `npm run typecheck`     | TypeScript check only                                      |
| `npm run validate:data` | Checks the city files (ids, coordinates, references…)      |
| `npm run build:world`   | Rebuilds the bundled world base map (`public/data/world/`) |

The map uses free OpenFreeMap tiles: **no API key needed**. Optional settings are in `.env.example`.

### Deploying

- **Static only** (Netlify drag and drop, GitHub Pages, any web server): upload the contents of `dist/`. Everything works;
  live stays run in a clearly labelled demo mode and flights show estimates.
- **With live stays and live flights** (Netlify): connect the repository to Netlify (or run `netlify deploy --prod`).
  `netlify.toml` builds the site and deploys the functions in `netlify/functions`. Add these environment variables in
  _Site configuration → Environment variables_:
  - `LITEAPI_KEY`: your LiteAPI key (`sand_…` to test, `prod_…` for real bookings);
  - `DUFFEL_TOKEN` (optional): your Duffel token, and set `VITE_FLIGHTS_MODE=api` to use live flights.

  Drag-and-drop deploys do not run functions, so they always fall back to demo mode.

---

## 2. Live booking: which APIs, and why

Both providers are reached only from the server functions: API keys never reach the browser.

### Places to stay: LiteAPI

LiteAPI is open to new developers: you create a free account, copy a sandbox key from the dashboard, test the whole flow
(search → pre-book → book), then add a card to unlock the production key
([LiteAPI FAQ](https://docs.liteapi.travel/docs/faq)). The sandbox mirrors production, and its test card
4242 4242 4242 4242 lets you run payments without being charged
([Node.js cookbook](https://docs.liteapi.travel/docs/nodejs-cookbook)).

The flow used here ([wiring guide](https://docs.liteapi.travel/reference/prompt-for-vibe-coding-tools)):

1. `POST /v3.0/hotels/rates` around the recommended neighbourhood (latitude, longitude, radius), cheapest rates per hotel.
2. `POST /v3.0/rates/prebook` with `usePaymentSdk: true` returns `prebookId`, `transactionId` and `secretKey`, and confirms the latest price.
3. The LiteAPI payment form is shown with the `secretKey`; the card is typed on the provider's form, never on StudyTrip.
4. After payment, `POST /v3.0/rates/book` with the `transactionId` confirms the booking (`#/stay-confirmation` page).

Alternatives considered: the Booking.com Demand API needs Managed Affiliate Partner status and an account manager
([prerequisites](https://developers.booking.com/demand/docs/getting-started/prerequisites)); Duffel Stays exists but
Duffel's own launch post asks you to contact them to get started
([Duffel blog](https://duffel.com/blog/introducing-duffel-stays-the-fastest-way-to-sell-accommodation)).

### Flights: Duffel (V2)

- **Duffel**: self-serve sign-up and instant access, pay as you go ($3 per confirmed order plus 1% managed content fee,
  2% FX fee when a currency conversion is needed) ([pricing](https://duffel.com/pricing)). A test token is created from
  the dashboard ([quick start](https://duffel.com/docs/guides/quick-start)). `netlify/functions/flights.mjs` searches
  with offer requests and maps Duffel offers to the site's format. Orders there are paid from your Duffel balance, which
  suits test mode; for real customers, collect payment with Duffel Payments before creating the order.
- **Not chosen**: Amadeus Self-Service closed on 17 July 2026, only Enterprise access remains
  ([Ignav migration guide](https://ignav.com/docs/amadeus-self-service-shutdown)); Kiwi.com Tequila closed public sign-ups
  in 2024 ([Ignav](https://ignav.com/docs/kiwi-tequila-alternative)); the Aviasales live search API needs 50,000 monthly
  users ([Travelpayouts](https://support.travelpayouts.com/hc/en-us/articles/30565016140434)), but its Data API (cached
  prices) is open to affiliates and could feed the price calendar
  ([Travelpayouts](https://support.travelpayouts.com/hc/en-us/articles/204529267)).

### V1 flights (no API key)

`src/lib/flights.ts` builds estimated options from a representative network in `public/data/flights.json`
(real airlines, hubs and plausible non-stop routes, alliances, time zones). Prices follow distance, airline price level,
stops, day of the week, season and how far ahead you book. They are labelled as estimates everywhere; "Book" opens
Skyscanner, Aviasales and Google Flights with the search filled in (two one-way searches for an open-jaw trip), plus the
airline's website. Affiliate ids (`VITE_SKYSCANNER_ASSOCIATE_ID`, `VITE_TRAVELPAYOUTS_MARKER`) are added when set.

Student and youth fares shown (conditions from the airlines):
Air France Youth (12–24) and Student (18–29) fares
([Air France](https://wwws.airfrance.fr/en/information/offres/tarifs-jeune-etudiant)),
KLM youth and student tickets ([KLM](https://www.klm.fr/information/ticket-services/tickets-students)),
Turkish Airlines student discount, 15% on international flights via Türkiye with 40 kg of baggage
([Turkish Airlines](https://www.turkishairlines.com/en-int/student/)),
Qatar Airways Student Club ([Qatar Airways](https://www.qatarairways.com/en-gb/student-club/book.html)).

**Price alerts** are planned for a later version: `PriceAlertService` in `src/services/flights` is the interface to
implement with a backend that stores alerts, re-checks prices and sends e-mails.

---

## 3. 3D map: MapLibre GL JS

|                            | CesiumJS                        | Mapbox GL JS           | Three.js          | **MapLibre GL JS**           |
| -------------------------- | ------------------------------- | ---------------------- | ----------------- | ---------------------------- |
| 3D globe                   | Yes                             | Yes                    | Build it yourself | **Yes (`globe` projection)** |
| Smooth zoom globe → street | Yes                             | Yes                    | No                | **Yes**                      |
| 3D buildings               | With Cesium ion (account + key) | Yes                    | No                | **Yes (OSM tile extrusion)** |
| API key / billing          | ion key                         | Key + billing per load | No                | **No**                       |
| Weight / mobile            | ≈ 3 MB, heavy on phones         | Medium                 | Light             | **Medium, smooth on mobile** |
| Licence                    | Apache 2.0                      | Proprietary since v2   | MIT               | **BSD 3**                    |

MapLibre is the open-source fork of Mapbox GL JS: same API and vector rendering, without a key or per-load cost. One
library covers the globe, the flight to street level, 3D buildings, routes and markers. To use another tile provider,
set `VITE_MAP_STYLE_LIGHT` / `VITE_MAP_STYLE_DARK`.

---

## 4. Architecture

```
studytrip/
├── netlify.toml                    # Build + functions (live stays and flights)
├── netlify/functions/
│   ├── stays.mjs                   # LiteAPI proxy: health, search, prebook, book
│   └── flights.mjs                 # Duffel proxy: search, orders
├── scripts/                        # validate-cities.mjs, build-world.mjs
├── public/data/
│   ├── departures.json             # Departure cities + flight estimate model
│   ├── flights.json                # Airports, airlines, routes, student fares (V1 flight estimates)
│   ├── world/                      # Bundled continents and borders
│   └── cities/                     # index.json, tokyo.json, seoul.json, shanghai.json, _template.json
└── src/
    ├── types/                      # city.ts, trip.ts, flight.ts, stays.ts
    ├── lib/                        # Pure logic, no React
    │   ├── planner.ts, schedule.ts # Day-by-day programme and timings
    │   ├── circuit.ts, tripPlan.ts # Multi-city route, transfers, programme of the whole route
    │   ├── budget.ts, fitBudget.ts, budgetAlerts.ts
    │   ├── flights.ts              # V1 flight options, filters, sorting, badges, price calendar
    │   ├── flightPlan.ts           # Flight search from the trip; picked flight in the budget
    │   └── geo.ts, trip.ts, format.ts, labels.ts
    ├── services/
    │   ├── cityService.ts          # JSON loading and cache
    │   ├── booking/                # Partner links (V1) or your booking API (V2) for hand-picked places
    │   ├── flights/                # FlightService: affiliate (V1) / api (V2), booking links, price alerts
    │   └── stays/                  # Live stays: live, sandbox or demo mode
    ├── store/tripStore.ts          # Global state (zustand), saved in the browser
    ├── hooks/                      # usePlan (schedules + live budget), useTripCity
    ├── pages/                      # Home (globe), Plan (form), Result (trip), Flights, StayConfirmation
    ├── components/                 # map, itinerary, lodging, budget, flights, circuit, guide, places, escapades, ui
    └── styles/                     # tokens.css, app.css, flights.css, stays.css
```

### How the programme is built

1. Each city describes **day themes** (`dayThemes`) grouping nearby places, with candidates per slot.
2. Themes are ranked by your interests, then filled according to your pace. A slot that is too short gets the nearest
   compatible place (within 4 km).
3. The programme stores only references; **times and routes are recomputed** on every change, starting from the place
   you stay at.
4. The budget updates live: stop prices, trips, best transport pass, chosen stay, picked flight and booked stays.

### Multi-city routes

`lib/circuit.ts` builds the stops: the main city keeps about 40% of the nights, other cities are picked by interests and
distance and ordered to avoid backtracking. Transfers use real fares from the data when available, otherwise a train or
plane estimate from the distance. The budget counts the flight to the first city and back from the last one.

### Adding a city

1. Copy `public/data/cities/_template.json` to `<id>.json` and fill it in (prices in local currency,
   coordinates `[longitude, latitude]`). Each field is described in `src/types/city.ts`.
2. Add the city to `index.json` (`cities`, with `countryId`) and to its country's `cityIds`, with `"available": true`.
3. Add its airports to `cityAirports` in `public/data/flights.json`.
4. Run `npm run validate:data`.

---

## 5. Data

- Tokyo: 40 sights, 23 restaurants, 6 places to stay, 9 day themes (including a "Settling in" day for study stays),
  10 other cities in Japan. Seoul and Shanghai: same structure with their own visas, currencies, apps and phrases.
- Prices checked in late 2026 where an official source exists (sources listed in each city file). Ratings marked "≈"
  are estimates. Exchange rates: €1 ≈ ¥183, ₩1,540, 7.4 yuan.
- Visa notes are written for French and many other European passports, with a pointer for other nationalities.

---

## 6. Ideas for later

- Price alerts by e-mail (interface ready), then live prices in the price calendar from the Travelpayouts Data API.
- Real transit routes between stops (Navitime, OpenTripPlanner) drawn along metro lines.
- Opening days in the planner (museums closed on Mondays).
- Share a trip by link and plan with friends (shared budget, votes).
- Offline mode (PWA), calendar export (.ics), PDF export.
- Track real spending during the trip against the plan.
- Semester checklist with dated reminders: visa, COE, insurance, bank account, address registration.
