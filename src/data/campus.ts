import raw from "../../mapping/2026-12-30/campus_osm.geojson?raw";
import { loadPack } from "./pack";
export const { features, byId, boundary, candidate } = loadPack(raw);
