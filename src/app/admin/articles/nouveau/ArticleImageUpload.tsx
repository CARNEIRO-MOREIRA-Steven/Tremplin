
"use client";

import { useRef, useState } from "react";

interface Props {
  label: string;
  value: string;
  onChange: (url: string) => void;
}

export default function ArticleImageUpload({
  label,
  value,
  onChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    if (file.size > 5 * 1024 * 1024) {
      setError("Le fichier dépasse la limite de 5 Mo.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);

      const response = await fetch(
        "/api/admin/articles/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Échec du transfert.");
      }

      onChange(result.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    } finally {
      setUploading(false);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <div className="article-image-upload">
      <label>{label}</label>

      {value ? (
        <div className="article-image-upload__preview">
          <img src={value} alt={`Aperçu : ${label}`} />

          <div className="article-image-upload__actions">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              Remplacer l'image
            </button>

            <button
              type="button"
              onClick={() => onChange("")}
              disabled={uploading}
            >
              Retirer
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="article-image-upload__empty"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          <span aria-hidden="true">＋</span>
          <strong>
            {uploading ? "Transfert en cours..." : "Choisir une image"}
          </strong>
          <small>JPG, PNG ou WebP · 5 Mo maximum</small>
        </button>
      )}

      {uploading && (
        <p role="status">Envoi de l'image sur le serveur...</p>
      )}

      {error && (
        <p role="alert" className="article-image-upload__error">
          {error}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        hidden
      />
    </div>
  );
}
