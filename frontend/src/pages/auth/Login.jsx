
import { useState } from 'react'
import { motion } from 'framer-motion'
import './Login.css'
import {
  Activity, Mail, Lock, Eye, EyeOff,
  ArrowRight, ShieldCheck, ArrowLeft
} from 'lucide-react'
import api from '../../services/api'

export default function Login({ role = 'patient', onLogin, onBack, onSignup }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await api.post('/auth/login', {
        email,
        password,
      })

      if (response.data.role !== role) {
        setError(`This account is not registered as a ${role}.`)
        return
      }

      localStorage.setItem('access_token', response.data.access_token)
      localStorage.setItem('user_role', response.data.role)

      onLogin(response.data)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to sign in. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <header className="login-header">
        <button className="login-back" onClick={onBack}>
          <ArrowLeft size={18} /> Back
        </button>

        <div className="login-brand">
          <span><Activity size={23} /></span>
          MediSync<span className="login-brand-ai">AI</span>
        </div>

        <div className="login-secure">
          <ShieldCheck size={16} /> Secure access
        </div>
      </header>

      <section className="login-content">
        <motion.div
          className="login-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="login-symbol">
            <Activity size={25} />
          </div>

          <div className="login-eyebrow">WELCOME BACK</div>

          <h1>Sign in to MediSyncAI</h1>

          <p className="login-subtitle">
            Continue to your {role} account and manage your healthcare journey.
          </p>

          <div className="login-role">
            {role === 'doctor' ? 'Doctor Account' : 'Patient Account'}
          </div>

          <form onSubmit={handleSubmit}>
            <label className="login-label">
              Email address

              <div className="login-input">
                <Mail size={18} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            <label className="login-label">
              Password

              <div className="login-input">
                <Lock size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="login-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {error && <div className="login-error">{error}</div>}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in to your account'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="login-divider">
            <span>NEW TO MEDISYNC AI?</span>
          </div>

          <button className="login-signup" onClick={onSignup}>
            Create an account
          </button>

          <div className="login-footer">
            <ShieldCheck size={15} />
            Your healthcare information stays protected.
          </div>
        </motion.div>
      </section>

      <footer className="login-bottom">
        © 2026 MediSyncAI · Better connected healthcare.
      </footer>
    </main>
  )
}
