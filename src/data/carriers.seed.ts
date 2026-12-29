/**
 * Verbatim port of the 100 competing airline templates (RIVALS) and RIVAL_SCALE from js/data.js.
 * Procedural route seeding is moved OUT of module top-level into `seedRivalNetworks()`
 * so module import is instant!
 * ZERO react, react-dom, DOM, or window.FL dependencies.
 */
import { haversineKm } from '../sim/geo';
import type {
  Airport,
  EcosystemCarrier,
  EcosystemRouteSpec,
  EcosystemSeedOptions,
  EcosystemSeedResult,
  RegionCode,
  RivalScaleSpec,
  RivalTemplate,
  RoutePair,
} from './types';
import { hashStr } from './worldData';

export const RIVALS: readonly RivalTemplate[] = [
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
  { id: 'tasman', name: 'Tasman Kiwi', iata: 'TK', color: '#334155', hub: 'AKL', strategy: 'flag', priceIndex: 1.07, quality: 0.88, startFleet: 9, startCash: 20000000, routes: [] },
];

export const RIVAL_SCALE: Readonly<Record<string, RivalScaleSpec>> = {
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
  accra:     { target: 4,  fleet: 4,  cash: 10000000 },
};

/**
 * Explicitly invoked procedural rival network seeder (moved OUT of module top-level
 * so importing `carriers.seed.ts` is instant!).
 *
 * Returns `count` cloned RivalTemplate objects populated with multi-hub / hub-spoke
 * routes scored identically to js/data.js:668-759.
 */
export function seedRivalNetworks(
  airports: readonly Airport[],
  count = RIVALS.length,
  rng?: () => number,
): RivalTemplate[] {
  const limit = Math.max(0, Math.min(RIVALS.length, Math.floor(count)));
  if (limit === 0 || airports.length === 0) return [];

  const airportMap = new Map<string, Airport>();
  for (let i = 0; i < airports.length; i++) {
    airportMap.set(airports[i].code, airports[i]);
  }

  const topHubs = airports
    .slice()
    .sort((a, b) => {
      if (b.annualPaxM !== a.annualPaxM) return b.annualPaxM - a.annualPaxM;
      return b.pop * b.gdp - a.pop * a.gdp;
    })
    .slice(0, 220);

  const regionalHubPool = airports.filter((a) => a.trafficTier >= 2);
  const domesticPoolCache = new Map<string, Airport[]>();

  const seeded: RivalTemplate[] = [];

  for (let idx = 0; idx < limit; idx++) {
    const src = RIVALS[idx];
    const sc = RIVAL_SCALE[src.id];

    const r: RivalTemplate = {
      id: src.id,
      name: src.name,
      iata: src.iata,
      color: src.color,
      hub: src.hub,
      strategy: src.strategy,
      priceIndex: src.priceIndex,
      quality: src.quality,
      startFleet: sc ? sc.fleet : src.startFleet,
      startCash: sc ? sc.cash : src.startCash,
      targetRoutes: sc ? sc.target : 8 + (hashStr(src.id) % 5),
      routes: src.routes.map(([a, b]) => [a, b] as RoutePair),
      ...(sc?.focusBases
        ? { focusBases: sc.focusBases.filter((c) => airportMap.has(c)) }
        : {}),
    };

    if (!airportMap.has(r.hub)) {
      const fb = topHubs[idx % topHubs.length];
      r.hub = fb ? fb.code : 'IST';
    }

    r.routes = r.routes.filter(
      (p) => airportMap.has(p[0]) && airportMap.has(p[1]) && p[0] !== p[1],
    );

    const existing = new Set<string>();
    for (const p of r.routes) {
      existing.add(p[0] < p[1] ? `${p[0]}_${p[1]}` : `${p[1]}_${p[0]}`);
    }

    const tryAdd = (orig: string, dest: string): boolean => {
      if (!orig || !dest || orig === dest || !airportMap.has(orig) || !airportMap.has(dest)) {
        return false;
      }
      const pk = orig < dest ? `${orig}_${dest}` : `${dest}_${orig}`;
      if (existing.has(pk)) return false;
      existing.add(pk);
      r.routes.push([orig, dest]);
      return true;
    };

    const targetRoutes = r.targetRoutes ?? 10;

    if (r.routes.length < targetRoutes) {
      const bases = [r.hub, ...(r.focusBases ?? []).slice(0, 4)];
      const isShort = r.strategy === 'ulcc' || r.strategy === 'regional';
      const isMega = targetRoutes >= 50;
      const minD = isShort ? 220 : 320;
      const maxD = isShort ? (isMega ? 3800 : 3100) : 11800;

      for (let bi = 0; bi < bases.length && r.routes.length < targetRoutes; bi++) {
        const bCode = bases[bi];
        const bAp = airportMap.get(bCode);
        if (!bAp) continue;

        let domPool = domesticPoolCache.get(bAp.country);
        if (!domPool) {
          domPool = airports
            .filter((a) => a.country === bAp.country && (a.trafficTier >= 2 || a.annualPaxM >= 0.6))
            .sort((a, b) => b.annualPaxM - a.annualPaxM)
            .slice(0, 45);
          domesticPoolCache.set(bAp.country, domPool);
        }

        const pool = isMega
          ? [...topHubs, ...domPool, ...regionalHubPool.slice(0, 120)]
          : [...topHubs, ...domPool];

        const seenC = new Set<string>();
        const scored: Array<{ code: string; score: number }> = [];

        for (let pi = 0; pi < pool.length; pi++) {
          const ap = pool[pi];
          if (ap.code === bCode || seenC.has(ap.code)) continue;
          seenC.add(ap.code);
          const pk = bCode < ap.code ? `${bCode}_${ap.code}` : `${ap.code}_${bCode}`;
          if (existing.has(pk)) continue;
          const d = haversineKm(bAp.lat, bAp.lon, ap.lat, ap.lon);
          if (d < minD || d > maxD) continue;
          const sameC = ap.country === bAp.country ? 1.7 : 1.0;
          const sameR = ap.region === bAp.region ? 1.35 : 1.0;
          const distPref = isShort
            ? (d < 1800 ? 1.4 : 0.75)
            : (d < 900 ? 1.05 : (d < 6500 ? 1.3 : 0.9));
          const hJit = rng
            ? 0.86 + rng() * 0.28
            : 0.86 + ((hashStr(r.id + bCode + ap.code) % 28) / 100);
          const score =
            Math.sqrt(Math.max(0.5, ap.annualPaxM)) *
            (0.65 + ap.gdp * 0.45) *
            sameC *
            sameR *
            distPref *
            hJit;
          scored.push({ code: ap.code, score });
        }

        scored.sort((a, b) => b.score - a.score);

        const quota =
          bi === 0
            ? (bases.length === 1 ? targetRoutes : Math.ceil(targetRoutes * 0.56))
            : Math.min(targetRoutes - r.routes.length, Math.ceil(targetRoutes * 0.22));
        let addedHere = 0;
        for (
          let si = 0;
          si < scored.length &&
          r.routes.length < targetRoutes &&
          (bi === bases.length - 1 || addedHere < quota);
          si++
        ) {
          if (tryAdd(bCode, scored[si].code)) addedHere += 1;
        }
      }

      // Final fallback if isolated hub still short of target
      if (r.routes.length < targetRoutes) {
        const hAp = airportMap.get(r.hub);
        if (hAp) {
          const fbList = topHubs
            .filter((a) => a.code !== r.hub)
            .map((a) => ({ code: a.code, d: haversineKm(hAp.lat, hAp.lon, a.lat, a.lon) }))
            .sort((a, b) => a.d - b.d);
          for (let fi = 0; fi < fbList.length && r.routes.length < targetRoutes; fi++) {
            tryAdd(r.hub, fbList[fi].code);
          }
        }
      }
    }

    seeded.push(r);
  }

  return seeded;
}

// =====================================================================
// Phase 2 Step 2.2: 3-Tier Global Carrier Ecosystem (380–550+ Carriers,
// 30,000+ Routes, 100% Coverage Across All 5,233 Airports)
// =====================================================================

interface CargoRivalDef {
  id: string;
  name: string;
  iata: string;
  color: string;
  hub: string;
  focusBases: readonly string[];
  target: number;
  fleet: number;
  cash: number;
}

export const GLOBAL_CARGO_CARRIERS: readonly CargoRivalDef[] = [
  { id: 'cargo_fdx', name: 'FedEx Global Cargo',    iata: 'FX', color: '#4d148c', hub: 'MEM', focusBases: ['IND', 'ANC', 'CDG', 'CAN'], target: 145, fleet: 120, cash: 95000000 },
  { id: 'cargo_ups', name: 'UPS Air Express',       iata: '5X', color: '#713f12', hub: 'SDF', focusBases: ['ONT', 'CGN', 'SZX', 'ANC'], target: 135, fleet: 112, cash: 92000000 },
  { id: 'cargo_dhl', name: 'DHL Aero Express',      iata: 'QY', color: '#ca8a04', hub: 'LEJ', focusBases: ['CVG', 'HKG', 'EMA', 'BAH'], target: 130, fleet: 108, cash: 90000000 },
  { id: 'cargo_cvx', name: 'Cargolux Meridian',     iata: 'CV', color: '#dc2626', hub: 'LUX', focusBases: ['CGO', 'ORD', 'ANC', 'DXB'], target: 100, fleet: 42,  cash: 72000000 },
  { id: 'cargo_atl', name: 'Atlas Heavy Air',       iata: '5Y', color: '#1e3a8a', hub: 'MIA', focusBases: ['ORD', 'ANC', 'ICN', 'AMS'], target: 110, fleet: 68,  cash: 76000000 },
  { id: 'cargo_tkc', name: 'Bosphorus Cargo',       iata: 'TK', color: '#991b1b', hub: 'IST', focusBases: ['FRA', 'PVG', 'NBO', 'MIA'], target: 115, fleet: 54,  cash: 68000000 },
  { id: 'cargo_qrc', name: 'Al Maha Cargo',         iata: 'QR', color: '#881337', hub: 'DOH', focusBases: ['LUX', 'HKG', 'ORD', 'JNB'], target: 98,  fleet: 44,  cash: 74000000 },
  { id: 'cargo_ekc', name: 'Horizon SkyCargo',      iata: 'EK', color: '#b45309', hub: 'DXB', focusBases: ['AMS', 'HKG', 'SYD', 'GRU'], target: 96,  fleet: 40,  cash: 72000000 },
  { id: 'cargo_nca', name: 'Nippon Cargo Lines',    iata: 'KZ', color: '#0369a1', hub: 'NRT', focusBases: ['ANC', 'ORD', 'AMS', 'PVG'], target: 85,  fleet: 28,  cash: 64000000 },
  { id: 'cargo_cxc', name: 'Victoria Cargo',        iata: 'CX', color: '#0f766e', hub: 'HKG', focusBases: ['ANC', 'ORD', 'DXB', 'FRA'], target: 92,  fleet: 34,  cash: 68000000 },
  { id: 'cargo_swy', name: 'Silk Way Freight',      iata: '7L', color: '#0284c7', hub: 'GYD', focusBases: ['FRA', 'IST', 'ICN', 'PVG'], target: 84,  fleet: 26,  cash: 52000000 },
  { id: 'cargo_klc', name: 'NordCargo Express',     iata: 'K4', color: '#1d4f91', hub: 'AMS', focusBases: ['MIA', 'NBO', 'PVG', 'JNB'], target: 90,  fleet: 36,  cash: 58000000 },
];

const ECO_PALETTE = [
  '#1d4f91', '#0f766e', '#b83232', '#b4690e', '#4338ca', '#166534',
  '#9f1239', '#0369a1', '#6d28d9', '#334155', '#c2410c', '#0c4a6e',
  '#1e40af', '#7f1d1d', '#4d7c0f', '#92400e',
] as const;

const REGIONAL_SUFFIXES = [
  'Regional', 'Express', 'Connect', 'Hopper', 'Airlink', 'Commuter', 'Wings', 'Shuttle',
] as const;

const BUSH_PREFIXES = [
  'Frontier', 'Coastal', 'Island', 'Highland', 'Bush', 'Nordic', 'Valley', 'Archipelago', 'Horizon', 'Sky',
] as const;

const ALLIANCE_IDS = ['starline', 'onesky', 'aeroteam'] as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickPaxAircraft(distKm: number, minRwM: number, strategy: string): string {
  if (minRwM < 800) return 'dhc6';
  if (minRwM < 950) return distKm < 900 ? 'atr42_6s' : 'c408';
  if (minRwM < 1180) return distKm < 1100 ? 'dh8_q200' : 'c408';
  if (minRwM < 1400) return distKm < 1300 ? 'atr72' : 'rj85';
  if (minRwM < 1650) return distKm < 1500 ? 'dh8_q400ng' : 'a220_100';
  if (distKm < 900) return strategy === 'ulcc' ? 'b38m' : (minRwM < 1950 ? 'e175' : 'a320neo');
  if (distKm < 2600) return strategy === 'ulcc' ? 'b38m200' : 'a320neo';
  if (distKm < 5500) return strategy === 'ulcc' ? 'a321neo_hd' : 'a321lr';
  if (distKm < 8200) return strategy === 'hub_connector' ? 'b789' : 'a321xlr';
  if (distKm < 13000) return strategy === 'hub_connector' ? 'a359' : 'b789';
  return 'b77w';
}

function pickCargoAircraft(distKm: number, minRwM: number): string {
  if (minRwM < 950) return 'c208f';
  if (minRwM < 1200) return 'c408f';
  if (minRwM < 1600) return 'atr72f';
  if (distKm < 2800) return 'b738f';
  if (distKm < 5500) return 'b763f';
  if (distKm < 8200) return 'b777f';
  return 'b748f';
}

function pickCommuterAircraft(minRwM: number): string {
  if (minRwM < 620) return 'bn2';
  if (minRwM < 820) return 'dhc6';
  if (minRwM < 980) return 'c408';
  if (minRwM < 1180) return 'atr42_6s';
  if (minRwM < 1420) return 'atr72';
  return 'dh8_q400ng';
}

function buildFreq(distKm: number, hubPax: number, destPax: number, tier: 1 | 2 | 3): number {
  const combined = Math.sqrt(Math.max(0.2, hubPax * destPax));
  if (tier === 3) return distKm < 450 && combined > 0.5 ? 2 : 1;
  if (tier === 2) {
    if (distKm < 800 && combined > 4) return 4;
    if (distKm < 1400 && combined > 2) return 2;
    return 1;
  }
  // Tier 1 trunks carry realistic daily shuttle frequencies (2x–12x/day)
  if (distKm < 1000 && combined > 28) return 12;
  if (distKm < 1200 && combined > 18) return 8;
  if (distKm < 1800 && combined > 10) return 5;
  if (distKm < 3200 && combined > 6) return 3;
  if (distKm < 7000 && combined > 4) return 2;
  return 1;
}

/**
 * Generates the full Phase 2 3-Tier Global Carrier Ecosystem (380–550+ airlines,
 * 30,000+ routes, 100% coverage of all 5,233 airports with ZERO ghost airports).
 * Runs strictly on demand at new-game creation — zero work on module import!
 */
export function seedGlobalEcosystem(
  airports: readonly Airport[],
  options: EcosystemSeedOptions = {},
): EcosystemSeedResult {
  const tier1Limit = Math.max(0, Math.min(RIVALS.length, Math.floor(options.tier1Count ?? RIVALS.length)));
  const includeTier2 = options.includeTier2 ?? true;
  const includeTier3 = options.includeTier3 ?? true;
  const rng = mulberry32(options.seed ?? 20260401);

  if (airports.length === 0) {
    return {
      carriers: [],
      tier1Count: 0,
      tier2Count: 0,
      tier3Count: 0,
      totalRoutes: 0,
      coveredAirportCount: 0,
      uncoveredAirportCodes: [],
    };
  }

  const airportMap = new Map<string, Airport>();
  const byCountry = new Map<string, Airport[]>();
  const byRegion = new Map<RegionCode, Airport[]>();
  const grid = new Map<string, Airport[]>();
  const CELL = 6; // 6-degree spatial buckets for O(1) nearest-hub lookup

  for (let i = 0; i < airports.length; i++) {
    const a = airports[i];
    airportMap.set(a.code, a);
    let cl = byCountry.get(a.country);
    if (!cl) { cl = []; byCountry.set(a.country, cl); }
    cl.push(a);
    let rl = byRegion.get(a.region);
    if (!rl) { rl = []; byRegion.set(a.region, rl); }
    rl.push(a);
    const gx = Math.floor((a.lon + 180) / CELL);
    const gy = Math.floor((a.lat + 90) / CELL);
    const gk = `${gx}_${gy}`;
    let gl = grid.get(gk);
    if (!gl) { gl = []; grid.set(gk, gl); }
    gl.push(a);
  }

  // Pre-sort airports globally & per country by traffic descending
  const sortedGlobal = airports
    .slice()
    .sort((a, b) => (b.annualPaxM - a.annualPaxM) || (b.pop * b.gdp - a.pop * a.gdp));
  const topGlobal = sortedGlobal.slice(0, 420);
  const topMid = sortedGlobal.slice(0, 950);

  for (const [, list] of byCountry) {
    list.sort((a, b) => (b.annualPaxM - a.annualPaxM) || (b.trafficTier - a.trafficTier));
  }
  for (const [, list] of byRegion) {
    list.sort((a, b) => (b.annualPaxM - a.annualPaxM) || (b.trafficTier - a.trafficTier));
  }

  const covered = new Set<string>();
  const carriers: EcosystemCarrier[] = [];
  let totalRoutes = 0;

  const pushRoute = (
    c: EcosystemCarrier,
    seen: Set<string>,
    from: string,
    to: string,
    freq: number,
    aircraftTypeId: string,
    isCargo = false,
  ): boolean => {
    if (!from || !to || from === to) return false;
    const pk = from < to ? `${from}_${to}` : `${to}_${from}`;
    if (seen.has(pk)) return false;
    seen.add(pk);
    c.routes.push({ from, to, freq, aircraftTypeId, ...(isCargo ? { isCargo: true } : {}) });
    covered.add(from);
    covered.add(to);
    totalRoutes += 1;
    return true;
  };

  // ==================== TIER 1: GLOBAL MAJORS + CARGO INTEGRATORS ====================
  let tier1Actual = 0;
  for (let idx = 0; idx < tier1Limit; idx++) {
    const src = RIVALS[idx];
    const sc = RIVAL_SCALE[src.id];
    const hubCode = airportMap.has(src.hub) ? src.hub : topGlobal[idx % topGlobal.length].code;
    const hubAp = airportMap.get(hubCode)!;
    const baseTarget = sc ? sc.target : 12;
    // Scale Tier-1 majors authentically into 150–780 route networks
    const scaledTarget = baseTarget >= 45
      ? Math.min(780, Math.round(baseTarget * 9.0))
      : baseTarget >= 20
        ? Math.min(500, Math.round(baseTarget * 11.0))
        : Math.min(280, Math.max(150, Math.round(baseTarget * 13.5)));

    const focusBases = (sc?.focusBases ?? []).filter((code) => airportMap.has(code));
    const carrier: EcosystemCarrier = {
      id: src.id,
      name: src.name,
      iata: src.iata,
      color: src.color,
      hub: hubCode,
      country: hubAp.country,
      region: hubAp.region,
      tier: 1,
      strategy: src.strategy,
      priceIndex: src.priceIndex,
      quality: src.quality,
      fleetCount: Math.max(24, Math.round((sc ? sc.fleet : src.startFleet) * 2.4)),
      startCash: (sc ? sc.cash : src.startCash) * 2,
      ...(focusBases.length ? { focusBases } : {}),
      allianceId: src.strategy === 'ulcc' ? null : ALLIANCE_IDS[idx % ALLIANCE_IDS.length],
      routes: [],
    };
    const seen = new Set<string>();

    // Seed handcrafted flagship routes first with realistic trunk frequencies
    for (const [f, t] of src.routes) {
      const a = airportMap.get(f);
      const b = airportMap.get(t);
      if (!a || !b) continue;
      const dist = haversineKm(a.lat, a.lon, b.lat, b.lon);
      const minRw = Math.min(a.runwayM, b.runwayM);
      const freq = buildFreq(dist, a.annualPaxM, b.annualPaxM, 1);
      pushRoute(carrier, seen, f, t, freq, pickPaxAircraft(dist, minRw, src.strategy));
    }

    const bases = [hubCode, ...focusBases];
    const isShort = src.strategy === 'ulcc' || src.strategy === 'regional';
    const maxDist = isShort ? 4200 : 14800;
    const minDist = isShort ? 180 : 250;

    for (let bi = 0; bi < bases.length && carrier.routes.length < scaledTarget; bi++) {
      const bCode = bases[bi];
      const bAp = airportMap.get(bCode);
      if (!bAp) continue;
      const domList = (byCountry.get(bAp.country) ?? []).slice(0, 260);
      const regList = (byRegion.get(bAp.region) ?? []).slice(0, 620);
      const quota = bi === 0
        ? (bases.length === 1 ? scaledTarget : Math.ceil(scaledTarget * 0.62))
        : Math.ceil(scaledTarget * 0.28);

      let added = 0;
      const tryPool = (pool: readonly Airport[]) => {
        for (let pi = 0; pi < pool.length && carrier.routes.length < scaledTarget && (bi === bases.length - 1 || added < quota); pi++) {
          const ap = pool[pi];
          if (ap.code === bCode) continue;
          const dist = haversineKm(bAp.lat, bAp.lon, ap.lat, ap.lon);
          if (dist < minDist || dist > maxDist) continue;
          const pk = bCode < ap.code ? `${bCode}_${ap.code}` : `${ap.code}_${bCode}`;
          if (seen.has(pk)) continue;
          const minRw = Math.min(bAp.runwayM, ap.runwayM);
          if (minRw < 1250 && isShort && rng() > 0.35) continue;
          if (minRw < 1100) continue;
          const freq = buildFreq(dist, bAp.annualPaxM, ap.annualPaxM, 1);
          if (pushRoute(carrier, seen, bCode, ap.code, freq, pickPaxAircraft(dist, minRw, src.strategy))) {
            added += 1;
          }
        }
      };

      // Prioritize domestic trunk/regional airports, then same-region, then global top hubs
      tryPool(domList);
      tryPool(regList);
      tryPool(isShort ? topMid : topGlobal);
    }

    // If short-haul carrier still has room under its scaled target, add secondary base links across region
    if (carrier.routes.length < scaledTarget) {
      const regPool = byRegion.get(hubAp.region) ?? topMid;
      for (let pi = 0; pi < regPool.length && carrier.routes.length < scaledTarget; pi++) {
        const ap = regPool[pi];
        if (ap.code === hubCode || ap.runwayM < 1200) continue;
        const dist = haversineKm(hubAp.lat, hubAp.lon, ap.lat, ap.lon);
        if (dist < 140 || dist > (isShort ? 5200 : 15500)) continue;
        const freq = buildFreq(dist, hubAp.annualPaxM, ap.annualPaxM, 1);
        pushRoute(carrier, seen, hubCode, ap.code, freq, pickPaxAircraft(dist, Math.min(hubAp.runwayM, ap.runwayM), src.strategy));
      }
    }

    carriers.push(carrier);
    tier1Actual += 1;
  }

  // Add 12 dedicated Global Cargo Integrators (when Tier 1 enabled)
  if (tier1Limit > 0) {
    for (let ci = 0; ci < GLOBAL_CARGO_CARRIERS.length; ci++) {
      const def = GLOBAL_CARGO_CARRIERS[ci];
      const hubCode = airportMap.has(def.hub) ? def.hub : topGlobal[ci % topGlobal.length].code;
      const hubAp = airportMap.get(hubCode)!;
      const carrier: EcosystemCarrier = {
        id: def.id,
        name: def.name,
        iata: def.iata,
        color: def.color,
        hub: hubCode,
        country: hubAp.country,
        region: hubAp.region,
        tier: 1,
        strategy: 'cargo',
        priceIndex: 0.98 + (ci % 4) * 0.02,
        quality: 0.86,
        fleetCount: def.fleet,
        startCash: def.cash,
        focusBases: def.focusBases.filter((c) => airportMap.has(c)),
        isCargoOnly: true,
        allianceId: null,
        routes: [],
      };
      const seen = new Set<string>();
      const bases = [hubCode, ...(carrier.focusBases ?? [])];
      for (let bi = 0; bi < bases.length && carrier.routes.length < def.target; bi++) {
        const bCode = bases[bi];
        const bAp = airportMap.get(bCode)!;
        for (let pi = 0; pi < topGlobal.length && carrier.routes.length < def.target; pi++) {
          const ap = topGlobal[pi];
          if (ap.code === bCode) continue;
          const dist = haversineKm(bAp.lat, bAp.lon, ap.lat, ap.lon);
          if (dist < 300 || dist > 12500) continue;
          const minRw = Math.min(bAp.runwayM, ap.runwayM);
          if (minRw < 2000) continue;
          const freq = dist < 1800 && ap.annualPaxM > 35 ? 2 : 1;
          pushRoute(carrier, seen, bCode, ap.code, freq, pickCargoAircraft(dist, minRw), true);
        }
      }
      carriers.push(carrier);
      tier1Actual += 1;
    }
  }

  // ==================== TIER 2: COUNTRY-BY-COUNTRY DOMESTIC & REGIONAL FEEDERS ====================
  let tier2Count = 0;
  if (includeTier2) {
    const countries = Array.from(byCountry.entries())
      .sort((a, b) => b[1].length - a[1].length);

    const MAX_TIER2 = 260;
    for (let ci = 0; ci < countries.length && tier2Count < MAX_TIER2; ci++) {
      const [iso, list] = countries[ci];
      if (list.length < 2) continue;

      const hubCount =
        list.length >= 250 ? 6 :
        list.length >= 120 ? 4 :
        list.length >= 45 ? 3 :
        list.length >= 16 ? 2 : 1;

      const actualHubs = Math.min(hubCount, MAX_TIER2 - tier2Count);
      for (let hi = 0; hi < actualHubs; hi++) {
        const hubAp = list[Math.min(hi, list.length - 1)];
        const cid = `t2_${iso.toLowerCase()}_${hi + 1}`;
        const suffix = REGIONAL_SUFFIXES[(hashStr(cid) + hi) % REGIONAL_SUFFIXES.length];
        const iata = `${iso.slice(0, 1)}${String((hi + 2) % 9)}${iso.slice(1, 2)}`.slice(0, 2).toUpperCase();
        const isLeisure = hubAp.tourism >= 1.4 && hi > 0;
        const carrier: EcosystemCarrier = {
          id: cid,
          name: `${hubAp.city} ${suffix}`,
          iata,
          color: ECO_PALETTE[hashStr(cid) % ECO_PALETTE.length],
          hub: hubAp.code,
          country: iso,
          region: hubAp.region,
          tier: 2,
          strategy: isLeisure ? 'ulcc' : 'feeder',
          priceIndex: isLeisure ? 0.84 : 0.94 + (rng() * 0.14),
          quality: 0.72 + (rng() * 0.16),
          fleetCount: 10 + Math.min(48, Math.ceil(list.length / Math.max(1, actualHubs * 2))),
          startCash: 12000000 + Math.min(28000000, list.length * 180000),
          allianceId: hi === 0 && hubAp.trafficTier >= 2 ? ALLIANCE_IDS[ci % ALLIANCE_IDS.length] : null,
          routes: [],
        };
        const seen = new Set<string>();

        // Connect hub to its slice of domestic airports (including Tier-1 regional airports!)
        const perCarrierCap = list.length > 200 ? 96 : list.length > 60 ? 68 : 44;
        for (let ai = 0; ai < list.length && carrier.routes.length < perCarrierCap; ai++) {
          if (ai % actualHubs !== hi && ai >= 14) continue;
          const dest = list[ai];
          if (dest.code === hubAp.code) continue;
          const dist = haversineKm(hubAp.lat, hubAp.lon, dest.lat, dest.lon);
          if (dist < 40 || dist > 4800) continue;
          const minRw = Math.min(hubAp.runwayM, dest.runwayM);
          const freq = buildFreq(dist, hubAp.annualPaxM, dest.annualPaxM, 2);
          pushRoute(carrier, seen, hubAp.code, dest.code, freq, pickPaxAircraft(dist, minRw, carrier.strategy));
        }

        // Add cross-border regional links for small/island countries
        if (carrier.routes.length < 18) {
          const regPool = byRegion.get(hubAp.region) ?? topGlobal;
          for (let ri = 0; ri < regPool.length && carrier.routes.length < 22; ri++) {
            const dest = regPool[ri];
            if (dest.code === hubAp.code || dest.country === iso) continue;
            const dist = haversineKm(hubAp.lat, hubAp.lon, dest.lat, dest.lon);
            if (dist < 90 || dist > 2800) continue;
            const minRw = Math.min(hubAp.runwayM, dest.runwayM);
            pushRoute(carrier, seen, hubAp.code, dest.code, 1, pickPaxAircraft(dist, minRw, carrier.strategy));
          }
        }

        if (carrier.routes.length > 0) {
          carriers.push(carrier);
          tier2Count += 1;
        }
      }
    }
  }

  // ==================== TIER 3: LOCAL COMMUTER, BUSH & PSO MICRO-CARRIERS ====================
  // Guarantees 100% of ALL 5,233 airports (incl. every <1,200m STOL strip) have >=1 real route!
  let tier3Count = 0;
  if (includeTier3) {
    const uncovered: Airport[] = [];
    for (let i = 0; i < airports.length; i++) {
      if (!covered.has(airports[i].code)) uncovered.push(airports[i]);
    }

    // Fast spatial lookup for nearest larger/covered airport
    const findNearestHub = (ap: Airport): Airport => {
      const gx = Math.floor((ap.lon + 180) / CELL);
      const gy = Math.floor((ap.lat + 90) / CELL);
      let best: Airport | null = null;
      let bestD = Infinity;

      for (let rad = 0; rad <= 3 && !best; rad++) {
        for (let dx = -rad; dx <= rad; dx++) {
          for (let dy = -rad; dy <= rad; dy++) {
            if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
            const bucket = grid.get(`${gx + dx}_${gy + dy}`);
            if (!bucket) continue;
            for (let k = 0; k < bucket.length; k++) {
              const cand = bucket[k];
              if (cand.code === ap.code) continue;
              if (!covered.has(cand.code) && cand.trafficTier <= ap.trafficTier && cand.annualPaxM <= ap.annualPaxM) {
                continue;
              }
              const d = haversineKm(ap.lat, ap.lon, cand.lat, cand.lon);
              const scoreD = cand.country === ap.country ? d * 0.72 : d;
              if (scoreD < bestD) {
                bestD = scoreD;
                best = cand;
              }
            }
          }
        }
      }

      if (best) return best;
      // Guaranteed fallback: nearest top hub worldwide
      for (let i = 0; i < Math.min(80, topGlobal.length); i++) {
        const cand = topGlobal[i];
        if (cand.code === ap.code) continue;
        const d = haversineKm(ap.lat, ap.lon, cand.lat, cand.lon);
        if (d < bestD) { bestD = d; best = cand; }
      }
      return best ?? topGlobal[0];
    };

    // Group uncovered airports into ~100–145 geographic commuter clusters
    const clusterMap = new Map<string, Airport[]>();
    for (let i = 0; i < uncovered.length; i++) {
      const ap = uncovered[i];
      const latBand = Math.floor(ap.lat / 6);
      const lonBand = Math.floor(ap.lon / 10);
      const key = (byCountry.get(ap.country)?.length ?? 0) >= 12
        ? `${ap.country}_${latBand}_${Math.floor(ap.lon / 14)}`
        : `${ap.region}_${lonBand}_${latBand}`;
      let arr = clusterMap.get(key);
      if (!arr) { arr = []; clusterMap.set(key, arr); }
      arr.push(ap);
    }

    const clusters = Array.from(clusterMap.entries());
    const MAX_TIER3 = 155;
    // Merge overflow tiny clusters into the first MAX_TIER3 buckets so count stays crisp
    const merged: Array<{ key: string; list: Airport[] }> = [];
    for (let i = 0; i < clusters.length; i++) {
      if (merged.length < MAX_TIER3) {
        merged.push({ key: clusters[i][0], list: clusters[i][1].slice() });
      } else {
        merged[i % MAX_TIER3].list.push(...clusters[i][1]);
      }
    }

    for (let i = 0; i < merged.length; i++) {
      const { key, list } = merged[i];
      if (!list.length) continue;
      // Anchor hub for this micro-carrier
      const anchor = findNearestHub(list[0]);
      const cid = `t3_${i + 1}_${key.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
      const prefix = BUSH_PREFIXES[hashStr(cid) % BUSH_PREFIXES.length];
      const carrier: EcosystemCarrier = {
        id: cid,
        name: `${prefix} ${anchor.city} Air`,
        iata: `${anchor.code.slice(0, 1)}${(i % 9) + 1}`,
        color: ECO_PALETTE[(hashStr(cid) + 3) % ECO_PALETTE.length],
        hub: anchor.code,
        country: anchor.country,
        region: anchor.region,
        tier: 3,
        strategy: 'commuter',
        priceIndex: 1.02 + (rng() * 0.14),
        quality: 0.66 + (rng() * 0.12),
        fleetCount: Math.max(3, Math.ceil(list.length / 3)),
        startCash: 2500000 + list.length * 120000,
        allianceId: null,
        routes: [],
      };
      const seen = new Set<string>();

      for (let j = 0; j < list.length; j++) {
        const ap = list[j];
        const hub = findNearestHub(ap);
        const dist = haversineKm(ap.lat, ap.lon, hub.lat, hub.lon);
        const minRw = Math.min(ap.runwayM, hub.runwayM);
        const freq = buildFreq(dist, hub.annualPaxM, ap.annualPaxM, 3);
        pushRoute(carrier, seen, ap.code, hub.code, freq, pickCommuterAircraft(minRw));
      }

      if (carrier.routes.length > 0) {
        carriers.push(carrier);
        tier3Count += 1;
      }
    }
  }

  const uncoveredAirportCodes: string[] = [];
  for (let i = 0; i < airports.length; i++) {
    if (!covered.has(airports[i].code)) uncoveredAirportCodes.push(airports[i].code);
  }

  return {
    carriers,
    tier1Count: tier1Actual,
    tier2Count,
    tier3Count,
    totalRoutes,
    coveredAirportCount: covered.size,
    uncoveredAirportCodes,
  };
}
