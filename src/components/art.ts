// Local illustration in the same coordinate space as the outdoor graph.
import { campus, nodes } from "../data";
function rect(
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  r = 2,
  stroke = "none",
) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}" stroke="${stroke}"/>`;
}
function building(
  x: number,
  y: number,
  w: number,
  h: number,
  color = "#e1dfda",
) {
  return (
    rect(x + 5, y + 9, w, h, "#64797135", 4) +
    rect(x, y + 5, w, h, "#adafae", 3) +
    rect(x, y, w, h, color, 3, "#bebfbd") +
    rect(x + 4, y + 4, w - 8, h - 8, "none", 1, "#ffffffaa") +
    rect(x + 9, y + 8, 10, 7, "#c1c4c3") +
    rect(x + 10, y + 7, 9, 6, "#f8f7f4")
  );
}
function block(x: number, y: number, w: number, h: number, color?: string) {
  return (
    building(x, y, w, 30, color) +
    building(x, y, 32, h, color) +
    building(x + w - 32, y, 32, h, color) +
    building(x + w / 2 - 17, y, 34, h * 0.68, color)
  );
}
export function illustration() {
  let seed = 103;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let s =
    '<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1800" viewBox="-600 -500 2400 1800">';
  s += rect(-600, -500, 2400, 1800, "#e9efdf");
  const xs = [-570, -300, 0, 285, 610, 915, 1200, 1500, 1770],
    ys = [-470, -120, 160, 395, 650, 900, 1270];
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++) {
      const x = xs[i] + 12,
        y = ys[j] + 12,
        w = xs[i + 1] - x - 12,
        h = ys[j + 1] - y - 12;
      s +=
        rect(x - 14, y - 14, w + 28, h + 28, "#fffefb", 23) +
        rect(x, y, w, h, "#d2e9c9", 16, "#d4dfcd");
      s += rect(x + 11, y + 11, w - 22, h - 22, "#e8efd9", 10);
      const central = i >= 2 && i <= 5 && j >= 1 && j <= 3;
      if (!central) {
        s += block(x + 60, y + 50, 145, 100);
        s += building(x + 60, y + h - 70, 130, 38);
      }
      for (let k = 0; k < 65; k++) {
        const tx = x + 7 + rand() * (w - 14),
          ty = y + 6 + rand() * (h - 12);
        if (tx > x + 38 && tx < x + w - 38 && ty > y + 35 && ty < y + h - 35)
          continue;
        const r = 4 + rand() * 5;
        s += `<circle cx="${tx + 2}" cy="${ty + 3}" r="${r}" fill="#83b88688"/><circle cx="${tx}" cy="${ty}" r="${r}" fill="${["#a8d8a3", "#b8dfaa", "#94cd99", "#b2dca0"][k % 4]}"/>`;
      }
    }
  for (const e of campus.edges.filter((e) => e.kind === "walk")) {
    const a = nodes[e.from],
      b = nodes[e.to];
    if (a.kind === "intersection" && b.kind === "intersection") continue;
    s += `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" fill="none" stroke="#fffefa" stroke-width="14"/>`;
  }
  for (const x of [285, 610, 915])
    for (const y of [160, 395, 650]) {
      s += `<circle cx="${x}" cy="${y}" r="26" fill="white"/><circle cx="${x}" cy="${y}" r="13" fill="#faf9f3" stroke="#ebeae3"/>`;
      for (const angle of [0, 90, 180, 270])
        for (let j = 0; j < 5; j++)
          s += `<g transform="rotate(${angle} ${x} ${y})">${rect(x - 9 + 4 * j, y + 31, 2, 7, "#dddeda", 0)}</g>`;
    }
  s +=
    block(386, 215, 181, 109, "#cad9ec") +
    building(434, 307, 94, 32, "#cad9ec") +
    building(330, 225, 32, 104) +
    building(697, 218, 148, 112, "#ded8e8") +
    building(682, 253, 178, 44, "#e7e1ef") +
    building(731, 309, 77, 30, "#ded8e8");
  for (const y of [214, 454])
    s += block(97, y, 110, 120, "#eadcd2") + building(43, y, 33, 119);
  s +=
    block(389, 453, 182, 121) +
    building(441, 550, 80, 39) +
    building(329, 467, 35, 112);
  s +=
    building(338, 42, 93, 67, "#f1ddc7") +
    building(460, 14, 94, 91) +
    block(693, -11, 169, 121);
  s +=
    building(988, 440, 72, 139) +
    building(968, 473, 137, 60) +
    block(995, 226, 143, 110);
  s += rect(655, 437, 212, 152, "#e7baa2", 76);
  for (let i = 5; i <= 15; i += 5)
    s += rect(
      655 + i,
      437 + i,
      212 - 2 * i,
      152 - 2 * i,
      "none",
      76 - i,
      "#fff8e9",
    );
  s +=
    rect(676, 458, 170, 110, "#99d49a", 55) +
    rect(701, 473, 120, 80, "none", 0, "white") +
    rect(760, 473, 1, 80, "white") +
    '<circle cx="761" cy="513" r="16" stroke="white" fill="none"/>';
  for (const x of [701, 805]) s += rect(x, 494, 16, 38, "none", 0, "white");
  s += building(548, 736, 50, 30) + building(622, 736, 50, 30);
  return s + "</svg>";
}
