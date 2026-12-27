import { LineReveal, MagneticLink, Reveal } from "./Motion";
import Figure from "./Figure";
import sistersImg from "../../assets/images/home/look-sisters.webp";
import sistersDepth from "../../assets/images/home/depth/look-sisters.webp";

/** Our story: a split page, text on the left, the two sisters on the right. */
export default function HomeStory() {
  return (
    <section className="yh-story" id="our-story" aria-labelledby="yh-story-title">
      <div className="yh-story__text">
        <Reveal as="p" className="yh-eyebrow">
          Our story
        </Reveal>
        <LineReveal
          id="yh-story-title"
          className="yh-h1"
          lines={["Two sisters.", <em key="v">One vision.</em>, "A world of comfort."]}
        />
        <Reveal as="p" className="yh-body yh-story__body" delay={0.15}>
          Born from a shared dream, YUMI is a sister-founded fashion label
          creating thoughtfully designed nightwear, made with care from fabric
          to final stitch.
        </Reveal>
        <Reveal delay={0.25}>
          <MagneticLink to="/our-story" className="yh-cta">
            Read our story
          </MagneticLink>
        </Reveal>
      </div>

      <Figure
        className="yh-story__image"
        src={sistersImg}
        depth={sistersDepth}
        focus={0.5176}
        width={1084}
        height={1451}
        alt="Two women in YUMI co-ord sets, one in a black floral print and one in teal with ivory blooms, beside a woven stool beneath a dark branch"
      />
    </section>
  );
}
