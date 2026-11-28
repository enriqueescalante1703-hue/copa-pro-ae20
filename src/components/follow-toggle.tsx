"use client";

import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import {
  readLocalFollows,
  saveLocalFollows,
  type LocalFollow,
} from "@/lib/follows/local";

type FollowToggleProps = {
  tournament: Omit<LocalFollow, "followedAt">;
  labels: { follow: string; following: string; unavailable: string };
};

export function FollowToggle({ tournament, labels }: FollowToggleProps) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    const sync = () => {
      const result = readLocalFollows();
      setIsFollowing(result.value.some((item) => item.tournamentId === tournament.tournamentId));
      setStorageAvailable(result.persisted);
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [tournament.tournamentId]);

  function toggleFollow() {
    const current = readLocalFollows();
    const next = current.value.filter((item) => item.tournamentId !== tournament.tournamentId);
    const following = !current.value.some((item) => item.tournamentId === tournament.tournamentId);

    if (following) next.unshift({ ...tournament, followedAt: new Date().toISOString() });
    const persisted = saveLocalFollows(next);
    setStorageAvailable(persisted);
    if (persisted) setIsFollowing(following);
  }

  return (
    <span className="follow-control">
      <button
        className={`follow-button${isFollowing ? " is-following" : ""}`}
        type="button"
        onClick={toggleFollow}
        aria-pressed={isFollowing}
        aria-label={isFollowing ? labels.following : labels.follow}
      >
        {isFollowing ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
        <span>{isFollowing ? labels.following : labels.follow}</span>
      </button>
      {!storageAvailable && <span className="follow-error" role="status">{labels.unavailable}</span>}
    </span>
  );
}
