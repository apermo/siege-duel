import { createCanvasRenderer } from '../renderer/canvas-renderer';
import { createScoreClient } from '../score/client';
import { mountGame } from '../shell/game';

const root = document.querySelector( '[data-siege-duel]' );

mountGame( root, {
	createRenderer: createCanvasRenderer,
	// Set `data-score-endpoint` once a server exists. Empty means nothing is sent.
	scoreClient: createScoreClient( { endpoint: root.dataset.scoreEndpoint } ),
} );
