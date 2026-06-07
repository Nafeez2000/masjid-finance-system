const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static("public"));

const db = new sqlite3.Database("finance.db");



db.run(`
CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT,
  name TEXT,
  amount REAL,
  type TEXT
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT,
  title TEXT,
  amount REAL,
  category TEXT
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  role TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  salary REAL,
  joined_date TEXT
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS grades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  grade_id INTEGER,
  title TEXT,
  FOREIGN KEY (grade_id) REFERENCES grades(id)
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS chapters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id INTEGER,
  title TEXT,
  pdf_link TEXT,
  video_link TEXT,
  FOREIGN KEY (book_id) REFERENCES books(id)
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT,
  message TEXT,
  date TEXT
)
`);

db.run(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE,
  password TEXT,
  role TEXT
)
`);
db.run(
  "INSERT OR IGNORE INTO users (username, password, role) VALUES (?, ?, ?)",
  ["admin", "admin123", "Admin"]
);
app.post("/donation", (req, res) => {
  const { date, name, amount, type } = req.body;

  db.run(
    "INSERT INTO donations (date, name, amount, type) VALUES (?, ?, ?, ?)",
    [date, name, amount, type],
    () => res.send("Added")
  );
});

app.post("/expense", (req, res) => {
  const { date, title, amount, category } = req.body;

  db.run(
    "INSERT INTO expenses (date, title, amount, category) VALUES (?, ?, ?, ?)",
    [date, title, amount, category],
    () => res.send("Added")
  );
});

app.delete("/donation/:id", (req, res) => {
  db.run("DELETE FROM donations WHERE id = ?", [req.params.id], () => {
    res.send("Donation deleted");
  });
});

app.delete("/expense/:id", (req, res) => {
  db.run("DELETE FROM expenses WHERE id = ?", [req.params.id], () => {
    res.send("Expense deleted");
  });
});

app.put("/donation/:id", (req, res) => {

  const { name, amount } = req.body;

  db.run(
    "UPDATE donations SET name = ?, amount = ? WHERE id = ?",
    [name, amount, req.params.id],
    () => {
      res.send("Donation updated");
    }
  );

});

app.put("/expense/:id", (req, res) => {

  const { title, amount } = req.body;

  db.run(
    "UPDATE expenses SET title = ?, amount = ? WHERE id = ?",
    [title, amount, req.params.id],
    () => {
      res.send("Expense updated");
    }
  );

});


app.post("/staff", (req, res) => {
  const { name, role, phone, email, address, salary, joined_date } = req.body;

  db.run(
    "INSERT INTO staff (name, role, phone, email, address, salary, joined_date) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [name, role, phone, email, address, salary, joined_date],
    () => res.send("Staff added")
  );
});

app.get("/staff", (req, res) => {
  db.all("SELECT * FROM staff ORDER BY id DESC", [], (err, rows) => {
    res.json(rows);
  });
});

app.delete("/staff/:id", (req, res) => {
  db.run("DELETE FROM staff WHERE id = ?", [req.params.id], () => {
    res.send("Staff deleted");
  });
});

app.post("/grade", (req, res) => {
  const { name } = req.body;

  db.run("INSERT INTO grades (name) VALUES (?)", [name], () => {
    res.send("Grade added");
  });
});

app.get("/grades", (req, res) => {
  db.all("SELECT * FROM grades ORDER BY id DESC", [], (err, rows) => {
    res.json(rows);
  });
});

app.post("/book", (req, res) => {
  const { grade_id, title } = req.body;

  db.run(
    "INSERT INTO books (grade_id, title) VALUES (?, ?)",
    [grade_id, title],
    () => res.send("Book added")
  );
});

app.get("/books/:grade_id", (req, res) => {
  db.all(
    "SELECT * FROM books WHERE grade_id = ?",
    [req.params.grade_id],
    (err, rows) => {
      res.json(rows);
    }
  );
});

app.post("/chapter", (req, res) => {
  const { book_id, title, pdf_link, video_link } = req.body;

  db.run(
    "INSERT INTO chapters (book_id, title, pdf_link, video_link) VALUES (?, ?, ?, ?)",
    [book_id, title, pdf_link, video_link],
    () => res.send("Chapter added")
  );
});

app.get("/chapters/:book_id", (req, res) => {
  db.all(
    "SELECT * FROM chapters WHERE book_id = ?",
    [req.params.book_id],
    (err, rows) => {
      res.json(rows);
    }
  );
});

app.get("/lms-summary", (req, res) => {
  db.get("SELECT COUNT(*) as total FROM grades", (err, grades) => {
    db.get("SELECT COUNT(*) as total FROM books", (err2, books) => {
      db.get("SELECT COUNT(*) as total FROM chapters", (err3, chapters) => {
        res.json({
          grades: grades.total || 0,
          books: books.total || 0,
          chapters: chapters.total || 0
        });
      });
    });
  });
});

app.post("/announcement", (req, res) => {
  const { title, message, date } = req.body;

  db.run(
    "INSERT INTO announcements (title, message, date) VALUES (?, ?, ?)",
    [title, message, date],
    () => res.send("Announcement added")
  );
});

app.get("/announcements", (req, res) => {
  db.all("SELECT * FROM announcements ORDER BY id DESC", [], (err, rows) => {
    res.json(rows);
  });
});

app.delete("/announcement/:id", (req, res) => {
  db.run("DELETE FROM announcements WHERE id = ?", [req.params.id], () => {
    res.send("Announcement deleted");
  });
});

app.get("/finance-chart", (req, res) => {
  db.all(
    `
    SELECT substr(date, 1, 7) as month, SUM(amount) as total
    FROM donations
    GROUP BY month
    ORDER BY month
    `,
    [],
    (err, donationRows) => {
      db.all(
        `
        SELECT substr(date, 1, 7) as month, SUM(amount) as total
        FROM expenses
        GROUP BY month
        ORDER BY month
        `,
        [],
        (err2, expenseRows) => {
          res.json({
            donations: donationRows,
            expenses: expenseRows
          });
        }
      );
    }
  );
});

app.get("/expense-categories", (req, res) => {
  db.all(
    `
    SELECT category, SUM(amount) as total
    FROM expenses
    GROUP BY category
    ORDER BY total DESC
    `,
    [],
    (err, rows) => {
      res.json(rows);
    }
  );
});

app.get("/latest-records", (req, res) => {
  db.all(
    `
    SELECT 
      id,
      name as title,
      amount,
      date,
      type as category,
      'Donation' as record_type
    FROM donations

    UNION ALL

    SELECT 
      id,
      title,
      amount,
      date,
      category,
      'Expense' as record_type
    FROM expenses

    ORDER BY date DESC, id DESC
    LIMIT 10
    `,
    [],
    (err, rows) => {
      res.json(rows);
    }
  );
});
app.get("/dashboard", (req, res) => {
  db.get("SELECT SUM(amount) as total FROM donations", (err, d) => {
    db.get("SELECT SUM(amount) as total FROM expenses", (err2, e) => {
      res.json({
        donations: d.total || 0,
        expenses: e.total || 0,
        balance: (d.total || 0) - (e.total || 0)
      });
    });
  });
});
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  db.get(
    "SELECT * FROM users WHERE username = ? AND password = ?",
    [username, password],
    (err, user) => {
      if (user) {
        res.json({
          success: true,
          username: user.username,
          role: user.role
        });
      } else {
        res.status(401).json({
          success: false,
          message: "Invalid username or password"
        });
      }
    }
  );
});

app.get("/monthly-report/:month", (req, res) => {
  const month = req.params.month;

  db.all(
    "SELECT * FROM donations WHERE substr(date, 1, 7) = ?",
    [month],
    (err, donations) => {
      db.all(
        "SELECT * FROM expenses WHERE substr(date, 1, 7) = ?",
        [month],
        (err2, expenses) => {
          const totalDonations = donations.reduce(
            (sum, item) => sum + Number(item.amount || 0),
            0
          );

          const totalExpenses = expenses.reduce(
            (sum, item) => sum + Number(item.amount || 0),
            0
          );

          res.json({
            month,
            totalDonations,
            totalExpenses,
            balance: totalDonations - totalExpenses,
            donations,
            expenses
          });
        }
      );
    }
  );
});
app.listen(3000, () => console.log("Server running"));