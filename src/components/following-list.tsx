"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BookmarkX, RotateCw } from "lucide-react";
import {
  FOLLOW_STORAGE_KEY,
  readLocalFollows,
  saveLocalFollows,
  type LocalFollow,
} from "@/lib/follows/local";

type FollowingListProps = {
  locale: string;
  copy: {
    title: string;
    description: string;
    emptyTitle: string;
    emptyDetail: string;
    openTournament: string;
    remove: string;
    storageError: string;
    retry: string;
  };
};

export function FollowingList({ locale, copy }: FollowingListProps) {
  const [follows, setFollows] = useState<LocalFollow[]>([]);
  const [storageAvailable, setStorageAvailable] = useState(true);

  const refresh = useCallback(() => {
    const result = readLocalFollows();
    setFollows(result.value);
    setStorageAvailable(result.persisted);
  }, []);

  useEffect(() => {
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === FOLLOW_STORAGE_KEY) refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);

  function remove(tournamentId: string) {
    const next = follows.filter((item) => item.tournamentId !== tournamentId);
    const persisted = saveLocalFollows(next);
    setStorageAvailable(persisted);
    if (persisted) setFollows(next);
  }

  return (
    <main className="following-page">
      <header className="following-heading">
        <p className="section-kicker">{locale === "es" ? "GUARDADOS EN ESTE DISPOSITIVO" : "SAVED ON THIS DEVICE"}</p>
        <h1>{copy.title}</h1>
        <p>{copy.description}</p>
      </header>

      {!storageAvailable && (
        <div className="follow-storage-alert" role="status">
          <span>{copy.storageError}</span>
          <button type="button" onClick={refresh}><RotateCw size={15} />{copy.retry}</button>
        </div>
      )}

      {follows.length === 0 ? (
        <section className="following-empty">
          <BookmarkX size={23} />
          <h2>{copy.emptyTitle}</h2>
          <p>{copy.emptyDetail}</p>
          <Link className="button-dark" href={`/${locale}/portal`}>
            {locale === "es" ? "Explorar torneos" : "Browse tournaments"}
          </Link>
        </section>
      ) : (
        <ul className="following-items">
          {follows.map((follow) => (
            <li key={follow.tournamentId} className="following-item">
              <div className="following-item-copy">
                <span className="following-sport">{follow.sport}</span>
                <h2>{follow.name}</h2>
              </div>
              <div className="following-item-actions">
                <Link href={follow.href}>{copy.openTournament}</Link>
                <button type="button" onClick={() => remove(follow.tournamentId)}>
                  <BookmarkX size={16} /><span>{copy.remove}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
