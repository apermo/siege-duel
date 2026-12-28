/**
 * Default theme. Everything the renderer draws takes its look from here, so a
 * skin is another object of this shape. Players must differ in `pattern` and
 * `marker` as well as in colour.
 */
export const DEFAULT_THEME = {
	ground: '#4f7d3f',
	groundAlternate: '#4a763b',
	water: '#1f4e79',
	waterLine: '#3b7cb0',
	castle: '#e8e2d0',
	castleDetail: '#3a352b',
	cannon: '#1c1c1c',
	cannonIdle: '#8a8a8a',
	shell: '#111111',
	shellShadow: 'rgba( 0, 0, 0, 0.35 )',
	impact: '#ffe08a',
	valid: '#ffffff',
	invalid: '#ff5a4f',
	players: [
		{
			wall: '#b9d2ff',
			wallDetail: '#1d4fa8',
			territory: '#1d4fa8',
			territoryDetail: '#3f74d1',
			cursor: '#cfe0ff',
			pattern: 'stripes',
			marker: 'cross',
		},
		{
			wall: '#ffd9a8',
			wallDetail: '#a34a00',
			territory: '#8f3f00',
			territoryDetail: '#c96a1b',
			cursor: '#ffe3c2',
			pattern: 'dots',
			marker: 'diamond',
		},
	],
};
