/**
 * Advances the seeded generator (mulberry32). Its state is part of the match,
 * so the same seed and commands always reproduce the same match.
 *
 * @param {number} seed Current generator state.
 * @return {{value: number, seed: number}} Value in [0, 1) and the next state.
 */
export function nextRandom( seed ) {
	/* eslint-disable no-bitwise */
	const next = ( seed + 0x6d2b79f5 ) | 0;
	let t = Math.imul( next ^ ( next >>> 15 ), 1 | next );
	t = ( t + Math.imul( t ^ ( t >>> 7 ), 61 | t ) ) ^ t;
	return { value: ( ( t ^ ( t >>> 14 ) ) >>> 0 ) / 4294967296, seed: next };
	/* eslint-enable no-bitwise */
}
