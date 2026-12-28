import { describe, expect, it } from 'vitest';
import { createKeyboard } from './keyboard';

const press = ( keyboard, code, repeat = false ) =>
	keyboard.keyDown( { code, repeat } );

describe( 'keyboard', () => {
	it( 'reports held keys of both players at the same time', () => {
		const keyboard = createKeyboard();
		press( keyboard, 'KeyD' );
		press( keyboard, 'KeyS' );
		press( keyboard, 'ArrowLeft' );
		const [ one, two ] = keyboard.takeCommands();
		expect( one ).toMatchObject( { dx: 1, dy: 1 } );
		expect( two ).toMatchObject( { dx: -1, dy: 0 } );
		keyboard.keyUp( { code: 'KeyD' } );
		expect( keyboard.takeCommands()[ 0 ] ).toMatchObject( {
			dx: 0,
			dy: 1,
		} );
	} );

	it( 'reports confirm and rotate once per press', () => {
		const keyboard = createKeyboard();
		press( keyboard, 'Space' );
		press( keyboard, 'Comma' );
		keyboard.keyUp( { code: 'Space' } );
		const [ one, two ] = keyboard.takeCommands();
		expect( one.confirm ).toBe( true );
		expect( two.rotate ).toBe( -1 );
		press( keyboard, 'Space', true );
		const next = keyboard.takeCommands();
		expect( next[ 0 ].confirm ).toBe( false );
		expect( next[ 1 ].rotate ).toBe( 0 );
	} );

	it( 'keeps a direction that was tapped between two steps', () => {
		const keyboard = createKeyboard();
		press( keyboard, 'KeyW' );
		keyboard.keyUp( { code: 'KeyW' } );
		expect( keyboard.takeCommands()[ 0 ].dy ).toBe( -1 );
		expect( keyboard.takeCommands()[ 0 ].dy ).toBe( 0 );
	} );

	it( 'claims only mapped keys and forgets everything on reset', () => {
		const keyboard = createKeyboard();
		expect( press( keyboard, 'Tab' ) ).toBe( false );
		expect( press( keyboard, 'Enter' ) ).toBe( true );
		press( keyboard, 'KeyA' );
		keyboard.reset();
		expect( keyboard.takeCommands() ).toEqual( [
			{ dx: 0, dy: 0, confirm: false, rotate: 0 },
			{ dx: 0, dy: 0, confirm: false, rotate: 0 },
		] );
	} );
} );
