import { describe, expect, it } from 'vitest';
import { LAYOUTS, createLayout } from './layout';
import { indexOf, NEIGHBOURS_8 } from './grid';
import { CASTLE_SIZE, RING_GAP } from './config';

describe.each( LAYOUTS.map( ( data ) => [ data.id, data ] ) )(
	'layout %s (rule 1.7)',
	( id, data ) => {
		const layout = createLayout( data );
		const { columns, rows, sides } = layout;
		const sideAt = ( x, y ) => sides[ indexOf( columns, x, y ) ];
		const each = ( callback ) => {
			for ( let y = 0; y < rows; y++ ) {
				for ( let x = 0; x < columns; x++ ) {
					callback( x, y );
				}
			}
		};
		const isInside = ( x, y ) =>
			x >= 0 && y >= 0 && x < columns && y < rows;

		it( 'has 180 degree rotational symmetry', () => {
			each( ( x, y ) => {
				const side = sideAt( x, y );
				const opposite = sideAt( columns - 1 - x, rows - 1 - y );
				expect( opposite ).toBe( side === -1 ? -1 : 1 - side );
			} );
			layout.castles[ 0 ].forEach( ( castle, i ) => {
				expect( layout.castles[ 1 ][ i ] ).toEqual( {
					x: columns - CASTLE_SIZE - castle.x,
					y: rows - CASTLE_SIZE - castle.y,
				} );
			} );
		} );

		it( 'never lets the two sides touch', () => {
			const touching = [];
			each( ( x, y ) => {
				const side = sideAt( x, y );
				NEIGHBOURS_8.forEach( ( [ dx, dy ] ) => {
					if (
						side !== -1 &&
						isInside( x + dx, y + dy ) &&
						sideAt( x + dx, y + dy ) === 1 - side
					) {
						touching.push( [ x, y ] );
					}
				} );
			} );
			expect( touching ).toEqual( [] );
		} );

		it( 'connects all water to the edge of the grid', () => {
			const found = new Set();
			const queue = [];
			const visit = ( x, y ) => {
				const key = `${ x },${ y }`;
				if (
					isInside( x, y ) &&
					sideAt( x, y ) === -1 &&
					! found.has( key )
				) {
					found.add( key );
					queue.push( [ x, y ] );
				}
			};
			each( ( x, y ) => {
				if (
					x === 0 ||
					y === 0 ||
					x === columns - 1 ||
					y === rows - 1
				) {
					visit( x, y );
				}
			} );
			while ( queue.length ) {
				const [ x, y ] = queue.pop();
				visit( x + 1, y );
				visit( x - 1, y );
				visit( x, y + 1 );
				visit( x, y - 1 );
			}
			expect( found.size ).toBe(
				sides.filter( ( side ) => side === -1 ).length
			);
		} );

		it( 'leaves room for a starter ring around every castle', () => {
			const reach = RING_GAP + 1;
			layout.castles.forEach( ( castles, side ) => {
				castles.forEach( ( castle ) => {
					for (
						let y = castle.y - reach;
						y < castle.y + CASTLE_SIZE + reach;
						y++
					) {
						for (
							let x = castle.x - reach;
							x < castle.x + CASTLE_SIZE + reach;
							x++
						) {
							expect( isInside( x, y ) ).toBe( true );
							expect( sideAt( x, y ) ).toBe( side );
							const other = castles.some(
								( c ) =>
									c !== castle &&
									x >= c.x &&
									x < c.x + CASTLE_SIZE &&
									y >= c.y &&
									y < c.y + CASTLE_SIZE
							);
							expect( other ).toBe( false );
						}
					}
				} );
			} );
		} );

		it( 'has three castles per side and a default', () => {
			expect( layout.castles.map( ( c ) => c.length ) ).toEqual( [
				3, 3,
			] );
			expect( layout.castles[ 0 ][ data.defaultCastle ] ).toBeDefined();
		} );
	}
);
