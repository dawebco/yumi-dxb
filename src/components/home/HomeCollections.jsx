import { LineReveal, MagneticLink, Reveal } from "./Motion";
import { tryOn } from "./stage/tryOn";
import Figure from "./Figure";
import Spread from "./Spread";
import noirImg from "../../assets/images/home/set-noir.webp";
import lilacImg from "../../assets/images/home/set-lilac.webp";
import ivoryImg from "../../assets/images/home/set-ivory.webp";
import oliveImg from "../../assets/images/home/set-olive.webp";
import navyImg from "../../assets/images/home/set-navy.webp";
import satinGoldImg from "../../assets/images/home/satin-gold.webp";
import satinPairImg from "../../assets/images/home/satin-pair.webp";
import roseImg from "../../assets/images/home/set-rose.webp";
import monochromeImg from "../../assets/images/home/kaftan-monochrome.webp";
import kaftanBloomImg from "../../assets/images/home/look-kaftan-bloom.webp";
import orchidImg from "../../assets/images/home/kaftan-orchid.webp";
import satinGoldDepth from "../../assets/images/home/depth/satin-gold.webp";
import satinPairDepth from "../../assets/images/home/depth/satin-pair.webp";
import roseDepth from "../../assets/images/home/depth/set-rose.webp";
import monochromeDepth from "../../assets/images/home/depth/kaftan-monochrome.webp";
import kaftanBloomDepth from "../../assets/images/home/depth/look-kaftan-bloom.webp";
import orchidDepth from "../../assets/images/home/depth/kaftan-orchid.webp";

// Every photograph is shown whole: frames follow each photo's proportions.
const LINEUP = [
  { src: noirImg, width: 1000, height: 1777, alt: "Woman in a black co-ord set with a dusky floral print" },
  { src: lilacImg, width: 1000, height: 1777, alt: "Woman in a lilac floral kurta with straight lilac trousers" },
  { src: ivoryImg, width: 1000, height: 1777, alt: "Woman in an ivory kurta with brown and grey flowers and white trousers" },
  { src: oliveImg, width: 1000, height: 1777, alt: "Woman in an olive printed kurta with zigzag-print trousers" },
  { src: navyImg, width: 1000, height: 1777, alt: "Woman in a navy block-print co-ord set" },
];

const EVERYDAY = [
  { src: roseImg, depth: roseDepth, focus: 0.4902, width: 1100, height: 1649, alt: "Woman seated by a wooden chair in a pink and coral floral co-ord set" },
  { src: monochromeImg, depth: monochromeDepth, focus: 0.7412, width: 1092, height: 1440, alt: "Woman in a black and ivory printed kaftan" },
];

// `rail` adds a second button that opens the fitting room on that rail.
function Heading({ id, eyebrow, title, to, label, rail }) {
  return (
    <>
      <Reveal as="p" className="yh-eyebrow">
        {eyebrow}
      </Reveal>
      <LineReveal id={id} className="yh-h2" lines={[title]} />
      <Reveal delay={0.2} y={12} className="yh-ctas">
        <MagneticLink to={to} className="yh-cta" aria-label={label}>
          Explore
        </MagneticLink>
        {rail && (
          <button type="button" className="yh-cta" onClick={() => tryOn(rail)}>
            Try them on
          </button>
        )}
      </Reveal>
    </>
  );
}

/**
 * Collections, each composed differently, as in a magazine:
 * a full-width line-up, an asymmetric pair, a wide spread set to the
 * right, and a mirrored pair.
 */
export default function HomeCollections() {
  return (
    <div className="yh-collections">
      {/* Co-ord sets: five looks in a row, full width */}
      <section className="yh-lineup" aria-labelledby="yh-col-coord">
        <Spread panels={LINEUP} lead={1} mobile="swipe" label="Co-ord sets: five looks" />
        <div className="yh-lineup__caption">
          <Heading
            id="yh-col-coord"
            eyebrow="Collection"
            title="Co-ord sets"
            to="/coord-sets"
            label="Explore co-ord sets"
            rail="coord"
          />
        </div>
      </section>

      {/* The Satin Edit: large photo to the left, a smaller one set lower right */}
      <section className="yh-pair yh-pair--left" aria-labelledby="yh-col-satin">
        <Figure
          className="yh-pair__large"
          src={satinGoldImg}
          depth={satinGoldDepth}
          focus={0.6078}
          width={1181}
          height={1332}
          alt="Woman seated on a warm stone floor in a black satin kaftan printed with gold baroque scrolls"
        />
        <div className="yh-pair__text">
          <Heading
            id="yh-col-satin"
            eyebrow="Collection"
            title="The Satin Edit"
            to="/search?q=satin"
            label="Explore the Satin Edit"
          />
        </div>
        <Figure
          className="yh-pair__small"
          src={satinPairImg}
          depth={satinPairDepth}
          focus={0.2235}
          width={1000}
          height={1280}
          delay={0.1}
          alt="Two women in satin kaftans, one in a pink marble print and one in lavender ombre, beside a draped yellow cloth"
        />
      </section>

      {/* Everyday Comfort: a wide spread set to the right of its title */}
      <section className="yh-offset" aria-labelledby="yh-col-everyday">
        <div className="yh-offset__text">
          <Heading
            id="yh-col-everyday"
            eyebrow="Collection"
            title="Everyday Comfort"
            to="/nightwear"
            label="Explore Everyday Comfort"
          />
        </div>
        <Spread className="yh-offset__spread" panels={EVERYDAY} mobile="stack" />
      </section>

      {/* The Kaftan Collection: the pair, mirrored */}
      <section className="yh-pair yh-pair--right" aria-labelledby="yh-col-kaftan">
        <Figure
          className="yh-pair__large"
          src={kaftanBloomImg}
          depth={kaftanBloomDepth}
          focus={0.3529}
          width={1084}
          height={1451}
          alt="Woman in a black kaftan with large cream flowers and fluted sleeves, beneath a dark branch"
        />
        <div className="yh-pair__text">
          <Heading
            id="yh-col-kaftan"
            eyebrow="Collection"
            title="The Kaftan Collection"
            to="/kaftans"
            label="Explore the Kaftan Collection"
            rail="kaftan"
          />
        </div>
        <Figure
          className="yh-pair__small"
          src={orchidImg}
          depth={orchidDepth}
          focus={0.7412}
          width={1000}
          height={1319}
          delay={0.1}
          alt="Woman in an ivory kaftan with a bold orchid-purple print"
        />
      </section>
    </div>
  );
}
