export const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Firebase errors
    if (err.code && err.code.startsWith('auth/')) {
        return res.status(401).json({
            error: 'Authentication error',
            message: err.message
        });
    }

    // Validation errors
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            error: 'Validation error',
            message: err.message
        });
    }

    // Rate limit errors
    if (err.status === 429) {
        return res.status(429).json({
            error: 'Too many requests',
            message: 'Please try again later'
        });
    }

    // Default error
    res.status(err.status || 500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
};
