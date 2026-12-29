/**
 * Frozen golden reference snapshot extracted from legacy js/{geo,airportsData,data,sim}.js.
 * Zero runtime dependency on legacy js/*.js so tests remain green after legacy retirement.
 */
export const GOLDEN_LEGACY_SNAPSHOT = {
  "counts": {
    "airports": 5233,
    "topHubs": 220,
    "rivals": 100,
    "aircraft": 50,
    "engines": 24,
    "engineGroups": 8
  },
  "airportChecksum": 3529063825,
  "sampleAirports": {
    "IST": {
      "code": "IST",
      "name": "İstanbul Airport",
      "city": "Istanbul",
      "country": "TR",
      "region": "EU",
      "lat": 41.275,
      "lon": 28.732,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 80.4,
      "contactGates": 143,
      "remoteStands": 62,
      "curfew": false,
      "runwayM": 4100,
      "pop": 15.8,
      "gdp": 0.96,
      "tourism": 1.52,
      "currency": "TRY",
      "climate": "med",
      "slotCap": 92,
      "landingFee": 680,
      "slotFee": 286,
      "taxPerPax": 18
    },
    "LHR": {
      "code": "LHR",
      "name": "London Heathrow Airport",
      "city": "London",
      "country": "GB",
      "region": "EU",
      "lat": 51.471,
      "lon": -0.46,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 84,
      "contactGates": 115,
      "remoteStands": 45,
      "curfew": true,
      "runwayM": 3901,
      "pop": 14.5,
      "gdp": 1.48,
      "tourism": 1.52,
      "currency": "GBP",
      "climate": "temp",
      "slotCap": 92,
      "landingFee": 1180,
      "slotFee": 496,
      "taxPerPax": 38
    },
    "JFK": {
      "code": "JFK",
      "name": "John F. Kennedy International Airport",
      "city": "New York",
      "country": "US",
      "region": "NA",
      "lat": 40.639,
      "lon": -73.779,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 63,
      "contactGates": 128,
      "remoteStands": 38,
      "curfew": false,
      "runwayM": 4423,
      "pop": 19.6,
      "gdp": 1.64,
      "tourism": 1.52,
      "currency": "USD",
      "climate": "temp",
      "slotCap": 78,
      "landingFee": 1260,
      "slotFee": 529,
      "taxPerPax": 34
    },
    "FRA": {
      "code": "FRA",
      "name": "Frankfurt Main Airport",
      "city": "Frankfurt",
      "country": "DE",
      "region": "EU",
      "lat": 50.027,
      "lon": 8.558,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 62,
      "contactGates": 88,
      "remoteStands": 56,
      "curfew": true,
      "runwayM": 4000,
      "pop": 6.4,
      "gdp": 1.44,
      "tourism": 1.02,
      "currency": "EUR",
      "climate": "temp",
      "slotCap": 80,
      "landingFee": 920,
      "slotFee": 386,
      "taxPerPax": 26
    },
    "DXB": {
      "code": "DXB",
      "name": "Dubai International Airport",
      "city": "Dubai",
      "country": "AE",
      "region": "AS",
      "lat": 25.25,
      "lon": 55.371,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 92,
      "contactGates": 132,
      "remoteStands": 64,
      "curfew": false,
      "runwayM": 4447,
      "pop": 6.2,
      "gdp": 1.54,
      "tourism": 1.64,
      "currency": "AED",
      "climate": "desert",
      "slotCap": 90,
      "landingFee": 860,
      "slotFee": 361,
      "taxPerPax": 25
    },
    "SIN": {
      "code": "SIN",
      "name": "Singapore Changi Airport",
      "city": "Singapore",
      "country": "SG",
      "region": "AS",
      "lat": 1.35,
      "lon": 103.994,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 67,
      "contactGates": 92,
      "remoteStands": 48,
      "curfew": false,
      "runwayM": 4000,
      "pop": 5.9,
      "gdp": 1.62,
      "tourism": 1.46,
      "currency": "SGD",
      "climate": "trop",
      "slotCap": 78,
      "landingFee": 920,
      "slotFee": 386,
      "taxPerPax": 26
    },
    "HND": {
      "code": "HND",
      "name": "Tokyo Haneda International Airport",
      "city": "Tokyo Haneda",
      "country": "JP",
      "region": "AS",
      "lat": 35.55,
      "lon": 139.787,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 86,
      "contactGates": 96,
      "remoteStands": 48,
      "curfew": true,
      "runwayM": 3360,
      "pop": 36,
      "gdp": 1.44,
      "tourism": 1.52,
      "currency": "JPY",
      "climate": "temp",
      "slotCap": 88,
      "landingFee": 1090,
      "slotFee": 458,
      "taxPerPax": 29
    },
    "NRT": {
      "code": "NRT",
      "name": "Narita International Airport",
      "city": "Tokyo Narita",
      "country": "JP",
      "region": "AS",
      "lat": 35.769,
      "lon": 140.389,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 39,
      "contactGates": 68,
      "remoteStands": 34,
      "curfew": false,
      "runwayM": 4000,
      "pop": 22,
      "gdp": 1.4,
      "tourism": 1.4,
      "currency": "JPY",
      "climate": "temp",
      "slotCap": 56,
      "landingFee": 940,
      "slotFee": 395,
      "taxPerPax": 25
    },
    "LAX": {
      "code": "LAX",
      "name": "Los Angeles International Airport",
      "city": "Los Angeles",
      "country": "US",
      "region": "NA",
      "lat": 33.943,
      "lon": -118.408,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 76,
      "contactGates": 146,
      "remoteStands": 40,
      "curfew": false,
      "runwayM": 3930,
      "pop": 13.4,
      "gdp": 1.56,
      "tourism": 1.48,
      "currency": "USD",
      "climate": "temp",
      "slotCap": 84,
      "landingFee": 1080,
      "slotFee": 454,
      "taxPerPax": 28
    },
    "SFO": {
      "code": "SFO",
      "name": "San Francisco International Airport",
      "city": "San Francisco",
      "country": "US",
      "region": "NA",
      "lat": 37.62,
      "lon": -122.375,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 52,
      "contactGates": 115,
      "remoteStands": 26,
      "curfew": false,
      "runwayM": 3618,
      "pop": 7.8,
      "gdp": 1.68,
      "tourism": 1.34,
      "currency": "USD",
      "climate": "temp",
      "slotCap": 64,
      "landingFee": 1050,
      "slotFee": 441,
      "taxPerPax": 28
    },
    "SYD": {
      "code": "SYD",
      "name": "Sydney Kingsford Smith International Airport",
      "city": "Sydney",
      "country": "AU",
      "region": "OC",
      "lat": -33.946,
      "lon": 151.177,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 41,
      "contactGates": 58,
      "remoteStands": 28,
      "curfew": true,
      "runwayM": 3962,
      "pop": 5.5,
      "gdp": 1.48,
      "tourism": 1.42,
      "currency": "AUD",
      "climate": "south",
      "slotCap": 54,
      "landingFee": 920,
      "slotFee": 386,
      "taxPerPax": 28
    },
    "GRU": {
      "code": "GRU",
      "name": "São Paulo/Guarulhos–Governor André Franco Montoro International Airport",
      "city": "Sao Paulo",
      "country": "BR",
      "region": "SA",
      "lat": -23.431,
      "lon": -46.47,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 43,
      "contactGates": 56,
      "remoteStands": 40,
      "curfew": false,
      "runwayM": 3700,
      "pop": 22,
      "gdp": 0.76,
      "tourism": 0.98,
      "currency": "BRL",
      "climate": "south",
      "slotCap": 56,
      "landingFee": 690,
      "slotFee": 290,
      "taxPerPax": 19
    },
    "ESB": {
      "code": "ESB",
      "name": "Esenboğa International Airport",
      "city": "Ankara",
      "country": "TR",
      "region": "EU",
      "lat": 40.128,
      "lon": 32.995,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 12.9,
      "contactGates": 26,
      "remoteStands": 24,
      "curfew": false,
      "runwayM": 3752,
      "pop": 5.8,
      "gdp": 0.88,
      "tourism": 0.68,
      "currency": "TRY",
      "climate": "med",
      "slotCap": 38,
      "landingFee": 410,
      "slotFee": 172,
      "taxPerPax": 11
    },
    "MEX": {
      "code": "MEX",
      "name": "Mexico City Benito Juárez International Airport",
      "city": "Mexico City",
      "country": "MX",
      "region": "NA",
      "lat": 19.436,
      "lon": -99.07,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 45,
      "contactGates": 62,
      "remoteStands": 38,
      "curfew": false,
      "runwayM": 3952,
      "pop": 21.8,
      "gdp": 0.78,
      "tourism": 1.22,
      "currency": "USD",
      "climate": "trop",
      "slotCap": 58,
      "landingFee": 620,
      "slotFee": 260,
      "taxPerPax": 18
    },
    "BOG": {
      "code": "BOG",
      "name": "El Dorado International Airport",
      "city": "Bogota",
      "country": "CO",
      "region": "SA",
      "lat": 4.702,
      "lon": -74.147,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 45,
      "contactGates": 48,
      "remoteStands": 32,
      "curfew": false,
      "runwayM": 3800,
      "pop": 11.4,
      "gdp": 0.6,
      "tourism": 0.98,
      "currency": "USD",
      "climate": "trop",
      "slotCap": 52,
      "landingFee": 520,
      "slotFee": 218,
      "taxPerPax": 16
    },
    "DEN": {
      "code": "DEN",
      "name": "Denver International Airport",
      "city": "Denver",
      "country": "US",
      "region": "NA",
      "lat": 39.86,
      "lon": -104.674,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 82,
      "contactGates": 146,
      "remoteStands": 32,
      "curfew": false,
      "runwayM": 4877,
      "pop": 3.4,
      "gdp": 1.48,
      "tourism": 1.2,
      "currency": "USD",
      "climate": "temp",
      "slotCap": 88,
      "landingFee": 780,
      "slotFee": 328,
      "taxPerPax": 22
    },
    "ATH": {
      "code": "ATH",
      "name": "Athens Eleftherios Venizelos International Airport",
      "city": "Athens",
      "country": "GR",
      "region": "EU",
      "lat": 37.936,
      "lon": 23.944,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 32,
      "contactGates": 32,
      "remoteStands": 34,
      "curfew": false,
      "runwayM": 4000,
      "pop": 3.9,
      "gdp": 0.94,
      "tourism": 1.5,
      "currency": "EUR",
      "climate": "med",
      "slotCap": 46,
      "landingFee": 560,
      "slotFee": 235,
      "taxPerPax": 17
    },
    "JTR": {
      "code": "JTR",
      "name": "Santorini International Airport",
      "city": "Santorini Island",
      "country": "GR",
      "region": "EU",
      "lat": 36.4,
      "lon": 25.479,
      "tier": 1,
      "trafficTier": 2,
      "annualPaxM": 2.1,
      "contactGates": 6,
      "remoteStands": 10,
      "curfew": false,
      "runwayM": 2197,
      "pop": 1.2,
      "gdp": 0.96,
      "tourism": 1.54,
      "currency": "EUR",
      "climate": "med",
      "slotCap": 18,
      "landingFee": 435,
      "slotFee": 171,
      "taxPerPax": 13
    },
    "DUB": {
      "code": "DUB",
      "name": "Dublin Airport",
      "city": "Dublin",
      "country": "IE",
      "region": "EU",
      "lat": 53.429,
      "lon": -6.262,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 34,
      "contactGates": 44,
      "remoteStands": 32,
      "curfew": false,
      "runwayM": 3110,
      "pop": 2.5,
      "gdp": 1.52,
      "tourism": 1.18,
      "currency": "EUR",
      "climate": "temp",
      "slotCap": 48,
      "landingFee": 560,
      "slotFee": 235,
      "taxPerPax": 18
    },
    "CDG": {
      "code": "CDG",
      "name": "Charles de Gaulle International Airport",
      "city": "Paris",
      "country": "FR",
      "region": "EU",
      "lat": 49.009,
      "lon": 2.554,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 70,
      "contactGates": 120,
      "remoteStands": 55,
      "curfew": false,
      "runwayM": 4215,
      "pop": 11.4,
      "gdp": 1.4,
      "tourism": 1.62,
      "currency": "EUR",
      "climate": "temp",
      "slotCap": 86,
      "landingFee": 980,
      "slotFee": 412,
      "taxPerPax": 28
    },
    "BRU": {
      "code": "BRU",
      "name": "Brussels Airport",
      "city": "Brussels",
      "country": "BE",
      "region": "EU",
      "lat": 50.901,
      "lon": 4.484,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 23,
      "contactGates": 38,
      "remoteStands": 26,
      "curfew": true,
      "runwayM": 3638,
      "pop": 2.4,
      "gdp": 1.34,
      "tourism": 1.05,
      "currency": "EUR",
      "climate": "temp",
      "slotCap": 42,
      "landingFee": 690,
      "slotFee": 290,
      "taxPerPax": 22
    },
    "MAD": {
      "code": "MAD",
      "name": "Adolfo Suárez Madrid–Barajas Airport",
      "city": "Madrid",
      "country": "ES",
      "region": "EU",
      "lat": 40.493,
      "lon": -3.572,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 66,
      "contactGates": 104,
      "remoteStands": 44,
      "curfew": false,
      "runwayM": 4350,
      "pop": 6.9,
      "gdp": 1.18,
      "tourism": 1.4,
      "currency": "EUR",
      "climate": "med",
      "slotCap": 78,
      "landingFee": 720,
      "slotFee": 302,
      "taxPerPax": 19
    },
    "BCN": {
      "code": "BCN",
      "name": "Josep Tarradellas Barcelona-El Prat Airport",
      "city": "Barcelona",
      "country": "ES",
      "region": "EU",
      "lat": 41.297,
      "lon": 2.078,
      "tier": 1,
      "trafficTier": 3,
      "annualPaxM": 55,
      "contactGates": 72,
      "remoteStands": 42,
      "curfew": false,
      "runwayM": 3353,
      "pop": 5.6,
      "gdp": 1.2,
      "tourism": 1.6,
      "currency": "EUR",
      "climate": "med",
      "slotCap": 66,
      "landingFee": 690,
      "slotFee": 290,
      "taxPerPax": 18
    }
  },
  "aircraftTypes": [
    {
      "id": "atr72",
      "name": "ATR 72-600",
      "manufacturer": "ATR",
      "category": "regional",
      "maxSeats": 72,
      "cabinUnits": 72,
      "defaultLavs": 1,
      "rangeKm": 1528,
      "speedKmh": 510,
      "cruiseAltFt": 25000,
      "fuelBurnPerKm": 1.85,
      "climbFuelL": 310,
      "cargoTon": 1.2,
      "pilotsPerSet": 2,
      "cabinPerSet": 2,
      "minRunwayM": 1200,
      "turnaroundMin": 28,
      "listPrice": 26000000,
      "monthlyLease": 165000,
      "wetLeaseWeekly": 72000,
      "maintPerFh": 520,
      "crewPerFh": 480,
      "crewCount": 4,
      "cabinLayout": {
        "ecoCols": [
          2,
          2
        ],
        "bizCols": [
          1,
          1
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "2-2"
      }
    },
    {
      "id": "crj900",
      "name": "Bombardier CRJ-900",
      "manufacturer": "Bombardier",
      "category": "regional",
      "maxSeats": 90,
      "cabinUnits": 90,
      "defaultLavs": 2,
      "rangeKm": 2876,
      "speedKmh": 829,
      "cruiseAltFt": 35000,
      "fuelBurnPerKm": 2.3,
      "climbFuelL": 480,
      "cargoTon": 1.8,
      "pilotsPerSet": 2,
      "cabinPerSet": 2,
      "minRunwayM": 1750,
      "turnaroundMin": 30,
      "listPrice": 48000000,
      "monthlyLease": 230000,
      "wetLeaseWeekly": 98000,
      "maintPerFh": 640,
      "crewPerFh": 580,
      "crewCount": 4,
      "cabinLayout": {
        "ecoCols": [
          2,
          2
        ],
        "bizCols": [
          1,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "2-2"
      }
    },
    {
      "id": "e195e2",
      "name": "Embraer E195-E2",
      "manufacturer": "Embraer",
      "category": "regional",
      "maxSeats": 132,
      "cabinUnits": 132,
      "defaultLavs": 3,
      "rangeKm": 4815,
      "speedKmh": 820,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 2.7,
      "climbFuelL": 560,
      "cargoTon": 2.5,
      "pilotsPerSet": 2,
      "cabinPerSet": 3,
      "minRunwayM": 1850,
      "turnaroundMin": 35,
      "listPrice": 68000000,
      "monthlyLease": 295000,
      "wetLeaseWeekly": 128000,
      "maintPerFh": 780,
      "crewPerFh": 720,
      "crewCount": 5,
      "cabinLayout": {
        "ecoCols": [
          2,
          2
        ],
        "bizCols": [
          1,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "2-2"
      }
    },
    {
      "id": "a220_100",
      "name": "Airbus A220-100",
      "manufacturer": "Airbus",
      "category": "regional",
      "maxSeats": 120,
      "cabinUnits": 120,
      "defaultLavs": 2,
      "rangeKm": 6700,
      "speedKmh": 830,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 2.55,
      "climbFuelL": 540,
      "cargoTon": 2.4,
      "pilotsPerSet": 2,
      "cabinPerSet": 3,
      "minRunwayM": 1500,
      "turnaroundMin": 34,
      "listPrice": 81000000,
      "monthlyLease": 325000,
      "wetLeaseWeekly": 140000,
      "maintPerFh": 780,
      "crewPerFh": 740,
      "crewCount": 5,
      "cabinLayout": {
        "ecoCols": [
          2,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "2-3"
      }
    },
    {
      "id": "a220",
      "name": "Airbus A220-300",
      "manufacturer": "Airbus",
      "category": "regional",
      "maxSeats": 145,
      "cabinUnits": 145,
      "defaultLavs": 3,
      "rangeKm": 6297,
      "speedKmh": 830,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 2.8,
      "climbFuelL": 590,
      "cargoTon": 3,
      "pilotsPerSet": 2,
      "cabinPerSet": 3,
      "minRunwayM": 1900,
      "turnaroundMin": 38,
      "listPrice": 91000000,
      "monthlyLease": 360000,
      "wetLeaseWeekly": 155000,
      "maintPerFh": 820,
      "crewPerFh": 760,
      "crewCount": 5,
      "cabinLayout": {
        "ecoCols": [
          2,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "2-3"
      }
    },
    {
      "id": "a319",
      "name": "Airbus A319ceo",
      "manufacturer": "Airbus",
      "category": "narrow",
      "maxSeats": 144,
      "cabinUnits": 144,
      "defaultLavs": 3,
      "rangeKm": 6400,
      "speedKmh": 828,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3.15,
      "climbFuelL": 820,
      "cargoTon": 2.8,
      "pilotsPerSet": 2,
      "cabinPerSet": 3,
      "minRunwayM": 1850,
      "turnaroundMin": 36,
      "listPrice": 82000000,
      "monthlyLease": 320000,
      "wetLeaseWeekly": 145000,
      "maintPerFh": 890,
      "crewPerFh": 840,
      "crewCount": 5,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "a319neo",
      "name": "Airbus A319neo",
      "manufacturer": "Airbus",
      "category": "narrow",
      "maxSeats": 144,
      "cabinUnits": 144,
      "defaultLavs": 3,
      "rangeKm": 6850,
      "speedKmh": 833,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 2.75,
      "climbFuelL": 760,
      "cargoTon": 3,
      "pilotsPerSet": 2,
      "cabinPerSet": 3,
      "minRunwayM": 1850,
      "turnaroundMin": 36,
      "listPrice": 101500000,
      "monthlyLease": 395000,
      "wetLeaseWeekly": 172000,
      "maintPerFh": 860,
      "crewPerFh": 840,
      "crewCount": 5,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "b737",
      "name": "Boeing 737-700",
      "manufacturer": "Boeing",
      "category": "narrow",
      "maxSeats": 143,
      "cabinUnits": 143,
      "defaultLavs": 3,
      "rangeKm": 5570,
      "speedKmh": 838,
      "cruiseAltFt": 36000,
      "fuelBurnPerKm": 3.18,
      "climbFuelL": 830,
      "cargoTon": 2.7,
      "pilotsPerSet": 2,
      "cabinPerSet": 3,
      "minRunwayM": 1900,
      "turnaroundMin": 36,
      "listPrice": 80000000,
      "monthlyLease": 310000,
      "wetLeaseWeekly": 142000,
      "maintPerFh": 890,
      "crewPerFh": 840,
      "crewCount": 5,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "b37m",
      "name": "Boeing 737 MAX 7",
      "manufacturer": "Boeing",
      "category": "narrow",
      "maxSeats": 153,
      "cabinUnits": 153,
      "defaultLavs": 3,
      "rangeKm": 7040,
      "speedKmh": 839,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 2.85,
      "climbFuelL": 790,
      "cargoTon": 3.1,
      "pilotsPerSet": 2,
      "cabinPerSet": 3,
      "minRunwayM": 1950,
      "turnaroundMin": 37,
      "listPrice": 105000000,
      "monthlyLease": 410000,
      "wetLeaseWeekly": 178000,
      "maintPerFh": 880,
      "crewPerFh": 850,
      "crewCount": 5,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "a320",
      "name": "Airbus A320ceo",
      "manufacturer": "Airbus",
      "category": "narrow",
      "maxSeats": 180,
      "cabinUnits": 180,
      "defaultLavs": 3,
      "rangeKm": 5700,
      "speedKmh": 828,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3.42,
      "climbFuelL": 910,
      "cargoTon": 3.5,
      "pilotsPerSet": 2,
      "cabinPerSet": 4,
      "minRunwayM": 2050,
      "turnaroundMin": 40,
      "listPrice": 96000000,
      "monthlyLease": 375000,
      "wetLeaseWeekly": 168000,
      "maintPerFh": 950,
      "crewPerFh": 880,
      "crewCount": 6,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "b738",
      "name": "Boeing 737-800",
      "manufacturer": "Boeing",
      "category": "narrow",
      "maxSeats": 189,
      "cabinUnits": 189,
      "defaultLavs": 3,
      "rangeKm": 5436,
      "speedKmh": 842,
      "cruiseAltFt": 36000,
      "fuelBurnPerKm": 3.45,
      "climbFuelL": 920,
      "cargoTon": 3.4,
      "pilotsPerSet": 2,
      "cabinPerSet": 4,
      "minRunwayM": 2100,
      "turnaroundMin": 40,
      "listPrice": 98000000,
      "monthlyLease": 390000,
      "wetLeaseWeekly": 175000,
      "maintPerFh": 960,
      "crewPerFh": 880,
      "crewCount": 6,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "a320neo",
      "name": "Airbus A320neo",
      "manufacturer": "Airbus",
      "category": "narrow",
      "maxSeats": 186,
      "cabinUnits": 186,
      "defaultLavs": 3,
      "rangeKm": 6300,
      "speedKmh": 833,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3,
      "climbFuelL": 840,
      "cargoTon": 3.7,
      "pilotsPerSet": 2,
      "cabinPerSet": 4,
      "minRunwayM": 2050,
      "turnaroundMin": 40,
      "listPrice": 111000000,
      "monthlyLease": 435000,
      "wetLeaseWeekly": 190000,
      "maintPerFh": 920,
      "crewPerFh": 880,
      "crewCount": 6,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "b38m",
      "name": "Boeing 737 MAX 8",
      "manufacturer": "Boeing",
      "category": "narrow",
      "maxSeats": 189,
      "cabinUnits": 189,
      "defaultLavs": 3,
      "rangeKm": 6570,
      "speedKmh": 839,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3.05,
      "climbFuelL": 850,
      "cargoTon": 3.6,
      "pilotsPerSet": 2,
      "cabinPerSet": 4,
      "minRunwayM": 2150,
      "turnaroundMin": 40,
      "listPrice": 121600000,
      "monthlyLease": 460000,
      "wetLeaseWeekly": 200000,
      "maintPerFh": 930,
      "crewPerFh": 890,
      "crewCount": 6,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "b752",
      "name": "Boeing 757-200",
      "manufacturer": "Boeing",
      "category": "narrow",
      "maxSeats": 200,
      "cabinUnits": 200,
      "defaultLavs": 4,
      "rangeKm": 7222,
      "speedKmh": 850,
      "cruiseAltFt": 38000,
      "fuelBurnPerKm": 4.25,
      "climbFuelL": 1280,
      "cargoTon": 4.8,
      "pilotsPerSet": 2,
      "cabinPerSet": 4,
      "minRunwayM": 2150,
      "turnaroundMin": 44,
      "listPrice": 88000000,
      "monthlyLease": 355000,
      "wetLeaseWeekly": 165000,
      "maintPerFh": 1240,
      "crewPerFh": 960,
      "crewCount": 6,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "b739",
      "name": "Boeing 737-900ER",
      "manufacturer": "Boeing",
      "category": "narrow",
      "maxSeats": 215,
      "cabinUnits": 215,
      "defaultLavs": 4,
      "rangeKm": 5460,
      "speedKmh": 842,
      "cruiseAltFt": 36000,
      "fuelBurnPerKm": 3.7,
      "climbFuelL": 990,
      "cargoTon": 3.8,
      "pilotsPerSet": 2,
      "cabinPerSet": 4,
      "minRunwayM": 2350,
      "turnaroundMin": 43,
      "listPrice": 108000000,
      "monthlyLease": 425000,
      "wetLeaseWeekly": 188000,
      "maintPerFh": 1010,
      "crewPerFh": 920,
      "crewCount": 6,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "b39m",
      "name": "Boeing 737 MAX 9",
      "manufacturer": "Boeing",
      "category": "narrow",
      "maxSeats": 210,
      "cabinUnits": 210,
      "defaultLavs": 4,
      "rangeKm": 6570,
      "speedKmh": 839,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3.25,
      "climbFuelL": 910,
      "cargoTon": 3.9,
      "pilotsPerSet": 2,
      "cabinPerSet": 4,
      "minRunwayM": 2300,
      "turnaroundMin": 42,
      "listPrice": 128000000,
      "monthlyLease": 490000,
      "wetLeaseWeekly": 215000,
      "maintPerFh": 980,
      "crewPerFh": 920,
      "crewCount": 6,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "a321",
      "name": "Airbus A321ceo",
      "manufacturer": "Airbus",
      "category": "narrow",
      "maxSeats": 220,
      "cabinUnits": 220,
      "defaultLavs": 4,
      "rangeKm": 5600,
      "speedKmh": 828,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3.78,
      "climbFuelL": 1010,
      "cargoTon": 4.1,
      "pilotsPerSet": 2,
      "cabinPerSet": 5,
      "minRunwayM": 2200,
      "turnaroundMin": 44,
      "listPrice": 112000000,
      "monthlyLease": 435000,
      "wetLeaseWeekly": 194000,
      "maintPerFh": 1040,
      "crewPerFh": 950,
      "crewCount": 7,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "a321neo",
      "name": "Airbus A321neo",
      "manufacturer": "Airbus",
      "category": "narrow",
      "maxSeats": 220,
      "cabinUnits": 220,
      "defaultLavs": 4,
      "rangeKm": 6500,
      "speedKmh": 838,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3.28,
      "climbFuelL": 940,
      "cargoTon": 4.3,
      "pilotsPerSet": 2,
      "cabinPerSet": 5,
      "minRunwayM": 2200,
      "turnaroundMin": 44,
      "listPrice": 129500000,
      "monthlyLease": 495000,
      "wetLeaseWeekly": 216000,
      "maintPerFh": 1010,
      "crewPerFh": 960,
      "crewCount": 7,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "a321lr",
      "name": "Airbus A321LR",
      "manufacturer": "Airbus",
      "category": "narrow",
      "maxSeats": 206,
      "cabinUnits": 206,
      "defaultLavs": 4,
      "rangeKm": 7400,
      "speedKmh": 838,
      "cruiseAltFt": 38000,
      "fuelBurnPerKm": 3.36,
      "climbFuelL": 980,
      "cargoTon": 4.2,
      "pilotsPerSet": 2,
      "cabinPerSet": 5,
      "minRunwayM": 2300,
      "turnaroundMin": 45,
      "listPrice": 136000000,
      "monthlyLease": 520000,
      "wetLeaseWeekly": 225000,
      "maintPerFh": 1040,
      "crewPerFh": 975,
      "crewCount": 7,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "b3xm",
      "name": "Boeing 737 MAX 10",
      "manufacturer": "Boeing",
      "category": "narrow",
      "maxSeats": 228,
      "cabinUnits": 228,
      "defaultLavs": 4,
      "rangeKm": 5740,
      "speedKmh": 839,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3.42,
      "climbFuelL": 960,
      "cargoTon": 4.2,
      "pilotsPerSet": 2,
      "cabinPerSet": 5,
      "minRunwayM": 2400,
      "turnaroundMin": 45,
      "listPrice": 135000000,
      "monthlyLease": 515000,
      "wetLeaseWeekly": 224000,
      "maintPerFh": 1020,
      "crewPerFh": 960,
      "crewCount": 7,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "a321xlr",
      "name": "Airbus A321XLR",
      "manufacturer": "Airbus",
      "category": "narrow",
      "maxSeats": 220,
      "cabinUnits": 220,
      "defaultLavs": 4,
      "rangeKm": 8700,
      "speedKmh": 840,
      "cruiseAltFt": 38000,
      "fuelBurnPerKm": 3.45,
      "climbFuelL": 1020,
      "cargoTon": 4.4,
      "pilotsPerSet": 2,
      "cabinPerSet": 5,
      "minRunwayM": 2350,
      "turnaroundMin": 45,
      "listPrice": 142000000,
      "monthlyLease": 545000,
      "wetLeaseWeekly": 235000,
      "maintPerFh": 1080,
      "crewPerFh": 990,
      "crewCount": 7,
      "cabinLayout": {
        "ecoCols": [
          3,
          3
        ],
        "bizCols": [
          2,
          2
        ],
        "firstCols": [
          1,
          1
        ],
        "aisles": 1,
        "doubleDeck": false,
        "layoutLabel": "3-3"
      }
    },
    {
      "id": "b788",
      "name": "Boeing 787-8 Dreamliner",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 248,
      "cabinUnits": 248,
      "defaultLavs": 6,
      "rangeKm": 13530,
      "speedKmh": 903,
      "cruiseAltFt": 40000,
      "fuelBurnPerKm": 5.25,
      "climbFuelL": 2020,
      "cargoTon": 14,
      "pilotsPerSet": 2,
      "cabinPerSet": 7,
      "minRunwayM": 2600,
      "turnaroundMin": 55,
      "listPrice": 248300000,
      "monthlyLease": 890000,
      "wetLeaseWeekly": 375000,
      "maintPerFh": 1660,
      "crewPerFh": 1520,
      "crewCount": 9,
      "cabinLayout": {
        "ecoCols": [
          3,
          3,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-3-3"
      }
    },
    {
      "id": "a338",
      "name": "Airbus A330-800neo",
      "manufacturer": "Airbus",
      "category": "wide",
      "maxSeats": 257,
      "cabinUnits": 257,
      "defaultLavs": 6,
      "rangeKm": 15094,
      "speedKmh": 870,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 5.65,
      "climbFuelL": 2180,
      "cargoTon": 13.5,
      "pilotsPerSet": 2,
      "cabinPerSet": 7,
      "minRunwayM": 2550,
      "turnaroundMin": 56,
      "listPrice": 259900000,
      "monthlyLease": 910000,
      "wetLeaseWeekly": 382000,
      "maintPerFh": 1740,
      "crewPerFh": 1540,
      "crewCount": 9,
      "cabinLayout": {
        "ecoCols": [
          2,
          4,
          2
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "2-4-2"
      }
    },
    {
      "id": "a332",
      "name": "Airbus A330-200",
      "manufacturer": "Airbus",
      "category": "wide",
      "maxSeats": 260,
      "cabinUnits": 260,
      "defaultLavs": 6,
      "rangeKm": 13450,
      "speedKmh": 870,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 6.45,
      "climbFuelL": 2450,
      "cargoTon": 14.5,
      "pilotsPerSet": 2,
      "cabinPerSet": 7,
      "minRunwayM": 2500,
      "turnaroundMin": 58,
      "listPrice": 225000000,
      "monthlyLease": 775000,
      "wetLeaseWeekly": 338000,
      "maintPerFh": 1840,
      "crewPerFh": 1560,
      "crewCount": 9,
      "cabinLayout": {
        "ecoCols": [
          2,
          4,
          2
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "2-4-2"
      }
    },
    {
      "id": "b763",
      "name": "Boeing 767-300ER",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 269,
      "cabinUnits": 269,
      "defaultLavs": 6,
      "rangeKm": 11070,
      "speedKmh": 851,
      "cruiseAltFt": 38000,
      "fuelBurnPerKm": 6.2,
      "climbFuelL": 2280,
      "cargoTon": 13.8,
      "pilotsPerSet": 2,
      "cabinPerSet": 7,
      "minRunwayM": 2500,
      "turnaroundMin": 56,
      "listPrice": 205000000,
      "monthlyLease": 710000,
      "wetLeaseWeekly": 315000,
      "maintPerFh": 1790,
      "crewPerFh": 1520,
      "crewCount": 9,
      "cabinLayout": {
        "ecoCols": [
          2,
          3,
          2
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "2-3-2"
      }
    },
    {
      "id": "a333",
      "name": "Airbus A330-300",
      "manufacturer": "Airbus",
      "category": "wide",
      "maxSeats": 300,
      "cabinUnits": 300,
      "defaultLavs": 6,
      "rangeKm": 11750,
      "speedKmh": 870,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 6.85,
      "climbFuelL": 2580,
      "cargoTon": 16,
      "pilotsPerSet": 2,
      "cabinPerSet": 8,
      "minRunwayM": 2700,
      "turnaroundMin": 60,
      "listPrice": 248000000,
      "monthlyLease": 845000,
      "wetLeaseWeekly": 365000,
      "maintPerFh": 1940,
      "crewPerFh": 1620,
      "crewCount": 10,
      "cabinLayout": {
        "ecoCols": [
          2,
          4,
          2
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "2-4-2"
      }
    },
    {
      "id": "a339",
      "name": "Airbus A330-900neo",
      "manufacturer": "Airbus",
      "category": "wide",
      "maxSeats": 300,
      "cabinUnits": 300,
      "defaultLavs": 6,
      "rangeKm": 13334,
      "speedKmh": 870,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 6.1,
      "climbFuelL": 2350,
      "cargoTon": 15,
      "pilotsPerSet": 2,
      "cabinPerSet": 8,
      "minRunwayM": 2770,
      "turnaroundMin": 60,
      "listPrice": 296000000,
      "monthlyLease": 980000,
      "wetLeaseWeekly": 410000,
      "maintPerFh": 1850,
      "crewPerFh": 1620,
      "crewCount": 10,
      "cabinLayout": {
        "ecoCols": [
          2,
          4,
          2
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "2-4-2"
      }
    },
    {
      "id": "b789",
      "name": "Boeing 787-9 Dreamliner",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 296,
      "cabinUnits": 296,
      "defaultLavs": 7,
      "rangeKm": 14140,
      "speedKmh": 903,
      "cruiseAltFt": 40000,
      "fuelBurnPerKm": 5.7,
      "climbFuelL": 2200,
      "cargoTon": 16,
      "pilotsPerSet": 2,
      "cabinPerSet": 8,
      "minRunwayM": 2800,
      "turnaroundMin": 60,
      "listPrice": 292000000,
      "monthlyLease": 1020000,
      "wetLeaseWeekly": 425000,
      "maintPerFh": 1780,
      "crewPerFh": 1650,
      "crewCount": 10,
      "cabinLayout": {
        "ecoCols": [
          3,
          3,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-3-3"
      }
    },
    {
      "id": "b772",
      "name": "Boeing 777-200ER",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 314,
      "cabinUnits": 314,
      "defaultLavs": 8,
      "rangeKm": 13080,
      "speedKmh": 892,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 7.65,
      "climbFuelL": 2900,
      "cargoTon": 18.5,
      "pilotsPerSet": 2,
      "cabinPerSet": 9,
      "minRunwayM": 2950,
      "turnaroundMin": 68,
      "listPrice": 285000000,
      "monthlyLease": 945000,
      "wetLeaseWeekly": 405000,
      "maintPerFh": 2180,
      "crewPerFh": 1820,
      "crewCount": 11,
      "cabinLayout": {
        "ecoCols": [
          3,
          4,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-4-3"
      }
    },
    {
      "id": "b772lr",
      "name": "Boeing 777-200LR",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 317,
      "cabinUnits": 317,
      "defaultLavs": 8,
      "rangeKm": 15843,
      "speedKmh": 892,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 7.85,
      "climbFuelL": 2980,
      "cargoTon": 19,
      "pilotsPerSet": 3,
      "cabinPerSet": 9,
      "minRunwayM": 3050,
      "turnaroundMin": 70,
      "listPrice": 325000000,
      "monthlyLease": 1060000,
      "wetLeaseWeekly": 445000,
      "maintPerFh": 2240,
      "crewPerFh": 1920,
      "crewCount": 12,
      "cabinLayout": {
        "ecoCols": [
          3,
          4,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-4-3"
      }
    },
    {
      "id": "a359ulr",
      "name": "Airbus A350-900ULR",
      "manufacturer": "Airbus",
      "category": "wide",
      "maxSeats": 240,
      "cabinUnits": 240,
      "defaultLavs": 7,
      "rangeKm": 18000,
      "speedKmh": 903,
      "cruiseAltFt": 41000,
      "fuelBurnPerKm": 6,
      "climbFuelL": 2400,
      "cargoTon": 14.5,
      "pilotsPerSet": 3,
      "cabinPerSet": 8,
      "minRunwayM": 2850,
      "turnaroundMin": 65,
      "listPrice": 335000000,
      "monthlyLease": 1190000,
      "wetLeaseWeekly": 490000,
      "maintPerFh": 1960,
      "crewPerFh": 1820,
      "crewCount": 11,
      "cabinLayout": {
        "ecoCols": [
          3,
          3,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-3-3"
      }
    },
    {
      "id": "a359",
      "name": "Airbus A350-900",
      "manufacturer": "Airbus",
      "category": "wide",
      "maxSeats": 325,
      "cabinUnits": 325,
      "defaultLavs": 8,
      "rangeKm": 15000,
      "speedKmh": 903,
      "cruiseAltFt": 41000,
      "fuelBurnPerKm": 6.15,
      "climbFuelL": 2450,
      "cargoTon": 18,
      "pilotsPerSet": 2,
      "cabinPerSet": 9,
      "minRunwayM": 2750,
      "turnaroundMin": 65,
      "listPrice": 317000000,
      "monthlyLease": 1120000,
      "wetLeaseWeekly": 460000,
      "maintPerFh": 1920,
      "crewPerFh": 1720,
      "crewCount": 11,
      "cabinLayout": {
        "ecoCols": [
          3,
          3,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-3-3"
      }
    },
    {
      "id": "b78x",
      "name": "Boeing 787-10",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 336,
      "cabinUnits": 336,
      "defaultLavs": 8,
      "rangeKm": 11730,
      "speedKmh": 903,
      "cruiseAltFt": 40000,
      "fuelBurnPerKm": 6.1,
      "climbFuelL": 2400,
      "cargoTon": 17.5,
      "pilotsPerSet": 2,
      "cabinPerSet": 9,
      "minRunwayM": 2900,
      "turnaroundMin": 65,
      "listPrice": 338000000,
      "monthlyLease": 1140000,
      "wetLeaseWeekly": 470000,
      "maintPerFh": 1900,
      "crewPerFh": 1720,
      "crewCount": 11,
      "cabinLayout": {
        "ecoCols": [
          3,
          3,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-3-3"
      }
    },
    {
      "id": "a35k",
      "name": "Airbus A350-1000",
      "manufacturer": "Airbus",
      "category": "wide",
      "maxSeats": 380,
      "cabinUnits": 380,
      "defaultLavs": 9,
      "rangeKm": 16100,
      "speedKmh": 903,
      "cruiseAltFt": 41000,
      "fuelBurnPerKm": 6.95,
      "climbFuelL": 2750,
      "cargoTon": 21,
      "pilotsPerSet": 3,
      "cabinPerSet": 10,
      "minRunwayM": 2950,
      "turnaroundMin": 72,
      "listPrice": 366500000,
      "monthlyLease": 1280000,
      "wetLeaseWeekly": 530000,
      "maintPerFh": 2140,
      "crewPerFh": 1920,
      "crewCount": 13,
      "cabinLayout": {
        "ecoCols": [
          3,
          3,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-3-3"
      }
    },
    {
      "id": "b77w",
      "name": "Boeing 777-300ER",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 386,
      "cabinUnits": 386,
      "defaultLavs": 9,
      "rangeKm": 13649,
      "speedKmh": 905,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 8.2,
      "climbFuelL": 3100,
      "cargoTon": 22,
      "pilotsPerSet": 3,
      "cabinPerSet": 10,
      "minRunwayM": 3120,
      "turnaroundMin": 75,
      "listPrice": 375000000,
      "monthlyLease": 1250000,
      "wetLeaseWeekly": 525000,
      "maintPerFh": 2350,
      "crewPerFh": 2050,
      "crewCount": 13,
      "cabinLayout": {
        "ecoCols": [
          3,
          4,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-4-3"
      }
    },
    {
      "id": "b778",
      "name": "Boeing 777-8",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 395,
      "cabinUnits": 395,
      "defaultLavs": 9,
      "rangeKm": 16190,
      "speedKmh": 905,
      "cruiseAltFt": 40000,
      "fuelBurnPerKm": 7.35,
      "climbFuelL": 2880,
      "cargoTon": 22.5,
      "pilotsPerSet": 3,
      "cabinPerSet": 10,
      "minRunwayM": 3050,
      "turnaroundMin": 74,
      "listPrice": 410200000,
      "monthlyLease": 1380000,
      "wetLeaseWeekly": 575000,
      "maintPerFh": 2220,
      "crewPerFh": 2020,
      "crewCount": 13,
      "cabinLayout": {
        "ecoCols": [
          3,
          4,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-4-3"
      }
    },
    {
      "id": "b779",
      "name": "Boeing 777-9",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 426,
      "cabinUnits": 426,
      "defaultLavs": 10,
      "rangeKm": 13510,
      "speedKmh": 905,
      "cruiseAltFt": 40000,
      "fuelBurnPerKm": 7.65,
      "climbFuelL": 3020,
      "cargoTon": 24,
      "pilotsPerSet": 3,
      "cabinPerSet": 11,
      "minRunwayM": 3150,
      "turnaroundMin": 78,
      "listPrice": 442200000,
      "monthlyLease": 1490000,
      "wetLeaseWeekly": 620000,
      "maintPerFh": 2360,
      "crewPerFh": 2140,
      "crewCount": 14,
      "cabinLayout": {
        "ecoCols": [
          3,
          4,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": false,
        "layoutLabel": "3-4-3"
      }
    },
    {
      "id": "b748",
      "name": "Boeing 747-8I",
      "manufacturer": "Boeing",
      "category": "wide",
      "maxSeats": 467,
      "cabinUnits": 467,
      "defaultLavs": 11,
      "rangeKm": 14320,
      "speedKmh": 917,
      "cruiseAltFt": 41000,
      "fuelBurnPerKm": 11.1,
      "climbFuelL": 3950,
      "cargoTon": 19.5,
      "pilotsPerSet": 3,
      "cabinPerSet": 13,
      "minRunwayM": 3100,
      "turnaroundMin": 88,
      "listPrice": 418400000,
      "monthlyLease": 1520000,
      "wetLeaseWeekly": 640000,
      "maintPerFh": 2950,
      "crewPerFh": 2580,
      "crewCount": 16,
      "cabinLayout": {
        "ecoCols": [
          3,
          4,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": "hump",
        "layoutLabel": "3-4-3 / 2-2"
      }
    },
    {
      "id": "a380",
      "name": "Airbus A380-800",
      "manufacturer": "Airbus",
      "category": "wide",
      "maxSeats": 525,
      "cabinUnits": 525,
      "defaultLavs": 12,
      "rangeKm": 14800,
      "speedKmh": 903,
      "cruiseAltFt": 41000,
      "fuelBurnPerKm": 13,
      "climbFuelL": 4400,
      "cargoTon": 15,
      "pilotsPerSet": 3,
      "cabinPerSet": 14,
      "minRunwayM": 3000,
      "turnaroundMin": 95,
      "listPrice": 445000000,
      "monthlyLease": 1650000,
      "wetLeaseWeekly": 690000,
      "maintPerFh": 3250,
      "crewPerFh": 2900,
      "crewCount": 17,
      "cabinLayout": {
        "ecoCols": [
          3,
          4,
          3
        ],
        "bizCols": [
          1,
          2,
          1
        ],
        "firstCols": [
          1,
          2,
          1
        ],
        "aisles": 2,
        "doubleDeck": true,
        "layoutLabel": "3-4-3 / 2-4-2"
      }
    },
    {
      "id": "a320f",
      "name": "Airbus A320P2F",
      "manufacturer": "Airbus",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 21,
      "rangeKm": 3400,
      "speedKmh": 828,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3.35,
      "climbFuelL": 890,
      "pilotsPerSet": 2,
      "cabinPerSet": 0,
      "minRunwayM": 2050,
      "turnaroundMin": 46,
      "listPrice": 38000000,
      "monthlyLease": 225000,
      "wetLeaseWeekly": 102000,
      "maintPerFh": 870,
      "crewPerFh": 500,
      "crewCount": 2,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "b738f",
      "name": "Boeing 737-800BCF",
      "manufacturer": "Boeing",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 23.9,
      "rangeKm": 3750,
      "speedKmh": 840,
      "cruiseAltFt": 36000,
      "fuelBurnPerKm": 3.5,
      "climbFuelL": 940,
      "pilotsPerSet": 2,
      "cabinPerSet": 0,
      "minRunwayM": 2100,
      "turnaroundMin": 48,
      "listPrice": 42000000,
      "monthlyLease": 245000,
      "wetLeaseWeekly": 112000,
      "maintPerFh": 910,
      "crewPerFh": 520,
      "crewCount": 2,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "a321f",
      "name": "Airbus A321P2F",
      "manufacturer": "Airbus",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 27.9,
      "rangeKm": 3700,
      "speedKmh": 828,
      "cruiseAltFt": 37000,
      "fuelBurnPerKm": 3.7,
      "climbFuelL": 990,
      "pilotsPerSet": 2,
      "cabinPerSet": 0,
      "minRunwayM": 2200,
      "turnaroundMin": 50,
      "listPrice": 49000000,
      "monthlyLease": 280000,
      "wetLeaseWeekly": 126000,
      "maintPerFh": 960,
      "crewPerFh": 540,
      "crewCount": 2,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "b752f",
      "name": "Boeing 757-200PCF",
      "manufacturer": "Boeing",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 32.6,
      "rangeKm": 5834,
      "speedKmh": 850,
      "cruiseAltFt": 38000,
      "fuelBurnPerKm": 4.3,
      "climbFuelL": 1300,
      "pilotsPerSet": 2,
      "cabinPerSet": 0,
      "minRunwayM": 2200,
      "turnaroundMin": 54,
      "listPrice": 54000000,
      "monthlyLease": 310000,
      "wetLeaseWeekly": 142000,
      "maintPerFh": 1150,
      "crewPerFh": 620,
      "crewCount": 2,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "b763f",
      "name": "Boeing 767-300F",
      "manufacturer": "Boeing",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 52.5,
      "rangeKm": 6025,
      "speedKmh": 851,
      "cruiseAltFt": 38000,
      "fuelBurnPerKm": 6.1,
      "climbFuelL": 2250,
      "pilotsPerSet": 2,
      "cabinPerSet": 0,
      "minRunwayM": 2500,
      "turnaroundMin": 64,
      "listPrice": 220300000,
      "monthlyLease": 760000,
      "wetLeaseWeekly": 330000,
      "maintPerFh": 1560,
      "crewPerFh": 780,
      "crewCount": 2,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "a333f",
      "name": "Airbus A330-300P2F",
      "manufacturer": "Airbus",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 61,
      "rangeKm": 6600,
      "speedKmh": 870,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 6.65,
      "climbFuelL": 2520,
      "pilotsPerSet": 2,
      "cabinPerSet": 0,
      "minRunwayM": 2700,
      "turnaroundMin": 68,
      "listPrice": 195000000,
      "monthlyLease": 740000,
      "wetLeaseWeekly": 325000,
      "maintPerFh": 1640,
      "crewPerFh": 800,
      "crewCount": 2,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "a330f",
      "name": "Airbus A330-200F",
      "manufacturer": "Airbus",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 65,
      "rangeKm": 7400,
      "speedKmh": 870,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 6.3,
      "climbFuelL": 2400,
      "pilotsPerSet": 2,
      "cabinPerSet": 0,
      "minRunwayM": 2600,
      "turnaroundMin": 68,
      "listPrice": 241000000,
      "monthlyLease": 840000,
      "wetLeaseWeekly": 365000,
      "maintPerFh": 1680,
      "crewPerFh": 820,
      "crewCount": 2,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "b777f",
      "name": "Boeing 777F",
      "manufacturer": "Boeing",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 102,
      "rangeKm": 9200,
      "speedKmh": 905,
      "cruiseAltFt": 39000,
      "fuelBurnPerKm": 8.1,
      "climbFuelL": 3150,
      "pilotsPerSet": 3,
      "cabinPerSet": 0,
      "minRunwayM": 3000,
      "turnaroundMin": 82,
      "listPrice": 352000000,
      "monthlyLease": 1180000,
      "wetLeaseWeekly": 495000,
      "maintPerFh": 2150,
      "crewPerFh": 1050,
      "crewCount": 3,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "a350f",
      "name": "Airbus A350F",
      "manufacturer": "Airbus",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 111,
      "rangeKm": 8700,
      "speedKmh": 903,
      "cruiseAltFt": 41000,
      "fuelBurnPerKm": 6.85,
      "climbFuelL": 2700,
      "pilotsPerSet": 3,
      "cabinPerSet": 0,
      "minRunwayM": 2850,
      "turnaroundMin": 84,
      "listPrice": 358000000,
      "monthlyLease": 1220000,
      "wetLeaseWeekly": 515000,
      "maintPerFh": 2040,
      "crewPerFh": 1040,
      "crewCount": 3,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "b778f",
      "name": "Boeing 777-8F",
      "manufacturer": "Boeing",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 118.2,
      "rangeKm": 8167,
      "speedKmh": 905,
      "cruiseAltFt": 40000,
      "fuelBurnPerKm": 7.45,
      "climbFuelL": 2920,
      "pilotsPerSet": 3,
      "cabinPerSet": 0,
      "minRunwayM": 3050,
      "turnaroundMin": 86,
      "listPrice": 385000000,
      "monthlyLease": 1310000,
      "wetLeaseWeekly": 550000,
      "maintPerFh": 2140,
      "crewPerFh": 1080,
      "crewCount": 3,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    },
    {
      "id": "b748f",
      "name": "Boeing 747-8F",
      "manufacturer": "Boeing",
      "category": "cargo",
      "isFreighter": true,
      "maxSeats": 0,
      "cabinUnits": 0,
      "defaultLavs": 0,
      "cargoTon": 137.7,
      "rangeKm": 7630,
      "speedKmh": 908,
      "cruiseAltFt": 40000,
      "fuelBurnPerKm": 11,
      "climbFuelL": 3900,
      "pilotsPerSet": 3,
      "cabinPerSet": 0,
      "minRunwayM": 3150,
      "turnaroundMin": 94,
      "listPrice": 419000000,
      "monthlyLease": 1480000,
      "wetLeaseWeekly": 620000,
      "maintPerFh": 2780,
      "crewPerFh": 1280,
      "crewCount": 3,
      "cabinLayout": {
        "ecoCols": [
          0
        ],
        "bizCols": [
          0
        ],
        "firstCols": [
          0
        ],
        "aisles": 0,
        "doubleDeck": false,
        "layoutLabel": "CARGO"
      }
    }
  ],
  "engineOptions": {
    "turboprop": [
      {
        "id": "pw127m",
        "name": "PW127M Turboprop",
        "fuelMult": 1,
        "maintMult": 0.94,
        "noisePenalty": 0.06,
        "priceDelta": 0
      },
      {
        "id": "pw127xt",
        "name": "PW127XT-M Next-Gen",
        "fuelMult": 0.97,
        "maintMult": 0.96,
        "noisePenalty": -0.02,
        "priceDelta": 650000
      },
      {
        "id": "pw127_quiet",
        "name": "PW127XT Low-Noise Blades",
        "fuelMult": 0.95,
        "maintMult": 1.04,
        "noisePenalty": -0.1,
        "priceDelta": 1100000
      }
    ],
    "regional_jet": [
      {
        "id": "reg_std",
        "name": "Standard Regional Turbofan",
        "fuelMult": 1,
        "maintMult": 0.94,
        "noisePenalty": 0.08,
        "priceDelta": 0
      },
      {
        "id": "cf34_eco",
        "name": "CF34-10E Eco-Kit",
        "fuelMult": 0.97,
        "maintMult": 0.98,
        "noisePenalty": -0.02,
        "priceDelta": 950000
      },
      {
        "id": "pw1500g",
        "name": "PW1500G / PW1900G GTF",
        "fuelMult": 0.93,
        "maintMult": 1.1,
        "noisePenalty": -0.1,
        "priceDelta": 1650000
      }
    ],
    "narrow_airbus": [
      {
        "id": "std_airbus",
        "name": "CFM56 / V2500 Baseline",
        "fuelMult": 1,
        "maintMult": 0.94,
        "noisePenalty": 0.08,
        "priceDelta": 0
      },
      {
        "id": "cfm_leap1a",
        "name": "CFM LEAP-1A",
        "fuelMult": 0.96,
        "maintMult": 1,
        "noisePenalty": 0,
        "priceDelta": 2200000
      },
      {
        "id": "pw1100g",
        "name": "Pratt & Whitney PW1100G GTF",
        "fuelMult": 0.92,
        "maintMult": 1.14,
        "noisePenalty": -0.1,
        "priceDelta": 2800000
      }
    ],
    "narrow_boeing": [
      {
        "id": "std_boeing",
        "name": "CFM56-7B / RB211 Baseline",
        "fuelMult": 1,
        "maintMult": 0.94,
        "noisePenalty": 0.08,
        "priceDelta": 0
      },
      {
        "id": "cfm_leap1b",
        "name": "CFM LEAP-1B",
        "fuelMult": 0.96,
        "maintMult": 1,
        "noisePenalty": 0,
        "priceDelta": 2200000
      },
      {
        "id": "cfm_leap1b_pip",
        "name": "CFM LEAP-1B Tech-Insertion",
        "fuelMult": 0.93,
        "maintMult": 1.08,
        "noisePenalty": -0.08,
        "priceDelta": 2900000
      }
    ],
    "wide_airbus": [
      {
        "id": "wide_ab_std",
        "name": "Standard High-Bypass (Airbus)",
        "fuelMult": 1,
        "maintMult": 0.95,
        "noisePenalty": 0.08,
        "priceDelta": 0
      },
      {
        "id": "rr_trent7000",
        "name": "Rolls-Royce Trent 7000 / 900",
        "fuelMult": 0.95,
        "maintMult": 1.02,
        "noisePenalty": -0.05,
        "priceDelta": 4800000
      },
      {
        "id": "rr_trent_xwb",
        "name": "Rolls-Royce Trent XWB-84/97",
        "fuelMult": 0.92,
        "maintMult": 1.1,
        "noisePenalty": -0.12,
        "priceDelta": 6200000
      }
    ],
    "wide_boeing": [
      {
        "id": "wide_bo_std",
        "name": "Standard High-Bypass (Boeing)",
        "fuelMult": 1,
        "maintMult": 0.95,
        "noisePenalty": 0.08,
        "priceDelta": 0
      },
      {
        "id": "ge_genx",
        "name": "GE GEnx-1B / GEnx-2B",
        "fuelMult": 0.95,
        "maintMult": 1.02,
        "noisePenalty": -0.04,
        "priceDelta": 4800000
      },
      {
        "id": "ge_ge9x",
        "name": "GE90-115B / GE9X Ultra-Bypass",
        "fuelMult": 0.92,
        "maintMult": 1.11,
        "noisePenalty": -0.1,
        "priceDelta": 6400000
      }
    ],
    "cargo_narrow": [
      {
        "id": "cn_std",
        "name": "CFM56 / V2500 Freighter Spec",
        "fuelMult": 1,
        "maintMult": 0.92,
        "noisePenalty": 0.1,
        "priceDelta": 0
      },
      {
        "id": "cn_eco",
        "name": "LEAP / Eco-Cruise Freighter",
        "fuelMult": 0.96,
        "maintMult": 1.02,
        "noisePenalty": 0,
        "priceDelta": 1400000
      },
      {
        "id": "cn_quiet",
        "name": "Stage-4 Night-Cargo Hush Kit",
        "fuelMult": 0.95,
        "maintMult": 1.06,
        "noisePenalty": -0.14,
        "priceDelta": 1900000
      }
    ],
    "cargo_wide": [
      {
        "id": "cw_std",
        "name": "Widebody Freighter Workhorse",
        "fuelMult": 1,
        "maintMult": 0.92,
        "noisePenalty": 0.12,
        "priceDelta": 0
      },
      {
        "id": "cw_hi",
        "name": "GE90 / Trent XWB-F High-Thrust",
        "fuelMult": 0.96,
        "maintMult": 1.02,
        "noisePenalty": 0,
        "priceDelta": 3400000
      },
      {
        "id": "cw_quiet",
        "name": "Stage-4 Quiet-Climb Freighter",
        "fuelMult": 0.94,
        "maintMult": 1.08,
        "noisePenalty": -0.14,
        "priceDelta": 4400000
      }
    ]
  },
  "geoGolden": [
    {
      "a": "IST",
      "b": "JFK",
      "haversineKm": 8025.583106660835,
      "projectA": {
        "x": 0.579811111111111,
        "y": 0.37391174026864965
      },
      "interp": [
        {
          "t": 0,
          "lat": 41.27499999999999,
          "lon": 28.732000000000003,
          "bearingRad": -2.465994619638019
        },
        {
          "t": 0.25,
          "lat": 50.66364038635884,
          "lon": 6.382555333371595,
          "bearingRad": -2.7456800693072037
        },
        {
          "t": 0.5,
          "lat": 54.20607176155086,
          "lon": -22.86747392125602,
          "bearingRad": 3.129427511907944
        },
        {
          "t": 0.75,
          "lat": 50.26685022484768,
          "lon": -51.849742783677286,
          "bearingRad": 2.726147657534396
        },
        {
          "t": 1,
          "lat": 40.639,
          "lon": -73.779,
          "bearingRad": 2.4540912131408077
        }
      ]
    },
    {
      "a": "IST",
      "b": "LHR",
      "haversineKm": 2487.381683855685,
      "projectA": {
        "x": 0.579811111111111,
        "y": 0.37391174026864965
      },
      "interp": [
        {
          "t": 0,
          "lat": 41.27499999999999,
          "lon": 28.732000000000003,
          "bearingRad": -2.496363303535083
        },
        {
          "t": 0.25,
          "lat": 44.47860634547388,
          "lon": 22.47252745811916,
          "bearingRad": -2.5696743472047845
        },
        {
          "t": 0.5,
          "lat": 47.30234568397811,
          "lon": 15.532160185870437,
          "bearingRad": -2.6567267553225937
        },
        {
          "t": 0.75,
          "lat": 49.66257469897439,
          "lon": 7.8776672091068285,
          "bearingRad": -2.75684368812075
        },
        {
          "t": 1,
          "lat": 51.471000000000004,
          "lon": -0.4599999999999999,
          "bearingRad": -2.8674414896615974
        }
      ]
    },
    {
      "a": "NRT",
      "b": "LAX",
      "haversineKm": 8753.291284536594,
      "projectA": {
        "x": 0.8899694444444445,
        "y": 0.3934777111115233
      },
      "interp": [
        {
          "t": 0,
          "lat": 35.769,
          "lon": 140.389,
          "bearingRad": -0.5887145069501563
        },
        {
          "t": 0.25,
          "lat": 44.65676191787678,
          "lon": 163.5217019430613,
          "bearingRad": -0.3284629104578891
        },
        {
          "t": 0.5,
          "lat": 47.653654659370936,
          "lon": -168.23531235739975,
          "bearingRad": 0.030608605218604208
        },
        {
          "t": 0.75,
          "lat": 43.5487498029616,
          "lon": -140.5623021589932,
          "bearingRad": 0.37918768263000735
        },
        {
          "t": 1,
          "lat": 33.943000000000005,
          "lon": -118.40799999999999,
          "bearingRad": 0.6208945687418923
        }
      ]
    },
    {
      "a": "SYD",
      "b": "SIN",
      "haversineKm": 6293.423003567169,
      "projectA": {
        "x": 0.9199361111111112,
        "y": 0.6003506368993466
      },
      "interp": [
        {
          "t": 0,
          "lat": -33.946,
          "lon": 151.177,
          "bearingRad": -2.6409988560292854
        },
        {
          "t": 0.25,
          "lat": -26.394918399681153,
          "lon": 137.3068995291106,
          "bearingRad": -2.5209624313652603
        },
        {
          "t": 0.5,
          "lat": -17.681501631161154,
          "lon": 125.25928019809021,
          "bearingRad": -2.441581332051619
        },
        {
          "t": 0.75,
          "lat": -8.306345588479978,
          "lon": 114.36791931622614,
          "bearingRad": -2.398572003471673
        },
        {
          "t": 1,
          "lat": 1.35,
          "lon": 103.994,
          "bearingRad": -2.3874499418720854
        }
      ]
    },
    {
      "a": "FRA",
      "b": "GRU",
      "haversineKm": 9796.45920047361,
      "projectA": {
        "x": 0.5237722222222222,
        "y": 0.33902806255402884
      },
      "interp": [
        {
          "t": 0,
          "lat": 50.027,
          "lon": 8.558,
          "bearingRad": 2.416840801058555
        },
        {
          "t": 0.25,
          "lat": 33.482777650507074,
          "lon": -11.212171999805793,
          "bearingRad": 2.1888677675331114
        },
        {
          "t": 0.5,
          "lat": 14.862398611709782,
          "lon": -24.20452469950233,
          "bearingRad": 2.0944195446776925
        },
        {
          "t": 0.75,
          "lat": -4.366094956310935,
          "lon": -35.04400266050415,
          "bearingRad": 2.076813275640742
        },
        {
          "t": 1,
          "lat": -23.431000000000004,
          "lon": -46.470000000000006,
          "bearingRad": 2.124139164059347
        }
      ]
    }
  ],
  "cabinGolden": {
    "atr72": {
      "short": {
        "d": 900,
        "cab": {
          "eco": 76,
          "biz": 0,
          "first": 0,
          "lavatories": 1,
          "comfort": "lcc",
          "pitch": "tight",
          "wifi": "messaging",
          "ife": "none",
          "power": "usb",
          "catering": "bob",
          "baggage": "basic",
          "templateName": "short"
        },
        "eval": {
          "cabin": {
            "eco": 76,
            "biz": 0,
            "first": 0,
            "lavatories": 1,
            "comfort": "lcc",
            "pitch": "tight",
            "wifi": "messaging",
            "ife": "none",
            "power": "usb",
            "catering": "bob",
            "baggage": "basic",
            "templateName": "short"
          },
          "comfortScore": 48,
          "comfortMult": 0.99,
          "bizBonus": -0.18,
          "tourBonus": 0.03,
          "fuelWeightMult": 1.007,
          "turnaroundDeltaMin": -2,
          "dailyAmenityCost": 238,
          "caterCostPerPax": 0.8,
          "ancillaryPerPax": 18.5,
          "paxPerLav": 76,
          "lavCrowded": false
        }
      },
      "medium": {
        "d": 2500,
        "cab": {
          "eco": 65,
          "biz": 3,
          "first": 0,
          "lavatories": 1,
          "comfort": "std",
          "pitch": "standard",
          "wifi": "highspeed",
          "ife": "byod",
          "power": "ac_usb",
          "catering": "snack",
          "baggage": "standard",
          "templateName": "medium"
        },
        "eval": {
          "cabin": {
            "eco": 65,
            "biz": 3,
            "first": 0,
            "lavatories": 1,
            "comfort": "std",
            "pitch": "standard",
            "wifi": "highspeed",
            "ife": "byod",
            "power": "ac_usb",
            "catering": "snack",
            "baggage": "standard",
            "templateName": "medium"
          },
          "comfortScore": 70,
          "comfortMult": 1.1,
          "bizBonus": 0.3,
          "tourBonus": 0.19,
          "fuelWeightMult": 1.022,
          "turnaroundDeltaMin": 5,
          "dailyAmenityCost": 720,
          "caterCostPerPax": 5.5,
          "ancillaryPerPax": 10.3,
          "paxPerLav": 68,
          "lavCrowded": true
        }
      },
      "long": {
        "d": 8000,
        "cab": {
          "eco": 45,
          "biz": 10,
          "first": 0,
          "lavatories": 1,
          "comfort": "premium",
          "pitch": "spacious",
          "wifi": "highspeed",
          "ife": "hd",
          "power": "ac_usb",
          "catering": "hotmeal",
          "baggage": "flex",
          "templateName": "long"
        },
        "eval": {
          "cabin": {
            "eco": 45,
            "biz": 10,
            "first": 0,
            "lavatories": 1,
            "comfort": "premium",
            "pitch": "spacious",
            "wifi": "highspeed",
            "ife": "hd",
            "power": "ac_usb",
            "catering": "hotmeal",
            "baggage": "flex",
            "templateName": "long"
          },
          "comfortScore": 100,
          "comfortMult": 1.24,
          "bizBonus": 1.04,
          "tourBonus": 0.41,
          "fuelWeightMult": 1.05,
          "turnaroundDeltaMin": 5,
          "dailyAmenityCost": 1080,
          "caterCostPerPax": 15,
          "ancillaryPerPax": 6.2,
          "paxPerLav": 55,
          "lavCrowded": false
        }
      }
    },
    "a320neo": {
      "short": {
        "d": 900,
        "cab": {
          "eco": 188,
          "biz": 4,
          "first": 0,
          "lavatories": 3,
          "comfort": "lcc",
          "pitch": "tight",
          "wifi": "messaging",
          "ife": "none",
          "power": "usb",
          "catering": "bob",
          "baggage": "basic",
          "templateName": "short"
        },
        "eval": {
          "cabin": {
            "eco": 188,
            "biz": 4,
            "first": 0,
            "lavatories": 3,
            "comfort": "lcc",
            "pitch": "tight",
            "wifi": "messaging",
            "ife": "none",
            "power": "usb",
            "catering": "bob",
            "baggage": "basic",
            "templateName": "short"
          },
          "comfortScore": 48,
          "comfortMult": 0.99,
          "bizBonus": -0.18,
          "tourBonus": 0.03,
          "fuelWeightMult": 1.007,
          "turnaroundDeltaMin": -2,
          "dailyAmenityCost": 330,
          "caterCostPerPax": 0.8,
          "ancillaryPerPax": 18.5,
          "paxPerLav": 64,
          "lavCrowded": false
        }
      },
      "medium": {
        "d": 2500,
        "cab": {
          "eco": 159,
          "biz": 12,
          "first": 0,
          "lavatories": 3,
          "comfort": "std",
          "pitch": "standard",
          "wifi": "highspeed",
          "ife": "byod",
          "power": "ac_usb",
          "catering": "snack",
          "baggage": "standard",
          "templateName": "medium"
        },
        "eval": {
          "cabin": {
            "eco": 159,
            "biz": 12,
            "first": 0,
            "lavatories": 3,
            "comfort": "std",
            "pitch": "standard",
            "wifi": "highspeed",
            "ife": "byod",
            "power": "ac_usb",
            "catering": "snack",
            "baggage": "standard",
            "templateName": "medium"
          },
          "comfortScore": 79,
          "comfortMult": 1.14,
          "bizBonus": 0.38,
          "tourBonus": 0.24,
          "fuelWeightMult": 1.022,
          "turnaroundDeltaMin": 1,
          "dailyAmenityCost": 1000,
          "caterCostPerPax": 5.5,
          "ancillaryPerPax": 10.3,
          "paxPerLav": 57,
          "lavCrowded": false
        }
      },
      "long": {
        "d": 8000,
        "cab": {
          "eco": 131,
          "biz": 19,
          "first": 0,
          "lavatories": 3,
          "comfort": "premium",
          "pitch": "spacious",
          "wifi": "highspeed",
          "ife": "hd",
          "power": "ac_usb",
          "catering": "hotmeal",
          "baggage": "flex",
          "templateName": "long"
        },
        "eval": {
          "cabin": {
            "eco": 131,
            "biz": 19,
            "first": 0,
            "lavatories": 3,
            "comfort": "premium",
            "pitch": "spacious",
            "wifi": "highspeed",
            "ife": "hd",
            "power": "ac_usb",
            "catering": "hotmeal",
            "baggage": "flex",
            "templateName": "long"
          },
          "comfortScore": 100,
          "comfortMult": 1.24,
          "bizBonus": 1.04,
          "tourBonus": 0.41,
          "fuelWeightMult": 1.05,
          "turnaroundDeltaMin": 5,
          "dailyAmenityCost": 1500,
          "caterCostPerPax": 15,
          "ancillaryPerPax": 6.2,
          "paxPerLav": 50,
          "lavCrowded": false
        }
      }
    },
    "b789": {
      "short": {
        "d": 900,
        "cab": {
          "eco": 289,
          "biz": 11,
          "first": 0,
          "lavatories": 7,
          "comfort": "lcc",
          "pitch": "tight",
          "wifi": "messaging",
          "ife": "none",
          "power": "usb",
          "catering": "bob",
          "baggage": "basic",
          "templateName": "short"
        },
        "eval": {
          "cabin": {
            "eco": 289,
            "biz": 11,
            "first": 0,
            "lavatories": 7,
            "comfort": "lcc",
            "pitch": "tight",
            "wifi": "messaging",
            "ife": "none",
            "power": "usb",
            "catering": "bob",
            "baggage": "basic",
            "templateName": "short"
          },
          "comfortScore": 48,
          "comfortMult": 0.99,
          "bizBonus": -0.18,
          "tourBonus": 0.03,
          "fuelWeightMult": 1.007,
          "turnaroundDeltaMin": -2,
          "dailyAmenityCost": 528,
          "caterCostPerPax": 0.8,
          "ancillaryPerPax": 18.5,
          "paxPerLav": 42.9,
          "lavCrowded": false
        }
      },
      "medium": {
        "d": 2500,
        "cab": {
          "eco": 214,
          "biz": 30,
          "first": 4,
          "lavatories": 7,
          "comfort": "premium",
          "pitch": "standard",
          "wifi": "highspeed",
          "ife": "hd",
          "power": "ac_usb",
          "catering": "snack",
          "baggage": "standard",
          "templateName": "medium"
        },
        "eval": {
          "cabin": {
            "eco": 214,
            "biz": 30,
            "first": 4,
            "lavatories": 7,
            "comfort": "premium",
            "pitch": "standard",
            "wifi": "highspeed",
            "ife": "hd",
            "power": "ac_usb",
            "catering": "snack",
            "baggage": "standard",
            "templateName": "medium"
          },
          "comfortScore": 87,
          "comfortMult": 1.18,
          "bizBonus": 0.54,
          "tourBonus": 0.31,
          "fuelWeightMult": 1.038,
          "turnaroundDeltaMin": 1,
          "dailyAmenityCost": 2176,
          "caterCostPerPax": 5.5,
          "ancillaryPerPax": 10.9,
          "paxPerLav": 35.4,
          "lavCrowded": false
        }
      },
      "long": {
        "d": 8000,
        "cab": {
          "eco": 163,
          "biz": 38,
          "first": 7,
          "lavatories": 7,
          "comfort": "premium",
          "pitch": "spacious",
          "wifi": "highspeed",
          "ife": "hd",
          "power": "ac_usb",
          "catering": "hotmeal",
          "baggage": "flex",
          "templateName": "long"
        },
        "eval": {
          "cabin": {
            "eco": 163,
            "biz": 38,
            "first": 7,
            "lavatories": 7,
            "comfort": "premium",
            "pitch": "spacious",
            "wifi": "highspeed",
            "ife": "hd",
            "power": "ac_usb",
            "catering": "hotmeal",
            "baggage": "flex",
            "templateName": "long"
          },
          "comfortScore": 100,
          "comfortMult": 1.24,
          "bizBonus": 1.04,
          "tourBonus": 0.41,
          "fuelWeightMult": 1.05,
          "turnaroundDeltaMin": 5,
          "dailyAmenityCost": 2400,
          "caterCostPerPax": 15,
          "ancillaryPerPax": 6.2,
          "paxPerLav": 29.7,
          "lavCrowded": false
        }
      }
    },
    "a380": {
      "short": {
        "d": 900,
        "cab": {
          "eco": 512,
          "biz": 20,
          "first": 0,
          "lavatories": 12,
          "comfort": "lcc",
          "pitch": "tight",
          "wifi": "messaging",
          "ife": "none",
          "power": "usb",
          "catering": "bob",
          "baggage": "basic",
          "templateName": "short"
        },
        "eval": {
          "cabin": {
            "eco": 512,
            "biz": 20,
            "first": 0,
            "lavatories": 12,
            "comfort": "lcc",
            "pitch": "tight",
            "wifi": "messaging",
            "ife": "none",
            "power": "usb",
            "catering": "bob",
            "baggage": "basic",
            "templateName": "short"
          },
          "comfortScore": 48,
          "comfortMult": 0.99,
          "bizBonus": -0.18,
          "tourBonus": 0.03,
          "fuelWeightMult": 1.007,
          "turnaroundDeltaMin": -2,
          "dailyAmenityCost": 528,
          "caterCostPerPax": 0.8,
          "ancillaryPerPax": 18.5,
          "paxPerLav": 44.3,
          "lavCrowded": false
        }
      },
      "medium": {
        "d": 2500,
        "cab": {
          "eco": 378,
          "biz": 52,
          "first": 8,
          "lavatories": 12,
          "comfort": "premium",
          "pitch": "standard",
          "wifi": "highspeed",
          "ife": "hd",
          "power": "ac_usb",
          "catering": "snack",
          "baggage": "standard",
          "templateName": "medium"
        },
        "eval": {
          "cabin": {
            "eco": 378,
            "biz": 52,
            "first": 8,
            "lavatories": 12,
            "comfort": "premium",
            "pitch": "standard",
            "wifi": "highspeed",
            "ife": "hd",
            "power": "ac_usb",
            "catering": "snack",
            "baggage": "standard",
            "templateName": "medium"
          },
          "comfortScore": 87,
          "comfortMult": 1.18,
          "bizBonus": 0.54,
          "tourBonus": 0.31,
          "fuelWeightMult": 1.038,
          "turnaroundDeltaMin": 1,
          "dailyAmenityCost": 2176,
          "caterCostPerPax": 5.5,
          "ancillaryPerPax": 10.9,
          "paxPerLav": 36.5,
          "lavCrowded": false
        }
      },
      "long": {
        "d": 8000,
        "cab": {
          "eco": 292,
          "biz": 67,
          "first": 12,
          "lavatories": 12,
          "comfort": "premium",
          "pitch": "spacious",
          "wifi": "highspeed",
          "ife": "hd",
          "power": "ac_usb",
          "catering": "hotmeal",
          "baggage": "flex",
          "templateName": "long"
        },
        "eval": {
          "cabin": {
            "eco": 292,
            "biz": 67,
            "first": 12,
            "lavatories": 12,
            "comfort": "premium",
            "pitch": "spacious",
            "wifi": "highspeed",
            "ife": "hd",
            "power": "ac_usb",
            "catering": "hotmeal",
            "baggage": "flex",
            "templateName": "long"
          },
          "comfortScore": 100,
          "comfortMult": 1.24,
          "bizBonus": 1.04,
          "tourBonus": 0.41,
          "fuelWeightMult": 1.05,
          "turnaroundDeltaMin": 5,
          "dailyAmenityCost": 2400,
          "caterCostPerPax": 15,
          "ancillaryPerPax": 6.2,
          "paxPerLav": 30.9,
          "lavCrowded": false
        }
      }
    },
    "b777f": {
      "short": {
        "d": 900,
        "cab": {
          "eco": 0,
          "biz": 0,
          "first": 0,
          "lavatories": 0,
          "comfort": "std",
          "pitch": "standard",
          "wifi": "none",
          "ife": "none",
          "power": "none",
          "catering": "bob",
          "baggage": "basic",
          "templateName": "cargo"
        },
        "eval": {
          "cabin": {
            "eco": 0,
            "biz": 0,
            "first": 0,
            "lavatories": 0,
            "comfort": "std",
            "pitch": "standard",
            "wifi": "none",
            "ife": "none",
            "power": "none",
            "catering": "bob",
            "baggage": "basic",
            "templateName": "cargo"
          },
          "comfortScore": 60,
          "comfortMult": 1,
          "bizBonus": 0,
          "tourBonus": 0,
          "fuelWeightMult": 1,
          "turnaroundDeltaMin": 0,
          "dailyAmenityCost": 0,
          "caterCostPerPax": 0,
          "ancillaryPerPax": 0,
          "paxPerLav": 0,
          "lavCrowded": false
        }
      },
      "medium": {
        "d": 2500,
        "cab": {
          "eco": 0,
          "biz": 0,
          "first": 0,
          "lavatories": 0,
          "comfort": "std",
          "pitch": "standard",
          "wifi": "none",
          "ife": "none",
          "power": "none",
          "catering": "bob",
          "baggage": "basic",
          "templateName": "cargo"
        },
        "eval": {
          "cabin": {
            "eco": 0,
            "biz": 0,
            "first": 0,
            "lavatories": 0,
            "comfort": "std",
            "pitch": "standard",
            "wifi": "none",
            "ife": "none",
            "power": "none",
            "catering": "bob",
            "baggage": "basic",
            "templateName": "cargo"
          },
          "comfortScore": 60,
          "comfortMult": 1,
          "bizBonus": 0,
          "tourBonus": 0,
          "fuelWeightMult": 1,
          "turnaroundDeltaMin": 0,
          "dailyAmenityCost": 0,
          "caterCostPerPax": 0,
          "ancillaryPerPax": 0,
          "paxPerLav": 0,
          "lavCrowded": false
        }
      },
      "long": {
        "d": 8000,
        "cab": {
          "eco": 0,
          "biz": 0,
          "first": 0,
          "lavatories": 0,
          "comfort": "std",
          "pitch": "standard",
          "wifi": "none",
          "ife": "none",
          "power": "none",
          "catering": "bob",
          "baggage": "basic",
          "templateName": "cargo"
        },
        "eval": {
          "cabin": {
            "eco": 0,
            "biz": 0,
            "first": 0,
            "lavatories": 0,
            "comfort": "std",
            "pitch": "standard",
            "wifi": "none",
            "ife": "none",
            "power": "none",
            "catering": "bob",
            "baggage": "basic",
            "templateName": "cargo"
          },
          "comfortScore": 60,
          "comfortMult": 1,
          "bizBonus": 0,
          "tourBonus": 0,
          "fuelWeightMult": 1,
          "turnaroundDeltaMin": 0,
          "dailyAmenityCost": 0,
          "caterCostPerPax": 0,
          "ancillaryPerPax": 0,
          "paxPerLav": 0,
          "lavCrowded": false
        }
      }
    }
  },
  "refitCostA320": 350300,
  "taGolden": [
    {
      "id": "atr72",
      "dist": 600,
      "gh": "standard",
      "gm": "contact",
      "breakdown": {
        "totalMin": 40,
        "deboardCleanMin": 11,
        "cateringMin": 4,
        "refuelTechMin": 7,
        "boardingBagMin": 8,
        "crewPrepMin": 10,
        "busMin": -3,
        "ghAdj": 0
      },
      "roundTripHours": 4.526274509803922
    },
    {
      "id": "a320neo",
      "dist": 2500,
      "gh": "standard",
      "gm": "contact",
      "breakdown": {
        "totalMin": 69,
        "deboardCleanMin": 18,
        "cateringMin": 9,
        "refuelTechMin": 16,
        "boardingBagMin": 16,
        "crewPrepMin": 10,
        "busMin": -3,
        "ghAdj": 0
      },
      "roundTripHours": 9.142400960384153
    },
    {
      "id": "a320neo",
      "dist": 2500,
      "gh": "self",
      "gm": "remote",
      "breakdown": {
        "totalMin": 73,
        "deboardCleanMin": 18,
        "cateringMin": 9,
        "refuelTechMin": 16,
        "boardingBagMin": 28,
        "crewPrepMin": 10,
        "busMin": 9,
        "ghAdj": -8
      },
      "roundTripHours": 9.275734293717486
    },
    {
      "id": "b789",
      "dist": 9000,
      "gh": "economy",
      "gm": "contact",
      "breakdown": {
        "totalMin": 154,
        "deboardCleanMin": 25,
        "cateringMin": 22,
        "refuelTechMin": 57,
        "boardingBagMin": 22,
        "crewPrepMin": 18,
        "busMin": -3,
        "ghAdj": 10
      },
      "roundTripHours": 25.90688815060908
    },
    {
      "id": "b777f",
      "dist": 5000,
      "gh": "standard",
      "gm": "contact",
      "breakdown": {
        "totalMin": 94,
        "deboardCleanMin": 24,
        "cateringMin": 0,
        "refuelTechMin": 26,
        "boardingBagMin": 30,
        "crewPrepMin": 14,
        "busMin": 0,
        "ghAdj": 0
      },
      "roundTripHours": 15.02305709023941
    }
  ],
  "waveSyncGolden": {
    "morningMidday": true,
    "morningNight": false
  },
  "crewGolden": {
    "plans": [
      {
        "id": "ac1",
        "pilotCategory": "narrow",
        "plan": {
          "setsNeeded": 2,
          "reliefNeeded": true,
          "dutyPerSetH": 9.7,
          "restRequiredH": 12.1,
          "maxFdpH": 12,
          "totalFlightH": 13.6,
          "totalTurnMin": 276,
          "totalDutyH": 19.5,
          "avgTurnMin": 69,
          "sectors": 4,
          "pilotsNeeded": 4,
          "cabinNeeded": 8,
          "sets": [
            {
              "id": 1,
              "dutyH": 9.7,
              "restH": 12.1
            },
            {
              "id": 2,
              "dutyH": 9.7,
              "restH": 12.1
            }
          ],
          "legs": [
            {
              "label": "IST↔LHR",
              "freq": 2,
              "legH": 3.405594237695078,
              "taMin": 69
            }
          ]
        }
      },
      {
        "id": "ac2",
        "pilotCategory": "wide",
        "plan": {
          "setsNeeded": 2,
          "reliefNeeded": true,
          "dutyPerSetH": 12.2,
          "restRequiredH": 19.3,
          "maxFdpH": 13,
          "totalFlightH": 18.6,
          "totalTurnMin": 278,
          "totalDutyH": 24.5,
          "avgTurnMin": 139,
          "sectors": 2,
          "pilotsNeeded": 6,
          "cabinNeeded": 16,
          "sets": [
            {
              "id": 1,
              "dutyH": 12.2,
              "restH": 19.3
            },
            {
              "id": 2,
              "dutyH": 12.2,
              "restH": 19.3
            }
          ],
          "legs": [
            {
              "label": "IST↔JFK",
              "freq": 1,
              "legH": 9.308150609080842,
              "taMin": 139
            }
          ]
        }
      }
    ],
    "requirements": {
      "regional": 0,
      "narrow": 4,
      "wide": 6,
      "cabin": 24,
      "shortage": 0
    }
  },
  "demandGolden": [
    {
      "a": "IST",
      "b": "LHR",
      "base": {
        "total": 690,
        "bizSeg": 212,
        "tourSeg": 478,
        "eco": 554,
        "biz": 105,
        "first": 31,
        "distKm": 2487
      },
      "cargoTon": 350.3
    },
    {
      "a": "IST",
      "b": "JFK",
      "base": {
        "total": 475,
        "bizSeg": 177,
        "tourSeg": 298,
        "eco": 358,
        "biz": 95,
        "first": 22,
        "distKm": 8026
      },
      "cargoTon": 421.9
    },
    {
      "a": "FRA",
      "b": "SIN",
      "base": {
        "total": 131,
        "bizSeg": 59,
        "tourSeg": 71,
        "eco": 93,
        "biz": 30,
        "first": 7,
        "distKm": 10280
      },
      "cargoTon": 460
    },
    {
      "a": "IST",
      "b": "ESB",
      "base": {
        "total": 371,
        "bizSeg": 101,
        "tourSeg": 270,
        "eco": 322,
        "biz": 45,
        "first": 4,
        "distKm": 381
      },
      "cargoTon": 66.8
    },
    {
      "a": "LAX",
      "b": "SFO",
      "base": {
        "total": 717,
        "bizSeg": 299,
        "tourSeg": 418,
        "eco": 564,
        "biz": 146,
        "first": 7,
        "distKm": 543
      },
      "cargoTon": 308.7
    }
  ],
  "refFaresGolden": [
    {
      "d": 350,
      "fares": {
        "eco": 94,
        "biz": 240,
        "first": 414
      }
    },
    {
      "d": 1200,
      "fares": {
        "eco": 202,
        "biz": 515,
        "first": 889
      }
    },
    {
      "d": 2500,
      "fares": {
        "eco": 366,
        "biz": 933,
        "first": 1610
      }
    },
    {
      "d": 6000,
      "fares": {
        "eco": 802,
        "biz": 2045,
        "first": 3529
      }
    },
    {
      "d": 12000,
      "fares": {
        "eco": 1544,
        "biz": 3937,
        "first": 6794
      }
    }
  ],
  "sectorOpsGolden": {
    "atcCost": 8321,
    "feeModA": 1,
    "feeModB": 1,
    "deicingCost": 0,
    "isDeicing": false,
    "remoteComfortDelta": 0.04,
    "badWeatherRemote": false
  }
} as const;
