// Starts a hidden Chrome or Edge with an empty profile and talks to it. Same code as in ui-check's measure.mjs.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function findBrowser() {
  const e = process.env;
  const list = [e.CHROME_PATH];
  if (process.platform === 'win32')
    for (const root of [e.PROGRAMFILES, e['PROGRAMFILES(X86)'], e.LOCALAPPDATA].filter(Boolean))
      list.push(join(root, 'Google/Chrome/Application/chrome.exe'), join(root, 'Microsoft/Edge/Application/msedge.exe'));
  else
    list.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
    );
  return list.find((path) => path && existsSync(path));
}

/** One connection to the browser; every tab is a session on it. */
export class Browser {
  #next = 1;
  #waiting = new Map();
  #listeners = new Set();
  static async start() {
    const path = findBrowser();
    if (!path) throw new Error('No Chrome or Edge found. Set CHROME_PATH to one.');
    const b = new Browser();
    b.profile = mkdtempSync(join(tmpdir(), 'ux-check-'));
    b.process = spawn(
      path,
      ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${b.profile}`, '--no-first-run',
        '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--mute-audio', 'about:blank'],
      { stdio: 'ignore', windowsHide: true },
    );
    b.gone = new Promise((done) => b.process.once('exit', done));
    const portFile = join(b.profile, 'DevToolsActivePort');
    for (let i = 0; i < 150 && !b.socket; i += 1) {
      await sleep(100);
      if (!existsSync(portFile)) continue;
      const [port, path_] = readFileSync(portFile, 'utf8').split('\n');
      if (!path_) continue;
      b.socket = new WebSocket(`ws://127.0.0.1:${port}${path_.trim()}`);
      await new Promise((done, fail) => {
        b.socket.onopen = done;
        b.socket.onerror = () => fail(new Error('The browser did not answer.'));
      });
    }
    if (!b.socket) {
      await b.close();
      throw new Error('The browser did not start.');
    }
    b.socket.onmessage = ({ data }) => b.#read(JSON.parse(data));
    b.socket.onclose = () => {
      for (const { fail } of b.#waiting.values()) fail(new Error('The browser closed.'));
      b.#waiting.clear();
    };
    return b;
  }
  #read(message) {
    const call = this.#waiting.get(message.id);
    if (call) {
      this.#waiting.delete(message.id);
      if (message.error) call.fail(new Error(message.error.message));
      else call.done(message.result);
    } else for (const listen of this.#listeners) listen(message);
  }
  send(method, params = {}, sessionId) {
    const id = this.#next++;
    return new Promise((done, fail) => {
      this.#waiting.set(id, { done, fail });
      this.socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  on(listen) {
    this.#listeners.add(listen);
    return () => this.#listeners.delete(listen);
  }
  /** Closes this browser only, and takes its temporary profile away. */
  async close() {
    if (this.socket?.readyState === 1) this.send('Browser.close').catch(() => {});
    await Promise.race([this.gone, sleep(4000)]);
    if (this.process.exitCode === null) this.process.kill();
    await Promise.race([this.gone, sleep(2000)]);
    // Its helper processes hold files for a moment longer.
    for (let i = 0; i < 40; i += 1) {
      try {
        rmSync(this.profile, { recursive: true, force: true });
        return;
      } catch {
        await sleep(250);
      }
    }
    console.error(`Could not remove the temporary folder ${this.profile}`);
  }
}
