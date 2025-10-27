function authRequired(req, res, next) {
    if (req.session && req.session.userId) {
        return next();
    }

    // not logged in
    return res.status(401).send(`
        <h1>401 Unauthorized</h1>
        <p>You must be logged in to view this page.</p>
        <a href="/auth/login">Login</a>
    `);
}


module.exports = authRequired;

// this is like access control, or like a big barrier that only lets logged in users through
// if they are not logged in, they are redirected to the login page