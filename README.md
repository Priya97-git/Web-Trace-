# 🔍 WebTrace
### Every Click Leaves a Trace. Every Trace Tells a Story. Uncover the Threat.

**WebTrace** is a cybersecurity investigation tool designed to analyze browser activity and uncover potentially suspicious digital footprints. It examines browsing history, download records and website activity to provide meaningful security insights through an interactive dashboard.

## 🎯 Project Overview

WebTrace explores how everyday browser activity can be examined to identify unusual patterns and potentially unsafe online interactions. It aims to simplify digital footprint analysis and support cybersecurity awareness and investigation.

## ✨ Key Features

- Browser History Analysis
- Download Activity Inspection
- Suspicious URL Investigation
- Digital Footprint Analysis
- Interactive Security Dashboard
- Sample Data Generation for Testing
- Evidence Integrity Verification using SHA-256

## ⚙️ How It Works

1. Collects browser history and download-related records.
2. Examines available activity information.
3. Highlights potentially suspicious activity using rule-based checks.
4. Generates file integrity hashes for evidence verification.
5. Presents investigation insights through an interactive dashboard.

## 🛠️ Technologies Used

**Frontend**
- React
- JavaScript
- Vite
- HTML5
- CSS3

**Backend**
- Python
- FastAPI
- Uvicorn

**Database & Security**
- SQLite
- SHA-256 Hashing

## 🔐 Project Objective

To explore browser activity analysis, digital footprint investigation and cybersecurity awareness through an interactive platform.

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Priya97-git/Web-Trace-.git
cd Web-Trace-
```

### 2. Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Install the required Python packages:

```bash
pip install -r requirements.txt
```

Start the backend server:

```bash
uvicorn main:app --reload
```

Backend API: `http://127.0.0.1:8000`

API Documentation: `http://127.0.0.1:8000/docs`

### 3. Set Up the Frontend

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal to access the WebTrace dashboard.

## 📁 Project Structure

```text
Web-Trace-/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── Sample_History.db
│   ├── create_sample_history.py
│   └── create_sample_downloads.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## 👩‍💻 Author

**Priya Kanagaraj**

*Exploring Digital Footprints. Investigating Threats. Building a Safer Digital World.*

## ⚠️ Disclaimer

This project is developed for educational and cybersecurity research purposes. Findings are indicators for further investigation, not definitive proof of malicious activity. Use only authorized browser data and fictional sample records for testing.
