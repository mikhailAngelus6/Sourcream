const fs = require("fs");
const path = require("path");

function resolveChatFile(options = {}) {
    return options.chatFile || process.env.CHAT_DATA_FILE || path.resolve(__dirname, "../database/chat.json");
}

function readChats(chatFile) {
    if (!fs.existsSync(chatFile)) return {};
    try {
        return JSON.parse(fs.readFileSync(chatFile, "utf8")) || {};
    } catch (error) {
        console.error("Error parsing chat.json:", error);
        return {};
    }
}

function saveMessage(chatFile, route, message) {
    const chats = readChats(chatFile);

    if (!chats[route]) {
        chats[route] = [];
    }
    chats[route].push(message);

    try {
        fs.mkdirSync(path.dirname(chatFile), { recursive: true });
        fs.writeFileSync(chatFile, JSON.stringify(chats, null, 2));
    } catch (error) {
        console.error("Error writing to chat.json:", error);
    }
}

function setupSocket(server, options = {}) {
    const chatFile = resolveChatFile(options);
    const io = require("socket.io")(server, {
        cors: { origin: options.corsOrigin || "*" }
    });

    io.on("connection", (socket) => {
        let currentRoom = null;

        socket.on("join room", (route) => {
            if (currentRoom) {
                socket.leave(currentRoom);
            }
            currentRoom = route;
            socket.join(route);

            const chats = readChats(chatFile);
            if (chats[route]) {
                socket.emit("chat history", chats[route]);
            }
        });

        socket.on("chat message", ({ route, text }) => {
            if (!route || typeof text !== "string" || !text.trim()) return;

            const message = {
                text: text.trim().slice(0, 300),
                timestamp: new Date().toISOString()
            };

            saveMessage(chatFile, route, message);
            io.to(route).emit("chat message", message);
        });

        socket.on("disconnect", () => {
            if (currentRoom) {
                socket.leave(currentRoom);
            }
        });
    });

    return io;
}

module.exports = { setupSocket };
