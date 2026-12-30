import { useState, useRef, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { campus, nodes, floorName } from "../data";
import { checkpoint } from "../engine/router";
import { Scanner } from "./Camera";
export function Checkpoint({
  initial,
  confirm,
}: {
  initial: string;
  confirm: (id: string) => void;
}) {
  const [input, edit] = useState(initial),
    [error, warn] = useState(""),
    [show, list] = useState(false);

  function accept(raw: string) {
    let code = raw;
    try {
      code = new URL(raw).searchParams.get("code") || "";
    } catch {}
    const point = checkpoint(campus, code);
    if (point) confirm(point.id);
    else warn("Unknown checkpoint. Check the code and try again.");
  }
  const point = checkpoint(campus, input);
  return (
    <>
      <h2>Confirm location</h2>
      <p>Scan a checkpoint QR or enter its code.</p>
      <Scanner accept={accept} warn={warn} />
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
                value={location.origin + "/?demo=1&code=" + point.code}
              />
              <strong>{point.code}</strong>
            </div>
          )}
        </>
      )}
    </>
  );
}
