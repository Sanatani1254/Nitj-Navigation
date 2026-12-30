import { useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { directory, network, meta, inBounds, type Coord } from "../data/pack";
import {
  append,
  eligible,
  previewGraph,
  type Survey,
  type Access,
  type RecordItem,
  type Entrance,
} from "../data/survey";
import { byId, candidate } from "../data/campus";
import { shortest } from "../engine/router";
import { emptyPick, type Pick } from "./GeoMap";
type Props = {
  id?: string;
  log: Survey;
  records: Survey;
  update: (s: Survey) => void;
  pick: Pick;
  setPick: (p: Pick) => void;
  segment: string;
  selectEdge: (id: string) => void;
  show: (coords: Coord[]) => void;
};
function access(f: FormData): Access {
  return {
    access: String(f.get("access")),
    direction: f.get("direction") as Access["direction"],
    barriers: String(f.get("barriers")),
    surface: String(f.get("surface")),
    slope: String(f.get("slope")),
    closed: f.has("closed"),
    walkable: f.has("walkable"),
    accessible: f.has("accessible"),
  };
}
function AccessFields({ value }: { value?: Access }) {
  return (
    <fieldset>
      <legend>Walking access</legend>
      <label>
        Access
        <select name="access" defaultValue={value?.access}>
          <option>unknown</option>
          <option>public</option>
          <option>restricted</option>
        </select>
      </label>
      <label>
        Direction
        <select name="direction" defaultValue={value?.direction}>
          <option value="both">Both ways</option>
          <option value="forward">From → to</option>
          <option value="reverse">To → from</option>
        </select>
      </label>
      <label>
        Barriers
        <select name="barriers" defaultValue={value?.barriers}>
          <option>unknown</option>
          <option>clear</option>
          <option>blocked</option>
        </select>
      </label>
      <label>
        Surface
        <input required name="surface" defaultValue={value?.surface} />
      </label>
      <label>
        Slope (%)
        <input
          type="number"
          required
          name="slope"
          step="any"
          defaultValue={value?.slope}
        />
      </label>
      {(["walkable", "accessible", "closed"] as const).map((key, i) => (
        <label key={key}>
          <input type="checkbox" name={key} defaultChecked={value?.[key]} />{" "}
          {
            [
              "Pedestrian access verified",
              "Step-free access verified",
              "Temporarily closed",
            ][i]
          }
        </label>
      ))}
    </fieldset>
  );
}
function read(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error("Cannot read file"));
    reader.readAsDataURL(file);
  });
}
export default function SurveyDesk({
  id,
  log,
  records,
  update,
  pick,
  setPick,
  segment,
  selectEdge,
  show,
}: Props) {
  const [tab, set] = useState("Building"),
    [msg, say] = useState(""),
    [code, edit] = useState(""),
    [link, assign] = useState<string>(),
    [name, rename] = useState<string>();
  const shape = id ? byId.get(id) : undefined;
  const existing = records.find((r) => r.id === id && r.kind === "building");
  const b = existing?.kind === "building" ? existing : undefined;
  const e = network.edges.find((x) => x.id === segment);
  const old = records.find((r) => r.id === segment);
  const entries = records.filter((r): r is Entrance => r.kind === "entrance");
  const current = entries.find((r) => r.building === id && r.code === code);
  const prev =
    tab === "Paths"
      ? old
      : tab === "Entrance"
        ? current
        : tab === "Building"
          ? b
          : undefined;
  const isPath = tab === "Paths",
    media = tab === "Plan" || tab === "Photo";
  function changeTab(t: string) {
    set(t);
    say("");
    setPick({ ...emptyPick, mode: t === "Paths" ? "edges" : "browse" });
    show([]);
  }
  function exportLog() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              version: meta.asOf,
              license: "OSM references © OpenStreetMap contributors, ODbL-1.0",
              log,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "nitj-survey.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const val = (key: string) => String(f.get(key) ?? "").trim();
    try {
      const base = {
        source: val("source"),
        verifier: val("verifier"),
        lastVerifiedDate: val("date"),
        notes: val("notes"),
        status: val("status") as "verified" | "pending",
      };
      if (!base.source || !base.verifier)
        throw Error("Enter source and verifier.");
      let item: RecordItem;
      if (isPath && e)
        item = { ...base, id: e.id, kind: "segment", ...access(f) };
      else if (!id || !shape || shape.properties.building === "residential")
        throw Error("Select a public building.");
      else if (tab === "Building") {
        if (!val("name")) throw Error("Enter the verified building name.");
        item = {
          ...base,
          id,
          name: val("name"),
          link: val("link"),
          kind: "building",
        };
      } else if (tab === "Entrance") {
        if (!pick.coord || ![pick.coord, ...pick.trace].every(inBounds))
          throw Error("Mark the entrance and trace inside the campus bounds.");
        if (!/^[A-Z0-9]{2,12}-[A-Z0-9]{2,12}$/.test(code))
          throw Error(
            "Use two groups of 2–12 letters or digits separated by a hyphen.",
          );
        if (entries.some((x) => x.code === code && x.building !== id))
          throw Error("Code already assigned.");
        if (pick.node && !f.has("confirmedTrace"))
          throw Error(
            "Confirm the exact traced route on foot before saving a path connection.",
          );
        if (pick.mode === "trace")
          throw Error(
            "Finish tracing by selecting a surveyed connection node.",
          );
        if (
          f.has("active") &&
          (base.status !== "verified" || b?.status !== "verified")
        )
          throw Error(
            "Verify the building and checkpoint before local activation.",
          );
        item = {
          ...base,
          ...access(f),
          id: "gate-" + code,
          kind: "entrance",
          building: id,
          coord: pick.coord,
          accuracy: Number(val("accuracy")),
          node: pick.node ?? "",
          trace: pick.trace,
          indoorNode: val("indoor"),
          code,
          active: f.has("active"),
        };
      } else if (media) {
        const file = f.get("file") as File;
        if (
          ![
            "application/pdf",
            "image/png",
            "image/jpeg",
            "image/webp",
          ].includes(file.type) ||
          file.size > 10000000 ||
          !file.size ||
          (tab === "Photo" && !file.type.startsWith("image/"))
        )
          throw Error("Use an approved image or plan PDF up to 10 MB.");
        if (
          !val("level") ||
          (tab === "Photo" &&
            (!val("from") || !val("to") || val("from") === val("to")))
        )
          throw Error("Specify level and distinct photo endpoints.");
        item = {
          ...base,
          id: crypto.randomUUID(),
          kind: tab === "Plan" ? "plan" : "photo",
          building: id,
          file: await read(file),
          filename: file.name,
          level: val("level"),
          scale: val("scale") ? Number(val("scale")) : undefined,
          from: val("from"),
          to: val("to"),
        };
      } else throw Error("Select a path segment.");
      update(await append(item));
      say("Saved locally · " + item.status);
      show([]);
    } catch (error) {
      say(String(error));
    }
  }
  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const graph = previewGraph(candidate, records);
    const route = shortest(
      graph,
      String(f.get("start")),
      String(f.get("end")),
      f.has("stepfree"),
    );
    show(
      route?.path.map(
        (id) => [graph.nodes[id].y, graph.nodes[id].x] as Coord,
      ) ?? [],
    );
    say(
      route
        ? "Local review only · " + Math.round(route.meters) + " m"
        : "No connected verified path.",
    );
  }
  return (
    <>
      <div className="flex justify-between items-center">
        <h1>Survey desk</h1>
        <button className="link" onClick={exportLog}>
          Export ({log.length})
        </button>
      </div>
      <small>Local review only · No public changes</small>
      <div className="filters flex-wrap">
        {["Building", "Entrance", "Paths", "Plan", "Photo"].map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => changeTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {isPath ? (
        <>
          <p>
            Zoom in and select an orange segment. Purple indicates a recorded
            review.
          </p>
          <select
            aria-label="Segment"
            value={segment}
            onChange={(ev) => selectEdge(ev.target.value)}
          >
            <option value="">Choose a segment</option>
            {network.edges.map((r) => (
              <option key={r.id}>{r.id}</option>
            ))}
          </select>
          <details>
            <summary>Preview reviewed paths</summary>
            <form onSubmit={preview}>
              {["start", "end"].map((key) => (
                <label key={key}>
                  {key} node
                  <select name={key}>
                    {entries
                      .filter((r) => eligible(r) && r.node && r.active)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.code}
                        </option>
                      ))}
                    {network.nodes.map((n) => (
                      <option key={n.id}>{n.id}</option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                <input name="stepfree" type="checkbox" /> Step-free
              </label>
              <button className="link">Preview</button>
            </form>
            {msg.includes("review only") && <p>{msg}</p>}
          </details>
          {e && (
            <p>
              {e.from} → {e.to} · {e.distanceMeters} m
            </p>
          )}
        </>
      ) : (
        <p>
          {shape
            ? shape.properties.building === "residential"
              ? "Private residence · Excluded"
              : (b?.name || shape.properties.name || "Unnamed footprint") +
                " · " +
                id
            : "Select a building footprint on the map."}
        </p>
      )}
      {(isPath
        ? !!e
        : shape && shape.properties.building !== "residential") && (
        <form key={tab + (prev?.id ?? "") + segment} onSubmit={save}>
          {tab === "Building" && (
            <>
              <label>
                Inventory link
                <select
                  name="link"
                  value={link ?? b?.link ?? ""}
                  onChange={(ev) => {
                    assign(ev.target.value);
                    rename(
                      directory.find((d) => d.id === ev.target.value)?.name ||
                        "",
                    );
                  }}
                >
                  <option value="">Independent survey</option>
                  {directory
                    .filter((d) => d.group === "Inventory")
                    .map((d) => (
                      <option value={d.id} key={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Building name
                <input
                  required
                  name="name"
                  value={name ?? b?.name ?? shape?.properties.name ?? ""}
                  onChange={(ev) => rename(ev.target.value)}
                />
              </label>
            </>
          )}
          {tab === "Entrance" && (
            <>
              {entries
                .filter((r) => r.building === id)
                .map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="link mr-3"
                    onClick={() => {
                      edit(r.code);
                      setPick({
                        mode: "browse",
                        coord: r.coord,
                        node: r.node,
                        trace: r.trace,
                      });
                    }}
                  >
                    {r.code}
                  </button>
                ))}
              <button
                type="button"
                className="secondary w-full"
                onClick={() => setPick({ ...emptyPick, mode: "entrance" })}
              >
                {pick.mode === "entrance"
                  ? "Tap surveyed position on map"
                  : "Mark entrance"}
              </button>
              {pick.coord && (
                <>
                  <p>{pick.coord.map((v) => v.toFixed(7)).join(", ")}</p>
                  <button
                    type="button"
                    className="link"
                    onClick={() =>
                      setPick({ mode: "trace", coord: pick.coord, trace: [] })
                    }
                  >
                    Trace connection to path
                  </button>
                  <small>
                    Tap surveyed bends in order, then a blue node. From entrance
                    → node. {pick.trace.length} bends ·{" "}
                    {pick.node || "Unconnected"}
                  </small>
                  {pick.node && (
                    <label key={pick.node}>
                      <input name="confirmedTrace" type="checkbox" /> I walked
                      this exact connection
                    </label>
                  )}
                  <button
                    type="button"
                    className="link"
                    onClick={() =>
                      setPick({ mode: "browse", coord: pick.coord, trace: [] })
                    }
                  >
                    Clear connection
                  </button>
                </>
              )}
              <label>
                GPS accuracy (m)
                <input
                  name="accuracy"
                  type="number"
                  min=".01"
                  step="any"
                  required
                  defaultValue={current?.accuracy}
                />
              </label>
              <label>
                Indoor node ID if surveyed
                <input name="indoor" defaultValue={current?.indoorNode} />
              </label>
              <label>
                Manual code
                <input
                  required
                  value={code}
                  onChange={(ev) => edit(ev.target.value.toUpperCase())}
                />
              </label>
              <button
                type="button"
                className="link"
                onClick={() =>
                  edit("NJ-" + crypto.randomUUID().slice(0, 8).toUpperCase())
                }
              >
                Generate code
              </button>
              <label>
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={current?.active}
                />{" "}
                Activate locally
              </label>
              {current && (
                <div className="grid justify-items-center p-3">
                  <QRCodeSVG
                    size={155}
                    value={location.origin + "/?code=" + current.code}
                  />
                  {current.code} ·{" "}
                  {current.active ? "Active locally" : "Inactive"}
                </div>
              )}
            </>
          )}
          {(isPath || tab === "Entrance") && (
            <AccessFields
              value={
                prev?.kind === "segment" || prev?.kind === "entrance"
                  ? prev
                  : undefined
              }
            />
          )}
          {media && (
            <>
              {records.map(
                (r) =>
                  (r.kind === "plan" || r.kind === "photo") &&
                  r.building === id && (
                    <a
                      className="block link"
                      key={r.id}
                      href={r.file}
                      download={r.filename}
                    >
                      {r.level} · {r.filename}
                    </a>
                  ),
              )}
              <label>
                Level label
                <input name="level" required />
              </label>
              {tab === "Plan" ? (
                <label>
                  Metres per plan unit
                  <input
                    name="scale"
                    type="number"
                    min=".000001"
                    step="any"
                    required
                  />
                </label>
              ) : (
                <>
                  <label>
                    From node
                    <input name="from" required />
                  </label>
                  <label>
                    To node
                    <input name="to" required />
                  </label>
                </>
              )}
              <label>
                Approved {tab.toLowerCase()}
                <input
                  type="file"
                  name="file"
                  required
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                />
              </label>
            </>
          )}
          <label>
            Source
            <input required name="source" defaultValue={prev?.source} />
          </label>
          <label>
            Verifier
            <input required name="verifier" defaultValue={prev?.verifier} />
          </label>
          <label>
            Survey date
            <input
              required
              type="date"
              name="date"
              max={new Date().toISOString().slice(0, 10)}
              defaultValue={prev?.lastVerifiedDate}
            />
          </label>
          <label>
            Field notes
            <input name="notes" defaultValue={prev?.notes} />
          </label>
          <label>
            Review status
            <select name="status" defaultValue={prev?.status}>
              <option value="pending">Pending</option>
              <option value="verified">Field verified</option>
            </select>
          </label>
          <button className="primary">
            Save {isPath ? "segment" : tab.toLowerCase()}
          </button>
        </form>
      )}
      {msg && <p role="status">{msg}</p>}
    </>
  );
}
