"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, LoaderCircle, Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function TeamLogoUploader({ teamId, imageUrl, locale }: { teamId: string; imageUrl?: string; locale: string }) {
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
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("unauthorized");
      const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      const storagePath = `${user.id}/teams/${teamId}/logo/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("copa-media").upload(storagePath, file, { contentType: file.type, cacheControl: "3600", upsert: false });
      if (uploadError) throw uploadError;
      const { data: asset, error: assetError } = await supabase.from("copa_media_assets").insert({
        user_id: user.id, storage_path: storagePath, mime_type: file.type, byte_size: file.size,
      }).select("id").single();
      if (assetError || !asset) {
        await supabase.storage.from("copa-media").remove([storagePath]);
        throw assetError ?? new Error("asset_failed");
      }
      const { error: updateError } = await supabase.from("copa_teams").update({ logo_asset_id: asset.id, updated_at: new Date().toISOString() }).eq("id", teamId).eq("owner_user_id", user.id);
      if (updateError) {
        await supabase.from("copa_media_assets").delete().eq("id", asset.id);
        await supabase.storage.from("copa-media").remove([storagePath]);
        throw updateError;
      }
      router.refresh();
    } catch {
      setError(spanish ? "No se pudo guardar el escudo." : "Could not save the team logo.");
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  return <div className="team-logo-uploader">
    {imageUrl ? <img src={imageUrl} alt="" /> : <span className="team-logo-placeholder"><Shield size={24} /></span>}
    <label className={busy ? "player-photo-upload is-busy" : "player-photo-upload"}>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={busy} aria-label={spanish ? "Subir escudo del equipo" : "Upload team logo"} />
      {busy ? <LoaderCircle size={13} /> : <ImagePlus size={13} />}
      <span>{busy ? spanish ? "Subiendo" : "Uploading" : imageUrl ? spanish ? "Cambiar escudo" : "Change logo" : spanish ? "Agregar escudo" : "Add logo"}</span>
    </label>
    {error && <small role="alert">{error}</small>}
  </div>;
}
