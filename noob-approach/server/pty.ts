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
    onData: (data: string, id: number) => void,
  ) {
    const term = spawn(SHELL, [], {
      cols: 100,
      name: "xterm-color",
      cwd: path.join(__dirname, `../tmp/${replId}`),
    });

    term.onData((data: string) => onData(data, term.pid));

    this.sessions[id] = { terminal: term, replId };

    term.onExit(() => {
      delete this.sessions[id]; // ✅ fixed: clean up using socket id
    });

    return term;
  }

  write(terminalId: string, data: string) {
    this.sessions[terminalId]?.terminal.write(data);
  }

  clear(terminalId: string) {
    this.sessions[terminalId]?.terminal.kill();
    delete this.sessions[terminalId];
  }
}
