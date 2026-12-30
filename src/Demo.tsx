import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Map,
  BookOpen,
  Bookmark,
  ScanLine,
  CircleHelp,
  Search,
  LocateFixed,
  Keyboard,
  ChevronRight,
  X,
  ArrowLeft,
  Share2,
  Navigation,
  Info,
  ArrowUp,
  CheckCircle2,
  Footprints,
  Clock3,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "leaflet/dist/leaflet.css";
import "./style.css";
import CampusMap from "./components/Map";
import { Thumb } from "./components/icons";
import { Checkpoint } from "./components/Checkpoint";
import { campus, nodes, places, floorName, type Place } from "./data";
import { shortest } from "./engine/router";
import { match, project } from "./engine/position";
const params = new URLSearchParams(location.search);
const code = params.get("code") || "";
const initial = places.find(
  (p) => p.id === (params.get("to") || (code && localStorage.destination)),
);
if (initial) localStorage.destination = initial.id;
const sections = ["Map", "Directory", "Saved"];
const origins = Object.values(nodes).filter((n) => n.code);
function App() {
  const [tab, setTab] = useState(0),
    [query, search] = useState(""),
    [category, filter] = useState("All");
  const [dest, choose] = useState<Place | undefined>(initial),
    [saved, save] = useState<string[]>(
      JSON.parse(localStorage.favorites || "[]"),
    );
  const [modal, open] = useState(code ? "code" : ""),
    [origin, from] = useState("h1"),
    [active, go] = useState(false),
    [done, finish] = useState(false),
    [accessible, toggle] = useState(false);
  const [level, floor] = useState<number>(),
    [notice, say] = useState(""),
    [gps, fix] = useState<[number, number, number]>(),
    [tracking, track] = useState(false);
  const panel = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const current = nodes[origin],
    target = dest && nodes[dest.target];
  const route = target && shortest(campus, origin, target.id, accessible);
  const pendingEntry =
    !!gps && origin === campus.entry && target?.level !== undefined;
  const indoor =
    active &&
    (current.level !== undefined ||
      (!pendingEntry && origin === "cs" && target?.level !== undefined));
  const next = route?.path[1],
    last = route?.path.at(-1);
  const step = pendingEntry
    ? campus.entry
    : route?.path.find(
        (id) => id !== origin && nodes[id].kind !== "intersection",
      );
  const atEnd = route?.path.length === 1;
  const walking = active && !done;
  function change(id: string) {
    from(id);
    floor(
      nodes[id].level ??
        (id === "cs" && dest && nodes[dest.target].level !== undefined
          ? 0
          : undefined),
    );
  }
  function select(id?: string) {
    const place = places.find((p) => p.id === id);
    choose(place);
    if (!place) {
      from("h1");
      toggle(false);
    }
    go(false);
    finish(false);
    floor(undefined);
    say("");
    search("");
    filter("All");
    setTab(0);
    if (!place) {
      track(false);
      fix(undefined);
    }
    if (place) localStorage.destination = place.id;
    else localStorage.removeItem("destination");
    history.replaceState(
      null,
      "",
      place ? "/?demo=1&to=" + place.id : "/?demo=1",
    );
  }
  function locate() {
    if (tracking && gps) return;
    say("Finding your location…");
    track(true);
  }
  useEffect(() => {
    if (!tracking || indoor || done) {
      track(false);
      fix(undefined);
      return;
    }
    function fail(message: string) {
      from((previous) => (previous === campus.entry ? "h1" : previous));
      say(message + " Choose a manual start.");
      go(false);
      floor(undefined);
      track(false);
    }
    if (!navigator.geolocation) {
      fail("GPS unavailable.");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const p = project(coords),
          near = match(campus, p);
        if (!near) {
          fail(
            (coords.accuracy > 30 ? "Low accuracy" : "Outside the demo map") +
              " (±" +
              Math.round(coords.accuracy) +
              " m).",
          );
          return;
        }
        fix(p);
        from(near);
        say(
          "GPS · " +
            nodes[near].name +
            " · ±" +
            Math.round(coords.accuracy) +
            " m",
        );
      },
      () => fail("GPS unavailable."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [tracking, indoor, done]);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [dest, active, origin, tab, done]);
  const home = !tab && !query && !dest;
  const results = home
    ? places.slice(0, 5)
    : places.filter(
        (p) =>
          (tab !== 2 || saved.includes(p.id)) &&
          (category === "All" || p.category === category) &&
          query
            .toLowerCase()
            .trim()
            .split(/\s+/)
            .every((word) =>
              (
                p.name +
                " " +
                p.detail +
                (p.target === "cs" || nodes[p.target].level !== undefined
                  ? " CS Building CSE Computer Science"
                  : "")
              )
                .toLowerCase()
                .includes(word),
            ),
      );
  const favorite = dest && saved.includes(dest.id);
  const scan = () => open("code");
  function confirm(id: string) {
    track(false);
    open("");
    history.replaceState(
      null,
      "",
      dest ? "/?demo=1&to=" + dest.id : "/?demo=1",
    );
    say("Confirmed · " + nodes[id].name + " · " + nodes[id].code);
    if (dest) {
      change(id);
      go(true);
      finish(false);
    } else {
      from(id);
      floor(nodes[id].level);
    }
  }
  const routeLevel = indoor ? (current.level ?? 0) : undefined;
  const instruction = atEnd
    ? "Confirm your arrival"
    : !step
      ? ""
      : !indoor
        ? "Walk to " + nodes[step].name
        : current.level !== undefined &&
            nodes[step].level !== undefined &&
            current.level !== nodes[step].level
          ? "Take the " +
            (current.kind === "lift" ? "lift" : "stairs") +
            " to the " +
            floorName(nodes[step].level!).toLowerCase()
          : "Continue to " + nodes[step].name;
  return (
    <>
      <header>
        <div className="brand">
          <img src="/logo.svg" alt="" />
          CampusNav <span>NITJ</span>
        </div>
        <nav>
          {[Map, BookOpen, Bookmark].map((Icon, i) => (
            <button
              key={i}
              className={tab === i ? "active" : ""}
              onClick={() => {
                select();
                setTab(i);
              }}
            >
              <Icon size={19} />
              {sections[i]}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <button className="primary" onClick={scan}>
            <ScanLine size={19} />
            Scan QR
          </button>
          <button aria-label="Help" onClick={() => open("help")}>
            <CircleHelp size={22} />
          </button>
        </div>
      </header>
      <main>
        <CampusMap
          path={dest && !done ? route?.path : undefined}
          selected={target?.level !== undefined ? "cs" : target?.id}
          level={level ?? (!active ? current.level : undefined)}
          setLevel={floor}
          locate={locate}
          onSelect={(id) => {
            if (!walking) select(id);
          }}
          gps={gps}
        />
        <aside ref={panel}>
          {!dest ? (
            <>
              <div className="flex justify-between items-center">
                <h1>{tab ? sections[tab] : "Explore campus"}</h1>
                {!!tab && (
                  <button aria-label="Close" onClick={() => select()}>
                    <X />
                  </button>
                )}
              </div>
              <div className="search">
                <Search size={21} />
                <input
                  aria-label="Search campus"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  placeholder="Search faculty, rooms, places…"
                />
                {query && (
                  <button aria-label="Clear search" onClick={() => search("")}>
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
                  {["All", "Places", "Faculty", "Rooms"].map((c) => (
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
                  {home ? "Popular places" : results.length + " results"}
                </strong>
                {home && (
                  <button className="link" onClick={() => setTab(1)}>
                    View all <ChevronRight size={15} />
                  </button>
                )}
              </div>
              {results.map((p) => (
                <button key={p.id} className="row" onClick={() => select(p.id)}>
                  <Thumb id={p.id} />
                  <span>
                    <strong>{p.name}</strong>
                    <small>{p.detail}</small>
                  </span>
                  <ChevronRight size={18} />
                </button>
              ))}
              {!results.length && (
                <p>
                  {tab === 2
                    ? "Bookmark a destination to find it here."
                    : "Try a different name or room number."}
                </p>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-4">
                <button
                  className="mr-auto"
                  aria-label="Back"
                  onClick={() => select()}
                >
                  <ArrowLeft />
                </button>
                <button
                  aria-label="Share destination"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(location.href);
                      say("Destination link copied");
                    } catch {
                      say(location.href);
                    }
                  }}
                >
                  <Share2 size={20} />
                </button>
                <button
                  aria-label="Save destination"
                  onClick={() => {
                    const ids = favorite
                      ? saved.filter((id) => id !== dest.id)
                      : [...saved, dest.id];
                    localStorage.favorites = JSON.stringify(ids);
                    save(ids);
                  }}
                >
                  <Bookmark size={21} fill={favorite ? "#2364df" : "none"} />
                </button>
              </div>
              <div className="detail">
                <Thumb id={dest.id} />
                <div>
                  <h2>{dest.name}</h2>
                  <small>{dest.detail}</small>
                </div>
              </div>
              {target?.level !== undefined && (
                <p>
                  CS Building · {floorName(target.level)} · {target.name}
                </p>
              )}
              {notice && <p role="status">{notice}</p>}
              {done ? (
                <>
                  <h2 className="flex gap-2">
                    <CheckCircle2 color="green" />
                    You’ve arrived
                  </h2>
                  <button className="primary" onClick={() => select()}>
                    Done
                  </button>
                </>
              ) : (
                <>
                  {!active ? (
                    <>
                      <label>
                        Starting point
                        <select
                          value={origin}
                          onChange={(e) => {
                            track(false);
                            floor(undefined);
                            from(e.target.value);
                            say("");
                          }}
                        >
                          {!current.code && (
                            <option value={origin}>GPS junction</option>
                          )}
                          {origins.map((n) => (
                            <option key={n.id} value={n.id}>
                              {n.name} · {n.code}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="quick">
                        <button onClick={locate}>
                          <LocateFixed />
                          Use GPS
                        </button>
                        <button onClick={scan}>
                          <Keyboard />
                          Enter code
                        </button>
                      </div>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={accessible}
                          onChange={(e) => toggle(e.target.checked)}
                        />
                        Avoid stairs
                      </label>
                    </>
                  ) : (
                    <div className="mt-4">
                      <progress
                        max={4}
                        value={
                          atEnd
                            ? 4
                            : !indoor
                              ? 1
                              : current.level === target?.level
                                ? 3
                                : 2
                        }
                      />
                      <small>
                        {indoor ? "Last confirmed" : "Starting from"} ·{" "}
                        {current.name} {current.code}{" "}
                        {current.level !== undefined &&
                          floorName(current.level)}
                      </small>
                      <h2>{instruction}</h2>
                      {indoor &&
                        step &&
                        route?.links[0].kind === "corridor" && (
                          <div className="photo">
                            <img alt="Simulated corridor" src={campus.photo} />
                            <ArrowUp
                              style={{
                                transform:
                                  "rotate(" +
                                  (origin === "cs"
                                    ? 0
                                    : step === "cs"
                                      ? 180
                                      : nodes[step].x < current.x
                                        ? -90
                                        : nodes[step].x > current.x
                                          ? 90
                                          : nodes[step].y > current.y
                                            ? 180
                                            : 0) +
                                  "deg)",
                              }}
                            />
                            <small>AI demo · map direction</small>
                          </div>
                        )}
                      {level !== routeLevel && (
                        <button
                          className="link"
                          onClick={() => floor(routeLevel)}
                        >
                          Return to current floor
                        </button>
                      )}
                    </div>
                  )}
                  {route ? (
                    <>
                      <div className="stats">
                        <Footprints />
                        {route.meters} m <Clock3 />
                        {Math.ceil(route.seconds / 60)} min
                      </div>
                      {!active ? (
                        <button
                          className="primary"
                          onClick={() => {
                            if (!pendingEntry) change(origin);
                            go(true);
                          }}
                        >
                          <Navigation size={19} />
                          Start navigation
                        </button>
                      ) : (
                        <>
                          <button
                            className="primary"
                            onClick={() => {
                              track(false);
                              say("");
                              if (atEnd || step === last) {
                                if (last) change(last);
                                finish(true);
                                localStorage.removeItem("destination");
                              } else if (step) change(step);
                            }}
                          >
                            {atEnd || step === last
                              ? "Confirm arrival"
                              : next &&
                                  current.level !== undefined &&
                                  nodes[next].level !== undefined &&
                                  nodes[next].level !== current.level
                                ? "Confirm floor"
                                : "I’m at " + (step && nodes[step].name)}
                          </button>
                          <button className="link" onClick={scan}>
                            Scan or enter checkpoint
                          </button>
                          <button
                            className="link float-right"
                            onClick={() => {
                              go(false);
                              floor(undefined);
                              track(false);
                              say("");
                            }}
                          >
                            End route
                          </button>
                        </>
                      )}
                    </>
                  ) : (
                    <p>No open route available.</p>
                  )}
                </>
              )}
            </>
          )}
        </aside>
        <button className="demo" onClick={() => open("help")}>
          <Info size={15} />
          Demo campus · Sample data
        </button>
      </main>
      <dialog ref={dialog} onCancel={() => open("")}>
        <button
          aria-label="Close"
          className="float-right"
          onClick={() => open("")}
        >
          <X />
        </button>
        {modal === "code" ? (
          <Checkpoint
            initial={new URLSearchParams(location.search).get("code") || ""}
            confirm={confirm}
          />
        ) : (
          <>
            <h2>CampusNav NITJ</h2>
            <p>
              <a href="/" className="link">
                Return to NITJ map
              </a>
              <br />
              This is a demo. All locations, faculty, paths and floor plans are
              fictional. Do not use for real navigation.
            </p>
            <p>
              Try searching for Mehta, start at Hostel 1 and confirm each stop.
              Use CS-001 at the entrance or CS-101 at the first-floor stairs.
            </p>
            <p>
              GPS uses a synthetic test area. Indoor progress relies on your
              confirmations. Arrows show directions relative to the floor map.
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
