
import { lazy, Suspense, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Welcome from './pages/auth/welcome'
import Login from './pages/auth/Login'
import Signup from './pages/auth/signup'
import api from './services/api'
import {
  LayoutDashboard, FileText, MessageCircle, CalendarDays,
  Stethoscope, Settings, Bell, Search, Plus, ArrowUpRight,
  Activity, Heart, Pill, ChevronRight, Sparkles,
  Upload, Menu, X, ShieldCheck, Droplets, Send, Clock, UserRound, CalendarPlus, LogOut, CheckCircle2
} from 'lucide-react'
import './App.css'

const MarkdownRenderer = lazy(() => import('./components/MarkdownContent'))

function MarkdownContent({ content }) {
  return (
    <Suspense fallback={<span>Formatting response…</span>}>
      <MarkdownRenderer content={content} />
    </Suspense>
  )
}

const navigation = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'My Prescriptions', icon: FileText },
  { name: 'AI Health Assistant', icon: MessageCircle },
  { name: 'Appointments', icon: CalendarDays },
  { name: 'Find Doctors', icon: Stethoscope },
  { name: 'My Profile', icon: UserRound },
]

// Backend stores appointment timestamps as UTC-naive values in SQLite.
// Treat timezone-less API timestamps as UTC, then display them in India time.
const formatAppointmentDateTime = (value) => {
  if (!value) return 'Time unavailable'

  const timestamp = String(value).trim()
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp)
  const date = new Date(hasTimezone ? timestamp : `${timestamp}Z`)

  if (Number.isNaN(date.getTime())) return 'Time unavailable'

  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

const getPrescriptionUploadType = (record) => {
  const source = String(record?.source || '').toLowerCase()
  const uploadedBy = String(record?.uploaded_by || '').toLowerCase()

  if (source.includes('patient') || source.includes('scan') || uploadedBy.includes('patient')) {
    return 'patient'
  }
  if (source.includes('doctor') || uploadedBy.includes('doctor')) {
    return 'doctor'
  }
  return 'other'
}

function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [notificationsError, setNotificationsError] = useState('')
  const [dashboardSearch, setDashboardSearch] = useState('')

  const [screen, setScreen] = useState('welcome')
  const [selectedRole, setSelectedRole] = useState('patient')
  const [loggedInRole, setLoggedInRole] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [myPrescriptions, setMyPrescriptions] = useState([])
  const [prescriptionsLoading, setPrescriptionsLoading] = useState(false)
  const [prescriptionsError, setPrescriptionsError] = useState('')
  const [myAppointments, setMyAppointments] = useState([])
  const [appointmentsLoading, setAppointmentsLoading] = useState(false)
  const [appointmentsError, setAppointmentsError] = useState('')
  const [patientProfile, setPatientProfile] = useState({
    date_of_birth: '',
    gender: '',
    phone: '',
    address: '',
    blood_group: '',
    emergency_contact: '',
  })
  const [patientProfileLoading, setPatientProfileLoading] = useState(false)
  const [patientProfileSaving, setPatientProfileSaving] = useState(false)
  const [patientProfileEditing, setPatientProfileEditing] = useState(false)
  const [patientProfileSaved, setPatientProfileSaved] = useState(false)
  const [savedPatientProfile, setSavedPatientProfile] = useState(null)
  const [patientProfileError, setPatientProfileError] = useState('')
  const [patientProfileMessage, setPatientProfileMessage] = useState('')
  const [patientProfileToast, setPatientProfileToast] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploadLoading, setUploadLoading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [uploadResult, setUploadResult] = useState(null)
  const [expandedPrescription, setExpandedPrescription] = useState(null)
  const [prescriptionSummaries, setPrescriptionSummaries] = useState({})
  const [summaryLoadingId, setSummaryLoadingId] = useState(null)
  const [summaryErrors, setSummaryErrors] = useState({})
  const [aiQuestion, setAiQuestion] = useState('')
  const [aiMessages, setAiMessages] = useState([])
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [specialties, setSpecialties] = useState([])
  const [selectedSpecialty, setSelectedSpecialty] = useState('')
  const [doctors, setDoctors] = useState([])
  const [doctorsLoading, setDoctorsLoading] = useState(false)
  const [doctorsError, setDoctorsError] = useState('')
  const [bookingDoctor, setBookingDoctor] = useState(null)
  const [bookingTime, setBookingTime] = useState('')
  const [bookingMessage, setBookingMessage] = useState('')
  const [bookingLoading, setBookingLoading] = useState(false)

  // Doctor dashboard state
  const [doctorProfile, setDoctorProfile] = useState(null)
  const [doctorPatients, setDoctorPatients] = useState([])
  const [doctorAppointments, setDoctorAppointments] = useState([])
  const [doctorPrescriptions, setDoctorPrescriptions] = useState([])
  const [doctorLoading, setDoctorLoading] = useState(false)
  const [doctorError, setDoctorError] = useState('')
  const [doctorPage, setDoctorPage] = useState('Overview')
  const [doctorPatientFilter, setDoctorPatientFilter] = useState('')
  const [expandedDoctorPatient, setExpandedDoctorPatient] = useState(null)
  const [doctorPatientPrescriptionRecords, setDoctorPatientPrescriptionRecords] = useState({})
  const [doctorPatientPrescriptionsLoading, setDoctorPatientPrescriptionsLoading] = useState(null)
  const [doctorPatientPrescriptionsError, setDoctorPatientPrescriptionsError] = useState({})
  const [doctorPrescriptionFilter, setDoctorPrescriptionFilter] = useState('all')
  const [doctorUploadPatient, setDoctorUploadPatient] = useState('')
  const [doctorUploadFile, setDoctorUploadFile] = useState(null)
  const [doctorUploadLoading, setDoctorUploadLoading] = useState(false)
  const [doctorUploadMessage, setDoctorUploadMessage] = useState('')
  const [doctorStatusLoading, setDoctorStatusLoading] = useState(null)


  useEffect(() => {
    if (screen !== 'dashboard' || loggedInRole !== 'patient') {
      return
    }

    let isActive = true

    const fetchPrescriptions = async () => {
      setPrescriptionsLoading(true)
      setPrescriptionsError('')

      try {
        const response = await api.get('/prescriptions/my')
        const records = Array.isArray(response.data) ? response.data : []

        if (isActive) {
          setMyPrescriptions(records)
        }
      } catch (error) {
        console.error('Prescription fetch failed:', error)

        if (isActive) {
          setPrescriptionsError(
            'Unable to load your prescriptions. Please try again.'
          )
        }
      } finally {
        if (isActive) {
          setPrescriptionsLoading(false)
        }
      }
    }

    fetchPrescriptions()

    return () => {
      isActive = false
    }
  }, [screen, loggedInRole])

  useEffect(() => {
    if (screen !== 'dashboard' || loggedInRole !== 'patient') {
      return
    }

    let isActive = true

    const fetchAppointments = async () => {
      setAppointmentsLoading(true)
      setAppointmentsError('')

      try {
        const response = await api.get('/appointments/my')
        const records = Array.isArray(response.data) ? response.data : []

        if (isActive) {
          setMyAppointments(records)
        }
      } catch (error) {
        console.error('Appointment fetch failed:', error)

        if (isActive) {
          setAppointmentsError('Unable to load appointments.')
        }
      } finally {
        if (isActive) {
          setAppointmentsLoading(false)
        }
      }
    }

    fetchAppointments()

    return () => {
      isActive = false
    }
  }, [screen, loggedInRole])

  useEffect(() => {
    if (screen !== 'dashboard' || loggedInRole !== 'patient' || activePage !== 'My Profile') {
      return
    }

    let active = true
    const loadPatientProfile = async () => {
      setPatientProfileLoading(true)
      setPatientProfileError('')
      setPatientProfileMessage('')
      try {
        const response = await api.get('/patients/me')
        const data = response.data || {}
        if (active) {
          const profileData = {
            date_of_birth: data.date_of_birth || '',
            gender: data.gender || '',
            phone: data.phone || '',
            address: data.address || '',
            blood_group: data.blood_group || '',
            emergency_contact: data.emergency_contact || '',
          }
          const hasSavedDetails = Object.values(profileData).some((value) => String(value).trim())
          setPatientProfile(profileData)
          setSavedPatientProfile(profileData)
          setPatientProfileSaved(hasSavedDetails)
          setPatientProfileEditing(!hasSavedDetails)
        }
      } catch (error) {
        // A 404 means the patient has not saved a profile yet; show an empty editable form.
        if (active && error.response?.status === 404) {
          const emptyProfile = {
            date_of_birth: '',
            gender: '',
            phone: '',
            address: '',
            blood_group: '',
            emergency_contact: '',
          }
          setPatientProfile(emptyProfile)
          setSavedPatientProfile(null)
          setPatientProfileSaved(false)
          setPatientProfileEditing(true)
        } else if (active) {
          setPatientProfileError(
            error.response?.data?.detail || 'Unable to load your profile. Please try again.'
          )
        }
      } finally {
        if (active) setPatientProfileLoading(false)
      }
    }

    loadPatientProfile()
    return () => { active = false }
  }, [screen, loggedInRole, activePage])

  useEffect(() => {
    if (!patientProfileToast) return undefined
    const toastTimer = window.setTimeout(() => setPatientProfileToast(''), 2500)
    return () => window.clearTimeout(toastTimer)
  }, [patientProfileToast])

  const handlePatientProfileChange = (event) => {
    const { name, value } = event.target
    setPatientProfile((current) => ({ ...current, [name]: value }))
  }

  const handlePatientProfileSave = async (event) => {
    event.preventDefault()
    setPatientProfileSaving(true)
    setPatientProfileError('')
    setPatientProfileMessage('')
    try {
      const payload = {
        date_of_birth: patientProfile.date_of_birth || null,
        gender: patientProfile.gender || null,
        phone: patientProfile.phone.trim() || null,
        address: patientProfile.address.trim() || null,
        blood_group: patientProfile.blood_group || null,
        emergency_contact: patientProfile.emergency_contact.trim() || null,
      }
      const response = await api.put('/patients/me', payload)
      const data = response.data || payload
      const savedProfile = {
        date_of_birth: data.date_of_birth || '',
        gender: data.gender || '',
        phone: data.phone || '',
        address: data.address || '',
        blood_group: data.blood_group || '',
        emergency_contact: data.emergency_contact || '',
      }
      setPatientProfile(savedProfile)
      setSavedPatientProfile(savedProfile)
      setPatientProfileSaved(true)
      setPatientProfileEditing(false)
      setPatientProfileMessage('')
      setPatientProfileToast('Profile saved successfully!')
    } catch (error) {
      setPatientProfileError(
        error.response?.data?.detail || 'Could not save your profile. Please try again.'
      )
    } finally {
      setPatientProfileSaving(false)
    }
  }

  useEffect(() => {
    if (screen !== 'dashboard' || activePage !== 'Find Doctors') return
    let active = true
    const loadSpecialties = async () => {
      try {
        const response = await api.get('/doctors/specialties')
        if (active) setSpecialties(Array.isArray(response.data) ? response.data : [])
      } catch (error) {
        console.error('Specialties load failed:', error)
        if (active) setDoctorsError('Unable to load doctor specialties. Please try again.')
      }
    }
    loadSpecialties()
    return () => { active = false }
  }, [screen, activePage])

  useEffect(() => {
    if (screen !== 'dashboard' || activePage !== 'Find Doctors' || !selectedSpecialty) return
    let active = true
    const loadDoctors = async () => {
      setDoctorsLoading(true)
      setDoctorsError('')
      try {
        const response = await api.get(`/doctors/specialty/${selectedSpecialty}`)
        if (active) setDoctors(Array.isArray(response.data) ? response.data : [])
      } catch (error) {
        console.error('Doctors load failed:', error)
        if (active) setDoctorsError('Unable to load doctors for this specialty.')
      } finally {
        if (active) setDoctorsLoading(false)
      }
    }
    loadDoctors()
    return () => { active = false }
  }, [screen, activePage, selectedSpecialty])

  // Load notifications for either workspace and refresh periodically while logged in.
  useEffect(() => {
    const isPatientWorkspace = screen === 'dashboard' && loggedInRole === 'patient'
    const isDoctorWorkspace = screen === 'doctor-dashboard' && loggedInRole === 'doctor'
    if (!isPatientWorkspace && !isDoctorWorkspace) {
      setNotifications([])
      setNotificationsError('')
      return undefined
    }

    let active = true
    const loadNotifications = async (showLoader = false) => {
      if (showLoader && active) setNotificationsLoading(true)
      try {
        const response = await api.get('/notifications')
        if (active) {
          setNotifications(Array.isArray(response.data) ? response.data : [])
          setNotificationsError('')
        }
      } catch (error) {
        console.error('Notifications fetch failed:', error)
        if (active) setNotificationsError('Unable to load notifications. Please try again.')
      } finally {
        if (active && showLoader) setNotificationsLoading(false)
      }
    }

    loadNotifications(true)
    const refreshId = window.setInterval(() => loadNotifications(false), 30000)
    return () => {
      active = false
      window.clearInterval(refreshId)
    }
  }, [screen, loggedInRole])

  const handleMarkNotificationRead = async (notificationId) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`)
      setNotifications((current) => current.map((item) =>
        item.id === notificationId ? { ...item, is_read: true } : item
      ))
    } catch (error) {
      console.error('Mark notification as read failed:', error)
      setNotificationsError('Could not mark this notification as read.')
    }
  }

  const unreadNotificationCount = notifications.filter((item) => !item.is_read).length

  const renderNotificationsPanel = () => (
    <div style={{ position: 'absolute', right: 0, top: 48, zIndex: 100, width: 'min(340px, calc(100vw - 32px))', maxHeight: 420, overflowY: 'auto', padding: 16, background: 'var(--medical-surface)', border: '1px solid var(--medical-border)', borderRadius: 14, boxShadow: '0 12px 35px var(--medical-shadow-color)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
        <strong style={{ color: 'var(--medical-ink)' }}>Notifications</strong>
        {unreadNotificationCount > 0 && <span style={{ color: 'var(--medical-primary)', fontSize: 12, fontWeight: 800 }}>{unreadNotificationCount} unread</span>}
      </div>
      {notificationsLoading ? (
        <p style={{ color: 'var(--medical-muted)', fontSize: 13 }}>Loading notifications…</p>
      ) : notificationsError ? (
        <p role="alert" style={{ color: 'var(--medical-danger)', fontSize: 13 }}>{notificationsError}</p>
      ) : notifications.length === 0 ? (
        <p style={{ color: 'var(--medical-muted)', fontSize: 13, lineHeight: 1.5, marginBottom: 0 }}>You have no notifications right now.</p>
      ) : (
        <div style={{ display: 'grid', gap: 9 }}>
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => !item.is_read && handleMarkNotificationRead(item.id)}
              style={{ width: '100%', textAlign: 'left', padding: 11, borderRadius: 10, border: '1px solid var(--medical-border)', background: item.is_read ? 'var(--medical-surface)' : 'var(--medical-surface-soft)', color: 'var(--medical-ink)', cursor: item.is_read ? 'default' : 'pointer' }}
              aria-label={`${item.title}. ${item.is_read ? 'Read' : 'Mark as read'}`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <strong style={{ fontSize: 13 }}>{item.title}</strong>
                {!item.is_read && <span style={{ width: 7, height: 7, flex: '0 0 7px', borderRadius: '50%', background: 'var(--medical-primary)', marginTop: 5 }} />}
              </div>
              <p style={{ color: 'var(--medical-muted)', fontSize: 12, lineHeight: 1.45, margin: '5px 0 0' }}>{item.message}</p>
              {item.created_at && <small style={{ display: 'block', color: 'var(--medical-muted)', fontSize: 10, marginTop: 7 }}>{new Date(item.created_at).toLocaleString('en-IN')}</small>}
              {!item.is_read && <small style={{ display: 'block', color: 'var(--medical-primary)', fontSize: 10, fontWeight: 700, marginTop: 6 }}>Click to mark as read</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  )

  useEffect(() => {
    if (screen !== 'doctor-dashboard' || loggedInRole !== 'doctor') return
    let active = true

    const loadDoctorWorkspace = async () => {
      setDoctorLoading(true)
      setDoctorError('')
      try {
        const [profileRes, patientsRes, appointmentsRes, prescriptionsRes] = await Promise.all([
          api.get('/doctors/me'),
          api.get('/doctors/patients'),
          api.get('/appointments/doctor/my'),
          api.get('/prescriptions'),
        ])
        if (!active) return
        setDoctorProfile(profileRes.data || null)
        setDoctorPatients(Array.isArray(patientsRes.data) ? patientsRes.data : [])
        setDoctorAppointments(Array.isArray(appointmentsRes.data) ? appointmentsRes.data : [])
        setDoctorPrescriptions(Array.isArray(prescriptionsRes.data) ? prescriptionsRes.data : [])
      } catch (error) {
        console.error('Doctor dashboard load failed:', error)
        if (active) {
          setDoctorError(error.response?.data?.detail || 'Unable to load doctor workspace. Please refresh.')
        }
      } finally {
        if (active) setDoctorLoading(false)
      }
    }

    loadDoctorWorkspace()
    return () => { active = false }
  }, [screen, loggedInRole])

  const toggleDoctorPatientDetails = async (patientId) => {
    if (expandedDoctorPatient === patientId) {
      setExpandedDoctorPatient(null)
      return
    }

    setExpandedDoctorPatient(patientId)
    if (Object.prototype.hasOwnProperty.call(doctorPatientPrescriptionRecords, patientId)) {
      return
    }

    setDoctorPatientPrescriptionsLoading(patientId)
    setDoctorPatientPrescriptionsError((current) => ({ ...current, [patientId]: '' }))
    try {
      const response = await api.get(`/doctors/patients/${patientId}/prescriptions`)
      setDoctorPatientPrescriptionRecords((current) => ({
        ...current,
        [patientId]: Array.isArray(response.data) ? response.data : [],
      }))
    } catch (error) {
      console.error('Patient prescription history load failed:', error)
      setDoctorPatientPrescriptionsError((current) => ({
        ...current,
        [patientId]: error.response?.data?.detail || 'Unable to load this patient’s prescription history.',
      }))
    } finally {
      setDoctorPatientPrescriptionsLoading(null)
    }
  }

  const handleDoctorAppointmentStatus = async (appointmentId, nextStatus) => {
    setDoctorStatusLoading(appointmentId)
    setDoctorError('')
    try {
      await api.patch(`/appointments/${appointmentId}/doctor-status`, { status: nextStatus })
      const response = await api.get('/appointments/doctor/my')
      setDoctorAppointments(Array.isArray(response.data) ? response.data : [])
    } catch (error) {
      setDoctorError(error.response?.data?.detail || 'Could not update appointment status.')
    } finally {
      setDoctorStatusLoading(null)
    }
  }

  const handleDoctorPrescriptionUpload = async (event) => {
    event.preventDefault()
    if (!doctorUploadPatient || !doctorUploadFile) {
      setDoctorUploadMessage('Select an assigned patient and a prescription file.')
      return
    }
    const formData = new FormData()
    // Backend expects users.id as patient_id, not patient_profiles.id.
    const selectedPatient = doctorPatients.find(
      (patient) => String(patient.user_id) === String(doctorUploadPatient)
    )
    if (!selectedPatient) {
      setDoctorUploadMessage('Please select a valid assigned patient.')
      return
    }
    formData.append('patient_id', String(selectedPatient.user_id))
    formData.append('file', doctorUploadFile)
    setDoctorUploadLoading(true)
    setDoctorUploadMessage('')
    try {
      const response = await api.post('/prescriptions/upload', formData)
      setDoctorUploadMessage(response.data?.message || 'Prescription uploaded and scanned successfully.')
      setDoctorUploadFile(null)
      const [prescriptionsRes, patientsRes] = await Promise.all([
        api.get('/prescriptions'),
        api.get('/doctors/patients'),
      ])
      setDoctorPrescriptions(Array.isArray(prescriptionsRes.data) ? prescriptionsRes.data : [])
      setDoctorPatients(Array.isArray(patientsRes.data) ? patientsRes.data : [])
      event.target.reset()
    } catch (error) {
      setDoctorUploadMessage(error.response?.data?.detail || 'Prescription upload failed. Please try again.')
    } finally {
      setDoctorUploadLoading(false)
    }
  }

  const handleAskAI = async (event) => {
    event.preventDefault()
    const question = aiQuestion.trim()
    if (!question || aiLoading) return
    setAiMessages((messages) => [...messages, { role: 'user', text: question }])
    setAiQuestion('')
    setAiError('')
    setAiLoading(true)
    try {
      const response = await api.post('/ai/ask', { question })
      const data = response.data || {}
      setAiMessages((messages) => [
        ...messages,
        {
          role: 'assistant',
          structured: data,
          text: data.answer || 'No answer was returned.',
        },
      ])
    } catch (error) {
      console.error('AI question failed:', error)
      setAiError(error.response?.data?.detail || 'AI assistant is temporarily unavailable. Please try again.')
    } finally {
      setAiLoading(false)
    }
  }

  const handleBookAppointment = async (doctorId) => {
    if (!bookingTime) {
      setBookingMessage('Please select an appointment date and time.')
      return
    }
    setBookingLoading(true)
    setBookingMessage('')
    try {
      await api.post('/appointments/book', {
        doctor_id: doctorId,
        appointment_time: new Date(bookingTime).toISOString(),
      })
      const response = await api.get('/appointments/my')
      setMyAppointments(Array.isArray(response.data) ? response.data : [])
      setBookingDoctor(null)
      setBookingTime('')
      setBookingMessage('Appointment booked successfully!')
    } catch (error) {
      console.error('Appointment booking failed:', error)
      setBookingMessage(error.response?.data?.detail || 'Could not book appointment. Please try again.')
    } finally {
      setBookingLoading(false)
    }
  }

  const handlePrescriptionUpload = async () => {
    if (!selectedFile) {
      setUploadError('Please choose a prescription file first.')
      return
    }

    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png']
    const extension = selectedFile.name
      .slice(selectedFile.name.lastIndexOf('.'))
      .toLowerCase()

    if (!allowedExtensions.includes(extension)) {
      setUploadError('Only PDF, JPG, JPEG and PNG files are supported.')
      return
    }

    const formData = new FormData()
    formData.append('file', selectedFile)

    setUploadLoading(true)
    setUploadError('')
    setUploadResult(null)

    try {
      // First complete the scan. A successful scan must remain successful
      // even if refreshing the prescription history temporarily fails.
      const response = await api.post('/prescriptions/scan', formData)
      setUploadResult(response.data)
      setSelectedFile(null)
      setUploadError('')

      try {
        const prescriptionsResponse = await api.get('/prescriptions/my')
        const records = Array.isArray(prescriptionsResponse.data)
          ? prescriptionsResponse.data
          : []
        setMyPrescriptions(records)
        setPrescriptionsError('')
      } catch (refreshError) {
        console.warn(
          'Prescription was saved, but history refresh failed:',
          refreshError
        )
        // The scan result is already saved and shown. Do not display a
        // misleading upload failure just because the history refresh failed.
      }
    } catch (error) {
      console.error('Prescription upload failed:', error)

      const serverMessage = error.response?.data?.detail
      const isTemporaryServerError =
        error.response?.status === 503 || error.response?.status === 429
      const isNetworkError = !error.response

      setUploadError(
        typeof serverMessage === 'string'
          ? serverMessage
          : isTemporaryServerError
            ? 'The AI scanning service is temporarily unavailable. Please try again shortly.'
            : isNetworkError
              ? 'Could not reach the server. Check your connection and prescription history before retrying.'
              : 'Prescription scanning failed. Please check the file and try again.'
      )
    } finally {
      setUploadLoading(false)
    }
  }

  const handleGeneratePrescriptionSummary = async (prescriptionId) => {
    if (summaryLoadingId === prescriptionId) return

    setSummaryLoadingId(prescriptionId)
    setSummaryErrors((current) => ({ ...current, [prescriptionId]: '' }))

    try {
      const response = await api.post(`/prescriptions/${prescriptionId}/summary`)
      const summary = response.data?.summary

      if (typeof summary !== 'string' || !summary.trim()) {
        throw new Error('The summary service returned an empty response.')
      }

      setPrescriptionSummaries((current) => ({
        ...current,
        [prescriptionId]: summary,
      }))
    } catch (error) {
      console.error('Prescription summary failed:', error)
      setSummaryErrors((current) => ({
        ...current,
        [prescriptionId]:
          error.response?.data?.detail ||
          error.message ||
          'Could not generate the summary. Please try again.',
      }))
    } finally {
      setSummaryLoadingId(null)
    }
  }

  const totalMedicines = myPrescriptions.reduce(
    (total, prescription) =>
      total +
      (Array.isArray(prescription.medicines)
        ? prescription.medicines.length
        : 0),
    0
  )

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user_role')
    localStorage.removeItem('token')
    setLoggedInRole(null)
    setUserProfile(null)
    setDoctorProfile(null)
    setMyPrescriptions([])
    setMyAppointments([])
    setAiMessages([])
    setAiQuestion('')
    setActivePage('Overview')
    setDoctorPage('Overview')
    setMobileMenu(false)
    setSettingsOpen(false)
    setNotificationsOpen(false)
    setNotifications([])
    setNotificationsError('')
    setScreen('welcome')
  }

  const handleDashboardSearch = (event) => {
    if (event.key !== 'Enter') return
    const query = dashboardSearch.trim().toLowerCase()
    if (!query) return
    const match = navigation.find((item) => item.name.toLowerCase().includes(query))
    if (match) {
      setActivePage(match.name)
      setDashboardSearch('')
      setMobileMenu(false)
    } else {
      alert('No matching dashboard section found. Try Overview, Prescriptions, AI Assistant, Appointments, Find Doctors or My Profile.')
    }
  }

  // Welcome screen
  if (screen === 'welcome') {
    return (
      <Welcome
        onContinue={(role) => {
          setSelectedRole(role)
          setScreen('login')
        }}
      />
    )
  }

  // Login screen
  if (screen === 'login') {
    return (
      <Login
        role={selectedRole}
        onBack={() => setScreen('welcome')}
        onSignup={() => setScreen('signup')}
       onLogin={async (data) => {
  try {
    const response = await api.get('/users/me')

    setUserProfile(response.data)
    setLoggedInRole(data.role)

    setScreen(
      data.role === 'doctor' ? 'doctor-dashboard' : 'dashboard'
    )
  } catch (error) {
    console.error('Profile fetch failed:', error)
    alert('Unable to load your profile. Please login again.')
  }
}}
      />
    )
  }

  // Signup screen
  if (screen === 'signup') {
    return (
      <Signup
        role={selectedRole}
        onBack={() => setScreen('login')}
        onRegistered={() => setScreen('login')}
      />
    )
  }

  // Doctor dashboard
  if (screen === 'doctor-dashboard') {
    const doctorNav = [
      { name: 'Overview', icon: LayoutDashboard },
      { name: 'My Patients', icon: UserRound },
      { name: 'Appointments', icon: CalendarDays },
      { name: 'Prescriptions', icon: FileText },
      { name: 'Profile', icon: Settings },
    ]
    const filteredDoctorPatients = doctorPatients.filter((patient) => {
      const term = doctorPatientFilter.trim().toLowerCase()
      return !term || [patient.name, patient.email, patient.phone, String(patient.patient_id)]
        .some((value) => String(value || '').toLowerCase().includes(term))
    })
    const doctorCard = {
      border: '1px solid var(--medical-border)',
      borderRadius: 16,
      background: 'var(--medical-surface-soft)',
      color: 'var(--medical-ink)',
      padding: 20,
      boxShadow: '0 10px 28px rgba(0, 0, 0, 0.18)',
    }
    const doctorButton = {
      border: 0, borderRadius: 10, padding: '9px 13px',
      background: 'var(--medical-primary)', color: 'var(--medical-on-primary)', fontWeight: 700,
      cursor: 'pointer', fontSize: 12,
    }
    const muted = { color: 'var(--medical-muted)', fontSize: 13 }
    return (
      <div className="doctor-app" style={{ minHeight: '100vh', display: 'flex', background: 'var(--medical-surface)', color: 'var(--medical-ink)', fontFamily: 'Inter, sans-serif' }}>
        <aside style={{ width: 250, background: 'var(--medical-surface)', borderRight: '1px solid var(--medical-border)', padding: 22, display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div style={{ width: 42, height: 42, borderRadius: 14, background: 'var(--medical-surface)', color: 'var(--medical-primary)', display: 'grid', placeItems: 'center' }}><Activity size={23}/></div>
            <div><h2 style={{ margin: 0, fontSize: 21 }}>MediSync<span style={{ color: 'var(--medical-primary)' }}>AI</span></h2><small style={{ color: 'var(--medical-muted)', letterSpacing: 1 }}>DOCTOR WORKSPACE</small></div>
          </div>
          <div>
            <p style={{ ...muted, fontWeight: 800, letterSpacing: 1 }}>WORKSPACE</p>
            <nav style={{ display: 'grid', gap: 7 }}>
              {doctorNav.map((item) => {
                const Icon = item.icon
                return <button key={item.name} onClick={() => setDoctorPage(item.name)} style={{ display: 'flex', alignItems: 'center', gap: 11, width: '100%', padding: '12px 13px', border: 0, borderRadius: 11, textAlign: 'left', background: doctorPage === item.name ? 'var(--medical-surface)' : 'transparent', color: doctorPage === item.name ? 'var(--medical-primary)' : 'var(--medical-muted)', fontWeight: 700, cursor: 'pointer' }}><Icon size={18}/>{item.name}</button>
              })}
            </nav>
          </div>
          <div style={{ marginTop: 'auto', padding: 14, borderRadius: 14, background: 'var(--medical-success-soft)' }}>
            <ShieldCheck size={20} color="var(--medical-success)"/>
            <strong style={{ display: 'block', marginTop: 8, fontSize: 13 }}>Patient privacy matters</strong>
            <p style={{ ...muted, marginBottom: 0 }}>Only access records for patients assigned to your care.</p>
          </div>
          <button onClick={handleLogout} style={{ ...doctorButton, background: 'var(--medical-danger-soft)', color: 'var(--medical-danger)' }}>Log out</button>
        </aside>

        <main style={{ flex: 1, minWidth: 0 }}>
          <header style={{ position: 'relative', minHeight: 76, background: 'var(--medical-surface)', borderBottom: '1px solid var(--medical-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 28px', gap: 16 }}>
            <div><p style={{ ...muted, margin: 0 }}>Doctor workspace</p><h2 style={{ margin: '4px 0 0', fontSize: 21 }}>{doctorPage}</h2></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ position: 'relative' }}>
                <button type="button" onClick={() => setNotificationsOpen((open) => !open)} aria-label="Notifications" aria-expanded={notificationsOpen} style={{ position: 'relative', width: 40, height: 40, display: 'grid', placeItems: 'center', border: '1px solid var(--medical-border)', borderRadius: 12, background: 'var(--medical-surface)', color: 'var(--medical-primary)', cursor: 'pointer' }}>
                  <Bell size={19} />
                  {unreadNotificationCount > 0 && <span style={{ position: 'absolute', top: -5, right: -5, minWidth: 17, height: 17, padding: '0 4px', display: 'grid', placeItems: 'center', borderRadius: 20, background: 'var(--medical-danger)', color: '#fff', fontSize: 10, fontWeight: 800 }}>{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span>}
                </button>
                {notificationsOpen && renderNotificationsPanel()}
              </div>
              <div style={{ textAlign: 'right' }}><strong>{doctorProfile?.name || userProfile?.full_name || 'Doctor'}</strong><p style={{ ...muted, margin: '3px 0 0' }}>{doctorProfile?.specialty || 'Medical professional'}</p></div>
            </div>
          </header>

          <div style={{ padding: 28, maxWidth: 1300, margin: '0 auto' }}>
            {doctorError && <div role="alert" style={{ marginBottom: 18, padding: 13, borderRadius: 11, background: 'var(--medical-danger-soft)', color: 'var(--medical-danger)' }}>{doctorError}</div>}
            {doctorLoading ? <div style={doctorCard}>Loading your doctor workspace…</div> : (
              <>
                {doctorPage === 'Overview' && <>
                  <div style={{ marginBottom: 22 }}>
                    <p style={{ color: 'var(--medical-primary)', fontWeight: 800, letterSpacing: 1, fontSize: 11 }}>MEDISYNC AI · CLINICAL WORKSPACE</p>
                    <h1 style={{ margin: '5px 0', fontSize: 30 }}>Welcome, {doctorProfile?.name?.split(' ')[0] || 'Doctor'}</h1>
                    <p style={muted}>Here is an overview of your patients and care schedule.</p>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 15, marginBottom: 20 }}>
                    {[
                      ['Assigned patients', doctorPatients.length, UserRound],
                      ['Appointments', doctorAppointments.length, CalendarDays],
                      ['Prescriptions uploaded', doctorPrescriptions.length, FileText],
                    ].map(([label, value, Icon]) => <div key={label} style={doctorCard}><Icon size={21} color="var(--medical-primary)"/><h2 style={{ fontSize: 30, margin: '13px 0 4px' }}>{value}</h2><p style={{ ...muted, margin: 0 }}>{label}</p></div>)}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16 }}>
                    <section style={doctorCard}><h3 style={{ marginTop: 0 }}>Upcoming / recent appointments</h3>{doctorAppointments.slice(0, 5).map((item) => <div key={item.appointment_id} style={{ padding: '11px 0', borderTop: '1px solid var(--medical-border)' }}><strong>Patient #{item.patient_id}</strong><p style={{ ...muted, margin: '4px 0' }}>{formatAppointmentDateTime(item.appointment_time)} · {item.status}</p></div>)}{doctorAppointments.length === 0 && <p style={muted}>No appointments yet.</p>}<button style={{ ...doctorButton, marginTop: 10 }} onClick={() => setDoctorPage('Appointments')}>Manage appointments</button></section>
                    <section style={doctorCard}><h3 style={{ marginTop: 0 }}>Quick actions</h3><p style={muted}>Open your patient list or upload a prescription for an assigned patient.</p><div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}><button style={doctorButton} onClick={() => setDoctorPage('My Patients')}>View patients</button><button style={{ ...doctorButton, background: 'var(--medical-success)' }} onClick={() => setDoctorPage('Prescriptions')}>Upload prescription</button></div></section>
                  </div>
                </>}

                {doctorPage === 'My Patients' && <section style={doctorCard}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}><div><h2 style={{ margin: '0 0 5px' }}>My patients</h2><p style={muted}>Patients with at least one appointment assigned to you.</p></div><input value={doctorPatientFilter} onChange={(e) => setDoctorPatientFilter(e.target.value)} placeholder="Search patients…" style={{ padding: 11, border: '1px solid var(--medical-border)', borderRadius: 10, minWidth: 220 }}/></div>
                  <div style={{ display: 'grid', gap: 10, marginTop: 15 }}>
                    {filteredDoctorPatients.map((patient) => <div key={patient.patient_id} style={{ padding: 14, border: '1px solid var(--medical-border)', borderRadius: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <div>
                          <strong>{patient.name || `Patient #${patient.patient_id}`}</strong>
                          <p style={{ ...muted, margin: '4px 0' }}>{patient.email || 'Email unavailable'} · {patient.phone || 'Phone unavailable'}</p>
                          <small style={{ color: 'var(--medical-muted)' }}>{patient.appointments_count} appointment(s) · Blood group: {patient.blood_group || 'Not provided'}</small>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button style={{ ...doctorButton, background: 'var(--medical-surface)', color: 'var(--medical-primary)', border: '1px solid var(--medical-border)' }} onClick={() => toggleDoctorPatientDetails(patient.patient_id)}>{expandedDoctorPatient === patient.patient_id ? 'Hide details' : 'View details'}</button>
                          <button style={doctorButton} onClick={() => { setDoctorUploadPatient(String(patient.user_id)); setDoctorPage('Prescriptions') }}>Create prescription</button>
                        </div>
                      </div>
                      {expandedDoctorPatient === patient.patient_id && <div style={{ marginTop: 14, padding: 15, borderRadius: 12, background: 'var(--medical-surface-soft)', border: '1px solid var(--medical-border)' }}>
                        <h4 style={{ margin: '0 0 12px', color: 'var(--medical-ink)' }}>Patient health profile</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 13 }}>
                          <div><small style={muted}>Date of birth</small><div style={{ fontWeight: 600, marginTop: 3 }}>{patient.date_of_birth ? new Date(patient.date_of_birth).toLocaleDateString('en-IN') : 'Not provided'}</div></div>
                          <div><small style={muted}>Gender</small><div style={{ fontWeight: 600, marginTop: 3 }}>{patient.gender || 'Not provided'}</div></div>
                          <div><small style={muted}>Blood group</small><div style={{ fontWeight: 600, marginTop: 3 }}>{patient.blood_group || 'Not provided'}</div></div>
                          <div><small style={muted}>Phone</small><div style={{ fontWeight: 600, marginTop: 3 }}>{patient.phone || 'Not provided'}</div></div>
                          <div style={{ gridColumn: '1 / -1' }}><small style={muted}>Address</small><div style={{ fontWeight: 600, marginTop: 3 }}>{patient.address || 'Not provided'}</div></div>
                          <div><small style={muted}>Latest appointment</small><div style={{ fontWeight: 600, marginTop: 3 }}>{patient.latest_appointment ? formatAppointmentDateTime(patient.latest_appointment) : 'Not available'}</div></div>
                        </div>
                        <div style={{ marginTop: 18, paddingTop: 15, borderTop: '1px solid var(--medical-border)' }}>
                          <h4 style={{ margin: '0 0 10px', color: 'var(--medical-ink)' }}>Prescription history</h4>
                          {doctorPatientPrescriptionsLoading === patient.patient_id ? (
                            <p style={muted}>Loading prescription history…</p>
                          ) : doctorPatientPrescriptionsError[patient.patient_id] ? (
                            <p role="alert" style={{ color: 'var(--medical-danger)', fontSize: 13 }}>{doctorPatientPrescriptionsError[patient.patient_id]}</p>
                          ) : (doctorPatientPrescriptionRecords[patient.patient_id] || []).length > 0 ? (
                            <>
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                                {[
                                  ['all', 'All Records'],
                                  ['patient', 'Patient Uploaded'],
                                  ['doctor', 'Doctor Uploaded'],
                                ].map(([value, label]) => (
                                  <button
                                    key={value}
                                    type="button"
                                    onClick={() => setDoctorPrescriptionFilter(value)}
                                    aria-pressed={doctorPrescriptionFilter === value}
                                    style={{
                                      padding: '7px 11px',
                                      borderRadius: 9,
                                      border: doctorPrescriptionFilter === value ? '1px solid var(--medical-border)' : '1px solid var(--medical-border)',
                                      background: doctorPrescriptionFilter === value ? 'var(--medical-surface-soft)' : 'var(--medical-surface-soft)',
                                      color: doctorPrescriptionFilter === value ? 'var(--medical-primary)' : 'var(--medical-primary)',
                                      fontSize: 12,
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {label}
                                  </button>
                                ))}
                              </div>
                              {(() => {
                                const allRecords = doctorPatientPrescriptionRecords[patient.patient_id] || []
                                const visibleRecords = doctorPrescriptionFilter === 'all'
                                  ? allRecords
                                  : allRecords.filter((record) => getPrescriptionUploadType(record) === doctorPrescriptionFilter)

                                return visibleRecords.length > 0 ? (
                                  <div style={{ display: 'grid', gap: 9 }}>
                                    {visibleRecords.map((record) => {
                                      const uploadType = getPrescriptionUploadType(record)
                                      const uploadLabel = uploadType === 'patient'
                                        ? 'Patient uploaded'
                                        : uploadType === 'doctor'
                                          ? 'Doctor uploaded'
                                          : 'Uploader not identified'

                                      return (
                                        <div key={record.prescription_id} style={{ padding: 12, background: 'var(--medical-surface-soft)', border: '1px solid var(--medical-border)', borderRadius: 10 }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                            <strong style={{ color: 'var(--medical-ink)' }}>{record.filename || `Prescription #${record.prescription_id}`}</strong>
                                            <span style={{ padding: '4px 8px', borderRadius: 20, background: uploadType === 'patient' ? 'var(--medical-surface)' : uploadType === 'doctor' ? 'var(--medical-success-soft)' : 'var(--medical-surface)', color: uploadType === 'patient' ? 'var(--medical-primary)' : uploadType === 'doctor' ? 'var(--medical-success)' : 'var(--medical-muted)', fontSize: 11, fontWeight: 700 }}>
                                              {uploadLabel}
                                            </span>
                                          </div>
                                          <p style={{ ...muted, margin: '4px 0 0' }}>
                                            Prescription #{record.prescription_id}
                                            {record.uploaded_at ? ` · ${new Date(record.uploaded_at).toLocaleString('en-IN')}` : ''}
                                            {record.source ? ` · ${record.source}` : ''}
                                          </p>
                                          {record.general_instructions && (
                                            <div style={{ marginTop: 9, padding: 10, background: 'var(--medical-surface-soft)', borderRadius: 8 }}>
                                              <small style={{ color: 'var(--medical-primary)', fontWeight: 800 }}>GENERAL INSTRUCTIONS</small>
                                              <p style={{ margin: '4px 0 0', color: 'var(--medical-primary)', fontSize: 13, whiteSpace: 'pre-wrap' }}>{record.general_instructions}</p>
                                            </div>
                                          )}
                                        </div>
                                      )
                                    })}
                                  </div>
                                ) : (
                                  <p style={muted}>No {doctorPrescriptionFilter === 'patient' ? 'patient-uploaded' : 'doctor-uploaded'} prescriptions found.</p>
                                )
                              })()}
                            </>
                          ) : (
                            <p style={muted}>No prescriptions are recorded for this patient yet.</p>
                          )}
                        </div>
                      </div>}
                    </div>)}
                    {filteredDoctorPatients.length === 0 && <p style={muted}>No matching assigned patients found.</p>}
                  </div>
                </section>}

                {doctorPage === 'Appointments' && <section style={doctorCard}>
                  <h2 style={{ marginTop: 0 }}>Appointment management</h2><p style={muted}>Review and update appointments booked with you.</p>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {doctorAppointments.map((item) => <div key={item.appointment_id} style={{ padding: 15, border: '1px solid var(--medical-border)', borderRadius: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 15, flexWrap: 'wrap' }}><div><strong>Appointment #{item.appointment_id} · Patient #{item.patient_id}</strong><p style={{ ...muted, margin: '5px 0' }}>{formatAppointmentDateTime(item.appointment_time)}</p><div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                          <small style={{ color: 'var(--medical-muted)' }}>Reference: {item.reference_id}</small>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '5px 10px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 800,
                            letterSpacing: '.45px',
                            textTransform: 'uppercase',
                            background: item.status === 'confirmed' ? 'var(--medical-success-soft)' : item.status === 'scheduled' ? 'var(--medical-surface-soft)' : item.status === 'rejected' ? 'var(--medical-surface-soft)' : item.status === 'completed' ? 'var(--medical-success-soft)' : item.status === 'cancelled' ? 'var(--medical-surface-soft)' : 'var(--medical-surface)',
                            color: item.status === 'confirmed' ? 'var(--medical-success)' : item.status === 'scheduled' ? 'var(--medical-primary)' : item.status === 'rejected' ? 'var(--medical-danger)' : item.status === 'completed' ? 'var(--medical-success)' : item.status === 'cancelled' ? 'var(--medical-muted)' : 'var(--medical-muted)',
                            border: '1px solid var(--medical-border)'
                          }}>
                            {item.status || 'Unknown'}
                          </span>
                        </div></div>{(() => {
                          const availableActions = item.status === 'scheduled'
                            ? [['confirmed', 'Confirm'], ['rejected', 'Reject'], ['cancelled', 'Cancel']]
                            : item.status === 'confirmed'
                              ? [['completed', 'Complete'], ['cancelled', 'Cancel']]
                              : []
                          return availableActions.length > 0 ? (
                            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                              {availableActions.map(([value, label]) => <button key={value} disabled={doctorStatusLoading === item.appointment_id} onClick={() => handleDoctorAppointmentStatus(item.appointment_id, value)} style={{ ...doctorButton, background: value === 'rejected' || value === 'cancelled' ? 'var(--medical-danger-soft)' : value === 'completed' ? 'var(--medical-success)' : 'var(--medical-primary)', color: value === 'rejected' || value === 'cancelled' ? 'var(--medical-danger)' : 'var(--medical-on-primary)', opacity: doctorStatusLoading === item.appointment_id ? .6 : 1 }}>{doctorStatusLoading === item.appointment_id ? 'Saving…' : label}</button>)}
                            </div>
                          ) : <small style={{ color: 'var(--medical-muted)', fontWeight: 600 }}>No further actions</small>
                        })()}</div>)}
                    {doctorAppointments.length === 0 && <p style={muted}>No appointments to manage yet.</p>}
                  </div>
                </section>}

                {doctorPage === 'Prescriptions' && <section style={doctorCard}>
                  <h2 style={{ marginTop: 0 }}>Prescription management</h2><p style={muted}>Upload a prescription for a patient assigned to your care. Gemini will extract the medicine details and save the record to that patient's account.</p>
                  <form onSubmit={handleDoctorPrescriptionUpload} style={{ display: 'grid', gap: 13, maxWidth: 620, padding: 17, borderRadius: 14, background: 'var(--medical-surface)', border: '1px solid var(--medical-border)' }}>
                    <label style={{ fontWeight: 700, fontSize: 13 }}>Select assigned patient</label>
                    <select value={doctorUploadPatient} onChange={(e) => setDoctorUploadPatient(e.target.value)} required style={{ padding: 12, border: '1px solid var(--medical-border)', borderRadius: 10, background: 'var(--medical-surface)' }}><option value="">Choose patient</option>{doctorPatients.map((patient) => <option key={patient.patient_id} value={patient.user_id}>{patient.name || `Patient #${patient.patient_id}`} · {patient.email || ''}</option>)}</select>
                    <label style={{ fontWeight: 700, fontSize: 13 }}>Prescription file (PDF/JPG/PNG)</label>
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(e) => setDoctorUploadFile(e.target.files?.[0] || null)} required/>
                    <button type="submit" disabled={doctorUploadLoading || doctorPatients.length === 0} style={{ ...doctorButton, width: 'fit-content', padding: '11px 17px' }}>{doctorUploadLoading ? 'AI is scanning…' : 'Upload and scan prescription'}</button>
                    {doctorUploadMessage && <p role="status" style={{ margin: 0, color: doctorUploadMessage.toLowerCase().includes('fail') || doctorUploadMessage.toLowerCase().includes('select') ? 'var(--medical-danger)' : 'var(--medical-success)' }}>{doctorUploadMessage}</p>}
                  </form>
                  <h3 style={{ marginTop: 24 }}>Your uploaded prescriptions</h3>
                  <div style={{ display: 'grid', gap: 9 }}>{doctorPrescriptions.map((item) => <div key={item.id} style={{ padding: 13, border: '1px solid var(--medical-border)', borderRadius: 11 }}><strong>{item.filename || `Prescription #${item.id}`}</strong><p style={{ ...muted, margin: '4px 0' }}>Prescription #{item.id} · Patient profile #{item.patient_id} · {item.uploaded_at ? new Date(item.uploaded_at).toLocaleString('en-IN') : 'Date unavailable'}</p></div>)}{doctorPrescriptions.length === 0 && <p style={muted}>No prescriptions uploaded by you yet.</p>}</div>
                </section>}

                {doctorPage === 'Profile' && <section style={doctorCard}>
                  <h2 style={{ marginTop: 0 }}>Professional profile</h2>
                  {doctorProfile ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>{[['Full name',doctorProfile.name],['Email',doctorProfile.email],['Specialty',doctorProfile.specialty],['Qualification',doctorProfile.qualification],['Experience',doctorProfile.experience_years == null ? null : `${doctorProfile.experience_years} years`],['Registration number',doctorProfile.registration_number],['Clinic',doctorProfile.clinic_name],['Clinic address',doctorProfile.clinic_address],['Phone',doctorProfile.phone]].map(([label,value]) => <div key={label} style={{ padding: 14, background: 'var(--medical-surface)', borderRadius: 12 }}><small style={{ color: 'var(--medical-muted)' }}>{label}</small><strong style={{ display: 'block', marginTop: 5 }}>{value || 'Not provided'}</strong></div>)}</div> : <p style={muted}>Profile details unavailable.</p>}
                </section>}
              </>
            )}
          </div>
        </main>
      </div>
    )
  }

  // Patient dashboard
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-icon">
            <Activity size={23} />
          </div>

          <div>
            <h2>MediSync<span>AI</span></h2>
            <p>YOUR HEALTH COMPANION</p>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="nav-list">
          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? 'active' : ''}`}
                onClick={() => {
                  setActivePage(item.name)
                  setMobileMenu(false)
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>

                {item.name === 'AI Health Assistant' && (
                  <span className="nav-new">AI</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <ShieldCheck size={20} />
            </div>
            <h4>Your health, protected.</h4>
            <p>Your medical records stay private and secure.</p>
          </div>

          <button className="nav-item" onClick={() => setSettingsOpen(true)}>
            <Settings size={19} />
            <span>Account settings</span>
          </button>

          <button
            className="nav-item"
            onClick={handleLogout}
            style={{ color: 'var(--medical-danger)', marginTop: 4 }}
          >
            <LogOut size={19} />
            <span>Log out</span>
          </button>

          <div className="profile-mini">
            <div className="avatar">
              {userProfile?.full_name?.charAt(0)?.toUpperCase() || 'P'}
            </div>

            <div className="profile-info">
              <strong>{userProfile?.full_name || 'Patient'}</strong>
              <span>Patient Account</span>
            </div>

            <ChevronRight size={17} />
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileMenu(true)}
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            Workspace <ChevronRight size={15} />
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                value={dashboardSearch}
                onChange={(event) => setDashboardSearch(event.target.value)}
                onKeyDown={handleDashboardSearch}
                placeholder="Search sections…"
                aria-label="Search dashboard sections and press Enter"
              />
              <kbd>Enter</kbd>
            </div>

            <button
              className="notification-btn"
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen((open) => !open)}
              style={{ position: 'relative' }}
            >
              <Bell size={19} />
              {unreadNotificationCount > 0 && <span style={{ position: 'absolute', top: -5, right: -5, minWidth: 17, height: 17, padding: '0 4px', display: 'grid', placeItems: 'center', borderRadius: 20, background: 'var(--medical-danger)', color: '#fff', fontSize: 10, fontWeight: 800 }}>{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span>}
            </button>

            <div className="top-avatar">
  {userProfile?.full_name?.charAt(0)?.toUpperCase() || 'P'}</div>
          </div>
          {notificationsOpen && (
            <div style={{ position: 'absolute', right: 24, top: 72, zIndex: 30 }}>
              {renderNotificationsPanel()}
            </div>
          )}
        </header>

        <div className="dashboard-content">
          {activePage === 'My Profile' ? (
            <>
              {patientProfileToast && (
                <motion.div
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, y: -12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    position: 'fixed',
                    top: 94,
                    right: 28,
                    zIndex: 1000,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    padding: '14px 18px',
                    border: '1px solid var(--medical-border)',
                    borderRadius: 14,
                    background: 'var(--medical-success-soft)',
                    color: 'var(--medical-success)',
                    boxShadow: '0 12px 32px rgba(25, 90, 65, 0.16)',
                    fontSize: 14,
                    fontWeight: 700,
                    maxWidth: 'min(360px, calc(100vw - 40px))',
                  }}
                >
                  <CheckCircle2 size={21} />
                  <span>{patientProfileToast}</span>
                </motion.div>
              )}
              <div className="welcome-row">
                <div>
                  <div className="eyebrow"><UserRound size={14} /> YOUR PERSONAL DETAILS</div>
                  <h1>My health profile</h1>
                  <p>Add or update your personal and basic health information. Only share accurate details.</p>
                </div>
              </div>

              <section className="panel" style={{ padding: 22, maxWidth: 900 }}>
                {patientProfileLoading ? (
                  <p className="empty-state">Loading your profile…</p>
                ) : (
                  <form onSubmit={handlePatientProfileSave} style={{ display: 'grid', gap: 16 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 15 }}>
                      <label style={{ display: 'grid', gap: 7, color: 'var(--medical-ink)', fontSize: 13, fontWeight: 700 }}>
                        Date of birth
                        <input
                          type="date"
                          name="date_of_birth"
                          value={patientProfile.date_of_birth}
                          onChange={handlePatientProfileChange}
                          disabled={!patientProfileEditing || patientProfileSaving}
                          style={{ width: '100%', boxSizing: 'border-box', padding: 12, border: '1px solid var(--medical-border)', borderRadius: 10 }}
                        />
                      </label>

                      <label style={{ display: 'grid', gap: 7, color: 'var(--medical-ink)', fontSize: 13, fontWeight: 700 }}>
                        Gender
                        <select
                          name="gender"
                          value={patientProfile.gender}
                          onChange={handlePatientProfileChange}
                          disabled={!patientProfileEditing || patientProfileSaving}
                          style={{ width: '100%', boxSizing: 'border-box', padding: 12, border: '1px solid var(--medical-border)', borderRadius: 10, background: 'var(--medical-surface)' }}
                        >
                          <option value="">Select gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </label>

                      <label style={{ display: 'grid', gap: 7, color: 'var(--medical-ink)', fontSize: 13, fontWeight: 700 }}>
                        Phone number
                        <input
                          type="tel"
                          name="phone"
                          value={patientProfile.phone}
                          onChange={handlePatientProfileChange}
                          disabled={!patientProfileEditing || patientProfileSaving}
                          placeholder="Enter phone number"
                          maxLength={20}
                          style={{ width: '100%', boxSizing: 'border-box', padding: 12, border: '1px solid var(--medical-border)', borderRadius: 10 }}
                        />
                      </label>

                      <label style={{ display: 'grid', gap: 7, color: 'var(--medical-ink)', fontSize: 13, fontWeight: 700 }}>
                        Blood group
                        <select
                          name="blood_group"
                          value={patientProfile.blood_group}
                          onChange={handlePatientProfileChange}
                          disabled={!patientProfileEditing || patientProfileSaving}
                          style={{ width: '100%', boxSizing: 'border-box', padding: 12, border: '1px solid var(--medical-border)', borderRadius: 10, background: 'var(--medical-surface)' }}
                        >
                          <option value="">Select blood group</option>
                          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
                            <option key={group} value={group}>{group}</option>
                          ))}
                        </select>
                      </label>

                      <label style={{ display: 'grid', gap: 7, color: 'var(--medical-ink)', fontSize: 13, fontWeight: 700 }}>
                        Emergency contact
                        <input
                          type="tel"
                          name="emergency_contact"
                          value={patientProfile.emergency_contact}
                          onChange={handlePatientProfileChange}
                          disabled={!patientProfileEditing || patientProfileSaving}
                          placeholder="Emergency contact number"
                          maxLength={20}
                          style={{ width: '100%', boxSizing: 'border-box', padding: 12, border: '1px solid var(--medical-border)', borderRadius: 10 }}
                        />
                      </label>

                      <label style={{ display: 'grid', gap: 7, color: 'var(--medical-ink)', fontSize: 13, fontWeight: 700 }}>
                        Address
                        <input
                          type="text"
                          name="address"
                          value={patientProfile.address}
                          onChange={handlePatientProfileChange}
                          disabled={!patientProfileEditing || patientProfileSaving}
                          placeholder="Enter your address"
                          maxLength={255}
                          style={{ width: '100%', boxSizing: 'border-box', padding: 12, border: '1px solid var(--medical-border)', borderRadius: 10 }}
                        />
                      </label>
                    </div>

                    <p style={{ margin: 0, color: 'var(--medical-muted)', fontSize: 12, lineHeight: 1.5 }}>
                      These fields are optional. Leave any field blank if you do not know the information or do not wish to provide it.
                    </p>

                    {patientProfileError && (
                      <p role="alert" style={{ margin: 0, padding: 12, borderRadius: 10, background: 'var(--medical-danger-soft)', color: 'var(--medical-danger)' }}>
                        {patientProfileError}
                      </p>
                    )}
                    {patientProfileMessage && !patientProfileEditing && (
                      <p role="status" style={{ margin: 0, padding: 12, borderRadius: 10, background: 'var(--medical-success-soft)', color: 'var(--medical-success)' }}>
                        {patientProfileMessage}
                      </p>
                    )}

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        className="primary-btn"
                        type="submit"
                        disabled={patientProfileSaving || (patientProfileSaved && !patientProfileEditing)}
                        style={{
                          opacity: patientProfileSaved && !patientProfileEditing ? 0.65 : 1,
                          cursor: patientProfileSaved && !patientProfileEditing ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {patientProfileSaving
                          ? 'Saving…'
                          : patientProfileSaved && !patientProfileEditing
                            ? 'Saved ✓'
                            : patientProfileSaved
                              ? 'Save changes'
                              : 'Save profile'}
                      </button>

                      {patientProfileSaved && !patientProfileEditing && (
                        <button
                          className="primary-btn"
                          type="button"
                          onClick={() => {
                            setPatientProfileMessage('')
                            setPatientProfileError('')
                            setPatientProfileEditing(true)
                          }}
                        >
                          Edit Profile
                        </button>
                      )}

                      {patientProfileSaved && patientProfileEditing && (
                        <button
                          type="button"
                          onClick={() => {
                            setPatientProfile(savedPatientProfile || patientProfile)
                            setPatientProfileEditing(false)
                            setPatientProfileError('')
                            setPatientProfileMessage('')
                          }}
                          disabled={patientProfileSaving}
                          style={{ padding: '12px 18px', borderRadius: 12, border: '1px solid var(--medical-border)', background: 'var(--medical-surface)', color: 'var(--medical-muted)', fontWeight: 700, cursor: patientProfileSaving ? 'not-allowed' : 'pointer' }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </section>
            </>
          ) : activePage === 'My Prescriptions' ? (
            <>
              <div className="welcome-row">
                <div><div className="eyebrow"><FileText size={14} /> YOUR MEDICAL RECORDS</div><h1>My prescriptions</h1><p>View the prescriptions you have uploaded and the medicine details extracted from them.</p></div>
                <button className="primary-btn" onClick={() => { setUploadOpen(true); setUploadError(''); setUploadResult(null) }}><Plus size={18} /> Add prescription</button>
              </div>
              {prescriptionsLoading ? <p className="empty-state">Loading prescriptions…</p> : prescriptionsError ? <p role="alert" className="empty-state">{prescriptionsError}</p> : myPrescriptions.length === 0 ? <section className="panel"><h3>No prescriptions yet</h3><p>Upload a clear PDF or image to get started.</p><button className="primary-btn" onClick={() => setUploadOpen(true)}><Upload size={17}/> Upload prescription</button></section> : (
                <div style={{display:'grid', gap:16}}>
                  {myPrescriptions.map((item) => (
                    <section className="panel" key={item.id} style={{padding:22}}>
                      <div style={{display:'flex', justifyContent:'space-between', gap:12, alignItems:'center', flexWrap:'wrap'}}>
                        <div style={{display:'flex', gap:12, alignItems:'center'}}><div className="document-icon blue"><FileText size={21}/></div><div><h3 style={{margin:'0 0 5px'}}>{item.filename || `Prescription #${item.id}`}</h3><p style={{margin:0,color:'var(--medical-muted)',fontSize:13}}>{item.created_at ? new Date(item.created_at).toLocaleString('en-IN') : 'Date unavailable'} · {item.medicines?.length || 0} medicines</p></div></div>
                        <button className="text-link" onClick={() => setExpandedPrescription(expandedPrescription === item.id ? null : item.id)}>{expandedPrescription === item.id ? 'Hide details' : 'View medicines'} <ChevronRight size={15}/></button>
                      </div>
                      {expandedPrescription === item.id && (
                        <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>
                          <div style={{ display: 'grid', gap: 10 }}>
                            {(item.medicines || []).map((medicine, index) => (
                              <div
                                key={`${item.id}-${index}`}
                                style={{
                                  padding: 14,
                                  border: '1px solid var(--medical-border)',
                                  borderRadius: 13,
                                  background: 'var(--medical-surface)',
                                }}
                              >
                                <strong style={{ color: 'var(--medical-ink)' }}>
                                  {medicine.medicine_name || 'Medicine name unavailable'}
                                </strong>
                                <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--medical-muted)' }}>
                                  {[medicine.dosage, medicine.frequency, medicine.duration]
                                    .filter(Boolean)
                                    .join(' · ') || 'No additional details extracted'}
                                </p>
                                {medicine.instructions && (
                                  <p style={{ margin: '5px 0 0', fontSize: 13, color: 'var(--medical-muted)' }}>
                                    {medicine.instructions}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>

                          <div
                            style={{
                              padding: 16,
                              border: '1px solid var(--medical-border)',
                              borderRadius: 13,
                              background: 'var(--medical-surface)',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                              <FileText size={17} color="var(--medical-primary)" />
                              <strong style={{ color: 'var(--medical-ink)', fontSize: 14 }}>
                                General Instructions
                              </strong>
                            </div>
                            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'var(--medical-muted)' }}>
                              {typeof item.general_instructions === 'string' && item.general_instructions.trim()
                                ? item.general_instructions
                                : 'No general instructions were detected in this prescription.'}
                            </p>
                          </div>

                          <div style={{ display: 'grid', gap: 10 }}>
                            <button
                              type="button"
                              className="primary-btn"
                              onClick={() => handleGeneratePrescriptionSummary(item.id)}
                              disabled={summaryLoadingId === item.id}
                              style={{ width: 'fit-content', opacity: summaryLoadingId === item.id ? 0.7 : 1 }}
                            >
                              <Sparkles size={16} />
                              {summaryLoadingId === item.id
                                ? 'Generating summary…'
                                : prescriptionSummaries[item.id]
                                  ? 'Refresh AI summary'
                                  : 'Generate AI summary'}
                            </button>

                            {summaryErrors[item.id] && (
                              <p role="alert" style={{ margin: 0, padding: 12, borderRadius: 10, background: 'var(--medical-danger-soft)', color: 'var(--medical-danger)', fontSize: 13 }}>
                                {summaryErrors[item.id]}
                              </p>
                            )}

                            {prescriptionSummaries[item.id] && (
                              <div style={{ padding: 16, border: '1px solid var(--medical-border)', borderRadius: 13, background: 'var(--medical-success-soft)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                  <Sparkles size={17} color="var(--medical-success)" />
                                  <strong style={{ color: 'var(--medical-success)', fontSize: 14 }}>AI Prescription Summary</strong>
                                </div>
                                <MarkdownContent content={prescriptionSummaries[item.id]} />
                                <p style={{ margin: '10px 0 0', fontSize: 11, color: 'var(--medical-muted)' }}>
                                  AI-generated summary of the uploaded prescription. Check the original prescription for exact instructions.
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </section>
                  ))}
                </div>
              )}
            </>
          ) : activePage === 'AI Health Assistant' ? (
            <>
              <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> MEDISYNC AI</div><h1>AI Health Assistant</h1><p>Ask questions about information available in your medical records.</p></div></div>
              <section className="panel" style={{padding:22,maxWidth:900}}>
                <div style={{display:'grid',gap:12,minHeight:220,maxHeight:440,overflowY:'auto',padding:4}}>
                  {aiMessages.length === 0 && <div className="suggestion"><MessageCircle size={17}/><span>Try asking: “What medicines are listed in my prescriptions?”</span></div>}
                  {aiMessages.map((message, index) => (
                    <div
                      key={index}
                      style={{
                        justifySelf: message.role === 'user' ? 'end' : 'stretch',
                        width: message.role === 'user' ? 'fit-content' : '100%',
                        maxWidth: message.role === 'user' ? '85%' : '100%',
                        padding: 14,
                        borderRadius: 14,
                        background: message.role === 'user' ? 'var(--medical-surface)' : 'var(--medical-success-soft)',
                        color: 'var(--medical-ink)',
                        lineHeight: 1.6,
                      }}
                    >
                      <strong style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
                        {message.role === 'user' ? 'You' : 'MediSync AI'}
                      </strong>
                      {message.role === 'assistant' && message.structured ? (
                        <div style={{ display: 'grid', gap: 12 }}>
                          <div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                              <strong style={{ fontSize: 16 }}>{message.structured.title || 'Your medical-record answer'}</strong>
                              {message.structured.category && (
                                <span style={{ fontSize: 11, textTransform: 'capitalize', padding: '3px 8px', borderRadius: 20, background: 'var(--medical-surface)', color: 'var(--medical-primary)' }}>
                                  {message.structured.category.replaceAll('_', ' ')}
                                </span>
                              )}
                            </div>
                            <MarkdownContent content={message.structured.answer || message.text} />
                          </div>

                          {Array.isArray(message.structured.sections) && message.structured.sections.map((section, sectionIndex) => (
                            <section key={`${index}-section-${sectionIndex}`} style={{ padding: 13, border: '1px solid var(--medical-border)', borderRadius: 12, background: 'var(--medical-surface-soft)' }}>
                              <div style={{ display: 'block', marginBottom: 7, color: 'var(--medical-ink)', fontWeight: 700 }}>
                                <MarkdownContent content={section.heading} />
                              </div>
                              {Array.isArray(section.items) && section.items.length > 0 ? (
                                <ul style={{ margin: 0, paddingLeft: 19, display: 'grid', gap: 5 }}>
                                  {section.items.map((item, itemIndex) => <li key={`${sectionIndex}-${itemIndex}`} style={{ fontSize: 13, color: 'var(--medical-muted)' }}><MarkdownContent content={item} /></li>)}
                                </ul>
                              ) : (
                                <p style={{ margin: 0, fontSize: 13, color: 'var(--medical-muted)' }}>No details were provided.</p>
                              )}
                            </section>
                          ))}

                          {Array.isArray(message.structured.missing_information) && message.structured.missing_information.length > 0 && (
                            <section style={{ padding: 13, border: '1px solid var(--medical-border)', borderRadius: 12, background: 'var(--medical-surface)' }}>
                              <strong style={{ display: 'block', marginBottom: 6, color: 'var(--medical-ink)', fontSize: 13 }}>Information not found in your records</strong>
                              <ul style={{ margin: 0, paddingLeft: 19, display: 'grid', gap: 4 }}>
                                {message.structured.missing_information.map((item, itemIndex) => <li key={itemIndex} style={{ fontSize: 12, color: 'var(--medical-ink)' }}><MarkdownContent content={item} /></li>)}
                              </ul>
                            </section>
                          )}

                          {Array.isArray(message.structured.sources) && message.structured.sources.length > 0 && (
                            <section style={{ padding: 13, border: '1px solid var(--medical-border)', borderRadius: 12, background: 'var(--medical-surface)' }}>
                              <strong style={{ display: 'block', marginBottom: 8, color: 'var(--medical-ink)', fontSize: 13 }}>Sources from your prescriptions</strong>
                              <div style={{ display: 'grid', gap: 8 }}>
                                {message.structured.sources.map((source, sourceIndex) => (
                                  <div key={`${index}-source-${source.prescription_id}-${sourceIndex}`} style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                                    <FileText size={16} color="var(--medical-primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                                    <div>
                                      <strong style={{ display: 'block', fontSize: 12 }}>Prescription #{source.prescription_id}</strong>
                                      <span style={{ display: 'block', fontSize: 12, color: 'var(--medical-muted)' }}>{source.filename || 'Filename unavailable'}</span>
                                      <span style={{ display: 'block', fontSize: 11, color: 'var(--medical-muted)' }}>
                                        {source.uploaded_at ? new Date(source.uploaded_at).toLocaleString('en-IN') : 'Date unavailable'}
                                        {source.source ? ` · ${source.source.replaceAll('_', ' ')}` : ''}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}

                          {message.structured.safety_note && (
                            <MarkdownContent content={message.structured.safety_note} />
                          )}
                        </div>
                      ) : (
                        message.role === 'assistant'
                          ? <MarkdownContent content={message.text} />
                          : <span style={{ whiteSpace: 'pre-wrap' }}>{message.text}</span>
                      )}
                    </div>
                  ))}
                  {aiLoading && <p className="empty-state">MediSync AI is preparing an answer…</p>}
                </div>
                {aiError && <p role="alert" style={{color:'var(--medical-danger)',background:'var(--medical-danger-soft)',padding:12,borderRadius:10}}>{aiError}</p>}
                <form onSubmit={handleAskAI} style={{display:'flex',gap:10,marginTop:18}}><input value={aiQuestion} onChange={e=>setAiQuestion(e.target.value)} placeholder="Ask about your medical records…" style={{flex:1,minWidth:0,padding:14,border:'1px solid var(--medical-border)',borderRadius:12}}/><button className="primary-btn" type="submit" disabled={aiLoading || !aiQuestion.trim()}><Send size={16}/> Send</button></form>
                <p style={{fontSize:12,color:'var(--medical-muted)',marginTop:12}}>AI responses are informational and should not replace advice from a qualified clinician.</p>
              </section>
            </>
          ) : activePage === 'Appointments' ? (
            <>
              <div className="welcome-row"><div><div className="eyebrow"><CalendarDays size={14}/> YOUR CARE SCHEDULE</div><h1>Appointments</h1><p>Review your booked appointments and their reference numbers.</p></div><button className="primary-btn" onClick={()=>setActivePage('Find Doctors')}><Plus size={18}/> Find a doctor</button></div>
              {appointmentsLoading ? <p className="empty-state">Loading appointments…</p> : appointmentsError ? <p role="alert" className="empty-state">{appointmentsError}</p> : myAppointments.length===0 ? <section className="panel" style={{padding:22}}><h3>No appointments booked</h3><p>Your booked appointments will appear here.</p><button className="primary-btn" onClick={()=>setActivePage('Find Doctors')}>Find doctors</button></section> : <div style={{display:'grid',gap:14}}>{myAppointments.map(item=><section className="panel" key={item.appointment_id} style={{padding:22}}><div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><div><h3 style={{margin:'0 0 7px'}}>Appointment #{item.appointment_id}</h3><p style={{margin:0,color:'var(--medical-muted)'}}><Clock size={14} style={{verticalAlign:'middle'}}/> {formatAppointmentDateTime(item.appointment_time)}</p><p style={{margin:'7px 0 0',fontSize:13,color:'var(--medical-muted)'}}>Reference: {item.reference_id}</p></div><span className="medicine-count">{item.status || 'Scheduled'}</span></div></section>)}</div>}
            </>
          ) : activePage === 'Find Doctors' ? (
            <>
              <div className="welcome-row"><div><div className="eyebrow"><Stethoscope size={14}/> CARE NETWORK</div><h1>Find doctors</h1><p>Select a specialty to see doctors registered on MediSyncAI.</p></div></div>
              <section className="panel" style={{padding:22}}>
                <label style={{display:'block',fontWeight:700,color:'var(--medical-ink)',marginBottom:8}}>Medical specialty</label>
                <select value={selectedSpecialty} onChange={e=>setSelectedSpecialty(e.target.value)} style={{width:'100%',maxWidth:460,padding:13,border:'1px solid var(--medical-border)',borderRadius:12,background:'var(--medical-surface)'}}><option value="">Choose a specialty</option>{specialties.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
                {doctorsError && <p role="alert" style={{color:'var(--medical-danger)'}}>{doctorsError}</p>}
                {doctorsLoading ? <p className="empty-state">Loading doctors…</p> : selectedSpecialty && doctors.length===0 ? <p className="empty-state">No doctors are currently listed for this specialty.</p> : <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:14,marginTop:18}}>{doctors.map(doctor=><div key={doctor.doctor_id} style={{padding:18,border:'1px solid var(--medical-border)',borderRadius:14,background:'var(--medical-surface)'}}><div style={{display:'flex',gap:10,alignItems:'center'}}><div className="document-icon blue"><UserRound size={20}/></div><div><strong style={{color:'var(--medical-ink)'}}>{doctor.name}</strong><p style={{margin:'4px 0 0',fontSize:12,color:'var(--medical-muted)'}}>{doctor.specialty}</p></div></div><p style={{fontSize:13,color:'var(--medical-muted)',margin:'12px 0 4px'}}>{doctor.qualification || 'Qualification not listed'}</p><p style={{fontSize:13,color:'var(--medical-muted)',margin:'0 0 12px'}}>{doctor.experience_years ?? '—'} years experience</p><button className="primary-btn" onClick={()=>{setBookingDoctor(doctor);setBookingMessage('')}}><CalendarPlus size={16}/> Book appointment</button></div>)}</div>}
                {bookingMessage && <p role="status" style={{marginTop:14,color:bookingMessage.includes('successfully')?'var(--medical-success)':'var(--medical-danger)'}}>{bookingMessage}</p>}
                {bookingDoctor && <div style={{marginTop:18,padding:16,borderRadius:14,background:'var(--medical-surface)',border:'1px solid var(--medical-border)'}}><strong>Book with {bookingDoctor.name}</strong><label style={{display:'block',fontSize:13,margin:'12px 0 6px',color:'var(--medical-muted)'}}>Date and time</label><input type="datetime-local" value={bookingTime} min={new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)} onChange={e=>setBookingTime(e.target.value)} style={{padding:12,border:'1px solid var(--medical-border)',borderRadius:10}}/><div style={{display:'flex',gap:10,marginTop:12}}><button className="primary-btn" disabled={bookingLoading} onClick={()=>handleBookAppointment(bookingDoctor.doctor_id)}>{bookingLoading?'Booking…':'Confirm booking'}</button><button className="text-link" onClick={()=>setBookingDoctor(null)}>Cancel</button></div></div>}
              </section>
            </>
          ) : (
          <>
          <motion.div
            className="welcome-row"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div>
              <div className="eyebrow">
                <Sparkles size={14} /> YOUR PERSONAL HEALTH SPACE
              </div>

              
               <h1> Good morning, {userProfile?.full_name?.split(' ')[0] || 'there'} <span>✦</span></h1>
              <p>Here's what's happening with your health today.</p>
            </div>

            <button
              className="primary-btn"
              onClick={() => { setUploadOpen(true); setUploadError(''); setUploadResult(null) }}
            >
              <Plus size={18} /> Add prescription
            </button>
          </motion.div>

          <section className="hero-banner">
            <div className="hero-content">
              <div className="hero-pill">
                <Sparkles size={14} /> MEDISYNC AI
              </div>

              <h2>
                Your health journey,<br />
                all in <span>one place.</span>
              </h2>

              <p>
                Understand your medical records, keep track of prescriptions,
                and stay connected with your care.
              </p>

              <button
                className="hero-btn"
                onClick={() => setActivePage('AI Health Assistant')}
              >
                Explore AI Assistant <ArrowUpRight size={17} />
              </button>
            </div>

            <div className="hero-art">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="medical-orb">
                <Heart size={48} />
              </div>
              <div className="floating-chip chip-one">
                <Activity size={17} /> Health insights
              </div>
              <div className="floating-chip chip-two">
                <ShieldCheck size={17} /> Secure records
              </div>
              <div className="floating-dot" />
            </div>
          </section>

          <div className="section-heading">
            <div>
              <h2>Your health overview</h2>
              <p>A quick snapshot of your health space</p>
            </div>

            <span className="updated-label">
              <span /> Prescription data
            </span>
          </div>

          <section className="stats-grid">
            <motion.div className="stat-card" whileHover={{ y: -4 }}>
              <div className="stat-top">
                <span className="stat-icon icon-blue">
                  <FileText size={20} />
                </span>
                <span className="stat-trend">Records</span>
              </div>
              <h3>
                {prescriptionsLoading
                  ? '…'
                  : String(myPrescriptions.length).padStart(2, '0')}
              </h3>
              <p>Total prescriptions</p>
              <div className="stat-foot">
                Your medical documents <ArrowUpRight size={14} />
              </div>
            </motion.div>

            <motion.div className="stat-card" whileHover={{ y: -4 }}>
              <div className="stat-top">
                <span className="stat-icon icon-mint">
                  <Pill size={20} />
                </span>
                <span className="stat-trend">Organized</span>
              </div>
              <h3>
                {prescriptionsLoading
                  ? '…'
                  : String(totalMedicines).padStart(2, '0')}
              </h3>
              <p>Medicines identified</p>
              <div className="stat-foot">
                Across your records <ArrowUpRight size={14} />
              </div>
            </motion.div>

            <motion.div className="stat-card" whileHover={{ y: -4 }}>
              <div className="stat-top">
                <span className="stat-icon icon-lavender">
                  <CalendarDays size={20} />
                </span>
                <span className="stat-trend">Upcoming</span>
              </div>
              <h3>
                {appointmentsLoading
                  ? '…'
                  : String(myAppointments.length).padStart(2, '0')}
              </h3>
              <p>Appointments</p>
              <div className="stat-foot">
                Your care schedule <ArrowUpRight size={14} />
              </div>
            </motion.div>

            <motion.div className="stat-card" whileHover={{ y: -4 }}>
              <div className="stat-top">
                <span className="stat-icon icon-aqua">
                  <Heart size={20} />
                </span>
                <span className="stat-trend">Personal</span>
              </div>
              <h3>{userProfile ? '01' : '00'}</h3>
              <p>Health profile</p>
              <div className="stat-foot">
                Your health identity <ArrowUpRight size={14} />
              </div>
            </motion.div>
          </section>

          <div className="content-grid">
            <section className="panel prescriptions-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent prescriptions</h3>
                  <p>Your latest medical documents</p>
                </div>

                <button
                  className="text-link"
                  onClick={() => setActivePage('My Prescriptions')}
                >
                  View all <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="prescription-list">
                {prescriptionsLoading ? (
                  <p className="empty-state">Loading your prescriptions...</p>
                ) : prescriptionsError ? (
                  <p className="empty-state">{prescriptionsError}</p>
                ) : myPrescriptions.length === 0 ? (
                  <p className="empty-state">No prescriptions uploaded yet.</p>
                ) : (
                  myPrescriptions.slice(0, 3).map((item, index) => (
                    <div className="prescription-item" key={item.id}>
                      <div className={`document-icon ${index % 2 === 0 ? 'blue' : 'mint'}`}>
                        <FileText size={21} />
                      </div>

                      <div className="prescription-info">
                        <strong>{item.filename || `Prescription #${item.id}`}</strong>
                        <span>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })
                            : 'Date unavailable'}
                        </span>
                      </div>

                      <div className="medicine-count">
                        {Array.isArray(item.medicines) ? item.medicines.length : 0} medicines
                      </div>

                      <button
                        className="arrow-btn"
                        aria-label="View prescription"
                        onClick={() => setActivePage('My Prescriptions')}
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <button
                className="upload-box"
                onClick={() => { setUploadOpen(true); setUploadError(''); setUploadResult(null) }}
              >
                <Upload size={19} />
                <span>
                  <strong>Upload a new prescription</strong>
                  <small>PDF, JPG or PNG files supported</small>
                </span>
                <Plus size={19} />
              </button>
            </section>

            <section className="panel assistant-panel">
              <div className="assistant-glow">
                <Sparkles size={21} />
              </div>

              <div className="assistant-tag">AI POWERED</div>
              <h3>Your health assistant</h3>

              <p>
                Ask questions about the information available in your medical
                records.
              </p>

              <div className="suggestion">
                <MessageCircle size={16} />
                <span>What medicines are in my records?</span>
                <ChevronRight size={16} />
              </div>

              <button
                className="assistant-btn"
                onClick={() => setActivePage('AI Health Assistant')}
              >
                Open AI assistant <ArrowUpRight size={16} />
              </button>

              <div className="assistant-disclaimer">
                Answers are based on your available medical records.
              </div>
            </section>
          </div>

          <section className="bottom-strip">
            <div className="bottom-icon">
              <Droplets size={20} />
            </div>

            <div>
              <strong>Your health information, organized.</strong>
              <p>
                Keep your prescriptions and medical records together in one
                secure space.
              </p>
            </div>

            <div className="bottom-badge">
              <ShieldCheck size={16} /> Private & secure
            </div>
          </section>

          <footer className="footer">
            <span>© 2026 MediSyncAI</span>
            <span>
              Designed for better-connected healthcare <Heart size={13} />
            </span>
          </footer>
          </>
          )}
        </div>

        {settingsOpen && (
          <div
            role="presentation"
            onClick={(event) => {
              if (event.target === event.currentTarget) setSettingsOpen(false)
            }}
            style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(17,39,69,.42)', display: 'grid', placeItems: 'center', padding: 20 }}
          >
            <section role="dialog" aria-modal="true" aria-labelledby="account-settings-title" style={{ width: 'min(100%, 440px)', background: 'var(--medical-surface)', borderRadius: 18, padding: 24, boxShadow: '0 24px 70px var(--medical-shadow-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <h2 id="account-settings-title" style={{ margin: 0, color: 'var(--medical-ink)' }}>Account settings</h2>
                <button type="button" onClick={() => setSettingsOpen(false)} aria-label="Close settings" style={{ border: 0, background: 'var(--medical-surface)', borderRadius: 9, padding: 8, cursor: 'pointer' }}><X size={18}/></button>
              </div>
              <p style={{ color: 'var(--medical-muted)', fontSize: 13 }}>Signed in as</p>
              <strong style={{ color: 'var(--medical-ink)' }}>{userProfile?.full_name || 'Patient'}</strong>
              <p style={{ color: 'var(--medical-muted)', fontSize: 13, marginTop: 5 }}>{userProfile?.email || 'Email not available'}</p>
              <p style={{ color: 'var(--medical-muted)', fontSize: 12, lineHeight: 1.5 }}>More profile preferences will be available here as the account settings feature is developed.</p>
              <button type="button" onClick={handleLogout} style={{ width: '100%', marginTop: 12, padding: 12, border: 0, borderRadius: 10, background: 'var(--medical-danger-soft)', color: 'var(--medical-danger)', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><LogOut size={17}/> Log out</button>
            </section>
          </div>
        )}

        {uploadOpen && (
          <div
            role="presentation"
            onClick={(event) => {
              if (event.target === event.currentTarget && !uploadLoading) {
                setUploadOpen(false)
                setSelectedFile(null)
                setUploadError('')
                setUploadResult(null)
              }
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 1000,
              background: 'rgba(17, 39, 69, 0.42)',
              backdropFilter: 'blur(7px)',
              display: 'grid',
              placeItems: 'center',
              padding: 20,
            }}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="upload-title"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              style={{
                width: 'min(100%, 520px)',
                background: 'var(--medical-surface)',
                border: '1px solid var(--medical-border)',
                borderRadius: 24,
                padding: 28,
                boxShadow: '0 24px 80px rgba(20, 57, 99, 0.22)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                <div>
                  <div style={{
                    width: 46, height: 46, borderRadius: 15,
                    display: 'grid', placeItems: 'center',
                    color: 'var(--medical-primary)', background: 'var(--medical-surface)', marginBottom: 14,
                  }}>
                    <Upload size={22} />
                  </div>
                  <h2 id="upload-title" style={{ margin: 0, color: 'var(--medical-ink)', fontSize: 23 }}>
                    Upload prescription
                  </h2>
                  <p style={{ margin: '8px 0 0', color: 'var(--medical-muted)', lineHeight: 1.6, fontSize: 14 }}>
                    Add a medical prescription and MediSyncAI will scan it to identify medicines.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close upload window"
                  disabled={uploadLoading}
                  onClick={() => {
                    setUploadOpen(false)
                    setSelectedFile(null)
                    setUploadError('')
                    setUploadResult(null)
                  }}
                  style={{
                    border: 0, background: 'var(--medical-surface)', color: 'var(--medical-muted)',
                    borderRadius: 11, width: 36, height: 36,
                    display: 'grid', placeItems: 'center', cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              {!uploadResult ? (
                <>
                  <label
                    htmlFor="prescription-file"
                    style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center',
                      justifyContent: 'center', gap: 10, textAlign: 'center',
                      marginTop: 24, padding: '30px 18px',
                      border: '1.5px dashed var(--medical-border)', borderRadius: 18,
                      background: 'var(--medical-surface)', cursor: uploadLoading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <span style={{
                      width: 48, height: 48, display: 'grid', placeItems: 'center',
                      borderRadius: 15, background: 'var(--medical-surface)', color: 'var(--medical-primary)',
                    }}>
                      <FileText size={23} />
                    </span>
                    <strong style={{ color: 'var(--medical-ink)', fontSize: 14 }}>
                      {selectedFile ? selectedFile.name : 'Choose a prescription file'}
                    </strong>
                    <span style={{ color: 'var(--medical-muted)', fontSize: 12 }}>
                      PDF, JPG, JPEG or PNG · Select a clear, readable image
                    </span>
                    <input
                      id="prescription-file"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      disabled={uploadLoading}
                      onChange={(event) => {
                        setSelectedFile(event.target.files?.[0] || null)
                        setUploadError('')
                      }}
                      style={{ display: 'none' }}
                    />
                  </label>

                  {uploadError && (
                    <div
                      role="alert"
                      style={{
                        color: 'var(--medical-danger)', background: 'var(--medical-danger-soft)',
                        border: '1px solid var(--medical-border)', borderRadius: 10,
                        padding: '12px 13px', fontSize: 13,
                      }}
                    >
                      <p style={{ margin: 0, lineHeight: 1.55 }}>
                        {uploadError}
                      </p>
                      {selectedFile && (
                        <button
                          type="button"
                          disabled={uploadLoading}
                          onClick={handlePrescriptionUpload}
                          style={{
                            marginTop: 10, padding: '8px 13px',
                            border: 0, borderRadius: 8,
                            background: 'var(--medical-primary)', color: 'var(--medical-on-primary)',
                            fontWeight: 700, cursor: uploadLoading ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {uploadLoading ? 'Retrying…' : 'Retry scan'}
                        </button>
                      )}
                    </div>
                  )}

                  {uploadLoading && (
                    <div style={{
                      marginTop: 16, padding: 14, borderRadius: 12,
                      background: 'var(--medical-surface)', color: 'var(--medical-primary)', fontSize: 13,
                    }}>
                      <strong>AI is scanning your prescription…</strong>
                      <p style={{ margin: '5px 0 0', color: 'var(--medical-muted)' }}>
                        Extracting medicine details. This may take a little while.
                      </p>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
                    <button
                      type="button"
                      disabled={uploadLoading}
                      onClick={() => {
                        setUploadOpen(false)
                        setSelectedFile(null)
                        setUploadError('')
                      }}
                      style={{
                        padding: '12px 18px', borderRadius: 12,
                        border: '1px solid var(--medical-border)', background: 'var(--medical-surface-soft)',
                        color: 'var(--medical-muted)', fontWeight: 600, cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={uploadLoading || !selectedFile}
                      onClick={handlePrescriptionUpload}
                      style={{
                        padding: '12px 20px', borderRadius: 12, border: 0,
                        background: uploadLoading || !selectedFile ? 'var(--medical-primary)' : 'linear-gradient(135deg, var(--medical-primary), var(--medical-primary))',
                        color: 'var(--medical-on-primary)', fontWeight: 700,
                        cursor: uploadLoading || !selectedFile ? 'not-allowed' : 'pointer',
                        display: 'flex', alignItems: 'center', gap: 8,
                      }}
                    >
                      {uploadLoading ? 'Scanning…' : 'Scan prescription'}
                      {!uploadLoading && <ArrowUpRight size={16} />}
                    </button>
                  </div>
                </>
              ) : (
                <div style={{ marginTop: 24 }}>
                  <div style={{
                    padding: 16, borderRadius: 15, background: 'var(--medical-success-soft)',
                    color: 'var(--medical-success)', display: 'flex', alignItems: 'center', gap: 10,
                  }}>
                    <ShieldCheck size={22} />
                    <strong>Prescription scanned and saved!</strong>
                  </div>
                  <p style={{ color: 'var(--medical-muted)', fontSize: 13, margin: '16px 0 10px' }}>
                    File: {uploadResult.filename || selectedFile?.name}
                  </p>
                  <h3 style={{ color: 'var(--medical-ink)', fontSize: 16, margin: '12px 0' }}>
                    Medicines identified ({Array.isArray(uploadResult.medicines) ? uploadResult.medicines.length : 0})
                  </h3>
                  {Array.isArray(uploadResult.medicines) && uploadResult.medicines.length > 0 ? (
                    <div style={{ display: 'grid', gap: 9, maxHeight: 220, overflowY: 'auto' }}>
                      {uploadResult.medicines.map((medicine, index) => (
                        <div key={`${medicine.medicine_name}-${index}`} style={{
                          padding: 12, border: '1px solid var(--medical-border)',
                          borderRadius: 12, background: 'var(--medical-surface)',
                        }}>
                          <strong style={{ color: 'var(--medical-ink)', fontSize: 14 }}>
                            {medicine.medicine_name || 'Medicine name unavailable'}
                          </strong>
                          <p style={{ color: 'var(--medical-muted)', fontSize: 12, margin: '5px 0 0', lineHeight: 1.6 }}>
                            {[medicine.dosage, medicine.frequency, medicine.duration]
                              .filter(Boolean).join(' · ') || 'No additional details extracted'}
                          </p>
                          {medicine.instructions && (
                            <p style={{ color: 'var(--medical-muted)', fontSize: 12, margin: '4px 0 0' }}>
                              {medicine.instructions}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--medical-muted)', fontSize: 13 }}>
                      The file was saved, but no medicine details were extracted. Please check that the prescription is clear and readable.
                    </p>
                  )}
                  {uploadResult.general_instructions && (
                    <p style={{ color: 'var(--medical-muted)', fontSize: 13, lineHeight: 1.6, marginTop: 12 }}>
                      <strong>General instructions:</strong> {uploadResult.general_instructions}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setUploadOpen(false)
                      setUploadResult(null)
                      setSelectedFile(null)
                    }}
                    style={{
                      width: '100%', marginTop: 20, padding: 13,
                      border: 0, borderRadius: 12,
                      background: 'linear-gradient(135deg, var(--medical-primary), var(--medical-primary))',
                      color: 'var(--medical-on-primary)', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    Done
                  </button>
                </div>
              )}
            </motion.section>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
