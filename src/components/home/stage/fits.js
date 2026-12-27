import ivory from "../../../assets/images/home/stage/fit-ivory.webp";
import ivoryPrint from "../../../assets/images/home/stage/print-ivory.webp";
import lilac from "../../../assets/images/home/stage/fit-lilac.webp";
import lilacPrint from "../../../assets/images/home/stage/print-lilac.webp";
import noir from "../../../assets/images/home/stage/fit-noir.webp";
import noirPrint from "../../../assets/images/home/stage/print-noir.webp";
import olive from "../../../assets/images/home/stage/fit-olive.webp";
import olivePrint from "../../../assets/images/home/stage/print-olive.webp";
import navy from "../../../assets/images/home/stage/fit-navy.webp";
import navyPrint from "../../../assets/images/home/stage/print-navy.webp";
import vine from "../../../assets/images/home/stage/fit-vine.webp";
import vinePrint from "../../../assets/images/home/stage/print-vine.webp";
import maroon from "../../../assets/images/home/stage/fit-maroon.webp";
import maroonPrint from "../../../assets/images/home/stage/print-maroon.webp";
import paisley from "../../../assets/images/home/stage/fit-paisley.webp";
import paisleyPrint from "../../../assets/images/home/stage/print-paisley.webp";
import palm from "../../../assets/images/home/stage/fit-palm.webp";
import palmPrint from "../../../assets/images/home/stage/print-palm.webp";
import orchid from "../../../assets/images/home/stage/fit-orchid.webp";
import orchidPrint from "../../../assets/images/home/stage/print-orchid.webp";

/**
 * The fitting room's rail. Every outfit is the shop's own photograph of the
 * model wearing it, cut out of its backdrop; nothing is drawn or recoloured.
 *
 * To rename an outfit, change `name`. To send "See this outfit" to a product
 * page instead of the collection, set `to` (for example "/product/abc123").
 *
 * `box` places the photo on the podium in metres: left, bottom, width, height.
 * `pins` mark details: x and y are shares of the photo, `side` is where the
 * words sit on a wide screen.
 */
const coordPins = (neck, sleeve, hem, trousers) => [
  { x: 0.511, y: 0.238, side: "right", label: neck },
  { x: 0.168, y: 0.43, side: "left", label: sleeve },
  { x: 0.77, y: 0.62, side: "right", label: hem },
  { x: 0.34, y: 0.8, side: "left", label: trousers },
];

const kaftanPins = [
  { x: 0.52, y: 0.205, side: "right", label: "V neckline" },
  { x: 0.175, y: 0.3, side: "left", label: "Wide, elbow-length sleeves" },
  { x: 0.72, y: 0.66, side: "right", label: "Falls straight from the shoulder" },
  { x: 0.36, y: 0.9, side: "left", label: "Ankle length" },
];

export const RAILS = [
  {
    id: "coord",
    label: "Co-ord sets",
    to: "/coord-sets",
    box: { x: -0.35066, y: -0.01763, w: 0.68565, h: 1.75918 },
    ratio: 700 / 1796,
    fits: [
      { id: "ivory", name: "Ivory floral co-ord set", src: ivory, print: ivoryPrint, pins: coordPins("Notched neckline", "Long flared sleeves", "Side slits", "Straight trousers, pressed crease") },
      { id: "lilac", name: "Lilac floral co-ord set", src: lilac, print: lilacPrint, pins: coordPins("V neckline", "Long flared sleeves", "Side slits", "Plain lilac trousers") },
      { id: "noir", name: "Black floral co-ord set", src: noir, print: noirPrint, pins: coordPins("V neckline", "Long flared sleeves", "Side slits", "Matching printed trousers") },
      { id: "olive", name: "Olive floral co-ord set", src: olive, print: olivePrint, pins: coordPins("V neckline", "Long flared sleeves", "Side slits", "Zigzag-print trousers") },
      { id: "navy", name: "Navy block-print co-ord set", src: navy, print: navyPrint, pins: coordPins("Band collar, open at the front", "Three-quarter sleeves", "Curved hem, side slits", "Matching printed trousers") },
    ],
  },
  {
    id: "kaftan",
    label: "Kaftans",
    to: "/kaftans",
    box: { x: -0.31597, y: -0.03058, w: 0.62175, h: 1.7786 },
    ratio: 488 / 1396,
    fits: [
      { id: "vine", name: "Blue vine kaftan", src: vine, print: vinePrint, pins: kaftanPins },
      { id: "maroon", name: "Maroon palm kaftan", src: maroon, print: maroonPrint, pins: kaftanPins },
      { id: "paisley", name: "Monochrome paisley kaftan", src: paisley, print: paisleyPrint, pins: kaftanPins },
      { id: "palm", name: "Blue palm kaftan", src: palm, print: palmPrint, pins: kaftanPins },
      { id: "orchid", name: "Orchid print kaftan", src: orchid, print: orchidPrint, pins: kaftanPins },
    ],
  },
];

export const FITS = RAILS.flatMap((rail) => rail.fits.map((fit) => ({ ...fit, rail })));
