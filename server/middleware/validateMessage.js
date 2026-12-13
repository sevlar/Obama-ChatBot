
const MAX_MESSAGE_LENGTH = 2000;

/**
 * Validates incoming chat messages before
 * passing them to the chat controller.
 *
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @param {import("express").NextFunction} next
 */
export function validateMessage(req, res, next) {
    const text = req.body?.text;

    if (typeof text !== "string" || !text.trim()) {
        return res.status(400).json({
            success: false,
            error: {
                code: "INVALID_MESSAGE",
                message: "Enter a valid message."
            }
        });
    }

    if (text.length > MAX_MESSAGE_LENGTH) {
        return res.status(400).json({
            success: false,
            error: {
                code: "MESSAGE_TOO_LONG",
                message: "Messages cannot exceed 2000 characters."
            }
        });
    }

    next();
}
