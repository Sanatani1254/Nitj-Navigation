import { createRoot } from "react-dom/client";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  Map,
  BookOpen,
  Bookmark,
  ScanLine,
  Search,
  LocateFixed,
  Keyboard,
  ChevronRight,
  X,
  ArrowLeft,
  Share2,
  MapPin,
  GraduationCap,
  Building2,
  Settings2,
  Info,
  TriangleAlert,
} from "lucide-react";
import {
  directory,
  matches,
  meta,
  inBounds,
  type Entry,
  type Coord,
} from "./data/pack";
import { byId } from "./data/campus";
import {
  latest,
  localDesk,
  readLog,
  type Survey,
  type Entrance,
} from "./data/survey";
import GeoMap, { emptyPick } from "./components/GeoMap";
import SurveyDesk from "./components/SurveyDesk";
import { Scanner } from "./components/Camera";
import "./campus.css";
const params = new URLSearchParams(location.search);
const code = params.get("code") ?? "";
const initial =
  params.get("to") || (code && localStorage.nitjDestination) || "";
const tabs = ["Map", "Directory", "Saved"];
function App() {
  const [tab, setTab] = useState(0),
    [query, search] = useState(""),
    [category, filter] = useState("All"),
    [selected, select] = useState(initial),
    [saved, save] = useState<string[]>(
      JSON.parse(localStorage.nitjSaved || "[]"),
    );
  const [modal, open] = useState(code ? "scan" : ""),
    [input, edit] = useState(code),
    [error, warn] = useState(""),
    [notice, say] = useState(""),
    [gps, fix] = useState<[number, number, number]>();
  const [confirmed, confirmPosition] = useState<Coord>();
  const [admin, desk] = useState(false),
    [log, update] = useState<Survey>([]),
    [pick, setPick] = useState(emptyPick),
    [segment, edge] = useState(""),
    [preview, show] = useState<Coord[]>([]);
  const panel = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const records = useMemo(() => latest(log), [log]);
  const list = useMemo(() => {
    const data = [...directory];
    for (const r of records)
      if (r.kind === "building" && r.status === "verified") {
        const item: Entry = {
          id: r.id,
          name: r.name,
          group: "Mapped",
          source: r.source,
          terms: r.link,
          detail: "Verified locally · " + r.lastVerifiedDate,
          notes: r.notes,
        };
        const index = data.findIndex((d) => d.id === r.id);
        if (index >= 0)
          data[index] = {
            ...item,
            coord: data[index].coord,
            terms: data[index].terms + " " + data[index].name,
          };
        else data.push(item);
        const linked = data.findIndex((d) => d.id === r.link);
        if (linked >= 0)
          data[linked] = {
            ...data[linked],
            detail: "Footprint verified locally · " + r.lastVerifiedDate,
            terms: data[linked].terms + " " + r.name,
          };
      }
    return data;
  }, [records]);
  const chosen = list.find((d) => d.id === selected);
  const verifiedLink = records.find(
    (r) =>
      r.kind === "building" &&
      r.link &&
      r.link === selected &&
      r.status === "verified",
  );
  const feature = byId.get(verifiedLink?.id ?? selected);
  const pin = chosen?.group === "Mapped";
  const home = !tab && !query;
  const results = list
    .filter(
      (d) =>
        (tab !== 2 || saved.includes(d.id)) &&
        (category === "All" || category === d.group) &&
        matches(d, query),
    )
    .sort(
      (a, b) =>
        Number(b.name.toLowerCase().startsWith(query.toLowerCase())) -
        Number(a.name.toLowerCase().startsWith(query.toLowerCase())),
    );
  const rows = home
    ? ["Science Block", "Central Seminar Hall", "Snakkers", "BH1", "MBH E"]
        .map((n) => list.find((d) => d.name === n && d.group === "Mapped"))
        .filter((r): r is Entry => !!r)
    : results;
  useEffect(() => {
    readLog()
      .then(update)
      .catch(() => say("Local survey storage unavailable."));
    if (
      initial &&
      (byId.has(initial) || directory.some((d) => d.id === initial))
    )
      localStorage.nitjDestination = initial;
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [selected, tab, admin, query, segment]);
  function choose(id: string) {
    select(id);
    setPick(emptyPick);
    show([]);
    if (admin) return;
    if (id) localStorage.nitjDestination = id;
    else localStorage.removeItem("nitjDestination");
    history.replaceState(null, "", id ? "/?to=" + encodeURIComponent(id) : "/");
  }
  function navigate(i: number) {
    desk(false);
    select("");
    setPick(emptyPick);
    show([]);
    search("");
    filter("All");
    setTab(i);
    say("");
    history.replaceState(null, "", "/");
    localStorage.removeItem("nitjDestination");
  }
  function scan() {
    warn("");
    edit("");
    open("scan");
  }
  function accept(raw: string) {
    let value = raw.trim().toUpperCase();
    try {
      const url = new URL(raw);
      value =
        url.origin === location.origin &&
        url.pathname === "/" &&
        url.searchParams.size === 1
          ? (url.searchParams.get("code") || "").toUpperCase()
          : "";
    } catch {}
    const cp = records.find(
      (r): r is Entrance =>
        r.kind === "entrance" &&
        r.code === value &&
        r.status === "verified" &&
        r.active,
    );
    if (
      !cp ||
      !records.some(
        (r) =>
          r.kind === "building" &&
          r.status === "verified" &&
          r.id === cp.building,
      ) ||
      !/^([A-Z0-9]{2,12})-([A-Z0-9]{2,12})$/.test(value)
    ) {
      warn("Unknown or inactive checkpoint. Check the code.");
      return;
    }
    say(
      "Last confirmed · " +
        cp.code +
        " · " +
        list.find((d) => d.id === cp.building)?.name,
    );
    open("");
    confirmPosition(cp.coord);
    fix(undefined);
    history.replaceState(
      null,
      "",
      selected ? "/?to=" + encodeURIComponent(selected) : "/",
    );
  }
  function locate() {
    say("Locating…");
    confirmPosition(undefined);
    fix(undefined);
    const fail = () =>
      say("GPS unavailable. Use a checkpoint code or explore the map.");
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const { latitude, longitude, accuracy } = coords;
        if (accuracy > 30 || !inBounds([latitude, longitude]))
          return say(
            (accuracy > 30 ? "Low accuracy" : "Outside mapped area") +
              " · ±" +
              Math.round(accuracy) +
              " m. Use a checkpoint code.",
          );
        fix([latitude, longitude, accuracy]);
        say("GPS fix · ±" + Math.round(accuracy) + " m · Outdoor only");
      },
      fail,
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }
  const favorite = saved.includes(selected);
  return (
    <div className="campus">
      <header>
        <a className="brand" href="/">
          <img src="/logo.svg" alt="" />
          CampusNav <span>NITJ</span>
        </a>
        <nav>
          {[Map, BookOpen, Bookmark].map((Icon, i) => (
            <button
              key={i}
              className={tab === i && !admin ? "active" : ""}
              onClick={() => navigate(i)}
            >
              <Icon size={19} />
              {tabs[i]}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <button className="primary" onClick={scan}>
            <ScanLine size={19} />
            Scan QR
          </button>
          <button aria-label="Map information" onClick={() => open("info")}>
            <Info size={21} />
          </button>
        </div>
      </header>
      <main>
        <GeoMap
          admin={admin}
          records={records}
          focus={feature?.id}
          select={choose}
          edge={edge}
          pick={pick}
          setPick={setPick}
          locate={locate}
          gps={gps}
          confirmed={confirmed}
          preview={preview}
        />
        <aside ref={panel}>
          {admin ? (
            <>
              <button onClick={() => navigate(0)} className="link">
                <ArrowLeft size={17} /> Back to campus
              </button>
              {notice && <p role="status">{notice}</p>}
              <SurveyDesk
                key={selected}
                id={feature?.id}
                log={log}
                records={records}
                update={update}
                pick={pick}
                setPick={setPick}
                segment={segment}
                selectEdge={edge}
                show={show}
              />
            </>
          ) : (
            <>
              {!chosen && !feature ? (
                <>
                  <div className="flex items-center justify-between">
                    <h1>{tab ? tabs[tab] : "Explore campus"}</h1>
                    {localDesk && (
                      <button className="link" onClick={() => desk(true)}>
                        <Settings2 size={16} />
                        Survey desk
                      </button>
                    )}
                  </div>
                  <div className="search">
                    <Search size={21} />
                    <input
                      aria-label="Search campus"
                      placeholder="Search faculty, rooms, places…"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                    {query && (
                      <button
                        aria-label="Clear search"
                        onClick={() => search("")}
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  {home ? (
                    <div className="quick">
                      <button onClick={locate}>
                        <LocateFixed />
                        My location
                      </button>
                      <button onClick={scan}>
                        <Keyboard />
                        Enter code
                      </button>
                    </div>
                  ) : (
                    <div className="filters">
                      {["All", "Mapped", "Inventory", "Faculty"].map((c) => (
                        <button
                          key={c}
                          className={category === c ? "active" : ""}
                          onClick={() => filter(c)}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                  {notice && <p role="status">{notice}</p>}
                  <div className="section">
                    <strong>
                      {home ? "On the map" : results.length + " results"}
                    </strong>
                    {home && (
                      <button className="link" onClick={() => navigate(1)}>
                        View all <ChevronRight size={15} />
                      </button>
                    )}
                  </div>
                  {rows.map((d) => {
                    const Icon =
                      d.group === "Faculty"
                        ? GraduationCap
                        : d.group === "Mapped"
                          ? MapPin
                          : Building2;
                    return (
                      <button
                        className="row"
                        key={d.id}
                        onClick={() => choose(d.id)}
                      >
                        <span className={"glyph " + d.group}>
                          <Icon size={21} />
                        </span>
                        <span>
                          <strong>{d.name}</strong>
                          <small>{d.detail}</small>
                        </span>
                        <ChevronRight size={18} />
                      </button>
                    );
                  })}
                  {!rows.length && (
                    <p>
                      {tab === 2
                        ? "Bookmark places or faculty to see them here."
                        : "Try another name, alias or room label."}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div className="flex gap-4">
                    <button className="mr-auto" onClick={() => choose("")}>
                      <ArrowLeft size={19} />
                      Back
                    </button>
                    <button
                      aria-label="Share destination"
                      onClick={async () => {
                        const url =
                          location.origin +
                          "/?to=" +
                          encodeURIComponent(selected);
                        try {
                          await navigator.clipboard.writeText(url);
                          say("Link copied");
                        } catch {
                          say(url);
                        }
                      }}
                    >
                      <Share2 size={20} />
                    </button>
                    {chosen && (
                      <button
                        aria-label="Save destination"
                        onClick={() => {
                          const ids = favorite
                            ? saved.filter((id) => id !== selected)
                            : [...saved, selected];
                          localStorage.nitjSaved = JSON.stringify(ids);
                          save(ids);
                        }}
                      >
                        <Bookmark
                          size={21}
                          fill={favorite ? "#2364df" : "none"}
                        />
                      </button>
                    )}
                  </div>
                  <h1 className="mt-3">
                    {chosen?.name ||
                      (feature?.properties.building === "residential"
                        ? "Private residence"
                        : "Unnamed building")}
                  </h1>
                  <p>{chosen?.detail || "OSM footprint · " + selected}</p>
                  {chosen?.coord && (
                    <p>Display centroid · {chosen.coord.join(", ")}</p>
                  )}
                  {chosen?.group === "Faculty" && (
                    <p>Computer Science and Engineering · Floor unverified</p>
                  )}
                  <p>{chosen?.notes}</p>
                  {chosen?.source.startsWith("https://") ? (
                    <a
                      className="link"
                      target="_blank"
                      rel="noopener"
                      href={chosen.source}
                    >
                      View source ↗
                    </a>
                  ) : (
                    <small>{chosen?.source}</small>
                  )}
                  <p className="unavailable">
                    <TriangleAlert size={19} />
                    Route unavailable
                  </p>
                  <p>
                    {pin || feature
                      ? "No published entrance and verified walking route."
                      : "No verified map position or entrance."}{" "}
                    {chosen?.group === "Faculty" &&
                      "Confirm the current room with the department."}
                  </p>
                  {notice && <p role="status">{notice}</p>}
                  {localDesk && feature && (
                    <button
                      className="secondary w-full"
                      onClick={() => {
                        select(feature.id);
                        desk(true);
                      }}
                    >
                      Open in survey desk
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </aside>
      </main>
      <dialog ref={dialog} onCancel={() => open("")}>
        <button
          className="float-right"
          aria-label="Close"
          onClick={() => open("")}
        >
          <X />
        </button>
        {modal === "scan" ? (
          <>
            <h2>Confirm checkpoint</h2>
            <p>Only activated survey codes work here.</p>
            <Scanner accept={accept} warn={warn} />
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                accept(input);
              }}
            >
              <label>
                Checkpoint code
                <input value={input} onChange={(ev) => edit(ev.target.value)} />
              </label>
              <button className="secondary w-full">Confirm checkpoint</button>
              {error && <p role="alert">{error}</p>}
            </form>
          </>
        ) : (
          <>
            <h2>NIT Jalandhar</h2>
            <p>
              OpenStreetMap · {meta.asOf}. Pins represent building centroids.
              Dashed paths await pedestrian surveys. Student directions are
              disabled.
            </p>
            <p>
              Official inventory, reference labels and published faculty offices
              are listed separately. No floor is inferred from room numbers.
            </p>
            <a className="link" href="/?demo=1">
              Try the fictional indoor demo ↗
            </a>
          </>
        )}
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
