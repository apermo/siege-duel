import { STEPS_PER_SECOND } from '../simulation/config';

const STEP_TIME = 1000 / STEPS_PER_SECOND;
const STALL_TIME = 500;

/**
 * Turns irregular frame times into a fixed number of simulation steps.
 *
 * @param {Object}     options         Options.
 * @param {() => void} options.onStep  Runs one simulation step.
 * @param {() => void} options.onStall Runs after a gap too long to catch up.
 * @return {{advance: (now: number) => void, reset: () => void}} Stepper.
 */
export function createStepper( { onStep, onStall } ) {
	let last = null;
	let pending = 0;

	return {
		advance( now ) {
			const elapsed = last === null ? 0 : now - last;
			last = now;
			if ( elapsed > STALL_TIME ) {
				pending = 0;
				onStall();
				return;
			}
			pending += elapsed;
			while ( pending >= STEP_TIME ) {
				pending -= STEP_TIME;
				onStep();
			}
		},
		reset() {
			last = null;
			pending = 0;
		},
	};
}
