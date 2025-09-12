import { spawn, IPty } from "node-pty";
import path from "path";

const SHELL = "bash";

export class TerminalManager {
  private sessions: { [id: string]: { terminal: IPty; replId: string } } = {};

  constructor() {
    this.sessions = {};
  }

  createPty(
    id: string,
    replId: string,
    onData: (data: string, pid: number) => void,
  ) {
    const term = spawn(SHELL, [], {
      cols: 100,
      name: "xterm-color",
      cwd: "/workspace", // fixed path
    });

    // Listen for terminal output
    term.onData((data: string) => onData(data, term.pid));

    this.sessions[id] = { terminal: term, replId };

    // Cleanup on terminal exit
    term.onExit(() => {
      this.clear(id);
    });

    return term;
  }

  write(terminalId: string, data: string) {
    this.sessions[terminalId]?.terminal.write(data);
  }

  clear(terminalId: string) {
    const session = this.sessions[terminalId];
    if (session) {
      session.terminal.kill();
      delete this.sessions[terminalId];
    }
  }
}
