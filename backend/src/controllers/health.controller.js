export function getHealth(req, res) {

    res.status(200).json({
        success: true,
        message: "CodeToon Backend is running!",
        application: "CodeToon",
        version: "1.0.0",
        timestamp: new Date().toISOString()
    });

}