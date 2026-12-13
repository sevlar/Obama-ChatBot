
/**
 * Handles incoming chat messages and returns
 * the chatbot's response.
 *
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 */
export function handleMessage(req, res) {
    const { text } = req.body;

    let message;

    if (text === "hello world") {
        message = "The world is ending";
    } else {
        message = `Client typed "${text}". This is the server's default response.`;
    }

    return res.status(200).json({ message });
}

/**
 * Reports whether the backend is operational.
 */
export function getHealth(req, res) {
    return res.status(200).json({
        status: "ok"
    });
}
