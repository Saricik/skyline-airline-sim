/**
 * SkyLine Aircraft Catalog — 209 authentic commercial variants.
 * Preserves ALL 50 legacy aircraft IDs and numeric parameters verbatim from js/data.js,
 * plus 159 Phase 2 variants covering STOL commuters (550m–1,150m unlocking 100% of <1,200m airports),
 * regional jets, steep-approach specialists, classics, ULCC specs, quadjets, Concorde, and freighters/P2F.
 * Every variant carries explicit compatibleEngines[], production windows, familyId, ccqGroup,
 * silhouetteType, engineCount, and MTOW/OEW/fuel/payload weights.
 * ZERO react, react-dom, DOM, or window.FL dependencies.
 */
import type { AircraftType } from './types';

export const AIRCRAFT_TYPES: readonly AircraftType[] = [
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
    },
    "compatibleEngines": [
      "pw127m",
      "pw127xt",
      "pw127_quiet"
    ],
    "inProductionFrom": 2011,
    "inProductionTo": null,
    "familyId": "atr_42_72",
    "ccqGroup": "ATR-42/72",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 23000,
    "oewKg": 13500,
    "maxFuelKg": 5000,
    "maxPayloadKg": 7500,
    "p2fTargetId": "atr72f"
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
    },
    "compatibleEngines": [
      "reg_std",
      "cf34_eco"
    ],
    "inProductionFrom": 2001,
    "inProductionTo": 2020,
    "familyId": "crj",
    "ccqGroup": "CRJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 38329,
    "oewKg": 21845,
    "maxFuelKg": 8888,
    "maxPayloadKg": 10319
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
    },
    "compatibleEngines": [
      "pw1500g"
    ],
    "inProductionFrom": 2019,
    "inProductionTo": null,
    "familyId": "ejet_e2",
    "ccqGroup": "E-Jet/E2",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 61500,
    "oewKg": 35700,
    "maxFuelKg": 13690,
    "maxPayloadKg": 16150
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
    },
    "compatibleEngines": [
      "pw1500g"
    ],
    "inProductionFrom": 2016,
    "inProductionTo": null,
    "familyId": "a220",
    "ccqGroup": "A220",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 63050,
    "oewKg": 35220,
    "maxFuelKg": 17726,
    "maxPayloadKg": 15100,
    "steepApproach": true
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
    },
    "compatibleEngines": [
      "pw1500g"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "a220",
    "ccqGroup": "A220",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 70900,
    "oewKg": 37080,
    "maxFuelKg": 17726,
    "maxPayloadKg": 18710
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
    },
    "compatibleEngines": [
      "std_airbus"
    ],
    "inProductionFrom": 1996,
    "inProductionTo": 2021,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 75500,
    "oewKg": 40800,
    "maxFuelKg": 19159,
    "maxPayloadKg": 17700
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
    },
    "compatibleEngines": [
      "cfm_leap1a",
      "pw1100g"
    ],
    "inProductionFrom": 2021,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 75500,
    "oewKg": 42600,
    "maxFuelKg": 21380,
    "maxPayloadKg": 17700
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
    },
    "compatibleEngines": [
      "std_boeing"
    ],
    "inProductionFrom": 1998,
    "inProductionTo": 2019,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 70080,
    "oewKg": 38147,
    "maxFuelKg": 20894,
    "maxPayloadKg": 17554,
    "p2fTargetId": "b737bdsf"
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
    },
    "compatibleEngines": [
      "cfm_leap1b",
      "cfm_leap1b_pip"
    ],
    "inProductionFrom": 2025,
    "inProductionTo": null,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 80286,
    "oewKg": 42000,
    "maxFuelKg": 20730,
    "maxPayloadKg": 17900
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
    },
    "compatibleEngines": [
      "std_airbus"
    ],
    "inProductionFrom": 1988,
    "inProductionTo": 2021,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 78000,
    "oewKg": 42600,
    "maxFuelKg": 19159,
    "maxPayloadKg": 19900,
    "p2fTargetId": "a320f"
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
    },
    "compatibleEngines": [
      "std_boeing"
    ],
    "inProductionFrom": 1998,
    "inProductionTo": 2020,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 79016,
    "oewKg": 41413,
    "maxFuelKg": 20894,
    "maxPayloadKg": 21319,
    "p2fTargetId": "b738f"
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
    },
    "compatibleEngines": [
      "cfm_leap1a",
      "pw1100g"
    ],
    "inProductionFrom": 2016,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 79000,
    "oewKg": 44300,
    "maxFuelKg": 21380,
    "maxPayloadKg": 20000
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
    },
    "compatibleEngines": [
      "cfm_leap1b",
      "cfm_leap1b_pip"
    ],
    "inProductionFrom": 2017,
    "inProductionTo": null,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 82191,
    "oewKg": 45070,
    "maxFuelKg": 20730,
    "maxPayloadKg": 20882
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
    },
    "compatibleEngines": [
      "std_boeing"
    ],
    "inProductionFrom": 1983,
    "inProductionTo": 2004,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 115680,
    "oewKg": 57840,
    "maxFuelKg": 34820,
    "maxPayloadKg": 25390,
    "p2fTargetId": "b752f"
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
    },
    "compatibleEngines": [
      "std_boeing"
    ],
    "inProductionFrom": 2007,
    "inProductionTo": 2019,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 85139,
    "oewKg": 44676,
    "maxFuelKg": 23830,
    "maxPayloadKg": 23000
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
    },
    "compatibleEngines": [
      "cfm_leap1b",
      "cfm_leap1b_pip"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 88314,
    "oewKg": 47200,
    "maxFuelKg": 20730,
    "maxPayloadKg": 22900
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
    },
    "compatibleEngines": [
      "std_airbus"
    ],
    "inProductionFrom": 1994,
    "inProductionTo": 2021,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 93500,
    "oewKg": 48500,
    "maxFuelKg": 24050,
    "maxPayloadKg": 25300,
    "p2fTargetId": "a321f"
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
    },
    "compatibleEngines": [
      "cfm_leap1a",
      "pw1100g"
    ],
    "inProductionFrom": 2017,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 97000,
    "oewKg": 50100,
    "maxFuelKg": 26390,
    "maxPayloadKg": 25500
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
    },
    "compatibleEngines": [
      "cfm_leap1a",
      "pw1100g"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 97000,
    "oewKg": 50800,
    "maxFuelKg": 29500,
    "maxPayloadKg": 24800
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
    },
    "compatibleEngines": [
      "cfm_leap1b",
      "cfm_leap1b_pip"
    ],
    "inProductionFrom": 2026,
    "inProductionTo": null,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 89765,
    "oewKg": 48900,
    "maxFuelKg": 20730,
    "maxPayloadKg": 23700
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
    },
    "compatibleEngines": [
      "cfm_leap1a",
      "pw1100g"
    ],
    "inProductionFrom": 2024,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 101000,
    "oewKg": 52500,
    "maxFuelKg": 32500,
    "maxPayloadKg": 24500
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
    },
    "compatibleEngines": [
      "ge_genx"
    ],
    "inProductionFrom": 2011,
    "inProductionTo": null,
    "familyId": "b787",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 227930,
    "oewKg": 119950,
    "maxFuelKg": 101456,
    "maxPayloadKg": 41000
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
    },
    "compatibleEngines": [
      "rr_trent7000"
    ],
    "inProductionFrom": 2020,
    "inProductionTo": null,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 251000,
    "oewKg": 132000,
    "maxFuelKg": 111270,
    "maxPayloadKg": 44000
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
    },
    "compatibleEngines": [
      "wide_ab_std"
    ],
    "inProductionFrom": 1998,
    "inProductionTo": 2022,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 242000,
    "oewKg": 120600,
    "maxFuelKg": 111270,
    "maxPayloadKg": 49400,
    "p2fTargetId": "a332p2f"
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
    },
    "compatibleEngines": [
      "wide_bo_std"
    ],
    "inProductionFrom": 1988,
    "inProductionTo": 2014,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 186880,
    "oewKg": 90011,
    "maxFuelKg": 73350,
    "maxPayloadKg": 43799,
    "p2fTargetId": "b763bcf"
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
    },
    "compatibleEngines": [
      "wide_ab_std"
    ],
    "inProductionFrom": 1994,
    "inProductionTo": 2020,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 242000,
    "oewKg": 129400,
    "maxFuelKg": 77970,
    "maxPayloadKg": 45900,
    "p2fTargetId": "a333f"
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
    },
    "compatibleEngines": [
      "rr_trent7000"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 251000,
    "oewKg": 137000,
    "maxFuelKg": 111270,
    "maxPayloadKg": 44000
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
    },
    "compatibleEngines": [
      "ge_genx"
    ],
    "inProductionFrom": 2014,
    "inProductionTo": null,
    "familyId": "b787",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 254011,
    "oewKg": 128850,
    "maxFuelKg": 101456,
    "maxPayloadKg": 52700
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
    },
    "compatibleEngines": [
      "wide_bo_std"
    ],
    "inProductionFrom": 1997,
    "inProductionTo": 2013,
    "familyId": "b777_classic",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 297550,
    "oewKg": 138100,
    "maxFuelKg": 137460,
    "maxPayloadKg": 59400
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
    },
    "compatibleEngines": [
      "ge_ge9x"
    ],
    "inProductionFrom": 2006,
    "inProductionTo": 2021,
    "familyId": "b777_classic",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 347452,
    "oewKg": 145150,
    "maxFuelKg": 145538,
    "maxPayloadKg": 64000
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
    },
    "compatibleEngines": [
      "rr_trent_xwb"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "a350",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 280000,
    "oewKg": 142400,
    "maxFuelKg": 132000,
    "maxPayloadKg": 48000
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
    },
    "compatibleEngines": [
      "rr_trent_xwb"
    ],
    "inProductionFrom": 2015,
    "inProductionTo": null,
    "familyId": "a350",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 280000,
    "oewKg": 142400,
    "maxFuelKg": 112800,
    "maxPayloadKg": 53300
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
    },
    "compatibleEngines": [
      "ge_genx"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "b787",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 254011,
    "oewKg": 135500,
    "maxFuelKg": 101456,
    "maxPayloadKg": 57277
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
    },
    "compatibleEngines": [
      "rr_trent_xwb"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "a350",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 319000,
    "oewKg": 155000,
    "maxFuelKg": 127200,
    "maxPayloadKg": 67300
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
    },
    "compatibleEngines": [
      "ge_ge9x"
    ],
    "inProductionFrom": 2004,
    "inProductionTo": 2024,
    "familyId": "b777_classic",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 351534,
    "oewKg": 167829,
    "maxFuelKg": 145538,
    "maxPayloadKg": 69853,
    "p2fTargetId": "b773ersf"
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
    },
    "compatibleEngines": [
      "ge_ge9x"
    ],
    "inProductionFrom": 2026,
    "inProductionTo": null,
    "familyId": "b777x",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 351500,
    "oewKg": 174000,
    "maxFuelKg": 158000,
    "maxPayloadKg": 66000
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
    },
    "compatibleEngines": [
      "ge_ge9x"
    ],
    "inProductionFrom": 2026,
    "inProductionTo": null,
    "familyId": "b777x",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 351500,
    "oewKg": 181400,
    "maxFuelKg": 158000,
    "maxPayloadKg": 73000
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
    },
    "compatibleEngines": [
      "ge_genx"
    ],
    "inProductionFrom": 2012,
    "inProductionTo": 2023,
    "familyId": "b747",
    "ccqGroup": "B747",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 447696,
    "oewKg": 220128,
    "maxFuelKg": 193280,
    "maxPayloadKg": 76067,
    "doubleDeck": true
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
    },
    "compatibleEngines": [
      "wide_ab_std",
      "rr_trent7000"
    ],
    "inProductionFrom": 2007,
    "inProductionTo": 2021,
    "familyId": "a380",
    "ccqGroup": "A380",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 575000,
    "oewKg": 277000,
    "maxFuelKg": 256000,
    "maxPayloadKg": 84000,
    "doubleDeck": true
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 2022,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 78000,
    "oewKg": 41400,
    "maxFuelKg": 19159,
    "maxPayloadKg": 21000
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_eco",
      "cn_quiet"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 79016,
    "oewKg": 39800,
    "maxFuelKg": 20894,
    "maxPayloadKg": 23900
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 2020,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 93500,
    "oewKg": 46500,
    "maxFuelKg": 24050,
    "maxPayloadKg": 27900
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 2001,
    "inProductionTo": 2024,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 115680,
    "oewKg": 54000,
    "maxFuelKg": 34820,
    "maxPayloadKg": 32600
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 1995,
    "inProductionTo": null,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 186880,
    "oewKg": 86183,
    "maxFuelKg": 73350,
    "maxPayloadKg": 52500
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 2017,
    "inProductionTo": null,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 233000,
    "oewKg": 113000,
    "maxFuelKg": 77970,
    "maxPayloadKg": 61000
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 2010,
    "inProductionTo": 2020,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 233000,
    "oewKg": 109400,
    "maxFuelKg": 77970,
    "maxPayloadKg": 65000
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_hi",
      "cw_quiet"
    ],
    "inProductionFrom": 2009,
    "inProductionTo": null,
    "familyId": "b777_classic",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 347815,
    "oewKg": 144379,
    "maxFuelKg": 145538,
    "maxPayloadKg": 102000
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
    },
    "compatibleEngines": [
      "cw_hi",
      "cw_quiet"
    ],
    "inProductionFrom": 2026,
    "inProductionTo": null,
    "familyId": "a350",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 319000,
    "oewKg": 138000,
    "maxFuelKg": 127200,
    "maxPayloadKg": 111000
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
    },
    "compatibleEngines": [
      "cw_hi",
      "cw_quiet"
    ],
    "inProductionFrom": 2026,
    "inProductionTo": null,
    "familyId": "b777x",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 365142,
    "oewKg": 158000,
    "maxFuelKg": 155000,
    "maxPayloadKg": 118200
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 2011,
    "inProductionTo": 2023,
    "familyId": "b747",
    "ccqGroup": "B747",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 447696,
    "oewKg": 197131,
    "maxFuelKg": 181300,
    "maxPayloadKg": 137700
  },
  {
    "id": "bn2",
    "name": "Britten-Norman BN-2B Islander",
    "manufacturer": "Britten-Norman",
    "category": "regional",
    "maxSeats": 9,
    "cabinUnits": 9,
    "defaultLavs": 0,
    "rangeKm": 1400,
    "speedKmh": 274,
    "cruiseAltFt": 15000,
    "fuelBurnPerKm": 0.42,
    "climbFuelL": 45,
    "cargoTon": 0.1,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 550,
    "turnaroundMin": 15,
    "listPrice": 2200000,
    "monthlyLease": 9020,
    "wetLeaseWeekly": 3960,
    "maintPerFh": 397,
    "crewPerFh": 218,
    "crewCount": 2,
    "cabinLayout": {
      "ecoCols": [
        1,
        1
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
      "layoutLabel": "1-1"
    },
    "compatibleEngines": [
      "io540_piston"
    ],
    "inProductionFrom": 1967,
    "inProductionTo": null,
    "familyId": "bn2",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 2994,
    "oewKg": 1860,
    "maxFuelKg": 515,
    "maxPayloadKg": 900,
    "steepApproach": true
  },
  {
    "id": "c208b",
    "name": "Cessna 208B Grand Caravan",
    "manufacturer": "Cessna",
    "category": "regional",
    "maxSeats": 14,
    "cabinUnits": 14,
    "defaultLavs": 0,
    "rangeKm": 1982,
    "speedKmh": 344,
    "cruiseAltFt": 15000,
    "fuelBurnPerKm": 0.56,
    "climbFuelL": 60,
    "cargoTon": 0.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 600,
    "turnaroundMin": 16,
    "listPrice": 3100000,
    "monthlyLease": 12710,
    "wetLeaseWeekly": 5580,
    "maintPerFh": 402,
    "crewPerFh": 239,
    "crewCount": 2,
    "cabinLayout": {
      "ecoCols": [
        1,
        1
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
      "layoutLabel": "1-1"
    },
    "compatibleEngines": [
      "pt6a_27",
      "pt6a_67"
    ],
    "inProductionFrom": 1984,
    "inProductionTo": null,
    "familyId": "caravan",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_high",
    "engineCount": 1,
    "mtowKg": 3995,
    "oewKg": 2145,
    "maxFuelKg": 1010,
    "maxPayloadKg": 1480,
    "p2fTargetId": "c208f",
    "steepApproach": true
  },
  {
    "id": "dhc6",
    "name": "DHC-6-400 Twin Otter",
    "manufacturer": "De Havilland",
    "category": "regional",
    "maxSeats": 19,
    "cabinUnits": 19,
    "defaultLavs": 0,
    "rangeKm": 1480,
    "speedKmh": 338,
    "cruiseAltFt": 15000,
    "fuelBurnPerKm": 0.68,
    "climbFuelL": 72,
    "cargoTon": 0.3,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 550,
    "turnaroundMin": 18,
    "listPrice": 7500000,
    "monthlyLease": 30750,
    "wetLeaseWeekly": 13500,
    "maintPerFh": 412,
    "crewPerFh": 260,
    "crewCount": 2,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "pt6a_27",
      "pt6a_67"
    ],
    "inProductionFrom": 1966,
    "inProductionTo": null,
    "familyId": "twino",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 5670,
    "oewKg": 3121,
    "maxFuelKg": 1140,
    "maxPayloadKg": 2000,
    "p2fTargetId": "dhc6f",
    "steepApproach": true
  },
  {
    "id": "pc12",
    "name": "Pilatus PC-12 NGX",
    "manufacturer": "Pilatus",
    "category": "regional",
    "maxSeats": 9,
    "cabinUnits": 9,
    "defaultLavs": 0,
    "rangeKm": 3389,
    "speedKmh": 537,
    "cruiseAltFt": 30000,
    "fuelBurnPerKm": 0.58,
    "climbFuelL": 70,
    "cargoTon": 0.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 650,
    "turnaroundMin": 16,
    "listPrice": 5800000,
    "monthlyLease": 23780,
    "wetLeaseWeekly": 10440,
    "maintPerFh": 406,
    "crewPerFh": 218,
    "crewCount": 2,
    "cabinLayout": {
      "ecoCols": [
        1,
        1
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
      "layoutLabel": "1-1"
    },
    "compatibleEngines": [
      "pt6a_67"
    ],
    "inProductionFrom": 1994,
    "inProductionTo": null,
    "familyId": "pc12",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_low",
    "engineCount": 1,
    "mtowKg": 4740,
    "oewKg": 2810,
    "maxFuelKg": 1226,
    "maxPayloadKg": 1000,
    "steepApproach": true
  },
  {
    "id": "l410",
    "name": "Let L-410NG",
    "manufacturer": "Dornier",
    "category": "regional",
    "maxSeats": 19,
    "cabinUnits": 19,
    "defaultLavs": 0,
    "rangeKm": 2570,
    "speedKmh": 417,
    "cruiseAltFt": 15000,
    "fuelBurnPerKm": 0.78,
    "climbFuelL": 85,
    "cargoTon": 0.3,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 820,
    "turnaroundMin": 18,
    "listPrice": 6200000,
    "monthlyLease": 25420,
    "wetLeaseWeekly": 11160,
    "maintPerFh": 419,
    "crewPerFh": 260,
    "crewCount": 2,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "pt6a_27",
      "tpe331_14"
    ],
    "inProductionFrom": 1973,
    "inProductionTo": null,
    "familyId": "l410",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 7000,
    "oewKg": 4200,
    "maxFuelKg": 1800,
    "maxPayloadKg": 2150
  },
  {
    "id": "d228",
    "name": "Dornier 228NG",
    "manufacturer": "Dornier",
    "category": "regional",
    "maxSeats": 19,
    "cabinUnits": 19,
    "defaultLavs": 0,
    "rangeKm": 2360,
    "speedKmh": 413,
    "cruiseAltFt": 18000,
    "fuelBurnPerKm": 0.76,
    "climbFuelL": 82,
    "cargoTon": 0.3,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 790,
    "turnaroundMin": 18,
    "listPrice": 7200000,
    "monthlyLease": 29520,
    "wetLeaseWeekly": 12960,
    "maintPerFh": 417,
    "crewPerFh": 260,
    "crewCount": 2,
    "cabinLayout": {
      "ecoCols": [
        1,
        1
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
      "layoutLabel": "1-1"
    },
    "compatibleEngines": [
      "tpe331_14"
    ],
    "inProductionFrom": 1982,
    "inProductionTo": null,
    "familyId": "d228",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 6575,
    "oewKg": 3900,
    "maxFuelKg": 1880,
    "maxPayloadKg": 2200,
    "steepApproach": true
  },
  {
    "id": "c408",
    "name": "Cessna 408 SkyCourier",
    "manufacturer": "Cessna",
    "category": "regional",
    "maxSeats": 19,
    "cabinUnits": 19,
    "defaultLavs": 0,
    "rangeKm": 1668,
    "speedKmh": 389,
    "cruiseAltFt": 20000,
    "fuelBurnPerKm": 0.85,
    "climbFuelL": 95,
    "cargoTon": 0.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 950,
    "turnaroundMin": 20,
    "listPrice": 7900000,
    "monthlyLease": 32390,
    "wetLeaseWeekly": 14220,
    "maintPerFh": 188,
    "crewPerFh": 260,
    "crewCount": 2,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "pt6a_67"
    ],
    "inProductionFrom": 2022,
    "inProductionTo": null,
    "familyId": "c408",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 8618,
    "oewKg": 4950,
    "maxFuelKg": 2150,
    "maxPayloadKg": 2720,
    "p2fTargetId": "c408f"
  },
  {
    "id": "b1900d",
    "name": "Beechcraft 1900D",
    "manufacturer": "Beechcraft",
    "category": "regional",
    "maxSeats": 19,
    "cabinUnits": 19,
    "defaultLavs": 0,
    "rangeKm": 2306,
    "speedKmh": 518,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 0.88,
    "climbFuelL": 105,
    "cargoTon": 0.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1140,
    "turnaroundMin": 20,
    "listPrice": 8200000,
    "monthlyLease": 33620,
    "wetLeaseWeekly": 14760,
    "maintPerFh": 423,
    "crewPerFh": 260,
    "crewCount": 2,
    "cabinLayout": {
      "ecoCols": [
        1,
        1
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
      "layoutLabel": "1-1"
    },
    "compatibleEngines": [
      "pt6a_67"
    ],
    "inProductionFrom": 1991,
    "inProductionTo": 2002,
    "familyId": "b1900",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_low",
    "engineCount": 2,
    "mtowKg": 7764,
    "oewKg": 4732,
    "maxFuelKg": 2030,
    "maxPayloadKg": 1985
  },
  {
    "id": "j32",
    "name": "Jetstream 32",
    "manufacturer": "Jetstream",
    "category": "regional",
    "maxSeats": 19,
    "cabinUnits": 19,
    "defaultLavs": 0,
    "rangeKm": 1260,
    "speedKmh": 488,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 0.9,
    "climbFuelL": 110,
    "cargoTon": 0.3,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1150,
    "turnaroundMin": 20,
    "listPrice": 5500000,
    "monthlyLease": 22550,
    "wetLeaseWeekly": 9900,
    "maintPerFh": 421,
    "crewPerFh": 260,
    "crewCount": 2,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "tpe331_14"
    ],
    "inProductionFrom": 1988,
    "inProductionTo": 1993,
    "familyId": "jetstream",
    "ccqGroup": "Jetstream",
    "silhouetteType": "turboprop_low",
    "engineCount": 2,
    "mtowKg": 7350,
    "oewKg": 4610,
    "maxFuelKg": 1380,
    "maxPayloadKg": 1800
  },
  {
    "id": "j41",
    "name": "Jetstream 41",
    "manufacturer": "Jetstream",
    "category": "regional",
    "maxSeats": 29,
    "cabinUnits": 29,
    "defaultLavs": 1,
    "rangeKm": 1433,
    "speedKmh": 546,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.06,
    "climbFuelL": 140,
    "cargoTon": 0.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1300,
    "turnaroundMin": 22,
    "listPrice": 10500000,
    "monthlyLease": 43050,
    "wetLeaseWeekly": 18900,
    "maintPerFh": 440,
    "crewPerFh": 302,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "tpe331_14"
    ],
    "inProductionFrom": 1992,
    "inProductionTo": 1997,
    "familyId": "jetstream",
    "ccqGroup": "Jetstream",
    "silhouetteType": "turboprop_low",
    "engineCount": 2,
    "mtowKg": 10886,
    "oewKg": 6416,
    "maxFuelKg": 2700,
    "maxPayloadKg": 3100
  },
  {
    "id": "emb120",
    "name": "Embraer EMB-120ER Brasilia",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 30,
    "cabinUnits": 30,
    "defaultLavs": 1,
    "rangeKm": 1750,
    "speedKmh": 552,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.12,
    "climbFuelL": 145,
    "cargoTon": 0.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1420,
    "turnaroundMin": 22,
    "listPrice": 11000000,
    "monthlyLease": 45100,
    "wetLeaseWeekly": 19800,
    "maintPerFh": 447,
    "crewPerFh": 306,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "pw120_std"
    ],
    "inProductionFrom": 1985,
    "inProductionTo": 2001,
    "familyId": "emb120",
    "ccqGroup": "EMB-120",
    "silhouetteType": "turboprop_low",
    "engineCount": 2,
    "mtowKg": 11990,
    "oewKg": 7140,
    "maxFuelKg": 2670,
    "maxPayloadKg": 3320
  },
  {
    "id": "es30",
    "name": "Heart ES-30 Hybrid-Electric",
    "manufacturer": "Heart",
    "category": "regional",
    "maxSeats": 30,
    "cabinUnits": 30,
    "defaultLavs": 1,
    "rangeKm": 800,
    "speedKmh": 460,
    "cruiseAltFt": 20000,
    "fuelBurnPerKm": 0.72,
    "climbFuelL": 90,
    "cargoTon": 0.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1100,
    "turnaroundMin": 22,
    "listPrice": 22000000,
    "monthlyLease": 90200,
    "wetLeaseWeekly": 39600,
    "maintPerFh": 226,
    "crewPerFh": 306,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "es30_hyb",
      "es30_saf_gen"
    ],
    "inProductionFrom": 2028,
    "inProductionTo": null,
    "familyId": "es30",
    "ccqGroup": "Heart-ES",
    "silhouetteType": "turboprop_high",
    "engineCount": 4,
    "mtowKg": 15500,
    "oewKg": 10800,
    "maxFuelKg": 1600,
    "maxPayloadKg": 3200
  },
  {
    "id": "d328",
    "name": "Dornier 328-110",
    "manufacturer": "Dornier",
    "category": "regional",
    "maxSeats": 33,
    "cabinUnits": 33,
    "defaultLavs": 1,
    "rangeKm": 1850,
    "speedKmh": 620,
    "cruiseAltFt": 28000,
    "fuelBurnPerKm": 1.24,
    "climbFuelL": 170,
    "cargoTon": 0.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1088,
    "turnaroundMin": 22,
    "listPrice": 13000000,
    "monthlyLease": 53300,
    "wetLeaseWeekly": 23400,
    "maintPerFh": 458,
    "crewPerFh": 319,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "pw120_std"
    ],
    "inProductionFrom": 1993,
    "inProductionTo": 2000,
    "familyId": "d328",
    "ccqGroup": "Do-328",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 13990,
    "oewKg": 8920,
    "maxFuelKg": 3400,
    "maxPayloadKg": 3690,
    "steepApproach": true
  },
  {
    "id": "s340b",
    "name": "Saab 340B",
    "manufacturer": "Saab",
    "category": "regional",
    "maxSeats": 34,
    "cabinUnits": 34,
    "defaultLavs": 1,
    "rangeKm": 1732,
    "speedKmh": 523,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.18,
    "climbFuelL": 165,
    "cargoTon": 0.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1290,
    "turnaroundMin": 23,
    "listPrice": 12500000,
    "monthlyLease": 51250,
    "wetLeaseWeekly": 22500,
    "maintPerFh": 453,
    "crewPerFh": 323,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "ct7_9b"
    ],
    "inProductionFrom": 1989,
    "inProductionTo": 1999,
    "familyId": "saab",
    "ccqGroup": "Saab-340/2000",
    "silhouetteType": "turboprop_low",
    "engineCount": 2,
    "mtowKg": 13155,
    "oewKg": 8140,
    "maxFuelKg": 2580,
    "maxPayloadKg": 3700,
    "p2fTargetId": "s340f"
  },
  {
    "id": "dh8_100",
    "name": "Dash 8-100",
    "manufacturer": "De Havilland",
    "category": "regional",
    "maxSeats": 37,
    "cabinUnits": 37,
    "defaultLavs": 1,
    "rangeKm": 1889,
    "speedKmh": 500,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.26,
    "climbFuelL": 175,
    "cargoTon": 0.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 980,
    "turnaroundMin": 22,
    "listPrice": 14000000,
    "monthlyLease": 57400,
    "wetLeaseWeekly": 25200,
    "maintPerFh": 472,
    "crewPerFh": 335,
    "crewCount": 3,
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
    },
    "compatibleEngines": [
      "pw120_std"
    ],
    "inProductionFrom": 1984,
    "inProductionTo": 2005,
    "familyId": "dash8",
    "ccqGroup": "Dash8",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 16470,
    "oewKg": 10250,
    "maxFuelKg": 2540,
    "maxPayloadKg": 3400,
    "steepApproach": true
  },
  {
    "id": "dh8_q200",
    "name": "Dash 8-Q200",
    "manufacturer": "De Havilland",
    "category": "regional",
    "maxSeats": 37,
    "cabinUnits": 37,
    "defaultLavs": 1,
    "rangeKm": 1713,
    "speedKmh": 537,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.28,
    "climbFuelL": 180,
    "cargoTon": 0.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 980,
    "turnaroundMin": 22,
    "listPrice": 15500000,
    "monthlyLease": 63550,
    "wetLeaseWeekly": 27900,
    "maintPerFh": 232,
    "crewPerFh": 335,
    "crewCount": 3,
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
    },
    "compatibleEngines": [
      "pw120_std"
    ],
    "inProductionFrom": 1995,
    "inProductionTo": 2009,
    "familyId": "dash8",
    "ccqGroup": "Dash8",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 16470,
    "oewKg": 10478,
    "maxFuelKg": 2540,
    "maxPayloadKg": 4100,
    "steepApproach": true
  },
  {
    "id": "atr42_5",
    "name": "ATR 42-500",
    "manufacturer": "ATR",
    "category": "regional",
    "maxSeats": 48,
    "cabinUnits": 48,
    "defaultLavs": 1,
    "rangeKm": 1555,
    "speedKmh": 556,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.48,
    "climbFuelL": 220,
    "cargoTon": 0.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1165,
    "turnaroundMin": 25,
    "listPrice": 19500000,
    "monthlyLease": 79950,
    "wetLeaseWeekly": 35100,
    "maintPerFh": 243,
    "crewPerFh": 382,
    "crewCount": 3,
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
    },
    "compatibleEngines": [
      "pw127m"
    ],
    "inProductionFrom": 1995,
    "inProductionTo": 2010,
    "familyId": "atr_42_72",
    "ccqGroup": "ATR-42/72",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 18600,
    "oewKg": 11550,
    "maxFuelKg": 4500,
    "maxPayloadKg": 5300,
    "p2fTargetId": "atr42f"
  },
  {
    "id": "atr42_6",
    "name": "ATR 42-600",
    "manufacturer": "ATR",
    "category": "regional",
    "maxSeats": 48,
    "cabinUnits": 48,
    "defaultLavs": 1,
    "rangeKm": 1345,
    "speedKmh": 556,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.42,
    "climbFuelL": 210,
    "cargoTon": 0.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1165,
    "turnaroundMin": 25,
    "listPrice": 21000000,
    "monthlyLease": 86100,
    "wetLeaseWeekly": 37800,
    "maintPerFh": 243,
    "crewPerFh": 382,
    "crewCount": 3,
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
    },
    "compatibleEngines": [
      "pw127m",
      "pw127xt",
      "pw127_quiet"
    ],
    "inProductionFrom": 2012,
    "inProductionTo": null,
    "familyId": "atr_42_72",
    "ccqGroup": "ATR-42/72",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 18600,
    "oewKg": 11700,
    "maxFuelKg": 4500,
    "maxPayloadKg": 5250
  },
  {
    "id": "atr42_6s",
    "name": "ATR 42-600S (STOL)",
    "manufacturer": "ATR",
    "category": "regional",
    "maxSeats": 48,
    "cabinUnits": 48,
    "defaultLavs": 1,
    "rangeKm": 1300,
    "speedKmh": 550,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.46,
    "climbFuelL": 215,
    "cargoTon": 0.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 800,
    "turnaroundMin": 24,
    "listPrice": 23000000,
    "monthlyLease": 94300,
    "wetLeaseWeekly": 41400,
    "maintPerFh": 243,
    "crewPerFh": 382,
    "crewCount": 3,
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
    },
    "compatibleEngines": [
      "pw127xt",
      "pw127_quiet"
    ],
    "inProductionFrom": 2025,
    "inProductionTo": null,
    "familyId": "atr_42_72",
    "ccqGroup": "ATR-42/72",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 18600,
    "oewKg": 11850,
    "maxFuelKg": 4500,
    "maxPayloadKg": 5100,
    "steepApproach": true
  },
  {
    "id": "f50",
    "name": "Fokker 50",
    "manufacturer": "Fokker",
    "category": "regional",
    "maxSeats": 50,
    "cabinUnits": 50,
    "defaultLavs": 1,
    "rangeKm": 2055,
    "speedKmh": 530,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.56,
    "climbFuelL": 235,
    "cargoTon": 0.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1350,
    "turnaroundMin": 25,
    "listPrice": 16000000,
    "monthlyLease": 65600,
    "wetLeaseWeekly": 28800,
    "maintPerFh": 496,
    "crewPerFh": 390,
    "crewCount": 3,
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
    },
    "compatibleEngines": [
      "pw120_std"
    ],
    "inProductionFrom": 1987,
    "inProductionTo": 1997,
    "familyId": "fokker50",
    "ccqGroup": "Fokker-50",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 20820,
    "oewKg": 12520,
    "maxFuelKg": 4120,
    "maxPayloadKg": 6080
  },
  {
    "id": "s2000",
    "name": "Saab 2000",
    "manufacturer": "Saab",
    "category": "regional",
    "maxSeats": 50,
    "cabinUnits": 50,
    "defaultLavs": 1,
    "rangeKm": 2868,
    "speedKmh": 665,
    "cruiseAltFt": 31000,
    "fuelBurnPerKm": 1.62,
    "climbFuelL": 240,
    "cargoTon": 0.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1290,
    "turnaroundMin": 25,
    "listPrice": 19000000,
    "monthlyLease": 77900,
    "wetLeaseWeekly": 34200,
    "maintPerFh": 507,
    "crewPerFh": 390,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "ae2100_std"
    ],
    "inProductionFrom": 1994,
    "inProductionTo": 1999,
    "familyId": "saab",
    "ccqGroup": "Saab-340/2000",
    "silhouetteType": "turboprop_low",
    "engineCount": 2,
    "mtowKg": 22800,
    "oewKg": 13800,
    "maxFuelKg": 4250,
    "maxPayloadKg": 5900,
    "steepApproach": true
  },
  {
    "id": "dh8_q300",
    "name": "Dash 8-Q300",
    "manufacturer": "De Havilland",
    "category": "regional",
    "maxSeats": 50,
    "cabinUnits": 50,
    "defaultLavs": 1,
    "rangeKm": 1558,
    "speedKmh": 528,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.52,
    "climbFuelL": 230,
    "cargoTon": 0.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1178,
    "turnaroundMin": 25,
    "listPrice": 18500000,
    "monthlyLease": 75850,
    "wetLeaseWeekly": 33300,
    "maintPerFh": 488,
    "crewPerFh": 390,
    "crewCount": 3,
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
    },
    "compatibleEngines": [
      "pw120_std"
    ],
    "inProductionFrom": 1989,
    "inProductionTo": 2009,
    "familyId": "dash8",
    "ccqGroup": "Dash8",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 19504,
    "oewKg": 11793,
    "maxFuelKg": 2540,
    "maxPayloadKg": 6100,
    "steepApproach": true
  },
  {
    "id": "at72_5",
    "name": "ATR 72-500",
    "manufacturer": "ATR",
    "category": "regional",
    "maxSeats": 70,
    "cabinUnits": 70,
    "defaultLavs": 2,
    "rangeKm": 1528,
    "speedKmh": 510,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.94,
    "climbFuelL": 325,
    "cargoTon": 1.1,
    "pilotsPerSet": 2,
    "cabinPerSet": 2,
    "minRunwayM": 1220,
    "turnaroundMin": 28,
    "listPrice": 23000000,
    "monthlyLease": 94300,
    "wetLeaseWeekly": 41400,
    "maintPerFh": 265,
    "crewPerFh": 474,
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
    },
    "compatibleEngines": [
      "pw127m"
    ],
    "inProductionFrom": 1997,
    "inProductionTo": 2012,
    "familyId": "atr_42_72",
    "ccqGroup": "ATR-42/72",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 22500,
    "oewKg": 12950,
    "maxFuelKg": 5000,
    "maxPayloadKg": 7400
  },
  {
    "id": "dh8_q400",
    "name": "Dash 8-Q400",
    "manufacturer": "De Havilland",
    "category": "regional",
    "maxSeats": 78,
    "cabinUnits": 78,
    "defaultLavs": 2,
    "rangeKm": 2040,
    "speedKmh": 667,
    "cruiseAltFt": 27000,
    "fuelBurnPerKm": 2.08,
    "climbFuelL": 355,
    "cargoTon": 1.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 2,
    "minRunwayM": 1402,
    "turnaroundMin": 29,
    "listPrice": 31000000,
    "monthlyLease": 127100,
    "wetLeaseWeekly": 55800,
    "maintPerFh": 304,
    "crewPerFh": 508,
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
    },
    "compatibleEngines": [
      "pw150a_q400"
    ],
    "inProductionFrom": 2000,
    "inProductionTo": 2018,
    "familyId": "dash8",
    "ccqGroup": "Dash8",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 29574,
    "oewKg": 17819,
    "maxFuelKg": 5318,
    "maxPayloadKg": 8670,
    "p2fTargetId": "q400pf"
  },
  {
    "id": "dh8_q400ng",
    "name": "Dash 8-Q400 NextGen",
    "manufacturer": "De Havilland",
    "category": "regional",
    "maxSeats": 86,
    "cabinUnits": 86,
    "defaultLavs": 2,
    "rangeKm": 2040,
    "speedKmh": 667,
    "cruiseAltFt": 27000,
    "fuelBurnPerKm": 2.02,
    "climbFuelL": 345,
    "cargoTon": 1.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1425,
    "turnaroundMin": 29,
    "listPrice": 33500000,
    "monthlyLease": 137350,
    "wetLeaseWeekly": 60300,
    "maintPerFh": 309,
    "crewPerFh": 541,
    "crewCount": 5,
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
    },
    "compatibleEngines": [
      "pw150a_q400"
    ],
    "inProductionFrom": 2014,
    "inProductionTo": null,
    "familyId": "dash8",
    "ccqGroup": "Dash8",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 30481,
    "oewKg": 17960,
    "maxFuelKg": 5318,
    "maxPayloadKg": 8980
  },
  {
    "id": "d328jet",
    "name": "Fairchild Dornier 328JET",
    "manufacturer": "Dornier",
    "category": "regional",
    "maxSeats": 32,
    "cabinUnits": 32,
    "defaultLavs": 1,
    "rangeKm": 2740,
    "speedKmh": 756,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 1.72,
    "climbFuelL": 310,
    "cargoTon": 0.7,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1367,
    "turnaroundMin": 26,
    "listPrice": 20000000,
    "monthlyLease": 82000,
    "wetLeaseWeekly": 36000,
    "maintPerFh": 227,
    "crewPerFh": 314,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "reg_std"
    ],
    "inProductionFrom": 1999,
    "inProductionTo": 2002,
    "familyId": "d328",
    "ccqGroup": "Do-328",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 15660,
    "oewKg": 9420,
    "maxFuelKg": 3590,
    "maxPayloadKg": 3600
  },
  {
    "id": "erj135",
    "name": "Embraer ERJ-135LR",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 37,
    "cabinUnits": 37,
    "defaultLavs": 1,
    "rangeKm": 3241,
    "speedKmh": 833,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 1.78,
    "climbFuelL": 340,
    "cargoTon": 0.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1760,
    "turnaroundMin": 26,
    "listPrice": 22000000,
    "monthlyLease": 90200,
    "wetLeaseWeekly": 39600,
    "maintPerFh": 251,
    "crewPerFh": 335,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "ae3007_std"
    ],
    "inProductionFrom": 1999,
    "inProductionTo": 2004,
    "familyId": "erj",
    "ccqGroup": "ERJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 20000,
    "oewKg": 11500,
    "maxFuelKg": 5187,
    "maxPayloadKg": 4499
  },
  {
    "id": "erj140",
    "name": "Embraer ERJ-140LR",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 44,
    "cabinUnits": 44,
    "defaultLavs": 1,
    "rangeKm": 3058,
    "speedKmh": 833,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 1.84,
    "climbFuelL": 350,
    "cargoTon": 0.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1850,
    "turnaroundMin": 27,
    "listPrice": 24000000,
    "monthlyLease": 98400,
    "wetLeaseWeekly": 43200,
    "maintPerFh": 257,
    "crewPerFh": 365,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "ae3007_std"
    ],
    "inProductionFrom": 2001,
    "inProductionTo": 2005,
    "familyId": "erj",
    "ccqGroup": "ERJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 21100,
    "oewKg": 11700,
    "maxFuelKg": 5187,
    "maxPayloadKg": 5292
  },
  {
    "id": "erj145",
    "name": "Embraer ERJ-145LR",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 50,
    "cabinUnits": 50,
    "defaultLavs": 1,
    "rangeKm": 2873,
    "speedKmh": 833,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 1.92,
    "climbFuelL": 365,
    "cargoTon": 1,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 2270,
    "turnaroundMin": 28,
    "listPrice": 27000000,
    "monthlyLease": 110700,
    "wetLeaseWeekly": 48600,
    "maintPerFh": 262,
    "crewPerFh": 390,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "ae3007_std"
    ],
    "inProductionFrom": 1996,
    "inProductionTo": 2020,
    "familyId": "erj",
    "ccqGroup": "ERJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 22000,
    "oewKg": 12114,
    "maxFuelKg": 5187,
    "maxPayloadKg": 5786
  },
  {
    "id": "erj145xr",
    "name": "Embraer ERJ-145XR",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 50,
    "cabinUnits": 50,
    "defaultLavs": 1,
    "rangeKm": 3704,
    "speedKmh": 851,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 1.96,
    "climbFuelL": 375,
    "cargoTon": 1,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 2070,
    "turnaroundMin": 28,
    "listPrice": 29000000,
    "monthlyLease": 118900,
    "wetLeaseWeekly": 52200,
    "maintPerFh": 274,
    "crewPerFh": 390,
    "crewCount": 3,
    "cabinLayout": {
      "ecoCols": [
        1,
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
      "layoutLabel": "1-2"
    },
    "compatibleEngines": [
      "ae3007_std"
    ],
    "inProductionFrom": 2002,
    "inProductionTo": 2011,
    "familyId": "erj",
    "ccqGroup": "ERJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 24100,
    "oewKg": 12591,
    "maxFuelKg": 5973,
    "maxPayloadKg": 5909
  },
  {
    "id": "crj100",
    "name": "Bombardier CRJ-100ER",
    "manufacturer": "Bombardier",
    "category": "regional",
    "maxSeats": 50,
    "cabinUnits": 50,
    "defaultLavs": 1,
    "rangeKm": 3000,
    "speedKmh": 786,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 1.98,
    "climbFuelL": 370,
    "cargoTon": 1,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1770,
    "turnaroundMin": 28,
    "listPrice": 25000000,
    "monthlyLease": 102500,
    "wetLeaseWeekly": 45000,
    "maintPerFh": 509,
    "crewPerFh": 390,
    "crewCount": 3,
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
    },
    "compatibleEngines": [
      "reg_std"
    ],
    "inProductionFrom": 1992,
    "inProductionTo": 2000,
    "familyId": "crj",
    "ccqGroup": "CRJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 23133,
    "oewKg": 13653,
    "maxFuelKg": 5300,
    "maxPayloadKg": 6124
  },
  {
    "id": "crj200",
    "name": "Bombardier CRJ-200LR",
    "manufacturer": "Bombardier",
    "category": "regional",
    "maxSeats": 50,
    "cabinUnits": 50,
    "defaultLavs": 1,
    "rangeKm": 3148,
    "speedKmh": 786,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 1.95,
    "climbFuelL": 368,
    "cargoTon": 1,
    "pilotsPerSet": 2,
    "cabinPerSet": 1,
    "minRunwayM": 1920,
    "turnaroundMin": 28,
    "listPrice": 28000000,
    "monthlyLease": 114800,
    "wetLeaseWeekly": 50400,
    "maintPerFh": 274,
    "crewPerFh": 390,
    "crewCount": 3,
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
    },
    "compatibleEngines": [
      "reg_std",
      "cf34_eco"
    ],
    "inProductionFrom": 1996,
    "inProductionTo": 2006,
    "familyId": "crj",
    "ccqGroup": "CRJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 24040,
    "oewKg": 13835,
    "maxFuelKg": 6489,
    "maxPayloadKg": 6124,
    "p2fTargetId": "crj200sf"
  },
  {
    "id": "crj700",
    "name": "Bombardier CRJ-700",
    "manufacturer": "Bombardier",
    "category": "regional",
    "maxSeats": 70,
    "cabinUnits": 70,
    "defaultLavs": 2,
    "rangeKm": 2553,
    "speedKmh": 829,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.18,
    "climbFuelL": 430,
    "cargoTon": 1.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 2,
    "minRunwayM": 1676,
    "turnaroundMin": 29,
    "listPrice": 39000000,
    "monthlyLease": 159900,
    "wetLeaseWeekly": 70200,
    "maintPerFh": 329,
    "crewPerFh": 474,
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
    },
    "compatibleEngines": [
      "reg_std",
      "cf34_eco"
    ],
    "inProductionFrom": 2001,
    "inProductionTo": 2020,
    "familyId": "crj",
    "ccqGroup": "CRJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 34019,
    "oewKg": 20069,
    "maxFuelKg": 8888,
    "maxPayloadKg": 8190
  },
  {
    "id": "crj1000",
    "name": "Bombardier CRJ-1000",
    "manufacturer": "Bombardier",
    "category": "regional",
    "maxSeats": 100,
    "cabinUnits": 100,
    "defaultLavs": 2,
    "rangeKm": 3004,
    "speedKmh": 829,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.48,
    "climbFuelL": 505,
    "cargoTon": 2,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 2030,
    "turnaroundMin": 32,
    "listPrice": 51000000,
    "monthlyLease": 209100,
    "wetLeaseWeekly": 91800,
    "maintPerFh": 371,
    "crewPerFh": 600,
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
    },
    "compatibleEngines": [
      "reg_std",
      "cf34_eco"
    ],
    "inProductionFrom": 2010,
    "inProductionTo": 2020,
    "familyId": "crj",
    "ccqGroup": "CRJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 41640,
    "oewKg": 23188,
    "maxFuelKg": 8822,
    "maxPayloadKg": 11966
  },
  {
    "id": "e170",
    "name": "Embraer E170",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 78,
    "cabinUnits": 78,
    "defaultLavs": 2,
    "rangeKm": 3982,
    "speedKmh": 829,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.28,
    "climbFuelL": 455,
    "cargoTon": 1.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 2,
    "minRunwayM": 1644,
    "turnaroundMin": 30,
    "listPrice": 44000000,
    "monthlyLease": 180400,
    "wetLeaseWeekly": 79200,
    "maintPerFh": 356,
    "crewPerFh": 508,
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
    },
    "compatibleEngines": [
      "cf34_8_10"
    ],
    "inProductionFrom": 2004,
    "inProductionTo": 2018,
    "familyId": "ejet",
    "ccqGroup": "E-Jet/E2",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 38790,
    "oewKg": 21141,
    "maxFuelKg": 9335,
    "maxPayloadKg": 9760,
    "steepApproach": true
  },
  {
    "id": "e175",
    "name": "Embraer E175",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 88,
    "cabinUnits": 88,
    "defaultLavs": 2,
    "rangeKm": 4074,
    "speedKmh": 829,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.34,
    "climbFuelL": 465,
    "cargoTon": 1.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1724,
    "turnaroundMin": 31,
    "listPrice": 48000000,
    "monthlyLease": 196800,
    "wetLeaseWeekly": 86400,
    "maintPerFh": 364,
    "crewPerFh": 550,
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
    },
    "compatibleEngines": [
      "cf34_8_10",
      "cf34_eco"
    ],
    "inProductionFrom": 2005,
    "inProductionTo": null,
    "familyId": "ejet",
    "ccqGroup": "E-Jet/E2",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 40370,
    "oewKg": 21890,
    "maxFuelKg": 9335,
    "maxPayloadKg": 10080
  },
  {
    "id": "e175e2",
    "name": "Embraer E175-E2",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 90,
    "cabinUnits": 90,
    "defaultLavs": 2,
    "rangeKm": 3735,
    "speedKmh": 820,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.15,
    "climbFuelL": 440,
    "cargoTon": 1.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1700,
    "turnaroundMin": 31,
    "listPrice": 52000000,
    "monthlyLease": 213200,
    "wetLeaseWeekly": 93600,
    "maintPerFh": 389,
    "crewPerFh": 558,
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
    },
    "compatibleEngines": [
      "pw1500g"
    ],
    "inProductionFrom": 2027,
    "inProductionTo": null,
    "familyId": "ejet_e2",
    "ccqGroup": "E-Jet/E2",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 44800,
    "oewKg": 25000,
    "maxFuelKg": 10200,
    "maxPayloadKg": 10600
  },
  {
    "id": "e190",
    "name": "Embraer E190",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 114,
    "cabinUnits": 114,
    "defaultLavs": 3,
    "rangeKm": 4537,
    "speedKmh": 829,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.74,
    "climbFuelL": 560,
    "cargoTon": 2.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 2056,
    "turnaroundMin": 34,
    "listPrice": 54000000,
    "monthlyLease": 221400,
    "wetLeaseWeekly": 97200,
    "maintPerFh": 428,
    "crewPerFh": 659,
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
    },
    "compatibleEngines": [
      "cf34_8_10",
      "cf34_eco"
    ],
    "inProductionFrom": 2005,
    "inProductionTo": 2021,
    "familyId": "ejet",
    "ccqGroup": "E-Jet/E2",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 51800,
    "oewKg": 27837,
    "maxFuelKg": 12971,
    "maxPayloadKg": 13063,
    "p2fTargetId": "e190f",
    "steepApproach": true
  },
  {
    "id": "e195",
    "name": "Embraer E195",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 124,
    "cabinUnits": 124,
    "defaultLavs": 3,
    "rangeKm": 4260,
    "speedKmh": 829,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.86,
    "climbFuelL": 585,
    "cargoTon": 2.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 2179,
    "turnaroundMin": 35,
    "listPrice": 58000000,
    "monthlyLease": 237800,
    "wetLeaseWeekly": 104400,
    "maintPerFh": 431,
    "crewPerFh": 701,
    "crewCount": 6,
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
    },
    "compatibleEngines": [
      "cf34_8_10",
      "cf34_eco"
    ],
    "inProductionFrom": 2006,
    "inProductionTo": 2021,
    "familyId": "ejet",
    "ccqGroup": "E-Jet/E2",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 52290,
    "oewKg": 28667,
    "maxFuelKg": 12971,
    "maxPayloadKg": 13653,
    "p2fTargetId": "e195f"
  },
  {
    "id": "e190e2",
    "name": "Embraer E190-E2",
    "manufacturer": "Embraer",
    "category": "regional",
    "maxSeats": 114,
    "cabinUnits": 114,
    "defaultLavs": 3,
    "rangeKm": 5278,
    "speedKmh": 820,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.42,
    "climbFuelL": 515,
    "cargoTon": 2.3,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1650,
    "turnaroundMin": 33,
    "listPrice": 62000000,
    "monthlyLease": 254200,
    "wetLeaseWeekly": 111600,
    "maintPerFh": 453,
    "crewPerFh": 659,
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
    },
    "compatibleEngines": [
      "pw1500g"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "ejet_e2",
    "ccqGroup": "E-Jet/E2",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 56400,
    "oewKg": 33000,
    "maxFuelKg": 13690,
    "maxPayloadKg": 13500,
    "steepApproach": true
  },
  {
    "id": "f70",
    "name": "Fokker 70",
    "manufacturer": "Fokker",
    "category": "regional",
    "maxSeats": 80,
    "cabinUnits": 80,
    "defaultLavs": 2,
    "rangeKm": 3410,
    "speedKmh": 845,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 2.52,
    "climbFuelL": 520,
    "cargoTon": 1.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 2,
    "minRunwayM": 1500,
    "turnaroundMin": 30,
    "listPrice": 26000000,
    "monthlyLease": 106600,
    "wetLeaseWeekly": 46800,
    "maintPerFh": 602,
    "crewPerFh": 516,
    "crewCount": 4,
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
    },
    "compatibleEngines": [
      "tay_650"
    ],
    "inProductionFrom": 1994,
    "inProductionTo": 1997,
    "familyId": "fokker100",
    "ccqGroup": "Fokker-70/100",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 39915,
    "oewKg": 22673,
    "maxFuelKg": 10680,
    "maxPayloadKg": 10820
  },
  {
    "id": "f100",
    "name": "Fokker 100",
    "manufacturer": "Fokker",
    "category": "regional",
    "maxSeats": 107,
    "cabinUnits": 107,
    "defaultLavs": 3,
    "rangeKm": 3170,
    "speedKmh": 845,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 2.86,
    "climbFuelL": 595,
    "cargoTon": 1.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1620,
    "turnaroundMin": 32,
    "listPrice": 31000000,
    "monthlyLease": 127100,
    "wetLeaseWeekly": 55800,
    "maintPerFh": 635,
    "crewPerFh": 629,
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
    },
    "compatibleEngines": [
      "tay_650"
    ],
    "inProductionFrom": 1988,
    "inProductionTo": 1997,
    "familyId": "fokker100",
    "ccqGroup": "Fokker-70/100",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 45810,
    "oewKg": 24593,
    "maxFuelKg": 10680,
    "maxPayloadKg": 11993
  },
  {
    "id": "bae146_2",
    "name": "BAe 146-200",
    "manufacturer": "BAe",
    "category": "regional",
    "maxSeats": 94,
    "cabinUnits": 94,
    "defaultLavs": 2,
    "rangeKm": 2909,
    "speedKmh": 750,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 3.05,
    "climbFuelL": 620,
    "cargoTon": 1.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1190,
    "turnaroundMin": 30,
    "listPrice": 24000000,
    "monthlyLease": 98400,
    "wetLeaseWeekly": 43200,
    "maintPerFh": 614,
    "crewPerFh": 575,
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
    },
    "compatibleEngines": [
      "lf507_steep"
    ],
    "inProductionFrom": 1983,
    "inProductionTo": 1993,
    "familyId": "bae146",
    "ccqGroup": "BAe146/RJ",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 42184,
    "oewKg": 23288,
    "maxFuelKg": 9360,
    "maxPayloadKg": 10200,
    "steepApproach": true
  },
  {
    "id": "rj85",
    "name": "Avro RJ85",
    "manufacturer": "BAe",
    "category": "regional",
    "maxSeats": 99,
    "cabinUnits": 99,
    "defaultLavs": 2,
    "rangeKm": 2960,
    "speedKmh": 761,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 2.95,
    "climbFuelL": 600,
    "cargoTon": 1.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1190,
    "turnaroundMin": 30,
    "listPrice": 29000000,
    "monthlyLease": 118900,
    "wetLeaseWeekly": 52200,
    "maintPerFh": 614,
    "crewPerFh": 596,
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
    },
    "compatibleEngines": [
      "lf507_steep"
    ],
    "inProductionFrom": 1993,
    "inProductionTo": 2003,
    "familyId": "bae146",
    "ccqGroup": "BAe146/RJ",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 42184,
    "oewKg": 24100,
    "maxFuelKg": 9360,
    "maxPayloadKg": 10500,
    "steepApproach": true
  },
  {
    "id": "rj100",
    "name": "Avro RJ100",
    "manufacturer": "BAe",
    "category": "regional",
    "maxSeats": 112,
    "cabinUnits": 112,
    "defaultLavs": 3,
    "rangeKm": 2760,
    "speedKmh": 761,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 3.12,
    "climbFuelL": 640,
    "cargoTon": 2.1,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1280,
    "turnaroundMin": 32,
    "listPrice": 32000000,
    "monthlyLease": 131200,
    "wetLeaseWeekly": 57600,
    "maintPerFh": 636,
    "crewPerFh": 650,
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
    },
    "compatibleEngines": [
      "lf507_steep"
    ],
    "inProductionFrom": 1993,
    "inProductionTo": 2003,
    "familyId": "bae146",
    "ccqGroup": "BAe146/RJ",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 46039,
    "oewKg": 25600,
    "maxFuelKg": 9360,
    "maxPayloadKg": 11800,
    "steepApproach": true
  },
  {
    "id": "c909",
    "name": "COMAC C909 (ARJ21)",
    "manufacturer": "COMAC",
    "category": "regional",
    "maxSeats": 90,
    "cabinUnits": 90,
    "defaultLavs": 2,
    "rangeKm": 3700,
    "speedKmh": 828,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 2.66,
    "climbFuelL": 540,
    "cargoTon": 1.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1750,
    "turnaroundMin": 32,
    "listPrice": 38000000,
    "monthlyLease": 155800,
    "wetLeaseWeekly": 68400,
    "maintPerFh": 382,
    "crewPerFh": 558,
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
    },
    "compatibleEngines": [
      "cf34_8_10"
    ],
    "inProductionFrom": 2016,
    "inProductionTo": null,
    "familyId": "c909",
    "ccqGroup": "C909",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 43500,
    "oewKg": 24955,
    "maxFuelKg": 10386,
    "maxPayloadKg": 8935,
    "p2fTargetId": "c909f"
  },
  {
    "id": "ssj100",
    "name": "Sukhoi Superjet 100-95LR",
    "manufacturer": "Sukhoi",
    "category": "regional",
    "maxSeats": 98,
    "cabinUnits": 98,
    "defaultLavs": 2,
    "rangeKm": 4578,
    "speedKmh": 841,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.68,
    "climbFuelL": 555,
    "cargoTon": 2,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 2052,
    "turnaroundMin": 32,
    "listPrice": 35000000,
    "monthlyLease": 143500,
    "wetLeaseWeekly": 63000,
    "maintPerFh": 415,
    "crewPerFh": 592,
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
    },
    "compatibleEngines": [
      "sam146_std"
    ],
    "inProductionFrom": 2011,
    "inProductionTo": 2023,
    "familyId": "ssj100",
    "ccqGroup": "SSJ-100",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 49450,
    "oewKg": 24250,
    "maxFuelKg": 12600,
    "maxPayloadKg": 12245
  },
  {
    "id": "a318",
    "name": "Airbus A318-100 (Steep Appr.)",
    "manufacturer": "Airbus",
    "category": "regional",
    "maxSeats": 117,
    "cabinUnits": 117,
    "defaultLavs": 3,
    "rangeKm": 5750,
    "speedKmh": 828,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.94,
    "climbFuelL": 710,
    "cargoTon": 2.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1360,
    "turnaroundMin": 33,
    "listPrice": 66000000,
    "monthlyLease": 270600,
    "wetLeaseWeekly": 118800,
    "maintPerFh": 518,
    "crewPerFh": 671,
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
    },
    "compatibleEngines": [
      "std_airbus"
    ],
    "inProductionFrom": 2003,
    "inProductionTo": 2013,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 68000,
    "oewKg": 39500,
    "maxFuelKg": 19159,
    "maxPayloadKg": 15000,
    "steepApproach": true
  },
  {
    "id": "dc9_30",
    "name": "McDonnell Douglas DC-9-30",
    "manufacturer": "McDonnell Douglas",
    "category": "narrow",
    "maxSeats": 115,
    "cabinUnits": 115,
    "defaultLavs": 2,
    "rangeKm": 3030,
    "speedKmh": 898,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 4.35,
    "climbFuelL": 980,
    "cargoTon": 2.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1950,
    "turnaroundMin": 35,
    "listPrice": 32000000,
    "monthlyLease": 131200,
    "wetLeaseWeekly": 57600,
    "maintPerFh": 652,
    "crewPerFh": 663,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1967,
    "inProductionTo": 1982,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 49000,
    "oewKg": 25940,
    "maxFuelKg": 11100,
    "maxPayloadKg": 13700,
    "p2fTargetId": "dc9_30f"
  },
  {
    "id": "dc9_50",
    "name": "McDonnell Douglas DC-9-50",
    "manufacturer": "McDonnell Douglas",
    "category": "narrow",
    "maxSeats": 135,
    "cabinUnits": 135,
    "defaultLavs": 3,
    "rangeKm": 3030,
    "speedKmh": 898,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 4.62,
    "climbFuelL": 1040,
    "cargoTon": 2.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 2100,
    "turnaroundMin": 36,
    "listPrice": 36000000,
    "monthlyLease": 147600,
    "wetLeaseWeekly": 64800,
    "maintPerFh": 685,
    "crewPerFh": 747,
    "crewCount": 6,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1975,
    "inProductionTo": 1981,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 54900,
    "oewKg": 29336,
    "maxFuelKg": 11100,
    "maxPayloadKg": 14800
  },
  {
    "id": "b717",
    "name": "Boeing 717-200",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 117,
    "cabinUnits": 117,
    "defaultLavs": 2,
    "rangeKm": 3815,
    "speedKmh": 811,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.98,
    "climbFuelL": 720,
    "cargoTon": 2.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1750,
    "turnaroundMin": 32,
    "listPrice": 46000000,
    "monthlyLease": 188600,
    "wetLeaseWeekly": 82800,
    "maintPerFh": 445,
    "crewPerFh": 671,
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
    },
    "compatibleEngines": [
      "br715_v2500d"
    ],
    "inProductionFrom": 1999,
    "inProductionTo": 2006,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 54885,
    "oewKg": 31120,
    "maxFuelKg": 13380,
    "maxPayloadKg": 14515
  },
  {
    "id": "md81",
    "name": "McDonnell Douglas MD-81",
    "manufacturer": "McDonnell Douglas",
    "category": "narrow",
    "maxSeats": 155,
    "cabinUnits": 155,
    "defaultLavs": 3,
    "rangeKm": 2900,
    "speedKmh": 811,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 4.28,
    "climbFuelL": 1020,
    "cargoTon": 3,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 2200,
    "turnaroundMin": 38,
    "listPrice": 42000000,
    "monthlyLease": 172200,
    "wetLeaseWeekly": 75600,
    "maintPerFh": 733,
    "crewPerFh": 831,
    "crewCount": 6,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1980,
    "inProductionTo": 1994,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 63503,
    "oewKg": 35329,
    "maxFuelKg": 17748,
    "maxPayloadKg": 17820
  },
  {
    "id": "md82",
    "name": "McDonnell Douglas MD-82",
    "manufacturer": "McDonnell Douglas",
    "category": "narrow",
    "maxSeats": 155,
    "cabinUnits": 155,
    "defaultLavs": 3,
    "rangeKm": 3798,
    "speedKmh": 811,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 4.24,
    "climbFuelL": 1010,
    "cargoTon": 3,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 2280,
    "turnaroundMin": 38,
    "listPrice": 45000000,
    "monthlyLease": 184500,
    "wetLeaseWeekly": 81000,
    "maintPerFh": 757,
    "crewPerFh": 831,
    "crewCount": 6,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1981,
    "inProductionTo": 1997,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 67812,
    "oewKg": 35369,
    "maxFuelKg": 17748,
    "maxPayloadKg": 18230
  },
  {
    "id": "md83",
    "name": "McDonnell Douglas MD-83",
    "manufacturer": "McDonnell Douglas",
    "category": "narrow",
    "maxSeats": 155,
    "cabinUnits": 155,
    "defaultLavs": 3,
    "rangeKm": 4635,
    "speedKmh": 811,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 4.32,
    "climbFuelL": 1030,
    "cargoTon": 3,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 2550,
    "turnaroundMin": 38,
    "listPrice": 47000000,
    "monthlyLease": 192700,
    "wetLeaseWeekly": 84600,
    "maintPerFh": 783,
    "crewPerFh": 831,
    "crewCount": 6,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1985,
    "inProductionTo": 1999,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 72575,
    "oewKg": 36230,
    "maxFuelKg": 21270,
    "maxPayloadKg": 17900
  },
  {
    "id": "md87",
    "name": "McDonnell Douglas MD-87",
    "manufacturer": "McDonnell Douglas",
    "category": "narrow",
    "maxSeats": 130,
    "cabinUnits": 130,
    "defaultLavs": 3,
    "rangeKm": 4393,
    "speedKmh": 811,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.92,
    "climbFuelL": 940,
    "cargoTon": 2.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 1860,
    "turnaroundMin": 35,
    "listPrice": 41000000,
    "monthlyLease": 168100,
    "wetLeaseWeekly": 73800,
    "maintPerFh": 733,
    "crewPerFh": 726,
    "crewCount": 6,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1987,
    "inProductionTo": 1992,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 63503,
    "oewKg": 33237,
    "maxFuelKg": 17748,
    "maxPayloadKg": 15200
  },
  {
    "id": "md88",
    "name": "McDonnell Douglas MD-88",
    "manufacturer": "McDonnell Douglas",
    "category": "narrow",
    "maxSeats": 155,
    "cabinUnits": 155,
    "defaultLavs": 3,
    "rangeKm": 4635,
    "speedKmh": 811,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 4.26,
    "climbFuelL": 1015,
    "cargoTon": 3,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 2550,
    "turnaroundMin": 38,
    "listPrice": 48000000,
    "monthlyLease": 196800,
    "wetLeaseWeekly": 86400,
    "maintPerFh": 783,
    "crewPerFh": 831,
    "crewCount": 6,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1987,
    "inProductionTo": 1997,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 72575,
    "oewKg": 35369,
    "maxFuelKg": 17748,
    "maxPayloadKg": 18200
  },
  {
    "id": "md90",
    "name": "McDonnell Douglas MD-90-30",
    "manufacturer": "McDonnell Douglas",
    "category": "narrow",
    "maxSeats": 172,
    "cabinUnits": 172,
    "defaultLavs": 3,
    "rangeKm": 3860,
    "speedKmh": 811,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.62,
    "climbFuelL": 910,
    "cargoTon": 3.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2260,
    "turnaroundMin": 38,
    "listPrice": 56000000,
    "monthlyLease": 229600,
    "wetLeaseWeekly": 100800,
    "maintPerFh": 533,
    "crewPerFh": 902,
    "crewCount": 7,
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
    },
    "compatibleEngines": [
      "br715_v2500d"
    ],
    "inProductionFrom": 1995,
    "inProductionTo": 2000,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 70760,
    "oewKg": 39916,
    "maxFuelKg": 17748,
    "maxPayloadKg": 18200
  },
  {
    "id": "b727_1",
    "name": "Boeing 727-100",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 125,
    "cabinUnits": 125,
    "defaultLavs": 3,
    "rangeKm": 4200,
    "speedKmh": 917,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 5.15,
    "climbFuelL": 1180,
    "cargoTon": 2.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 2100,
    "turnaroundMin": 38,
    "listPrice": 34000000,
    "monthlyLease": 139400,
    "wetLeaseWeekly": 61200,
    "maintPerFh": 806,
    "crewPerFh": 705,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1964,
    "inProductionTo": 1972,
    "familyId": "b727",
    "ccqGroup": "B727",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 76657,
    "oewKg": 39780,
    "maxFuelKg": 23400,
    "maxPayloadKg": 15800
  },
  {
    "id": "b727_2",
    "name": "Boeing 727-200 Adv",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 155,
    "cabinUnits": 155,
    "defaultLavs": 3,
    "rangeKm": 4720,
    "speedKmh": 917,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 5.45,
    "climbFuelL": 1260,
    "cargoTon": 3,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 2500,
    "turnaroundMin": 40,
    "listPrice": 38000000,
    "monthlyLease": 155800,
    "wetLeaseWeekly": 68400,
    "maintPerFh": 908,
    "crewPerFh": 831,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1972,
    "inProductionTo": 1984,
    "familyId": "b727",
    "ccqGroup": "B727",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 95028,
    "oewKg": 45360,
    "maxFuelKg": 25000,
    "maxPayloadKg": 18100,
    "p2fTargetId": "b727_2f"
  },
  {
    "id": "b732",
    "name": "Boeing 737-200 Adv",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 124,
    "cabinUnits": 124,
    "defaultLavs": 2,
    "rangeKm": 4260,
    "speedKmh": 850,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 4.48,
    "climbFuelL": 990,
    "cargoTon": 2.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 1800,
    "turnaroundMin": 34,
    "listPrice": 34000000,
    "monthlyLease": 139400,
    "wetLeaseWeekly": 61200,
    "maintPerFh": 703,
    "crewPerFh": 701,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1968,
    "inProductionTo": 1988,
    "familyId": "b737_orig",
    "ccqGroup": "B737-Classic",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 58100,
    "oewKg": 27440,
    "maxFuelKg": 15700,
    "maxPayloadKg": 15500
  },
  {
    "id": "b733",
    "name": "Boeing 737-300",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 149,
    "cabinUnits": 149,
    "defaultLavs": 3,
    "rangeKm": 4204,
    "speedKmh": 796,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 3.55,
    "climbFuelL": 860,
    "cargoTon": 2.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 1950,
    "turnaroundMin": 35,
    "listPrice": 52000000,
    "monthlyLease": 213200,
    "wetLeaseWeekly": 93600,
    "maintPerFh": 729,
    "crewPerFh": 806,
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
    },
    "compatibleEngines": [
      "cfm56_3"
    ],
    "inProductionFrom": 1984,
    "inProductionTo": 1999,
    "familyId": "b737_cl",
    "ccqGroup": "B737-Classic",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 62820,
    "oewKg": 32700,
    "maxFuelKg": 16170,
    "maxPayloadKg": 16100,
    "p2fTargetId": "b733sf"
  },
  {
    "id": "b734",
    "name": "Boeing 737-400",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 168,
    "cabinUnits": 168,
    "defaultLavs": 3,
    "rangeKm": 3820,
    "speedKmh": 796,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 3.74,
    "climbFuelL": 920,
    "cargoTon": 3,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2180,
    "turnaroundMin": 38,
    "listPrice": 56000000,
    "monthlyLease": 229600,
    "wetLeaseWeekly": 100800,
    "maintPerFh": 758,
    "crewPerFh": 886,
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
    },
    "compatibleEngines": [
      "cfm56_3"
    ],
    "inProductionFrom": 1988,
    "inProductionTo": 2000,
    "familyId": "b737_cl",
    "ccqGroup": "B737-Classic",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 68040,
    "oewKg": 33640,
    "maxFuelKg": 16170,
    "maxPayloadKg": 18260,
    "p2fTargetId": "b734sf"
  },
  {
    "id": "b735",
    "name": "Boeing 737-500",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 132,
    "cabinUnits": 132,
    "defaultLavs": 3,
    "rangeKm": 4444,
    "speedKmh": 796,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 3.38,
    "climbFuelL": 820,
    "cargoTon": 2.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 1830,
    "turnaroundMin": 34,
    "listPrice": 48000000,
    "monthlyLease": 196800,
    "wetLeaseWeekly": 86400,
    "maintPerFh": 716,
    "crewPerFh": 734,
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
    },
    "compatibleEngines": [
      "cfm56_3"
    ],
    "inProductionFrom": 1990,
    "inProductionTo": 2000,
    "familyId": "b737_cl",
    "ccqGroup": "B737-Classic",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 60550,
    "oewKg": 31300,
    "maxFuelKg": 16170,
    "maxPayloadKg": 15200
  },
  {
    "id": "b736",
    "name": "Boeing 737-600",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 130,
    "cabinUnits": 130,
    "defaultLavs": 3,
    "rangeKm": 5648,
    "speedKmh": 838,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 3.1,
    "climbFuelL": 800,
    "cargoTon": 2.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 4,
    "minRunwayM": 1800,
    "turnaroundMin": 34,
    "listPrice": 65000000,
    "monthlyLease": 266500,
    "wetLeaseWeekly": 117000,
    "maintPerFh": 507,
    "crewPerFh": 726,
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
    },
    "compatibleEngines": [
      "std_boeing"
    ],
    "inProductionFrom": 1998,
    "inProductionTo": 2006,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 66000,
    "oewKg": 36378,
    "maxFuelKg": 20894,
    "maxPayloadKg": 15558
  },
  {
    "id": "b738_sfp",
    "name": "Boeing 737-800SFP",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 189,
    "cabinUnits": 189,
    "defaultLavs": 4,
    "rangeKm": 5436,
    "speedKmh": 842,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 3.47,
    "climbFuelL": 925,
    "cargoTon": 3.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 1650,
    "turnaroundMin": 40,
    "listPrice": 99500000,
    "monthlyLease": 407950,
    "wetLeaseWeekly": 179100,
    "maintPerFh": 579,
    "crewPerFh": 974,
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
    },
    "compatibleEngines": [
      "std_boeing"
    ],
    "inProductionFrom": 2006,
    "inProductionTo": 2020,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 79016,
    "oewKg": 41600,
    "maxFuelKg": 20894,
    "maxPayloadKg": 21100
  },
  {
    "id": "b739_std",
    "name": "Boeing 737-900",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 189,
    "cabinUnits": 189,
    "defaultLavs": 4,
    "rangeKm": 3815,
    "speedKmh": 842,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 3.66,
    "climbFuelL": 980,
    "cargoTon": 3.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2240,
    "turnaroundMin": 42,
    "listPrice": 102000000,
    "monthlyLease": 418200,
    "wetLeaseWeekly": 183600,
    "maintPerFh": 579,
    "crewPerFh": 974,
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
    },
    "compatibleEngines": [
      "std_boeing"
    ],
    "inProductionFrom": 2001,
    "inProductionTo": 2005,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 79016,
    "oewKg": 42901,
    "maxFuelKg": 20894,
    "maxPayloadKg": 20200
  },
  {
    "id": "b38m200",
    "name": "Boeing 737 MAX 8-200 (ULCC)",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 197,
    "cabinUnits": 197,
    "defaultLavs": 4,
    "rangeKm": 6570,
    "speedKmh": 839,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.08,
    "climbFuelL": 860,
    "cargoTon": 3.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2180,
    "turnaroundMin": 36,
    "listPrice": 124500000,
    "monthlyLease": 510450,
    "wetLeaseWeekly": 224100,
    "maintPerFh": 597,
    "crewPerFh": 1007,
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
    },
    "compatibleEngines": [
      "cfm_leap1b",
      "cfm_leap1b_pip"
    ],
    "inProductionFrom": 2021,
    "inProductionTo": null,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 82191,
    "oewKg": 45200,
    "maxFuelKg": 20730,
    "maxPayloadKg": 21200
  },
  {
    "id": "b753",
    "name": "Boeing 757-300",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 243,
    "cabinUnits": 243,
    "defaultLavs": 5,
    "rangeKm": 6421,
    "speedKmh": 850,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 4.58,
    "climbFuelL": 1380,
    "cargoTon": 5.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 7,
    "minRunwayM": 2400,
    "turnaroundMin": 48,
    "listPrice": 98000000,
    "monthlyLease": 401800,
    "wetLeaseWeekly": 176400,
    "maintPerFh": 827,
    "crewPerFh": 1201,
    "crewCount": 9,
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
    },
    "compatibleEngines": [
      "std_boeing"
    ],
    "inProductionFrom": 1999,
    "inProductionTo": 2004,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 123600,
    "oewKg": 64590,
    "maxFuelKg": 34820,
    "maxPayloadKg": 30980,
    "p2fTargetId": "b753pcf"
  },
  {
    "id": "a320_100",
    "name": "Airbus A320-100",
    "manufacturer": "Airbus",
    "category": "narrow",
    "maxSeats": 164,
    "cabinUnits": 164,
    "defaultLavs": 3,
    "rangeKm": 3400,
    "speedKmh": 828,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.58,
    "climbFuelL": 940,
    "cargoTon": 3,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2050,
    "turnaroundMin": 39,
    "listPrice": 74000000,
    "monthlyLease": 303400,
    "wetLeaseWeekly": 133200,
    "maintPerFh": 758,
    "crewPerFh": 869,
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
    },
    "compatibleEngines": [
      "std_airbus"
    ],
    "inProductionFrom": 1988,
    "inProductionTo": 1989,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 68000,
    "oewKg": 41000,
    "maxFuelKg": 12500,
    "maxPayloadKg": 18000
  },
  {
    "id": "a320sl",
    "name": "Airbus A320-200 Sharklet",
    "manufacturer": "Airbus",
    "category": "narrow",
    "maxSeats": 180,
    "cabinUnits": 180,
    "defaultLavs": 4,
    "rangeKm": 6150,
    "speedKmh": 828,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.32,
    "climbFuelL": 885,
    "cargoTon": 3.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2050,
    "turnaroundMin": 40,
    "listPrice": 99000000,
    "monthlyLease": 405900,
    "wetLeaseWeekly": 178200,
    "maintPerFh": 573,
    "crewPerFh": 936,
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
    },
    "compatibleEngines": [
      "std_airbus"
    ],
    "inProductionFrom": 2013,
    "inProductionTo": 2021,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 78000,
    "oewKg": 42800,
    "maxFuelKg": 19159,
    "maxPayloadKg": 19900
  },
  {
    "id": "a321_100",
    "name": "Airbus A321-100",
    "manufacturer": "Airbus",
    "category": "narrow",
    "maxSeats": 200,
    "cabinUnits": 200,
    "defaultLavs": 4,
    "rangeKm": 4300,
    "speedKmh": 828,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.84,
    "climbFuelL": 1020,
    "cargoTon": 3.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2180,
    "turnaroundMin": 43,
    "listPrice": 98000000,
    "monthlyLease": 401800,
    "wetLeaseWeekly": 176400,
    "maintPerFh": 841,
    "crewPerFh": 1020,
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
    },
    "compatibleEngines": [
      "std_airbus"
    ],
    "inProductionFrom": 1994,
    "inProductionTo": 2002,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 83000,
    "oewKg": 47000,
    "maxFuelKg": 18600,
    "maxPayloadKg": 23000
  },
  {
    "id": "a321neo_hd",
    "name": "Airbus A321neo ACF (244Y)",
    "manufacturer": "Airbus",
    "category": "narrow",
    "maxSeats": 244,
    "cabinUnits": 244,
    "defaultLavs": 5,
    "rangeKm": 6300,
    "speedKmh": 838,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.36,
    "climbFuelL": 960,
    "cargoTon": 4.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 7,
    "minRunwayM": 2280,
    "turnaroundMin": 45,
    "listPrice": 132000000,
    "monthlyLease": 541200,
    "wetLeaseWeekly": 237600,
    "maintPerFh": 679,
    "crewPerFh": 1205,
    "crewCount": 9,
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
    },
    "compatibleEngines": [
      "cfm_leap1a",
      "pw1100g"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 97000,
    "oewKg": 50400,
    "maxFuelKg": 26390,
    "maxPayloadKg": 25500
  },
  {
    "id": "a321_2sl",
    "name": "Airbus A321-200 Sharklet",
    "manufacturer": "Airbus",
    "category": "narrow",
    "maxSeats": 220,
    "cabinUnits": 220,
    "defaultLavs": 4,
    "rangeKm": 5950,
    "speedKmh": 828,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.68,
    "climbFuelL": 985,
    "cargoTon": 4.1,
    "pilotsPerSet": 2,
    "cabinPerSet": 6,
    "minRunwayM": 2200,
    "turnaroundMin": 44,
    "listPrice": 114000000,
    "monthlyLease": 467400,
    "wetLeaseWeekly": 205200,
    "maintPerFh": 659,
    "crewPerFh": 1104,
    "crewCount": 8,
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
    },
    "compatibleEngines": [
      "std_airbus"
    ],
    "inProductionFrom": 2014,
    "inProductionTo": 2021,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 93500,
    "oewKg": 48700,
    "maxFuelKg": 24050,
    "maxPayloadKg": 25300
  },
  {
    "id": "a319lr",
    "name": "Airbus A319-100LR",
    "manufacturer": "Airbus",
    "category": "narrow",
    "maxSeats": 112,
    "cabinUnits": 112,
    "defaultLavs": 2,
    "rangeKm": 8300,
    "speedKmh": 828,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 3.18,
    "climbFuelL": 830,
    "cargoTon": 2.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1950,
    "turnaroundMin": 36,
    "listPrice": 92000000,
    "monthlyLease": 377200,
    "wetLeaseWeekly": 165600,
    "maintPerFh": 559,
    "crewPerFh": 650,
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
    },
    "compatibleEngines": [
      "std_airbus"
    ],
    "inProductionFrom": 2002,
    "inProductionTo": 2018,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 75500,
    "oewKg": 42400,
    "maxFuelKg": 32600,
    "maxPayloadKg": 16000
  },
  {
    "id": "c919",
    "name": "COMAC C919-100",
    "manufacturer": "COMAC",
    "category": "narrow",
    "maxSeats": 168,
    "cabinUnits": 168,
    "defaultLavs": 3,
    "rangeKm": 5555,
    "speedKmh": 834,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.18,
    "climbFuelL": 875,
    "cargoTon": 3.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2150,
    "turnaroundMin": 40,
    "listPrice": 99000000,
    "monthlyLease": 405900,
    "wetLeaseWeekly": 178200,
    "maintPerFh": 578,
    "crewPerFh": 886,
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
    },
    "compatibleEngines": [
      "pd14_c919"
    ],
    "inProductionFrom": 2023,
    "inProductionTo": null,
    "familyId": "c919",
    "ccqGroup": "C919",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 78900,
    "oewKg": 45700,
    "maxFuelKg": 19560,
    "maxPayloadKg": 18900
  },
  {
    "id": "c919er",
    "name": "COMAC C919-100ER",
    "manufacturer": "COMAC",
    "category": "narrow",
    "maxSeats": 168,
    "cabinUnits": 168,
    "defaultLavs": 3,
    "rangeKm": 6200,
    "speedKmh": 834,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.22,
    "climbFuelL": 890,
    "cargoTon": 3.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2200,
    "turnaroundMin": 40,
    "listPrice": 103000000,
    "monthlyLease": 422300,
    "wetLeaseWeekly": 185400,
    "maintPerFh": 593,
    "crewPerFh": 886,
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
    },
    "compatibleEngines": [
      "pd14_c919"
    ],
    "inProductionFrom": 2026,
    "inProductionTo": null,
    "familyId": "c919",
    "ccqGroup": "C919",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 81500,
    "oewKg": 46100,
    "maxFuelKg": 21800,
    "maxPayloadKg": 19100
  },
  {
    "id": "mc21_3",
    "name": "Irkut MC-21-300",
    "manufacturer": "Irkut",
    "category": "narrow",
    "maxSeats": 180,
    "cabinUnits": 180,
    "defaultLavs": 4,
    "rangeKm": 6000,
    "speedKmh": 870,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 3.12,
    "climbFuelL": 860,
    "cargoTon": 3.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2080,
    "turnaroundMin": 40,
    "listPrice": 97000000,
    "monthlyLease": 397700,
    "wetLeaseWeekly": 174600,
    "maintPerFh": 580,
    "crewPerFh": 936,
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
    },
    "compatibleEngines": [
      "pd14_c919"
    ],
    "inProductionFrom": 2025,
    "inProductionTo": null,
    "familyId": "mc21",
    "ccqGroup": "MC-21",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 79250,
    "oewKg": 44600,
    "maxFuelKg": 20400,
    "maxPayloadKg": 22600
  },
  {
    "id": "tu154m",
    "name": "Tupolev Tu-154M",
    "manufacturer": "Tupolev",
    "category": "narrow",
    "maxSeats": 180,
    "cabinUnits": 180,
    "defaultLavs": 4,
    "rangeKm": 5280,
    "speedKmh": 935,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 6.4,
    "climbFuelL": 1520,
    "cargoTon": 3.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 5,
    "minRunwayM": 2350,
    "turnaroundMin": 44,
    "listPrice": 42000000,
    "monthlyLease": 172200,
    "wetLeaseWeekly": 75600,
    "maintPerFh": 958,
    "crewPerFh": 936,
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
    },
    "compatibleEngines": [
      "d30ku_ps90a"
    ],
    "inProductionFrom": 1984,
    "inProductionTo": 2013,
    "familyId": "tu154",
    "ccqGroup": "Tu-154",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 104000,
    "oewKg": 55300,
    "maxFuelKg": 39750,
    "maxPayloadKg": 18000
  },
  {
    "id": "tu204",
    "name": "Tupolev Tu-204-100",
    "manufacturer": "Tupolev",
    "category": "narrow",
    "maxSeats": 210,
    "cabinUnits": 210,
    "defaultLavs": 4,
    "rangeKm": 4300,
    "speedKmh": 850,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 4.18,
    "climbFuelL": 1080,
    "cargoTon": 3.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 6,
    "minRunwayM": 2250,
    "turnaroundMin": 44,
    "listPrice": 58000000,
    "monthlyLease": 237800,
    "wetLeaseWeekly": 104400,
    "maintPerFh": 723,
    "crewPerFh": 1062,
    "crewCount": 8,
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
    },
    "compatibleEngines": [
      "d30ku_ps90a"
    ],
    "inProductionFrom": 1995,
    "inProductionTo": 2020,
    "familyId": "tu204",
    "ccqGroup": "Tu-204",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 105000,
    "oewKg": 59000,
    "maxFuelKg": 32700,
    "maxPayloadKg": 21000,
    "p2fTargetId": "tu204c"
  },
  {
    "id": "tu214",
    "name": "Tupolev Tu-214",
    "manufacturer": "Tupolev",
    "category": "narrow",
    "maxSeats": 210,
    "cabinUnits": 210,
    "defaultLavs": 4,
    "rangeKm": 6500,
    "speedKmh": 850,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 4.24,
    "climbFuelL": 1110,
    "cargoTon": 4,
    "pilotsPerSet": 2,
    "cabinPerSet": 6,
    "minRunwayM": 2350,
    "turnaroundMin": 45,
    "listPrice": 64000000,
    "monthlyLease": 262400,
    "wetLeaseWeekly": 115200,
    "maintPerFh": 755,
    "crewPerFh": 1062,
    "crewCount": 8,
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
    },
    "compatibleEngines": [
      "d30ku_ps90a"
    ],
    "inProductionFrom": 2001,
    "inProductionTo": null,
    "familyId": "tu204",
    "ccqGroup": "Tu-204",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 110750,
    "oewKg": 59000,
    "maxFuelKg": 35700,
    "maxPayloadKg": 25200
  },
  {
    "id": "b731",
    "name": "Boeing 737-100",
    "manufacturer": "Boeing",
    "category": "narrow",
    "maxSeats": 103,
    "cabinUnits": 103,
    "defaultLavs": 2,
    "rangeKm": 2855,
    "speedKmh": 850,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 4.3,
    "climbFuelL": 960,
    "cargoTon": 1.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 1750,
    "turnaroundMin": 32,
    "listPrice": 28000000,
    "monthlyLease": 114800,
    "wetLeaseWeekly": 50400,
    "maintPerFh": 657,
    "crewPerFh": 613,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1968,
    "inProductionTo": 1969,
    "familyId": "b737_orig",
    "ccqGroup": "B737-Classic",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 49900,
    "oewKg": 25878,
    "maxFuelKg": 14500,
    "maxPayloadKg": 13200
  },
  {
    "id": "a300_b4",
    "name": "Airbus A300B4-200",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 266,
    "cabinUnits": 266,
    "defaultLavs": 6,
    "rangeKm": 6670,
    "speedKmh": 847,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 7.35,
    "climbFuelL": 2650,
    "cargoTon": 12,
    "pilotsPerSet": 2,
    "cabinPerSet": 7,
    "minRunwayM": 2500,
    "turnaroundMin": 58,
    "listPrice": 115000000,
    "monthlyLease": 471500,
    "wetLeaseWeekly": 207000,
    "maintPerFh": 1297,
    "crewPerFh": 1297,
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
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1975,
    "inProductionTo": 1984,
    "familyId": "a300_310",
    "ccqGroup": "A300/A310",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 165000,
    "oewKg": 90060,
    "maxFuelKg": 49600,
    "maxPayloadKg": 36000
  },
  {
    "id": "a300_600r",
    "name": "Airbus A300-600R",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 266,
    "cabinUnits": 266,
    "defaultLavs": 6,
    "rangeKm": 7540,
    "speedKmh": 871,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 6.72,
    "climbFuelL": 2450,
    "cargoTon": 13.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 7,
    "minRunwayM": 2450,
    "turnaroundMin": 56,
    "listPrice": 148000000,
    "monthlyLease": 606800,
    "wetLeaseWeekly": 266400,
    "maintPerFh": 1334,
    "crewPerFh": 1297,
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
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1988,
    "inProductionTo": 2007,
    "familyId": "a300_310",
    "ccqGroup": "A300/A310",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 171700,
    "oewKg": 90900,
    "maxFuelKg": 54520,
    "maxPayloadKg": 43400,
    "p2fTargetId": "a300f"
  },
  {
    "id": "a310_200",
    "name": "Airbus A310-200",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 220,
    "cabinUnits": 220,
    "defaultLavs": 5,
    "rangeKm": 6800,
    "speedKmh": 850,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 6.2,
    "climbFuelL": 2240,
    "cargoTon": 10.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 6,
    "minRunwayM": 2250,
    "turnaroundMin": 54,
    "listPrice": 124000000,
    "monthlyLease": 508400,
    "wetLeaseWeekly": 223200,
    "maintPerFh": 1169,
    "crewPerFh": 1104,
    "crewCount": 8,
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
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1983,
    "inProductionTo": 1990,
    "familyId": "a300_310",
    "ccqGroup": "A300/A310",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 142000,
    "oewKg": 80142,
    "maxFuelKg": 43900,
    "maxPayloadKg": 32900
  },
  {
    "id": "a310_300",
    "name": "Airbus A310-300",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 240,
    "cabinUnits": 240,
    "defaultLavs": 6,
    "rangeKm": 9540,
    "speedKmh": 850,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 6.12,
    "climbFuelL": 2210,
    "cargoTon": 11.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 6,
    "minRunwayM": 2350,
    "turnaroundMin": 54,
    "listPrice": 138000000,
    "monthlyLease": 565800,
    "wetLeaseWeekly": 248400,
    "maintPerFh": 1291,
    "crewPerFh": 1188,
    "crewCount": 8,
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
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1985,
    "inProductionTo": 1998,
    "familyId": "a300_310",
    "ccqGroup": "A300/A310",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 164000,
    "oewKg": 83100,
    "maxFuelKg": 60350,
    "maxPayloadKg": 37400,
    "p2fTargetId": "a310f"
  },
  {
    "id": "a332_hgw",
    "name": "Airbus A330-200 HGW",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 268,
    "cabinUnits": 268,
    "defaultLavs": 6,
    "rangeKm": 13450,
    "speedKmh": 870,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 6.38,
    "climbFuelL": 2430,
    "cargoTon": 15,
    "pilotsPerSet": 3,
    "cabinPerSet": 7,
    "minRunwayM": 2550,
    "turnaroundMin": 58,
    "listPrice": 231000000,
    "monthlyLease": 947100,
    "wetLeaseWeekly": 415800,
    "maintPerFh": 1484,
    "crewPerFh": 1526,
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
    },
    "compatibleEngines": [
      "wide_ab_std"
    ],
    "inProductionFrom": 2010,
    "inProductionTo": 2022,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 242000,
    "oewKg": 121000,
    "maxFuelKg": 111270,
    "maxPayloadKg": 49400
  },
  {
    "id": "a333_hgw",
    "name": "Airbus A330-300 HGW",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 300,
    "cabinUnits": 300,
    "defaultLavs": 7,
    "rangeKm": 11750,
    "speedKmh": 870,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 6.78,
    "climbFuelL": 2540,
    "cargoTon": 16.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 8,
    "minRunwayM": 2720,
    "turnaroundMin": 60,
    "listPrice": 256000000,
    "monthlyLease": 1049600,
    "wetLeaseWeekly": 460800,
    "maintPerFh": 1484,
    "crewPerFh": 1440,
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
    },
    "compatibleEngines": [
      "wide_ab_std"
    ],
    "inProductionFrom": 2015,
    "inProductionTo": 2020,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 242000,
    "oewKg": 129600,
    "maxFuelKg": 77970,
    "maxPayloadKg": 45900
  },
  {
    "id": "a339_hd",
    "name": "Airbus A330-900neo (HD 440Y)",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 440,
    "cabinUnits": 440,
    "defaultLavs": 10,
    "rangeKm": 11500,
    "speedKmh": 870,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 6.28,
    "climbFuelL": 2420,
    "cargoTon": 14,
    "pilotsPerSet": 2,
    "cabinPerSet": 11,
    "minRunwayM": 2820,
    "turnaroundMin": 66,
    "listPrice": 302000000,
    "monthlyLease": 1238200,
    "wetLeaseWeekly": 543600,
    "maintPerFh": 1534,
    "crewPerFh": 2028,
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
    },
    "compatibleEngines": [
      "rr_trent7000"
    ],
    "inProductionFrom": 2019,
    "inProductionTo": null,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 251000,
    "oewKg": 139000,
    "maxFuelKg": 111270,
    "maxPayloadKg": 44000
  },
  {
    "id": "a342",
    "name": "Airbus A340-200",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 261,
    "cabinUnits": 261,
    "defaultLavs": 6,
    "rangeKm": 12400,
    "speedKmh": 871,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 8.65,
    "climbFuelL": 3150,
    "cargoTon": 13.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 7,
    "minRunwayM": 2900,
    "turnaroundMin": 62,
    "listPrice": 210000000,
    "monthlyLease": 861000,
    "wetLeaseWeekly": 378000,
    "maintPerFh": 1908,
    "crewPerFh": 1276,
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
    },
    "compatibleEngines": [
      "cfm56_5c"
    ],
    "inProductionFrom": 1993,
    "inProductionTo": 1998,
    "familyId": "a340_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 275000,
    "oewKg": 129000,
    "maxFuelKg": 124400,
    "maxPayloadKg": 42000
  },
  {
    "id": "a343",
    "name": "Airbus A340-300",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 295,
    "cabinUnits": 295,
    "defaultLavs": 7,
    "rangeKm": 13500,
    "speedKmh": 871,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 8.95,
    "climbFuelL": 3250,
    "cargoTon": 15,
    "pilotsPerSet": 3,
    "cabinPerSet": 8,
    "minRunwayM": 3000,
    "turnaroundMin": 64,
    "listPrice": 238000000,
    "monthlyLease": 975800,
    "wetLeaseWeekly": 428400,
    "maintPerFh": 1916,
    "crewPerFh": 1639,
    "crewCount": 11,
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
    },
    "compatibleEngines": [
      "cfm56_5c"
    ],
    "inProductionFrom": 1993,
    "inProductionTo": 2008,
    "familyId": "a340_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 276500,
    "oewKg": 130200,
    "maxFuelKg": 118000,
    "maxPayloadKg": 43500,
    "p2fTargetId": "a343f"
  },
  {
    "id": "a345",
    "name": "Airbus A340-500",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 313,
    "cabinUnits": 313,
    "defaultLavs": 7,
    "rangeKm": 16670,
    "speedKmh": 881,
    "cruiseAltFt": 40000,
    "fuelBurnPerKm": 10.65,
    "climbFuelL": 3750,
    "cargoTon": 14.5,
    "pilotsPerSet": 3,
    "cabinPerSet": 8,
    "minRunwayM": 3050,
    "turnaroundMin": 68,
    "listPrice": 268000000,
    "monthlyLease": 1098800,
    "wetLeaseWeekly": 482400,
    "maintPerFh": 2251,
    "crewPerFh": 1715,
    "crewCount": 11,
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
    },
    "compatibleEngines": [
      "rb211_524"
    ],
    "inProductionFrom": 2003,
    "inProductionTo": 2010,
    "familyId": "a340_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 380000,
    "oewKg": 170900,
    "maxFuelKg": 177500,
    "maxPayloadKg": 47000
  },
  {
    "id": "a346",
    "name": "Airbus A340-600",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 380,
    "cabinUnits": 380,
    "defaultLavs": 9,
    "rangeKm": 14450,
    "speedKmh": 881,
    "cruiseAltFt": 40000,
    "fuelBurnPerKm": 11.2,
    "climbFuelL": 3920,
    "cargoTon": 19.5,
    "pilotsPerSet": 3,
    "cabinPerSet": 10,
    "minRunwayM": 3100,
    "turnaroundMin": 74,
    "listPrice": 295000000,
    "monthlyLease": 1209500,
    "wetLeaseWeekly": 531000,
    "maintPerFh": 2251,
    "crewPerFh": 1996,
    "crewCount": 13,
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
    },
    "compatibleEngines": [
      "rb211_524"
    ],
    "inProductionFrom": 2002,
    "inProductionTo": 2010,
    "familyId": "a340_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 380000,
    "oewKg": 177800,
    "maxFuelKg": 156800,
    "maxPayloadKg": 55600
  },
  {
    "id": "a35k_ulr",
    "name": "Airbus A350-1000ULR",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 238,
    "cabinUnits": 238,
    "defaultLavs": 6,
    "rangeKm": 17964,
    "speedKmh": 903,
    "cruiseAltFt": 41000,
    "fuelBurnPerKm": 6.8,
    "climbFuelL": 2680,
    "cargoTon": 16,
    "pilotsPerSet": 3,
    "cabinPerSet": 6,
    "minRunwayM": 2980,
    "turnaroundMin": 68,
    "listPrice": 382000000,
    "monthlyLease": 1566200,
    "wetLeaseWeekly": 687600,
    "maintPerFh": 1912,
    "crewPerFh": 1400,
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
    },
    "compatibleEngines": [
      "rr_trent_xwb"
    ],
    "inProductionFrom": 2026,
    "inProductionTo": null,
    "familyId": "a350",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 319000,
    "oewKg": 156000,
    "maxFuelKg": 143000,
    "maxPayloadKg": 51000
  },
  {
    "id": "a380_hd",
    "name": "Airbus A380-800 (High-Density)",
    "manufacturer": "Airbus",
    "category": "wide",
    "maxSeats": 615,
    "cabinUnits": 615,
    "defaultLavs": 15,
    "rangeKm": 14800,
    "speedKmh": 903,
    "cruiseAltFt": 41000,
    "fuelBurnPerKm": 13.25,
    "climbFuelL": 4480,
    "cargoTon": 14,
    "pilotsPerSet": 3,
    "cabinPerSet": 16,
    "minRunwayM": 3000,
    "turnaroundMin": 99,
    "listPrice": 449000000,
    "monthlyLease": 1840900,
    "wetLeaseWeekly": 808200,
    "maintPerFh": 3334,
    "crewPerFh": 2983,
    "crewCount": 19,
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
    },
    "compatibleEngines": [
      "wide_ab_std",
      "rr_trent7000"
    ],
    "inProductionFrom": 2015,
    "inProductionTo": 2021,
    "familyId": "a380",
    "ccqGroup": "A380",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 575000,
    "oewKg": 279000,
    "maxFuelKg": 256000,
    "maxPayloadKg": 84000,
    "doubleDeck": true
  },
  {
    "id": "b762er",
    "name": "Boeing 767-200ER",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 224,
    "cabinUnits": 224,
    "defaultLavs": 5,
    "rangeKm": 12200,
    "speedKmh": 851,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 5.75,
    "climbFuelL": 2120,
    "cargoTon": 11.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 6,
    "minRunwayM": 2350,
    "turnaroundMin": 52,
    "listPrice": 162000000,
    "monthlyLease": 664200,
    "wetLeaseWeekly": 291600,
    "maintPerFh": 1375,
    "crewPerFh": 1121,
    "crewCount": 8,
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
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1984,
    "inProductionTo": 2002,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 179170,
    "oewKg": 82376,
    "maxFuelKg": 73350,
    "maxPayloadKg": 35800,
    "p2fTargetId": "b762f"
  },
  {
    "id": "b763_dom",
    "name": "Boeing 767-300 (Domestic)",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 290,
    "cabinUnits": 290,
    "defaultLavs": 7,
    "rangeKm": 7200,
    "speedKmh": 851,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 6.08,
    "climbFuelL": 2210,
    "cargoTon": 12.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 8,
    "minRunwayM": 2300,
    "turnaroundMin": 54,
    "listPrice": 178000000,
    "monthlyLease": 729800,
    "wetLeaseWeekly": 320400,
    "maintPerFh": 1262,
    "crewPerFh": 1398,
    "crewCount": 10,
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
    },
    "compatibleEngines": [
      "wide_bo_std",
      "cf6_50_80"
    ],
    "inProductionFrom": 1986,
    "inProductionTo": 2001,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 158757,
    "oewKg": 86069,
    "maxFuelKg": 50400,
    "maxPayloadKg": 41000
  },
  {
    "id": "b764er",
    "name": "Boeing 767-400ER",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 304,
    "cabinUnits": 304,
    "defaultLavs": 7,
    "rangeKm": 10415,
    "speedKmh": 851,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 6.62,
    "climbFuelL": 2410,
    "cargoTon": 15,
    "pilotsPerSet": 2,
    "cabinPerSet": 8,
    "minRunwayM": 2896,
    "turnaroundMin": 60,
    "listPrice": 226000000,
    "monthlyLease": 926600,
    "wetLeaseWeekly": 406800,
    "maintPerFh": 1274,
    "crewPerFh": 1457,
    "crewCount": 10,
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
    },
    "compatibleEngines": [
      "cf6_50_80"
    ],
    "inProductionFrom": 2000,
    "inProductionTo": 2002,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 204116,
    "oewKg": 103872,
    "maxFuelKg": 73350,
    "maxPayloadKg": 46493
  },
  {
    "id": "b772_std",
    "name": "Boeing 777-200",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 305,
    "cabinUnits": 305,
    "defaultLavs": 7,
    "rangeKm": 9700,
    "speedKmh": 892,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 7.25,
    "climbFuelL": 2740,
    "cargoTon": 16,
    "pilotsPerSet": 2,
    "cabinPerSet": 8,
    "minRunwayM": 2600,
    "turnaroundMin": 64,
    "listPrice": 258000000,
    "monthlyLease": 1057800,
    "wetLeaseWeekly": 464400,
    "maintPerFh": 1513,
    "crewPerFh": 1461,
    "crewCount": 10,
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
    },
    "compatibleEngines": [
      "wide_bo_std",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1995,
    "inProductionTo": 2007,
    "familyId": "b777_classic",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 247207,
    "oewKg": 134800,
    "maxFuelKg": 94200,
    "maxPayloadKg": 54900
  },
  {
    "id": "b773",
    "name": "Boeing 777-300",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 451,
    "cabinUnits": 451,
    "defaultLavs": 11,
    "rangeKm": 11165,
    "speedKmh": 892,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 8.65,
    "climbFuelL": 3260,
    "cargoTon": 20,
    "pilotsPerSet": 2,
    "cabinPerSet": 12,
    "minRunwayM": 3050,
    "turnaroundMin": 74,
    "listPrice": 315000000,
    "monthlyLease": 1291500,
    "wetLeaseWeekly": 567000,
    "maintPerFh": 1803,
    "crewPerFh": 2074,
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
    },
    "compatibleEngines": [
      "wide_bo_std",
      "rb211_524"
    ],
    "inProductionFrom": 1998,
    "inProductionTo": 2006,
    "familyId": "b777_classic",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 299370,
    "oewKg": 160530,
    "maxFuelKg": 137460,
    "maxPayloadKg": 66800
  },
  {
    "id": "b773_dom",
    "name": "Boeing 777-300 (500Y Domestic)",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 514,
    "cabinUnits": 514,
    "defaultLavs": 12,
    "rangeKm": 6800,
    "speedKmh": 892,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 8.4,
    "climbFuelL": 3150,
    "cargoTon": 16,
    "pilotsPerSet": 2,
    "cabinPerSet": 13,
    "minRunwayM": 2900,
    "turnaroundMin": 76,
    "listPrice": 308000000,
    "monthlyLease": 1262800,
    "wetLeaseWeekly": 554400,
    "maintPerFh": 1602,
    "crewPerFh": 2339,
    "crewCount": 15,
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
    },
    "compatibleEngines": [
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1998,
    "inProductionTo": 2006,
    "familyId": "b777_classic",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 263083,
    "oewKg": 159000,
    "maxFuelKg": 94200,
    "maxPayloadKg": 64000
  },
  {
    "id": "b788_dom",
    "name": "Boeing 787-8 (Domestic)",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 335,
    "cabinUnits": 335,
    "defaultLavs": 8,
    "rangeKm": 8800,
    "speedKmh": 903,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 5.18,
    "climbFuelL": 1980,
    "cargoTon": 12,
    "pilotsPerSet": 2,
    "cabinPerSet": 9,
    "minRunwayM": 2450,
    "turnaroundMin": 54,
    "listPrice": 242000000,
    "monthlyLease": 992200,
    "wetLeaseWeekly": 435600,
    "maintPerFh": 1274,
    "crewPerFh": 1587,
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
    },
    "compatibleEngines": [
      "ge_genx"
    ],
    "inProductionFrom": 2012,
    "inProductionTo": null,
    "familyId": "b787",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 204116,
    "oewKg": 118500,
    "maxFuelKg": 78000,
    "maxPayloadKg": 41000
  },
  {
    "id": "b789_ulr",
    "name": "Boeing 787-9 (ULR)",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 260,
    "cabinUnits": 260,
    "defaultLavs": 6,
    "rangeKm": 15800,
    "speedKmh": 903,
    "cruiseAltFt": 41000,
    "fuelBurnPerKm": 5.76,
    "climbFuelL": 2240,
    "cargoTon": 14.5,
    "pilotsPerSet": 3,
    "cabinPerSet": 7,
    "minRunwayM": 2900,
    "turnaroundMin": 60,
    "listPrice": 304000000,
    "monthlyLease": 1246400,
    "wetLeaseWeekly": 547200,
    "maintPerFh": 1551,
    "crewPerFh": 1492,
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
    },
    "compatibleEngines": [
      "ge_genx"
    ],
    "inProductionFrom": 2020,
    "inProductionTo": null,
    "familyId": "b787",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 254011,
    "oewKg": 130000,
    "maxFuelKg": 108000,
    "maxPayloadKg": 46000
  },
  {
    "id": "b779_hd",
    "name": "Boeing 777-9 (High-Density)",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 465,
    "cabinUnits": 465,
    "defaultLavs": 11,
    "rangeKm": 12600,
    "speedKmh": 905,
    "cruiseAltFt": 40000,
    "fuelBurnPerKm": 7.8,
    "climbFuelL": 3080,
    "cargoTon": 23,
    "pilotsPerSet": 3,
    "cabinPerSet": 12,
    "minRunwayM": 3150,
    "turnaroundMin": 82,
    "listPrice": 448000000,
    "monthlyLease": 1836800,
    "wetLeaseWeekly": 806400,
    "maintPerFh": 2093,
    "crewPerFh": 2353,
    "crewCount": 15,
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
    },
    "compatibleEngines": [
      "ge_ge9x"
    ],
    "inProductionFrom": 2026,
    "inProductionTo": null,
    "familyId": "b777x",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 351500,
    "oewKg": 182500,
    "maxFuelKg": 158000,
    "maxPayloadKg": 73000
  },
  {
    "id": "b741",
    "name": "Boeing 747-100",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 366,
    "cabinUnits": 366,
    "defaultLavs": 9,
    "rangeKm": 8560,
    "speedKmh": 895,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 14.2,
    "climbFuelL": 4680,
    "cargoTon": 16,
    "pilotsPerSet": 3,
    "cabinPerSet": 10,
    "minRunwayM": 3150,
    "turnaroundMin": 85,
    "listPrice": 195000000,
    "monthlyLease": 799500,
    "wetLeaseWeekly": 351000,
    "maintPerFh": 2232,
    "crewPerFh": 1937,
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
      "doubleDeck": "hump",
      "layoutLabel": "3-4-3 / 2-2"
    },
    "compatibleEngines": [
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1970,
    "inProductionTo": 1986,
    "familyId": "b747_cl",
    "ccqGroup": "B747-Classic",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 333390,
    "oewKg": 162400,
    "maxFuelKg": 146500,
    "maxPayloadKg": 68000,
    "doubleDeck": true
  },
  {
    "id": "b742b",
    "name": "Boeing 747-200B",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 398,
    "cabinUnits": 398,
    "defaultLavs": 9,
    "rangeKm": 12700,
    "speedKmh": 895,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 13.8,
    "climbFuelL": 4550,
    "cargoTon": 18,
    "pilotsPerSet": 3,
    "cabinPerSet": 10,
    "minRunwayM": 3200,
    "turnaroundMin": 86,
    "listPrice": 225000000,
    "monthlyLease": 922500,
    "wetLeaseWeekly": 405000,
    "maintPerFh": 2479,
    "crewPerFh": 2072,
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
      "doubleDeck": "hump",
      "layoutLabel": "3-4-3 / 2-2"
    },
    "compatibleEngines": [
      "pw4000_jt9d",
      "cf6_50_80",
      "rb211_524"
    ],
    "inProductionFrom": 1971,
    "inProductionTo": 1991,
    "familyId": "b747_cl",
    "ccqGroup": "B747-Classic",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 377842,
    "oewKg": 174000,
    "maxFuelKg": 160500,
    "maxPayloadKg": 72000,
    "doubleDeck": true,
    "p2fTargetId": "b742f"
  },
  {
    "id": "b743",
    "name": "Boeing 747-300",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 412,
    "cabinUnits": 412,
    "defaultLavs": 10,
    "rangeKm": 12400,
    "speedKmh": 907,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 13.4,
    "climbFuelL": 4450,
    "cargoTon": 18.5,
    "pilotsPerSet": 3,
    "cabinPerSet": 11,
    "minRunwayM": 3200,
    "turnaroundMin": 86,
    "listPrice": 245000000,
    "monthlyLease": 1004500,
    "wetLeaseWeekly": 441000,
    "maintPerFh": 2479,
    "crewPerFh": 2130,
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
      "doubleDeck": "hump",
      "layoutLabel": "3-4-3 / 2-2"
    },
    "compatibleEngines": [
      "pw4000_jt9d",
      "cf6_50_80",
      "rb211_524"
    ],
    "inProductionFrom": 1983,
    "inProductionTo": 1990,
    "familyId": "b747_cl",
    "ccqGroup": "B747-Classic",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 377842,
    "oewKg": 178100,
    "maxFuelKg": 160500,
    "maxPayloadKg": 72000,
    "doubleDeck": true
  },
  {
    "id": "b744",
    "name": "Boeing 747-400",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 416,
    "cabinUnits": 416,
    "defaultLavs": 10,
    "rangeKm": 13450,
    "speedKmh": 913,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 11.8,
    "climbFuelL": 4150,
    "cargoTon": 19,
    "pilotsPerSet": 3,
    "cabinPerSet": 11,
    "minRunwayM": 3018,
    "turnaroundMin": 86,
    "listPrice": 266000000,
    "monthlyLease": 1090600,
    "wetLeaseWeekly": 478800,
    "maintPerFh": 2585,
    "crewPerFh": 2147,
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
      "doubleDeck": "hump",
      "layoutLabel": "3-4-3 / 2-2"
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d",
      "rb211_524"
    ],
    "inProductionFrom": 1989,
    "inProductionTo": 2005,
    "familyId": "b747",
    "ccqGroup": "B747",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 396890,
    "oewKg": 180985,
    "maxFuelKg": 174000,
    "maxPayloadKg": 70490,
    "doubleDeck": true,
    "p2fTargetId": "b744bcf"
  },
  {
    "id": "b744d",
    "name": "Boeing 747-400D (Domestic)",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 568,
    "cabinUnits": 568,
    "defaultLavs": 14,
    "rangeKm": 2905,
    "speedKmh": 907,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 11.4,
    "climbFuelL": 4000,
    "cargoTon": 12,
    "pilotsPerSet": 2,
    "cabinPerSet": 15,
    "minRunwayM": 2750,
    "turnaroundMin": 82,
    "listPrice": 248000000,
    "monthlyLease": 1016800,
    "wetLeaseWeekly": 446400,
    "maintPerFh": 1917,
    "crewPerFh": 2566,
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
      "doubleDeck": "hump",
      "layoutLabel": "3-4-3 / 2-2"
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1991,
    "inProductionTo": 1995,
    "familyId": "b747",
    "ccqGroup": "B747",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 276691,
    "oewKg": 164382,
    "maxFuelKg": 73000,
    "maxPayloadKg": 68000,
    "doubleDeck": true
  },
  {
    "id": "b744er",
    "name": "Boeing 747-400ER",
    "manufacturer": "Boeing",
    "category": "wide",
    "maxSeats": 416,
    "cabinUnits": 416,
    "defaultLavs": 10,
    "rangeKm": 14205,
    "speedKmh": 913,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 12.05,
    "climbFuelL": 4220,
    "cargoTon": 20,
    "pilotsPerSet": 3,
    "cabinPerSet": 11,
    "minRunwayM": 3150,
    "turnaroundMin": 88,
    "listPrice": 282000000,
    "monthlyLease": 1156200,
    "wetLeaseWeekly": 507600,
    "maintPerFh": 2433,
    "crewPerFh": 2147,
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
      "doubleDeck": "hump",
      "layoutLabel": "3-4-3 / 2-2"
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 2002,
    "inProductionTo": 2009,
    "familyId": "b747",
    "ccqGroup": "B747",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 412770,
    "oewKg": 184567,
    "maxFuelKg": 193800,
    "maxPayloadKg": 70000,
    "doubleDeck": true
  },
  {
    "id": "dc10_10",
    "name": "McDonnell Douglas DC-10-10",
    "manufacturer": "McDonnell Douglas",
    "category": "wide",
    "maxSeats": 270,
    "cabinUnits": 270,
    "defaultLavs": 6,
    "rangeKm": 6115,
    "speedKmh": 876,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 9.6,
    "climbFuelL": 3380,
    "cargoTon": 12,
    "pilotsPerSet": 2,
    "cabinPerSet": 7,
    "minRunwayM": 2620,
    "turnaroundMin": 62,
    "listPrice": 128000000,
    "monthlyLease": 524800,
    "wetLeaseWeekly": 230400,
    "maintPerFh": 1464,
    "crewPerFh": 1314,
    "crewCount": 9,
    "cabinLayout": {
      "ecoCols": [
        2,
        5,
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
      "layoutLabel": "2-5-2"
    },
    "compatibleEngines": [
      "cf6_50_80"
    ],
    "inProductionFrom": 1971,
    "inProductionTo": 1981,
    "familyId": "dc10_md11",
    "ccqGroup": "DC10/MD11",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 195045,
    "oewKg": 108940,
    "maxFuelKg": 66000,
    "maxPayloadKg": 40500
  },
  {
    "id": "dc10_30",
    "name": "McDonnell Douglas DC-10-30",
    "manufacturer": "McDonnell Douglas",
    "category": "wide",
    "maxSeats": 290,
    "cabinUnits": 290,
    "defaultLavs": 7,
    "rangeKm": 10010,
    "speedKmh": 876,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 10.1,
    "climbFuelL": 3540,
    "cargoTon": 14,
    "pilotsPerSet": 2,
    "cabinPerSet": 8,
    "minRunwayM": 2950,
    "turnaroundMin": 64,
    "listPrice": 152000000,
    "monthlyLease": 623200,
    "wetLeaseWeekly": 273600,
    "maintPerFh": 1821,
    "crewPerFh": 1398,
    "crewCount": 10,
    "cabinLayout": {
      "ecoCols": [
        2,
        5,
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
      "layoutLabel": "2-5-2"
    },
    "compatibleEngines": [
      "cf6_50_80"
    ],
    "inProductionFrom": 1972,
    "inProductionTo": 1989,
    "familyId": "dc10_md11",
    "ccqGroup": "DC10/MD11",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 259455,
    "oewKg": 120742,
    "maxFuelKg": 110600,
    "maxPayloadKg": 47000,
    "p2fTargetId": "dc10_30f"
  },
  {
    "id": "md11",
    "name": "McDonnell Douglas MD-11",
    "manufacturer": "McDonnell Douglas",
    "category": "wide",
    "maxSeats": 293,
    "cabinUnits": 293,
    "defaultLavs": 7,
    "rangeKm": 12655,
    "speedKmh": 876,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 9.75,
    "climbFuelL": 3440,
    "cargoTon": 15.5,
    "pilotsPerSet": 3,
    "cabinPerSet": 8,
    "minRunwayM": 3000,
    "turnaroundMin": 65,
    "listPrice": 184000000,
    "monthlyLease": 754400,
    "wetLeaseWeekly": 331200,
    "maintPerFh": 1969,
    "crewPerFh": 1631,
    "crewCount": 11,
    "cabinLayout": {
      "ecoCols": [
        2,
        5,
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
      "layoutLabel": "2-5-2"
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1990,
    "inProductionTo": 2000,
    "familyId": "dc10_md11",
    "ccqGroup": "DC10/MD11",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 285990,
    "oewKg": 128808,
    "maxFuelKg": 117500,
    "maxPayloadKg": 52632,
    "p2fTargetId": "md11f"
  },
  {
    "id": "l1011_5",
    "name": "Lockheed L-1011-500 TriStar",
    "manufacturer": "Lockheed",
    "category": "wide",
    "maxSeats": 250,
    "cabinUnits": 250,
    "defaultLavs": 6,
    "rangeKm": 9905,
    "speedKmh": 895,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 9.95,
    "climbFuelL": 3500,
    "cargoTon": 11.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 7,
    "minRunwayM": 2850,
    "turnaroundMin": 62,
    "listPrice": 138000000,
    "monthlyLease": 565800,
    "wetLeaseWeekly": 248400,
    "maintPerFh": 1665,
    "crewPerFh": 1230,
    "crewCount": 9,
    "cabinLayout": {
      "ecoCols": [
        2,
        5,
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
      "layoutLabel": "2-5-2"
    },
    "compatibleEngines": [
      "rb211_524"
    ],
    "inProductionFrom": 1979,
    "inProductionTo": 1984,
    "familyId": "l1011",
    "ccqGroup": "L-1011",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 231332,
    "oewKg": 111312,
    "maxFuelKg": 96000,
    "maxPayloadKg": 38000,
    "p2fTargetId": "l1011f"
  },
  {
    "id": "il96_3",
    "name": "Ilyushin IL-96-300",
    "manufacturer": "Ilyushin",
    "category": "wide",
    "maxSeats": 262,
    "cabinUnits": 262,
    "defaultLavs": 6,
    "rangeKm": 11500,
    "speedKmh": 870,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 10.4,
    "climbFuelL": 3680,
    "cargoTon": 13,
    "pilotsPerSet": 2,
    "cabinPerSet": 7,
    "minRunwayM": 2600,
    "turnaroundMin": 64,
    "listPrice": 126000000,
    "monthlyLease": 516600,
    "wetLeaseWeekly": 226800,
    "maintPerFh": 1769,
    "crewPerFh": 1280,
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
    },
    "compatibleEngines": [
      "ps90a_wide"
    ],
    "inProductionFrom": 1992,
    "inProductionTo": null,
    "familyId": "il96",
    "ccqGroup": "IL-96",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 250000,
    "oewKg": 120400,
    "maxFuelKg": 121000,
    "maxPayloadKg": 40000
  },
  {
    "id": "concorde",
    "name": "Aérospatiale/BAC Concorde",
    "manufacturer": "Aérospatiale/BAC",
    "category": "wide",
    "maxSeats": 100,
    "cabinUnits": 100,
    "defaultLavs": 2,
    "rangeKm": 7222,
    "speedKmh": 2179,
    "cruiseAltFt": 60000,
    "fuelBurnPerKm": 25.6,
    "climbFuelL": 6800,
    "cargoTon": 0.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 3,
    "minRunwayM": 3400,
    "turnaroundMin": 60,
    "listPrice": 265000000,
    "monthlyLease": 1086500,
    "wetLeaseWeekly": 477000,
    "maintPerFh": 4208,
    "crewPerFh": 600,
    "crewCount": 5,
    "cabinLayout": {
      "ecoCols": [
        2,
        2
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
      "layoutLabel": "2-2"
    },
    "compatibleEngines": [
      "olympus_593"
    ],
    "inProductionFrom": 1976,
    "inProductionTo": 2003,
    "familyId": "concorde",
    "ccqGroup": "Concorde",
    "silhouetteType": "supersonic",
    "engineCount": 4,
    "mtowKg": 185070,
    "oewKg": 78700,
    "maxFuelKg": 95680,
    "maxPayloadKg": 13380
  },
  {
    "id": "c208f",
    "name": "Cessna 208B Super Cargomaster",
    "manufacturer": "Cessna",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 1980,
    "speedKmh": 344,
    "cruiseAltFt": 15000,
    "fuelBurnPerKm": 0.56,
    "climbFuelL": 60,
    "cargoTon": 2.1,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 600,
    "turnaroundMin": 18,
    "listPrice": 2900000,
    "monthlyLease": 13340,
    "wetLeaseWeekly": 5800,
    "maintPerFh": 402,
    "crewPerFh": 249,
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
    },
    "compatibleEngines": [
      "cf_pt6a"
    ],
    "inProductionFrom": 1986,
    "inProductionTo": null,
    "familyId": "caravan",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_high",
    "engineCount": 1,
    "mtowKg": 3995,
    "oewKg": 2040,
    "maxFuelKg": 1010,
    "maxPayloadKg": 2100,
    "steepApproach": true
  },
  {
    "id": "dhc6f",
    "name": "DHC-6-400F Utility Cargo",
    "manufacturer": "De Havilland",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 1480,
    "speedKmh": 338,
    "cruiseAltFt": 15000,
    "fuelBurnPerKm": 0.68,
    "climbFuelL": 72,
    "cargoTon": 2.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 550,
    "turnaroundMin": 20,
    "listPrice": 7200000,
    "monthlyLease": 33120,
    "wetLeaseWeekly": 14400,
    "maintPerFh": 412,
    "crewPerFh": 253,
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
    },
    "compatibleEngines": [
      "cf_pt6a"
    ],
    "inProductionFrom": 1980,
    "inProductionTo": null,
    "familyId": "twino",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 5670,
    "oewKg": 2950,
    "maxFuelKg": 1140,
    "maxPayloadKg": 2400,
    "steepApproach": true
  },
  {
    "id": "c408f",
    "name": "Cessna 408F SkyCourier Freight",
    "manufacturer": "Cessna",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 1668,
    "speedKmh": 389,
    "cruiseAltFt": 20000,
    "fuelBurnPerKm": 0.85,
    "climbFuelL": 95,
    "cargoTon": 2.7,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 950,
    "turnaroundMin": 22,
    "listPrice": 7600000,
    "monthlyLease": 34960,
    "wetLeaseWeekly": 15200,
    "maintPerFh": 188,
    "crewPerFh": 259,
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
    },
    "compatibleEngines": [
      "cf_pt6a"
    ],
    "inProductionFrom": 2022,
    "inProductionTo": null,
    "familyId": "c408",
    "ccqGroup": "STOL-Utility",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 8618,
    "oewKg": 4650,
    "maxFuelKg": 2150,
    "maxPayloadKg": 2720
  },
  {
    "id": "s340f",
    "name": "Saab 340AF",
    "manufacturer": "Saab",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 1730,
    "speedKmh": 523,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.18,
    "climbFuelL": 165,
    "cargoTon": 3.8,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1290,
    "turnaroundMin": 26,
    "listPrice": 9500000,
    "monthlyLease": 43700,
    "wetLeaseWeekly": 19000,
    "maintPerFh": 213,
    "crewPerFh": 269,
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
    },
    "compatibleEngines": [
      "cf_pw127f"
    ],
    "inProductionFrom": 1998,
    "inProductionTo": 2022,
    "familyId": "saab",
    "ccqGroup": "Saab-340/2000",
    "silhouetteType": "turboprop_low",
    "engineCount": 2,
    "mtowKg": 13155,
    "oewKg": 7700,
    "maxFuelKg": 2580,
    "maxPayloadKg": 3800
  },
  {
    "id": "atr42f",
    "name": "ATR 42-300F",
    "manufacturer": "ATR",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 1550,
    "speedKmh": 530,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.46,
    "climbFuelL": 215,
    "cargoTon": 5.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1165,
    "turnaroundMin": 28,
    "listPrice": 14000000,
    "monthlyLease": 64400,
    "wetLeaseWeekly": 28000,
    "maintPerFh": 243,
    "crewPerFh": 281,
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
    },
    "compatibleEngines": [
      "cf_pw127f"
    ],
    "inProductionFrom": 1996,
    "inProductionTo": 2020,
    "familyId": "atr_42_72",
    "ccqGroup": "ATR-42/72",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 18600,
    "oewKg": 10800,
    "maxFuelKg": 4500,
    "maxPayloadKg": 5400
  },
  {
    "id": "atr72f",
    "name": "ATR 72-600F",
    "manufacturer": "ATR",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 1665,
    "speedKmh": 510,
    "cruiseAltFt": 25000,
    "fuelBurnPerKm": 1.82,
    "climbFuelL": 305,
    "cargoTon": 9.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1220,
    "turnaroundMin": 32,
    "listPrice": 24500000,
    "monthlyLease": 112700,
    "wetLeaseWeekly": 49000,
    "maintPerFh": 268,
    "crewPerFh": 291,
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
    },
    "compatibleEngines": [
      "cf_pw127f"
    ],
    "inProductionFrom": 2020,
    "inProductionTo": null,
    "familyId": "atr_42_72",
    "ccqGroup": "ATR-42/72",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 23000,
    "oewKg": 12500,
    "maxFuelKg": 5000,
    "maxPayloadKg": 9200
  },
  {
    "id": "q400pf",
    "name": "Dash 8-Q400PF",
    "manufacturer": "De Havilland",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 2040,
    "speedKmh": 667,
    "cruiseAltFt": 27000,
    "fuelBurnPerKm": 2.06,
    "climbFuelL": 350,
    "cargoTon": 10,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1402,
    "turnaroundMin": 34,
    "listPrice": 27000000,
    "monthlyLease": 124200,
    "wetLeaseWeekly": 54000,
    "maintPerFh": 304,
    "crewPerFh": 306,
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
    },
    "compatibleEngines": [
      "cf_pw127f"
    ],
    "inProductionFrom": 2020,
    "inProductionTo": null,
    "familyId": "dash8",
    "ccqGroup": "Dash8",
    "silhouetteType": "turboprop_high",
    "engineCount": 2,
    "mtowKg": 29574,
    "oewKg": 16500,
    "maxFuelKg": 5318,
    "maxPayloadKg": 10000
  },
  {
    "id": "crj200sf",
    "name": "Bombardier CRJ-200SF",
    "manufacturer": "Bombardier",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3100,
    "speedKmh": 786,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 1.94,
    "climbFuelL": 365,
    "cargoTon": 6.7,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1920,
    "turnaroundMin": 34,
    "listPrice": 18000000,
    "monthlyLease": 82800,
    "wetLeaseWeekly": 36000,
    "maintPerFh": 274,
    "crewPerFh": 293,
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
    },
    "compatibleEngines": [
      "cf_cf34f"
    ],
    "inProductionFrom": 2015,
    "inProductionTo": null,
    "familyId": "crj",
    "ccqGroup": "CRJ",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 24040,
    "oewKg": 12800,
    "maxFuelKg": 6489,
    "maxPayloadKg": 6700
  },
  {
    "id": "c909f",
    "name": "COMAC C909F Freighter",
    "manufacturer": "COMAC",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3650,
    "speedKmh": 828,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.64,
    "climbFuelL": 535,
    "cargoTon": 10.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1750,
    "turnaroundMin": 36,
    "listPrice": 34000000,
    "monthlyLease": 156400,
    "wetLeaseWeekly": 68000,
    "maintPerFh": 382,
    "crewPerFh": 337,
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
    },
    "compatibleEngines": [
      "cf_cf34f"
    ],
    "inProductionFrom": 2023,
    "inProductionTo": null,
    "familyId": "c909",
    "ccqGroup": "C909",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 43500,
    "oewKg": 23200,
    "maxFuelKg": 10386,
    "maxPayloadKg": 10200
  },
  {
    "id": "bae146qt",
    "name": "BAe 146-300QT Quiet Trader",
    "manufacturer": "BAe",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 2815,
    "speedKmh": 750,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 3.08,
    "climbFuelL": 630,
    "cargoTon": 11.2,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1280,
    "turnaroundMin": 34,
    "listPrice": 20000000,
    "monthlyLease": 92000,
    "wetLeaseWeekly": 40000,
    "maintPerFh": 626,
    "crewPerFh": 338,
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
    },
    "compatibleEngines": [
      "lf507_steep"
    ],
    "inProductionFrom": 1989,
    "inProductionTo": 2001,
    "familyId": "bae146",
    "ccqGroup": "BAe146/RJ",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 44225,
    "oewKg": 22800,
    "maxFuelKg": 9360,
    "maxPayloadKg": 11200,
    "steepApproach": true
  },
  {
    "id": "e190f",
    "name": "Embraer E190F",
    "manufacturer": "Embraer",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 4260,
    "speedKmh": 829,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.72,
    "climbFuelL": 555,
    "cargoTon": 13.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2056,
    "turnaroundMin": 38,
    "listPrice": 36000000,
    "monthlyLease": 165600,
    "wetLeaseWeekly": 72000,
    "maintPerFh": 428,
    "crewPerFh": 355,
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
    },
    "compatibleEngines": [
      "cf_cf34f"
    ],
    "inProductionFrom": 2024,
    "inProductionTo": null,
    "familyId": "ejet",
    "ccqGroup": "E-Jet/E2",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 51800,
    "oewKg": 26100,
    "maxFuelKg": 12971,
    "maxPayloadKg": 13500
  },
  {
    "id": "e195f",
    "name": "Embraer E195F",
    "manufacturer": "Embraer",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3889,
    "speedKmh": 829,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 2.84,
    "climbFuelL": 580,
    "cargoTon": 14.3,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2179,
    "turnaroundMin": 40,
    "listPrice": 39000000,
    "monthlyLease": 179400,
    "wetLeaseWeekly": 78000,
    "maintPerFh": 431,
    "crewPerFh": 356,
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
    },
    "compatibleEngines": [
      "cf_cf34f"
    ],
    "inProductionFrom": 2024,
    "inProductionTo": null,
    "familyId": "ejet",
    "ccqGroup": "E-Jet/E2",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 52290,
    "oewKg": 26900,
    "maxFuelKg": 12971,
    "maxPayloadKg": 14300
  },
  {
    "id": "dc9_30f",
    "name": "McDonnell Douglas DC-9-30F",
    "manufacturer": "McDonnell Douglas",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 2950,
    "speedKmh": 898,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 4.3,
    "climbFuelL": 970,
    "cargoTon": 15.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1950,
    "turnaroundMin": 42,
    "listPrice": 19000000,
    "monthlyLease": 87400,
    "wetLeaseWeekly": 38000,
    "maintPerFh": 652,
    "crewPerFh": 349,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1969,
    "inProductionTo": 1995,
    "familyId": "dc9_md",
    "ccqGroup": "DC9/MD80/717",
    "silhouetteType": "regional_ttail",
    "engineCount": 2,
    "mtowKg": 49000,
    "oewKg": 24100,
    "maxFuelKg": 11100,
    "maxPayloadKg": 15600
  },
  {
    "id": "b727_2f",
    "name": "Boeing 727-200F",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 4400,
    "speedKmh": 917,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 5.4,
    "climbFuelL": 1240,
    "cargoTon": 24,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2500,
    "turnaroundMin": 48,
    "listPrice": 22000000,
    "monthlyLease": 101200,
    "wetLeaseWeekly": 44000,
    "maintPerFh": 908,
    "crewPerFh": 451,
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
    },
    "compatibleEngines": [
      "jt8d_classic"
    ],
    "inProductionFrom": 1982,
    "inProductionTo": 2002,
    "familyId": "b727",
    "ccqGroup": "B727",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 95028,
    "oewKg": 42500,
    "maxFuelKg": 25000,
    "maxPayloadKg": 24000
  },
  {
    "id": "b733sf",
    "name": "Boeing 737-300SF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3800,
    "speedKmh": 796,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 3.52,
    "climbFuelL": 855,
    "cargoTon": 19.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1950,
    "turnaroundMin": 44,
    "listPrice": 24000000,
    "monthlyLease": 110400,
    "wetLeaseWeekly": 48000,
    "maintPerFh": 489,
    "crewPerFh": 380,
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 1999,
    "inProductionTo": 2022,
    "familyId": "b737_cl",
    "ccqGroup": "B737-Classic",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 62820,
    "oewKg": 30800,
    "maxFuelKg": 16170,
    "maxPayloadKg": 19500
  },
  {
    "id": "b734sf",
    "name": "Boeing 737-400SF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3815,
    "speedKmh": 796,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 3.7,
    "climbFuelL": 910,
    "cargoTon": 21,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2180,
    "turnaroundMin": 46,
    "listPrice": 28000000,
    "monthlyLease": 128800,
    "wetLeaseWeekly": 56000,
    "maintPerFh": 518,
    "crewPerFh": 391,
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 2005,
    "inProductionTo": 2024,
    "familyId": "b737_cl",
    "ccqGroup": "B737-Classic",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 68040,
    "oewKg": 31900,
    "maxFuelKg": 16170,
    "maxPayloadKg": 21000
  },
  {
    "id": "b734qc",
    "name": "Boeing 737-400F QC",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3750,
    "speedKmh": 796,
    "cruiseAltFt": 35000,
    "fuelBurnPerKm": 3.72,
    "climbFuelL": 915,
    "cargoTon": 20.4,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2180,
    "turnaroundMin": 45,
    "listPrice": 29000000,
    "monthlyLease": 133400,
    "wetLeaseWeekly": 58000,
    "maintPerFh": 518,
    "crewPerFh": 391,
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 2002,
    "inProductionTo": 2018,
    "familyId": "b737_cl",
    "ccqGroup": "B737-Classic",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 68040,
    "oewKg": 32200,
    "maxFuelKg": 16170,
    "maxPayloadKg": 20400
  },
  {
    "id": "b737bdsf",
    "name": "Boeing 737-700BDSF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 4630,
    "speedKmh": 838,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 3.16,
    "climbFuelL": 825,
    "cargoTon": 20,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 1900,
    "turnaroundMin": 44,
    "listPrice": 34000000,
    "monthlyLease": 156400,
    "wetLeaseWeekly": 68000,
    "maintPerFh": 529,
    "crewPerFh": 396,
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_eco",
      "cn_quiet"
    ],
    "inProductionFrom": 2017,
    "inProductionTo": null,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 70080,
    "oewKg": 36500,
    "maxFuelKg": 20894,
    "maxPayloadKg": 20000
  },
  {
    "id": "b738sf",
    "name": "Boeing 737-800SF (AEI)",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3750,
    "speedKmh": 840,
    "cruiseAltFt": 36000,
    "fuelBurnPerKm": 3.48,
    "climbFuelL": 935,
    "cargoTon": 23.9,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2100,
    "turnaroundMin": 48,
    "listPrice": 41000000,
    "monthlyLease": 188600,
    "wetLeaseWeekly": 82000,
    "maintPerFh": 579,
    "crewPerFh": 416,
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_eco",
      "cn_quiet"
    ],
    "inProductionFrom": 2019,
    "inProductionTo": null,
    "familyId": "b737_fam",
    "ccqGroup": "B737-NG/MAX",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 79016,
    "oewKg": 39600,
    "maxFuelKg": 20894,
    "maxPayloadKg": 23900
  },
  {
    "id": "a320_p2fl",
    "name": "Airbus A320P2F (Lite)",
    "manufacturer": "Airbus",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3700,
    "speedKmh": 828,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.3,
    "climbFuelL": 880,
    "cargoTon": 20.5,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2050,
    "turnaroundMin": 45,
    "listPrice": 36000000,
    "monthlyLease": 165600,
    "wetLeaseWeekly": 72000,
    "maintPerFh": 573,
    "crewPerFh": 413,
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 2022,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 78000,
    "oewKg": 40900,
    "maxFuelKg": 19159,
    "maxPayloadKg": 20500
  },
  {
    "id": "a321pcf",
    "name": "Airbus A321-200PCF",
    "manufacturer": "Airbus",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3797,
    "speedKmh": 828,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 3.68,
    "climbFuelL": 985,
    "cargoTon": 28,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2200,
    "turnaroundMin": 50,
    "listPrice": 48000000,
    "monthlyLease": 220800,
    "wetLeaseWeekly": 96000,
    "maintPerFh": 659,
    "crewPerFh": 448,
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 2021,
    "inProductionTo": null,
    "familyId": "a320_fam",
    "ccqGroup": "A320-Family",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 93500,
    "oewKg": 46300,
    "maxFuelKg": 24050,
    "maxPayloadKg": 28000
  },
  {
    "id": "tu204c",
    "name": "Tupolev Tu-204C",
    "manufacturer": "Tupolev",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 3800,
    "speedKmh": 850,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 4.15,
    "climbFuelL": 1070,
    "cargoTon": 30,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2250,
    "turnaroundMin": 52,
    "listPrice": 46000000,
    "monthlyLease": 211600,
    "wetLeaseWeekly": 92000,
    "maintPerFh": 737,
    "crewPerFh": 479,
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
    },
    "compatibleEngines": [
      "d30ku_ps90a"
    ],
    "inProductionFrom": 2000,
    "inProductionTo": null,
    "familyId": "tu204",
    "ccqGroup": "Tu-204",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 107500,
    "oewKg": 54000,
    "maxFuelKg": 32700,
    "maxPayloadKg": 30000
  },
  {
    "id": "b752sf",
    "name": "Boeing 757-200SF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 5834,
    "speedKmh": 850,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 4.28,
    "climbFuelL": 1290,
    "cargoTon": 32.7,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2200,
    "turnaroundMin": 54,
    "listPrice": 52000000,
    "monthlyLease": 239200,
    "wetLeaseWeekly": 104000,
    "maintPerFh": 783,
    "crewPerFh": 497,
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 2003,
    "inProductionTo": 2024,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 115680,
    "oewKg": 53600,
    "maxFuelKg": 34820,
    "maxPayloadKg": 32700
  },
  {
    "id": "b753pcf",
    "name": "Boeing 757-300PCF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 5100,
    "speedKmh": 850,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 4.55,
    "climbFuelL": 1370,
    "cargoTon": 38,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2400,
    "turnaroundMin": 58,
    "listPrice": 62000000,
    "monthlyLease": 285200,
    "wetLeaseWeekly": 124000,
    "maintPerFh": 827,
    "crewPerFh": 515,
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
    },
    "compatibleEngines": [
      "cn_std",
      "cn_quiet"
    ],
    "inProductionFrom": 2022,
    "inProductionTo": null,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "narrowbody",
    "engineCount": 2,
    "mtowKg": 123600,
    "oewKg": 60000,
    "maxFuelKg": 34820,
    "maxPayloadKg": 38000
  },
  {
    "id": "a310f",
    "name": "Airbus A310-300F",
    "manufacturer": "Airbus",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 5550,
    "speedKmh": 850,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 6.08,
    "climbFuelL": 2200,
    "cargoTon": 39,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2350,
    "turnaroundMin": 58,
    "listPrice": 86000000,
    "monthlyLease": 395600,
    "wetLeaseWeekly": 172000,
    "maintPerFh": 1051,
    "crewPerFh": 604,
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 1995,
    "inProductionTo": 2018,
    "familyId": "a300_310",
    "ccqGroup": "A300/A310",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 164000,
    "oewKg": 79500,
    "maxFuelKg": 60350,
    "maxPayloadKg": 39000
  },
  {
    "id": "a300f",
    "name": "Airbus A300-600RF",
    "manufacturer": "Airbus",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 4900,
    "speedKmh": 871,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 6.68,
    "climbFuelL": 2430,
    "cargoTon": 48,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2450,
    "turnaroundMin": 62,
    "listPrice": 118000000,
    "monthlyLease": 542800,
    "wetLeaseWeekly": 236000,
    "maintPerFh": 1334,
    "crewPerFh": 622,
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 1994,
    "inProductionTo": 2007,
    "familyId": "a300_310",
    "ccqGroup": "A300/A310",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 171700,
    "oewKg": 81900,
    "maxFuelKg": 54520,
    "maxPayloadKg": 48000
  },
  {
    "id": "b762f",
    "name": "Boeing 767-200SF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 5930,
    "speedKmh": 851,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 5.72,
    "climbFuelL": 2110,
    "cargoTon": 45,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2350,
    "turnaroundMin": 60,
    "listPrice": 96000000,
    "monthlyLease": 441600,
    "wetLeaseWeekly": 192000,
    "maintPerFh": 1135,
    "crewPerFh": 638,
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 2008,
    "inProductionTo": null,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 179170,
    "oewKg": 78500,
    "maxFuelKg": 73350,
    "maxPayloadKg": 45000
  },
  {
    "id": "b763bcf",
    "name": "Boeing 767-300BCF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 6190,
    "speedKmh": 851,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 6.12,
    "climbFuelL": 2260,
    "cargoTon": 51.6,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2500,
    "turnaroundMin": 64,
    "listPrice": 128000000,
    "monthlyLease": 588800,
    "wetLeaseWeekly": 256000,
    "maintPerFh": 1178,
    "crewPerFh": 655,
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 2008,
    "inProductionTo": null,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 186880,
    "oewKg": 85000,
    "maxFuelKg": 73350,
    "maxPayloadKg": 51600
  },
  {
    "id": "b763bdsf",
    "name": "Boeing 767-300BDSF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 6050,
    "speedKmh": 851,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 6.14,
    "climbFuelL": 2270,
    "cargoTon": 52,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2500,
    "turnaroundMin": 64,
    "listPrice": 126000000,
    "monthlyLease": 579600,
    "wetLeaseWeekly": 252000,
    "maintPerFh": 1178,
    "crewPerFh": 655,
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 2009,
    "inProductionTo": null,
    "familyId": "b757_767",
    "ccqGroup": "B757/767-CCQ",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 186880,
    "oewKg": 84800,
    "maxFuelKg": 73350,
    "maxPayloadKg": 52000
  },
  {
    "id": "a332p2f",
    "name": "Airbus A330-200P2F",
    "manufacturer": "Airbus",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 7778,
    "speedKmh": 870,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 6.28,
    "climbFuelL": 2390,
    "cargoTon": 61,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2550,
    "turnaroundMin": 68,
    "listPrice": 178000000,
    "monthlyLease": 818800,
    "wetLeaseWeekly": 356000,
    "maintPerFh": 1434,
    "crewPerFh": 758,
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 233000,
    "oewKg": 111000,
    "maxFuelKg": 77970,
    "maxPayloadKg": 61000
  },
  {
    "id": "a333_242f",
    "name": "Airbus A330-300P2F (242t)",
    "manufacturer": "Airbus",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 7400,
    "speedKmh": 870,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 6.62,
    "climbFuelL": 2510,
    "cargoTon": 63,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2720,
    "turnaroundMin": 68,
    "listPrice": 204000000,
    "monthlyLease": 938400,
    "wetLeaseWeekly": 408000,
    "maintPerFh": 1484,
    "crewPerFh": 778,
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 2021,
    "inProductionTo": null,
    "familyId": "a330_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 242000,
    "oewKg": 114000,
    "maxFuelKg": 77970,
    "maxPayloadKg": 63000
  },
  {
    "id": "a343f",
    "name": "Airbus A340-300F (P2F)",
    "manufacturer": "Airbus",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 7900,
    "speedKmh": 871,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 8.9,
    "climbFuelL": 3230,
    "cargoTon": 68,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 3000,
    "turnaroundMin": 74,
    "listPrice": 175000000,
    "monthlyLease": 805000,
    "wetLeaseWeekly": 350000,
    "maintPerFh": 1676,
    "crewPerFh": 854,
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
    },
    "compatibleEngines": [
      "cfm56_5c"
    ],
    "inProductionFrom": 2019,
    "inProductionTo": null,
    "familyId": "a340_fam",
    "ccqGroup": "A330/A340/A350",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 276500,
    "oewKg": 122000,
    "maxFuelKg": 118000,
    "maxPayloadKg": 68000
  },
  {
    "id": "dc8_73f",
    "name": "Douglas DC-8-73F",
    "manufacturer": "McDonnell Douglas",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 7400,
    "speedKmh": 860,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 8.15,
    "climbFuelL": 2950,
    "cargoTon": 48,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2950,
    "turnaroundMin": 68,
    "listPrice": 62000000,
    "monthlyLease": 285200,
    "wetLeaseWeekly": 124000,
    "maintPerFh": 1275,
    "crewPerFh": 598,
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
    },
    "compatibleEngines": [
      "cfm56_5c"
    ],
    "inProductionFrom": 1982,
    "inProductionTo": 1995,
    "familyId": "dc8",
    "ccqGroup": "DC-8",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 161025,
    "oewKg": 72500,
    "maxFuelKg": 71000,
    "maxPayloadKg": 48000
  },
  {
    "id": "l1011f",
    "name": "Lockheed L-1011-200F",
    "manufacturer": "Lockheed",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 6480,
    "speedKmh": 895,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 9.85,
    "climbFuelL": 3460,
    "cargoTon": 55,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2850,
    "turnaroundMin": 72,
    "listPrice": 92000000,
    "monthlyLease": 423200,
    "wetLeaseWeekly": 184000,
    "maintPerFh": 1554,
    "crewPerFh": 710,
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
    },
    "compatibleEngines": [
      "rb211_524"
    ],
    "inProductionFrom": 1994,
    "inProductionTo": 2006,
    "familyId": "l1011",
    "ccqGroup": "L-1011",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 211374,
    "oewKg": 102000,
    "maxFuelKg": 72000,
    "maxPayloadKg": 55000
  },
  {
    "id": "dc10_30f",
    "name": "McDonnell Douglas DC-10-30F",
    "manufacturer": "McDonnell Douglas",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 6115,
    "speedKmh": 876,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 10.05,
    "climbFuelL": 3520,
    "cargoTon": 76,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2950,
    "turnaroundMin": 76,
    "listPrice": 134000000,
    "monthlyLease": 616400,
    "wetLeaseWeekly": 268000,
    "maintPerFh": 1842,
    "crewPerFh": 825,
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
    },
    "compatibleEngines": [
      "cf6_50_80"
    ],
    "inProductionFrom": 1982,
    "inProductionTo": 2002,
    "familyId": "dc10_md11",
    "ccqGroup": "DC10/MD11",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 263083,
    "oewKg": 111000,
    "maxFuelKg": 110600,
    "maxPayloadKg": 76000
  },
  {
    "id": "md11f",
    "name": "McDonnell Douglas MD-11F",
    "manufacturer": "McDonnell Douglas",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 7320,
    "speedKmh": 876,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 9.7,
    "climbFuelL": 3420,
    "cargoTon": 91,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 3000,
    "turnaroundMin": 80,
    "listPrice": 178000000,
    "monthlyLease": 818800,
    "wetLeaseWeekly": 356000,
    "maintPerFh": 1969,
    "crewPerFh": 876,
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
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 1991,
    "inProductionTo": 2000,
    "familyId": "dc10_md11",
    "ccqGroup": "DC10/MD11",
    "silhouetteType": "trijet",
    "engineCount": 3,
    "mtowKg": 285990,
    "oewKg": 112748,
    "maxFuelKg": 117500,
    "maxPayloadKg": 91000
  },
  {
    "id": "il96t",
    "name": "Ilyushin IL-96-400T",
    "manufacturer": "Ilyushin",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 5000,
    "speedKmh": 870,
    "cruiseAltFt": 38000,
    "fuelBurnPerKm": 10.6,
    "climbFuelL": 3720,
    "cargoTon": 92,
    "pilotsPerSet": 2,
    "cabinPerSet": 0,
    "minRunwayM": 2850,
    "turnaroundMin": 84,
    "listPrice": 148000000,
    "monthlyLease": 680800,
    "wetLeaseWeekly": 296000,
    "maintPerFh": 1640,
    "crewPerFh": 840,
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
    },
    "compatibleEngines": [
      "ps90a_wide"
    ],
    "inProductionFrom": 2009,
    "inProductionTo": null,
    "familyId": "il96",
    "ccqGroup": "IL-96",
    "silhouetteType": "quadjet",
    "engineCount": 4,
    "mtowKg": 270000,
    "oewKg": 116400,
    "maxFuelKg": 121000,
    "maxPayloadKg": 92000
  },
  {
    "id": "b773ersf",
    "name": "Boeing 777-300ERSF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 8240,
    "speedKmh": 905,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 8.22,
    "climbFuelL": 3160,
    "cargoTon": 101.6,
    "pilotsPerSet": 3,
    "cabinPerSet": 0,
    "minRunwayM": 3120,
    "turnaroundMin": 84,
    "listPrice": 265000000,
    "monthlyLease": 1219000,
    "wetLeaseWeekly": 530000,
    "maintPerFh": 2093,
    "crewPerFh": 1021,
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_hi",
      "cw_quiet"
    ],
    "inProductionFrom": 2024,
    "inProductionTo": null,
    "familyId": "b777_classic",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 351534,
    "oewKg": 149000,
    "maxFuelKg": 145538,
    "maxPayloadKg": 101600
  },
  {
    "id": "b777f_lr",
    "name": "Boeing 777F (Extended Range)",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 9800,
    "speedKmh": 905,
    "cruiseAltFt": 40000,
    "fuelBurnPerKm": 8.14,
    "climbFuelL": 3170,
    "cargoTon": 98,
    "pilotsPerSet": 3,
    "cabinPerSet": 0,
    "minRunwayM": 3050,
    "turnaroundMin": 82,
    "listPrice": 358000000,
    "monthlyLease": 1646800,
    "wetLeaseWeekly": 716000,
    "maintPerFh": 2072,
    "crewPerFh": 1013,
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
    },
    "compatibleEngines": [
      "cw_hi",
      "cw_quiet"
    ],
    "inProductionFrom": 2018,
    "inProductionTo": null,
    "familyId": "b777_classic",
    "ccqGroup": "B777/B787",
    "silhouetteType": "widebody_twin",
    "engineCount": 2,
    "mtowKg": 347815,
    "oewKg": 144500,
    "maxFuelKg": 149000,
    "maxPayloadKg": 98000
  },
  {
    "id": "b742f",
    "name": "Boeing 747-200F",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 6600,
    "speedKmh": 895,
    "cruiseAltFt": 37000,
    "fuelBurnPerKm": 13.7,
    "climbFuelL": 4500,
    "cargoTon": 112,
    "pilotsPerSet": 3,
    "cabinPerSet": 0,
    "minRunwayM": 3200,
    "turnaroundMin": 92,
    "listPrice": 185000000,
    "monthlyLease": 851000,
    "wetLeaseWeekly": 370000,
    "maintPerFh": 2479,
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
    },
    "compatibleEngines": [
      "pw4000_jt9d",
      "cf6_50_80",
      "rb211_524"
    ],
    "inProductionFrom": 1972,
    "inProductionTo": 1991,
    "familyId": "b747_cl",
    "ccqGroup": "B747-Classic",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 377842,
    "oewKg": 155100,
    "maxFuelKg": 160500,
    "maxPayloadKg": 112000
  },
  {
    "id": "b744f",
    "name": "Boeing 747-400F",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 8230,
    "speedKmh": 908,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 11.75,
    "climbFuelL": 4120,
    "cargoTon": 112.6,
    "pilotsPerSet": 3,
    "cabinPerSet": 0,
    "minRunwayM": 3050,
    "turnaroundMin": 90,
    "listPrice": 260000000,
    "monthlyLease": 1196000,
    "wetLeaseWeekly": 520000,
    "maintPerFh": 2585,
    "crewPerFh": 1122,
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
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d",
      "rb211_524"
    ],
    "inProductionFrom": 1993,
    "inProductionTo": 2009,
    "familyId": "b747",
    "ccqGroup": "B747",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 396890,
    "oewKg": 164100,
    "maxFuelKg": 174000,
    "maxPayloadKg": 112600
  },
  {
    "id": "b744erf",
    "name": "Boeing 747-400ERF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 9200,
    "speedKmh": 908,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 11.95,
    "climbFuelL": 4200,
    "cargoTon": 112.8,
    "pilotsPerSet": 3,
    "cabinPerSet": 0,
    "minRunwayM": 3150,
    "turnaroundMin": 92,
    "listPrice": 278000000,
    "monthlyLease": 1278800,
    "wetLeaseWeekly": 556000,
    "maintPerFh": 2433,
    "crewPerFh": 1157,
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
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d"
    ],
    "inProductionFrom": 2002,
    "inProductionTo": 2009,
    "familyId": "b747",
    "ccqGroup": "B747",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 412770,
    "oewKg": 164382,
    "maxFuelKg": 193800,
    "maxPayloadKg": 112800
  },
  {
    "id": "b744bcf",
    "name": "Boeing 747-400BCF",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 7600,
    "speedKmh": 908,
    "cruiseAltFt": 39000,
    "fuelBurnPerKm": 11.9,
    "climbFuelL": 4180,
    "cargoTon": 113,
    "pilotsPerSet": 3,
    "cabinPerSet": 0,
    "minRunwayM": 3080,
    "turnaroundMin": 92,
    "listPrice": 224000000,
    "monthlyLease": 1030400,
    "wetLeaseWeekly": 448000,
    "maintPerFh": 2345,
    "crewPerFh": 1122,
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
    },
    "compatibleEngines": [
      "cf6_50_80",
      "pw4000_jt9d",
      "rb211_524"
    ],
    "inProductionFrom": 2005,
    "inProductionTo": 2020,
    "familyId": "b747",
    "ccqGroup": "B747",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 396890,
    "oewKg": 166000,
    "maxFuelKg": 174000,
    "maxPayloadKg": 113000
  },
  {
    "id": "b748f_er",
    "name": "Boeing 747-8F (Heavy Payload)",
    "manufacturer": "Boeing",
    "category": "cargo",
    "isFreighter": true,
    "maxSeats": 0,
    "cabinUnits": 0,
    "defaultLavs": 0,
    "rangeKm": 8130,
    "speedKmh": 908,
    "cruiseAltFt": 40000,
    "fuelBurnPerKm": 11.12,
    "climbFuelL": 3940,
    "cargoTon": 140,
    "pilotsPerSet": 3,
    "cabinPerSet": 0,
    "minRunwayM": 3180,
    "turnaroundMin": 96,
    "listPrice": 424000000,
    "monthlyLease": 1950400,
    "wetLeaseWeekly": 848000,
    "maintPerFh": 2627,
    "crewPerFh": 1235,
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
    },
    "compatibleEngines": [
      "cw_std",
      "cw_quiet"
    ],
    "inProductionFrom": 2016,
    "inProductionTo": 2023,
    "familyId": "b747",
    "ccqGroup": "B747",
    "silhouetteType": "double_deck",
    "engineCount": 4,
    "mtowKg": 447696,
    "oewKg": 197131,
    "maxFuelKg": 181300,
    "maxPayloadKg": 140000
  }
];

export const AIRCRAFT_MAP: Readonly<Record<string, AircraftType>> = (() => {
  const map: Record<string, AircraftType> = {};
  for (const tp of AIRCRAFT_TYPES) {
    map[tp.id] = tp;
  }
  return map;
})();

export function getAircraftById(id: string): AircraftType | undefined {
  return AIRCRAFT_MAP[id];
}

export function isAircraftInProduction(tp: AircraftType, year: number): boolean {
  if (year < tp.inProductionFrom) return false;
  if (tp.inProductionTo !== null && year > tp.inProductionTo) return false;
  return true;
}

export function getInProductionAircraft(year: number): AircraftType[] {
  return AIRCRAFT_TYPES.filter((tp) => isAircraftInProduction(tp, year));
}

export function getAircraftByFamily(familyId: string): AircraftType[] {
  return AIRCRAFT_TYPES.filter((tp) => tp.familyId === familyId);
}

export function getAircraftByCcqGroup(ccqGroup: string): AircraftType[] {
  return AIRCRAFT_TYPES.filter((tp) => tp.ccqGroup === ccqGroup);
}

export function getConvertibleP2FTargets(): AircraftType[] {
  return AIRCRAFT_TYPES.filter((tp) => typeof tp.p2fTargetId === "string" && !!AIRCRAFT_MAP[tp.p2fTargetId]);
}

export const AIRCRAFT_COUNT = AIRCRAFT_TYPES.length;
