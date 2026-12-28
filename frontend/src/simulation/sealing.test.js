import { describe, expect, it } from 'vitest';
import { analyseTerritory, findLooseWalls } from './sealing';
import { TILE, indexOf } from './grid';

const SIZE = 12;
const castle = { x: 5, y: 5 };

/**
 * Builds a one-sided 12 x 12 board with a castle and an 8 x 8 ring.
 *
 * @param {Object} options       Options.
 * @param {Array}  options.gaps  Ring tiles to leave open.
 * @param {Array}  options.water Tiles to turn into water.
 * @param {number} options.from  First ring coordinate.
 * @param {number} options.to    Last ring coordinate.
 */
function board( { gaps = [], water = [], from = 2, to = 9 } = {} ) {
	const tiles = new Array( SIZE * SIZE ).fill( TILE.GROUND );
	const set = ( x, y, tile ) => ( tiles[ indexOf( SIZE, x, y ) ] = tile );
	for ( let i = from; i <= to; i++ ) {
		set( i, from, TILE.WALL );
		set( i, to, TILE.WALL );
		set( from, i, TILE.WALL );
		set( to, i, TILE.WALL );
	}
	gaps.forEach( ( [ x, y ] ) => set( x, y, TILE.GROUND ) );
	water.forEach( ( [ x, y ] ) => set( x, y, TILE.WATER ) );
	[ 5, 6 ].forEach( ( x ) =>
		[ 5, 6 ].forEach( ( y ) => set( x, y, TILE.CASTLE ) )
	);
	return {
		columns: SIZE,
		rows: SIZE,
		tiles,
		sides: tiles.map( ( t ) => ( t === TILE.WATER ? -1 : 0 ) ),
		castles: [ [ castle ], [] ],
	};
}

describe( 'sealing (rule 4)', () => {
	it( 'seals a castle inside a closed ring and measures the territory', () => {
		const result = analyseTerritory( board() );
		expect( result.sealed ).toEqual( [ [ 0 ], [] ] );
		expect( result.sizes ).toEqual( [ 36, 0 ] );
	} );

	it( 'does not seal a castle without walls', () => {
		const state = board();
		state.tiles = state.tiles.map( ( t ) =>
			t === TILE.WALL ? TILE.GROUND : t
		);
		expect( analyseTerritory( state ).sealed ).toEqual( [ [], [] ] );
	} );

	it.each( [
		[ 'side', [ 5, 2 ] ],
		[ 'corner', [ 2, 2 ] ],
	] )( 'leaks through a missing %s tile', ( name, gap ) => {
		expect( analyseTerritory( board( { gaps: [ gap ] } ) ).sealed ).toEqual(
			[ [], [] ]
		);
	} );

	it( 'does not accept a shoreline as a wall', () => {
		const water = [ ...Array( SIZE ).keys() ].map( ( y ) => [ 2, y ] );
		expect( analyseTerritory( board( { water } ) ).sealed ).toEqual( [
			[],
			[],
		] );
	} );

	it( 'accepts walls along the edge of the grid', () => {
		expect(
			analyseTerritory( board( { from: 0, to: 11 } ) ).sealed
		).toEqual( [ [ 0 ], [] ] );
	} );

	it( 'does not count an enclosed area without a castle', () => {
		const state = board();
		state.castles = [ [], [] ];
		const result = analyseTerritory( state );
		expect( result.sizes ).toEqual( [ 0, 0 ] );
		expect( result.territory.every( ( t ) => t === -1 ) ).toBe( true );
	} );
} );

describe( 'loose walls (rule 9.4)', () => {
	const line = ( length ) => {
		const tiles = new Array( SIZE * SIZE ).fill( TILE.GROUND );
		tiles.fill( TILE.WALL, 0, length );
		return { columns: SIZE, rows: SIZE, tiles };
	};

	it( 'removes only the ends of a line of four, then the rest', () => {
		expect( findLooseWalls( line( 4 ) ) ).toEqual( [ 0, 3 ] );
		expect( findLooseWalls( line( 2 ) ) ).toEqual( [ 0, 1 ] );
	} );

	it( 'does not count diagonal contact', () => {
		const state = line( 0 );
		[ 0, 13, 26 ].forEach( ( i ) => ( state.tiles[ i ] = TILE.WALL ) );
		expect( findLooseWalls( state ) ).toEqual( [ 0, 13, 26 ] );
	} );

	it( 'never touches a closed ring', () => {
		expect( findLooseWalls( board() ) ).toEqual( [] );
	} );
} );
