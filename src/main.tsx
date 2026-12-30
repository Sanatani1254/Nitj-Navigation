import "@fontsource-variable/inter/index.css";
import "leaflet/dist/leaflet.css";
import "./style.css";
const demo = new URLSearchParams(location.search).get("demo") === "1";
(demo ? import("./Demo") : import("./Campus")).catch((error) => {
  console.error(error);
  document.getElementById("root")!.textContent =
    "Campus data unavailable. Check the data version or reload.";
});
