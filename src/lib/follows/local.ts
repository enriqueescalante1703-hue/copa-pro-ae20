export const FOLLOW_STORAGE_KEY = "copa-pro:follows:v1";

export type LocalFollow = {
  tournamentId: string;
  name: string;
  sport: string;
  href: string;
  followedAt: string;
};

export type FollowStorageResult<T> = {
  value: T;
  persisted: boolean;
};

function canUseStorage() {
  if (typeof window === "undefined") return false;
  try {
    return typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

export function readLocalFollows(): FollowStorageResult<LocalFollow[]> {
  if (!canUseStorage()) return { value: [], persisted: false };

  try {
    const stored = window.localStorage.getItem(FOLLOW_STORAGE_KEY);
    if (!stored) return { value: [], persisted: true };

    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return { value: [], persisted: true };

    const follows = parsed.filter(isLocalFollow);
    const uniqueById = new Map(follows.map((follow) => [follow.tournamentId, follow]));
    return { value: [...uniqueById.values()], persisted: true };
  } catch {
    return { value: [], persisted: false };
  }
}

export function saveLocalFollows(follows: LocalFollow[]): boolean {
  if (!canUseStorage()) return false;
  try {
    const uniqueById = new Map(follows.map((follow) => [follow.tournamentId, follow]));
    window.localStorage.setItem(FOLLOW_STORAGE_KEY, JSON.stringify([...uniqueById.values()]));
    return true;
  } catch {
    return false;
  }
}

export function isLocalFollow(value: unknown): value is LocalFollow {
  if (!value || typeof value !== "object") return false;
  const follow = value as Partial<LocalFollow>;
  return typeof follow.tournamentId === "string"
    && typeof follow.name === "string"
    && typeof follow.sport === "string"
    && typeof follow.href === "string"
    && typeof follow.followedAt === "string";
}
