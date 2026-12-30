import { useState, useRef, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { campus, nodes, floorName } from "../data";
import { checkpoint } from "../engine/router";
import { Camera } from "lucide-react";
export function Checkpoint({
  initial,
  confirm,
}: {
  initial: string;
  confirm: (id: string) => void;
}) {
  const [input, edit] = useState(initial),
    [error, warn] = useState(""),
    [camera, start] = useState(false),
    [show, list] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  function accept(raw: string) {
    let code = raw;
    try {
      code = new URL(raw).searchParams.get("code") || "";
    } catch {}
    const point = checkpoint(campus, code);
    if (point) confirm(point.id);
    else warn("Unknown checkpoint. Check the code and try again.");
  }
  useEffect(() => {
    if (!camera) return;
    let cancelled = false,
      stop: (() => void) | undefined;
    async function scan() {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (cancelled) return;
      const controls = await new BrowserQRCodeReader().decodeFromVideoDevice(
        undefined,
        video.current!,
        (result) => {
          if (!cancelled && result) {
            start(false);
            accept(result.getText());
          }
        },
      );
      stop = () => controls.stop();
      if (cancelled) stop();
    }
    scan().catch(() => {
      if (!cancelled) {
        warn(
          "Camera unavailable. Allow camera access on HTTPS or enter a code.",
        );
        start(false);
      }
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [camera]);
  const point = checkpoint(campus, input);
  return (
    <>
      <h2>Confirm location</h2>
      <p>Scan a checkpoint QR or enter its code.</p>
      {camera && <video playsInline muted ref={video} />}
      <button className="primary" onClick={() => start(!camera)}>
        <Camera />
        {camera ? "Stop camera" : "Scan with camera"}
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          accept(input);
        }}
      >
        <label>
          Checkpoint code
          <input
            autoFocus={!initial}
            placeholder="e.g. CS-001"
            value={input}
            onChange={(e) => {
              edit(e.target.value);
              warn("");
            }}
          />
        </label>
        {point && (
          <p>
            {point.name} {point.level !== undefined && floorName(point.level)}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="secondary w-full">Confirm checkpoint</button>
      </form>
      <button className="link" onClick={() => list(!show)}>
        {show ? "Hide" : "Show"} demo QR codes
      </button>
      {show && (
        <>
          <select
            aria-label="Checkpoint"
            value={point?.code || ""}
            onChange={(e) => edit(e.target.value)}
          >
            <option value="">Choose checkpoint</option>
            {Object.values(nodes)
              .filter((n) => n.code)
              .map((n) => (
                <option key={n.id} value={n.code}>
                  {n.code} · {n.name}
                </option>
              ))}
          </select>
          {point && (
            <div className="grid justify-items-center gap-2 p-4">
              <QRCodeSVG
                size={156}
                value={location.origin + "/?code=" + point.code}
              />
              <strong>{point.code}</strong>
            </div>
          )}
        </>
      )}
    </>
  );
}
