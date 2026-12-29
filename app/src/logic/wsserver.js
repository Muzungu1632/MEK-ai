// MEK-ai beta · minimale WebSocket-server (RFC 6455) zonder externe pakketten
// Genoeg voor Dial <-> telefoon op lokaal netwerk: handshake + text frames + ping/close.

import net from "node:net";
import crypto from "node:crypto";

const MAGIC = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

export function startWsServer(onMessage, onConnect) {
  const sockets = new Set();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    let handshaken = false;
    let buffer = Buffer.alloc(0);
    let pongMs = Date.now();

    socket.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!handshaken) {
        const idx = buffer.indexOf("\r\n\r\n");
        if (idx === -1) return;
        const head = buffer.slice(0, idx).toString("utf8");
        const key = /Sec-WebSocket-Key:\s*(.+)/i.exec(head)?.[1]?.trim();
        if (!key) { socket.destroy(); return; }
        const accept = crypto.createHash("sha1").update(key + MAGIC).digest("base64");
        socket.write(
          "HTTP/1.1 101 Switching Protocols\r\n" +
          "Upgrade: websocket\r\nConnection: Upgrade\r\n" +
          `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
        );
        handshaken = true;
        buffer = buffer.slice(idx + 4);
        onConnect?.({ socket, send: (obj) => sendFrame(socket, JSON.stringify(obj)) });
      }
      // frames parsen
      while (true) {
        const frame = parseFrame(buffer);
        if (!frame) break;
        buffer = buffer.slice(frame.consumed);
        if (frame.opcode === 8) { socket.end(); return; }
        if (frame.opcode === 9) { sendPong(socket, frame.payload); continue; }
        if (frame.opcode === 10) { pongMs = Date.now(); continue; }
        if (frame.opcode === 1) {
          try { onMessage(JSON.parse(frame.payload.toString("utf8"))); } catch { /* kapotte frame negeren */ }
        }
      }
    });
    socket.on("error", () => {});
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({
      server,
      port: server.address().port,
      sluit: () => { for (const s of sockets) s.destroy(); server.close(); },
    }));
  });
}

function parseFrame(buf) {
  if (buf.length < 2) return null;
  const fin = (buf[0] & 0x80) !== 0;
  const opcode = buf[0] & 0x0f;
  const masked = (buf[1] & 0x80) !== 0;
  let len = buf[1] & 0x7f;
  let offset = 2;
  if (len === 126) {
    if (buf.length < 4) return null;
    len = buf.readUInt16BE(2); offset = 4;
  } else if (len === 127) {
    if (buf.length < 10) return null;
    len = Number(buf.readBigUInt64BE(2)); offset = 10;
  }
  let mask = null;
  if (masked) {
    if (buf.length < offset + 4) return null;
    mask = buf.slice(offset, offset + 4); offset += 4;
  }
  if (buf.length < offset + len) return null;
  let payload = buf.slice(offset, offset + len);
  if (mask) {
    const un = Buffer.alloc(len);
    for (let i = 0; i < len; i++) un[i] = payload[i] ^ mask[i % 4];
    payload = un;
  }
  return { fin, opcode, payload, consumed: offset + len };
}

function sendFrame(socket, str) {
  const payload = Buffer.from(str, "utf8");
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4); header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10); header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2);
  }
  socket.write(Buffer.concat([header, payload]));
}

function sendPong(socket, payload) {
  const header = Buffer.from([0x8a, payload.length]);
  socket.write(Buffer.concat([header, payload]));
}
