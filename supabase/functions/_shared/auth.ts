export async function resolveVerifiedUserId(
  authorizationHeader: string | null,
  verifyToken: (token: string) => Promise<string | null>,
): Promise<string | null> {
  const match = authorizationHeader?.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) return null;

  try {
    const userId = await verifyToken(match[1]);
    return typeof userId === "string" && userId.length > 0 ? userId : null;
  } catch {
    return null;
  }
}