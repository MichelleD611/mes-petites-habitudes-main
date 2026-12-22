export function isAuthorizedVercelCron(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  return secret !== undefined && secret.length > 0 && authorization === `Bearer ${secret}`;
}
