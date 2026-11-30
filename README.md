# MediSyncAI 🏥
### AI-Powered Healthcare & Smart Prescription Management System

MediSyncAI is an AI-powered healthcare management platform designed to simplify prescription management, organize patient medical records, and make medical information easier to access through an intelligent AI Health Assistant.

The platform provides separate workflows for patients and doctors, combining healthcare record management with Retrieval-Augmented Generation (RAG) to deliver context-aware answers based on a patient's saved medical records.

---

## 🚀 Key Features

### 👤 Patient Module
- Secure patient registration and login.
- Personalized patient dashboard.
- Manage and update health profiles.
- Upload prescriptions in PDF and image formats.
- AI-powered prescription scanning and medicine extraction.
- View prescription history and extracted medicine details.
- Access general prescription instructions.
- AI-generated prescription summaries.
- AI Health Assistant for medical record-related questions.
- Discover doctors and book appointments.

### 👨‍⚕️ Doctor Module
- Dedicated doctor dashboard.
- Doctor profile and specialty management.
- View assigned patients.
- Access patient health profiles.
- View patients' prescription history.
- Upload prescriptions for assigned patients.
- Manage patient appointments.

### 🤖 AI Health Assistant
- Uses Google Gemini for AI-powered response generation.
- Implements Retrieval-Augmented Generation (RAG).
- Retrieves relevant patient-specific medical information.
- Uses embeddings and FAISS for semantic search.
- Provides structured, context-aware responses.
- Includes source references and missing-information indicators.
- Uses prompt-level safety guardrails to reduce unsupported medical claims.

---

## 🧠 AI & RAG Architecture

MediSyncAI uses Retrieval-Augmented Generation (RAG) to make AI responses more relevant to a patient's saved medical records.

**How it works:**

1. **Prescription Upload:** Patient uploads a prescription.
2. **Information Extraction:** The system extracts medicine details and general instructions.
3. **Embedding Generation:** Extracted medical information is converted into vector embeddings.
4. **Vector Storage:** Embeddings and associated metadata are stored using FAISS.
5. **Question Processing:** Patient asks a question through the AI Health Assistant.
6. **Information Retrieval:** Relevant records are retrieved using semantic similarity search.
7. **AI Response Generation:** Retrieved information is passed to Google Gemini as context.
8. **Structured Response:** The system validates and returns a structured response with relevant sources.

**Technologies:** Google Gemini, Embeddings, FAISS, Retrieval-Augmented Generation (RAG), Pydantic.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Styling | CSS, Tailwind CSS |
| UI & Animations | Lucide React, Framer Motion |
| Backend | Python, FastAPI |
| Database | SQLite |
| ORM | SQLAlchemy |
| Validation | Pydantic |
| Authentication | JWT |
| AI Model | Google Gemini |
| Vector Search | FAISS |
| AI Architecture | RAG, Embeddings |
| API Communication | Axios |
| Server | Uvicorn |

---

## 🏗️ Project Structure

```text
MediSyncAI/
│
├── ai/
├── assests/
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   │   ├── embedding_service.py
│   │   │   ├── gemini_client.py
│   │   │   ├── rag_service.py
│   │   │   └── vector_store.py
│   │   │
│   │   ├── database/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── utils/
│   │   └── main.py
│   │
│   └── requirements.txt
│
├── database/
│
├── docs/
│
└── frontend/
    ├── public/
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   ├── pages/
    │   ├── services/
    │   ├── App.jsx
    │   └── main.jsx
    │
    ├── package.json
    └── vite.config.js
```

---

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/amanarora1506/MediSyncAI.git
cd MediSyncAI
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables in a `backend/.env` file. Add your Gemini API credentials and a strong secret key according to the backend configuration.

Start the backend server:

```bash
python -m uvicorn app.main:app --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

API Documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

Frontend:

```text
http://localhost:5173
```

---

## 🔐 Security & Data Handling

- JWT-based authentication for protected API endpoints.
- Role-based access for patient and doctor workflows.
- Patient-specific restrictions on medical record access.
- Environment variables used for sensitive configuration.
- Medical database files and uploaded patient documents excluded from version control.
- AI response validation and source checking.

---

## 🚀 Deploy to Render

The repository includes a Render Blueprint in `render.yaml` for the frontend and
FastAPI backend. It configures the frontend to call the deployed API and
restricts API CORS to the deployed frontend. The backend seeds the default
doctor-specialty catalog automatically when it starts.

1. Push the `MediSyncAI` project directory to a Git provider connected to Render.
2. In Render, create a new Blueprint deployment and select this repository and
   the `render.yaml` file at its root.
3. When prompted, provide `GEMINI_API_KEY` as a Render secret. Do not commit
   local `.env` files or API keys.
4. Provide a valid Gemini API key when prompted, deploy both services, and wait
   for the backend health check at `/health` to pass. Then open the
   `medisync-frontend` URL.

The included Blueprint uses Render's free backend tier and temporary
filesystem storage. Free services can sleep when idle, and the SQLite database,
uploaded prescriptions, and FAISS index can be lost when the service restarts,
spins down, or is redeployed. Use this setup only for testing with synthetic
data; do not upload real patient records.

For persistent data, change the backend to a paid service and attach a
persistent disk, or move the database and uploaded files to managed storage.
If you rename the frontend service or use a custom domain, update the backend's
`CORS_ORIGINS` environment variable to that frontend origin.

This deployment setup is intended for demonstration and development. Do not
store real patient data unless the hosting plan and organization meet the
applicable privacy, security, and healthcare compliance requirements.

---

## 🔮 Future Enhancements

- Improve prescription extraction accuracy through enhanced preprocessing and validation.
- Add confidence-based medicine extraction and manual verification.
- Expand healthcare analytics and reporting.
- Improve AI response evaluation and retrieval quality.
- Extend notification and appointment management capabilities.
- Explore deployment-ready infrastructure and scalability improvements.

---

## ⚠️ Medical Disclaimer

MediSyncAI is designed to help organize medical records and explain information available in saved prescriptions. It is not a replacement for professional medical advice, diagnosis, or treatment.

AI-generated responses should always be verified with a qualified healthcare professional.

---

## 👨‍💻 Author

**Aman Arora**

GitHub: https://github.com/amanarora1506

---

⭐ If you find this project interesting, consider giving the repository a star!