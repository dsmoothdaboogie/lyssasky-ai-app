/**
 * Region for every Cloud Function. Must match the Firestore database location
 * (northamerica-northeast1 / Montreal): Firestore-triggered functions have to
 * run in the database's region, and the web client must call callables there.
 */
export const FUNCTIONS_REGION = 'northamerica-northeast1';
