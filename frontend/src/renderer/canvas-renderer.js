import { CANNON_SIZE, CASTLE_SIZE, RING_GAP } from '../simulation/config';
import { TILE } from '../simulation/grid';
import { PHASE, canPlaceCannon, canPlacePiece } from '../simulation/match';

const IMPACT_TIME = 300;

/**
 * Creates the Canvas 2D renderer. It only draws and never decides an outcome.
 *
 * @return {Object} `mount`, `render`, `resize` and `destroy`.
 */
export function createCanvasRenderer() {
	let canvas;
	let context;
	let theme;
	let size = { width: 0, height: 0 };
	let impacts = [];
	const motion = window.matchMedia( '(prefers-reduced-motion: reduce)' );

	const rect = ( color, x, y, width, height ) => {
		context.fillStyle = color;
		context.fillRect( x, y, width, height );
	};

	const outline = ( color, x, y, width, height, line = 0.12 ) => {
		context.strokeStyle = color;
		context.lineWidth = line;
		context.strokeRect( x, y, width, height );
	};

	const circle = ( color, x, y, radius ) => {
		context.fillStyle = color;
		context.beginPath();
		context.arc( x, y, radius, 0, Math.PI * 2 );
		context.fill();
	};

	const line = ( color, points, width = 0.12 ) => {
		context.strokeStyle = color;
		context.lineWidth = width;
		context.beginPath();
		points.forEach( ( [ x, y ], i ) =>
			i ? context.lineTo( x, y ) : context.moveTo( x, y )
		);
		context.stroke();
	};

	function drawTerritory( player, x, y ) {
		const look = theme.players[ player ];
		rect( look.territory, x, y, 1, 1 );
		if ( look.pattern === 'stripes' ) {
			line( look.territoryDetail, [
				[ x, y + 1 ],
				[ x + 1, y ],
			] );
		} else {
			circle( look.territoryDetail, x + 0.5, y + 0.5, 0.14 );
		}
	}

	function drawWall( player, x, y ) {
		const look = theme.players[ player ];
		rect( look.wallDetail, x, y, 1, 1 );
		rect( look.wall, x + 0.08, y + 0.08, 0.84, 0.84 );
		if ( look.pattern === 'stripes' ) {
			line( look.wallDetail, [
				[ x + 0.1, y + 0.5 ],
				[ x + 0.9, y + 0.5 ],
			] );
		} else {
			circle( look.wallDetail, x + 0.5, y + 0.5, 0.18 );
		}
	}

	function drawTiles( state ) {
		const { columns, tiles, sides, territory } = state;
		tiles.forEach( ( tile, index ) => {
			const x = index % columns;
			const y = Math.floor( index / columns );
			if ( tile === TILE.WATER ) {
				rect( theme.water, x, y, 1, 1 );
				if ( ( x + y * 2 ) % 5 === 0 ) {
					rect( theme.waterLine, x + 0.2, y + 0.45, 0.6, 0.1 );
				}
			} else if ( tile === TILE.WALL ) {
				drawWall( sides[ index ], x, y );
			} else if ( territory[ index ] !== -1 ) {
				drawTerritory( territory[ index ], x, y );
			} else {
				rect(
					( x + y ) % 2 ? theme.ground : theme.groundAlternate,
					x,
					y,
					1,
					1
				);
			}
		} );
	}

	function drawCastle( { x, y } ) {
		rect( theme.castleDetail, x + 0.1, y + 0.1, 1.8, 1.8 );
		rect( theme.castle, x + 0.2, y + 0.5, 1.6, 1.3 );
		[ 0.2, 0.8, 1.4 ].forEach( ( dx ) =>
			rect( theme.castle, x + dx, y + 0.2, 0.4, 0.4 )
		);
		rect( theme.castleDetail, x + 0.8, y + 1.15, 0.4, 0.65 );
	}

	function drawCannon( cannon ) {
		const { x, y, player, active, hits } = cannon;
		const center = [ x + 1, y + 1 ];
		const color = active ? theme.cannon : theme.cannonIdle;
		circle( theme.players[ player ].wall, ...center, 0.9 );
		circle( color, ...center, 0.65 );
		const direction = player === 0 ? 1 : -1;
		rect( color, x + 1, y + 0.75, 0.95 * direction, 0.5 );
		if ( hits ) {
			line( theme.invalid, [
				[ x + 0.5, y + 0.4 ],
				[ x + 1.1, y + 0.9 ],
				[ x + 0.8, y + 1.2 ],
				[ x + 1.5, y + 1.7 ],
			] );
		}
		if ( ! active ) {
			line(
				theme.castleDetail,
				[
					[ x + 0.3, y + 1.7 ],
					[ x + 1.7, y + 0.3 ],
				],
				0.2
			);
		}
	}

	function drawCrosshair( player, { x, y } ) {
		const { marker, cursor, territory } = theme.players[ player ];
		const draw = ( color, width ) => {
			if ( marker === 'cross' ) {
				[
					[ -1.1, 0, -0.35, 0 ],
					[ 0.35, 0, 1.1, 0 ],
					[ 0, -1.1, 0, -0.35 ],
					[ 0, 0.35, 0, 1.1 ],
				].forEach( ( [ x1, y1, x2, y2 ] ) =>
					line(
						color,
						[
							[ x + x1, y + y1 ],
							[ x + x2, y + y2 ],
						],
						width
					)
				);
			} else {
				line(
					color,
					[
						[ x, y - 1 ],
						[ x + 1, y ],
						[ x, y + 1 ],
						[ x - 1, y ],
						[ x, y - 1 ],
						[ x + 1, y ],
					],
					width
				);
			}
		};
		draw( territory, 0.4 );
		draw( cursor, 0.2 );
		// The tile that would be hit.
		outline( cursor, Math.floor( x ), Math.floor( y ), 1, 1, 0.08 );
	}

	function drawCursors( state ) {
		state.players.forEach( ( player, i ) => {
			const look = theme.players[ i ];
			const { cursor } = player;
			if ( state.phase === PHASE.CLAIM && ! player.hasClaimed ) {
				const castle = state.castles[ i ][ player.selection ];
				const length = CASTLE_SIZE + RING_GAP * 2 + 2;
				outline(
					look.cursor,
					castle.x - RING_GAP - 0.5,
					castle.y - RING_GAP - 0.5,
					length - 1,
					length - 1,
					0.3
				);
			}
			if ( state.phase === PHASE.ARM && player.allowance ) {
				const color = canPlaceCannon( state, i, cursor )
					? theme.valid
					: theme.invalid;
				outline(
					look.territory,
					cursor.x,
					cursor.y,
					CANNON_SIZE,
					CANNON_SIZE,
					0.4
				);
				outline(
					color,
					cursor.x,
					cursor.y,
					CANNON_SIZE,
					CANNON_SIZE,
					0.2
				);
				drawBlocked( color, cursor.x + 1, cursor.y + 1 );
			}
			if ( state.phase === PHASE.BOMBARD ) {
				drawCrosshair( i, player.crosshair );
			}
			if ( state.phase === PHASE.REBUILD ) {
				const color = canPlacePiece( state, i )
					? theme.valid
					: theme.invalid;
				player.cells.forEach( ( [ dx, dy ] ) => {
					const x = cursor.x + dx;
					const y = cursor.y + dy;
					context.globalAlpha = 0.75;
					drawWall( i, x, y );
					context.globalAlpha = 1;
					outline( color, x + 0.06, y + 0.06, 0.88, 0.88 );
					drawBlocked( color, x + 0.5, y + 0.5 );
				} );
			}
		} );
	}

	// Marks an illegal position with a cross, so colour is not the only cue.
	function drawBlocked( color, x, y ) {
		if ( color !== theme.invalid ) {
			return;
		}
		line( color, [
			[ x - 0.3, y - 0.3 ],
			[ x + 0.3, y + 0.3 ],
		] );
		line( color, [
			[ x + 0.3, y - 0.3 ],
			[ x - 0.3, y + 0.3 ],
		] );
	}

	function drawShells( { shells } ) {
		shells.forEach( ( { from, target, steps, stepsLeft } ) => {
			const progress = 1 - stepsLeft / steps;
			const x = from.x + ( target.x + 0.5 - from.x ) * progress;
			const y = from.y + ( target.y + 0.5 - from.y ) * progress;
			const height = Math.sin( progress * Math.PI ) * 3;
			circle( theme.shellShadow, x, y, 0.3 );
			circle( theme.castle, x, y - height, 0.4 );
			circle( theme.shell, x, y - height, 0.32 );
		} );
	}

	function drawImpacts( events ) {
		const now = window.performance.now();
		events
			.filter( ( { type } ) => type === 'shotLanded' )
			.forEach( ( { x, y } ) => impacts.push( { x, y, start: now } ) );
		impacts = impacts.filter( ( { start } ) => now - start < IMPACT_TIME );
		impacts.forEach( ( { x, y, start } ) => {
			const progress = motion.matches ? 0 : ( now - start ) / IMPACT_TIME;
			context.globalAlpha = 1 - progress;
			context.strokeStyle = theme.impact;
			context.lineWidth = 0.2;
			context.beginPath();
			context.arc( x + 0.5, y + 0.5, 0.4 + progress, 0, Math.PI * 2 );
			context.stroke();
			context.globalAlpha = 1;
		} );
	}

	return {
		mount( container, newTheme ) {
			theme = newTheme;
			canvas = document.createElement( 'canvas' );
			canvas.setAttribute( 'aria-hidden', 'true' );
			context = canvas.getContext( '2d' );
			container.append( canvas );
		},

		render( state, events ) {
			const ratio = window.devicePixelRatio || 1;
			const scale = Math.min(
				size.width / state.columns,
				size.height / state.rows
			);
			const width = Math.floor( state.columns * scale );
			const height = Math.floor( state.rows * scale );
			if (
				canvas.width !== Math.round( width * ratio ) ||
				canvas.height !== Math.round( height * ratio )
			) {
				canvas.width = Math.round( width * ratio );
				canvas.height = Math.round( height * ratio );
				canvas.style.width = `${ width }px`;
				canvas.style.height = `${ height }px`;
			}
			context.setTransform( scale * ratio, 0, 0, scale * ratio, 0, 0 );
			drawTiles( state );
			state.castles.flat().forEach( drawCastle );
			state.cannons.forEach( drawCannon );
			drawCursors( state );
			drawShells( state );
			drawImpacts( events );
		},

		resize( width, height ) {
			size = { width, height };
		},

		destroy() {
			canvas.remove();
			impacts = [];
		},
	};
}
