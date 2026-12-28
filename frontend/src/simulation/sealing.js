import { CASTLE_SIZE } from './config';
import {
	NEIGHBOURS_4,
	NEIGHBOURS_8,
	TILE,
	footprint,
	indexOf,
	isInside,
} from './grid';

/**
 * Finds every tile the flood reaches from outside the grid and from water.
 *
 * The flood also moves diagonally, so walls touching only at a corner leak
 * (rule 4.3).
 *
 * @param {Object} board Board with `columns`, `rows` and `tiles`.
 * @return {Uint8Array} 1 for every open tile.
 */
function findOpenTiles( board ) {
	const { columns, rows, tiles } = board;
	const open = new Uint8Array( tiles.length );
	const queue = [];
	const visit = ( x, y ) => {
		const index = indexOf( columns, x, y );
		if ( ! open[ index ] && tiles[ index ] !== TILE.WALL ) {
			open[ index ] = 1;
			queue.push( index );
		}
	};

	for ( let y = 0; y < rows; y++ ) {
		for ( let x = 0; x < columns; x++ ) {
			const isEdge =
				x === 0 || y === 0 || x === columns - 1 || y === rows - 1;
			if ( isEdge || tiles[ indexOf( columns, x, y ) ] === TILE.WATER ) {
				visit( x, y );
			}
		}
	}

	while ( queue.length ) {
		const index = queue.pop();
		const x = index % columns;
		const y = Math.floor( index / columns );
		NEIGHBOURS_8.forEach( ( [ dx, dy ] ) => {
			if ( isInside( board, x + dx, y + dy ) ) {
				visit( x + dx, y + dy );
			}
		} );
	}

	return open;
}

/**
 * Determines sealed castles and territory (rules 4.4 to 4.6).
 *
 * @param {Object} board Board with `columns`, `rows`, `tiles` and `castles`.
 * @return {{territory: number[], sealed: number[][], sizes: number[]}} Owner per
 * tile (-1 for none), sealed castle indexes and territory size per player.
 */
export function analyseTerritory( board ) {
	const { columns, tiles, castles } = board;
	const open = findOpenTiles( board );
	const territory = new Array( tiles.length ).fill( -1 );
	const sizes = [ 0, 0 ];

	const claimArea = ( start, player ) => {
		const queue = [ start ];
		territory[ start ] = player;
		while ( queue.length ) {
			const index = queue.pop();
			sizes[ player ]++;
			const x = index % columns;
			const y = Math.floor( index / columns );
			NEIGHBOURS_8.forEach( ( [ dx, dy ] ) => {
				if ( ! isInside( board, x + dx, y + dy ) ) {
					return;
				}
				const next = indexOf( columns, x + dx, y + dy );
				if ( territory[ next ] === -1 && tiles[ next ] !== TILE.WALL ) {
					territory[ next ] = player;
					queue.push( next );
				}
			} );
		}
	};

	const sealed = castles.map( ( list, player ) =>
		list.reduce( ( found, castle, i ) => {
			const indexes = footprint( castle, CASTLE_SIZE ).map( ( tile ) =>
				indexOf( columns, tile.x, tile.y )
			);
			if ( indexes.every( ( index ) => ! open[ index ] ) ) {
				found.push( i );
				if ( territory[ indexes[ 0 ] ] === -1 ) {
					claimArea( indexes[ 0 ], player );
				}
			}
			return found;
		}, [] )
	);

	return { territory, sealed, sizes };
}

/**
 * Finds wall tiles with fewer than two side-by-side neighbours (rule 9.4).
 *
 * @param {Object} board Board with `columns`, `rows` and `tiles`.
 * @return {number[]} Tile indexes to remove together.
 */
export function findLooseWalls( board ) {
	const { columns, tiles } = board;
	const loose = [];
	tiles.forEach( ( tile, index ) => {
		if ( tile !== TILE.WALL ) {
			return;
		}
		const x = index % columns;
		const y = Math.floor( index / columns );
		const neighbours = NEIGHBOURS_4.filter(
			( [ dx, dy ] ) =>
				isInside( board, x + dx, y + dy ) &&
				tiles[ indexOf( columns, x + dx, y + dy ) ] === TILE.WALL
		);
		if ( neighbours.length < 2 ) {
			loose.push( index );
		}
	} );
	return loose;
}
