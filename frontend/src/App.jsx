import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import {
  Menu, X, Heart, ArrowRight, BookOpen, Users,
  Trophy, HandHeart, Star, Sparkles, GraduationCap,
  Palette, Music, ChevronDown, Send, CheckCircle, AlertCircle
} from 'lucide-react'
import './App.css'
import Admin from './Admin'
import aboutImage from './assets/about.jpeg'
import homeHeroImage from './assets/homepagehero.jpeg'
import logoImage from './assets/logo.jpeg'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5044/api'

const programmes = [
  {
    number: '01',
    title: 'Academic Support',
    description: 'A place to learn, ask questions, get help with schoolwork and discover the joy of learning.',
    icon: BookOpen,
    colour: 'blue',
  },
  {
    number: '02',
    title: 'Life Skills',
    description: 'Building confidence, communication, leadership and the everyday skills that help young people thrive.',
    icon: Users,
    colour: 'red',
  },
  {
    number: '03',
    title: 'Sports & Recreation',
    description: 'Making room for movement, teamwork, creativity and the fun of being young.',
    icon: Trophy,
    colour: 'blue',
  },
  {
    number: '04',
    title: 'Community Projects',
    description: 'Bringing young people and their community together to make a positive difference.',
    icon: HandHeart,
    colour: 'red',
  },
]

const fadeUp = {
  hidden: { opacity: 0, y: 35 },
  visible: { opacity: 1, y: 0 },
}

function Reveal({ children, className = '', delay = 0 }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: reduceMotion ? 0 : 0.65,
        delay: reduceMotion ? 0 : delay,
        ease: 'easeOut',
      }}
    >
      {children}
    </motion.div>
  )
}

function Logo() {
  return (
    <a href="#home" className="brand" aria-label="Mpumelelo Youth Centre home">
      <img className="brand-logo" src={logoImage} alt="Mpumelelo Youth Movement" />
      <span className="brand-name">
        MPUMELELO
        <small>YOUTH CENTRE</small>
      </span>
    </a>
  )
}

function EventCard({ event }) {
  return (
    <article className="event-card">
      {event.hasCoverImage && (
        <img
          className="event-card-image"
          src={`${API_BASE_URL}/events/${event.id}/cover-image`}
          alt={`${event.title} event`}
          loading="lazy"
        />
      )}

      <div className="event-card-content">
        <span className="event-card-date">
          {new Date(event.eventDate).toLocaleDateString('en-ZA', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          })}
        </span>

        <h3>{event.title}</h3>
        <p>{event.description}</p>

        {event.location && (
          <span className="event-card-location">{event.location}</span>
        )}
      </div>
    </article>
  )
}

function GalleryCard({ image }) {
  return (
    <article className="gallery-card">
      {image.hasImage ? (
        <img
          className="gallery-card-image"
          src={`${API_BASE_URL}/gallery/${image.id}/image`}
          alt={image.caption || 'Mpumelelo Youth Centre community moment'}
          loading="lazy"
        />
      ) : (
        <div className="gallery-image-placeholder">
          <ImagePlaceholder label="PHOTO COMING SOON" />
        </div>
      )}

      {image.caption && (
        <div className="gallery-card-caption">
          <p>{image.caption}</p>
          {image.eventId && <small>Event photo</small>}
        </div>
      )}
    </article>
  )
}

function ViewAllModal({ title, description, onClose, children }) {
  const closeButtonRef = useRef(null)

  useEffect(() => {
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'Tab') {
        event.preventDefault()
        closeButtonRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [onClose])

  return (
    <motion.div
      className="view-all-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <motion.section
        className="view-all-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-all-title"
        aria-describedby="view-all-description"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.2 }}
      >
        <header className="view-all-header">
          <div>
            <span className="section-label">MPUMELELO YOUTH CENTRE</span>
            <h2 id="view-all-title">{title}</h2>
            <p id="view-all-description">{description}</p>
          </div>
          <button
            ref={closeButtonRef}
            className="view-all-close"
            type="button"
            onClick={onClose}
            aria-label={`Close ${title.toLowerCase()}`}
          >
            <X size={21} />
          </button>
        </header>
        <div className="view-all-content">{children}</div>
      </motion.section>
    </motion.div>
  )
}

function ImagePlaceholder({ label, className = '' }) {
  return (
    <div className={`image-placeholder ${className}`}>
      <div className="image-placeholder-inner">
        <div className="placeholder-icon">✳</div>
        <span>{label}</span>
        <small>Image to be added</small>
      </div>
    </div>
  )
}

function PublicSite() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeModal, setActiveModal] = useState(null)

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    subject: '',
    message: '',
  })

  const [formStatus, setFormStatus] = useState('idle')
  const [formFeedback, setFormFeedback] = useState('')

  const [events, setEvents] = useState([])
  const [eventsLoading, setEventsLoading] = useState(true)
  const [eventsError, setEventsError] = useState('')

  const [gallery, setGallery] = useState([])
  const [galleryLoading, setGalleryLoading] = useState(true)
  const [galleryError, setGalleryError] = useState('')

  useEffect(() => {
    async function loadEvents() {
      try {
        const response = await fetch(`${API_BASE_URL}/events`)

        if (!response.ok) {
          throw new Error('Unable to load events right now.')
        }

        const data = await response.json()
        setEvents(Array.isArray(data) ? data : [])
      } catch (error) {
        setEventsError(
          error.message === 'Failed to fetch'
            ? 'Events are temporarily unavailable. Please try again later.'
            : error.message
        )
      } finally {
        setEventsLoading(false)
      }
    }

    loadEvents()
  }, [])

  useEffect(() => {
    async function loadGallery() {
      try {
        const response = await fetch(`${API_BASE_URL}/gallery`)

        if (!response.ok) {
          throw new Error('Unable to load gallery images right now.')
        }

        const data = await response.json()
        setGallery(Array.isArray(data) ? data : [])
      } catch (error) {
        setGalleryError(
          error.message === 'Failed to fetch'
            ? 'Gallery images are temporarily unavailable. Please try again later.'
            : error.message
        )
      } finally {
        setGalleryLoading(false)
      }
    }

    loadGallery()
  }, [])

  const now = new Date()

  const upcomingEvents = events
    .filter(event => new Date(event.eventDate) >= now)
    .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate))

  const pastEvents = events
    .filter(event => new Date(event.eventDate) < now)
    .sort((a, b) => new Date(b.eventDate) - new Date(a.eventDate))

  const displayedEvents = upcomingEvents.length > 0
    ? upcomingEvents
    : pastEvents
  const allEvents = [...upcomingEvents, ...pastEvents]
  const initialEvents = displayedEvents.slice(0, 3)
  const initialGallery = gallery.slice(0, 3)

  const closeMenu = () => setMenuOpen(false)

  const handleFieldChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleContactSubmit = async (event) => {
    event.preventDefault()

    if (formStatus === 'submitting') return

    setFormStatus('submitting')
    setFormFeedback('')

    try {
      const response = await fetch(`${API_BASE_URL}/contactmessages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (!response.ok) {
        let errorMessage =
          result.title || 'Please check your details and try again.'

        if (result.errors) {
          const validationMessages = Object.values(result.errors)
            .flat()
            .filter(Boolean)

          if (validationMessages.length > 0) {
            errorMessage = validationMessages.join(' ')
          }
        }

        throw new Error(errorMessage)
      }

      setFormStatus('success')
      setFormFeedback(
        result.message || 'Your message has been submitted successfully.'
      )

      setFormData({
        fullName: '',
        email: '',
        subject: '',
        message: '',
      })
    } catch (error) {
      setFormStatus('error')

      setFormFeedback(
        error.message === 'Failed to fetch'
          ? 'Unable to connect right now. Please try again shortly.'
          : error.message
      )
    }
  }

  return (
    <div className="site-wrapper">
      <div className="announcement">
        <Sparkles size={13} />
        <span>Big dreams begin in small spaces. Welcome to Mpumelelo!</span>
        <Sparkles size={13} />
      </div>

      <header className="navbar">
        <Logo />

        <button
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
          {[
            ['Home', '#home'],
            ['Our Story', '#about'],
            ['What We Do', '#programmes'],
            ['Events', '#events'],
            ['Gallery', '#gallery'],
            ['Get Involved', '#involved'],
            ['Contact', '#contact'],
          ].map(([label, link]) => (
            <a href={link} key={label} onClick={closeMenu}>
              {label}
            </a>
          ))}
          <a href="#involved" className="nav-support" onClick={closeMenu}>
            <Heart size={15} fill="currentColor" /> Support Us
          </a>
        </nav>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-doodle doodle-star"><Star /></div>
          <div className="hero-doodle doodle-sparkle"><Sparkles /></div>

          <div className="hero-content">
            <motion.div
              className="hero-copy"
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <span className="eyebrow">
                <span className="eyebrow-line" />
                A PLACE TO BELONG
              </span>

              <h1 className="chalk-heading">
                Together
                <span className="chalk-red">we grow,</span>
                together
                <span className="chalk-underline">we rise!</span>
              </h1>

              <p className="hero-description">
                A welcoming space where young people can learn,
                connect, discover their potential and build
                brighter futures.
              </p>

              <div className="hero-actions">
                <a href="#about" className="button-primary">
                  Discover our story <ArrowRight size={17} />
                </a>
                <a href="#involved" className="button-outline">
                  Get involved <Heart size={16} />
                </a>
              </div>

              <div className="hero-note">
                <span className="note-dot" />
                Every young person. Every dream. Every day.
              </div>
            </motion.div>

            <motion.div
              className="hero-visual"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.2 }}
            >
              <div className="paint-frame">
                <img
                  className="hero-image"
                  src={homeHeroImage}
                  alt="Mpumelelo Youth Movement members gathered outside the centre"
                />
              </div>

              <motion.div
                className="hero-sticker"
                animate={{ rotate: [3, -3, 3] }}
                transition={{ duration: 4, repeat: Infinity }}
              >
                Our future
                <br />
                starts here!
                <Heart size={23} />
              </motion.div>

              <Star className="visual-star" />
            </motion.div>
          </div>

          <a href="#about" className="scroll-cue" aria-label="Scroll to our story">
            <ChevronDown size={23} />
          </a>
        </section>

        <section className="about-section paper-section" id="about">
          <div className="section-label">
            <span>01</span> GET TO KNOW US
          </div>

          <div className="about-grid">
            <Reveal className="about-photo-wrap">
              <img
                className="about-image"
                src={aboutImage}
                alt="Young people gathered around a table studying together"
              />
              <div className="tape tape-blue" />
              <div className="photo-caption">A community full of possibility ✳</div>
            </Reveal>

            <Reveal className="about-copy" delay={0.15}>
              <h2 className="hand-heading">
                Who We Are
                <span className="hand-underline red-line" />
              </h2>

              <p>
                Mpumelelo Youth Centre is a community space in Kimberley
                where young people can come together, learn and explore
                their potential.
              </p>

              <p>
                We believe every young person deserves encouragement,
                opportunity and a place where their dreams are taken
                seriously.
              </p>

              <strong className="believe-line">
                We believe in <span>YOU.</span>
              </strong>

              <a href="#programmes" className="button-primary">
                Explore what we do <ArrowRight size={17} />
              </a>
            </Reveal>

            <div className="about-doodle">
              <Star />
              <span>Dream</span>
              <span>Learn</span>
              <span>Grow</span>
              <span>Shine!</span>
            </div>
          </div>
        </section>

        <section className="programmes-section" id="programmes">
          <Reveal className="section-title">
            <span className="section-label">
              <span>02</span> ROOM TO GROW
            </span>

            <h2 className="hand-heading">
              What We Do
              <span className="hand-underline blue-line" />
            </h2>

            <p>Different paths. Shared dreams. Endless possibilities.</p>
          </Reveal>

          <div className="programme-grid">
            {programmes.map((programme, index) => {
              const Icon = programme.icon

              return (
                <Reveal key={programme.number} delay={index * 0.1}>
                  <motion.article
                    className={`programme-card ${programme.colour}`}
                    whileHover={{ y: -8, rotate: index % 2 ? 1 : -1 }}
                    transition={{ type: 'spring', stiffness: 280 }}
                  >
                    <div className="programme-top">
                      <span className="programme-number">
                        {programme.number}
                      </span>

                      <div className="programme-icon">
                        <Icon size={27} strokeWidth={1.8} />
                      </div>
                    </div>

                    <h3>{programme.title}</h3>
                    <p>{programme.description}</p>

                    <a href="#contact" className="programme-link">
                      Find out more <ArrowRight size={15} />
                    </a>
                  </motion.article>
                </Reveal>
              )
            })}
          </div>

          <p className="content-disclaimer">
            These are proposed website categories. Actual centre programmes
            will be confirmed before publication.
          </p>
        </section>

        <section className="events-section" id="events">
          <div className="container">
            <Reveal>
              <div className="section-heading">
                <span className="section-label">03 — WHAT'S HAPPENING</span>
                <h2>Our Events</h2>
                <p>
                  Discover the activities and moments bringing our youth community together.
                </p>
              </div>
            </Reveal>

            {eventsLoading ? (
              <p className="events-message">Loading events...</p>
            ) : eventsError ? (
              <p className="events-message">{eventsError}</p>
            ) : displayedEvents.length === 0 ? (
              <p className="events-message">
                There are no events to display right now. Please check back soon.
              </p>
            ) : (
              <div className="events-grid">
                {initialEvents.map(event => (
                  <EventCard event={event} key={event.id} />
                ))}
              </div>
            )}
            {!eventsLoading && !eventsError && allEvents.length > initialEvents.length && (
              <button
                className="view-all-button"
                type="button"
                onClick={() => setActiveModal('events')}
                aria-haspopup="dialog"
              >
                + View All Events
              </button>
            )}
          </div>
        </section>

        <section className="gallery-section paper-section" id="gallery">
          <div className="container">
            <Reveal>
              <div className="section-heading">
                <span className="section-label">04 — MOMENTS & MEMORIES</span>
                <h2>Our Gallery</h2>
                <p>
                  A glimpse of the people, activities and moments that make our community special.
                </p>
              </div>
            </Reveal>

            {galleryLoading ? (
              <p className="gallery-message" role="status">
                Loading gallery...
              </p>
            ) : galleryError ? (
              <p className="gallery-message" role="alert">
                {galleryError}
              </p>
            ) : gallery.length === 0 ? (
              <p className="gallery-message">
                Gallery photos will be shared here. Please check back soon.
              </p>
            ) : (
              <div className="gallery-grid">
                {initialGallery.map(image => (
                  <GalleryCard image={image} key={image.id} />
                ))}
              </div>
            )}
            {!galleryLoading && !galleryError && gallery.length > initialGallery.length && (
              <button
                className="view-all-button"
                type="button"
                onClick={() => setActiveModal('gallery')}
                aria-haspopup="dialog"
              >
                + View All Photos
              </button>
            )}
          </div>
        </section>

        <section className="impact-section">
          <div className="impact-doodle"><Star /><Sparkles /></div>

          <Reveal>
            <span className="section-label light-label">05 — OUR PURPOSE</span>

            <h2 className="hand-heading light-heading">
              Small steps. Big dreams.
            </h2>

            <p>
              Every opportunity to learn, create, play and connect
              can help a young person imagine what is possible.
            </p>
          </Reveal>

          <div className="impact-values">
            <div><BookOpen /><strong>Learn</strong><span>Discover something new</span></div>
            <div><Palette /><strong>Create</strong><span>Express your ideas</span></div>
            <div><Music /><strong>Explore</strong><span>Find your interests</span></div>
            <div><GraduationCap /><strong>Achieve</strong><span>Keep reaching higher</span></div>
          </div>

          <small className="content-disclaimer light-disclaimer">
            Illustrative values, not measured impact statistics.
          </small>
        </section>

        <section className="involved-section paper-section" id="involved">
          <Reveal className="involved-heading">
            <span className="section-label">06 — BE PART OF THE JOURNEY</span>

            <h2 className="hand-heading">
              Want to make a <span className="chalk-red">difference?</span>
            </h2>

            <p>
              A little time, a shared skill or a helping hand can
              make a meaningful contribution.
            </p>
          </Reveal>

          <div className="involved-grid">
            <a href="#contact" className="involved-card">
              <HandHeart />
              <strong>Volunteer</strong>
              <span>Share your time</span>
            </a>

            <a href="#contact" className="involved-card">
              <Heart />
              <strong>Support</strong>
              <span>Explore ways to help</span>
            </a>

            <a href="#contact" className="involved-card">
              <Users />
              <strong>Partner</strong>
              <span>Build something together</span>
            </a>

            <a href="#contact" className="involved-card">
              <Sparkles />
              <strong>Spread the word</strong>
              <span>Help us reach others</span>
            </a>
          </div>
        </section>

        <section className="contact-section" id="contact">
          <Reveal>
            <span className="section-label">07 — SAY HELLO</span>

            <h2 className="hand-heading">
              Every great idea
              <br />
              starts with a <span className="chalk-red">conversation.</span>
            </h2>

            <p>
              Interested in volunteering, supporting the centre or
              exploring a partnership? Get in touch.
            </p>

            <small className="content-disclaimer">
              Official contact information will be added once confirmed.
            </small>
          </Reveal>

          <Reveal className="contact-form-wrap" delay={0.15}>
            <form className="contact-form" onSubmit={handleContactSubmit}>
              <div className="form-field">
                <label htmlFor="fullName">Your name</label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={formData.fullName}
                  onChange={handleFieldChange}
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  required
                  disabled={formStatus === 'submitting'}
                />
              </div>

              <div className="form-field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleFieldChange}
                  maxLength={254}
                  autoComplete="email"
                  required
                  disabled={formStatus === 'submitting'}
                />
              </div>

              <div className="form-field">
                <label htmlFor="subject">Subject</label>
                <input
                  id="subject"
                  name="subject"
                  type="text"
                  placeholder="What would you like to discuss?"
                  value={formData.subject}
                  onChange={handleFieldChange}
                  minLength={3}
                  maxLength={150}
                  required
                  disabled={formStatus === 'submitting'}
                />
              </div>

              <div className="form-field">
                <label htmlFor="message">Your message</label>
                <textarea
                  id="message"
                  name="message"
                  placeholder="Tell us a little more..."
                  value={formData.message}
                  onChange={handleFieldChange}
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                  required
                  disabled={formStatus === 'submitting'}
                />
                <small className="form-hint">
                  Please don't include sensitive personal information.
                </small>
              </div>

              {formFeedback && (
                <div
                  className={`form-feedback ${formStatus}`}
                  role={formStatus === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  {formStatus === 'success' && <CheckCircle size={19} />}
                  {formStatus === 'error' && <AlertCircle size={19} />}
                  <span>{formFeedback}</span>
                </div>
              )}

              <button
                type="submit"
                className="button-primary contact-submit"
                disabled={formStatus === 'submitting'}
              >
                {formStatus === 'submitting' ? (
                  <>Sending message...</>
                ) : (
                  <>Send your message <Send size={17} /></>
                )}
              </button>
            </form>
          </Reveal>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-main">
          <div className="footer-brand">
            <Logo />
            <p>Growing young minds.<br />Building stronger communities.</p>

            <div className="social-links">
              <a href="#contact" aria-label="Facebook">f</a>
              <a href="#contact" aria-label="Instagram">◎</a>
            </div>
          </div>

          <div className="footer-column">
            <strong>Explore</strong>
            <a href="#home">Home</a>
            <a href="#about">Our Story</a>
            <a href="#programmes">What We Do</a>
            <a href="#events">Events</a>
            <a href="#gallery">Gallery</a>
            <a href="#involved">Get Involved</a>
          </div>

          <div className="footer-column">
            <strong>Connect</strong>
            <a href="#contact">Contact Us</a>
            <a href="#contact">Volunteer</a>
            <a href="#contact">Partnerships</a>
          </div>

          <div className="footer-note">
            <Star />
            <p>
              Every young person.<br />
              Every dream.<br />
              <span>Every day.</span>
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Mpumelelo Youth Centre</span>
          <span>Made with care for the community ♥</span>
        </div>
      </footer>

      <AnimatePresence>
        {menuOpen && (
          <motion.button
            className="menu-backdrop"
            aria-label="Close menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeMenu}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeModal === 'events' && (
          <ViewAllModal
            title="All Events"
            description="Browse all published events from our youth community."
            onClose={() => setActiveModal(null)}
          >
            <div className="events-grid modal-events-grid">
              {allEvents.map(event => (
                <EventCard event={event} key={event.id} />
              ))}
            </div>
          </ViewAllModal>
        )}
        {activeModal === 'gallery' && (
          <ViewAllModal
            title="All Gallery Photos"
            description="Explore published moments from the Mpumelelo community."
            onClose={() => setActiveModal(null)}
          >
            <div className="gallery-grid modal-gallery-grid">
              {gallery.map(image => (
                <GalleryCard image={image} key={image.id} />
              ))}
            </div>
          </ViewAllModal>
        )}
      </AnimatePresence>

      <a className="back-to-top" href="#home" aria-label="Back to top">
        <ChevronDown size={20} />
      </a>
    </div>
  )
}

function App() {
  if (window.location.pathname.startsWith('/admin')) {
    return <Admin />
  }

  return <PublicSite />
}

export default App
