import sqlite3
from tabulate import tabulate   # install with: pip install tabulate

conn = sqlite3.connect("speech2spec.db")
cursor = conn.cursor()

cursor.execute("SELECT name, email, password FROM users")
rows = cursor.fetchall()

# Print results in table format
print(tabulate(rows, headers=["Name", "Email", "Password"], tablefmt="grid"))

conn.close()
