// Entry point of the published site. It only knows the real Google sign-in:
// the test sign-in lives in dev/ and is never published.
import { createSite } from './site.js';
import * as google from './google.js';

export default createSite(google);
