import fs from 'node:fs';
import { buildRecommendationCards } from './linkService.js';

const profiles = JSON.parse(
  fs.readFileSync(new URL('../data/destinationProfiles.json', import.meta.url), 'utf8')
);
const TIERS = ['budget', 'mid', 'premium'];
const DEFAULT_DAYS = 5;

function pickProfile(destination) {
  const d = destination.toLowerCase();
  const key = Object.keys(profiles).find((k) => k !== 'default' && d.includes(k)) || 'default';
  return { key, profile: profiles[key] };
}

const paise = (rupees) => Math.round(rupees * 100);

function calc(profile, tier, days, travellers) {
  const pd = profile.perDay[tier];
  const rooms = Math.ceil(travellers / 2);
  const nights = Math.max(1, days - 1);
  const byCategory = {
    travel: paise(profile.roundTrip[tier] * travellers),
    accommodation: paise(pd.accommodation * nights * rooms),
    food: paise(pd.food * days * travellers),
    local_transport: paise(pd.local_transport * days * rooms),
    activities: paise(pd.activities * days * travellers),
  };
  const total = Object.values(byCategory).reduce((s, v) => s + v, 0);
  return { byCategory, total };
}

// Produces a labelled ESTIMATE snapshot. These are indicative planning figures from a
// built-in guide, never live prices or availability.
export function buildEstimate({ destination, preferences = {} }) {
  const { key, profile } = pickProfile(destination);
  const assumptions = [];

  let days = DEFAULT_DAYS;
  if (preferences.startDate && preferences.endDate) {
    days = Math.max(1, Math.round((new Date(preferences.endDate) - new Date(preferences.startDate)) / 86400000) + 1);
  } else {
    assumptions.push(`Dates not set, so ${DEFAULT_DAYS} days are assumed.`);
  }
  const travellers = preferences.travellers || 1;
  if (!preferences.travellers) assumptions.push('Traveller count not set, so 1 traveller is assumed.');
  const tier = preferences.accommodationTier || 'mid';
  if (!preferences.accommodationTier) assumptions.push('Stay type not set, so mid-range is assumed.');
  if (key === 'default') assumptions.push('No guide for this destination yet, so a general India estimate is used.');

  const { byCategory, total } = calc(profile, tier, days, travellers);
  return {
    isEstimate: true,
    total,
    byCategory,
    tier, days, travellers,
    profileKey: key,
    basis: `${profile.label} guide, ${tier} tier, ${days} day${days === 1 ? '' : 's'}, ${travellers} traveller${travellers === 1 ? '' : 's'}`,
    assumptions,
    generatedAt: new Date(),
  };
}

export function compareEstimate(estimate, allocated) {
  if (!estimate) return null;
  const difference = estimate.total - allocated;
  const withinBudget = difference <= 0;
  const suggestions = [];
  if (!withinBudget) {
    const profile = profiles[estimate.profileKey] || profiles.default;
    for (const tier of TIERS) {
      if (tier === estimate.tier) continue;
      const alt = calc(profile, tier, estimate.days, estimate.travellers);
      if (alt.total < estimate.total && alt.total <= allocated) suggestions.push({ tier, total: alt.total });
    }
  }
  return { estimateTotal: estimate.total, allocated, difference, withinBudget, suggestions };
}

export function getRecommendations(destination, category) {
  const cards = buildRecommendationCards(destination);
  return category ? cards.filter((c) => c.category === category) : cards;
}
