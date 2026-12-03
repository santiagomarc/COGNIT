/**
 * True when the database has no function with the signature that was called:
 * the code is ahead of the migrations. PostgREST says PGRST202, Postgres 42883.
 */
export function isMissingFunction(error: { code?: string } | null | undefined): boolean {
  return error?.code === 'PGRST202' || error?.code === '42883';
}
