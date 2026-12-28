import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, toSteps } from './config';
import { TILE, indexOf } from './grid';
import { PHASE, createMatch, step } from './match';
import { analyseTerritory } from './sealing';

const IDLE = { dx: 0, dy: 0, confirm: false, rotate: 0 };
const command = ( values ) => ( { ...IDLE, ...values } );
const CONFIRM = command( { confirm: true } );

let state;
let events;

function advance( one = IDLE, two = IDLE, steps = 1 ) {
	for ( let i = 0; i < steps; i++ ) {
		const result = step( state, [ one, two ] );
		state = result.state;
		events.push( ...result.events );
	}
}

const runUntil = ( phase ) => {
	for ( let i = 0; state.phase !== phase && i < 5000; i++ ) {
		advance();
	}
	expect( state.phase ).toBe( phase );
};
const tile = ( x, y ) => state.tiles[ indexOf( state.columns, x, y ) ];
const setTile = ( x, y, value ) => {
	state.tiles[ indexOf( state.columns, x, y ) ] = value;
};
const types = () => events.map( ( event ) => event.type );
const aim = ( player, x, y ) => {
	state.players[ player ].crosshair = { x: x + 0.5, y: y + 0.5 };
};

/**
 * Removes a player's walls and leaves their castles open.
 * @param player
 */
const breakWalls = ( player ) => {
	state.tiles = state.tiles.map( ( value, i ) =>
		value === TILE.WALL && state.sides[ i ] === player ? TILE.GROUND : value
	);
};

beforeEach( () => {
	events = [];
	state = createMatch( { seed: 1, layoutId: 'bend' } );
} );

describe( 'match', () => {
	it( 'is reproducible, serialisable and never mutates its input', () => {
		const before = JSON.stringify( state );
		const result = step( state, [ CONFIRM, CONFIRM ] );
		expect( JSON.stringify( state ) ).toBe( before );
		expect( JSON.parse( JSON.stringify( result.state ) ) ).toEqual(
			result.state
		);
		expect( createMatch( { seed: 5 } ) ).toEqual(
			createMatch( { seed: 5 } )
		);
	} );
} );

describe( 'claim (rule 5)', () => {
	it( 'builds a closed ring and ends once both have confirmed', () => {
		advance( CONFIRM );
		expect( state.phase ).toBe( PHASE.CLAIM );
		expect( state.tiles.filter( ( t ) => t === TILE.WALL ) ).toHaveLength(
			28
		);
		advance( IDLE, CONFIRM );
		expect( state.phase ).toBe( PHASE.ARM );
		expect( analyseTerritory( state ).sealed ).toEqual( [ [ 1 ], [ 1 ] ] );
	} );

	it( 'moves the selection and assigns the default on timeout', () => {
		advance( command( { dy: 1 } ) );
		expect( state.players[ 0 ].selection ).toBe( 2 );
		advance( CONFIRM );
		runUntil( PHASE.ARM );
		expect( state.players.map( ( p ) => p.sealed ) ).toEqual( [
			[ 2 ],
			[ 1 ],
		] );
	} );
} );

describe( 'arm (rule 6)', () => {
	beforeEach( () => {
		advance( CONFIRM, CONFIRM );
	} );

	it( 'grants the starting cannons', () => {
		expect( state.players.map( ( p ) => p.allowance ) ).toEqual( [ 3, 3 ] );
	} );

	it( 'rejects a cannon outside territory without using the allowance', () => {
		state.players[ 0 ].cursor = { x: 0, y: 0 };
		advance( CONFIRM );
		expect( state.players[ 0 ].allowance ).toBe( 3 );
		expect( types() ).toContain( 'placementRejected' );
	} );

	it( 'rejects a cannon in the rival territory', () => {
		const castle = state.castles[ 1 ][ 1 ];
		state.players[ 0 ].cursor = { x: castle.x - 2, y: castle.y - 2 };
		advance( CONFIRM );
		expect( state.cannons ).toHaveLength( 0 );
	} );

	it( 'ends early once both players have placed everything', () => {
		state.players.forEach( ( player, i ) => {
			const castle = state.castles[ i ][ 1 ];
			player.allowance = 1;
			player.cursor = { x: castle.x - 2, y: castle.y - 2 };
		} );
		advance( CONFIRM, CONFIRM );
		expect( state.cannons ).toHaveLength( 2 );
		expect( state.cannons.every( ( c ) => c.active ) ).toBe( true );
		expect( state.phase ).toBe( PHASE.BOMBARD );
	} );

	it( 'repeats cursor movement only after a delay', () => {
		state.players[ 0 ].cursor = { x: 10, y: 10 };
		const right = command( { dx: 1 } );
		advance( right );
		expect( state.players[ 0 ].cursor.x ).toBe( 11 );
		advance( right, IDLE, toSteps( DEFAULT_CONFIG.moveRepeatDelay ) - 1 );
		expect( state.players[ 0 ].cursor.x ).toBe( 11 );
		advance( right );
		expect( state.players[ 0 ].cursor.x ).toBe( 12 );
	} );
} );

describe( 'bombard (rule 7)', () => {
	const flight = toSteps( DEFAULT_CONFIG.shellFlightTime );

	beforeEach( () => {
		advance( CONFIRM, CONFIRM );
		state.players.forEach( ( player, i ) => {
			const castle = state.castles[ i ][ 1 ];
			player.allowance = 1;
			player.cursor = { x: castle.x - 2, y: castle.y - 2 };
		} );
		advance( CONFIRM, CONFIRM );
	} );

	const rivalWall = () => {
		const castle = state.castles[ 1 ][ 1 ];
		return [ castle.x - 3, castle.y ];
	};

	it( 'destroys exactly the tile it hits and counts it', () => {
		const [ x, y ] = rivalWall();
		aim( 0, x, y );
		advance( CONFIRM );
		advance( IDLE, IDLE, flight );
		expect( tile( x, y ) ).toBe( TILE.GROUND );
		expect( tile( x, y - 1 ) ).toBe( TILE.WALL );
		expect( tile( x, y + 1 ) ).toBe( TILE.WALL );
		expect( state.players[ 0 ].wallsDestroyed ).toBe( 1 );
	} );

	it( 'allows friendly fire without counting it', () => {
		const castle = state.castles[ 0 ][ 1 ];
		aim( 0, castle.x - 3, castle.y );
		advance( CONFIRM );
		advance( IDLE, IDLE, flight );
		expect( tile( castle.x - 3, castle.y ) ).toBe( TILE.GROUND );
		expect( state.players.map( ( p ) => p.wallsDestroyed ) ).toEqual( [
			0, 0,
		] );
	} );

	it( 'keeps one shell per cannon in flight and then fires again', () => {
		advance( CONFIRM, IDLE, flight );
		expect( state.shells ).toHaveLength( 1 );
		advance( CONFIRM, IDLE, 2 );
		expect( types().filter( ( t ) => t === 'shotFired' ) ).toHaveLength(
			2
		);
	} );

	it( 'destroys a cannon after two hits and frees its ground', () => {
		const { x, y } = state.cannons.find( ( c ) => c.player === 1 );
		aim( 0, x, y );
		advance( CONFIRM );
		advance( IDLE, IDLE, flight );
		expect( state.cannons ).toHaveLength( 2 );
		advance( CONFIRM );
		advance( IDLE, IDLE, flight );
		expect( state.cannons ).toHaveLength( 1 );
		expect( tile( x + 1, y + 1 ) ).toBe( TILE.GROUND );
	} );

	it( 'does not fire idle cannons', () => {
		state.cannons.forEach( ( cannon ) => ( cannon.active = false ) );
		advance( CONFIRM, CONFIRM );
		expect( state.shells ).toHaveLength( 0 );
	} );

	it( 'lets shells land before the phase ends', () => {
		const [ x, y ] = rivalWall();
		aim( 0, x, y );
		state.stepsLeft = 2;
		advance( CONFIRM );
		advance( IDLE, IDLE, 5 );
		expect( state.phase ).toBe( PHASE.BOMBARD );
		advance( CONFIRM, IDLE, flight );
		expect( state.phase ).toBe( PHASE.REBUILD );
		expect( tile( x, y ) ).toBe( TILE.GROUND );
		expect( state.shells ).toHaveLength( 0 );
	} );

	it( 'moves the crosshair at the same speed diagonally', () => {
		aim( 0, 10, 10 );
		advance( command( { dx: 1, dy: 1 } ), IDLE, 30 );
		const { x, y } = state.players[ 0 ].crosshair;
		expect( Math.hypot( x - 10.5, y - 10.5 ) ).toBeCloseTo( 7 );
	} );
} );

describe( 'rebuild (rule 8)', () => {
	beforeEach( () => {
		advance( CONFIRM, CONFIRM );
		runUntil( PHASE.REBUILD );
		state.players[ 0 ].cells = [ [ 0, 0 ] ];
	} );

	it( 'places walls on the own side only', () => {
		state.players[ 0 ].cursor = { x: 1, y: 1 };
		advance( CONFIRM );
		expect( tile( 1, 1 ) ).toBe( TILE.WALL );
		const piece = [ ...state.players[ 0 ].cells ];
		state.players[ 0 ].cursor = { x: 44, y: 28 };
		advance( CONFIRM );
		expect( tile( 44, 28 ) ).toBe( TILE.GROUND );
		expect( state.players[ 0 ].cells ).toEqual( piece );
	} );

	it( 'shows territory as soon as a ring is closed', () => {
		const castle = state.castles[ 0 ][ 1 ];
		const gap = { x: castle.x - 3, y: castle.y };
		setTile( gap.x, gap.y, TILE.GROUND );
		state.players[ 0 ].cells = [ [ 0, 0 ] ];
		state.players[ 0 ].cursor = { x: 1, y: 1 };
		advance( CONFIRM );
		expect( state.territory.includes( 0 ) ).toBe( false );
		state.players[ 0 ].cells = [ [ 0, 0 ] ];
		state.players[ 0 ].cursor = gap;
		advance( CONFIRM );
		expect( state.territory.includes( 0 ) ).toBe( true );
	} );

	it( 'keeps a piece inside the grid', () => {
		state.players[ 0 ].cells = [
			[ -1, 0 ],
			[ 0, 0 ],
			[ 1, 0 ],
		];
		state.players[ 0 ].cursor = { x: 0, y: 5 };
		advance( command( { dx: -1 } ) );
		expect( state.players[ 0 ].cursor.x ).toBe( 1 );
		state.players[ 0 ].cursor = { x: 5, y: 0 };
		const before = state.players[ 0 ].cells;
		advance( command( { rotate: 1 } ) );
		expect( state.players[ 0 ].cells ).toEqual( before );
	} );
} );

describe( 'score and end conditions (rules 9 and 10)', () => {
	beforeEach( () => {
		advance( CONFIRM, CONFIRM );
		runUntil( PHASE.REBUILD );
		state.stepsLeft = 1;
	} );

	it( 'starts the next round with cannons per sealed castle', () => {
		advance();
		expect( state.phase ).toBe( PHASE.ARM );
		expect( state.round ).toBe( 2 );
		expect( state.players.map( ( p ) => p.allowance ) ).toEqual( [ 1, 1 ] );
	} );

	it( 'removes loose walls', () => {
		[ 1, 2, 3, 4 ].forEach( ( x ) => setTile( x, 1, TILE.WALL ) );
		advance();
		expect( [ 1, 2, 3, 4 ].map( ( x ) => tile( x, 1 ) ) ).toEqual( [
			TILE.GROUND,
			TILE.WALL,
			TILE.WALL,
			TILE.GROUND,
		] );
	} );

	it( 'idles cannons that are not enclosed', () => {
		const castle = state.castles[ 0 ][ 0 ];
		state.cannons = [
			{ id: 1, player: 0, x: castle.x, y: 20, hits: 0, active: true },
		];
		advance();
		expect( state.cannons[ 0 ].active ).toBe( false );
	} );

	it( 'eliminates a player without a sealed castle', () => {
		breakWalls( 0 );
		advance();
		expect( state.phase ).toBe( PHASE.OVER );
		expect( state.outcome ).toEqual( {
			winner: 1,
			reason: 'elimination',
		} );
	} );

	it( 'draws when both lose their last castle', () => {
		breakWalls( 0 );
		breakWalls( 1 );
		advance();
		expect( state.outcome ).toEqual( {
			winner: null,
			reason: 'elimination',
		} );
	} );

	it( 'decides the round limit by walls destroyed, then draws', () => {
		state.round = DEFAULT_CONFIG.roundLimit;
		const tied = state;
		advance();
		expect( state.outcome ).toEqual( {
			winner: null,
			reason: 'round-limit',
		} );
		state = tied;
		state.players[ 1 ].wallsDestroyed = 1;
		advance();
		expect( state.outcome.winner ).toBe( 1 );
	} );
} );
