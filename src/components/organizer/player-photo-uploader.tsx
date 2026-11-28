"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function PlayerPhotoUploader({ teamId, playerId, imageUrl, locale }: {
  teamId: string; playerId: string; imageUrl?: string; locale: string;
}) {
  const spanish = locale === "es";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError(spanish ? "Usa JPG, PNG o WebP de hasta 5 MB." : "Use a JPG, PNG or WebP image up to 5 MB.");
      input.value = "";
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError(spanish ? "Inicia sesión de nuevo para subir la foto." : "Sign in again to upload this photo.");
      setBusy(false);
      input.value = "";
      return;
    }
    const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    const storagePath = `${user.id}/teams/${teamId}/players/${playerId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("copa-media").upload(storagePath, file, { contentType: file.type, cacheControl: "3600", upsert: false });
    if (uploadError) {
      setError(spanish ? "No se pudo subir la foto." : "Could not upload the photo.");
      setBusy(false);
      return;
    }
    const { data: asset, error: assetError } = await supabase.from("copa_media_assets").insert({
      user_id: user.id, storage_path: storagePath, mime_type: file.type, byte_size: file.size,
    }).select("id").single();
    if (assetError || !asset) {
      await supabase.storage.from("copa-media").remove([storagePath]);
      setError(spanish ? "No se pudo guardar la foto." : "Could not save the photo.");
      setBusy(false);
      return;
    }
    const { error: linkError } = await supabase.from("copa_team_players").update({ photo_asset_id: asset.id, updated_at: new Date().toISOString() }).eq("id", playerId).eq("team_id", teamId);
    if (linkError) {
      await supabase.from("copa_media_assets").delete().eq("id", asset.id);
      await supabase.storage.from("copa-media").remove([storagePath]);
      setError(spanish ? "No se pudo asociar la foto al jugador." : "Could not attach the photo to this player.");
    } else {
      router.refresh();
    }
    setBusy(false);
    input.value = "";
  }

  return <span className="player-photo-control">
    {imageUrl ? <img src={imageUrl} alt="" /> : <span className="player-photo-placeholder">{busy ? <LoaderCircle size={17} /> : <ImagePlus size={17} />}</span>}
    <label className={busy ? "player-photo-upload is-busy" : "player-photo-upload"}>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={busy} aria-label={spanish ? "Subir foto del jugador" : "Upload player photo"} />
      {busy ? spanish ? "Subiendo…" : "Uploading…" : imageUrl ? spanish ? "Cambiar foto" : "Change photo" : spanish ? "Agregar foto" : "Add photo"}
    </label>
    {error && <small role="alert">{error}</small>}
  </span>;
}
