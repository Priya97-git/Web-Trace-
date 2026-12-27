
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

import sqlite3
import shutil
import tempfile
import os
import hashlib
import ipaddress

from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime, timezone


# --------------------------------------------------
# WEBTRACE APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="WebTrace API",
    description="Browser Activity Analysis & Digital Forensics System",
    version="1.3.0"
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# PROJECT PATHS
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
SAMPLE_DATABASE = BASE_DIR / "Sample_History.db"


# --------------------------------------------------
# HOME
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to WebTrace API",
        "status": "Online",
        "version": "1.3.0"
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/api/health")
def health_check():
    return {
        "status": "Online",
        "message": "WebTrace backend is running"
    }


# --------------------------------------------------
# BROWSER HISTORY ANALYSIS
# --------------------------------------------------

@app.post("/api/browser-history")
async def analyze_browser_history(file: UploadFile = File(...)):

    allowed_extensions = [".db", ".sqlite", ".sqlite3"]

    filename = file.filename or "evidence.db"
    extension = Path(filename).suffix.lower()

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Upload a DB or SQLite file."
        )

    temp_path = None
    connection = None

    try:
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=extension
        ) as temp_file:

            temp_path = temp_file.name

            shutil.copyfileobj(
                file.file,
                temp_file
            )

        connection = sqlite3.connect(temp_path)
        connection.row_factory = sqlite3.Row

        cursor = connection.cursor()

        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='urls'"
        )

        if cursor.fetchone() is None:
            raise HTTPException(
                status_code=400,
                detail="The uploaded database does not contain a Chrome URLs table."
            )

        cursor.execute("""
            SELECT
                url,
                title,
                visit_count,
                last_visit_time
            FROM urls
            ORDER BY last_visit_time DESC
            LIMIT 1000
        """)

        rows = cursor.fetchall()

        records = []

        for row in rows:

            raw_time = row["last_visit_time"]

            if raw_time:
                try:
                    # Chrome timestamps use microseconds since 1601.
                    unix_seconds = (
                        raw_time / 1000000
                    ) - 11644473600

                    visit_time = datetime.fromtimestamp(
                        unix_seconds,
                        tz=timezone.utc
                    ).isoformat()

                except (ValueError, TypeError, OverflowError):
                    visit_time = "Unknown"
            else:
                visit_time = "Unknown"

            records.append({
                "url": row["url"] or "",
                "title": row["title"] or "Untitled",
                "visit_count": row["visit_count"] or 0,
                "visit_time": visit_time
            })

        return {
            "status": "success",
            "total_records": len(records),
            "records": records
        }

    except HTTPException:
        raise

    except sqlite3.Error as error:
        raise HTTPException(
            status_code=400,
            detail=f"Database analysis failed: {str(error)}"
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(error)}"
        )

    finally:
        if connection:
            connection.close()

        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

        await file.close()


# --------------------------------------------------
# URL INVESTIGATION
# --------------------------------------------------

def investigate_url(url):

    findings = []
    risk = "Low"

    if not url or not isinstance(url, str):
        return {
            "url": str(url),
            "risk": "Review",
            "findings": ["Invalid or empty URL"]
        }

    try:
        parsed = urlparse(url)

        if not parsed.scheme or not parsed.netloc:
            return {
                "url": url,
                "risk": "Review",
                "findings": ["Incomplete or invalid URL"]
            }

        hostname = parsed.hostname

        if parsed.scheme.lower() == "http":
            findings.append(
                "URL uses HTTP instead of HTTPS"
            )

        # Check whether hostname is a direct IP address.
        if hostname:
            try:
                ipaddress.ip_address(hostname)

                findings.append(
                    "URL uses a direct IP address"
                )

            except ValueError:
                pass

        suspicious_keywords = [
            "login",
            "verify",
            "account",
            "update",
            "secure",
            "password",
            "banking"
        ]

        url_lower = url.lower()

        for keyword in suspicious_keywords:

            if keyword in url_lower:
                findings.append(
                    f"URL contains the keyword: {keyword}"
                )

        if len(url) > 200:
            findings.append(
                "URL is unusually long"
            )

        if "@" in parsed.netloc:
            findings.append(
                "URL contains an @ symbol in its authority section"
            )

        # Assign rule-based review levels.
        if any(
            "direct IP address" in finding
            or "authority section" in finding
            for finding in findings
        ):
            risk = "High"

        elif findings:
            risk = "Review"

        return {
            "url": url,
            "risk": risk,
            "findings": findings if findings else [
                "No configured warning indicators found"
            ]
        }

    except Exception:
        return {
            "url": url,
            "risk": "Review",
            "findings": ["Unable to parse URL"]
        }


@app.post("/api/url-investigation")
def url_investigation(data: dict):

    urls = data.get("urls", [])

    if not isinstance(urls, list):
        raise HTTPException(
            status_code=400,
            detail="URLs must be provided as a list."
        )

    if len(urls) > 1000:
        raise HTTPException(
            status_code=400,
            detail="A maximum of 1000 URLs can be analysed at once."
        )

    results = [
        investigate_url(url)
        for url in urls
    ]

    high_risk = sum(
        1 for result in results
        if result["risk"] == "High"
    )

    review = sum(
        1 for result in results
        if result["risk"] == "Review"
    )

    low_risk = sum(
        1 for result in results
        if result["risk"] == "Low"
    )

    return {
        "status": "success",
        "total_urls": len(results),
        "high_risk": high_risk,
        "review": review,
        "low_risk": low_risk,
        "results": results
    }


# --------------------------------------------------
# DOWNLOAD ANALYSIS
# --------------------------------------------------

@app.get("/api/downloads")
def analyze_downloads():

    if not SAMPLE_DATABASE.exists():
        raise HTTPException(
            status_code=404,
            detail="Sample_History.db was not found in the backend folder."
        )

    connection = None

    try:
        database_uri = (
            SAMPLE_DATABASE.as_uri() + "?mode=ro"
        )

        connection = sqlite3.connect(
            database_uri,
            uri=True
        )

        connection.row_factory = sqlite3.Row

        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                id,
                file_name,
                file_path,
                source_url,
                start_time,
                end_time,
                received_bytes,
                total_bytes,
                state,
                opened
            FROM downloads
            ORDER BY id DESC
        """)

        rows = cursor.fetchall()

        review_extensions = [
            ".exe",
            ".msi",
            ".bat",
            ".cmd",
            ".ps1",
            ".js",
            ".vbs",
            ".scr",
            ".jar"
        ]

        results = []

        for row in rows:

            filename = row["file_name"] or "Unknown"
            extension = Path(filename).suffix.lower()

            if extension in review_extensions:
                risk = "Review"
                finding = (
                    "File extension requires manual review. "
                    "This does not establish that the file is malicious."
                )

            else:
                risk = "Low"
                finding = (
                    "No configured file-extension warning was found."
                )

            results.append({
                "id": row["id"],
                "file_name": filename,
                "file_type": extension or "Unknown",
                "file_path": row["file_path"] or "",
                "source_url": row["source_url"] or "",
                "start_time": row["start_time"],
                "end_time": row["end_time"],
                "received_bytes": row["received_bytes"],
                "total_bytes": row["total_bytes"],
                "state": row["state"] or "Unknown",
                "opened": bool(row["opened"]),
                "risk": risk,
                "finding": finding
            })

        review_count = sum(
            1 for item in results
            if item["risk"] == "Review"
        )

        low_count = sum(
            1 for item in results
            if item["risk"] == "Low"
        )

        return {
            "status": "success",
            "total_downloads": len(results),
            "review": review_count,
            "low_risk": low_count,
            "results": results
        }

    except sqlite3.Error as error:
        raise HTTPException(
            status_code=500,
            detail=f"Download database error: {str(error)}"
        )

    finally:
        if connection:
            connection.close()


# --------------------------------------------------
# EVIDENCE INTEGRITY - SHA-256
# --------------------------------------------------

@app.post("/api/evidence-integrity")
async def evidence_integrity(file: UploadFile = File(...)):

    sha256 = hashlib.sha256()
    file_size = 0

    try:

        # Read the uploaded file in chunks.
        # The original file is not saved or modified.

        while True:

            chunk = await file.read(1024 * 1024)

            if not chunk:
                break

            sha256.update(chunk)
            file_size += len(chunk)

        file_hash = sha256.hexdigest()

        return {
            "status": "success",
            "file_name": Path(
                file.filename or "evidence_file"
            ).name,
            "file_size": file_size,
            "file_size_kb": round(file_size / 1024, 2),
            "algorithm": "SHA-256",
            "sha256_hash": file_hash,
            "message": "SHA-256 hash generated successfully."
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Integrity calculation failed: {str(error)}"
        )

    finally:
        await file.close()

