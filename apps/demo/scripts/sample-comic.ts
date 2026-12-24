const ink = "#1b2333";
const paper = "#fffdf6";
const sky = "#bfe3ea";
const sea = "#4f9fb0";
const grass = "#8fbf7a";
const red = "#e4572e";
const yellow = "#ffd166";
const sand = "#f3d9c0";
const night = "#2b3a67";
const skin = "#f6cfa8";
const fur = "#6b7a99";

type Point = readonly [x: number, y: number];

const rect = (
  [x, y]: Point,
  [width, height]: Point,
  fill: string,
  stroke = 0
) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" stroke-width="${stroke}"/>`;

const circle = ([x, y]: Point, radius: number, fill: string, stroke = 0) =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke-width="${stroke}"/>`;

const filledPath = (d: string, fill: string, stroke = 4) =>
  `<path d="${d}" fill="${fill}" stroke-width="${stroke}"/>`;

const line = (d: string, width: number, color = ink) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;

/** Lines of lettering, centred on a point unless anchored to one side. */
const lettering = (
  lines: readonly string[],
  [x, y]: Point,
  size: number,
  anchor: "start" | "middle" | "end" = "middle"
) =>
  lines
    .map((text, index) => {
      const baseline =
        y + (index - (lines.length - 1) / 2) * size * 1.2 + size * 0.35;

      return `<text x="${x}" y="${baseline.toFixed(1)}" font-size="${size}" text-anchor="${anchor}">${text}</text>`;
    })
    .join("\n");

/** A speech balloon whose tail points at the speaker. */
const balloon = (
  lines: readonly string[],
  [x, y]: Point,
  [tipX, tipY]: Point
) => {
  const radiusX = 145;
  const radiusY = 50;
  const angle = Math.atan2((tipY - y) / radiusY, (tipX - x) / radiusX);

  const [start, end] = [angle + 0.16, angle - 0.16].map(
    (side) =>
      `${(x + radiusX * Math.cos(side)).toFixed(1)} ${(y + radiusY * Math.sin(side)).toFixed(1)}`
  );

  return [
    filledPath(
      `M${start}A${radiusX} ${radiusY} 0 1 1 ${end}L${tipX} ${tipY}Z`,
      paper,
      3
    ),
    lettering(lines, [x, y], 21),
  ].join("\n");
};

/** A framed panel. A nested `svg` clips the drawing to the frame. */
const panel = (
  [x, y]: Point,
  [width, height]: Point,
  background: string,
  drawing: readonly string[]
) =>
  [
    `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">`,
    rect([x, y], [width, height], background),
    ...drawing,
    "</svg>",
    // The frame is drawn inside the panel, so that a panel on the edge of the
    // page keeps its whole line.
    rect([x + 2.5, y + 2.5], [width - 5, height - 5], "none", 5),
  ].join("\n");

const place = ([x, y]: Point, scale: number, drawing: readonly string[]) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">\n${drawing.join("\n")}\n</g>`;

/** The girl, standing on a point, with one hand held out. */
const girl = (at: Point, scale: number, [handX, handY]: Point) =>
  place(at, scale, [
    line("M-14 -46V0H-24M14 -46V0H24", 9),
    filledPath("M-24 -112L-40 -42H40L24 -112Z", red),
    line(`M-22 -104L-46 -70M22 -104L${handX} ${handY}`, 8),
    circle([handX, handY], 7, skin, 3),
    filledPath("M-46 -150C-58 -230 58 -230 46 -150L52 -122H-52Z", ink),
    circle([0, -148], 38, skin, 4),
    filledPath("M-37 -160Q0 -205 37 -160Z", ink),
    circle([-10, -146], 4.5, ink),
    circle([18, -146], 4.5, ink),
    line("M-6 -130Q4 -120 14 -130", 3),
  ]);

/** The cat, sitting on a point. */
const cat = (at: Point, scale: number) =>
  place(at, scale, [
    line("M26 -6C70 -4 66 -50 50 -58", 13),
    filledPath("M-30 0C-34 -44 -22 -80 0 -80S34 -44 30 0Z", fur),
    filledPath(
      "M-30 -96L-26 -122L-8 -108H8L26 -122L30 -96C36 -62 -36 -62 -30 -96Z",
      fur
    ),
    circle([-11, -90], 4, ink),
    circle([11, -90], 4, ink),
    line("M-16 -78L-40 -82M-16 -74L-40 -70M16 -78L40 -82M16 -74L40 -70", 1.5),
  ]);

const kite = (at: Point, scale: number) =>
  place(at, scale, [
    line("M0 70c-20 20 20 34 0 54s16 30 0 50", 3),
    filledPath("M0 -80L52 -14L0 70L-52 -14Z", yellow),
    filledPath("M0 -80L52 -14H0ZM0 70L-52 -14H0Z", red),
  ]);

const stars = (count: number, width: number) =>
  Array.from({ length: count }, (_, index) =>
    circle([(index * 397) % width, (index * 211) % 600], 1 + (index % 3), paper)
  ).join("\n");

const openingPage = [
  lettering(["THE LONG STRING"], [400, 70], 64),
  lettering(["A SHORT COMIC FOR CHECKING A READER"], [400, 122], 20),
  panel([40, 150], [720, 430], sky, [
    rect([40, 470], [720, 110], sea),
    filledPath("M30 540C200 400 420 420 770 520V590H30Z", grass),
    girl([330, 500], 1.15, [60, -128]),
    kite([420, 295], 0.75),
    cat([560, 520], 0.95),
    balloon(["THE WIND IS UP!", "TODAY'S THE DAY."], [200, 215], [285, 310]),
  ]),
  panel([40, 600], [350, 360], sand, [
    cat([215, 1000], 2.1),
    balloon(["IS THAT STRING", "LONG ENOUGH?"], [215, 670], [215, 740]),
  ]),
  panel([410, 600], [350, 360], yellow, [
    girl([570, 1090], 1.75, [70, -120]),
    balloon(["ONE WAY", "TO FIND OUT."], [585, 665], [585, 735]),
  ]),
];

const edgesPage = [
  panel([20, 20], [440, 440], sky, [
    filledPath("M10 420Q240 340 470 420V470H10Z", grass),
    girl([170, 410], 1.2, [66, -190]),
    kite([395, 95], 0.6),
    line("M249 182L395 137", 1.5),
    lettering(["RUN!"], [340, 310], 68),
  ]),
  panel([480, 20], [300, 440], sand, [
    line(
      Array.from(
        { length: 12 },
        (_, index) => `M560 ${215 + index * 13}q70 16 140 0`
      ).join(""),
      2
    ),
    filledPath("M548 195H712V212H548ZM548 372H712V389H548Z", red),
    line("M700 195L780 60", 1.5),
    lettering(["WHIRRRR"], [615, 145], 38),
    lettering(["(TICK TICK TICK)"], [630, 425], 15),
  ]),
  panel([0, 480], [800, 520], sky, [
    rect([0, 820], [800, 180], sea),
    filledPath("M-10 900Q300 800 810 930V1010H-10Z", grass),
    girl([300, 890], 1.1, [60, -185]),
    cat([450, 895], 0.85),
    line("M366 686L800 520", 1.5),
    balloon(["IT'S STILL", "CLIMBING!"], [160, 610], [258, 690]),
    balloon(["SO IS", "THE BILL."], [640, 770], [490, 815]),
    lettering(["THIS LINE STARTS AT THE LEFT EDGE."], [12, 502], 18, "start"),
    lettering(["AND THIS ONE STOPS AT THE RIGHT EDGE."], [788, 978], 18, "end"),
  ]),
];

/** One drawing, 1600 units wide, which pages 3 and 4 each show a half of. */
const spreadDrawing = [
  rect([0, 0], [1600, 1000], night),
  stars(70, 1600),
  circle([800, 330], 210, "#d9942b", 4),
  circle([730, 270], 34, "#c17f1f"),
  circle([850, 400], 50, "#c17f1f"),
  rect([0, 700], [1600, 300], sea),
  line("M0 700H1600M620 740H980M590 775H1010M560 815H1040", 1.5, paper),
  filledPath("M-10 830Q260 720 560 1010H-10Z", grass),
  girl([210, 815], 1.1, [66, -150]),
  cat([85, 830], 0.85),
  kite([1390, 215], 1),
  line("M283 650Q820 560 1390 285", 1.5, paper),
  // The mast stands on the gutter, half of its width on either page.
  line("M800 905V770", 3),
  filledPath("M806 775L880 890H806ZM794 795L730 890H794Z", paper, 3),
  filledPath("M700 905H900L866 950H734Z", red),
  balloon(["LOOK! IT WENT", "PAST THE MOON!"], [330, 520], [235, 615]),
  balloon(["AHOY! IS THIS", "YOUR STRING?"], [1240, 850], [905, 900]),
];

const bleedPage = [
  panel([0, 0], [800, 435], night, [
    stars(30, 800),
    filledPath("M-10 400Q400 300 810 400V445H-10Z", grass),
    girl([420, 385], 1.15, [66, -170]),
    cat([270, 385], 0.95),
    line("M496 189L800 20", 1.5, paper),
    lettering(["MUCH LATER..."], [12, 24], 20, "start").replace(
      "<text",
      `<text fill="${paper}"`
    ),
    balloon(["HOW DO WE GET", "IT BACK DOWN?"], [190, 170], [262, 262]),
  ]),
  panel([0, 455], [390, 545], yellow, [
    girl([195, 1100], 1.9, [70, -130]),
    balloon(["SAME WAY", "IT WENT UP."], [195, 545], [195, 655]),
  ]),
  panel([410, 455], [390, 260], sand, [
    cat([605, 830], 1.8),
    balloon(["I WAS AFRAID", "OF THAT."], [605, 525], [605, 605]),
  ]),
  panel(
    [410, 735],
    [390, 265],
    sky,
    [62, 48, 34, 22, 13, 8].map((size, index) =>
      lettering(["WIND"], [605, [790, 850, 897, 930, 952, 967][index]], size)
    )
  ),
];

const closingPage = [
  panel([40, 40], [720, 620], "#f7b267", [
    circle([600, 420], 90, yellow),
    rect([40, 430], [720, 230], sea),
    filledPath("M30 540Q400 430 770 560V670H30Z", grass),
    kite([200, 440], 0.8),
    line("M200 496Q300 600 398 492", 1.5),
    girl([330, 570], 1.3, [52, -60]),
    cat([500, 575], 1.1),
    balloon(["SAME TIME", "TOMORROW?"], [215, 135], [300, 275]),
    balloon(["BRING A", "SHORTER STRING."], [590, 215], [505, 435]),
  ]),
  panel([40, 680], [720, 170], sky, [
    line("M40 700L760 830", 1),
    line("M40 830L760 700", 2),
    line("M40 765H760", 3),
  ]),
  lettering(["THE END"], [400, 920], 58),
];

/** The drawing of each page, and where on it the page starts. */
const pages = [
  { drawing: openingPage, left: 0 },
  { drawing: edgesPage, left: 0 },
  { drawing: spreadDrawing, left: 0 },
  { drawing: spreadDrawing, left: 800 },
  { drawing: bleedPage, left: 0 },
  { drawing: closingPage, left: 0 },
];

/** Wraps a drawing in an SVG document, twice as large as its coordinates. */
const drawDocument = (
  drawing: readonly string[],
  left: number,
  width: number
): string =>
  [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="2000" viewBox="${left} 0 ${width} 1000">`,
    rect([left, 0], [width, 1000], paper),
    `<g fill="${ink}" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">`,
    `<style>text { font-family: "Comic Sans MS", "Comic Neue", sans-serif; font-weight: 700; stroke: none; }</style>`,
    ...drawing,
    "</g>",
    "</svg>",
    "",
  ].join("\n");

/** Draws the sample comic, one SVG document for each page. */
export const drawSampleComic = (): string[] =>
  pages.map(({ drawing, left }) => drawDocument(drawing, left, 800));

/** Draws pages 3 and 4 as the one landscape page they are halves of. */
export const drawSampleComicSpread = (): string =>
  drawDocument(spreadDrawing, 0, 1600);
