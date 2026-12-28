const path = require( 'path' );
const { pathToFileURL } = require( 'url' );
const { test, expect } = require( '@playwright/test' );
const { expectNoA11yViolations } = require( '../../e2e/helpers/a11y' );

const PAGE = pathToFileURL( path.join( __dirname, '../index.html' ) ).href;

test.beforeEach( async ( { page } ) => {
	page.errors = [];
	page.on( 'pageerror', ( error ) => page.errors.push( error.message ) );
	await page.clock.install();
	await page.goto( PAGE );
} );

test.afterEach( ( { page } ) => {
	expect( page.errors ).toEqual( [] );
} );

const hold = async ( page, key, time ) => {
	await page.keyboard.down( key );
	await page.clock.runFor( time );
	await page.keyboard.up( key );
};

async function startMatch( page ) {
	await page.getByLabel( 'Map' ).selectOption( 'bend' );
	await page.getByRole( 'button', { name: 'Start match' } ).click();
	await page.clock.runFor( 100 );
}

test( 'plays a match and prepares the result for sending', async ( {
	page,
} ) => {
	const requests = [];
	page.on( 'request', ( request ) => requests.push( request.url() ) );
	const status = page.locator( '.siege-duel__status' );

	await startMatch( page );
	await expect( status ).toContainText( 'Claim' );
	await page.keyboard.press( 'Space' );
	await page.keyboard.press( 'Enter' );
	await page.clock.runFor( 100 );
	await expect( status ).toContainText( 'Arm' );

	await page.keyboard.press( 'Space' );
	await page.keyboard.press( 'Enter' );
	await page.clock.runFor( 8000 );
	await expect( status ).toContainText( 'Bombard' );

	// Player 1 opens their own ring and therefore loses the round.
	await hold( page, 'KeyA', 250 );
	await page.keyboard.press( 'Space' );
	await page.clock.runFor( 2000 );
	await page.screenshot( { path: test.info().outputPath( 'bombard.png' ) } );
	await page.clock.runFor( 10500 );
	await expect( status ).toContainText( 'Rebuild' );
	await page.screenshot( { path: test.info().outputPath( 'rebuild.png' ) } );
	await page.clock.runFor( 20500 );

	await expect(
		page.getByRole( 'heading', { name: 'Player 2 wins the match.' } )
	).toBeVisible();
	await page.getByLabel( 'Player 1' ).fill( 'Ada' );
	await page.getByRole( 'button', { name: 'Send result' } ).click();
	await expect( page.getByRole( 'status' ) ).toContainText(
		'No server is connected'
	);
	const result = JSON.parse( await page.locator( 'pre' ).textContent() );
	expect( result ).toMatchObject( {
		outcome: 'player_2',
		end_reason: 'elimination',
		rounds: 1,
		layout: 'bend',
	} );
	expect( result.players[ 0 ].name ).toBe( 'Ada' );
	expect( requests ).toEqual( [] );
	await page.screenshot( { path: test.info().outputPath( 'result.png' ) } );
	await expectNoA11yViolations( page );
} );

test( 'pauses with a hidden board and resumes', async ( { page } ) => {
	await expectNoA11yViolations( page );
	await startMatch( page );
	await page.keyboard.press( 'Escape' );
	await expect( page.locator( 'canvas' ) ).toBeHidden();
	const timer = page.locator( '.siege-duel__timer' );
	const before = await timer.textContent();
	await page.clock.runFor( 3000 );
	await expect( timer ).toHaveText( before );
	await page.getByRole( 'button', { name: 'Resume' } ).click();
	await expect( page.locator( 'canvas' ) ).toBeVisible();
} );

test( 'pauses when the board loses keyboard focus', async ( { page } ) => {
	await startMatch( page );
	await page.keyboard.press( 'Tab' );
	await expect(
		page.getByRole( 'heading', { name: 'Paused' } )
	).toBeVisible();
} );
