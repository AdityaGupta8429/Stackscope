import frontend from './frontend.js';
import libraries from './libraries.js';
import css from './css.js';
import cms from './cms.js';
import analytics from './analytics.js';
import infrastructure from './infrastructure.js';
import server from './server.js';

/** Add a technology by adding a rule to one of these modules (or a new module listed here). */
export const rules = [...frontend, ...libraries, ...css, ...cms, ...analytics, ...infrastructure, ...server];
