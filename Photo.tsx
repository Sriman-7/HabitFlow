import React, { useRef, useState } from "react";
import { Camera } from "lucide-react";

async function resize(file: File) {
  if (file.size > 30 * 1024 * 1024)
    throw Error("Choose a photo smaller than 30 MB.");
  let bitmap: ImageBitmap;
  try {
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      if (!/\.hei[cf]$/i.test(file.name) && !/^image\/hei[cf]/.test(file.type))
        throw Error();
      const { heicTo } = await import("heic-to");
      bitmap = await createImageBitmap(
        (await heicTo({
          blob: file,
          type: "image/jpeg",
          quality: 0.92,
        })) as Blob,
      );
    }
  } catch {
    throw Error("Cannot read this photo. Try a JPG, PNG or WebP image.");
  }
  try {
    const canvas = document.createElement("canvas");
    const side = Math.min(bitmap.width, bitmap.height);
    canvas.width = canvas.height = Math.min(side, 640);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#efedff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const data = canvas.toDataURL("image/jpeg", 0.87);
    if (!data.startsWith("data:image/jpeg"))
      throw Error("Photo processing failed. Try a smaller image.");
    return data;
  } finally {
    bitmap.close();
  }
}
export function Photo({
  src,
  name,
  view,
  update,
}: {
  src: string;
  name: string;
  view: () => void;
  update?: (s: string) => Promise<boolean>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const current = useRef(update);
  current.current = update;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function change(file: File) {
    setBusy(true);
    setNotice("Preparing photo…");
    try {
      const data = await resize(file);
      setNotice("Saving photo…");
      if (await current.current!(data))
        setNotice("Photo saved. Tap to enlarge.");
      else setNotice("Unable to save. Check your connection before reloading.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not save photo.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="photoPanel">
      <button
        type="button"
        className="avatarView"
        aria-label={src ? "View profile photo" : "Choose profile photo"}
        disabled={!src && (!update || busy)}
        onClick={() => (src ? view() : input.current?.click())}
      >
        {src ? (
          <img src={src} alt={name + " profile photo"} />
        ) : (
          name.slice(0, 2).toUpperCase()
        )}
      </button>
      <div>
        <strong>{update ? "Profile photo" : name}</strong>
        {update && (
          <>
            <input
              hidden
              ref={input}
              type="file"
              aria-label="Profile photo"
              accept="image/*,.heic,.heif"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void change(file);
              }}
            />
            <button
              type="button"
              className="link"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              <Camera />
              {src ? "Change photo" : "Upload photo"}
            </button>
          </>
        )}
        <small role="status">
          {notice ||
            (src
              ? "Tap photo to enlarge"
              : update
                ? "Up to 30 MB · Saves automatically"
                : "")}
        </small>
      </div>
    </div>
  );
}
