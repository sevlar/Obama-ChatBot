
/**
 * Handles unexpected application errors
 * without exposing internal server details.
 *
 * @param {Error} err
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @param {import("express").NextFunction} next
 */
export function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            error: {
                code: "INVALID_JSON",
                message: "The request contains invalid JSON."
            }
        });
    }

    if (err.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            error: {
                code: "REQUEST_TOO_LARGE",
                message: "The request is too large."
            }
        });
    }

    if (err.status === 415) {
        return res.status(415).json({
            success: false,
            error: { code: "UNSUPPORTED_MEDIA", message: "Unsupported request encoding or charset." }
        });
    }
    console.error("Unexpected API error");

    return res.status(500).json({
        success: false,
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "An unexpected server error occurred."
        }
    });
}
