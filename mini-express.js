import http,{request} from 'http';
import path, { join, resolve } from 'path';
import fs from 'fs/promises'
import { spawn } from 'child_process';

export default class Gadood {
  constructor() {
    this.routes = {
      GET: [],
      POST: [],
      PATCH: [],
      DELETE: []
    };
    this.middleware = [];

    this.server = http.createServer(async (req, res) => {
      try {
           const { method, url } = req;
      this.response(res);

      // Run middleware
      const runMiddleware = (req, res, middleware, index = 0) => {
        if (middleware[index]) {
          middleware[index](req, res, () =>
            runMiddleware(req, res, middleware, index + 1)
          );
        }
      };
      await runMiddleware(req, res, this.middleware);

      // Find matching route
      const routeObj = this.findRoute(method, url);

      if (routeObj) {
        req.params = routeObj.params;
        routeObj.handler(req, res);
      } else {
        res.status(404).send('Not Found');
      }
      } catch (error) {
        res.status(404).send('Not Found');
      }
   
    });
  }

  // Response helpers
 response(res) {
  const originalWriteHead = res.writeHead; 

  res.status = function (code) {
    this.statusCode = code || 200;
    return this;
  };

  res.json = function(json) {
    const data = JSON.stringify(json);
    originalWriteHead.call(this, this.statusCode || 200, { 'Content-Type': 'application/json' });
    this.end(data);
  };

  res.send = function(data) {
    this.end(data);
  };

  res.sendFile = async function(pathFile) {
    try {
      const fullPath = join(process.cwd(), pathFile);
      const stream = fs.createReadStream(fullPath, { highWaterMark: 16 * 1024 });
      const ext = path.extname(fullPath);
      const mimeTypes = {
        '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
        '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg'
      };
      const contentType = mimeTypes[ext] || 'application/octet-stream';
      originalWriteHead.call(this, this.statusCode || 200, {'Content-Type': contentType});
      stream.pipe(this);
      stream.on('error', () => this.end('Server Error'));
    } catch (err) {
      originalWriteHead.call(this, 500, {'Content-Type': 'application/json'});
      this.end(JSON.stringify({ message: 'Server Error' }));
    }
  };

  res.redirect = function(path, status=302) {
    originalWriteHead.call(this, status, {'Location': path});
    this.end();
  };

  res.set = function(headers) {
    for (const key in headers) this.setHeader(key, headers[key]);
    return this;
  };

  res.type = function(type) {
    this.setHeader('Content-Type', type);
    return this;
  };

  // remove res.statusCode() function – it conflicts with native property
};


  // Middleware
  sacad(fn) {
    this.middleware.push(fn);
  }

  // Route registration
  get(path, handler) { this.routes.GET.push({ path, handler }) }
  post(path, handler) { this.routes.POST.push({ path, handler }) }
  patch(path, handler) { this.routes.PATCH.push({ path, handler }) }
  delete(path, handler) { this.routes.DELETE.push({ path, handler }) }

  // Listen
  lin(port, cb) { this.server.listen(port, cb); }

  // Find matching route and extract params
  findRoute(method, url) {
    const routes = this.routes[method];
    if(!routes)return null

    
    for (const route of routes) {
  const params = this.extractParams(route.path, url);
  if (params) return { handler: route.handler, params };
}
return null
  
  }

  // Extract params: returns object if match, otherwise null
  extractParams(pattern, url) {
    const patternParts = pattern.split('/').filter(Boolean);
    const urlParts = url.split('/').filter(Boolean);
    if (patternParts.length !== urlParts.length) return null;
    
    const params = {};
    for (let i = 0; i < patternParts.length; i++) {
      const p = patternParts[i];
      const u = urlParts[i];
      if (p.startsWith(':')) {
        params[p.slice(1)] = u;
      } else if (p !== u) {
        return null; 
      }
    }
    return params;
  }

  parseJson(req){
  
    return new Promise((resolve,rejects)=>{
let body=''
req.on('data',(chunk)=>{
  body+=chunk
})
req.on('end',()=>{
  try {
    const parse=JSON.parse(body)
    resolve(parse)
  } catch (error) {
    rejects(error)
  }
})
    })
  }

}






