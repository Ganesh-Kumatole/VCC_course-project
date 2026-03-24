const express = require('express');
const app = express();
const port = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend folder as static files
app.use(express.static('frontend'));

// Root redirect to login page
app.get('/', (req, res) => {
  res.redirect('/login.html');
});

// Start the server
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});