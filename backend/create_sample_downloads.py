
import sqlite3
from pathlib import Path
from datetime import datetime, timedelta, timezone

# Save the sample database in the backend folder
DB_PATH = Path(__file__).parent / "Sample_History.db"

conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

# Create a fictional downloads table
cursor.execute("""
CREATE TABLE IF NOT EXISTS downloads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_name TEXT,
    file_path TEXT,
    source_url TEXT,
    start_time TEXT,
    end_time TEXT,
    received_bytes INTEGER,
    total_bytes INTEGER,
    state TEXT,
    opened INTEGER
)
""")

# Fictional sample download records
samples = [
    ("Python_Notes.pdf", "C:/Demo/Downloads/Python_Notes.pdf",
     "https://education.example.test/python", 1, "Complete", 1),

    ("Project_Report.docx", "C:/Demo/Downloads/Project_Report.docx",
     "https://college.example.test/resources", 1, "Complete", 1),

    ("Cybersecurity_Guide.pdf", "C:/Demo/Downloads/Cybersecurity_Guide.pdf",
     "https://security.example.test/guide", 1, "Complete", 0),

    ("WebTrace_Demo.zip", "C:/Demo/Downloads/WebTrace_Demo.zip",
     "https://files.example.test/webtrace", 1, "Complete", 0),

    ("Unknown_Setup.exe", "C:/Demo/Downloads/Unknown_Setup.exe",
     "http://unknown-demo.test/download", 1, "Complete", 0),

    ("Invoice_2026.pdf", "C:/Demo/Downloads/Invoice_2026.pdf",
     "https://documents.example.test/invoice", 1, "Complete", 1),

    ("Browser_Update.msi", "C:/Demo/Downloads/Browser_Update.msi",
     "http://fake-update.test/update", 1, "Complete", 0),

    ("Research_Paper.pdf", "C:/Demo/Downloads/Research_Paper.pdf",
     "https://research.example.test/paper", 1, "Complete", 1),

    ("Presentation.pptx", "C:/Demo/Downloads/Presentation.pptx",
     "https://college.example.test/slides", 1, "Complete", 1),

    ("Script_File.js", "C:/Demo/Downloads/Script_File.js",
     "https://unknown-demo.test/script", 1, "Complete", 0),

    ("Backup_Files.zip", "C:/Demo/Downloads/Backup_Files.zip",
     "https://storage.example.test/backup", 1, "Complete", 0),

    ("Training_Video.mp4", "C:/Demo/Downloads/Training_Video.mp4",
     "https://learning.example.test/video", 1, "Complete", 1),

    ("Temporary_File.tmp", "C:/Demo/Downloads/Temporary_File.tmp",
     "https://files.example.test/temp", 0, "In Progress", 0),

    ("Old_Document.pdf", "C:/Demo/Downloads/Old_Document.pdf",
     "https://documents.example.test/old", 0, "Cancelled", 0),

    ("System_Check.bat", "C:/Demo/Downloads/System_Check.bat",
     "http://suspicious-demo.test/file", 1, "Complete", 0)
]

# Avoid duplicating records if this script is run again
cursor.execute("DELETE FROM downloads")

now = datetime.now(timezone.utc)

for index, item in enumerate(samples):
    file_name, file_path, source_url, completed, state, opened = item

    start = now - timedelta(days=index + 1)
    end = start + timedelta(minutes=2) if state == "Complete" else None

    total_bytes = 1024 * (index + 10)
    received_bytes = total_bytes if state == "Complete" else (
        total_bytes // 2 if state == "In Progress" else 0
    )

    cursor.execute("""
        INSERT INTO downloads (
            file_name, file_path, source_url,
            start_time, end_time, received_bytes,
            total_bytes, state, opened
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        file_name,
        file_path,
        source_url,
        start.isoformat(),
        end.isoformat() if end else None,
        received_bytes,
        total_bytes,
        state,
        opened
    ))

conn.commit()

cursor.execute("SELECT COUNT(*) FROM downloads")
total = cursor.fetchone()[0]

conn.close()

print("Sample download records created successfully!")
print("Total download records:", total)
print("Database:", DB_PATH)
