
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  User, Mail, Lock, Eye, EyeOff, ArrowRight,
  ArrowLeft, Activity, Stethoscope, ShieldCheck, ChevronDown
} from 'lucide-react'
import api from '../../services/api'
import './signup.css'

export default function Signup({ role = 'patient', onBack, onRegistered }) {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    specialty_id: '',
  })

  const [specialties, setSpecialties] = useState([])
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (role === 'doctor') {
      api.get('/doctors/specialties')
        .then((response) => setSpecialties(response.data))
        .catch(() => setError('Unable to load medical specialties.'))
    }
  }, [role])

  const updateField = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (role === 'doctor' && !form.specialty_id) {
      setError('Please select your medical specialty.')
      return
    }

    setLoading(true)

    try {
      await api.post('/auth/register', {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        role,
        specialty_id: role === 'doctor'
          ? Number(form.specialty_id)
          : null,
      })

      onRegistered(form.email.trim())
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to create account. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="signup-page">
      <header className="signup-header">
        <button className="signup-back" onClick={onBack}>
          <ArrowLeft size={18} /> Back
        </button>

        <div className="signup-brand">
          <span><Activity size={23} /></span>
          MediSync<span className="signup-brand-ai">AI</span>
        </div>

        <div className="signup-secure">
          <ShieldCheck size={16} /> Secure registration
        </div>
      </header>

      <section className="signup-content">
        <motion.div
          className="signup-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="signup-symbol">
            {role === 'doctor'
              ? <Stethoscope size={25} />
              : <User size={25} />}
          </div>

          <div className="signup-eyebrow">JOIN MEDISYNC AI</div>
          <h1>Create your account</h1>

          <p className="signup-subtitle">
            Set up your {role} account and get started.
          </p>

          <div className="signup-role">
            {role === 'doctor' ? 'Doctor Registration' : 'Patient Registration'}
          </div>

          <form onSubmit={handleSubmit}>
            <label className="signup-label">
              Full name
              <div className="signup-input">
                <User size={18} />
                <input
                  name="full_name"
                  value={form.full_name}
                  onChange={updateField}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </div>
            </label>

            <label className="signup-label">
              Email address
              <div className="signup-input">
                <Mail size={18} />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={updateField}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            <label className="signup-label">
              Password
              <div className="signup-input">
                <Lock size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={updateField}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  className="signup-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <small className="signup-hint">Use at least 8 characters.</small>
            </label>

            {role === 'doctor' && (
              <label className="signup-label">
                Medical specialty
                <div className="signup-input">
                  <Stethoscope size={18} />
                  <select
                    name="specialty_id"
                    value={form.specialty_id}
                    onChange={updateField}
                    required
                  >
                    <option value="">Select your specialty</option>
                    {specialties.map((specialty) => (
                      <option key={specialty.id} value={specialty.id}>
                        {specialty.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </label>
            )}

            {error && <div className="signup-error">{error}</div>}

            <button
              type="submit"
              className="signup-submit"
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create my account'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="signup-footer">
            <ShieldCheck size={15} />
            Your information is handled securely.
          </div>
        </motion.div>
      </section>

      <footer className="signup-bottom">
        © 2026 MediSyncAI · Better connected healthcare.
      </footer>
    </main>
  )
}
