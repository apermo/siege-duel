import { describe, expect, it } from 'vitest';
import { PIECES, drawPiece, rotateCells } from './pieces';
import { nextRandom } from './random';

describe( 'random generator', () => {
	it( 'is deterministic for a seed', () => {
		const a = nextRandom( 42 );
		expect( nextRandom( 42 ) ).toEqual( a );
		expect( a.value ).toBeGreaterThanOrEqual( 0 );
		expect( a.value ).toBeLessThan( 1 );
		expect( nextRandom( a.seed ).value ).not.toBe( a.value );
	} );
} );

describe( 'pieces (rule 8)', () => {
	it( 'draws every piece of a bag exactly once', () => {
		let seed = 7;
		let bag = [];
		const drawn = [];
		PIECES.forEach( () => {
			const result = drawPiece( bag, seed );
			drawn.push( result.piece );
			( { bag, seed } = result );
		} );
		expect( drawn.sort( ( a, b ) => a - b ) ).toEqual(
			PIECES.map( ( piece, i ) => i )
		);
		expect( bag ).toEqual( [] );
	} );

	it( 'returns to the start after four rotations', () => {
		PIECES.forEach( ( cells ) => {
			let turned = cells;
			for ( let i = 0; i < 4; i++ ) {
				turned = rotateCells( turned, 1 );
			}
			expect( turned ).toEqual( cells );
			expect( rotateCells( rotateCells( cells, 1 ), -1 ) ).toEqual(
				cells
			);
		} );
	} );
} );
