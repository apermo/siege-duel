import {
	CANNON_SIZE,
	CASTLE_SIZE,
	DEFAULT_CONFIG,
	RING_GAP,
	STEPS_PER_SECOND,
	toSteps,
} from './config';
import { TILE, footprint, indexOf, isInside } from './grid';
import { LAYOUTS, createLayout } from './layout';
import { PIECES, drawPiece, rotateCells } from './pieces';
import { nextRandom } from './random';
import { analyseTerritory, findLooseWalls } from './sealing';

export const PHASE = Object.freeze( {
	CLAIM: 'claim',
	ARM: 'arm',
	BOMBARD: 'bombard',
	REBUILD: 'rebuild',
	OVER: 'over',
} );

const DURATION_KEYS = {
	[ PHASE.CLAIM ]: 'claimDuration',
	[ PHASE.ARM ]: 'armDuration',
	[ PHASE.BOMBARD ]: 'bombardDuration',
	[ PHASE.REBUILD ]: 'rebuildDuration',
};

const clamp = ( value, min, max ) => Math.min( max, Math.max( min, value ) );

/**
 * Creates the state of a new match.
 *
 * @param {Object} options          Options.
 * @param {number} options.seed     Seed for everything random in the match.
 * @param {string} options.layoutId Layout to play; drawn from the seed if omitted.
 * @param {Object} options.config   Balance values overriding the defaults.
 * @return {Object} Plain, serialisable match state.
 */
export function createMatch( { seed, layoutId, config = {} } ) {
	const random = nextRandom( seed );
	const data =
		LAYOUTS.find( ( { id } ) => id === layoutId ) ??
		LAYOUTS[ Math.floor( random.value * LAYOUTS.length ) ];
	const layout = createLayout( data );
	const { columns, rows, sides, castles, defaultCastle } = layout;

	const tiles = sides.map( ( side ) =>
		side === -1 ? TILE.WATER : TILE.GROUND
	);
	castles.flat().forEach( ( castle ) => {
		footprint( castle, CASTLE_SIZE ).forEach( ( { x, y } ) => {
			tiles[ indexOf( columns, x, y ) ] = TILE.CASTLE;
		} );
	} );

	const state = {
		layoutId: layout.id,
		columns,
		rows,
		sides,
		castles,
		tiles,
		territory: new Array( tiles.length ).fill( -1 ),
		config: { ...DEFAULT_CONFIG, ...config },
		seed: random.seed,
		round: 1,
		phase: PHASE.CLAIM,
		stepsLeft: 0,
		cannons: [],
		nextCannonId: 1,
		shells: [],
		outcome: null,
		players: castles.map( ( own ) => ( {
			selection: defaultCastle,
			hasClaimed: false,
			cursor: { ...own[ defaultCastle ] },
			crosshair: {
				x: own[ defaultCastle ].x + CASTLE_SIZE / 2,
				y: own[ defaultCastle ].y + CASTLE_SIZE / 2,
			},
			repeat: { dx: 0, dy: 0, steps: 0 },
			cooldown: 0,
			allowance: 0,
			sealed: [],
			territorySize: 0,
			wallsDestroyed: 0,
			bag: [],
			cells: [],
			nextPiece: null,
		} ) ),
	};
	state.stepsLeft = toSteps( state.config.claimDuration );
	return state;
}

/**
 * Checks whether a player may place a cannon with its top-left tile at a spot.
 *
 * @param {Object} state  Match state.
 * @param {number} player Player index.
 * @param {Object} origin Top-left tile.
 * @return {boolean} Whether the placement is legal (rule 6.4).
 */
export const canPlaceCannon = ( state, player, origin ) =>
	footprint( origin, CANNON_SIZE ).every( ( { x, y } ) => {
		const index = indexOf( state.columns, x, y );
		return (
			isInside( state, x, y ) &&
			state.tiles[ index ] === TILE.GROUND &&
			state.territory[ index ] === player
		);
	} );

/**
 * Checks whether a player may place their current wall piece at the cursor.
 *
 * @param {Object} state  Match state.
 * @param {number} player Player index.
 * @return {boolean} Whether the placement is legal (rule 8.6).
 */
export function canPlacePiece( state, player ) {
	const { cells, cursor } = state.players[ player ];
	return cells.every( ( [ dx, dy ] ) => {
		const x = cursor.x + dx;
		const y = cursor.y + dy;
		const index = indexOf( state.columns, x, y );
		return (
			isInside( state, x, y ) &&
			state.tiles[ index ] === TILE.GROUND &&
			state.sides[ index ] === player
		);
	} );
}

function canPlaceAnyCannon( state, player ) {
	return state.territory.some(
		( owner, index ) =>
			owner === player &&
			canPlaceCannon( state, player, {
				x: index % state.columns,
				y: Math.floor( index / state.columns ),
			} )
	);
}

function updateTerritory( state ) {
	const { territory, sealed, sizes } = analyseTerritory( state );
	state.territory = territory;
	state.players.forEach( ( player, i ) => {
		player.sealed = sealed[ i ];
		player.territorySize = sizes[ i ];
	} );
}

function startPhase( state, phase, events ) {
	state.phase = phase;
	state.stepsLeft = DURATION_KEYS[ phase ]
		? toSteps( state.config[ DURATION_KEYS[ phase ] ] )
		: 0;
	events.push( { type: 'phaseChanged', phase, round: state.round } );
}

/**
 * Turns a held direction into single tile moves: one immediately, then
 * repeated after a delay.
 *
 * @param {Object} state      Match state.
 * @param {Object} player     Player state.
 * @param {Object} command    Player command.
 * @param          command.dx
 * @param          command.dy
 * @return {{dx: number, dy: number}} Movement for this step.
 */
function takeTileMove( state, player, command ) {
	const { dx, dy } = command;
	const { repeat } = player;
	const still = { dx: 0, dy: 0 };
	if ( ! dx && ! dy ) {
		player.repeat = { ...still, steps: 0 };
		return still;
	}
	if ( dx !== repeat.dx || dy !== repeat.dy ) {
		const steps = toSteps( state.config.moveRepeatDelay );
		player.repeat = { dx, dy, steps };
		return { dx, dy };
	}
	if ( repeat.steps > 1 ) {
		player.repeat = { dx, dy, steps: repeat.steps - 1 };
		return still;
	}
	const steps = toSteps( state.config.moveRepeatInterval );
	player.repeat = { dx, dy, steps };
	return { dx, dy };
}

function claimCastle( state, playerIndex, events ) {
	const player = state.players[ playerIndex ];
	const castle = state.castles[ playerIndex ][ player.selection ];
	const start = -RING_GAP - 1;
	const end = CASTLE_SIZE + RING_GAP;
	for ( let dy = start; dy <= end; dy++ ) {
		for ( let dx = start; dx <= end; dx++ ) {
			if ( dx === start || dx === end || dy === start || dy === end ) {
				state.tiles[
					indexOf( state.columns, castle.x + dx, castle.y + dy )
				] = TILE.WALL;
			}
		}
	}
	player.hasClaimed = true;
	player.cursor = { x: castle.x - RING_GAP, y: castle.y - RING_GAP };
	player.crosshair = {
		x: castle.x + CASTLE_SIZE / 2,
		y: castle.y + CASTLE_SIZE / 2,
	};
	events.push( { type: 'castleClaimed', player: playerIndex } );
}

function stepClaim( state, commands, events ) {
	state.players.forEach( ( player, i ) => {
		if ( player.hasClaimed ) {
			return;
		}
		const move = takeTileMove( state, player, commands[ i ] );
		const direction = Math.sign( move.dy || move.dx );
		if ( direction ) {
			const own = state.castles[ i ];
			const order = own
				.map( ( castle, index ) => index )
				.sort( ( a, b ) => own[ a ].y - own[ b ].y );
			const next =
				order.indexOf( player.selection ) + direction + order.length;
			player.selection = order[ next % order.length ];
		}
		if ( commands[ i ].confirm ) {
			claimCastle( state, i, events );
		}
	} );

	if (
		state.stepsLeft > 0 &&
		! state.players.every( ( player ) => player.hasClaimed )
	) {
		return;
	}
	const { defaultCastle } = LAYOUTS.find(
		( { id } ) => id === state.layoutId
	);
	state.players.forEach( ( player, i ) => {
		if ( ! player.hasClaimed ) {
			player.selection = defaultCastle;
			claimCastle( state, i, events );
		}
		player.allowance = state.config.startingCannons;
	} );
	updateTerritory( state );
	startPhase( state, PHASE.ARM, events );
}

function stepArm( state, commands, events ) {
	state.players.forEach( ( player, i ) => {
		const move = takeTileMove( state, player, commands[ i ] );
		player.cursor = {
			x: clamp(
				player.cursor.x + move.dx,
				0,
				state.columns - CANNON_SIZE
			),
			y: clamp( player.cursor.y + move.dy, 0, state.rows - CANNON_SIZE ),
		};
		if ( ! commands[ i ].confirm || ! player.allowance ) {
			return;
		}
		if ( ! canPlaceCannon( state, i, player.cursor ) ) {
			events.push( { type: 'placementRejected', player: i } );
			return;
		}
		footprint( player.cursor, CANNON_SIZE ).forEach( ( { x, y } ) => {
			state.tiles[ indexOf( state.columns, x, y ) ] = TILE.CANNON;
		} );
		state.cannons.push( {
			id: state.nextCannonId++,
			player: i,
			...player.cursor,
			hits: 0,
			active: true,
		} );
		player.allowance--;
		events.push( { type: 'cannonPlaced', player: i, ...player.cursor } );
	} );

	const isDone = state.players.every(
		( player, i ) => ! player.allowance || ! canPlaceAnyCannon( state, i )
	);
	if ( isDone || state.stepsLeft <= 0 ) {
		state.players.forEach( ( player ) => ( player.allowance = 0 ) );
		startPhase( state, PHASE.BOMBARD, events );
	}
}

function landShell( state, shell, events ) {
	const { x, y } = shell.target;
	const index = indexOf( state.columns, x, y );
	events.push( { type: 'shotLanded', player: shell.player, x, y } );

	if ( state.tiles[ index ] === TILE.WALL ) {
		state.tiles[ index ] = TILE.GROUND;
		if ( state.sides[ index ] !== shell.player ) {
			state.players[ shell.player ].wallsDestroyed++;
		}
		events.push( { type: 'wallDestroyed', player: shell.player, x, y } );
		return;
	}

	const cannon = state.cannons.find(
		( c ) =>
			x >= c.x &&
			x < c.x + CANNON_SIZE &&
			y >= c.y &&
			y < c.y + CANNON_SIZE
	);
	if ( ! cannon ) {
		return;
	}
	cannon.hits++;
	if ( cannon.hits >= state.config.cannonHits ) {
		state.cannons = state.cannons.filter( ( c ) => c !== cannon );
		footprint( cannon, CANNON_SIZE ).forEach( ( tile ) => {
			state.tiles[ indexOf( state.columns, tile.x, tile.y ) ] =
				TILE.GROUND;
		} );
		events.push( { type: 'cannonDestroyed', x: cannon.x, y: cannon.y } );
	}
}

function stepBombard( state, commands, events ) {
	const landed = [];
	state.shells = state.shells
		.map( ( shell ) => ( { ...shell, stepsLeft: shell.stepsLeft - 1 } ) )
		.filter( ( shell ) => shell.stepsLeft > 0 || ! landed.push( shell ) );
	landed.forEach( ( shell ) => landShell( state, shell, events ) );

	state.players.forEach( ( player, i ) => {
		const { dx, dy, confirm } = commands[ i ];
		const length = Math.hypot( dx, dy ) || 1;
		const distance =
			state.config.crosshairSpeed / STEPS_PER_SECOND / length;
		player.crosshair = {
			x: clamp(
				player.crosshair.x + dx * distance,
				0,
				state.columns - 0.01
			),
			y: clamp(
				player.crosshair.y + dy * distance,
				0,
				state.rows - 0.01
			),
		};
		player.cooldown = Math.max( 0, player.cooldown - 1 );
		if ( ! confirm || player.cooldown || state.stepsLeft <= 0 ) {
			return;
		}
		const cannon = state.cannons.find(
			( c ) =>
				c.player === i &&
				c.active &&
				! state.shells.some( ( shell ) => shell.cannonId === c.id )
		);
		if ( ! cannon ) {
			return;
		}
		const steps = toSteps( state.config.shellFlightTime );
		state.shells.push( {
			player: i,
			cannonId: cannon.id,
			from: {
				x: cannon.x + CANNON_SIZE / 2,
				y: cannon.y + CANNON_SIZE / 2,
			},
			target: {
				x: Math.floor( player.crosshair.x ),
				y: Math.floor( player.crosshair.y ),
			},
			steps,
			stepsLeft: steps,
		} );
		player.cooldown = toSteps( state.config.shotInterval );
		events.push( { type: 'shotFired', player: i } );
	} );

	if ( state.stepsLeft <= 0 && ! state.shells.length ) {
		state.players.forEach( ( player ) => {
			player.cooldown = 0;
			// Two draws fill the active piece and the preview.
			drawNextPiece( state, player );
			drawNextPiece( state, player );
		} );
		updateTerritory( state );
		startPhase( state, PHASE.REBUILD, events );
	}
}

function drawNextPiece( state, player ) {
	player.cells = player.nextPiece === null ? [] : PIECES[ player.nextPiece ];
	const { piece, bag, seed } = drawPiece( player.bag, state.seed );
	player.nextPiece = piece;
	player.bag = bag;
	state.seed = seed;
	keepPieceInside( state, player );
}

function keepPieceInside( state, player ) {
	const xs = player.cells.map( ( [ x ] ) => x );
	const ys = player.cells.map( ( [ , y ] ) => y );
	player.cursor = {
		x: clamp(
			player.cursor.x,
			-Math.min( 0, ...xs ),
			state.columns - 1 - Math.max( 0, ...xs )
		),
		y: clamp(
			player.cursor.y,
			-Math.min( 0, ...ys ),
			state.rows - 1 - Math.max( 0, ...ys )
		),
	};
}

function stepRebuild( state, commands, events ) {
	let hasPlaced = false;
	state.players.forEach( ( player, i ) => {
		const { confirm, rotate } = commands[ i ];
		const move = takeTileMove( state, player, commands[ i ] );
		player.cursor = {
			x: player.cursor.x + move.dx,
			y: player.cursor.y + move.dy,
		};
		keepPieceInside( state, player );

		if ( rotate ) {
			const turned = rotateCells( player.cells, rotate );
			const fits = turned.every( ( [ dx, dy ] ) =>
				isInside( state, player.cursor.x + dx, player.cursor.y + dy )
			);
			if ( fits ) {
				player.cells = turned;
			}
		}
		if ( ! confirm ) {
			return;
		}
		if ( ! canPlacePiece( state, i ) ) {
			events.push( { type: 'placementRejected', player: i } );
			return;
		}
		player.cells.forEach( ( [ dx, dy ] ) => {
			state.tiles[
				indexOf(
					state.columns,
					player.cursor.x + dx,
					player.cursor.y + dy
				)
			] = TILE.WALL;
		} );
		hasPlaced = true;
		events.push( { type: 'wallPlaced', player: i } );
		drawNextPiece( state, player );
	} );

	if ( hasPlaced ) {
		updateTerritory( state );
	}
	if ( state.stepsLeft <= 0 ) {
		score( state, events );
	}
}

/**
 * Decides the match after a round, if it is over (rule 10).
 *
 * @param {Object} state Match state.
 * @return {?{winner: ?number, reason: string}} Outcome, or null to play on.
 */
function findOutcome( state ) {
	const [ one, two ] = state.players;
	const alive = [ one, two ].map( ( player ) => player.sealed.length > 0 );
	if ( ! alive[ 0 ] || ! alive[ 1 ] ) {
		let winner = null;
		if ( alive[ 0 ] !== alive[ 1 ] ) {
			winner = alive[ 0 ] ? 0 : 1;
		}
		return { winner, reason: 'elimination' };
	}
	if ( state.round < state.config.roundLimit ) {
		return null;
	}
	const lead =
		one.sealed.length - two.sealed.length ||
		one.wallsDestroyed - two.wallsDestroyed ||
		one.territorySize - two.territorySize;
	if ( ! lead ) {
		return { winner: null, reason: 'round-limit' };
	}
	return { winner: lead > 0 ? 0 : 1, reason: 'round-limit' };
}

function score( state, events ) {
	const loose = findLooseWalls( state );
	loose.forEach( ( index ) => ( state.tiles[ index ] = TILE.GROUND ) );
	updateTerritory( state );
	state.cannons.forEach( ( cannon ) => {
		cannon.active = footprint( cannon, CANNON_SIZE ).every(
			( { x, y } ) =>
				state.territory[ indexOf( state.columns, x, y ) ] ===
				cannon.player
		);
	} );
	state.players.forEach( ( player ) => {
		player.cells = [];
		player.nextPiece = null;
	} );

	state.outcome = findOutcome( state );
	if ( state.outcome ) {
		startPhase( state, PHASE.OVER, events );
		return;
	}
	state.players.forEach( ( player ) => {
		player.allowance = Math.min(
			state.config.cannonCap,
			player.sealed.length
		);
	} );
	state.round++;
	startPhase( state, PHASE.ARM, events );
}

const HANDLERS = {
	[ PHASE.CLAIM ]: stepClaim,
	[ PHASE.ARM ]: stepArm,
	[ PHASE.BOMBARD ]: stepBombard,
	[ PHASE.REBUILD ]: stepRebuild,
};

/**
 * Advances the match by one fixed step. The given state is not changed.
 *
 * @param {Object}   current  Match state.
 * @param {Object[]} commands One command per player: held direction `dx`/`dy`,
 *                            and `confirm`/`rotate` for this step only.
 * @return {{state: Object, events: Object[]}} Next state and what happened.
 */
export function step( current, commands ) {
	if ( current.phase === PHASE.OVER ) {
		return { state: current, events: [] };
	}
	const state = {
		...current,
		tiles: current.tiles.slice(),
		cannons: current.cannons.map( ( cannon ) => ( { ...cannon } ) ),
		shells: current.shells.slice(),
		players: current.players.map( ( player ) => ( { ...player } ) ),
		stepsLeft: Math.max( 0, current.stepsLeft - 1 ),
	};
	const events = [];
	HANDLERS[ state.phase ]( state, commands, events );
	return { state, events };
}
