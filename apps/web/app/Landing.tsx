import { Link } from 'react-router'
import { ArrowUpRight, Asterisk } from 'lucide-react'
import { motion } from 'motion/react'
import { categories } from '@turnstile/contracts'
import Ticket from './Ticket'
import { Button } from './button'

export function Landing({ signedIn }: { signedIn: boolean }) {
  return <section className="landing">
    <div className="wrap hero">
      <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{duration:.5}} className="pitch">
        <div className="eyebrow flex items-center gap-3"><span className="signal" />Live events across India</div>
        <h1>Get out<br />there<span>.</span></h1>
        <p>Find a gig, catch a show or cheer from the stands. Book your tickets in a few taps.</p>
        <Button asChild size="lg"><Link to={signedIn ? '/events' : '/register'}>Explore events <ArrowUpRight /></Link></Button>
      </motion.div>
      <div className="display">
        <svg viewBox="0 0 600 560" aria-hidden="true" className="orbits">
          <g transform="rotate(-25 300 280)" fill="none" stroke="#6950b0">
            <ellipse cx="300" cy="280" rx="290" ry="185" strokeDasharray="4 8" />
            <ellipse cx="300" cy="280" rx="273" ry="167" opacity=".4" />
          </g>
          <path d="M99 116Q100 170 152 173Q101 177 99 230Q96 177 45 173Q98 169 99 116" fill="currentColor" />
          <path d="M500 330Q502 366 536 368Q502 370 500 406Q498 370 464 368Q498 366 500 330" fill="white" />
          <circle cx="477" cy="91" r="10" fill="#dbff71" stroke="currentColor" strokeWidth="2" />
        </svg>
        <Ticket />
      </div>
    </div>
    <div className="tape" aria-hidden="true">
      {/* Two identical copies: the track slides left by exactly one copy, then repeats seamlessly. */}
      <div className="tape-track">
        {[0, 1].map(copy => categories.map(c => <span key={copy + c}><Asterisk size={38} />{c}</span>))}
      </div>
    </div>
  </section>
}
