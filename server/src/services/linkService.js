// Builds provider SEARCH links. A link opens a provider page; it never creates a booking.
// Providers control their URL formats, so nothing here promises preselected dates or prices.
const enc = encodeURIComponent;

export const ALLOWED_HOSTS = new Set([
  'www.google.com',
  'www.booking.com',
  'www.irctc.co.in',
  'www.redbus.in',
  'www.makemytrip.com',
  'www.openstreetmap.org',
]);

export function isAllowedHost(url) {
  try {
    return ALLOWED_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

const maps = (q) => `https://www.google.com/maps/search/?api=1&query=${enc(q)}`;

export function buildRecommendationCards(destination) {
  const d = destination;
  return [
    { category: 'travel', provider: 'Google Flights', title: `Flights to ${d}`, url: `https://www.google.com/travel/flights?q=${enc(`Flights to ${d}`)}`, note: 'Opens a search. Pick dates and see current prices on the provider site.' },
    { category: 'travel', provider: 'IRCTC', title: 'Train tickets', url: 'https://www.irctc.co.in/nget/train-search', note: 'Opens the train search page. Enter your route there.' },
    { category: 'travel', provider: 'redBus', title: 'Bus tickets', url: 'https://www.redbus.in/', note: 'Opens redBus. Enter your route there.' },
    { category: 'accommodation', provider: 'Booking.com', title: `Stays in ${d}`, url: `https://www.booking.com/searchresults.html?ss=${enc(d)}`, note: 'Opens a stay search for this destination.' },
    { category: 'accommodation', provider: 'Google Hotels', title: `Hotels in ${d}`, url: `https://www.google.com/travel/search?q=${enc(`hotels in ${d}`)}`, note: 'Compare hotels across providers.' },
    { category: 'accommodation', provider: 'MakeMyTrip', title: 'Hotels and homestays', url: 'https://www.makemytrip.com/', note: 'Opens MakeMyTrip. Search there.' },
    { category: 'food', provider: 'Google Maps', title: `Restaurants in ${d}`, url: maps(`restaurants in ${d}`), note: 'See what is nearby, with hours and reviews.' },
    { category: 'food', provider: 'Google Maps', title: `Local food in ${d}`, url: maps(`local food in ${d}`), note: 'Find regional dishes and street food.' },
    { category: 'local_transport', provider: 'Google Maps', title: `Taxis and cab services in ${d}`, url: maps(`taxi service in ${d}`), note: 'Find local operators and call for a quote.' },
    { category: 'local_transport', provider: 'Google Maps', title: `Bike and car rental in ${d}`, url: maps(`bike rental in ${d}`), note: 'Compare rental shops nearby.' },
    { category: 'places', provider: 'Google Maps', title: `Top attractions in ${d}`, url: maps(`tourist attractions in ${d}`), note: 'Places worth visiting.' },
    { category: 'places', provider: 'OpenStreetMap', title: `${d} on the map`, url: `https://www.openstreetmap.org/search?query=${enc(d)}`, note: 'Explore the area on an open map.' },
    { category: 'activities', provider: 'Google Maps', title: `Things to do in ${d}`, url: maps(`things to do in ${d}`), note: 'Tours, treks and experiences nearby.' },
    { category: 'activities', provider: 'Google Maps', title: `Adventure activities in ${d}`, url: maps(`adventure activities in ${d}`), note: 'Operators for outdoor activities.' },
  ];
}
