const { defineConfig } = require( '@playwright/test' );

// Runs against the built standalone page. Needs no WordPress and no server.
module.exports = defineConfig( {
	testDir: './e2e',
	outputDir: '../test-results/frontend',
	fullyParallel: true,
	use: {
		screenshot: 'only-on-failure',
		viewport: { width: 1280, height: 860 },
	},
} );
