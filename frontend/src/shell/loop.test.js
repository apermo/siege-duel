import { describe, expect, it, vi } from 'vitest';
import { createStepper } from './loop';

describe( 'fixed timestep', () => {
	it( 'runs the same number of steps at any frame rate', () => {
		[ 60, 144 ].forEach( ( rate ) => {
			const onStep = vi.fn();
			const stepper = createStepper( { onStep, onStall: vi.fn() } );
			for ( let frame = 0; frame <= rate; frame++ ) {
				stepper.advance( ( frame * 1000 ) / rate );
			}
			expect(
				Math.abs( onStep.mock.calls.length - 60 )
			).toBeLessThanOrEqual( 1 );
		} );
	} );

	it( 'reports a long stall instead of catching up', () => {
		const onStep = vi.fn();
		const onStall = vi.fn();
		const stepper = createStepper( { onStep, onStall } );
		stepper.advance( 0 );
		stepper.advance( 5000 );
		expect( onStall ).toHaveBeenCalledTimes( 1 );
		expect( onStep ).not.toHaveBeenCalled();
	} );
} );
