import { describe, expect, it, vi } from 'vitest';
import { createMatch } from '../simulation/match';
import { createResult } from './result';
import { createScoreClient } from './client';

const finished = () => {
	const state = createMatch( { seed: 1, layoutId: 'bend' } );
	state.round = 4;
	state.outcome = { winner: 1, reason: 'elimination' };
	Object.assign( state.players[ 0 ], { sealed: [], wallsDestroyed: 7 } );
	Object.assign( state.players[ 1 ], {
		sealed: [ 0, 1 ],
		wallsDestroyed: 21,
		territorySize: 72,
	} );
	return state;
};

const result = createResult( finished(), {
	matchId: 'id-1',
	names: [ ' Ada ', '' ],
} );

describe( 'score result', () => {
	it( 'contains every client field from docs/score-api.md', () => {
		expect( result ).toEqual( {
			match_id: 'id-1',
			outcome: 'player_2',
			end_reason: 'elimination',
			rounds: 4,
			layout: 'bend',
			ruleset_version: expect.any( String ),
			settings: finished().config,
			players: [
				{
					name: 'Ada',
					sealed_castles: 0,
					rival_walls_destroyed: 7,
					territory: 0,
				},
				{
					name: 'Player 2',
					sealed_castles: 2,
					rival_walls_destroyed: 21,
					territory: 72,
				},
			],
		} );
	} );

	it( 'reports a draw', () => {
		const state = finished();
		state.outcome = { winner: null, reason: 'round-limit' };
		const draw = createResult( state, { matchId: 'x', names: [] } );
		expect( draw.outcome ).toBe( 'draw' );
		expect( draw.end_reason ).toBe( 'round_limit' );
	} );
} );

describe( 'score client', () => {
	it( 'sends nothing without an endpoint', async () => {
		const request = vi.fn();
		const client = createScoreClient( { request } );
		expect( await client.submit( result ) ).toEqual( {
			status: 'not-connected',
		} );
		expect( request ).not.toHaveBeenCalled();
	} );

	it( 'posts the result as JSON without credentials', async () => {
		const request = vi.fn().mockResolvedValue( {
			ok: true,
			json: async () => ( { status: 'pending' } ),
		} );
		const endpoint = 'https://api.example.tld/siege-duel/v1/scores';
		const client = createScoreClient( { endpoint, request } );
		expect( await client.submit( result ) ).toEqual( {
			status: 'pending',
		} );
		const [ url, options ] = request.mock.calls[ 0 ];
		expect( url ).toBe( endpoint );
		expect( options ).toMatchObject( {
			method: 'POST',
			credentials: 'omit',
			headers: { 'Content-Type': 'application/json' },
		} );
		expect( JSON.parse( options.body ) ).toEqual( result );
	} );

	it.each( [
		[
			'a rejected request',
			() => Promise.reject( new Error( 'offline' ) ),
		],
		[ 'an error response', () => Promise.resolve( { ok: false } ) ],
	] )(
		'reports %s as failed instead of throwing',
		async ( name, request ) => {
			const client = createScoreClient( {
				endpoint: 'https://api.example.tld/scores',
				request,
			} );
			expect( await client.submit( result ) ).toEqual( {
				status: 'failed',
			} );
		}
	);
} );
