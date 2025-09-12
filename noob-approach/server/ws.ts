import { Server, Socket } from "socket.io";
import { Server as HttpServer } from "http";
import { fetchS3Folder, saveToS3 } from "./aws";
import path from "path";
import { fetchDir, fetchFileContent, saveFile } from "./fs";
import { TerminalManager } from "./pty";

const terminalManager = new TerminalManager();

export function initWs(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      // Should restrict this more!
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", async (socket) => {
    // Auth checks should happen here
    const replId = socket.handshake.query.roomId as string;

    if (!replId) {
      socket.disconnect();
      terminalManager.clear(socket.id);
      return;
    }

    await fetchS3Folder(
      `code/${replId}`,
      path.join(__dirname, `../tmp/${replId}`),
    );
    socket.emit("loaded", {
      rootContent: await fetchDir(path.join(__dirname, `../tmp/${replId}`), ""),
    });

    initHandlers(socket, replId);
  });
}

function initHandlers(socket: Socket, replId: string) {
  const baseDir = path.resolve(__dirname, `../tmp/${replId}`);

  socket.on("disconnect", () => {
    console.log("user disconnected", socket.id);
    terminalManager.clear(socket.id);
  });

  socket.on("fetchDir", async (dir: string, callback) => {
    try {
      const dirPath = path.resolve(baseDir, dir);
      if (!dirPath.startsWith(baseDir))
        return callback({ error: "Invalid path" });
      const contents = await fetchDir(dirPath, dir);
      callback({ success: true, contents });
    } catch (err: any) {
      callback({ success: false, error: err.message });
    }
  });

  socket.on(
    "fetchContent",
    async ({ path: filePath }: { path: string }, callback) => {
      try {
        const fullPath = path.resolve(baseDir, filePath);
        if (!fullPath.startsWith(baseDir))
          return callback({ error: "Invalid path" });
        const data = await fetchFileContent(fullPath);
        callback({ success: true, data });
      } catch (err: any) {
        callback({ success: false, error: err.message });
      }
    },
  );

  socket.on(
    "updateContent",
    async ({ path: filePath, content }: { path: string; content: string }) => {
      try {
        const fullPath = path.resolve(baseDir, filePath);
        if (!fullPath.startsWith(baseDir)) return;
        await saveFile(fullPath, content);
        await saveToS3(`code/${replId}`, filePath, content);
      } catch (err) {
        console.error("updateContent failed:", err);
      }
    },
  );

  socket.on("requestTerminal", () => {
    terminalManager.createPty(socket.id, replId, (data) => {
      socket.emit("terminal", { data });
    });
  });

  socket.on("terminalData", ({ data }: { data: string }) => {
    terminalManager.write(socket.id, data);
  });
}
