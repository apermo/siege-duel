import { nextRandom } from './random';

/** One bag of wall pieces, as tile offsets from the origin each rotates around. */
export const PIECES = [
	[ [ 0, 0 ] ],
	[
		[ 0, 0 ],
		[ 1, 0 ],
	],
	[
		[ -1, 0 ],
		[ 0, 0 ],
		[ 1, 0 ],
	],
	[
		[ 0, 0 ],
		[ 1, 0 ],
		[ 0, 1 ],
	],
	[
		[ 0, 0 ],
		[ 1, 0 ],
		[ 0, 1 ],
		[ 1, 1 ],
	],
	[
		[ 0, 0 ],
		[ 1, 0 ],
		[ -1, 1 ],
		[ 0, 1 ],
	],
	[
		[ -1, 0 ],
		[ 0, 0 ],
		[ 0, 1 ],
		[ 1, 1 ],
	],
	[
		[ -1, 0 ],
		[ 0, 0 ],
		[ 1, 0 ],
		[ 1, 1 ],
	],
	[
		[ -1, 0 ],
		[ 0, 0 ],
		[ 1, 0 ],
		[ -1, 1 ],
	],
	[
		[ -1, 0 ],
		[ 0, 0 ],
		[ 1, 0 ],
		[ 0, 1 ],
	],
];

/**
 * Rotates a piece by 90 degrees around its origin.
 *
 * @param {number[][]} cells     Tile offsets.
 * @param {number}     direction 1 for clockwise, -1 for counter-clockwise.
 * @return {number[][]} Rotated offsets.
 */
export const rotateCells = ( cells, direction ) =>
	cells.map( ( [ x, y ] ) =>
		direction > 0 ? [ 0 - y, x ] : [ y, 0 - x ]
	);

/**
 * Draws a random piece and refills the bag when it is empty (rule 8.3).
 *
 * @param {number[]} bag  Piece indexes left in the bag.
 * @param {number}   seed Generator state.
 * @return {{piece: number, bag: number[], seed: number}} The draw.
 */
export function drawPiece( bag, seed ) {
	const pool = bag.length ? [ ...bag ] : PIECES.map( ( piece, i ) => i );
	const random = nextRandom( seed );
	const [ piece ] = pool.splice(
		Math.floor( random.value * pool.length ),
		1
	);
	return { piece, bag: pool, seed: random.seed };
}
