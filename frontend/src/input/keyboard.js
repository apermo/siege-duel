/**
 * Default keys as physical positions, so they work on any keyboard layout.
 * Each entry maps a key code to a player and an action.
 */
export const DEFAULT_MAPPING = {
	KeyW: [ 0, 'up' ],
	KeyS: [ 0, 'down' ],
	KeyA: [ 0, 'left' ],
	KeyD: [ 0, 'right' ],
	Space: [ 0, 'confirm' ],
	KeyQ: [ 0, 'rotateLeft' ],
	KeyE: [ 0, 'rotateRight' ],
	ArrowUp: [ 1, 'up' ],
	ArrowDown: [ 1, 'down' ],
	ArrowLeft: [ 1, 'left' ],
	ArrowRight: [ 1, 'right' ],
	Enter: [ 1, 'confirm' ],
	Comma: [ 1, 'rotateLeft' ],
	Period: [ 1, 'rotateRight' ],
};

/**
 * Tracks held keys and turns them into one command per player and step.
 *
 * @param {Object} mapping Key codes to players and actions.
 * @return {Object} `keyDown`, `keyUp`, `takeCommands` and `reset`.
 */
export function createKeyboard( mapping = DEFAULT_MAPPING ) {
	const held = new Set();
	// Presses since the last step, so that quick taps are never lost.
	const pressed = new Set();

	return {
		/**
		 * @param {{code: string, repeat: boolean}} event Keyboard event.
		 * @return {boolean} Whether the key belongs to the game.
		 */
		keyDown( { code, repeat } ) {
			if ( ! mapping[ code ] ) {
				return false;
			}
			if ( ! repeat ) {
				held.add( code );
				pressed.add( code );
			}
			return true;
		},

		keyUp( { code } ) {
			held.delete( code );
		},

		takeCommands() {
			const active = [ new Set(), new Set() ];
			const fresh = [ new Set(), new Set() ];
			[ ...held, ...pressed ].forEach( ( code ) => {
				const [ player, action ] = mapping[ code ];
				active[ player ].add( action );
			} );
			pressed.forEach( ( code ) => {
				const [ player, action ] = mapping[ code ];
				fresh[ player ].add( action );
			} );
			pressed.clear();

			return active.map( ( actions, player ) => {
				const axis = ( negative, positive ) =>
					Number( actions.has( positive ) ) -
					Number( actions.has( negative ) );
				return {
					dx: axis( 'left', 'right' ),
					dy: axis( 'up', 'down' ),
					confirm: fresh[ player ].has( 'confirm' ),
					rotate:
						Number( fresh[ player ].has( 'rotateRight' ) ) -
						Number( fresh[ player ].has( 'rotateLeft' ) ),
				};
			} );
		},

		reset() {
			held.clear();
			pressed.clear();
		},
	};
}
