// Guided mixing recipes — Bob's greatest hits, so beginners get gorgeous
// colors on the first try. Each recipe is a list of paint parts; the result
// is computed by the same RYB mixer the freeform tray uses.
import { mixPaints, paintById } from './colors.js';

export const RECIPES = [
  {
    id: 'mountain-blue', name: 'Mountain Blue',
    note: 'For strong, distant peaks.',
    parts: [{ paint: 'prussian-blue', parts: 1 }, { paint: 'titanium-white', parts: 2 }],
  },
  {
    id: 'happy-tree-green', name: 'Happy Tree Green',
    note: 'Blue and yellow live happily together.',
    parts: [{ paint: 'phthalo-blue', parts: 1 }, { paint: 'cadmium-yellow', parts: 2 }],
  },
  {
    id: 'evergreen-shadow', name: 'Evergreen Shadow',
    note: 'The dark side of every tree.',
    parts: [{ paint: 'sap-green', parts: 2 }, { paint: 'midnight-black', parts: 1 }],
  },
  {
    id: 'sunset-peach', name: 'Sunset Peach',
    note: 'A warm evening sky.',
    parts: [{ paint: 'bright-red', parts: 1 }, { paint: 'cadmium-yellow', parts: 1 }, { paint: 'titanium-white', parts: 3 }],
  },
  {
    id: 'lavender-mist', name: 'Lavender Mist',
    note: 'Soft haze between mountains.',
    parts: [{ paint: 'alizarin-crimson', parts: 1 }, { paint: 'phthalo-blue', parts: 1 }, { paint: 'titanium-white', parts: 4 }],
  },
  {
    id: 'autumn-blaze', name: 'Autumn Blaze',
    note: 'Leaves that decided to celebrate.',
    parts: [{ paint: 'bright-red', parts: 2 }, { paint: 'indian-yellow', parts: 2 }],
  },
  {
    id: 'cabin-brown', name: 'Cabin Brown',
    note: 'Sturdy log walls.',
    parts: [{ paint: 'van-dyke-brown', parts: 2 }, { paint: 'dark-sienna', parts: 1 }],
  },
  {
    id: 'misty-gray', name: 'Misty Gray',
    note: 'Fog rolling off the water.',
    parts: [{ paint: 'titanium-white', parts: 4 }, { paint: 'midnight-black', parts: 1 }],
  },
];

/** Resolve a recipe into { ryb, hex } using the shared mixer. */
export function mixRecipe(recipe) {
  return mixPaints(
    recipe.parts.map(({ paint, parts }) => ({ ryb: paintById(paint).ryb, parts }))
  );
}
