
import sqlite3
import os
from datetime import datetime, timezone, timedelta

database_name = "Sample_History.db"

if os.path.exists(database_name):
    os.remove(database_name)

connection = sqlite3.connect(database_name)
cursor = connection.cursor()

cursor.execute("""
CREATE TABLE urls (
    id INTEGER PRIMARY KEY,
    url LONGVARCHAR,
    title LONGVARCHAR,
    visit_count INTEGER DEFAULT 0,
    typed_count INTEGER DEFAULT 0,
    last_visit_time INTEGER DEFAULT 0,
    hidden INTEGER DEFAULT 0
)
""")

sample_records = [
    # Search Engines
    ("https://www.google.com/", "Google Search", 12),
    ("https://www.bing.com/", "Bing Search", 5),
    ("https://duckduckgo.com/", "DuckDuckGo Search", 4),

    # Education
    ("https://www.wikipedia.org/", "Wikipedia", 8),
    ("https://www.coursera.org/", "Coursera Online Courses", 3),
    ("https://www.edx.org/", "edX Learning Platform", 2),
    ("https://www.khanacademy.org/", "Khan Academy", 6),
    ("https://www.geeksforgeeks.org/", "GeeksforGeeks", 9),
    ("https://www.w3schools.com/", "W3Schools", 7),

    # Programming and Development
    ("https://docs.python.org/3/", "Python Documentation", 10),
    ("https://react.dev/", "React Documentation", 8),
    ("https://fastapi.tiangolo.com/", "FastAPI Documentation", 6),
    ("https://developer.mozilla.org/", "MDN Web Docs", 7),
    ("https://github.com/", "GitHub", 11),
    ("https://stackoverflow.com/", "Stack Overflow", 9),
    ("https://www.npmjs.com/", "NPM Package Registry", 3),
    ("https://pypi.org/", "Python Package Index", 4),
    ("https://code.visualstudio.com/", "Visual Studio Code", 5),

    # Shopping
    ("https://www.amazon.in/", "Amazon India", 5),
    ("https://www.flipkart.com/", "Flipkart", 4),
    ("https://www.myntra.com/", "Myntra Fashion", 3),
    ("https://www.ajio.com/", "AJIO Shopping", 2),
    ("https://www.ebay.com/", "eBay", 2),

    # News
    ("https://www.bbc.com/news", "BBC News", 4),
    ("https://www.reuters.com/", "Reuters News", 3),
    ("https://www.thehindu.com/", "The Hindu", 6),
    ("https://indianexpress.com/", "The Indian Express", 3),
    ("https://www.ndtv.com/", "NDTV News", 5),

    # Social Media
    ("https://www.youtube.com/", "YouTube", 14),
    ("https://www.instagram.com/", "Instagram", 8),
    ("https://www.facebook.com/", "Facebook", 4),
    ("https://www.linkedin.com/", "LinkedIn", 6),
    ("https://www.reddit.com/", "Reddit", 5),
    ("https://x.com/", "X Social Platform", 3),

    # Technology and Cloud
    ("https://www.microsoft.com/", "Microsoft", 3),
    ("https://www.apple.com/", "Apple", 2),
    ("https://aws.amazon.com/", "Amazon Web Services", 4),
    ("https://cloud.google.com/", "Google Cloud", 3),
    ("https://azure.microsoft.com/", "Microsoft Azure", 2),

    # Cybersecurity Learning
    ("https://owasp.org/", "OWASP Security Foundation", 7),
    ("https://www.cisa.gov/", "CISA Cybersecurity Resources", 4),
    ("https://portswigger.net/web-security", "Web Security Academy", 5),
    ("https://www.kali.org/", "Kali Linux", 3),
    ("https://nvd.nist.gov/", "National Vulnerability Database", 4),

    # Fictional testing records - reserved example.test domain
    ("http://example.test/login", "Fictional Login Test Page", 1),
    ("http://phishing-demo.test/account", "Fictional Phishing Simulation", 2),
    ("http://suspicious-demo.test/download", "Fictional Suspicious Download Page", 1),
    ("http://unknown-demo.test/redirect", "Fictional Redirect Test Page", 1),
    ("http://fake-update.test/install", "Fictional Update Simulation", 2),
    ("https://example.test/security-awareness", "Fictional Security Awareness Page", 3),
]

# Generate realistic-looking timestamps for demonstration.
now = datetime.now(timezone.utc)

for index, (url, title, visits) in enumerate(sample_records):
    visit_datetime = now - timedelta(
        hours=index * 3,
        minutes=index * 7
    )

    unix_timestamp = visit_datetime.timestamp()

    # Convert Unix timestamp to Chrome WebKit timestamp
    chrome_timestamp = int(
        (unix_timestamp + 11644473600) * 1000000
    )

    cursor.execute("""
        INSERT INTO urls (
            url,
            title,
            visit_count,
            typed_count,
            last_visit_time,
            hidden
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        url,
        title,
        visits,
        0,
        chrome_timestamp,
        0
    ))

connection.commit()
connection.close()

print("Sample browser history database created successfully!")
print("Database:", os.path.abspath(database_name))
print("Total records:", len(sample_records))

