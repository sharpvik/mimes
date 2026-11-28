"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { removeLogoAction, uploadLogoAction } from "@/app/actions";
import { Button } from "@/components/ds/Button";
import { Icon } from "@/components/ds/Icon";
import { ProjectTile } from "@/components/ds/ProjectTile";
import { useToast } from "./toast";

// No SVG: it can carry script, and we serve logos from our own origin.
const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/avif";
const SIDE = 512;
const UNREADABLE = "We couldn't read that image. Try a PNG or JPEG.";

/** Center-crops an image to a square of at most 512px and re-encodes it as WebP (PNG where the browser can't). */
async function squareLogo(file: File): Promise<File> {
  const img = await createImageBitmap(file);
  const crop = Math.min(img.width, img.height);
  const side = Math.min(SIDE, crop);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  canvas.getContext("2d")!.drawImage(img, (img.width - crop) / 2, (img.height - crop) / 2, crop, crop, 0, 0, side, side);
  img.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.9));
  if (!blob) throw new Error("encode failed");
  return new File([blob], blob.type === "image/webp" ? "logo.webp" : "logo.png", { type: blob.type });
}

export type PickedLogo = { file: File; preview: string };

/** Optional logo for the new-project form; submits as the `logo` field. */
export function LogoField({ value, onChange, error, disabled }: {
  value?: PickedLogo;
  onChange: (v: PickedLogo | undefined) => void;
  error?: string;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string>();
  const file = value?.file;
  // The cropped file lives in the parent so it survives the form remounting
  // after a rejected submit; mirror it into the input that gets submitted.
  useEffect(() => {
    const dt = new DataTransfer();
    if (file) dt.items.add(file);
    if (input.current) input.current.files = dt.files;
  }, [file]);
  const replace = (next: PickedLogo | undefined) => {
    if (value) URL.revokeObjectURL(value.preview);
    onChange(next);
  };
  const pick = async (f?: File) => {
    if (!f) return onChange(value); // cancelled: the browser cleared the input, put ours back
    try {
      const square = await squareLogo(f);
      replace({ file: square, preview: URL.createObjectURL(square) });
      setProblem(undefined);
    } catch {
      onChange(value);
      setProblem(UNREADABLE);
    }
  };
  const message = problem || error;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <ProjectTile name="" src={value?.preview} size={56} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={{ font: "var(--type-label)" }}>Logo</span>
        <span style={{ font: "var(--type-caption)", color: message ? "var(--danger)" : "var(--text-tertiary)" }}>{message || "Optional. We'll crop it to a square."}</span>
      </div>
      <input ref={input} type="file" name="logo" accept={ACCEPT} hidden onChange={(e) => pick(e.target.files?.[0])} />
      {file && <Button variant="ghost" size="sm" disabled={disabled} onClick={() => replace(undefined)}>Remove</Button>}
      <Button variant="secondary" size="sm" icon="upload" disabled={disabled} onClick={() => input.current?.click()}>{file ? "Change" : "Upload"}</Button>
    </div>
  );
}

/** The project's logo tile on its own page: click to upload, or to change or remove one. */
export function ProjectLogo({ projectId, name, src }: { projectId: string; name: string; src?: string }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState(false);
  const [pending, start] = useTransition();
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [menu]);
  const upload = (f?: File) => {
    if (input.current) input.current.value = "";
    if (!f) return;
    start(async () => {
      let logo: File;
      try {
        logo = await squareLogo(f);
      } catch {
        return toast({ tone: "danger", title: "Logo not saved", message: UNREADABLE });
      }
      const form = new FormData();
      form.set("logo", logo);
      const res = await uploadLogoAction(projectId, form);
      if (res.error) toast({ tone: "danger", title: "Logo not saved", message: res.error });
    });
  };
  const choose = () => { setMenu(false); input.current?.click(); };
  const remove = () => { setMenu(false); start(() => removeLogoAction(projectId)); };
  const item = { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "8px 10px", border: 0, borderRadius: 10, background: "transparent", cursor: "pointer", font: "500 14px/18px var(--font-sans)", color: "var(--text-primary)", textAlign: "left" } as const;
  return (
    <div ref={box} style={{ position: "relative", display: "inline-flex" }}>
      <button type="button" onClick={() => (src ? setMenu((m) => !m) : choose())} disabled={pending}
        aria-label={src ? "Change or remove the logo" : "Upload a logo"} aria-haspopup={src ? "menu" : undefined} aria-expanded={src ? menu : undefined}
        style={{ position: "relative", padding: 0, border: 0, background: "none", cursor: pending ? "progress" : "pointer", display: "inline-flex", opacity: pending ? 0.6 : 1 }}>
        <ProjectTile name={name} src={src} size={56} />
        <span style={{ position: "absolute", right: -6, bottom: -6, width: 24, height: 24, borderRadius: "50%", background: "var(--surface-card)", boxShadow: "var(--shadow-2)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)" }}>
          <Icon name={src ? "pencil" : "image-plus"} size={13} />
        </span>
      </button>
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => upload(e.target.files?.[0])} />
      {menu && (
        <div role="menu" style={{ position: "absolute", top: "calc(100% + 10px)", left: 0, minWidth: 180, zIndex: 50, background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: 14, boxShadow: "var(--shadow-3)", padding: 6, animation: "mimes-pop var(--dur-fast) var(--ease-out)" }}>
          <button type="button" role="menuitem" className="sidebar-link" style={item} onClick={choose}><Icon name="upload" size={16} />Upload a new logo</button>
          <button type="button" role="menuitem" className="sidebar-link" style={{ ...item, color: "var(--danger)" }} onClick={remove}><Icon name="trash-2" size={16} />Remove logo</button>
        </div>
      )}
    </div>
  );
}
