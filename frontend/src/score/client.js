const TIMEOUT = 10000;

/**
 * Creates the client for the score API. Without an endpoint it sends nothing,
 * so the game stays playable without a server.
 *
 * @param {Object}       options          Options.
 * @param {string}       options.endpoint URL of the scores collection.
 * @param {typeof fetch} options.request  Replacement for `fetch`, for tests.
 * @return {{submit: (result: Object) => Promise<{status: string}>}} Client.
 */
export function createScoreClient( {
	endpoint = '',
	request = ( ...args ) => window.fetch( ...args ),
} = {} ) {
	return {
		async submit( result ) {
			if ( ! endpoint ) {
				return { status: 'not-connected' };
			}
			try {
				const response = await request( endpoint, {
					method: 'POST',
					credentials: 'omit',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify( result ),
					signal: AbortSignal.timeout( TIMEOUT ),
				} );
				if ( ! response.ok ) {
					return { status: 'failed' };
				}
				const { status } = await response.json();
				return { status };
			} catch {
				return { status: 'failed' };
			}
		},
	};
}
