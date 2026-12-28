/** Simulation steps per second. All durations below are converted to steps. */
export const STEPS_PER_SECOND = 60;

export const CASTLE_SIZE = 2;
export const CANNON_SIZE = 2;

/** Free tiles between a castle and its starter ring. */
export const RING_GAP = 2;

/** Balance values, all starting points for playtesting. Durations in seconds. */
export const DEFAULT_CONFIG = Object.freeze( {
	claimDuration: 15,
	armDuration: 8,
	bombardDuration: 12,
	rebuildDuration: 20,
	roundLimit: 10,
	startingCannons: 3,
	cannonCap: 3,
	cannonHits: 2,
	crosshairSpeed: 14,
	shellFlightTime: 1.5,
	shotInterval: 0.2,
	moveRepeatDelay: 0.2,
	moveRepeatInterval: 1 / 15,
} );

/** Identifies the rules and defaults in force. Change it when results stop being comparable. */
export const RULESET_VERSION = '0.1.0';

export const toSteps = ( seconds ) =>
	Math.max( 1, Math.round( seconds * STEPS_PER_SECOND ) );
