"use client";

import { useState } from "react";
import { Link2, RotateCw } from "lucide-react";

export function ClaimLinkButton({ endpoint, locale }: { endpoint: string; locale: string }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [url, setUrl] = useState("");
  const spanish = locale === "es";

  async function createLink() {
    setLoading(true);
    setResult("");
    setUrl("");
    try {
      const response = await fetch(endpoint, { method: "POST" });
      const data = await response.json() as { url?: string };
      if (!response.ok || !data.url) throw new Error("request_failed");
      setUrl(data.url);
      try {
        await navigator.clipboard.writeText(data.url);
        setResult(spanish ? "Enlace copiado · vence en 7 días" : "Link copied · expires in 7 days");
      } catch {
        setResult(spanish ? "Copia el enlace · vence en 7 días" : "Copy this link · expires in 7 days");
      }
    } catch {
      setResult(spanish ? "No se pudo generar o copiar el enlace." : "Could not create or copy the link.");
    } finally {
      setLoading(false);
    }
  }

  return <span className="claim-link-control"><button className="claim-link-button" type="button" onClick={createLink} disabled={loading}>{loading ? <RotateCw size={13} /> : <Link2 size={13} />}{spanish ? "Copiar enlace para vincular" : "Copy team link"}</button>{result && <small role="status">{result}</small>}{url && <input className="claim-link-url" value={url} readOnly onFocus={(event) => event.currentTarget.select()} aria-label={spanish ? "Enlace de vinculación" : "Team claim link"} />}</span>;
}
