import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Crosshair,
  Minus,
  Plus,
  Navigation2,
  Maximize,
  MapPin,
} from "lucide-react";
import { nodes, sites, floorName } from "../data";
import { symbol } from "./icons";
import { illustration } from "./art";
const svgUrl = (s: string) =>
  "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
const outdoor = svgUrl(illustration());
function floor(level: number) {
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 350" width="1200" height="700">
<path d="M20 20H580V250H345V320H255V250H20Z" fill="white" stroke="#8595aa" stroke-width="5"/>
${[80, 300, 520].map((x, i) => `<rect x="${x - 59}" y="22" width="118" height="108" fill="#dae7fc" stroke="#8595aa" stroke-width="3"/><path d="M${x - 16} 130h32" stroke="white" stroke-width="5"/><text x="${x}" y="78" text-anchor="middle" font-family="sans-serif" font-size="17">Room ${level + 1}0${[1, 4, 6][i]}</text>`).join("")}
<path d="M140 21H240V130H140ZM360 21H460V130H360Z" fill="#e4e8ee" stroke="#8595aa" stroke-width="3"/>
<g font-family="sans-serif" font-size="16" text-anchor="middle"><text x="80" y="236">Stairs</text><text x="520" y="236">Lift</text><text x="300" y="305">${level ? "Lobby" : "Entry"}</text></g></svg>`);
}
type Props = {
  path?: string[];
  level?: number;
  selected?: string;
  onSelect: (id: string) => void;
  locate: () => void;
  setLevel: (l: number) => void;
  gps?: [number, number, number];
};
export default function CampusMap({
  path,
  level,
  selected,
  onSelect,
  locate,
  setLevel,
  gps,
}: Props) {
  const host = useRef<HTMLDivElement>(null),
    ref = useRef<L.Map | null>(null);
  const [reset, center] = useState(0);
  const select = useRef(onSelect);
  select.current = onSelect;
  useEffect(() => {
    const map = (ref.current = L.map(host.current!, {
      crs: L.CRS.Simple,
      zoomControl: false,
      attributionControl: false,
      zoomSnap: 0.1,
      minZoom: -1.35,
      maxZoom: 2.5,
    }));
    const resize = new ResizeObserver(() => {
      map.invalidateSize();
      center((x) => x + 1);
    });
    resize.observe(host.current!);
    return () => {
      resize.disconnect();
      map.remove();
    };
  }, []);
  const route = path?.join(",");
  useEffect(() => {
    const map = ref.current!,
      group = L.layerGroup().addTo(map);
    const indoors = level !== undefined;
    const bounds = L.latLngBounds(
      indoors
        ? [
            [-350, 0],
            [0, 600],
          ]
        : [
            [-1300, -600],
            [500, 1800],
          ],
    );
    L.imageOverlay(indoors ? floor(level) : outdoor, bounds).addTo(group);
    const coords = (id: string): L.LatLngTuple =>
      id === "cs" && indoors ? [-282, 300] : [-nodes[id].y, nodes[id].x];
    const ids =
      route
        ?.split(",")
        .filter(
          (id) => nodes[id].level === level || (id === "cs" && level === 0),
        ) ?? [];
    const mobile = innerWidth <= 760;
    const pad: L.FitBoundsOptions = {
      paddingTopLeft: mobile ? [indoors ? 15 : 47, 50] : [450, 95],
      paddingBottomRight: mobile ? [indoors ? 55 : 90, 55] : [100, 80],
      maxZoom: indoors ? 1 : 0.45,
      animate: false,
    };
    if (indoors) map.fitBounds(bounds, pad);
    else if (ids.length)
      map.fitBounds(L.latLngBounds(ids.map(coords)).pad(0.15), pad);
    else {
      const zoom = Math.max(
        -1.15,
        Math.min(
          0.6,
          Math.log2(
            Math.min(
              (innerWidth - (mobile ? 0 : 390)) / (mobile ? 895 : 930),
              map.getSize().y / (mobile ? 646 : 840),
            ),
          ),
        ),
      );
      const pos = selected
        ? coords(selected)
        : [mobile ? -350 : -401, mobile ? 550 : 585];
      map.setView([pos[0], pos[1] - (mobile ? 0 : 173) / 2 ** zoom], zoom, {
        animate: false,
      });
    }
    if (ids.length) {
      const points = ids.map(coords);
      for (const [weight, color] of [
        [10, "white"],
        [6, "#1761f1"],
      ] as const)
        L.polyline(points, { weight, color, interactive: false }).addTo(group);
      L.circleMarker(points[0], {
        radius: 9,
        color: "white",
        weight: 3,
        fillColor: "#185cee",
        fillOpacity: 1,
      }).addTo(group);
      if (indoors)
        L.circleMarker(points.at(-1)!, {
          radius: 7,
          color: "white",
          fillColor: "#f17830",
          fillOpacity: 1,
        }).addTo(group);
    }
    for (const [id, name] of sites) {
      if (indoors) break;
      const [Icon, color] = symbol(id);
      const html = renderToStaticMarkup(
        <div
          className={"pin " + (selected === id ? "chosen" : "")}
          style={{ color }}
        >
          <span>
            <Icon size={19} strokeWidth={2.4} />
          </span>
          <b>{name}</b>
        </div>,
      );
      L.marker(coords(id), {
        title: name,
        icon: L.divIcon({
          html,
          className: "site",
          iconSize: [40, 44],
          iconAnchor: [20, 42],
        }),
      })
        .on("click", () => select.current(id))
        .addTo(group);
    }
    if (indoors)
      for (const p of Object.values(nodes).filter(
        (p) => p.kind === "room" && p.level === level,
      )) {
        L.marker([-103, p.x], {
          title: p.name,
          icon: L.divIcon({
            html: renderToStaticMarkup(<MapPin color="#2458be" />),
            className: "room",
            iconSize: [24, 24],
          }),
        })
          .on("click", () => select.current(p.id))
          .addTo(group);
      }
    return () => {
      group.remove();
    };
  }, [level, route, selected, reset]);
  useEffect(() => {
    if (!gps || level !== undefined) return;
    const [x, y, accuracy] = gps;
    const group = L.layerGroup().addTo(ref.current!);
    L.circle([-y, x], { radius: accuracy / 0.55, weight: 1 }).addTo(group);
    L.circleMarker([-y, x], {
      radius: 7,
      color: "white",
      fillColor: "#1476ff",
      fillOpacity: 1,
    }).addTo(group);
    return () => {
      group.remove();
    };
  }, [gps, level]);
  return (
    <div className={"map " + (level !== undefined ? "inside" : "")}>
      <div className="h-full" ref={host} />
      {level !== undefined && (
        <div className="floors">
          {[0, 1].map((n) => (
            <button
              className={level === n ? "active" : ""}
              key={n}
              onClick={() => setLevel(n)}
            >
              {floorName(n)}
            </button>
          ))}
        </div>
      )}
      <div className="controls">
        <button title="Recenter map" onClick={() => center((x) => x + 1)}>
          <Navigation2 size={20} fill="#ef5350" color="#273d57" />
        </button>
        <div>
          <button title="Zoom in" onClick={() => ref.current?.zoomIn(0.5)}>
            <Plus />
          </button>
          <button title="Zoom out" onClick={() => ref.current?.zoomOut(0.5)}>
            <Minus />
          </button>
        </div>
        <button
          title={level === undefined ? "My location" : "Fit floor"}
          onClick={level === undefined ? locate : () => center((x) => x + 1)}
        >
          {level === undefined ? <Crosshair color="#165de8" /> : <Maximize />}
        </button>
      </div>
    </div>
  );
}
