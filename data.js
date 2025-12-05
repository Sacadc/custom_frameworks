import { EventEmitter } from 'events';

class Minibussboy extends EventEmitter {
  constructor(req) {
    super();
    this.req = req;
    this.boundary = this._getBoundary(req.headers['content-type']);
    this.buffer = '';
  }

  _getBoundary(contentType) {
    const match = contentType.match(/boundary=(.+)$/);
    if (match) return '--' + match[1];
    throw new Error('No boundary found in Content-Type header');
  }

  parse() {
    this.req.on('data', chunk => {
      this.buffer += chunk.toString('binary');
      this._processBuffer();
    });

    this.req.on('end', () => {
      this.emit('finish');
    });
  }

  _processBuffer() {
    let boundaryIndex;

    while ((boundaryIndex = this.buffer.indexOf(this.boundary)) >= 0) {
      const part = this.buffer.slice(0, boundaryIndex);
      this.buffer = this.buffer.slice(boundaryIndex + this.boundary.length);
      if (part.trim()) this._handlePart(part);
    }
  }

  _handlePart(part) {
    // Find the split between headers and body
    const headerEndIndex = part.indexOf('\r\n\r\n');
    if (headerEndIndex === -1) return;

    const rawHeaders = part.slice(0, headerEndIndex);
    const rawValue = part.slice(headerEndIndex + 4); // skip \r\n\r\n

    const headers = rawHeaders.split('\r\n').filter(Boolean);
    const disposition = headers.find(h => h.startsWith('Content-Disposition'));

    if (!disposition) return;

    const nameMatch = disposition.match(/name="(.+?)"/);
    const filenameMatch = disposition.match(/filename="(.+?)"/);
    const name = nameMatch ? nameMatch[1] : null;

    if (filenameMatch) {
      const filename = filenameMatch[1];
      const contentType = (headers.find(h => h.startsWith('Content-Type')) || '').split(':')[1]?.trim();
      const fileBuffer = Buffer.from(rawValue.trim(), 'binary');
      this.emit('file', { name, filename, contentType, data: fileBuffer });
    } else {
      const value = rawValue.trim();
      this.emit('field', { name, value});
    }
  }
}

export default Minibussboy;
