

import { motion } from 'framer-motion'
import './welcome.css'
import {
  Activity,
  HeartPulse,
  ShieldCheck,
  ArrowRight,
  Stethoscope,
  UserRound,
  Sparkles,
} from 'lucide-react'

export default function Welcome({ onContinue }) {
  return (
    <main className="welcome-page">
      <header className="welcome-header">
        <a href="/" className="welcome-logo">
          <span className="welcome-logo-icon">
            <Activity size={25} />
          </span>
          <span>MediSync<span className="logo-ai">AI</span></span>
        </a>

        <div className="welcome-security">
          <ShieldCheck size={17} />
          Secure healthcare platform
        </div>
      </header>

      <section className="welcome-content">
        <motion.div
          className="welcome-copy"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="welcome-tag">
            <Sparkles size={15} />
            YOUR HEALTH, CONNECTED
          </div>

          <h1>
            Healthcare that
            <br />
            understands <span>you.</span>
          </h1>

          <p>
            Your prescriptions, medical records and healthcare
            journey — all together in one intelligent space.
          </p>

          <div className="welcome-benefits">
            <div>
              <span><HeartPulse size={19} /></span>
              <div>
                <strong>Your health, organized</strong>
                <small>All your medical records in one place.</small>
              </div>
            </div>

            <div>
              <span><ShieldCheck size={19} /></span>
              <div>
                <strong>Privacy you can trust</strong>
                <small>Your healthcare information stays protected.</small>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="welcome-selection"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <div className="selection-heading">
            <span>GET STARTED</span>
            <h2>Welcome to MediSyncAI</h2>
            <p>Choose how you would like to continue.</p>
          </div>

          <button
            className="welcome-role-card"
            onClick={() => onContinue('patient')}
          >
            <span className="role-icon patient-icon">
              <UserRound size={23} />
            </span>
            <span className="role-content">
              <strong>I'm a Patient</strong>
              <small>Manage prescriptions and your health records.</small>
            </span>
            <ArrowRight size={20} className="role-arrow" />
          </button>

          <button
            className="welcome-role-card"
            onClick={() => onContinue('doctor')}
          >
            <span className="role-icon doctor-icon">
              <Stethoscope size={23} />
            </span>
            <span className="role-content">
              <strong>I'm a Doctor</strong>
              <small>Manage patients and healthcare records.</small>
            </span>
            <ArrowRight size={20} className="role-arrow" />
          </button>

          <div className="welcome-note">
            <ShieldCheck size={16} />
            Your information is handled securely.
          </div>
        </motion.div>
      </section>

      <footer className="welcome-footer">
        © 2026 MediSyncAI <span>•</span> Better connected healthcare.
      </footer>
    </main>
  )
}
