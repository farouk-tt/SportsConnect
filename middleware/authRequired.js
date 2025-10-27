// middleware/authRequired.js
function authRequired(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }

  // Not logged in
  return res.status(401).send(`
    <h1>401 Unauthorized</h1>
    <p>You must be logged in to view this page.</p>
    <a href="/auth/login">Go to login</a>
  `);
}

module.exports = authRequired;
