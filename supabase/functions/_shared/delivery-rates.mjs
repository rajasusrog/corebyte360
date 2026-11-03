const slabs = [
 [0.5, 99, 129],
 [1, 149, 179],
 [2, 229, 349],
 [5, 429, 649],
 [10, 749, 1199],
];

export function deliveryEstimate(items, zone, profiles = {}) {
 if (zone === 'pickup') return { fee: 0 };
 if (zone !== 'tamil_nadu' && zone !== 'rest_of_india') return { fee: null };
 let fee = 0;
 for (const {id, qty} of items) {
  const profile = Object.hasOwn(profiles, id) ? profiles[id] : null;
  if (!profile || profile.manual === true) return { fee: null };
  const {weightKg, lengthCm, widthCm, heightCm} = profile;
  if (![weightKg, lengthCm, widthCm, heightCm].every(n => Number.isFinite(n) && n > 0)) return { fee: null };
  const weight = Math.max(weightKg, lengthCm * widthCm * heightCm / 5000);
  const slab = slabs.find(([limit]) => weight <= limit);
  if (!slab) return { fee: null };
  fee += slab[zone === 'tamil_nadu' ? 1 : 2] * qty;
 }
 return { fee };
}
