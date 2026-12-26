window.FL = window.FL || {};

(function () {
  var COUNTRY_META = {
    TR: { gdp: 0.92, tour: 1.48, cur: 'TRY', clim: 'med' },
    GB: { gdp: 1.46, tour: 1.44, cur: 'GBP', clim: 'temp' },
    FR: { gdp: 1.38, tour: 1.60, cur: 'EUR', clim: 'temp' },
    DE: { gdp: 1.45, tour: 1.10, cur: 'EUR', clim: 'temp' },
    NL: { gdp: 1.44, tour: 1.30, cur: 'EUR', clim: 'temp' },
    ES: { gdp: 1.18, tour: 1.58, cur: 'EUR', clim: 'med' },
    IT: { gdp: 1.20, tour: 1.62, cur: 'EUR', clim: 'med' },
    CH: { gdp: 1.64, tour: 1.18, cur: 'CHF', clim: 'temp' },
    AT: { gdp: 1.36, tour: 1.24, cur: 'EUR', clim: 'temp' },
    GR: { gdp: 0.96, tour: 1.54, cur: 'EUR', clim: 'med' },
    PT: { gdp: 1.04, tour: 1.50, cur: 'EUR', clim: 'med' },
    BE: { gdp: 1.34, tour: 1.05, cur: 'EUR', clim: 'temp' },
    PL: { gdp: 0.98, tour: 0.96, cur: 'EUR', clim: 'temp' },
    CZ: { gdp: 1.06, tour: 1.35, cur: 'EUR', clim: 'temp' },
    HU: { gdp: 0.94, tour: 1.20, cur: 'EUR', clim: 'temp' },
    RO: { gdp: 0.84, tour: 0.82, cur: 'EUR', clim: 'temp' },
    BG: { gdp: 0.80, tour: 0.94, cur: 'EUR', clim: 'med' },
    HR: { gdp: 0.92, tour: 1.46, cur: 'EUR', clim: 'med' },
    RS: { gdp: 0.80, tour: 0.84, cur: 'EUR', clim: 'temp' },
    UA: { gdp: 0.62, tour: 0.72, cur: 'EUR', clim: 'temp' },
    SE: { gdp: 1.44, tour: 0.98, cur: 'EUR', clim: 'nordic' },
    NO: { gdp: 1.56, tour: 0.96, cur: 'EUR', clim: 'nordic' },
    DK: { gdp: 1.46, tour: 1.08, cur: 'EUR', clim: 'nordic' },
    FI: { gdp: 1.38, tour: 0.92, cur: 'EUR', clim: 'nordic' },
    IE: { gdp: 1.54, tour: 1.20, cur: 'EUR', clim: 'temp' },
    IS: { gdp: 1.48, tour: 1.50, cur: 'EUR', clim: 'nordic' },
    RU: { gdp: 0.86, tour: 0.85, cur: 'USD', clim: 'nordic' },
    US: { gdp: 1.58, tour: 1.32, cur: 'USD', clim: 'temp' },
    CA: { gdp: 1.38, tour: 1.08, cur: 'CAD', clim: 'nordic' },
    MX: { gdp: 0.78, tour: 1.28, cur: 'USD', clim: 'trop' },
    BR: { gdp: 0.76, tour: 1.04, cur: 'BRL', clim: 'south' },
    AR: { gdp: 0.68, tour: 1.18, cur: 'USD', clim: 'south' },
    CL: { gdp: 0.84, tour: 1.10, cur: 'USD', clim: 'south' },
    CO: { gdp: 0.60, tour: 0.98, cur: 'USD', clim: 'trop' },
    PE: { gdp: 0.58, tour: 1.16, cur: 'USD', clim: 'south' },
    PA: { gdp: 0.88, tour: 1.18, cur: 'USD', clim: 'trop' },
    DO: { gdp: 0.66, tour: 1.44, cur: 'USD', clim: 'trop' },
    AE: { gdp: 1.54, tour: 1.60, cur: 'AED', clim: 'desert' },
    QA: { gdp: 1.58, tour: 1.20, cur: 'AED', clim: 'desert' },
    SA: { gdp: 1.18, tour: 0.92, cur: 'AED', clim: 'desert' },
    KW: { gdp: 1.42, tour: 0.76, cur: 'AED', clim: 'desert' },
    OM: { gdp: 1.18, tour: 1.14, cur: 'AED', clim: 'desert' },
    BH: { gdp: 1.28, tour: 0.96, cur: 'AED', clim: 'desert' },
    EG: { gdp: 0.56, tour: 1.42, cur: 'USD', clim: 'desert' },
    IL: { gdp: 1.36, tour: 1.16, cur: 'USD', clim: 'med' },
    JO: { gdp: 0.64, tour: 1.08, cur: 'USD', clim: 'desert' },
    LB: { gdp: 0.60, tour: 0.94, cur: 'USD', clim: 'med' },
    IR: { gdp: 0.66, tour: 0.84, cur: 'USD', clim: 'desert' },
    IQ: { gdp: 0.62, tour: 0.64, cur: 'USD', clim: 'desert' },
    AZ: { gdp: 0.78, tour: 0.94, cur: 'USD', clim: 'temp' },
    GE: { gdp: 0.74, tour: 1.18, cur: 'USD', clim: 'temp' },
    KZ: { gdp: 0.86, tour: 0.82, cur: 'USD', clim: 'temp' },
    UZ: { gdp: 0.58, tour: 0.92, cur: 'USD', clim: 'desert' },
    PK: { gdp: 0.44, tour: 0.68, cur: 'USD', clim: 'desert' },
    MA: { gdp: 0.62, tour: 1.20, cur: 'EUR', clim: 'med' },
    TN: { gdp: 0.60, tour: 1.24, cur: 'EUR', clim: 'med' },
    DZ: { gdp: 0.62, tour: 0.68, cur: 'EUR', clim: 'med' },
    ZA: { gdp: 0.74, tour: 1.20, cur: 'USD', clim: 'south' },
    NG: { gdp: 0.44, tour: 0.54, cur: 'USD', clim: 'trop' },
    ET: { gdp: 0.38, tour: 0.70, cur: 'USD', clim: 'trop' },
    KE: { gdp: 0.46, tour: 1.14, cur: 'USD', clim: 'trop' },
    TZ: { gdp: 0.42, tour: 1.20, cur: 'USD', clim: 'trop' },
    GH: { gdp: 0.46, tour: 0.68, cur: 'USD', clim: 'trop' },
    SN: { gdp: 0.44, tour: 0.82, cur: 'EUR', clim: 'trop' },
    JP: { gdp: 1.44, tour: 1.52, cur: 'JPY', clim: 'temp' },
    KR: { gdp: 1.36, tour: 1.30, cur: 'CNY', clim: 'temp' },
    CN: { gdp: 1.12, tour: 1.14, cur: 'CNY', clim: 'temp' },
    HK: { gdp: 1.48, tour: 1.36, cur: 'CNY', clim: 'trop' },
    TW: { gdp: 1.30, tour: 1.20, cur: 'CNY', clim: 'trop' },
    SG: { gdp: 1.62, tour: 1.46, cur: 'SGD', clim: 'trop' },
    TH: { gdp: 0.72, tour: 1.64, cur: 'SGD', clim: 'trop' },
    MY: { gdp: 0.80, tour: 1.30, cur: 'SGD', clim: 'trop' },
    ID: { gdp: 0.58, tour: 1.16, cur: 'SGD', clim: 'trop' },
    PH: { gdp: 0.54, tour: 1.10, cur: 'USD', clim: 'trop' },
    VN: { gdp: 0.56, tour: 1.30, cur: 'USD', clim: 'trop' },
    IN: { gdp: 0.58, tour: 1.00, cur: 'INR', clim: 'trop' },
    BD: { gdp: 0.46, tour: 0.64, cur: 'USD', clim: 'trop' },
    LK: { gdp: 0.54, tour: 1.22, cur: 'USD', clim: 'trop' },
    AU: { gdp: 1.48, tour: 1.38, cur: 'AUD', clim: 'south' },
    NZ: { gdp: 1.34, tour: 1.40, cur: 'AUD', clim: 'south' }
  };

  // Real-world annualPaxM (ACI / DHMİ 2024), trafficTier (3=High >=10M, 2=Med 2-10M, 1=Low <2M), contactGates, remoteStands, curfew
  var HUB_OVERRIDES = {
    // Turkey — exact DHMİ 2024 passenger figures
    IST: { city: 'Istanbul', pop: 15.8, gdp: 0.96, tour: 1.52, slotCap: 92, fee: 680, tax: 18, annualPaxM: 80.4, trafficTier: 3, contactGates: 143, remoteStands: 62 },
    SAW: { city: 'Istanbul Sabiha', pop: 8.6, gdp: 0.90, tour: 1.32, slotCap: 56, fee: 490, tax: 14, annualPaxM: 41.4, trafficTier: 3, contactGates: 52, remoteStands: 44 },
    AYT: { city: 'Antalya', pop: 3.1, gdp: 0.84, tour: 1.68, slotCap: 54, fee: 440, tax: 13, annualPaxM: 38.1, trafficTier: 3, contactGates: 58, remoteStands: 50 },
    ESB: { city: 'Ankara', pop: 5.8, gdp: 0.88, tour: 0.68, slotCap: 38, fee: 410, tax: 11, annualPaxM: 12.9, trafficTier: 3, contactGates: 26, remoteStands: 24 },
    ADB: { city: 'Izmir', pop: 4.5, gdp: 0.86, tour: 1.26, slotCap: 36, fee: 390, tax: 11, annualPaxM: 11.5, trafficTier: 3, contactGates: 24, remoteStands: 22 },
    DLM: { city: 'Dalaman', pop: 1.6, gdp: 0.82, tour: 1.58, slotCap: 24, fee: 350, tax: 12, annualPaxM: 5.6, trafficTier: 2, contactGates: 12, remoteStands: 16 },
    COV: { city: 'Adana / Çukurova', pop: 2.3, gdp: 0.78, tour: 0.80, slotCap: 22, fee: 310, tax: 10, annualPaxM: 4.8, trafficTier: 2, contactGates: 8, remoteStands: 14 },
    BJV: { city: 'Bodrum', pop: 1.8, gdp: 0.86, tour: 1.62, slotCap: 22, fee: 360, tax: 12, annualPaxM: 4.3, trafficTier: 2, contactGates: 10, remoteStands: 14 },
    TZX: { city: 'Trabzon', pop: 1.6, gdp: 0.74, tour: 1.02, slotCap: 20, fee: 290, tax: 9, annualPaxM: 3.7, trafficTier: 2, contactGates: 6, remoteStands: 12 },
    GZT: { city: 'Gaziantep', pop: 2.1, gdp: 0.76, tour: 0.82, slotCap: 18, fee: 275, tax: 9, annualPaxM: 2.9, trafficTier: 2, contactGates: 6, remoteStands: 10 },
    ASR: { city: 'Kayseri', pop: 1.5, gdp: 0.76, tour: 1.06, slotCap: 16, fee: 265, tax: 9, annualPaxM: 2.5, trafficTier: 2, contactGates: 6, remoteStands: 10 },
    DIY: { city: 'Diyarbakir', pop: 1.8, gdp: 0.68, tour: 0.76, slotCap: 16, fee: 255, tax: 8, annualPaxM: 2.1, trafficTier: 2, contactGates: 6, remoteStands: 10 },
    VAN: { city: 'Van', pop: 1.1, gdp: 0.64, tour: 0.80, slotCap: 12, fee: 225, tax: 8, annualPaxM: 1.6, trafficTier: 1, contactGates: 2, remoteStands: 8 },
    SZF: { city: 'Samsun', pop: 1.3, gdp: 0.72, tour: 0.78, slotCap: 12, fee: 230, tax: 8, annualPaxM: 1.5, trafficTier: 1, contactGates: 4, remoteStands: 8 },
    ERZ: { city: 'Erzurum', pop: 0.8, gdp: 0.68, tour: 0.88, slotCap: 10, fee: 215, tax: 7, annualPaxM: 1.2, trafficTier: 1, contactGates: 2, remoteStands: 8 },
    GZP: { city: 'Alanya Gazipasa', pop: 0.6, gdp: 0.80, tour: 1.55, slotCap: 10, fee: 240, tax: 9, annualPaxM: 1.0, trafficTier: 1, contactGates: 0, remoteStands: 8 },
    HTY: { city: 'Hatay', pop: 1.5, gdp: 0.68, tour: 0.76, slotCap: 10, fee: 210, tax: 7, annualPaxM: 1.0, trafficTier: 1, contactGates: 2, remoteStands: 6 },
    KYA: { city: 'Konya', pop: 1.4, gdp: 0.76, tour: 0.84, slotCap: 12, fee: 220, tax: 7, annualPaxM: 0.9, trafficTier: 1, contactGates: 3, remoteStands: 8 },
    EZS: { city: 'Elazig', pop: 0.6, gdp: 0.66, tour: 0.70, slotCap: 10, fee: 205, tax: 7, annualPaxM: 0.9, trafficTier: 1, contactGates: 2, remoteStands: 6 },
    MLX: { city: 'Malatya', pop: 0.8, gdp: 0.66, tour: 0.72, slotCap: 10, fee: 205, tax: 7, annualPaxM: 0.8, trafficTier: 1, contactGates: 2, remoteStands: 6 },

    // Europe — Major High-Traffic Hubs (trafficTier 3) & Regional Hubs (trafficTier 2)
    LHR: { city: 'London', pop: 14.5, gdp: 1.48, tour: 1.52, slotCap: 92, fee: 1180, tax: 38, annualPaxM: 84.0, trafficTier: 3, contactGates: 115, remoteStands: 45, curfew: true },
    CDG: { city: 'Paris', pop: 11.4, gdp: 1.40, tour: 1.62, slotCap: 86, fee: 980, tax: 28, annualPaxM: 70.0, trafficTier: 3, contactGates: 120, remoteStands: 55 },
    AMS: { city: 'Amsterdam', pop: 5.6, gdp: 1.45, tour: 1.34, slotCap: 76, fee: 890, tax: 29, annualPaxM: 66.0, trafficTier: 3, contactGates: 96, remoteStands: 40 },
    MAD: { city: 'Madrid', pop: 6.9, gdp: 1.18, tour: 1.40, slotCap: 78, fee: 720, tax: 19, annualPaxM: 66.0, trafficTier: 3, contactGates: 104, remoteStands: 44 },
    FRA: { city: 'Frankfurt', pop: 6.4, gdp: 1.44, tour: 1.02, slotCap: 80, fee: 920, tax: 26, annualPaxM: 62.0, trafficTier: 3, contactGates: 88, remoteStands: 56, curfew: true },
    BCN: { city: 'Barcelona', pop: 5.6, gdp: 1.20, tour: 1.60, slotCap: 66, fee: 690, tax: 18, annualPaxM: 55.0, trafficTier: 3, contactGates: 72, remoteStands: 42 },
    FCO: { city: 'Rome', pop: 4.5, gdp: 1.18, tour: 1.62, slotCap: 64, fee: 740, tax: 21, annualPaxM: 49.0, trafficTier: 3, contactGates: 68, remoteStands: 40 },
    LGW: { city: 'London Gatwick', pop: 7.4, gdp: 1.38, tour: 1.36, slotCap: 56, fee: 780, tax: 30, annualPaxM: 43.0, trafficTier: 3, contactGates: 62, remoteStands: 34 },
    MUC: { city: 'Munich', pop: 4.6, gdp: 1.48, tour: 1.14, slotCap: 62, fee: 820, tax: 24, annualPaxM: 41.0, trafficTier: 3, contactGates: 64, remoteStands: 38, curfew: true },
    LIS: { city: 'Lisbon', pop: 3.1, gdp: 1.04, tour: 1.48, slotCap: 46, fee: 590, tax: 18, annualPaxM: 35.0, trafficTier: 3, contactGates: 38, remoteStands: 30 },
    DUB: { city: 'Dublin', pop: 2.5, gdp: 1.52, tour: 1.18, slotCap: 48, fee: 560, tax: 18, annualPaxM: 34.0, trafficTier: 3, contactGates: 44, remoteStands: 32 },
    ORY: { city: 'Paris Orly', pop: 6.2, gdp: 1.34, tour: 1.40, slotCap: 48, fee: 720, tax: 24, annualPaxM: 33.0, trafficTier: 3, contactGates: 42, remoteStands: 28, curfew: true },
    ATH: { city: 'Athens', pop: 3.9, gdp: 0.94, tour: 1.50, slotCap: 46, fee: 560, tax: 17, annualPaxM: 32.0, trafficTier: 3, contactGates: 32, remoteStands: 34 },
    ZRH: { city: 'Zurich', pop: 3.3, gdp: 1.64, tour: 1.14, slotCap: 50, fee: 940, tax: 28, annualPaxM: 31.0, trafficTier: 3, contactGates: 42, remoteStands: 30, curfew: true },
    VIE: { city: 'Vienna', pop: 3.2, gdp: 1.36, tour: 1.26, slotCap: 48, fee: 710, tax: 22, annualPaxM: 31.0, trafficTier: 3, contactGates: 36, remoteStands: 28 },
    MAN: { city: 'Manchester', pop: 3.2, gdp: 1.30, tour: 1.16, slotCap: 46, fee: 650, tax: 26, annualPaxM: 31.0, trafficTier: 3, contactGates: 40, remoteStands: 28 },
    CPH: { city: 'Copenhagen', pop: 3.0, gdp: 1.46, tour: 1.10, slotCap: 46, fee: 680, tax: 21, annualPaxM: 30.0, trafficTier: 3, contactGates: 42, remoteStands: 24 },
    MXP: { city: 'Milan', pop: 5.2, gdp: 1.34, tour: 1.38, slotCap: 50, fee: 720, tax: 20, annualPaxM: 29.0, trafficTier: 3, contactGates: 44, remoteStands: 32 },
    STN: { city: 'London Stansted', pop: 5.2, gdp: 1.28, tour: 1.24, slotCap: 46, fee: 540, tax: 24, annualPaxM: 29.0, trafficTier: 3, contactGates: 28, remoteStands: 44, curfew: true },
    OSL: { city: 'Oslo', pop: 2.0, gdp: 1.56, tour: 0.94, slotCap: 40, fee: 660, tax: 21, annualPaxM: 26.0, trafficTier: 3, contactGates: 38, remoteStands: 20 },
    ARN: { city: 'Stockholm', pop: 2.6, gdp: 1.44, tour: 0.98, slotCap: 42, fee: 640, tax: 20, annualPaxM: 23.0, trafficTier: 3, contactGates: 36, remoteStands: 20 },
    BRU: { city: 'Brussels', pop: 2.4, gdp: 1.34, tour: 1.05, slotCap: 42, fee: 690, tax: 22, annualPaxM: 23.0, trafficTier: 3, contactGates: 38, remoteStands: 26, curfew: true },
    BER: { city: 'Berlin', pop: 4.5, gdp: 1.38, tour: 1.32, slotCap: 46, fee: 720, tax: 22, annualPaxM: 25.5, trafficTier: 3, contactGates: 36, remoteStands: 28 },
    WAW: { city: 'Warsaw', pop: 3.6, gdp: 0.98, tour: 0.96, slotCap: 40, fee: 520, tax: 15, annualPaxM: 21.0, trafficTier: 3, contactGates: 27, remoteStands: 24 },
    DUS: { city: 'Dusseldorf', pop: 3.5, gdp: 1.42, tour: 0.98, slotCap: 38, fee: 690, tax: 22, annualPaxM: 20.0, trafficTier: 3, contactGates: 32, remoteStands: 24, curfew: true },
    GVA: { city: 'Geneva', pop: 1.6, gdp: 1.62, tour: 1.20, slotCap: 34, fee: 840, tax: 26, annualPaxM: 18.0, trafficTier: 3, contactGates: 24, remoteStands: 22, curfew: true },
    BUD: { city: 'Budapest', pop: 3.0, gdp: 0.94, tour: 1.24, slotCap: 34, fee: 460, tax: 14, annualPaxM: 17.0, trafficTier: 3, contactGates: 18, remoteStands: 26 },
    PRG: { city: 'Prague', pop: 2.2, gdp: 1.06, tour: 1.38, slotCap: 34, fee: 510, tax: 15, annualPaxM: 16.0, trafficTier: 3, contactGates: 24, remoteStands: 20 },
    HEL: { city: 'Helsinki', pop: 1.9, gdp: 1.38, tour: 0.92, slotCap: 36, fee: 620, tax: 19, annualPaxM: 16.0, trafficTier: 3, contactGates: 30, remoteStands: 18 },
    OTP: { city: 'Bucharest', pop: 2.3, gdp: 0.84, tour: 0.84, slotCap: 30, fee: 430, tax: 13, annualPaxM: 16.0, trafficTier: 3, contactGates: 18, remoteStands: 22 },
    HAM: { city: 'Hamburg', pop: 2.5, gdp: 1.44, tour: 1.06, slotCap: 32, fee: 660, tax: 21, annualPaxM: 15.0, trafficTier: 3, contactGates: 24, remoteStands: 20, curfew: true },
    EDI: { city: 'Edinburgh', pop: 1.3, gdp: 1.38, tour: 1.34, slotCap: 28, fee: 580, tax: 24, annualPaxM: 15.0, trafficTier: 3, contactGates: 22, remoteStands: 18 },
    LTN: { city: 'London Luton', pop: 3.2, gdp: 1.24, tour: 1.12, slotCap: 32, fee: 500, tax: 24, annualPaxM: 16.7, trafficTier: 3, contactGates: 8, remoteStands: 28 },
    BSL: { city: 'Basel', pop: 1.1, gdp: 1.56, tour: 1.06, slotCap: 22, fee: 590, tax: 19, annualPaxM: 8.9, trafficTier: 2, contactGates: 14, remoteStands: 16 },
    LCA: { city: 'Larnaca', pop: 0.8, gdp: 1.08, tour: 1.46, slotCap: 20, fee: 440, tax: 15, annualPaxM: 8.5, trafficTier: 2, contactGates: 16, remoteStands: 14 },
    BEG: { city: 'Belgrade', pop: 1.7, gdp: 0.80, tour: 0.88, slotCap: 22, fee: 410, tax: 12, annualPaxM: 8.4, trafficTier: 2, contactGates: 15, remoteStands: 16 },
    KEF: { city: 'Reykjavik', pop: 0.4, gdp: 1.48, tour: 1.52, slotCap: 22, fee: 580, tax: 18, annualPaxM: 8.3, trafficTier: 2, contactGates: 14, remoteStands: 16 },

    // Middle East, Caucasus & Central Asia
    DXB: { city: 'Dubai', pop: 6.2, gdp: 1.54, tour: 1.64, slotCap: 90, fee: 860, tax: 25, annualPaxM: 92.0, trafficTier: 3, contactGates: 132, remoteStands: 64 },
    DOH: { city: 'Doha', pop: 3.2, gdp: 1.58, tour: 1.20, slotCap: 66, fee: 780, tax: 22, annualPaxM: 52.0, trafficTier: 3, contactGates: 72, remoteStands: 44 },
    JED: { city: 'Jeddah', pop: 4.8, gdp: 1.10, tour: 1.32, slotCap: 56, fee: 560, tax: 15, annualPaxM: 49.0, trafficTier: 3, contactGates: 56, remoteStands: 38 },
    RUH: { city: 'Riyadh', pop: 7.9, gdp: 1.18, tour: 0.88, slotCap: 54, fee: 590, tax: 16, annualPaxM: 37.0, trafficTier: 3, contactGates: 48, remoteStands: 34 },
    AUH: { city: 'Abu Dhabi', pop: 3.0, gdp: 1.50, tour: 1.26, slotCap: 50, fee: 720, tax: 21, annualPaxM: 29.0, trafficTier: 3, contactGates: 46, remoteStands: 32 },
    CAI: { city: 'Cairo', pop: 19.5, gdp: 0.56, tour: 1.40, slotCap: 48, fee: 480, tax: 14, annualPaxM: 28.0, trafficTier: 3, contactGates: 40, remoteStands: 34 },
    KWI: { city: 'Kuwait City', pop: 3.2, gdp: 1.42, tour: 0.78, slotCap: 34, fee: 580, tax: 16, annualPaxM: 15.0, trafficTier: 3, contactGates: 24, remoteStands: 20 },
    TLV: { city: 'Tel Aviv', pop: 4.2, gdp: 1.36, tour: 1.18, slotCap: 36, fee: 690, tax: 21, annualPaxM: 14.0, trafficTier: 3, contactGates: 28, remoteStands: 22 },
    MCT: { city: 'Muscat', pop: 1.8, gdp: 1.18, tour: 1.14, slotCap: 30, fee: 520, tax: 15, annualPaxM: 12.8, trafficTier: 3, contactGates: 24, remoteStands: 20 },
    ALA: { city: 'Almaty', pop: 2.3, gdp: 0.86, tour: 0.84, slotCap: 28, fee: 440, tax: 12, annualPaxM: 11.4, trafficTier: 3, contactGates: 14, remoteStands: 20 },
    BAH: { city: 'Bahrain', pop: 1.5, gdp: 1.28, tour: 0.96, slotCap: 24, fee: 520, tax: 15, annualPaxM: 9.3, trafficTier: 2, contactGates: 18, remoteStands: 16 },
    AMM: { city: 'Amman', pop: 4.2, gdp: 0.64, tour: 1.08, slotCap: 24, fee: 430, tax: 13, annualPaxM: 9.0, trafficTier: 2, contactGates: 18, remoteStands: 18 },
    GYD: { city: 'Baku', pop: 2.6, gdp: 0.78, tour: 0.96, slotCap: 24, fee: 420, tax: 12, annualPaxM: 7.5, trafficTier: 2, contactGates: 16, remoteStands: 18 },
    TBS: { city: 'Tbilisi', pop: 1.3, gdp: 0.74, tour: 1.20, slotCap: 18, fee: 350, tax: 11, annualPaxM: 4.7, trafficTier: 2, contactGates: 8, remoteStands: 12 },

    // Africa
    JNB: { city: 'Johannesburg', pop: 6.4, gdp: 0.74, tour: 1.04, slotCap: 46, fee: 580, tax: 17, annualPaxM: 18.0, trafficTier: 3, contactGates: 36, remoteStands: 28 },
    ADD: { city: 'Addis Ababa', pop: 5.5, gdp: 0.38, tour: 0.66, slotCap: 40, fee: 380, tax: 12, annualPaxM: 15.0, trafficTier: 3, contactGates: 24, remoteStands: 28 },
    CMN: { city: 'Casablanca', pop: 4.4, gdp: 0.62, tour: 1.16, slotCap: 36, fee: 420, tax: 13, annualPaxM: 10.5, trafficTier: 3, contactGates: 22, remoteStands: 24 },
    CPT: { city: 'Cape Town', pop: 4.8, gdp: 0.76, tour: 1.40, slotCap: 34, fee: 520, tax: 16, annualPaxM: 10.4, trafficTier: 3, contactGates: 18, remoteStands: 20 },
    NBO: { city: 'Nairobi', pop: 5.5, gdp: 0.46, tour: 1.12, slotCap: 30, fee: 440, tax: 14, annualPaxM: 8.5, trafficTier: 2, contactGates: 16, remoteStands: 20 },
    ALG: { city: 'Algiers', pop: 3.9, gdp: 0.62, tour: 0.70, slotCap: 28, fee: 390, tax: 11, annualPaxM: 8.5, trafficTier: 2, contactGates: 18, remoteStands: 18 },
    LOS: { city: 'Lagos', pop: 15.6, gdp: 0.44, tour: 0.52, slotCap: 32, fee: 460, tax: 14, annualPaxM: 7.5, trafficTier: 2, contactGates: 16, remoteStands: 22 },
    TUN: { city: 'Tunis', pop: 2.5, gdp: 0.60, tour: 1.24, slotCap: 24, fee: 370, tax: 12, annualPaxM: 7.0, trafficTier: 2, contactGates: 12, remoteStands: 16 },
    ACC: { city: 'Accra', pop: 2.7, gdp: 0.46, tour: 0.70, slotCap: 18, fee: 360, tax: 12, annualPaxM: 3.3, trafficTier: 2, contactGates: 8, remoteStands: 12 },
    DAR: { city: 'Dar es Salaam', pop: 7.4, gdp: 0.42, tour: 1.18, slotCap: 18, fee: 350, tax: 12, annualPaxM: 3.0, trafficTier: 2, contactGates: 6, remoteStands: 12 },

    // North & South America
    ATL: { city: 'Atlanta', pop: 6.5, gdp: 1.42, tour: 0.98, slotCap: 108, fee: 820, tax: 22, annualPaxM: 108.0, trafficTier: 3, contactGates: 192, remoteStands: 40 },
    DFW: { city: 'Dallas', pop: 7.9, gdp: 1.44, tour: 0.94, slotCap: 92, fee: 840, tax: 22, annualPaxM: 85.0, trafficTier: 3, contactGates: 171, remoteStands: 36 },
    DEN: { city: 'Denver', pop: 3.4, gdp: 1.48, tour: 1.20, slotCap: 88, fee: 780, tax: 22, annualPaxM: 82.0, trafficTier: 3, contactGates: 146, remoteStands: 32 },
    ORD: { city: 'Chicago', pop: 9.6, gdp: 1.48, tour: 1.06, slotCap: 90, fee: 960, tax: 26, annualPaxM: 80.0, trafficTier: 3, contactGates: 191, remoteStands: 36 },
    LAX: { city: 'Los Angeles', pop: 13.4, gdp: 1.56, tour: 1.48, slotCap: 84, fee: 1080, tax: 28, annualPaxM: 76.0, trafficTier: 3, contactGates: 146, remoteStands: 40 },
    JFK: { city: 'New York', pop: 19.6, gdp: 1.64, tour: 1.52, slotCap: 78, fee: 1260, tax: 34, annualPaxM: 63.0, trafficTier: 3, contactGates: 128, remoteStands: 38 },
    CLT: { city: 'Charlotte', pop: 2.8, gdp: 1.42, tour: 0.92, slotCap: 72, fee: 760, tax: 20, annualPaxM: 58.0, trafficTier: 3, contactGates: 115, remoteStands: 24 },
    LAS: { city: 'Las Vegas', pop: 2.4, gdp: 1.38, tour: 1.68, slotCap: 70, fee: 780, tax: 22, annualPaxM: 58.0, trafficTier: 3, contactGates: 110, remoteStands: 24 },
    MCO: { city: 'Orlando', pop: 2.8, gdp: 1.36, tour: 1.72, slotCap: 68, fee: 760, tax: 22, annualPaxM: 57.0, trafficTier: 3, contactGates: 108, remoteStands: 26 },
    MIA: { city: 'Miami', pop: 6.4, gdp: 1.40, tour: 1.56, slotCap: 68, fee: 860, tax: 25, annualPaxM: 56.0, trafficTier: 3, contactGates: 131, remoteStands: 32 },
    SFO: { city: 'San Francisco', pop: 7.8, gdp: 1.68, tour: 1.34, slotCap: 64, fee: 1050, tax: 28, annualPaxM: 52.0, trafficTier: 3, contactGates: 115, remoteStands: 26 },
    SEA: { city: 'Seattle', pop: 4.1, gdp: 1.56, tour: 1.18, slotCap: 62, fee: 860, tax: 24, annualPaxM: 52.0, trafficTier: 3, contactGates: 100, remoteStands: 24 },
    PHX: { city: 'Phoenix', pop: 5.0, gdp: 1.38, tour: 1.24, slotCap: 64, fee: 740, tax: 20, annualPaxM: 52.0, trafficTier: 3, contactGates: 116, remoteStands: 22 },
    EWR: { city: 'Newark', pop: 11.2, gdp: 1.58, tour: 1.18, slotCap: 62, fee: 1080, tax: 30, annualPaxM: 49.0, trafficTier: 3, contactGates: 114, remoteStands: 28 },
    YYZ: { city: 'Toronto', pop: 6.5, gdp: 1.38, tour: 1.08, slotCap: 58, fee: 880, tax: 27, annualPaxM: 46.0, trafficTier: 3, contactGates: 106, remoteStands: 30 },
    MEX: { city: 'Mexico City', pop: 21.8, gdp: 0.78, tour: 1.22, slotCap: 58, fee: 620, tax: 18, annualPaxM: 45.0, trafficTier: 3, contactGates: 62, remoteStands: 38 },
    BOG: { city: 'Bogota', pop: 11.4, gdp: 0.60, tour: 0.98, slotCap: 52, fee: 520, tax: 16, annualPaxM: 45.0, trafficTier: 3, contactGates: 48, remoteStands: 32 },
    BOS: { city: 'Boston', pop: 4.9, gdp: 1.60, tour: 1.26, slotCap: 54, fee: 920, tax: 26, annualPaxM: 43.0, trafficTier: 3, contactGates: 102, remoteStands: 24 },
    GRU: { city: 'Sao Paulo', pop: 22.0, gdp: 0.76, tour: 0.98, slotCap: 56, fee: 690, tax: 19, annualPaxM: 43.0, trafficTier: 3, contactGates: 56, remoteStands: 40 },
    IAD: { city: 'Washington Dulles', pop: 6.4, gdp: 1.56, tour: 1.20, slotCap: 48, fee: 890, tax: 24, annualPaxM: 27.0, trafficTier: 3, contactGates: 96, remoteStands: 24 },
    YVR: { city: 'Vancouver', pop: 2.9, gdp: 1.42, tour: 1.32, slotCap: 44, fee: 780, tax: 24, annualPaxM: 26.0, trafficTier: 3, contactGates: 68, remoteStands: 20 },
    SCL: { city: 'Santiago', pop: 7.1, gdp: 0.84, tour: 1.08, slotCap: 42, fee: 560, tax: 16, annualPaxM: 26.0, trafficTier: 3, contactGates: 44, remoteStands: 24 },
    LIM: { city: 'Lima', pop: 11.0, gdp: 0.58, tour: 1.14, slotCap: 42, fee: 510, tax: 15, annualPaxM: 24.0, trafficTier: 3, contactGates: 32, remoteStands: 26 },
    YUL: { city: 'Montreal', pop: 4.3, gdp: 1.36, tour: 1.18, slotCap: 40, fee: 760, tax: 24, annualPaxM: 22.0, trafficTier: 3, contactGates: 56, remoteStands: 20 },
    PTY: { city: 'Panama City', pop: 2.4, gdp: 0.88, tour: 1.18, slotCap: 38, fee: 540, tax: 16, annualPaxM: 19.0, trafficTier: 3, contactGates: 42, remoteStands: 18 },
    SAN: { city: 'San Diego', pop: 3.3, gdp: 1.48, tour: 1.32, slotCap: 38, fee: 790, tax: 22, annualPaxM: 24.2, trafficTier: 3, contactGates: 51, remoteStands: 14, curfew: true },
    EZE: { city: 'Buenos Aires', pop: 15.3, gdp: 0.68, tour: 1.18, slotCap: 38, fee: 610, tax: 18, annualPaxM: 12.0, trafficTier: 3, contactGates: 28, remoteStands: 24 },

    // Asia-Pacific & Oceania
    HND: { city: 'Tokyo Haneda', pop: 36.0, gdp: 1.44, tour: 1.52, slotCap: 88, fee: 1090, tax: 29, annualPaxM: 86.0, trafficTier: 3, contactGates: 96, remoteStands: 48, curfew: true },
    PVG: { city: 'Shanghai', pop: 27.0, gdp: 1.22, tour: 1.18, slotCap: 84, fee: 820, tax: 22, annualPaxM: 80.0, trafficTier: 3, contactGates: 118, remoteStands: 62 },
    CAN: { city: 'Guangzhou', pop: 16.5, gdp: 1.16, tour: 1.06, slotCap: 82, fee: 760, tax: 20, annualPaxM: 77.0, trafficTier: 3, contactGates: 110, remoteStands: 58 },
    DEL: { city: 'Delhi', pop: 30.0, gdp: 0.58, tour: 0.98, slotCap: 80, fee: 580, tax: 16, annualPaxM: 77.0, trafficTier: 3, contactGates: 96, remoteStands: 54 },
    ICN: { city: 'Seoul', pop: 25.0, gdp: 1.34, tour: 1.28, slotCap: 76, fee: 820, tax: 22, annualPaxM: 71.0, trafficTier: 3, contactGates: 108, remoteStands: 44 },
    PEK: { city: 'Beijing', pop: 21.5, gdp: 1.12, tour: 1.12, slotCap: 78, fee: 780, tax: 21, annualPaxM: 67.0, trafficTier: 3, contactGates: 112, remoteStands: 52 },
    SIN: { city: 'Singapore', pop: 5.9, gdp: 1.62, tour: 1.46, slotCap: 78, fee: 920, tax: 26, annualPaxM: 67.0, trafficTier: 3, contactGates: 92, remoteStands: 48 },
    BKK: { city: 'Bangkok', pop: 11.4, gdp: 0.72, tour: 1.62, slotCap: 72, fee: 560, tax: 18, annualPaxM: 60.0, trafficTier: 3, contactGates: 72, remoteStands: 50 },
    KUL: { city: 'Kuala Lumpur', pop: 8.4, gdp: 0.80, tour: 1.28, slotCap: 68, fee: 490, tax: 14, annualPaxM: 57.0, trafficTier: 3, contactGates: 78, remoteStands: 44 },
    BOM: { city: 'Mumbai', pop: 21.0, gdp: 0.60, tour: 0.94, slotCap: 64, fee: 560, tax: 16, annualPaxM: 55.0, trafficTier: 3, contactGates: 52, remoteStands: 42 },
    CGK: { city: 'Jakarta', pop: 11.6, gdp: 0.58, tour: 1.02, slotCap: 64, fee: 450, tax: 13, annualPaxM: 54.0, trafficTier: 3, contactGates: 62, remoteStands: 44 },
    HKG: { city: 'Hong Kong', pop: 7.5, gdp: 1.48, tour: 1.34, slotCap: 70, fee: 940, tax: 26, annualPaxM: 53.0, trafficTier: 3, contactGates: 78, remoteStands: 44 },
    MNL: { city: 'Manila', pop: 14.4, gdp: 0.54, tour: 1.06, slotCap: 56, fee: 460, tax: 14, annualPaxM: 50.0, trafficTier: 3, contactGates: 48, remoteStands: 38 },
    TPE: { city: 'Taipei', pop: 7.1, gdp: 1.30, tour: 1.18, slotCap: 56, fee: 740, tax: 20, annualPaxM: 45.0, trafficTier: 3, contactGates: 52, remoteStands: 32 },
    SGN: { city: 'Ho Chi Minh', pop: 9.2, gdp: 0.56, tour: 1.30, slotCap: 50, fee: 460, tax: 14, annualPaxM: 41.0, trafficTier: 3, contactGates: 32, remoteStands: 38 },
    SYD: { city: 'Sydney', pop: 5.5, gdp: 1.48, tour: 1.42, slotCap: 54, fee: 920, tax: 28, annualPaxM: 41.0, trafficTier: 3, contactGates: 58, remoteStands: 28, curfew: true },
    BLR: { city: 'Bengaluru', pop: 13.6, gdp: 0.62, tour: 0.90, slotCap: 52, fee: 500, tax: 15, annualPaxM: 40.0, trafficTier: 3, contactGates: 44, remoteStands: 34 },
    NRT: { city: 'Tokyo Narita', pop: 22.0, gdp: 1.40, tour: 1.40, slotCap: 56, fee: 940, tax: 25, annualPaxM: 39.0, trafficTier: 3, contactGates: 68, remoteStands: 34 },
    MEL: { city: 'Melbourne', pop: 5.2, gdp: 1.44, tour: 1.24, slotCap: 48, fee: 840, tax: 25, annualPaxM: 35.0, trafficTier: 3, contactGates: 50, remoteStands: 24 },
    AKL: { city: 'Auckland', pop: 1.8, gdp: 1.34, tour: 1.38, slotCap: 34, fee: 720, tax: 21, annualPaxM: 19.0, trafficTier: 3, contactGates: 28, remoteStands: 18 }
  };

  function hashStr(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  var AIRPORTS = [];
  var AIRPORT_MAP = {};
  var rawList = window.FL.RAW_AIRPORTS || [];

  for (var i = 0; i < rawList.length; i++) {
    var r = rawList[i];
    var code = r[0], isoC = r[3], cont = r[4], lat = r[5], lon = r[6], tier = r[7], rwM = r[8];
    var cm = COUNTRY_META[isoC] || {
      gdp: 0.65, tour: 0.82, cur: 'USD',
      clim: lat < -10 ? 'south' : (Math.abs(lat) < 23 ? 'trop' : (Math.abs(lat) > 55 ? 'nordic' : 'temp'))
    };
    var ov = HUB_OVERRIDES[code];
    var jitter = (hashStr(code) % 100) / 100;
    // STRICT non-random traffic tiers: un-overridden airports can NEVER become High Traffic (tier 3)!
    var trafficTier = ov ? ov.trafficTier : (tier === 1 ? 2 : 1);
    var pop = ov ? ov.pop : (tier === 1 ? (1.2 + jitter * 1.6) : (tier === 2 ? (0.35 + jitter * 0.95) : (0.10 + jitter * 0.30)));
    var annualPaxM = ov ? ov.annualPaxM : (tier === 1 ? Math.round((2.1 + jitter * 3.8) * 10) / 10 : (tier === 2 ? Math.round((0.25 + jitter * 1.45) * 10) / 10 : Math.round((0.04 + jitter * 0.25) * 100) / 100));
    var contactGates = ov ? ov.contactGates : (trafficTier === 2 ? Math.round(6 + jitter * 10) : (tier === 2 ? Math.round(1 + jitter * 4) : 0));
    var remoteStands = ov ? ov.remoteStands : (trafficTier === 2 ? Math.round(10 + jitter * 12) : Math.round(4 + jitter * 8));
    var ap = {
      code: code, name: r[1], city: ov && ov.city ? ov.city : r[2],
      country: isoC,
      region: cont === 'EU' ? 'EU' : (isoC === 'TR' ? 'EU' : (cont === 'AS' ? 'AS' : (cont === 'NA' ? 'NA' : (cont === 'SA' ? 'SA' : (cont === 'OC' ? 'OC' : 'AF'))))),
      lat: lat, lon: lon,
      tier: ov ? (ov.trafficTier === 3 ? 1 : (ov.trafficTier === 2 ? 2 : 3)) : tier,
      trafficTier: trafficTier,
      annualPaxM: annualPaxM,
      contactGates: contactGates,
      remoteStands: remoteStands,
      curfew: !!(ov && ov.curfew),
      runwayM: rwM,
      pop: Math.round(pop * 10) / 10,
      gdp: ov ? ov.gdp : cm.gdp, tourism: ov ? ov.tour : cm.tour,
      currency: cm.cur, climate: cm.clim,
      slotCap: ov ? ov.slotCap : (trafficTier === 2 ? Math.round(18 + jitter * 10) : (tier === 2 ? 12 : 7)),
      landingFee: ov ? ov.fee : Math.round((trafficTier === 2 ? 420 : (tier === 2 ? 260 : 140)) * (0.7 + cm.gdp * 0.35)),
      slotFee: ov ? Math.round(ov.fee * 0.42) : Math.round((trafficTier === 2 ? 165 : (tier === 2 ? 85 : 35)) * (0.65 + cm.gdp * 0.4)),
      taxPerPax: ov ? ov.tax : Math.round((trafficTier === 2 ? 12 : 8) * (0.7 + cm.gdp * 0.4))
    };
    AIRPORTS.push(ap);
    AIRPORT_MAP[code] = ap;
  }

  var TOP_HUBS = AIRPORTS.slice().sort(function (a, b) {
    if (b.annualPaxM !== a.annualPaxM) return b.annualPaxM - a.annualPaxM;
    return b.pop * b.gdp - a.pop * a.gdp;
  }).slice(0, 220);

  // 50 Realistic Aircraft Types (39 passenger + 11 dedicated cargo freighters: 23 Airbus, 24 Boeing, 3 other regional)
  var AIRCRAFT_TYPES = [
    // Regional (5)
    { id: 'atr72',    name: 'ATR 72-600',          manufacturer: 'ATR',        category: 'regional', maxSeats: 72,  cabinUnits: 72,  defaultLavs: 1, rangeKm: 1528,  speedKmh: 510, cruiseAltFt: 25000, fuelBurnPerKm: 1.85, climbFuelL: 310,  cargoTon: 1.2,  pilotsPerSet: 2, cabinPerSet: 2,  minRunwayM: 1200, turnaroundMin: 28, listPrice: 26000000,  monthlyLease: 165000,  wetLeaseWeekly: 72000,  maintPerFh: 520,  crewPerFh: 480,  crewCount: 4,  cabinLayout: { ecoCols: [2, 2],    bizCols: [1, 1],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '2-2' } },
    { id: 'crj900',   name: 'Bombardier CRJ-900',  manufacturer: 'Bombardier', category: 'regional', maxSeats: 90,  cabinUnits: 90,  defaultLavs: 2, rangeKm: 2876,  speedKmh: 829, cruiseAltFt: 35000, fuelBurnPerKm: 2.3,  climbFuelL: 480,  cargoTon: 1.8,  pilotsPerSet: 2, cabinPerSet: 2,  minRunwayM: 1750, turnaroundMin: 30, listPrice: 48000000,  monthlyLease: 230000,  wetLeaseWeekly: 98000,  maintPerFh: 640,  crewPerFh: 580,  crewCount: 4,  cabinLayout: { ecoCols: [2, 2],    bizCols: [1, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '2-2' } },
    { id: 'e195e2',   name: 'Embraer E195-E2',     manufacturer: 'Embraer',    category: 'regional', maxSeats: 132, cabinUnits: 132, defaultLavs: 3, rangeKm: 4815,  speedKmh: 820, cruiseAltFt: 37000, fuelBurnPerKm: 2.7,  climbFuelL: 560,  cargoTon: 2.5,  pilotsPerSet: 2, cabinPerSet: 3,  minRunwayM: 1850, turnaroundMin: 35, listPrice: 68000000,  monthlyLease: 295000,  wetLeaseWeekly: 128000, maintPerFh: 780,  crewPerFh: 720,  crewCount: 5,  cabinLayout: { ecoCols: [2, 2],    bizCols: [1, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '2-2' } },
    { id: 'a220_100', name: 'Airbus A220-100',     manufacturer: 'Airbus',     category: 'regional', maxSeats: 120, cabinUnits: 120, defaultLavs: 2, rangeKm: 6700,  speedKmh: 830, cruiseAltFt: 37000, fuelBurnPerKm: 2.55, climbFuelL: 540,  cargoTon: 2.4,  pilotsPerSet: 2, cabinPerSet: 3,  minRunwayM: 1500, turnaroundMin: 34, listPrice: 81000000,  monthlyLease: 325000,  wetLeaseWeekly: 140000, maintPerFh: 780,  crewPerFh: 740,  crewCount: 5,  cabinLayout: { ecoCols: [2, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '2-3' } },
    { id: 'a220',     name: 'Airbus A220-300',     manufacturer: 'Airbus',     category: 'regional', maxSeats: 145, cabinUnits: 145, defaultLavs: 3, rangeKm: 6297,  speedKmh: 830, cruiseAltFt: 37000, fuelBurnPerKm: 2.8,  climbFuelL: 590,  cargoTon: 3.0,  pilotsPerSet: 2, cabinPerSet: 3,  minRunwayM: 1900, turnaroundMin: 38, listPrice: 91000000,  monthlyLease: 360000,  wetLeaseWeekly: 155000, maintPerFh: 820,  crewPerFh: 760,  crewCount: 5,  cabinLayout: { ecoCols: [2, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '2-3' } },

    // Narrowbody (16)
    { id: 'a319',     name: 'Airbus A319ceo',      manufacturer: 'Airbus',     category: 'narrow',   maxSeats: 144, cabinUnits: 144, defaultLavs: 3, rangeKm: 6400,  speedKmh: 828, cruiseAltFt: 37000, fuelBurnPerKm: 3.15, climbFuelL: 820,  cargoTon: 2.8,  pilotsPerSet: 2, cabinPerSet: 3,  minRunwayM: 1850, turnaroundMin: 36, listPrice: 82000000,  monthlyLease: 320000,  wetLeaseWeekly: 145000, maintPerFh: 890,  crewPerFh: 840,  crewCount: 5,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'a319neo',  name: 'Airbus A319neo',      manufacturer: 'Airbus',     category: 'narrow',   maxSeats: 144, cabinUnits: 144, defaultLavs: 3, rangeKm: 6850,  speedKmh: 833, cruiseAltFt: 37000, fuelBurnPerKm: 2.75, climbFuelL: 760,  cargoTon: 3.0,  pilotsPerSet: 2, cabinPerSet: 3,  minRunwayM: 1850, turnaroundMin: 36, listPrice: 101500000, monthlyLease: 395000,  wetLeaseWeekly: 172000, maintPerFh: 860,  crewPerFh: 840,  crewCount: 5,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'b737',     name: 'Boeing 737-700',      manufacturer: 'Boeing',     category: 'narrow',   maxSeats: 143, cabinUnits: 143, defaultLavs: 3, rangeKm: 5570,  speedKmh: 838, cruiseAltFt: 36000, fuelBurnPerKm: 3.18, climbFuelL: 830,  cargoTon: 2.7,  pilotsPerSet: 2, cabinPerSet: 3,  minRunwayM: 1900, turnaroundMin: 36, listPrice: 80000000,  monthlyLease: 310000,  wetLeaseWeekly: 142000, maintPerFh: 890,  crewPerFh: 840,  crewCount: 5,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'b37m',     name: 'Boeing 737 MAX 7',    manufacturer: 'Boeing',     category: 'narrow',   maxSeats: 153, cabinUnits: 153, defaultLavs: 3, rangeKm: 7040,  speedKmh: 839, cruiseAltFt: 37000, fuelBurnPerKm: 2.85, climbFuelL: 790,  cargoTon: 3.1,  pilotsPerSet: 2, cabinPerSet: 3,  minRunwayM: 1950, turnaroundMin: 37, listPrice: 105000000, monthlyLease: 410000,  wetLeaseWeekly: 178000, maintPerFh: 880,  crewPerFh: 850,  crewCount: 5,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'a320',     name: 'Airbus A320ceo',      manufacturer: 'Airbus',     category: 'narrow',   maxSeats: 180, cabinUnits: 180, defaultLavs: 3, rangeKm: 5700,  speedKmh: 828, cruiseAltFt: 37000, fuelBurnPerKm: 3.42, climbFuelL: 910,  cargoTon: 3.5,  pilotsPerSet: 2, cabinPerSet: 4,  minRunwayM: 2050, turnaroundMin: 40, listPrice: 96000000,  monthlyLease: 375000,  wetLeaseWeekly: 168000, maintPerFh: 950,  crewPerFh: 880,  crewCount: 6,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'b738',     name: 'Boeing 737-800',      manufacturer: 'Boeing',     category: 'narrow',   maxSeats: 189, cabinUnits: 189, defaultLavs: 3, rangeKm: 5436,  speedKmh: 842, cruiseAltFt: 36000, fuelBurnPerKm: 3.45, climbFuelL: 920,  cargoTon: 3.4,  pilotsPerSet: 2, cabinPerSet: 4,  minRunwayM: 2100, turnaroundMin: 40, listPrice: 98000000,  monthlyLease: 390000,  wetLeaseWeekly: 175000, maintPerFh: 960,  crewPerFh: 880,  crewCount: 6,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'a320neo',  name: 'Airbus A320neo',      manufacturer: 'Airbus',     category: 'narrow',   maxSeats: 186, cabinUnits: 186, defaultLavs: 3, rangeKm: 6300,  speedKmh: 833, cruiseAltFt: 37000, fuelBurnPerKm: 3.0,  climbFuelL: 840,  cargoTon: 3.7,  pilotsPerSet: 2, cabinPerSet: 4,  minRunwayM: 2050, turnaroundMin: 40, listPrice: 111000000, monthlyLease: 435000,  wetLeaseWeekly: 190000, maintPerFh: 920,  crewPerFh: 880,  crewCount: 6,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'b38m',     name: 'Boeing 737 MAX 8',    manufacturer: 'Boeing',     category: 'narrow',   maxSeats: 189, cabinUnits: 189, defaultLavs: 3, rangeKm: 6570,  speedKmh: 839, cruiseAltFt: 37000, fuelBurnPerKm: 3.05, climbFuelL: 850,  cargoTon: 3.6,  pilotsPerSet: 2, cabinPerSet: 4,  minRunwayM: 2150, turnaroundMin: 40, listPrice: 121600000, monthlyLease: 460000,  wetLeaseWeekly: 200000, maintPerFh: 930,  crewPerFh: 890,  crewCount: 6,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'b752',     name: 'Boeing 757-200',      manufacturer: 'Boeing',     category: 'narrow',   maxSeats: 200, cabinUnits: 200, defaultLavs: 4, rangeKm: 7222,  speedKmh: 850, cruiseAltFt: 38000, fuelBurnPerKm: 4.25, climbFuelL: 1280, cargoTon: 4.8,  pilotsPerSet: 2, cabinPerSet: 4,  minRunwayM: 2150, turnaroundMin: 44, listPrice: 88000000,  monthlyLease: 355000,  wetLeaseWeekly: 165000, maintPerFh: 1240, crewPerFh: 960,  crewCount: 6,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'b739',     name: 'Boeing 737-900ER',    manufacturer: 'Boeing',     category: 'narrow',   maxSeats: 215, cabinUnits: 215, defaultLavs: 4, rangeKm: 5460,  speedKmh: 842, cruiseAltFt: 36000, fuelBurnPerKm: 3.70, climbFuelL: 990,  cargoTon: 3.8,  pilotsPerSet: 2, cabinPerSet: 4,  minRunwayM: 2350, turnaroundMin: 43, listPrice: 108000000, monthlyLease: 425000,  wetLeaseWeekly: 188000, maintPerFh: 1010, crewPerFh: 920,  crewCount: 6,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'b39m',     name: 'Boeing 737 MAX 9',    manufacturer: 'Boeing',     category: 'narrow',   maxSeats: 210, cabinUnits: 210, defaultLavs: 4, rangeKm: 6570,  speedKmh: 839, cruiseAltFt: 37000, fuelBurnPerKm: 3.25, climbFuelL: 910,  cargoTon: 3.9,  pilotsPerSet: 2, cabinPerSet: 4,  minRunwayM: 2300, turnaroundMin: 42, listPrice: 128000000, monthlyLease: 490000,  wetLeaseWeekly: 215000, maintPerFh: 980,  crewPerFh: 920,  crewCount: 6,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'a321',     name: 'Airbus A321ceo',      manufacturer: 'Airbus',     category: 'narrow',   maxSeats: 220, cabinUnits: 220, defaultLavs: 4, rangeKm: 5600,  speedKmh: 828, cruiseAltFt: 37000, fuelBurnPerKm: 3.78, climbFuelL: 1010, cargoTon: 4.1,  pilotsPerSet: 2, cabinPerSet: 5,  minRunwayM: 2200, turnaroundMin: 44, listPrice: 112000000, monthlyLease: 435000,  wetLeaseWeekly: 194000, maintPerFh: 1040, crewPerFh: 950,  crewCount: 7,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'a321neo',  name: 'Airbus A321neo',      manufacturer: 'Airbus',     category: 'narrow',   maxSeats: 220, cabinUnits: 220, defaultLavs: 4, rangeKm: 6500,  speedKmh: 838, cruiseAltFt: 37000, fuelBurnPerKm: 3.28, climbFuelL: 940,  cargoTon: 4.3,  pilotsPerSet: 2, cabinPerSet: 5,  minRunwayM: 2200, turnaroundMin: 44, listPrice: 129500000, monthlyLease: 495000,  wetLeaseWeekly: 216000, maintPerFh: 1010, crewPerFh: 960,  crewCount: 7,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'a321lr',   name: 'Airbus A321LR',       manufacturer: 'Airbus',     category: 'narrow',   maxSeats: 206, cabinUnits: 206, defaultLavs: 4, rangeKm: 7400,  speedKmh: 838, cruiseAltFt: 38000, fuelBurnPerKm: 3.36, climbFuelL: 980,  cargoTon: 4.2,  pilotsPerSet: 2, cabinPerSet: 5,  minRunwayM: 2300, turnaroundMin: 45, listPrice: 136000000, monthlyLease: 520000,  wetLeaseWeekly: 225000, maintPerFh: 1040, crewPerFh: 975,  crewCount: 7,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'b3xm',     name: 'Boeing 737 MAX 10',   manufacturer: 'Boeing',     category: 'narrow',   maxSeats: 228, cabinUnits: 228, defaultLavs: 4, rangeKm: 5740,  speedKmh: 839, cruiseAltFt: 37000, fuelBurnPerKm: 3.42, climbFuelL: 960,  cargoTon: 4.2,  pilotsPerSet: 2, cabinPerSet: 5,  minRunwayM: 2400, turnaroundMin: 45, listPrice: 135000000, monthlyLease: 515000,  wetLeaseWeekly: 224000, maintPerFh: 1020, crewPerFh: 960,  crewCount: 7,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },
    { id: 'a321xlr',  name: 'Airbus A321XLR',      manufacturer: 'Airbus',     category: 'narrow',   maxSeats: 220, cabinUnits: 220, defaultLavs: 4, rangeKm: 8700,  speedKmh: 840, cruiseAltFt: 38000, fuelBurnPerKm: 3.45, climbFuelL: 1020, cargoTon: 4.4,  pilotsPerSet: 2, cabinPerSet: 5,  minRunwayM: 2350, turnaroundMin: 45, listPrice: 142000000, monthlyLease: 545000,  wetLeaseWeekly: 235000, maintPerFh: 1080, crewPerFh: 990,  crewCount: 7,  cabinLayout: { ecoCols: [3, 3],    bizCols: [2, 2],    firstCols: [1, 1],    aisles: 1, doubleDeck: false,  layoutLabel: '3-3' } },

    // Widebody (18)
    { id: 'b788',     name: 'Boeing 787-8 Dreamliner', manufacturer: 'Boeing', category: 'wide',     maxSeats: 248, cabinUnits: 248, defaultLavs: 6,  rangeKm: 13530, speedKmh: 903, cruiseAltFt: 40000, fuelBurnPerKm: 5.25, climbFuelL: 2020, cargoTon: 14.0, pilotsPerSet: 2, cabinPerSet: 7,  minRunwayM: 2600, turnaroundMin: 55, listPrice: 248300000, monthlyLease: 890000,  wetLeaseWeekly: 375000, maintPerFh: 1660, crewPerFh: 1520, crewCount: 9,  cabinLayout: { ecoCols: [3, 3, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-3-3' } },
    { id: 'a338',     name: 'Airbus A330-800neo',  manufacturer: 'Airbus',     category: 'wide',     maxSeats: 257, cabinUnits: 257, defaultLavs: 6,  rangeKm: 15094, speedKmh: 870, cruiseAltFt: 39000, fuelBurnPerKm: 5.65, climbFuelL: 2180, cargoTon: 13.5, pilotsPerSet: 2, cabinPerSet: 7,  minRunwayM: 2550, turnaroundMin: 56, listPrice: 259900000, monthlyLease: 910000,  wetLeaseWeekly: 382000, maintPerFh: 1740, crewPerFh: 1540, crewCount: 9,  cabinLayout: { ecoCols: [2, 4, 2], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '2-4-2' } },
    { id: 'a332',     name: 'Airbus A330-200',     manufacturer: 'Airbus',     category: 'wide',     maxSeats: 260, cabinUnits: 260, defaultLavs: 6,  rangeKm: 13450, speedKmh: 870, cruiseAltFt: 39000, fuelBurnPerKm: 6.45, climbFuelL: 2450, cargoTon: 14.5, pilotsPerSet: 2, cabinPerSet: 7,  minRunwayM: 2500, turnaroundMin: 58, listPrice: 225000000, monthlyLease: 775000,  wetLeaseWeekly: 338000, maintPerFh: 1840, crewPerFh: 1560, crewCount: 9,  cabinLayout: { ecoCols: [2, 4, 2], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '2-4-2' } },
    { id: 'b763',     name: 'Boeing 767-300ER',    manufacturer: 'Boeing',     category: 'wide',     maxSeats: 269, cabinUnits: 269, defaultLavs: 6,  rangeKm: 11070, speedKmh: 851, cruiseAltFt: 38000, fuelBurnPerKm: 6.20, climbFuelL: 2280, cargoTon: 13.8, pilotsPerSet: 2, cabinPerSet: 7,  minRunwayM: 2500, turnaroundMin: 56, listPrice: 205000000, monthlyLease: 710000,  wetLeaseWeekly: 315000, maintPerFh: 1790, crewPerFh: 1520, crewCount: 9,  cabinLayout: { ecoCols: [2, 3, 2], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '2-3-2' } },
    { id: 'a333',     name: 'Airbus A330-300',     manufacturer: 'Airbus',     category: 'wide',     maxSeats: 300, cabinUnits: 300, defaultLavs: 6,  rangeKm: 11750, speedKmh: 870, cruiseAltFt: 39000, fuelBurnPerKm: 6.85, climbFuelL: 2580, cargoTon: 16.0, pilotsPerSet: 2, cabinPerSet: 8,  minRunwayM: 2700, turnaroundMin: 60, listPrice: 248000000, monthlyLease: 845000,  wetLeaseWeekly: 365000, maintPerFh: 1940, crewPerFh: 1620, crewCount: 10, cabinLayout: { ecoCols: [2, 4, 2], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '2-4-2' } },
    { id: 'a339',     name: 'Airbus A330-900neo',  manufacturer: 'Airbus',     category: 'wide',     maxSeats: 300, cabinUnits: 300, defaultLavs: 6,  rangeKm: 13334, speedKmh: 870, cruiseAltFt: 39000, fuelBurnPerKm: 6.1,  climbFuelL: 2350, cargoTon: 15.0, pilotsPerSet: 2, cabinPerSet: 8,  minRunwayM: 2770, turnaroundMin: 60, listPrice: 296000000, monthlyLease: 980000,  wetLeaseWeekly: 410000, maintPerFh: 1850, crewPerFh: 1620, crewCount: 10, cabinLayout: { ecoCols: [2, 4, 2], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '2-4-2' } },
    { id: 'b789',     name: 'Boeing 787-9 Dreamliner', manufacturer: 'Boeing', category: 'wide',     maxSeats: 296, cabinUnits: 296, defaultLavs: 7,  rangeKm: 14140, speedKmh: 903, cruiseAltFt: 40000, fuelBurnPerKm: 5.7,  climbFuelL: 2200, cargoTon: 16.0, pilotsPerSet: 2, cabinPerSet: 8,  minRunwayM: 2800, turnaroundMin: 60, listPrice: 292000000, monthlyLease: 1020000, wetLeaseWeekly: 425000, maintPerFh: 1780, crewPerFh: 1650, crewCount: 10, cabinLayout: { ecoCols: [3, 3, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-3-3' } },
    { id: 'b772',     name: 'Boeing 777-200ER',    manufacturer: 'Boeing',     category: 'wide',     maxSeats: 314, cabinUnits: 314, defaultLavs: 8,  rangeKm: 13080, speedKmh: 892, cruiseAltFt: 39000, fuelBurnPerKm: 7.65, climbFuelL: 2900, cargoTon: 18.5, pilotsPerSet: 2, cabinPerSet: 9,  minRunwayM: 2950, turnaroundMin: 68, listPrice: 285000000, monthlyLease: 945000,  wetLeaseWeekly: 405000, maintPerFh: 2180, crewPerFh: 1820, crewCount: 11, cabinLayout: { ecoCols: [3, 4, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-4-3' } },
    { id: 'b772lr',   name: 'Boeing 777-200LR',    manufacturer: 'Boeing',     category: 'wide',     maxSeats: 317, cabinUnits: 317, defaultLavs: 8,  rangeKm: 15843, speedKmh: 892, cruiseAltFt: 39000, fuelBurnPerKm: 7.85, climbFuelL: 2980, cargoTon: 19.0, pilotsPerSet: 3, cabinPerSet: 9,  minRunwayM: 3050, turnaroundMin: 70, listPrice: 325000000, monthlyLease: 1060000, wetLeaseWeekly: 445000, maintPerFh: 2240, crewPerFh: 1920, crewCount: 12, cabinLayout: { ecoCols: [3, 4, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-4-3' } },
    { id: 'a359ulr',  name: 'Airbus A350-900ULR',  manufacturer: 'Airbus',     category: 'wide',     maxSeats: 240, cabinUnits: 240, defaultLavs: 7,  rangeKm: 18000, speedKmh: 903, cruiseAltFt: 41000, fuelBurnPerKm: 6.00, climbFuelL: 2400, cargoTon: 14.5, pilotsPerSet: 3, cabinPerSet: 8,  minRunwayM: 2850, turnaroundMin: 65, listPrice: 335000000, monthlyLease: 1190000, wetLeaseWeekly: 490000, maintPerFh: 1960, crewPerFh: 1820, crewCount: 11, cabinLayout: { ecoCols: [3, 3, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-3-3' } },
    { id: 'a359',     name: 'Airbus A350-900',     manufacturer: 'Airbus',     category: 'wide',     maxSeats: 325, cabinUnits: 325, defaultLavs: 8,  rangeKm: 15000, speedKmh: 903, cruiseAltFt: 41000, fuelBurnPerKm: 6.15, climbFuelL: 2450, cargoTon: 18.0, pilotsPerSet: 2, cabinPerSet: 9,  minRunwayM: 2750, turnaroundMin: 65, listPrice: 317000000, monthlyLease: 1120000, wetLeaseWeekly: 460000, maintPerFh: 1920, crewPerFh: 1720, crewCount: 11, cabinLayout: { ecoCols: [3, 3, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-3-3' } },
    { id: 'b78x',     name: 'Boeing 787-10',       manufacturer: 'Boeing',     category: 'wide',     maxSeats: 336, cabinUnits: 336, defaultLavs: 8,  rangeKm: 11730, speedKmh: 903, cruiseAltFt: 40000, fuelBurnPerKm: 6.1,  climbFuelL: 2400, cargoTon: 17.5, pilotsPerSet: 2, cabinPerSet: 9,  minRunwayM: 2900, turnaroundMin: 65, listPrice: 338000000, monthlyLease: 1140000, wetLeaseWeekly: 470000, maintPerFh: 1900, crewPerFh: 1720, crewCount: 11, cabinLayout: { ecoCols: [3, 3, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-3-3' } },
    { id: 'a35k',     name: 'Airbus A350-1000',    manufacturer: 'Airbus',     category: 'wide',     maxSeats: 380, cabinUnits: 380, defaultLavs: 9,  rangeKm: 16100, speedKmh: 903, cruiseAltFt: 41000, fuelBurnPerKm: 6.95, climbFuelL: 2750, cargoTon: 21.0, pilotsPerSet: 3, cabinPerSet: 10, minRunwayM: 2950, turnaroundMin: 72, listPrice: 366500000, monthlyLease: 1280000, wetLeaseWeekly: 530000, maintPerFh: 2140, crewPerFh: 1920, crewCount: 13, cabinLayout: { ecoCols: [3, 3, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-3-3' } },
    { id: 'b77w',     name: 'Boeing 777-300ER',    manufacturer: 'Boeing',     category: 'wide',     maxSeats: 386, cabinUnits: 386, defaultLavs: 9,  rangeKm: 13649, speedKmh: 905, cruiseAltFt: 39000, fuelBurnPerKm: 8.2,  climbFuelL: 3100, cargoTon: 22.0, pilotsPerSet: 3, cabinPerSet: 10, minRunwayM: 3120, turnaroundMin: 75, listPrice: 375000000, monthlyLease: 1250000, wetLeaseWeekly: 525000, maintPerFh: 2350, crewPerFh: 2050, crewCount: 13, cabinLayout: { ecoCols: [3, 4, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-4-3' } },
    { id: 'b778',     name: 'Boeing 777-8',        manufacturer: 'Boeing',     category: 'wide',     maxSeats: 395, cabinUnits: 395, defaultLavs: 9,  rangeKm: 16190, speedKmh: 905, cruiseAltFt: 40000, fuelBurnPerKm: 7.35, climbFuelL: 2880, cargoTon: 22.5, pilotsPerSet: 3, cabinPerSet: 10, minRunwayM: 3050, turnaroundMin: 74, listPrice: 410200000, monthlyLease: 1380000, wetLeaseWeekly: 575000, maintPerFh: 2220, crewPerFh: 2020, crewCount: 13, cabinLayout: { ecoCols: [3, 4, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-4-3' } },
    { id: 'b779',     name: 'Boeing 777-9',        manufacturer: 'Boeing',     category: 'wide',     maxSeats: 426, cabinUnits: 426, defaultLavs: 10, rangeKm: 13510, speedKmh: 905, cruiseAltFt: 40000, fuelBurnPerKm: 7.65, climbFuelL: 3020, cargoTon: 24.0, pilotsPerSet: 3, cabinPerSet: 11, minRunwayM: 3150, turnaroundMin: 78, listPrice: 442200000, monthlyLease: 1490000, wetLeaseWeekly: 620000, maintPerFh: 2360, crewPerFh: 2140, crewCount: 14, cabinLayout: { ecoCols: [3, 4, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: false,  layoutLabel: '3-4-3' } },
    { id: 'b748',     name: 'Boeing 747-8I',       manufacturer: 'Boeing',     category: 'wide',     maxSeats: 467, cabinUnits: 467, defaultLavs: 11, rangeKm: 14320, speedKmh: 917, cruiseAltFt: 41000, fuelBurnPerKm: 11.10, climbFuelL: 3950, cargoTon: 19.5, pilotsPerSet: 3, cabinPerSet: 13, minRunwayM: 3100, turnaroundMin: 88, listPrice: 418400000, monthlyLease: 1520000, wetLeaseWeekly: 640000, maintPerFh: 2950, crewPerFh: 2580, crewCount: 16, cabinLayout: { ecoCols: [3, 4, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: 'hump', layoutLabel: '3-4-3 / 2-2' } },
    { id: 'a380',     name: 'Airbus A380-800',     manufacturer: 'Airbus',     category: 'wide',     maxSeats: 525, cabinUnits: 525, defaultLavs: 12, rangeKm: 14800, speedKmh: 903, cruiseAltFt: 41000, fuelBurnPerKm: 13.0, climbFuelL: 4400, cargoTon: 15.0, pilotsPerSet: 3, cabinPerSet: 14, minRunwayM: 3000, turnaroundMin: 95, listPrice: 445000000, monthlyLease: 1650000, wetLeaseWeekly: 690000, maintPerFh: 3250, crewPerFh: 2900, crewCount: 17, cabinLayout: { ecoCols: [3, 4, 3], bizCols: [1, 2, 1], firstCols: [1, 2, 1], aisles: 2, doubleDeck: true,   layoutLabel: '3-4-3 / 2-4-2' } },

    // Cargo Freighters (11)
    { id: 'a320f',    name: 'Airbus A320P2F',      manufacturer: 'Airbus',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 21.0,  rangeKm: 3400, speedKmh: 828, cruiseAltFt: 37000, fuelBurnPerKm: 3.35,  climbFuelL: 890,  pilotsPerSet: 2, cabinPerSet: 0, minRunwayM: 2050, turnaroundMin: 46, listPrice: 38000000,  monthlyLease: 225000,  wetLeaseWeekly: 102000, maintPerFh: 870,  crewPerFh: 500,  crewCount: 2, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'b738f',    name: 'Boeing 737-800BCF',   manufacturer: 'Boeing',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 23.9,  rangeKm: 3750, speedKmh: 840, cruiseAltFt: 36000, fuelBurnPerKm: 3.5,   climbFuelL: 940,  pilotsPerSet: 2, cabinPerSet: 0, minRunwayM: 2100, turnaroundMin: 48, listPrice: 42000000,  monthlyLease: 245000,  wetLeaseWeekly: 112000, maintPerFh: 910,  crewPerFh: 520,  crewCount: 2, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'a321f',    name: 'Airbus A321P2F',      manufacturer: 'Airbus',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 27.9,  rangeKm: 3700, speedKmh: 828, cruiseAltFt: 37000, fuelBurnPerKm: 3.70,  climbFuelL: 990,  pilotsPerSet: 2, cabinPerSet: 0, minRunwayM: 2200, turnaroundMin: 50, listPrice: 49000000,  monthlyLease: 280000,  wetLeaseWeekly: 126000, maintPerFh: 960,  crewPerFh: 540,  crewCount: 2, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'b752f',    name: 'Boeing 757-200PCF',   manufacturer: 'Boeing',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 32.6,  rangeKm: 5834, speedKmh: 850, cruiseAltFt: 38000, fuelBurnPerKm: 4.30,  climbFuelL: 1300, pilotsPerSet: 2, cabinPerSet: 0, minRunwayM: 2200, turnaroundMin: 54, listPrice: 54000000,  monthlyLease: 310000,  wetLeaseWeekly: 142000, maintPerFh: 1150, crewPerFh: 620,  crewCount: 2, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'b763f',    name: 'Boeing 767-300F',     manufacturer: 'Boeing',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 52.5,  rangeKm: 6025, speedKmh: 851, cruiseAltFt: 38000, fuelBurnPerKm: 6.10,  climbFuelL: 2250, pilotsPerSet: 2, cabinPerSet: 0, minRunwayM: 2500, turnaroundMin: 64, listPrice: 220300000, monthlyLease: 760000,  wetLeaseWeekly: 330000, maintPerFh: 1560, crewPerFh: 780,  crewCount: 2, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'a333f',    name: 'Airbus A330-300P2F',  manufacturer: 'Airbus',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 61.0,  rangeKm: 6600, speedKmh: 870, cruiseAltFt: 39000, fuelBurnPerKm: 6.65,  climbFuelL: 2520, pilotsPerSet: 2, cabinPerSet: 0, minRunwayM: 2700, turnaroundMin: 68, listPrice: 195000000, monthlyLease: 740000,  wetLeaseWeekly: 325000, maintPerFh: 1640, crewPerFh: 800,  crewCount: 2, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'a330f',    name: 'Airbus A330-200F',    manufacturer: 'Airbus',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 65.0,  rangeKm: 7400, speedKmh: 870, cruiseAltFt: 39000, fuelBurnPerKm: 6.3,   climbFuelL: 2400, pilotsPerSet: 2, cabinPerSet: 0, minRunwayM: 2600, turnaroundMin: 68, listPrice: 241000000, monthlyLease: 840000,  wetLeaseWeekly: 365000, maintPerFh: 1680, crewPerFh: 820,  crewCount: 2, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'b777f',    name: 'Boeing 777F',         manufacturer: 'Boeing',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 102.0, rangeKm: 9200, speedKmh: 905, cruiseAltFt: 39000, fuelBurnPerKm: 8.1,   climbFuelL: 3150, pilotsPerSet: 3, cabinPerSet: 0, minRunwayM: 3000, turnaroundMin: 82, listPrice: 352000000, monthlyLease: 1180000, wetLeaseWeekly: 495000, maintPerFh: 2150, crewPerFh: 1050, crewCount: 3, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'a350f',    name: 'Airbus A350F',        manufacturer: 'Airbus',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 111.0, rangeKm: 8700, speedKmh: 903, cruiseAltFt: 41000, fuelBurnPerKm: 6.85,  climbFuelL: 2700, pilotsPerSet: 3, cabinPerSet: 0, minRunwayM: 2850, turnaroundMin: 84, listPrice: 358000000, monthlyLease: 1220000, wetLeaseWeekly: 515000, maintPerFh: 2040, crewPerFh: 1040, crewCount: 3, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'b778f',    name: 'Boeing 777-8F',       manufacturer: 'Boeing',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 118.2, rangeKm: 8167, speedKmh: 905, cruiseAltFt: 40000, fuelBurnPerKm: 7.45,  climbFuelL: 2920, pilotsPerSet: 3, cabinPerSet: 0, minRunwayM: 3050, turnaroundMin: 86, listPrice: 385000000, monthlyLease: 1310000, wetLeaseWeekly: 550000, maintPerFh: 2140, crewPerFh: 1080, crewCount: 3, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } },
    { id: 'b748f',    name: 'Boeing 747-8F',       manufacturer: 'Boeing',     category: 'cargo', isFreighter: true, maxSeats: 0, cabinUnits: 0, defaultLavs: 0, cargoTon: 137.7, rangeKm: 7630, speedKmh: 908, cruiseAltFt: 40000, fuelBurnPerKm: 11.00, climbFuelL: 3900, pilotsPerSet: 3, cabinPerSet: 0, minRunwayM: 3150, turnaroundMin: 94, listPrice: 419000000, monthlyLease: 1480000, wetLeaseWeekly: 620000, maintPerFh: 2780, crewPerFh: 1280, crewCount: 3, cabinLayout: { ecoCols: [0], bizCols: [0], firstCols: [0], aisles: 0, doubleDeck: false, layoutLabel: 'CARGO' } }
  ];
  var AIRCRAFT_MAP = {};
  AIRCRAFT_TYPES.forEach(function (t) { AIRCRAFT_MAP[t.id] = t; });

  // 8 aircraft-compatible propulsion groups (24 engine packages)
  var ENGINE_OPTIONS = {
    turboprop: [
      { id: 'pw127m',      name: 'PW127M Turboprop',             fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.06,  priceDelta: 0 },
      { id: 'pw127xt',     name: 'PW127XT-M Next-Gen',           fuelMult: 0.97, maintMult: 0.96, noisePenalty: -0.02, priceDelta: 650000 },
      { id: 'pw127_quiet', name: 'PW127XT Low-Noise Blades',     fuelMult: 0.95, maintMult: 1.04, noisePenalty: -0.10, priceDelta: 1100000 }
    ],
    regional_jet: [
      { id: 'reg_std',  name: 'Standard Regional Turbofan',      fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.08,  priceDelta: 0 },
      { id: 'cf34_eco', name: 'CF34-10E Eco-Kit',                fuelMult: 0.97, maintMult: 0.98, noisePenalty: -0.02, priceDelta: 950000 },
      { id: 'pw1500g',  name: 'PW1500G / PW1900G GTF',           fuelMult: 0.93, maintMult: 1.10, noisePenalty: -0.10, priceDelta: 1650000 }
    ],
    narrow_airbus: [
      { id: 'std_airbus', name: 'CFM56 / V2500 Baseline',        fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.08,  priceDelta: 0 },
      { id: 'cfm_leap1a', name: 'CFM LEAP-1A',                   fuelMult: 0.96, maintMult: 1.0,  noisePenalty: 0,     priceDelta: 2200000 },
      { id: 'pw1100g',    name: 'Pratt & Whitney PW1100G GTF',   fuelMult: 0.92, maintMult: 1.14, noisePenalty: -0.10, priceDelta: 2800000 }
    ],
    narrow_boeing: [
      { id: 'std_boeing',     name: 'CFM56-7B / RB211 Baseline', fuelMult: 1.0,  maintMult: 0.94, noisePenalty: 0.08,  priceDelta: 0 },
      { id: 'cfm_leap1b',     name: 'CFM LEAP-1B',               fuelMult: 0.96, maintMult: 1.0,  noisePenalty: 0,     priceDelta: 2200000 },
      { id: 'cfm_leap1b_pip', name: 'CFM LEAP-1B Tech-Insertion',fuelMult: 0.93, maintMult: 1.08, noisePenalty: -0.08, priceDelta: 2900000 }
    ],
    wide_airbus: [
      { id: 'wide_ab_std',  name: 'Standard High-Bypass (Airbus)', fuelMult: 1.0,  maintMult: 0.95, noisePenalty: 0.08,  priceDelta: 0 },
      { id: 'rr_trent7000', name: 'Rolls-Royce Trent 7000 / 900',  fuelMult: 0.95, maintMult: 1.02, noisePenalty: -0.05, priceDelta: 4800000 },
      { id: 'rr_trent_xwb', name: 'Rolls-Royce Trent XWB-84/97',   fuelMult: 0.92, maintMult: 1.10, noisePenalty: -0.12, priceDelta: 6200000 }
    ],
    wide_boeing: [
      { id: 'wide_bo_std', name: 'Standard High-Bypass (Boeing)', fuelMult: 1.0,  maintMult: 0.95, noisePenalty: 0.08,  priceDelta: 0 },
      { id: 'ge_genx',     name: 'GE GEnx-1B / GEnx-2B',          fuelMult: 0.95, maintMult: 1.02, noisePenalty: -0.04, priceDelta: 4800000 },
      { id: 'ge_ge9x',     name: 'GE90-115B / GE9X Ultra-Bypass', fuelMult: 0.92, maintMult: 1.11, noisePenalty: -0.10, priceDelta: 6400000 }
    ],
    cargo_narrow: [
      { id: 'cn_std',   name: 'CFM56 / V2500 Freighter Spec',    fuelMult: 1.0,  maintMult: 0.92, noisePenalty: 0.10,  priceDelta: 0 },
      { id: 'cn_eco',   name: 'LEAP / Eco-Cruise Freighter',     fuelMult: 0.96, maintMult: 1.02, noisePenalty: 0,     priceDelta: 1400000 },
      { id: 'cn_quiet', name: 'Stage-4 Night-Cargo Hush Kit',    fuelMult: 0.95, maintMult: 1.06, noisePenalty: -0.14, priceDelta: 1900000 }
    ],
    cargo_wide: [
      { id: 'cw_std',   name: 'Widebody Freighter Workhorse',    fuelMult: 1.0,  maintMult: 0.92, noisePenalty: 0.12,  priceDelta: 0 },
      { id: 'cw_hi',    name: 'GE90 / Trent XWB-F High-Thrust',  fuelMult: 0.96, maintMult: 1.02, noisePenalty: 0,     priceDelta: 3400000 },
      { id: 'cw_quiet', name: 'Stage-4 Quiet-Climb Freighter',   fuelMult: 0.94, maintMult: 1.08, noisePenalty: -0.14, priceDelta: 4400000 }
    ]
  };
  var ENGINE_MAP = {};
  Object.keys(ENGINE_OPTIONS).forEach(function (grp) {
    ENGINE_OPTIONS[grp].forEach(function (eng) {
      ENGINE_MAP[eng.id] = eng;
    });
  });

  function getEngineGroupForType(tp) {
    if (!tp) return 'narrow_airbus';
    if (tp.id === 'atr72') return 'turboprop';
    if (tp.isFreighter || tp.category === 'cargo') return (tp.cargoTon || 0) < 40 ? 'cargo_narrow' : 'cargo_wide';
    if (tp.category === 'regional') return 'regional_jet';
    if (tp.category === 'narrow') return tp.manufacturer === 'Boeing' ? 'narrow_boeing' : 'narrow_airbus';
    if (tp.category === 'wide') return tp.manufacturer === 'Boeing' ? 'wide_boeing' : 'wide_airbus';
    return 'narrow_airbus';
  }

  function getEngineOptionsForType(tp) {
    var grp = getEngineGroupForType(tp);
    return ENGINE_OPTIONS[grp] || ENGINE_OPTIONS.narrow_airbus;
  }

  var WAVES = [
    { id: 'morning', depHour: 7,  key: 'waveMorning', curfewSafe: true },
    { id: 'midday',  depHour: 13, key: 'waveMidday',  curfewSafe: true },
    { id: 'evening', depHour: 18, key: 'waveEvening', curfewSafe: true },
    { id: 'night',   depHour: 23, key: 'waveNight',   curfewSafe: false }
  ];

  var DIRECTORS = [
    { id: 'vp_pricing', key: 'dirPricing', monthlySalary: 48000, autoFlag: 'autoPricing' },
    { id: 'vp_maint',   key: 'dirMaint',   monthlySalary: 42000, autoFlag: 'autoMaint' },
    { id: 'vp_ops',     key: 'dirOps',     monthlySalary: 44000, autoFlag: 'autoCrew' },
    { id: 'vp_fuel',    key: 'dirFuel',    monthlySalary: 52000, autoFlag: 'autoHedge' }
  ];

  var FFP_TIERS = [
    { id: 'none',   setupCost: 0,       dailyOpCost: 0,    bizBoost: 0,    milesRevPerMember: 0 },
    { id: 'basic',  setupCost: 450000,  dailyOpCost: 1200, bizBoost: 0.12, milesRevPerMember: 0.08 },
    { id: 'silver', setupCost: 1400000, dailyOpCost: 3400, bizBoost: 0.24, milesRevPerMember: 0.16 },
    { id: 'elite',  setupCost: 3200000, dailyOpCost: 7500, bizBoost: 0.38, milesRevPerMember: 0.28 }
  ];

  var CURRENCIES = [
    { code: 'EUR', base: 0.92, vol: 0.012 },
    { code: 'GBP', base: 0.79, vol: 0.013 },
    { code: 'TRY', base: 34.50, vol: 0.032 },
    { code: 'CHF', base: 0.88, vol: 0.010 },
    { code: 'JPY', base: 152.0, vol: 0.020 },
    { code: 'CNY', base: 7.22, vol: 0.010 },
    { code: 'AED', base: 3.67, vol: 0.001 },
    { code: 'CAD', base: 1.38, vol: 0.011 },
    { code: 'BRL', base: 5.65, vol: 0.028 },
    { code: 'INR', base: 84.1, vol: 0.012 },
    { code: 'SGD', base: 1.34, vol: 0.009 },
    { code: 'AUD', base: 1.52, vol: 0.015 }
  ];

  // 100 Real-World-Inspired Global & Regional Competing Airlines
  var RIVALS = [
    // Turkey & Europe (14 core + 24 added = 38)
    { id: 'bosphorus', name: 'Bosphorus Air', iata: 'BP', color: '#b83232', hub: 'IST', strategy: 'hub_connector', priceIndex: 1.03, quality: 0.89, startFleet: 14, startCash: 28000000, routes: [['IST','LHR'],['IST','CDG'],['IST','FRA'],['IST','JFK'],['IST','DXB'],['IST','ESB'],['IST','ADB'],['IST','AYT'],['IST','CAI'],['IST','ICN']] },
    { id: 'pegajet', name: 'Marmara Jet', iata: 'MJ', color: '#b4690e', hub: 'SAW', strategy: 'ulcc', priceIndex: 0.80, quality: 0.66, startFleet: 10, startCash: 19000000, routes: [['SAW','ESB'],['SAW','ADB'],['SAW','AYT'],['SAW','TZX'],['SAW','STN'],['SAW','CDG'],['SAW','DXB'],['SAW','ATH']] },
    { id: 'euro', name: 'Hansa Group', iata: 'LH', color: '#1d4f91', hub: 'FRA', strategy: 'flag', priceIndex: 1.08, quality: 0.87, startFleet: 16, startCash: 34000000, routes: [['FRA','LHR'],['FRA','CDG'],['FRA','MAD'],['FRA','FCO'],['FRA','IST'],['FRA','JFK'],['FRA','ORD'],['FRA','SIN'],['FRA','HND'],['MUC','VIE']] },
    { id: 'albion', name: 'Albion Airways', iata: 'BA', color: '#2563eb', hub: 'LHR', strategy: 'flag', priceIndex: 1.11, quality: 0.86, startFleet: 15, startCash: 32000000, routes: [['LHR','JFK'],['LHR','LAX'],['LHR','SFO'],['LHR','DXB'],['LHR','SIN'],['LHR','CDG'],['LHR','MAD'],['LHR','DUB'],['LHR','IST'],['LHR','BCN']] },
    { id: 'galia', name: 'Air Gallia', iata: 'AG', color: '#3b82f6', hub: 'CDG', strategy: 'flag', priceIndex: 1.07, quality: 0.85, startFleet: 14, startCash: 29000000, routes: [['CDG','JFK'],['CDG','LAX'],['CDG','DXB'],['CDG','HND'],['CDG','SIN'],['CDG','FCO'],['CDG','BCN'],['CDG','CMN'],['CDG','IST']] },
    { id: 'tulip', name: 'Royal Dutch Air', iata: 'RD', color: '#0284c7', hub: 'AMS', strategy: 'hub_connector', priceIndex: 1.05, quality: 0.88, startFleet: 12, startCash: 25000000, routes: [['AMS','LHR'],['AMS','JFK'],['AMS','ATL'],['AMS','SIN'],['AMS','NBO'],['AMS','IST'],['AMS','MAD'],['AMS','CPH']] },
    { id: 'iberiax', name: 'Iberia Lineas', iata: 'IB', color: '#dc2626', hub: 'MAD', strategy: 'flag', priceIndex: 1.02, quality: 0.81, startFleet: 12, startCash: 22000000, routes: [['MAD','BCN'],['MAD','LIS'],['MAD','LHR'],['MAD','CDG'],['MAD','BOG'],['MAD','MEX'],['MAD','EZE'],['MAD','MIA']] },
    { id: 'irish', name: 'Emerald Air', iata: 'EA', color: '#0f766e', hub: 'DUB', strategy: 'ulcc', priceIndex: 0.76, quality: 0.62, startFleet: 14, startCash: 26000000, routes: [['DUB','STN'],['STN','BCN'],['STN','FCO'],['STN','ATH'],['STN','BUD'],['STN','WAW'],['DUB','MAD'],['DUB','AMS']] },
    { id: 'orange', name: 'EuroHopper', iata: 'EH', color: '#d97706', hub: 'LGW', strategy: 'ulcc', priceIndex: 0.81, quality: 0.67, startFleet: 11, startCash: 21000000, routes: [['LGW','BCN'],['LGW','AMS'],['LGW','LIS'],['LGW','AYT'],['ORY','BCN'],['ORY','MXP'],['LGW','ATH'],['MXP','MAD']] },
    { id: 'danube', name: 'Danube LowCost', iata: 'DL', color: '#7c3aed', hub: 'BUD', strategy: 'ulcc', priceIndex: 0.78, quality: 0.64, startFleet: 10, startCash: 18000000, routes: [['BUD','LTN'],['BUD','FCO'],['BUD','MAD'],['BUD','WAW'],['BUD','IST'],['WAW','STN'],['BUD','ATH'],['VIE','BCN']] },
    { id: 'alps', name: 'Helvetia Air', iata: 'HV', color: '#991b1b', hub: 'ZRH', strategy: 'flag', priceIndex: 1.16, quality: 0.92, startFleet: 9, startCash: 24000000, routes: [['ZRH','LHR'],['ZRH','JFK'],['ZRH','SFO'],['ZRH','SIN'],['ZRH','DXB'],['ZRH','FRA'],['ZRH','MXP'],['ZRH','IST']] },
    { id: 'roma', name: 'Italia Sky', iata: 'IS', color: '#15803d', hub: 'FCO', strategy: 'flag', priceIndex: 1.00, quality: 0.78, startFleet: 9, startCash: 17000000, routes: [['FCO','MXP'],['FCO','CDG'],['FCO','MAD'],['FCO','JFK'],['FCO','MIA'],['FCO','CAI'],['FCO','ATH'],['FCO','IST']] },
    { id: 'nordic', name: 'Scandic Airlines', iata: 'SC', color: '#1e40af', hub: 'CPH', strategy: 'regional', priceIndex: 1.04, quality: 0.82, startFleet: 9, startCash: 18000000, routes: [['CPH','ARN'],['CPH','OSL'],['CPH','HEL'],['CPH','LHR'],['CPH','AMS'],['CPH','EWR'],['ARN','FRA'],['OSL','CDG']] },
    { id: 'aegean', name: 'Aegean Wings', iata: 'AW', color: '#4f46e5', hub: 'ATH', strategy: 'regional', priceIndex: 0.92, quality: 0.80, startFleet: 8, startCash: 16000000, routes: [['ATH','IST'],['ATH','FCO'],['ATH','LHR'],['ATH','FRA'],['ATH','CDG'],['ATH','CAI'],['ATH','ADB'],['ATH','VIE']] },
    { id: 'sunexpr', name: 'Riviera SunJet', iata: 'RS', color: '#c2410c', hub: 'AYT', strategy: 'ulcc', priceIndex: 0.83, quality: 0.70, startFleet: 10, startCash: 17000000, routes: [] },
    { id: 'izair', name: 'Ionia Express', iata: 'IX', color: '#0369a1', hub: 'ADB', strategy: 'regional', priceIndex: 0.87, quality: 0.73, startFleet: 7, startCash: 13000000, routes: [] },
    { id: 'anatol', name: 'Central Anatolia Air', iata: 'CA', color: '#1e3a8a', hub: 'ESB', strategy: 'regional', priceIndex: 0.89, quality: 0.74, startFleet: 8, startCash: 14500000, routes: [] },
    { id: 'catalan', name: 'Catalonia Air', iata: 'CT', color: '#b45309', hub: 'BCN', strategy: 'ulcc', priceIndex: 0.80, quality: 0.68, startFleet: 11, startCash: 19500000, routes: [] },
    { id: 'austra', name: 'Tyrol Austrian', iata: 'TY', color: '#b91c1c', hub: 'VIE', strategy: 'flag', priceIndex: 1.07, quality: 0.86, startFleet: 10, startCash: 21000000, routes: [] },
    { id: 'luso', name: 'Atlantico Portugal', iata: 'LP', color: '#166534', hub: 'LIS', strategy: 'flag', priceIndex: 0.99, quality: 0.80, startFleet: 10, startCash: 19000000, routes: [] },
    { id: 'lombard', name: 'Lombardia Airways', iata: 'LM', color: '#1e40af', hub: 'MXP', strategy: 'regional', priceIndex: 0.95, quality: 0.77, startFleet: 8, startCash: 15500000, routes: [] },
    { id: 'vistula', name: 'Vistula Polish', iata: 'VP', color: '#991b1b', hub: 'WAW', strategy: 'flag', priceIndex: 0.94, quality: 0.79, startFleet: 10, startCash: 18500000, routes: [] },
    { id: 'svea', name: 'Svea Connect', iata: 'SV', color: '#1d4ed8', hub: 'ARN', strategy: 'regional', priceIndex: 1.02, quality: 0.82, startFleet: 8, startCash: 16500000, routes: [] },
    { id: 'fjord', name: 'Fjord Air', iata: 'FJ', color: '#be123c', hub: 'OSL', strategy: 'ulcc', priceIndex: 0.84, quality: 0.71, startFleet: 9, startCash: 17000000, routes: [] },
    { id: 'finnic', name: 'Boreal Finland', iata: 'BF', color: '#0c4a6e', hub: 'HEL', strategy: 'hub_connector', priceIndex: 1.05, quality: 0.87, startFleet: 10, startCash: 21000000, routes: [] },
    { id: 'bohemia', name: 'Bohemia Jet', iata: 'BJ', color: '#3730a3', hub: 'PRG', strategy: 'regional', priceIndex: 0.91, quality: 0.75, startFleet: 7, startCash: 13500000, routes: [] },
    { id: 'brabant', name: 'Brabant Lines', iata: 'BL', color: '#9f1239', hub: 'BRU', strategy: 'flag', priceIndex: 1.04, quality: 0.82, startFleet: 8, startCash: 17500000, routes: [] },
    { id: 'leman', name: 'Leman Executive', iata: 'LE', color: '#7f1d1d', hub: 'GVA', strategy: 'regional', priceIndex: 1.12, quality: 0.88, startFleet: 7, startCash: 18000000, routes: [] },
    { id: 'mercia', name: 'Northern Britain Air', iata: 'NB', color: '#0f766e', hub: 'MAN', strategy: 'ulcc', priceIndex: 0.82, quality: 0.69, startFleet: 9, startCash: 16500000, routes: [] },
    { id: 'celtic', name: 'Caledonia Wings', iata: 'CD', color: '#1e3a8a', hub: 'EDI', strategy: 'regional', priceIndex: 0.93, quality: 0.76, startFleet: 6, startCash: 12000000, routes: [] },
    { id: 'bavaria', name: 'Isar Air', iata: 'IA', color: '#0369a1', hub: 'MUC', strategy: 'flag', priceIndex: 1.06, quality: 0.86, startFleet: 10, startCash: 22000000, routes: [] },
    { id: 'rhine', name: 'Rhine Express', iata: 'RE', color: '#475569', hub: 'DUS', strategy: 'ulcc', priceIndex: 0.81, quality: 0.68, startFleet: 8, startCash: 15000000, routes: [] },
    { id: 'hamburg', name: 'Hanseatic North', iata: 'HN', color: '#1d4f91', hub: 'HAM', strategy: 'regional', priceIndex: 0.96, quality: 0.78, startFleet: 7, startCash: 14000000, routes: [] },
    { id: 'alpine', name: 'Alpine Crest', iata: 'AC', color: '#991b1b', hub: 'BSL', strategy: 'ulcc', priceIndex: 0.83, quality: 0.70, startFleet: 7, startCash: 13500000, routes: [] },
    { id: 'carpath', name: 'Carpathia Air', iata: 'CR', color: '#334155', hub: 'OTP', strategy: 'regional', priceIndex: 0.88, quality: 0.73, startFleet: 7, startCash: 12500000, routes: [] },
    { id: 'balkan', name: 'Adriatic Link', iata: 'AD', color: '#0f766e', hub: 'BEG', strategy: 'regional', priceIndex: 0.86, quality: 0.72, startFleet: 7, startCash: 12500000, routes: [] },
    { id: 'cyprus', name: 'Levant Med Air', iata: 'LV', color: '#b4690e', hub: 'LCA', strategy: 'regional', priceIndex: 0.89, quality: 0.73, startFleet: 6, startCash: 11500000, routes: [] },
    { id: 'iceland', name: 'Reykjavik Bridge', iata: 'RB', color: '#0284c7', hub: 'KEF', strategy: 'hub_connector', priceIndex: 0.92, quality: 0.79, startFleet: 8, startCash: 17000000, routes: [] },
    // Middle East, Caucasus & Central Asia (4 core + 10 added = 14)
    { id: 'desert', name: 'Emirates Horizon', iata: 'EM', color: '#b45309', hub: 'DXB', strategy: 'hub_connector', priceIndex: 1.06, quality: 0.95, startFleet: 18, startCash: 42000000, routes: [['DXB','IST'],['DXB','LHR'],['DXB','CDG'],['DXB','JFK'],['DXB','SIN'],['DXB','BKK'],['DXB','DEL'],['DXB','BOM'],['DXB','SYD'],['DXB','CAI']] },
    { id: 'qatar', name: 'Al Maha Global', iata: 'QM', color: '#881337', hub: 'DOH', strategy: 'hub_connector', priceIndex: 1.05, quality: 0.96, startFleet: 16, startCash: 38000000, routes: [['DOH','LHR'],['DOH','CDG'],['DOH','IST'],['DOH','JFK'],['DOH','SIN'],['DOH','BKK'],['DOH','DEL'],['DOH','SYD'],['DOH','JNB'],['DOH','CAI']] },
    { id: 'saudia', name: 'Arabia Flag', iata: 'SA', color: '#166534', hub: 'RUH', strategy: 'flag', priceIndex: 0.99, quality: 0.83, startFleet: 11, startCash: 25000000, routes: [['RUH','JED'],['RUH','DXB'],['RUH','CAI'],['RUH','IST'],['RUH','LHR'],['JED','CAI'],['JED','IST'],['RUH','DEL']] },
    { id: 'nile', name: 'Nile Airways', iata: 'NA', color: '#a16207', hub: 'CAI', strategy: 'regional', priceIndex: 0.90, quality: 0.72, startFleet: 8, startCash: 15000000, routes: [['CAI','DXB'],['CAI','RUH'],['CAI','IST'],['CAI','LHR'],['CAI','FCO'],['CAI','ADD'],['CAI','NBO'],['CAI','JED']] },
    { id: 'etihad', name: 'Oasis Pearl Air', iata: 'OP', color: '#92400e', hub: 'AUH', strategy: 'hub_connector', priceIndex: 1.04, quality: 0.92, startFleet: 14, startCash: 32000000, routes: [] },
    { id: 'redsea', name: 'Red Sea Lines', iata: 'RL', color: '#0f766e', hub: 'JED', strategy: 'flag', priceIndex: 0.96, quality: 0.78, startFleet: 10, startCash: 20000000, routes: [] },
    { id: 'kuwaitx', name: 'Gulf Meridian', iata: 'GM', color: '#1e3a8a', hub: 'KWI', strategy: 'flag', priceIndex: 1.00, quality: 0.81, startFleet: 9, startCash: 19500000, routes: [] },
    { id: 'omanx', name: 'Arabian Sea Air', iata: 'AS', color: '#0369a1', hub: 'MCT', strategy: 'regional', priceIndex: 0.95, quality: 0.82, startFleet: 8, startCash: 17000000, routes: [] },
    { id: 'jordan', name: 'Petra Royal', iata: 'PR', color: '#7f1d1d', hub: 'AMM', strategy: 'regional', priceIndex: 0.93, quality: 0.77, startFleet: 7, startCash: 14000000, routes: [] },
    { id: 'telaviv', name: 'Sharon Sky', iata: 'SS', color: '#1d4ed8', hub: 'TLV', strategy: 'flag', priceIndex: 1.05, quality: 0.83, startFleet: 9, startCash: 20000000, routes: [] },
    { id: 'bahrain', name: 'Dilmun Gulf', iata: 'DG', color: '#9f1239', hub: 'BAH', strategy: 'regional', priceIndex: 0.98, quality: 0.82, startFleet: 7, startCash: 16000000, routes: [] },
    { id: 'caspian', name: 'Caspian Wings', iata: 'CP', color: '#1d4f91', hub: 'GYD', strategy: 'flag', priceIndex: 0.94, quality: 0.79, startFleet: 8, startCash: 16500000, routes: [] },
    { id: 'caucas', name: 'Colchis Air', iata: 'CL', color: '#b83232', hub: 'TBS', strategy: 'regional', priceIndex: 0.87, quality: 0.73, startFleet: 5, startCash: 11000000, routes: [] },
    { id: 'steppe', name: 'Silk Road Astana', iata: 'KZ', color: '#0284c7', hub: 'ALA', strategy: 'hub_connector', priceIndex: 0.95, quality: 0.82, startFleet: 9, startCash: 18500000, routes: [] },
    // Africa (2 core + 8 added = 10)
    { id: 'savanna', name: 'Horn of Africa Air', iata: 'HA', color: '#4d7c0f', hub: 'ADD', strategy: 'hub_connector', priceIndex: 0.95, quality: 0.78, startFleet: 11, startCash: 20000000, routes: [['ADD','DXB'],['ADD','NBO'],['ADD','JNB'],['ADD','CAI'],['ADD','LOS'],['ADD','LHR'],['ADD','DEL'],['ADD','BKK']] },
    { id: 'atlas', name: 'Maghreb Royal', iata: 'MR', color: '#be123c', hub: 'CMN', strategy: 'regional', priceIndex: 0.96, quality: 0.76, startFleet: 8, startCash: 15000000, routes: [['CMN','CDG'],['CMN','MAD'],['CMN','LHR'],['CMN','IST'],['CMN','JFK'],['CMN','LOS'],['CMN','DXB']] },
    { id: 'gauteng', name: 'Highveld Airways', iata: 'ZA', color: '#166534', hub: 'JNB', strategy: 'flag', priceIndex: 0.98, quality: 0.80, startFleet: 10, startCash: 20000000, routes: [] },
    { id: 'cape', name: 'Table Mountain Jet', iata: 'TM', color: '#0f766e', hub: 'CPT', strategy: 'regional', priceIndex: 0.94, quality: 0.79, startFleet: 7, startCash: 14000000, routes: [] },
    { id: 'safari', name: 'Rift Valley Air', iata: 'RV', color: '#b83232', hub: 'NBO', strategy: 'hub_connector', priceIndex: 0.96, quality: 0.78, startFleet: 9, startCash: 17500000, routes: [] },
    { id: 'lagos', name: 'West Africa Star', iata: 'WA', color: '#15803d', hub: 'LOS', strategy: 'regional', priceIndex: 0.91, quality: 0.71, startFleet: 8, startCash: 15000000, routes: [] },
    { id: 'alger', name: 'Numidia Air', iata: 'NM', color: '#991b1b', hub: 'ALG', strategy: 'regional', priceIndex: 0.89, quality: 0.71, startFleet: 7, startCash: 13500000, routes: [] },
    { id: 'carth', name: 'Carthage Lines', iata: 'CG', color: '#dc2626', hub: 'TUN', strategy: 'regional', priceIndex: 0.88, quality: 0.72, startFleet: 6, startCash: 12000000, routes: [] },
    { id: 'accra', name: 'Gold Coast Air', iata: 'GC', color: '#b4690e', hub: 'ACC', strategy: 'regional', priceIndex: 0.90, quality: 0.70, startFleet: 6, startCash: 11500000, routes: [] },
    { id: 'sereng', name: 'Kilimanjaro Air', iata: 'KJ', color: '#0369a1', hub: 'DAR', strategy: 'regional', priceIndex: 0.91, quality: 0.73, startFleet: 6, startCash: 12000000, routes: [] },
    // North & South America (7 core + 13 added = 20)
    { id: 'delta', name: 'Metro America', iata: 'MA', color: '#1e3a8a', hub: 'ATL', strategy: 'hub_connector', priceIndex: 1.04, quality: 0.82, startFleet: 18, startCash: 38000000, routes: [['ATL','JFK'],['ATL','LAX'],['ATL','ORD'],['ATL','DFW'],['ATL','MIA'],['ATL','LHR'],['ATL','CDG'],['ATL','AMS'],['ATL','MEX']] },
    { id: 'united', name: 'Continental Wings', iata: 'CW', color: '#1d4ed8', hub: 'ORD', strategy: 'flag', priceIndex: 1.03, quality: 0.80, startFleet: 16, startCash: 34000000, routes: [['ORD','EWR'],['ORD','LAX'],['ORD','SFO'],['ORD','DEN'],['ORD','LHR'],['ORD','FRA'],['EWR','CDG'],['SFO','HND'],['SFO','SYD']] },
    { id: 'liberty', name: 'Liberty Airlines', iata: 'LA', color: '#b91c1c', hub: 'DFW', strategy: 'flag', priceIndex: 1.01, quality: 0.79, startFleet: 16, startCash: 33000000, routes: [['DFW','MIA'],['DFW','LAX'],['DFW','JFK'],['DFW','ORD'],['DFW','MEX'],['DFW','LHR'],['MIA','GRU'],['MIA','BOG'],['MIA','EZE']] },
    { id: 'swnorth', name: 'Horizon West', iata: 'HW', color: '#ea580c', hub: 'DEN', strategy: 'ulcc', priceIndex: 0.82, quality: 0.74, startFleet: 13, startCash: 24000000, routes: [['DEN','LAX'],['DEN','SEA'],['DEN','ORD'],['DEN','DFW'],['DEN','ATL'],['LAX','SFO'],['LAX','SEA'],['SEA','SFO']] },
    { id: 'maple', name: 'Maple Leaf Air', iata: 'ML', color: '#dc2626', hub: 'YYZ', strategy: 'flag', priceIndex: 1.05, quality: 0.83, startFleet: 11, startCash: 22000000, routes: [['YYZ','YVR'],['YYZ','LHR'],['YYZ','CDG'],['YYZ','FRA'],['YYZ','LAX'],['YYZ','MIA'],['YVR','HND'],['YVR','ICN']] },
    { id: 'latamx', name: 'Andes Brasil Air', iata: 'AB', color: '#6b21a8', hub: 'GRU', strategy: 'hub_connector', priceIndex: 0.96, quality: 0.79, startFleet: 12, startCash: 21000000, routes: [['GRU','EZE'],['GRU','SCL'],['GRU','BOG'],['GRU','LIM'],['GRU','MIA'],['GRU','LIS'],['GRU','MAD'],['SCL','LIM']] },
    { id: 'copa', name: 'Isthmus Connect', iata: 'IC', color: '#0369a1', hub: 'PTY', strategy: 'hub_connector', priceIndex: 0.94, quality: 0.80, startFleet: 9, startCash: 16000000, routes: [['PTY','MIA'],['PTY','BOG'],['PTY','LIM'],['PTY','MEX'],['PTY','GRU'],['PTY','JFK'],['PTY','SCL']] },
    { id: 'empire', name: 'Empire Transatlantic', iata: 'ET', color: '#1e40af', hub: 'JFK', strategy: 'flag', priceIndex: 1.06, quality: 0.83, startFleet: 14, startCash: 30000000, routes: [] },
    { id: 'pacwest', name: 'Pacific Coast Air', iata: 'PC', color: '#0284c7', hub: 'LAX', strategy: 'flag', priceIndex: 1.02, quality: 0.81, startFleet: 13, startCash: 27000000, routes: [] },
    { id: 'bayair', name: 'Golden Gate Jet', iata: 'GG', color: '#1d4f91', hub: 'SFO', strategy: 'ulcc', priceIndex: 0.84, quality: 0.76, startFleet: 10, startCash: 21000000, routes: [] },
    { id: 'tropmia', name: 'Biscayne Airways', iata: 'BY', color: '#0f766e', hub: 'MIA', strategy: 'hub_connector', priceIndex: 0.99, quality: 0.79, startFleet: 11, startCash: 23000000, routes: [] },
    { id: 'cascad', name: 'Cascade Airlines', iata: 'CS', color: '#166534', hub: 'SEA', strategy: 'regional', priceIndex: 0.96, quality: 0.84, startFleet: 11, startCash: 23000000, routes: [] },
    { id: 'neweng', name: 'Beacon Hill Air', iata: 'BH', color: '#334155', hub: 'BOS', strategy: 'ulcc', priceIndex: 0.83, quality: 0.75, startFleet: 10, startCash: 20000000, routes: [] },
    { id: 'capitol', name: 'Potomac Express', iata: 'PE', color: '#1e3a8a', hub: 'IAD', strategy: 'flag', priceIndex: 1.04, quality: 0.81, startFleet: 10, startCash: 22000000, routes: [] },
    { id: 'desertus', name: 'Sonora West', iata: 'SW', color: '#b45309', hub: 'PHX', strategy: 'ulcc', priceIndex: 0.79, quality: 0.69, startFleet: 10, startCash: 18500000, routes: [] },
    { id: 'vancouv', name: 'Pacific Maple', iata: 'PM', color: '#b91c1c', hub: 'YVR', strategy: 'regional', priceIndex: 1.00, quality: 0.82, startFleet: 8, startCash: 17500000, routes: [] },
    { id: 'laurent', name: 'St. Lawrence Air', iata: 'SL', color: '#0369a1', hub: 'YUL', strategy: 'regional', priceIndex: 0.99, quality: 0.80, startFleet: 8, startCash: 17000000, routes: [] },
    { id: 'aztec', name: 'Azteca Global', iata: 'AZ', color: '#15803d', hub: 'MEX', strategy: 'flag', priceIndex: 0.95, quality: 0.78, startFleet: 11, startCash: 21000000, routes: [] },
    { id: 'eldorado', name: 'El Dorado Air', iata: 'ED', color: '#1e40af', hub: 'BOG', strategy: 'hub_connector', priceIndex: 0.92, quality: 0.76, startFleet: 9, startCash: 17000000, routes: [] },
    { id: 'pampas', name: 'Pampas Argentina', iata: 'PA', color: '#0284c7', hub: 'EZE', strategy: 'flag', priceIndex: 0.94, quality: 0.75, startFleet: 9, startCash: 16500000, routes: [] },
    // Asia-Pacific & Oceania (5 core + 13 added = 18)
    { id: 'pacific', name: 'Singapore Crest', iata: 'SQ', color: '#0f766e', hub: 'SIN', strategy: 'hub_connector', priceIndex: 1.08, quality: 0.96, startFleet: 16, startCash: 38000000, routes: [['SIN','SYD'],['SIN','MEL'],['SIN','HND'],['SIN','ICN'],['SIN','HKG'],['SIN','BKK'],['SIN','KUL'],['SIN','CGK'],['SIN','DEL'],['SIN','LHR']] },
    { id: 'sakura', name: 'Nippon Global', iata: 'NG', color: '#1d4f91', hub: 'HND', strategy: 'flag', priceIndex: 1.09, quality: 0.94, startFleet: 15, startCash: 34000000, routes: [['HND','ICN'],['HND','PVG'],['HND','SIN'],['HND','BKK'],['HND','LAX'],['HND','SFO'],['HND','LHR'],['NRT','SYD'],['NRT','HKG']] },
    { id: 'dragon', name: 'Dragon Pacific', iata: 'DP', color: '#9f1239', hub: 'PEK', strategy: 'flag', priceIndex: 0.97, quality: 0.82, startFleet: 16, startCash: 34000000, routes: [['PEK','PVG'],['PEK','CAN'],['PEK','ICN'],['PEK','HND'],['PEK','SIN'],['PEK','FRA'],['PVG','LAX'],['PVG','SYD'],['HKG','BKK']] },
    { id: 'indus', name: 'IndiAir', iata: 'IN', color: '#4338ca', hub: 'DEL', strategy: 'ulcc', priceIndex: 0.77, quality: 0.70, startFleet: 14, startCash: 25000000, routes: [['DEL','BOM'],['DEL','DXB'],['DEL','SIN'],['DEL','BKK'],['DEL','DOH'],['BOM','DXB'],['BOM','SIN'],['DEL','IST']] },
    { id: 'kanga', name: 'Southern Cross Air', iata: 'SX', color: '#b91c1c', hub: 'SYD', strategy: 'flag', priceIndex: 1.08, quality: 0.87, startFleet: 10, startCash: 22000000, routes: [['SYD','MEL'],['SYD','AKL'],['SYD','SIN'],['SYD','HKG'],['SYD','LAX'],['SYD','NRT'],['MEL','SIN'],['MEL','AKL']] },
    { id: 'deccan', name: 'Mumbai Express', iata: 'MX', color: '#9a3412', hub: 'BOM', strategy: 'flag', priceIndex: 0.93, quality: 0.77, startFleet: 12, startCash: 22000000, routes: [] },
    { id: 'karnat', name: 'Deccan Wings', iata: 'DW', color: '#4f46e5', hub: 'BLR', strategy: 'ulcc', priceIndex: 0.78, quality: 0.69, startFleet: 9, startCash: 17000000, routes: [] },
    { id: 'siam', name: 'Siam Royal Air', iata: 'SR', color: '#6b21a8', hub: 'BKK', strategy: 'hub_connector', priceIndex: 0.96, quality: 0.85, startFleet: 13, startCash: 25000000, routes: [] },
    { id: 'cathayx', name: 'Victoria Harbour Air', iata: 'VH', color: '#0f766e', hub: 'HKG', strategy: 'hub_connector', priceIndex: 1.07, quality: 0.93, startFleet: 14, startCash: 32000000, routes: [] },
    { id: 'formosa', name: 'Formosa Sky', iata: 'FS', color: '#15803d', hub: 'TPE', strategy: 'flag', priceIndex: 1.02, quality: 0.89, startFleet: 11, startCash: 23000000, routes: [] },
    { id: 'hanair', name: 'Morning Calm Air', iata: 'MC', color: '#0284c7', hub: 'ICN', strategy: 'hub_connector', priceIndex: 1.04, quality: 0.91, startFleet: 14, startCash: 30000000, routes: [] },
    { id: 'yangtze', name: 'Yangtze East', iata: 'YE', color: '#1e3a8a', hub: 'PVG', strategy: 'flag', priceIndex: 0.96, quality: 0.81, startFleet: 14, startCash: 28000000, routes: [] },
    { id: 'pearl', name: 'Canton Southern', iata: 'CN', color: '#0369a1', hub: 'CAN', strategy: 'flag', priceIndex: 0.95, quality: 0.80, startFleet: 14, startCash: 27000000, routes: [] },
    { id: 'malay', name: 'Peninsula Air', iata: 'PL', color: '#b91c1c', hub: 'KUL', strategy: 'ulcc', priceIndex: 0.78, quality: 0.70, startFleet: 12, startCash: 21000000, routes: [] },
    { id: 'garudax', name: 'Archipelago Air', iata: 'AR', color: '#0c4a6e', hub: 'CGK', strategy: 'flag', priceIndex: 0.91, quality: 0.76, startFleet: 11, startCash: 19500000, routes: [] },
    { id: 'luzon', name: 'Manila Pearl', iata: 'MP', color: '#1d4ed8', hub: 'MNL', strategy: 'regional', priceIndex: 0.88, quality: 0.73, startFleet: 9, startCash: 16000000, routes: [] },
    { id: 'mekong', name: 'Mekong Lotus', iata: 'MK', color: '#0f766e', hub: 'SGN', strategy: 'regional', priceIndex: 0.90, quality: 0.78, startFleet: 9, startCash: 17000000, routes: [] },
    { id: 'tasman', name: 'Tasman Kiwi', iata: 'TK', color: '#334155', hub: 'AKL', strategy: 'flag', priceIndex: 1.07, quality: 0.88, startFleet: 9, startCash: 20000000, routes: [] }
  ];

  // Realistic Real-World Scale Metadata (targetRoutes, startFleet, multi-hub focusBases)
  var RIVAL_SCALE = {
    // Mega Global / Point-to-Point Carriers (50–95 routes)
    irish:     { target: 95, fleet: 90, cash: 85000000, focusBases: ['STN', 'BCN', 'MXP', 'BER'] },
    bosphorus: { target: 88, fleet: 80, cash: 78000000 },
    united:    { target: 85, fleet: 84, cash: 82000000, focusBases: ['EWR', 'SFO', 'DEN', 'IAD'] },
    liberty:   { target: 85, fleet: 84, cash: 80000000, focusBases: ['MIA', 'CLT', 'PHX', 'JFK'] },
    delta:     { target: 85, fleet: 84, cash: 86000000, focusBases: ['JFK', 'LAX', 'SEA', 'BOS'] },
    euro:      { target: 68, fleet: 66, cash: 68000000, focusBases: ['MUC'] },
    dragon:    { target: 62, fleet: 60, cash: 62000000 },
    yangtze:   { target: 58, fleet: 56, cash: 58000000 },
    pearl:     { target: 58, fleet: 56, cash: 56000000 },
    desert:    { target: 56, fleet: 54, cash: 76000000 },
    qatar:     { target: 56, fleet: 54, cash: 72000000 },
    indus:     { target: 56, fleet: 56, cash: 54000000, focusBases: ['BOM', 'BLR'] },
    swnorth:   { target: 55, fleet: 58, cash: 56000000, focusBases: ['LAS', 'PHX', 'MCO'] },
    albion:    { target: 52, fleet: 50, cash: 60000000 },
    galia:     { target: 52, fleet: 50, cash: 58000000 },
    // Major / Mid-Size Carriers (16–44 routes)
    orange:    { target: 42, fleet: 40, cash: 42000000, focusBases: ['ORY', 'MXP'] },
    danube:    { target: 38, fleet: 36, cash: 38000000, focusBases: ['LTN', 'WAW'] },
    tulip:     { target: 38, fleet: 36, cash: 46000000 },
    sakura:    { target: 38, fleet: 38, cash: 52000000, focusBases: ['NRT'] },
    maple:     { target: 36, fleet: 36, cash: 44000000, focusBases: ['YVR', 'YUL'] },
    pacific:   { target: 36, fleet: 36, cash: 56000000 },
    iberiax:   { target: 35, fleet: 34, cash: 40000000 },
    hanair:    { target: 35, fleet: 34, cash: 46000000 },
    latamx:    { target: 34, fleet: 32, cash: 38000000, focusBases: ['SCL', 'LIM'] },
    savanna:   { target: 34, fleet: 30, cash: 36000000 },
    pegajet:   { target: 32, fleet: 30, cash: 35000000, focusBases: ['AYT', 'ADB'] },
    cathayx:   { target: 32, fleet: 32, cash: 48000000 },
    saudia:    { target: 30, fleet: 28, cash: 42000000, focusBases: ['JED'] },
    etihad:    { target: 28, fleet: 28, cash: 46000000 },
    malay:     { target: 28, fleet: 26, cash: 34000000 },
    siam:      { target: 26, fleet: 24, cash: 36000000 },
    kanga:     { target: 26, fleet: 24, cash: 38000000, focusBases: ['MEL'] },
    alps:      { target: 24, fleet: 22, cash: 36000000 },
    roma:      { target: 24, fleet: 22, cash: 30000000 },
    nordic:    { target: 24, fleet: 22, cash: 32000000 },
    bavaria:   { target: 24, fleet: 22, cash: 34000000 },
    empire:    { target: 24, fleet: 22, cash: 38000000 },
    pacwest:   { target: 24, fleet: 22, cash: 36000000 },
    austra:    { target: 22, fleet: 20, cash: 30000000 },
    luso:      { target: 22, fleet: 20, cash: 28000000 },
    vistula:   { target: 22, fleet: 20, cash: 28000000 },
    catalan:   { target: 22, fleet: 20, cash: 29000000 },
    deccan:    { target: 22, fleet: 20, cash: 30000000 },
    aztec:     { target: 22, fleet: 20, cash: 30000000 },
    aegean:    { target: 20, fleet: 18, cash: 26000000 },
    finnic:    { target: 20, fleet: 18, cash: 29000000 },
    garudax:   { target: 20, fleet: 18, cash: 26000000 },
    sunexpr:   { target: 18, fleet: 18, cash: 25000000 },
    redsea:    { target: 18, fleet: 16, cash: 25000000 },
    gauteng:   { target: 18, fleet: 16, cash: 26000000 },
    tropmia:   { target: 18, fleet: 16, cash: 26000000 },
    cascad:    { target: 18, fleet: 16, cash: 27000000 },
    formosa:   { target: 18, fleet: 16, cash: 27000000 },
    nile:      { target: 16, fleet: 14, cash: 22000000 },
    atlas:     { target: 16, fleet: 14, cash: 22000000 },
    copa:      { target: 16, fleet: 14, cash: 24000000 },
    bayair:    { target: 16, fleet: 14, cash: 24000000 },
    neweng:    { target: 16, fleet: 14, cash: 24000000 },
    capitol:   { target: 16, fleet: 14, cash: 25000000 },
    desertus:  { target: 16, fleet: 14, cash: 22000000 },
    eldorado:  { target: 16, fleet: 14, cash: 22000000 },
    pampas:    { target: 16, fleet: 14, cash: 21000000 },
    karnat:    { target: 16, fleet: 14, cash: 22000000 },
    mercia:    { target: 16, fleet: 14, cash: 22000000 },
    // Regional / Boutique / Smaller Carriers (4–14 routes)
    fjord:     { target: 14, fleet: 12, cash: 20000000 },
    svea:      { target: 14, fleet: 12, cash: 20000000 },
    lombard:   { target: 14, fleet: 12, cash: 19000000 },
    brabant:   { target: 14, fleet: 12, cash: 21000000 },
    rhine:     { target: 14, fleet: 12, cash: 19000000 },
    kuwaitx:   { target: 14, fleet: 12, cash: 23000000 },
    telaviv:   { target: 14, fleet: 12, cash: 22000000 },
    steppe:    { target: 14, fleet: 12, cash: 21000000 },
    safari:    { target: 14, fleet: 12, cash: 20000000 },
    luzon:     { target: 14, fleet: 12, cash: 19000000 },
    mekong:    { target: 14, fleet: 12, cash: 19000000 },
    tasman:    { target: 14, fleet: 12, cash: 22000000 },
    iceland:   { target: 12, fleet: 10, cash: 19000000 },
    omanx:     { target: 12, fleet: 10, cash: 19000000 },
    caspian:   { target: 12, fleet: 10, cash: 18000000 },
    lagos:     { target: 12, fleet: 10, cash: 17000000 },
    vancouv:   { target: 12, fleet: 10, cash: 19000000 },
    laurent:   { target: 12, fleet: 10, cash: 18500000 },
    hamburg:   { target: 10, fleet: 8,  cash: 16000000 },
    carpath:   { target: 10, fleet: 8,  cash: 15000000 },
    balkan:    { target: 10, fleet: 8,  cash: 15000000 },
    alger:     { target: 10, fleet: 8,  cash: 15000000 },
    jordan:    { target: 9,  fleet: 8,  cash: 15000000 },
    izair:     { target: 8,  fleet: 7,  cash: 14000000 },
    anatol:    { target: 8,  fleet: 7,  cash: 14500000 },
    bahrain:   { target: 8,  fleet: 7,  cash: 16000000 },
    bohemia:   { target: 7,  fleet: 6,  cash: 13500000 },
    alpine:    { target: 7,  fleet: 6,  cash: 13500000 },
    leman:     { target: 6,  fleet: 6,  cash: 16000000 },
    celtic:    { target: 6,  fleet: 5,  cash: 12000000 },
    cape:      { target: 6,  fleet: 5,  cash: 13000000 },
    caucas:    { target: 5,  fleet: 4,  cash: 10500000 },
    cyprus:    { target: 5,  fleet: 4,  cash: 10500000 },
    carth:     { target: 5,  fleet: 4,  cash: 11000000 },
    sereng:    { target: 5,  fleet: 4,  cash: 10500000 },
    accra:     { target: 4,  fleet: 4,  cash: 10000000 }
  };

  // Validate hubs & deterministically seed realistic multi-hub / hub-spoke networks matching real-world scale
  var domesticPoolCache = {};
  var regionalHubPool = AIRPORTS.filter(function (a) { return a.trafficTier >= 2; });

  RIVALS.forEach(function (r, idx) {
    var sc = RIVAL_SCALE[r.id];
    if (sc) {
      r.targetRoutes = sc.target;
      r.startFleet = sc.fleet;
      r.startCash = sc.cash;
      if (sc.focusBases) r.focusBases = sc.focusBases.filter(function (c) { return !!AIRPORT_MAP[c]; });
    } else {
      r.targetRoutes = 8 + (hashStr(r.id) % 5);
    }

    if (!AIRPORT_MAP[r.hub]) {
      var fb = TOP_HUBS[idx % TOP_HUBS.length];
      r.hub = fb ? fb.code : 'IST';
    }
    r.routes = (r.routes || []).filter(function (p) { return AIRPORT_MAP[p[0]] && AIRPORT_MAP[p[1]] && p[0] !== p[1]; });

    var existing = {};
    r.routes.forEach(function (p) { existing[p[0] < p[1] ? p[0] + '_' + p[1] : p[1] + '_' + p[0]] = true; });

    function tryAdd(orig, dest) {
      if (!orig || !dest || orig === dest || !AIRPORT_MAP[orig] || !AIRPORT_MAP[dest]) return false;
      var pk = orig < dest ? orig + '_' + dest : dest + '_' + orig;
      if (existing[pk]) return false;
      existing[pk] = true;
      r.routes.push([orig, dest]);
      return true;
    }

    if (r.routes.length < r.targetRoutes && window.FL.Geo) {
      var bases = [r.hub].concat((r.focusBases || []).slice(0, 4));
      var isShort = r.strategy === 'ulcc' || r.strategy === 'regional';
      var isMega = r.targetRoutes >= 50;
      var minD = isShort ? 220 : 320;
      var maxD = isShort ? (isMega ? 3800 : 3100) : 11800;

      // Build scored candidate pool once per base
      for (var bi = 0; bi < bases.length && r.routes.length < r.targetRoutes; bi++) {
        var bCode = bases[bi], bAp = AIRPORT_MAP[bCode];
        var domPool = domesticPoolCache[bAp.country];
        if (!domPool) {
          domPool = AIRPORTS.filter(function (a) { return a.country === bAp.country && (a.trafficTier >= 2 || a.annualPaxM >= 0.6); })
            .sort(function (a, b) { return b.annualPaxM - a.annualPaxM; }).slice(0, 45);
          domesticPoolCache[bAp.country] = domPool;
        }
        var pool = TOP_HUBS.concat(domPool);
        if (isMega) pool = pool.concat(regionalHubPool.slice(0, 120));
        var seenC = {}, scored = [];
        for (var pi = 0; pi < pool.length; pi++) {
          var ap = pool[pi];
          if (ap.code === bCode || seenC[ap.code]) continue;
          seenC[ap.code] = true;
          var pk = bCode < ap.code ? bCode + '_' + ap.code : ap.code + '_' + bCode;
          if (existing[pk]) continue;
          var d = window.FL.Geo.haversineKm(bAp.lat, bAp.lon, ap.lat, ap.lon);
          if (d < minD || d > maxD) continue;
          var sameC = ap.country === bAp.country ? 1.7 : 1.0;
          var sameR = ap.region === bAp.region ? 1.35 : 1.0;
          var distPref = isShort ? (d < 1800 ? 1.4 : 0.75) : (d < 900 ? 1.05 : (d < 6500 ? 1.3 : 0.9));
          var hJit = 0.86 + ((hashStr(r.id + bCode + ap.code) % 28) / 100);
          var score = Math.sqrt(Math.max(0.5, ap.annualPaxM)) * (0.65 + ap.gdp * 0.45) * sameC * sameR * distPref * hJit;
          scored.push({ code: ap.code, score: score });
        }
        scored.sort(function (a, b) { return b.score - a.score; });

        var quota = bi === 0
          ? (bases.length === 1 ? r.targetRoutes : Math.ceil(r.targetRoutes * 0.56))
          : Math.min(r.targetRoutes - r.routes.length, Math.ceil(r.targetRoutes * 0.22));
        var addedHere = 0;
        for (var si = 0; si < scored.length && r.routes.length < r.targetRoutes && (bi === bases.length - 1 || addedHere < quota); si++) {
          if (tryAdd(bCode, scored[si].code)) addedHere += 1;
        }
      }

      // Final fallback if isolated hub still short of target
      if (r.routes.length < r.targetRoutes) {
        var hAp = AIRPORT_MAP[r.hub];
        var fbList = TOP_HUBS.filter(function (a) { return a.code !== r.hub; })
          .map(function (a) { return { code: a.code, d: window.FL.Geo.haversineKm(hAp.lat, hAp.lon, a.lat, a.lon) }; })
          .sort(function (a, b) { return a.d - b.d; });
        for (var fi = 0; fi < fbList.length && r.routes.length < r.targetRoutes; fi++) {
          tryAdd(r.hub, fbList[fi].code);
        }
      }
    }
    // Scale baseline freq on top flagship routes for mega-carriers
    if (r.targetRoutes >= 50) {
      for (var ri = 0; ri < Math.min(10, r.routes.length); ri++) {
        // routes remain [from, to] arrays; sim seeds freq cleanly
      }
    }
  });

  var CRISES = [
    {
      id: 'ash_cloud', icon: 'warn', region: 'EU',
      trTitle: 'Volkanik Kül Bulutu', enTitle: 'Volcanic Ash Cloud',
      trDesc: 'Kuzey Avrupa hava sahasında kül bulutu tespit edildi. Uçuş güvenliği riski nedeniyle rotalarınızda gecikme ve iptaller yaşanabilir.',
      enDesc: 'Volcanic ash detected over Northern Europe. Risk of route delays and diversions.',
      choices: [
        { id: 'reroute', tr: 'Güney koridordan dolan (-$85K, OTP korunur)', en: 'Reroute south (-$85K, keeps OTP)', cash: -85000, rep: 0.02, delayBoost: 0, demandDays: 5, demandMult: 0.94 },
        { id: 'cancel', tr: 'Riskli uçuşları durdur (-$160K tazminat, güvenli)', en: 'Ground affected flights (-$160K comp, safe)', cash: -160000, rep: 0.04, delayBoost: -0.02, demandDays: 4, demandMult: 0.85 },
        { id: 'wait', tr: 'Normal planla devam et (Bedava, rötar & itibar riski)', en: 'Continue as planned (Free, delay & PR risk)', cash: 0, rep: -0.06, delayBoost: 0.25, demandDays: 6, demandMult: 0.90 }
      ]
    },
    {
      id: 'crew_strike', icon: 'warn', region: null,
      trTitle: 'Kabin Ekibi Grev Uyarısı', enTitle: 'Cabin Crew Strike Alert',
      trDesc: 'Sendika maaş iyileştirmesi talep ediyor. Uzlaşı sağlanmazsa seferlerin aksama ihtimali yüksek.',
      enDesc: 'Union demands wage adjustments. Risk of flight disruptions.',
      choices: [
        { id: 'settle', tr: 'Talebi kabul et (-$140K, ekip memnuniyeti artar)', en: 'Accept raise (-$140K, morale boost)', cash: -140000, rep: 0.04, delayBoost: -0.04, demandDays: 5, demandMult: 1.02 },
        { id: 'temp_crew', tr: 'Geçici yedek ekip kirala (-$65K, hafif rötar)', en: 'Hire temp reserve crew (-$65K, minor delay)', cash: -65000, rep: -0.01, delayBoost: 0.08, demandDays: 4, demandMult: 0.96 },
        { id: 'refuse', tr: 'Reddet (Bedava, ağır rötar & itibar kaybı)', en: 'Refuse (Free, heavy delays & PR hit)', cash: 0, rep: -0.08, delayBoost: 0.30, demandDays: 6, demandMult: 0.86 }
      ]
    },
    {
      id: 'viral_pr', icon: 'warn', region: null,
      trTitle: 'Viral Sosyal Medya Krizi', enTitle: 'Viral Social Media Storm',
      trDesc: 'Bir yolcunun gecikme ve bagaj videosu milyonlarca görüntülendi. Hızlı PR hamlesi gerekiyor.',
      enDesc: 'A passenger video about a lost bag went viral. Fast PR action needed.',
      choices: [
        { id: 'apologize', tr: 'Kamuoyu özrü + mil kampanyası (-$55K)', en: 'Apologize + free miles (-$55K)', cash: -55000, rep: 0.05, delayBoost: 0, demandDays: 6, demandMult: 1.05 },
        { id: 'refund', tr: 'Tüm yolculara tazminat çeki (-$90K, büyük güven)', en: 'Issue vouchers (-$90K, strong trust)', cash: -90000, rep: 0.08, delayBoost: 0, demandDays: 7, demandMult: 1.08 },
        { id: 'ignore', tr: 'Sessiz kal (Bedava, itibar düşüşü)', en: 'Ignore (Free, reputation drop)', cash: 0, rep: -0.09, delayBoost: 0, demandDays: 7, demandMult: 0.88 }
      ]
    },
    {
      id: 'bird_strike', icon: 'warn', region: null,
      trTitle: 'Kuş Çarpması Vakası', enTitle: 'Bird Strike Incident',
      trDesc: 'Kalkış sonrası bir uçağınızın motoruna kuş sürüsü çarptı. Teknik inceleme gerekiyor.',
      enDesc: 'A flock struck an engine after takeoff. Inspection required.',
      choices: [
        { id: 'express', tr: 'Hızlı OEM onarım (-$95K, 0 gün bekleme)', en: 'Express OEM repair (-$95K, zero downtime)', cash: -95000, rep: 0.01, delayBoost: 0, demandDays: 2, demandMult: 1.0 },
        { id: 'standard', tr: 'Standart bakım (-$38K, hafif gecikmeler)', en: 'Standard check (-$38K, minor delays)', cash: -38000, rep: -0.02, delayBoost: 0.14, demandDays: 4, demandMult: 0.96 }
      ]
    },
    {
      id: 'fuel_squeeze', icon: 'warn', region: null,
      trTitle: 'Rafineri Arz Kesintisi', enTitle: 'Refinery Supply Disruption',
      trDesc: 'Büyük bir rafinerideki arıza Jet-A1 spot fiyatlarını geçici olarak sıçrattı.',
      enDesc: 'A refinery outage caused a temporary Jet-A1 spot spike.',
      choices: [
        { id: 'spot_buy', tr: 'Spot piyasadan devam et (Yüksek yakıt riski)', en: 'Ride out spot prices', cash: 0, rep: 0, fuelMult: 1.18, demandDays: 8, demandMult: 0.98 },
        { id: 'reserve_fuel', tr: 'Acil rezerv yakıt anlaşması (-$110K, sabit fiyat)', en: 'Emergency fuel reserve (-$110K, stabilized)', cash: -110000, rep: 0.01, fuelMult: 0.96, demandDays: 8, demandMult: 1.0 }
      ]
    }
  ];

  var LOCAL_EVENTS = [
    { region: 'EU', mult: 1.24, days: 10, tr: 'Akdeniz\'de yaz erken başladı: sahil rotalarında talep %24 arttı.', en: 'Early Mediterranean summer: coastal demand up +24%.' },
    { region: 'EU', mult: 1.18, days: 8, tr: 'Avrupa Şampiyonası & festivaller bölgesel talebi %18 yükseltti.', en: 'European finals & festivals boost regional demand +18%.' },
    { region: 'AS', mult: 1.22, days: 10, tr: 'Asya teknoloji fuarı Business talebini +%22 artırdı.', en: 'Asian tech expo boosts Business demand by +22%.' },
    { region: 'NA', mult: 1.20, days: 9, tr: 'Kuzey Amerika tatil dönemi uçuşları +%20 canlandırdı.', en: 'North American holiday travel surges +20%.' },
    { region: null, mult: 1.12, days: 7, tr: 'Küresel turizm kampanyası ekonomi talebini +%12 artırdı.', en: 'Global tourism campaign lifts leisure demand by +12%.' },
    { region: null, mult: 0.90, days: 8, tr: 'Küresel enflasyon endişeleri tatil talebini -%10 gevşetti.', en: 'Inflation fears soften leisure demand by -10%.' }
  ];

  var LIVERY_PATTERNS = [
    { id: 'stripe', tr: 'Klasik Çizgi', en: 'Classic Cheatline' },
    { id: 'wave', tr: 'Modern Dalga', en: 'Modern Wave' },
    { id: 'chevron', tr: 'Kuyruk Şerit', en: 'Tail Chevron' },
    { id: 'minimal', tr: 'Minimalist Euro', en: 'Minimalist Euro' }
  ];

  var BRAND_COLORS = ['#1d4f91', '#1c7c54', '#b83232', '#b4690e', '#4b5563', '#0f766e', '#6d28d9', '#9f1239'];
  var FEATURED_HUBS = ['IST', 'SAW', 'ESB', 'AYT', 'LHR', 'FRA', 'DXB', 'JFK', 'SIN', 'HND'];

  var MILESTONES = [
    { id: 'first_route', reward: 150000, key: 'msFirstRoute' },
    { id: 'fleet_5', reward: 350000, key: 'msFleet5' },
    { id: 'intercontinental', reward: 400000, key: 'msIntercont' },
    { id: 'hub_architect', reward: 300000, key: 'msHubArch' },
    { id: 'rating_45', reward: 450000, key: 'msRating45' },
    { id: 'weekly_1m', reward: 600000, key: 'msWeekly1m' },
    { id: 'top_10', reward: 750000, key: 'msTop10' }
  ];

  var METRO_GROUPS = [
    ['IST', 'SAW'],
    ['LHR', 'LGW', 'STN', 'LTN'],
    ['CDG', 'ORY'],
    ['JFK', 'EWR', 'LGA'],
    ['HND', 'NRT'],
    ['PEK', 'PKX'],
    ['PVG', 'SHA'],
    ['DXB', 'AUH'],
    ['FCO', 'CIA'],
    ['MXP', 'LIN', 'BGY']
  ];

  window.FL.AIRPORTS = AIRPORTS;
  window.FL.AIRPORT_MAP = AIRPORT_MAP;
  window.FL.TOP_HUBS = TOP_HUBS;
  window.FL.AIRCRAFT_TYPES = AIRCRAFT_TYPES;
  window.FL.AIRCRAFT_MAP = AIRCRAFT_MAP;
  window.FL.ENGINE_OPTIONS = ENGINE_OPTIONS;
  window.FL.ENGINE_MAP = ENGINE_MAP;
  window.FL.getEngineGroupForType = getEngineGroupForType;
  window.FL.getEngineOptionsForType = getEngineOptionsForType;
  window.FL.WAVES = WAVES;
  window.FL.DIRECTORS = DIRECTORS;
  window.FL.FFP_TIERS = FFP_TIERS;
  window.FL.CURRENCIES = CURRENCIES;
  window.FL.RIVALS = RIVALS;
  window.FL.CRISES = CRISES;
  window.FL.LOCAL_EVENTS = LOCAL_EVENTS;
  window.FL.LIVERY_PATTERNS = LIVERY_PATTERNS;
  window.FL.BRAND_COLORS = BRAND_COLORS;
  window.FL.FEATURED_HUBS = FEATURED_HUBS;
  window.FL.MILESTONES = MILESTONES;
  window.FL.METRO_GROUPS = METRO_GROUPS;
})();
