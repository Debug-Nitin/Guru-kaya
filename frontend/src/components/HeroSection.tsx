import parashuramWarrior from '../assets/parashuram-warrior.svg'
import './HeroSection.css'

export function HeroSection() {
  return (
    <section className="gk-hero" aria-label="Guru Kaya introduction">
      <div className="gk-hero-art">
        <img
          src={parashuramWarrior}
          alt="Illustration of Guru Parashuram holding his Parashu battle axe"
          className="gk-warrior-img"
          width={380}
          height={480}
        />
      </div>

      <div className="gk-hero-copy">
        <h1 className="gk-hero-title">
          Awaken Your
          <br />
          Inner Warrior
        </h1>
        <p className="gk-hero-subtitle">Train Like the Legend</p>
        <div className="gk-hero-accent" aria-hidden="true" />
      </div>
    </section>
  )
}
