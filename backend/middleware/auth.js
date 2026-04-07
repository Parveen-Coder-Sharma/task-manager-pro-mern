const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
    // 1. Extract the token from the Authorization header
    const token = req.header('Authorization');

    // 2. Deny access if no token is provided
    if (!token) {
        return res.status(401).json({ message: "Access denied. No token provided." });
    }

    try {
        // 3. Verify the token using the secret key
        // Remove the "Bearer " prefix to validate the actual token string
        const verified = jwt.verify(token.replace("Bearer ", ""), process.env.JWT_SECRET);
        
        // 4. Attach the verified user payload to the request object
        req.user = verified; 
        
        // Pass control to the next middleware or route handler
        next(); 
        
    } catch (error) {
        res.status(400).json({ message: "Invalid or expired token." });
    }
};

module.exports = auth;