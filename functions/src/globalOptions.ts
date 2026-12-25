import { setGlobalOptions } from 'firebase-functions/v2';
import { FUNCTIONS_REGION } from '../../src/config/region';

// Imported first by index.ts so it applies before any function is defined.
// maxInstances caps runaway scaling (and Gemini spend) from abuse or a bug.
setGlobalOptions({ region: FUNCTIONS_REGION, maxInstances: 10 });
