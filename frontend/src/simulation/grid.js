export const TILE = Object.freeze( {
	GROUND: 0,
	WALL: 1,
	CASTLE: 2,
	CANNON: 3,
	WATER: 4,
} );

export const NEIGHBOURS_4 = [
	[ 1, 0 ],
	[ -1, 0 ],
	[ 0, 1 ],
	[ 0, -1 ],
];

export const NEIGHBOURS_8 = [
	...NEIGHBOURS_4,
	[ 1, 1 ],
	[ 1, -1 ],
	[ -1, 1 ],
	[ -1, -1 ],
];

export const indexOf = ( columns, x, y ) => y * columns + x;

export const isInside = ( { columns, rows }, x, y ) =>
	x >= 0 && y >= 0 && x < columns && y < rows;

/**
 * Lists the tiles of a square structure.
 *
 * @param {{x: number, y: number}} origin Top-left tile.
 * @param {number}                 size   Edge length.
 * @return {Array<{x: number, y: number}>} The tiles.
 */
export function footprint( { x, y }, size ) {
	const tiles = [];
	for ( let dy = 0; dy < size; dy++ ) {
		for ( let dx = 0; dx < size; dx++ ) {
			tiles.push( { x: x + dx, y: y + dy } );
		}
	}
	return tiles;
}
