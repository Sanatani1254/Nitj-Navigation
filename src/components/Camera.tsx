import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
export function Scanner({
  accept,
  warn,
}: {
  accept: (raw: string) => void;
  warn: (msg: string) => void;
}) {
  const [camera, start] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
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
  return (
    <>
      {camera && <video playsInline muted ref={video} />}
      <button className="primary" onClick={() => start(!camera)}>
        <Camera />
        {camera ? "Stop camera" : "Scan with camera"}
      </button>
    </>
  );
}
