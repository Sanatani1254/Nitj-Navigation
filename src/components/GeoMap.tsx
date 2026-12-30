import { useEffect, useRef } from "react";
import L from "leaflet";
import {
  bounds,
  labels,
  latLng,
  meta,
  network,
  type Coord,
} from "../data/pack";
import { features, boundary } from "../data/campus";
import { nodeCoords, type Survey } from "../data/survey";
import { Crosshair, Maximize, Minus, Plus } from "lucide-react";
export type Pick = {
  mode: "browse" | "entrance" | "trace" | "edges";
  coord?: Coord;
  trace: Coord[];
  node?: string;
};
export const emptyPick: Pick = { mode: "browse", trace: [] };
type Props = {
  admin: boolean;
  records: Survey;
  focus?: string;
  select: (id: string) => void;
  edge: (id: string) => void;
  pick: Pick;
  setPick: (p: Pick) => void;
  locate: () => void;
  confirmed?: Coord;
  gps?: [number, number, number];
  preview: Coord[];
};
function textNode(label: string) {
  const s = document.createElement("span");
  s.textContent = label;
  return s;
}
export default function GeoMap(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    mapRef = useRef<L.Map | null>(null),
    fit = useRef(() => {}),
    latest = useRef(props);
  latest.current = props;
  const { admin, records, focus, pick, gps, preview } = props;
  useEffect(() => {
    const map = (mapRef.current = L.map(host.current!, {
      center: latLng(meta.mapCenter),
      zoom: 16,
      maxZoom: 22,
      minZoom: 14,
      zoomSnap: 0.1,
      zoomControl: false,
      maxBounds: L.latLngBounds(bounds).pad(1.3),
    }));
    map.attributionControl
      .setPrefix(false)
      .addAttribution(
        '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · ODbL',
      );
    const polygon = L.geoJSON(boundary, {
      interactive: false,
      style: {
        className: "campus-outline",
        color: "#468f80",
        weight: 2,
        fillColor: "#e5f0dc",
        fillOpacity: 1,
      },
    }).addTo(map);
    fit.current = () =>
      map.fitBounds(polygon.getBounds(), {
        paddingTopLeft: innerWidth <= 760 ? [16, 20] : [418, 30],
        paddingBottomRight: innerWidth <= 760 ? [46, 34] : [70, 34],
        animate: false,
      });
    fit.current();
    const resize = new ResizeObserver(() => {
      map.invalidateSize();
      fit.current();
    });
    resize.observe(host.current!);
    const layers: Record<string, L.LayerGroup> = {};
    for (const name of [
      "Buildings",
      "Candidate paths",
      "Named locations",
      "Checkpoints",
    ])
      layers[name] = L.layerGroup().addTo(map);
    L.control.layers({}, layers, { collapsed: true }).addTo(map);
    const labelsOnMap: L.Marker[] = [];
    const positions = new Map<string, L.LatLng>();
    function choose(id: string) {
      if (latest.current.pick.mode === "browse") latest.current.select(id);
    }
    for (const feature of features) {
      const p = feature.properties;
      if (p.kind === "building") {
        const shape = L.geoJSON(feature, {
          style: {
            className: "footprint",
            color: "#899bb0",
            weight: 1,
            fillColor: p.name ? "#a8caed" : "#c4ceda",
            fillOpacity: 1,
          },
        });
        shape.on("click", () => choose(feature.id)).addTo(layers.Buildings);
        positions.set(
          feature.id,
          p.centroid
            ? L.latLng(p.centroid[1], p.centroid[0])
            : shape.getBounds().getCenter(),
        );
      } else if (p.kind === "candidate_walkway") {
        L.geoJSON(feature, {
          interactive: false,
          style: {
            className: "candidate",
            color: "#ae7d42",
            weight: 2.6,
            dashArray: "5 5",
          },
        }).addTo(layers["Candidate paths"]);
      }
    }
    for (const label of labels) {
      const marker = L.marker(latLng(label), {
        title: label.name,
        icon: L.divIcon({
          className:
            "centroid " + (label.category === "hostel" ? "hostel" : ""),
          html: textNode(label.name),
          iconSize: [12, 12],
        }),
      });
      marker
        .on("click", () => choose(label.id))
        .addTo(layers["Named locations"]);
      positions.set(label.id, marker.getLatLng());
      labelsOnMap.push(marker);
    }
    function declutter() {
      const occupied: L.Bounds[] = [];
      for (const m of labelsOnMap) {
        const el = m.getElement()?.firstElementChild as HTMLElement | undefined;
        if (!el) continue;
        const pt = map.latLngToLayerPoint(m.getLatLng());
        const rect = L.bounds(
          pt.subtract([el.offsetWidth / 2 + 3, 33]),
          pt.add([el.offsetWidth / 2 + 3, 4]),
        );
        el.style.visibility = occupied.some((b) => b.intersects(rect))
          ? "hidden"
          : "visible";
        if (el.style.visibility === "visible") occupied.push(rect);
      }
    }
    map.on("zoomend overlayadd", declutter);
    requestAnimationFrame(declutter);
    map.on("click", ({ latlng }) => {
      const { pick, setPick } = latest.current;
      const coord: Coord = [latlng.lat, latlng.lng];
      if (pick.mode === "entrance")
        setPick({ mode: "browse", coord, trace: [] });
      if (pick.mode === "trace")
        setPick({ ...pick, trace: [...pick.trace, coord] });
    });
    const overlay = L.layerGroup().addTo(map);
    const verifiedLabels = L.layerGroup().addTo(layers["Named locations"]);
    const redraw = () => {
      const p = latest.current;
      for (const marker of labelsOnMap) {
        const icon = marker.getElement();
        if (icon)
          icon.style.pointerEvents = p.pick.mode === "browse" ? "auto" : "none";
      }
      overlay.clearLayers();
      verifiedLabels.clearLayers();
      layers.Checkpoints.clearLayers();
      for (const r of p.records) {
        if (
          r.kind === "entrance" &&
          (p.admin || (r.active && r.status === "verified"))
        ) {
          L.circleMarker(r.coord, {
            color: "#14765b",
            radius: 7,
            fillOpacity: 1,
          })
            .bindTooltip(textNode(r.code))
            .addTo(layers.Checkpoints);
          if (p.admin && r.node)
            L.polyline([r.coord, ...r.trace, nodeCoords.get(r.node)!], {
              color: "#187d6a",
              dashArray: "3 5",
              interactive: false,
            }).addTo(overlay);
        }
        if (
          r.kind === "building" &&
          r.status === "verified" &&
          positions.has(r.id)
        ) {
          L.marker(positions.get(r.id)!, {
            icon: L.divIcon({
              className: "centroid verified",
              html: textNode(r.name),
              iconSize: [12, 12],
            }),
          })
            .addTo(verifiedLabels)
            .on("click", () => choose(r.id));
        }
      }
      if (p.gps) {
        const [lat, lng, accuracy] = p.gps;
        L.circle([lat, lng], { radius: accuracy, interactive: false }).addTo(
          overlay,
        );
        L.circleMarker([lat, lng], {
          radius: 7,
          fillColor: "#165cea",
          color: "white",
          fillOpacity: 1,
          interactive: false,
        }).addTo(overlay);
      }
      if (p.focus && positions.has(p.focus))
        L.geoJSON(
          features.find((f) => f.id === p.focus)!,
          { interactive: false, style: { color: "#165cea", weight: 3 } },
        ).addTo(overlay);
      if (!p.admin) return;
      if (p.pick.coord) {
        const pts = [p.pick.coord, ...p.pick.trace];
        if (p.pick.node) pts.push(nodeCoords.get(p.pick.node)!);
        L.circleMarker(p.pick.coord, {
          color: "#c33d23",
          radius: 6,
          interactive: false,
        }).addTo(overlay);
        L.polyline(pts, {
          color: "#c33d23",
          interactive: false,
          dashArray: "4 4",
        }).addTo(overlay);
      }
      if (p.pick.mode === "trace")
        for (const [id, coord] of nodeCoords) {
          L.circleMarker(coord, {
            radius: 5,
            color: "#21499f",
            fillOpacity: 1,
            bubblingMouseEvents: false,
            className: "join-node",
          })
            .bindTooltip(id)
            .on("click", () =>
              p.setPick({ ...p.pick, node: id, mode: "browse" }),
            )
            .addTo(overlay);
        }
      if (p.pick.mode === "edges")
        for (const e of network.edges) {
          const reviewed = p.records.find((r) => r.id === e.id);
          L.polyline([nodeCoords.get(e.from)!, nodeCoords.get(e.to)!], {
            className: "review-edge",
            color: reviewed ? "#6046b1" : "#c48436",
            weight: 6,
            opacity: 0.7,
            bubblingMouseEvents: false,
          })
            .on("click", () => p.edge(e.id))
            .addTo(overlay);
        }
      if (p.preview.length)
        L.polyline(p.preview, {
          color: "#125deb",
          weight: 5,
          interactive: false,
        }).addTo(overlay);
    };
    actions.current = {
      redraw,
      focus(id: string) {
        const pos = positions.get(id);
        if (pos)
          map.setView(
            map.unproject(
              map.project(pos, 19).subtract([innerWidth > 760 ? 175 : 0, 0]),
              19,
            ),
            19,
            { animate: false },
          );
      },
    };
    redraw();
    return () => {
      resize.disconnect();
      map.remove();
    };
  }, []);
  const actions = useRef({ redraw: () => {}, focus: (_id: string) => {} });
  useEffect(
    () => actions.current.redraw(),
    [admin, records, focus, pick, gps, preview],
  );
  useEffect(() => {
    if (focus) actions.current.focus(focus);
  }, [focus]);
  useEffect(() => {
    if (gps) mapRef.current?.setView([gps[0], gps[1]], 18);
  }, [gps]);
  useEffect(() => {
    if (props.confirmed) mapRef.current?.setView(props.confirmed, 20);
  }, [props.confirmed]);
  return (
    <div className="map real-map">
      <div className="h-full" ref={host} />
      <div className="controls">
        <button title="Fit campus" onClick={() => fit.current()}>
          <Maximize />
        </button>
        <div>
          <button title="Zoom in" onClick={() => mapRef.current?.zoomIn()}>
            <Plus />
          </button>
          <button title="Zoom out" onClick={() => mapRef.current?.zoomOut()}>
            <Minus />
          </button>
        </div>
        <button title="Locate me" onClick={props.locate}>
          <Crosshair />
        </button>
      </div>
      <div className="legend">Dashed paths · Unverified</div>
    </div>
  );
}
