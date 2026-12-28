import { RULESET_VERSION } from '../simulation/config';

/**
 * Builds the raw match result described in docs/score-api.md. Fields the
 * server sets itself (time, IP address, status) are deliberately missing.
 *
 * @param {Object}   state           Finished match state.
 * @param {Object}   options         Options.
 * @param {string}   options.matchId UUID, the same for every retry.
 * @param {string[]} options.names   Display names, may be empty.
 * @return {Object} JSON-serialisable result.
 */
export function createResult( state, { matchId, names } ) {
	const { winner, reason } = state.outcome;
	return {
		match_id: matchId,
		outcome: winner === null ? 'draw' : `player_${ winner + 1 }`,
		end_reason: reason.replace( '-', '_' ),
		rounds: state.round,
		layout: state.layoutId,
		ruleset_version: RULESET_VERSION,
		settings: { ...state.config },
		players: state.players.map( ( player, i ) => ( {
			name: names[ i ]?.trim() || `Player ${ i + 1 }`,
			sealed_castles: player.sealed.length,
			rival_walls_destroyed: player.wallsDestroyed,
			territory: player.territorySize,
		} ) ),
	};
}
