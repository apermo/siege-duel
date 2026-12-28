import { __, _n, sprintf } from '@wordpress/i18n';
import { createKeyboard } from '../input/keyboard';
import { DEFAULT_THEME } from '../renderer/theme';
import { createResult } from '../score/result';
import { STEPS_PER_SECOND } from '../simulation/config';
import { LAYOUTS } from '../simulation/layout';
import { PHASE, createMatch, step } from '../simulation/match';
import { PIECES } from '../simulation/pieces';
import { createStepper } from './loop';
import './game.css';

const phaseText = ( phase ) =>
	( {
		[ PHASE.CLAIM ]: [
			__( 'Claim', 'siege-duel' ),
			__( 'Choose your castle', 'siege-duel' ),
		],
		[ PHASE.ARM ]: [
			__( 'Arm', 'siege-duel' ),
			__( 'Place cannons inside your walls', 'siege-duel' ),
		],
		[ PHASE.BOMBARD ]: [
			__( 'Bombard', 'siege-duel' ),
			__( 'Break the rival walls', 'siege-duel' ),
		],
		[ PHASE.REBUILD ]: [
			__( 'Rebuild', 'siege-duel' ),
			__( 'Close a ring around a castle', 'siege-duel' ),
		],
		[ PHASE.OVER ]: [ __( 'Match over', 'siege-duel' ), '' ],
	} )[ phase ];

const playerLabel = ( player ) =>
	sprintf(
		/* translators: %d: player number. */
		__( 'Player %d', 'siege-duel' ),
		player + 1
	);

const statusText = ( status ) =>
	( {
		'not-connected': __(
			'No server is connected yet, so nothing was sent. This is the prepared data:',
			'siege-duel'
		),
		pending: __(
			'Sent. The result is waiting for approval.',
			'siege-duel'
		),
		approved: __( 'Sent and published.', 'siege-duel' ),
	} )[ status ] ??
	__( 'The result could not be sent. Please try again.', 'siege-duel' );

// Creates an element. `attributes` sets attributes, everything else properties.
function el( tag, { attributes = {}, ...properties } = {}, ...children ) {
	const node = Object.assign( document.createElement( tag ), properties );
	Object.entries( attributes ).forEach( ( [ name, value ] ) =>
		node.setAttribute( name, value )
	);
	node.append( ...children );
	return node;
}

/**
 * Mounts the game into an element. Knows nothing about its host.
 *
 * @param {HTMLElement}  root                   Container.
 * @param {Object}       options                Options.
 * @param {() => Object} options.createRenderer Renderer factory.
 * @param {Object}       options.theme          Theme for the renderer.
 * @param {Object}       options.scoreClient    Optional score client. Without
 *                                              one, no submission is offered.
 * @return {{destroy: () => void}} Handle to remove the game again.
 */
export function mountGame(
	root,
	{ createRenderer, theme = DEFAULT_THEME, scoreClient = null }
) {
	const renderer = createRenderer();
	const keyboard = createKeyboard();
	let state = null;
	let events = [];
	let isPaused = false;
	let frame = 0;

	const phaseName = el( 'strong', { className: 'siege-duel__phase' } );
	const phaseHint = el( 'span', { className: 'siege-duel__hint' } );
	const timer = el( 'span', {
		className: 'siege-duel__timer',
		attributes: { 'aria-hidden': 'true' },
	} );
	const panels = [ 0, 1 ].map( ( player ) => {
		const info = el( 'span', { className: 'siege-duel__info' } );
		const preview = el( 'span', {
			className: 'siege-duel__preview',
			attributes: { 'aria-hidden': 'true' },
		} );
		return {
			info,
			preview,
			node: el(
				'div',
				{
					className: `siege-duel__player siege-duel__player--${
						player + 1
					}`,
				},
				el( 'strong', {}, playerLabel( player ) ),
				info,
				preview
			),
		};
	} );
	const live = el( 'p', {
		className: 'siege-duel__live',
		attributes: { 'aria-live': 'polite' },
	} );
	const board = el( 'div', { className: 'siege-duel__board' } );
	const descriptionId = `siege-duel-${ Math.random().toString( 36 ).slice( 2 ) }`;
	const stage = el(
		'div',
		{
			className: 'siege-duel__stage',
			tabIndex: 0,
			attributes: {
				role: 'group',
				'aria-label': __( 'Siege Duel board', 'siege-duel' ),
				'aria-describedby': descriptionId,
			},
		},
		board
	);
	const overlay = el( 'div', { className: 'siege-duel__overlay' } );
	const game = el(
		'section',
		{
			className: 'siege-duel',
			attributes: { 'aria-label': __( 'Siege Duel', 'siege-duel' ) },
		},
		el(
			'div',
			{ className: 'siege-duel__hud' },
			panels[ 0 ].node,
			el(
				'div',
				{ className: 'siege-duel__status' },
				phaseName,
				timer,
				phaseHint
			),
			panels[ 1 ].node
		),
		el( 'div', { className: 'siege-duel__frame' }, stage, overlay ),
		el(
			'p',
			{ className: 'siege-duel__description', id: descriptionId },
			__(
				'A game for two players on one keyboard. Player 1: W A S D to move, Space to confirm, Q and E to rotate. Player 2: arrow keys to move, Enter to confirm, comma and period to rotate. Escape pauses.',
				'siege-duel'
			)
		),
		live
	);

	const isRunning = () => state && ! isPaused && state.phase !== PHASE.OVER;

	const showOverlay = ( ...children ) => {
		overlay.replaceChildren( ...children );
		overlay.hidden = false;
	};

	function updateHud() {
		const [ name, hint ] = phaseText( state.phase );
		const isOver = state.phase === PHASE.OVER;
		phaseName.textContent = isOver
			? name
			: sprintf(
					/* translators: 1: phase name, 2: round number, 3: number of rounds. */
					__( '%1$s – round %2$d of %3$d', 'siege-duel' ),
					name,
					state.round,
					state.config.roundLimit
				);
		phaseHint.textContent = hint;
		timer.textContent = isOver
			? ''
			: Math.ceil( state.stepsLeft / STEPS_PER_SECOND );
		state.players.forEach( ( player, i ) => {
			const cannons = state.cannons.filter( ( c ) => c.player === i );
			const active = cannons.filter( ( c ) => c.active ).length;
			const parts = [
				sprintf(
					/* translators: %d: number of castles. */
					_n(
						'%d castle',
						'%d castles',
						player.sealed.length,
						'siege-duel'
					),
					player.sealed.length
				),
				sprintf(
					/* translators: 1: active cannons, 2: all cannons. */
					__( '%1$d of %2$d cannons active', 'siege-duel' ),
					active,
					cannons.length
				),
			];
			if ( player.allowance ) {
				parts.push(
					sprintf(
						/* translators: %d: number of cannons. */
						__( '%d to place', 'siege-duel' ),
						player.allowance
					)
				);
			}
			const text = parts.join( ' · ' );
			if ( panels[ i ].info.textContent !== text ) {
				panels[ i ].info.textContent = text;
			}
			updatePreview( panels[ i ].preview, player.nextPiece );
		} );
	}

	function updatePreview( node, piece ) {
		const key = String( piece );
		if ( node.dataset.piece === key ) {
			return;
		}
		node.dataset.piece = key;
		node.replaceChildren(
			...( piece === null ? [] : PIECES[ piece ] ).map( ( [ x, y ] ) => {
				const cell = el( 'i' );
				cell.style.gridArea = `${ y + 1 } / ${ x + 2 }`;
				return cell;
			} )
		);
	}

	function announce( newEvents ) {
		newEvents
			.filter( ( { type } ) => type === 'phaseChanged' )
			.forEach( ( { phase } ) => {
				live.textContent =
					phase === PHASE.OVER
						? outcomeText()
						: phaseText( phase ).join( '. ' );
			} );
	}

	function outcomeText() {
		const { winner } = state.outcome;
		return winner === null
			? __( 'The match is a draw.', 'siege-duel' )
			: sprintf(
					/* translators: %s: player label. */
					__( '%s wins the match.', 'siege-duel' ),
					playerLabel( winner )
				);
	}

	const stepper = createStepper( {
		onStep() {
			if ( ! isRunning() ) {
				return;
			}
			const result = step( state, keyboard.takeCommands() );
			state = result.state;
			events.push( ...result.events );
			announce( result.events );
			if ( state.phase === PHASE.OVER ) {
				showResult();
			}
		},
		onStall: () => pause(),
	} );

	function draw( now ) {
		stepper.advance( now );
		if ( ! isPaused ) {
			updateHud();
			renderer.render( state, events );
			events = [];
			frame = window.requestAnimationFrame( draw );
		}
	}

	function run() {
		window.cancelAnimationFrame( frame );
		isPaused = false;
		overlay.hidden = true;
		board.hidden = false;
		keyboard.reset();
		stepper.reset();
		stage.focus();
		frame = window.requestAnimationFrame( draw );
	}

	function pause() {
		if ( ! isRunning() ) {
			return;
		}
		isPaused = true;
		// Hidden, so that a pause cannot be used for planning (rule 11.4).
		board.hidden = true;
		live.textContent = __( 'Paused', 'siege-duel' );
		const button = el(
			'button',
			{ type: 'button', onclick: run },
			__( 'Resume', 'siege-duel' )
		);
		showOverlay( el( 'h2', {}, __( 'Paused', 'siege-duel' ) ), button );
	}

	function start( layoutId ) {
		const [ seed ] = window.crypto.getRandomValues( new Uint32Array( 1 ) );
		state = createMatch( { seed, layoutId } );
		live.textContent = phaseText( state.phase ).join( '. ' );
		run();
	}

	function showStart() {
		const select = el(
			'select',
			{},
			el( 'option', { value: '' }, __( 'Random', 'siege-duel' ) ),
			...LAYOUTS.map( ( { id } ) => el( 'option', { value: id }, id ) )
		);
		showOverlay(
			el( 'h2', {}, __( 'Siege Duel', 'siege-duel' ) ),
			el(
				'p',
				{},
				__(
					'Keep at least one castle inside a closed ring of walls. Corners do not count as closed.',
					'siege-duel'
				)
			),
			el( 'label', {}, __( 'Map', 'siege-duel' ), ' ', select ),
			el(
				'button',
				{ type: 'button', onclick: () => start( select.value ) },
				__( 'Start match', 'siege-duel' )
			)
		);
	}

	function showResult() {
		// Keys pressed in the last moments must not operate the form.
		stage.focus();
		const summary = el(
			'ul',
			{},
			...state.players.map( ( player, i ) =>
				el(
					'li',
					{},
					sprintf(
						/* translators: 1: player label, 2: castles, 3: walls destroyed, 4: territory size. */
						__(
							'%1$s: castles %2$d, rival walls destroyed %3$d, territory %4$d',
							'siege-duel'
						),
						playerLabel( i ),
						player.sealed.length,
						player.wallsDestroyed,
						player.territorySize
					)
				)
			)
		);
		showOverlay(
			el( 'h2', {}, outcomeText() ),
			summary,
			...( scoreClient ? [ createScoreForm() ] : [] ),
			el(
				'button',
				{ type: 'button', onclick: showStart },
				__( 'New match', 'siege-duel' )
			)
		);
	}

	function createScoreForm() {
		const finished = state;
		const matchId = window.crypto.randomUUID();
		const inputs = [ 0, 1 ].map( () =>
			el( 'input', { type: 'text', maxLength: 30, autocomplete: 'off' } )
		);
		const button = el(
			'button',
			{ type: 'submit' },
			__( 'Send result', 'siege-duel' )
		);
		const status = el( 'p', { attributes: { role: 'status' } } );
		const data = el( 'pre', { hidden: true, tabIndex: 0 } );
		const form = el(
			'form',
			{ className: 'siege-duel__form' },
			el(
				'p',
				{},
				__(
					'You can send this result to the leaderboard. Your names and the match result would be published.',
					'siege-duel'
				)
			),
			...inputs.map( ( input, i ) =>
				el( 'label', {}, playerLabel( i ), ' ', input )
			),
			button,
			status,
			data
		);
		form.addEventListener( 'submit', async ( event ) => {
			event.preventDefault();
			button.disabled = true;
			const result = createResult( finished, {
				matchId,
				names: inputs.map( ( input ) => input.value ),
			} );
			const response = await scoreClient.submit( result );
			status.textContent = statusText( response.status );
			data.hidden = response.status !== 'not-connected';
			data.textContent = JSON.stringify( result, null, 2 );
			button.disabled = [ 'pending', 'approved' ].includes(
				response.status
			);
		} );
		return form;
	}

	const onKeyDown = ( event ) => {
		if ( event.ctrlKey || event.metaKey || event.altKey ) {
			return;
		}
		if ( event.code === 'Escape' ) {
			pause();
		} else if ( isRunning() && keyboard.keyDown( event ) ) {
			// Arrow keys and Space would scroll the page.
			event.preventDefault();
		}
	};
	const onKeyUp = ( event ) => keyboard.keyUp( event );
	const onResumeKey = ( event ) => {
		if ( event.code === 'Escape' && isPaused ) {
			event.stopPropagation();
			run();
		}
	};
	stage.addEventListener( 'keydown', onKeyDown );
	stage.addEventListener( 'keyup', onKeyUp );
	stage.addEventListener( 'blur', pause );
	game.addEventListener( 'keydown', onResumeKey, true );
	window.addEventListener( 'blur', pause );

	root.replaceChildren( game );
	renderer.mount( board, theme );
	const observer = new window.ResizeObserver( () => {
		renderer.resize( stage.clientWidth, stage.clientHeight );
	} );
	observer.observe( stage );
	showStart();

	return {
		destroy() {
			window.cancelAnimationFrame( frame );
			window.removeEventListener( 'blur', pause );
			observer.disconnect();
			renderer.destroy();
			game.remove();
		},
	};
}
