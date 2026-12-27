// The animals, plants, dig and scenery of Dinosaur Island are in dino/. What is left here is the smoke plume that worlds
// saved before the island had a volcano of its own still ask for.
import { dustDevil } from './MarsProps.js';

export function volcanicSmoke(options = {}) {
  return dustDevil({ height: 70, radius: 11, color: 0x8d8a86, tint: '150,146,140', ...options });
}
