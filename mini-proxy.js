import http,{request} from 'http';
import path, { join, resolve } from 'path';
import fs from 'fs/promises'
import { spawn } from 'child_process';


export default class Proxy{
  constructor(){
this.servers=[]
this.runningProcesses = new Map();
this.server=http.createServer((req,res)=>{
const {method,url,headers}=req
const ur=url.slice(1).indexOf('/')!=-1?url.slice(1).indexOf('/')+1:url.length
const start=url.substring(1,ur)
const serverIndex=this.servers.findIndex(p=>p.url===`/${start}`)

 if (serverIndex === -1) {
        res.writeHead(404, { 'Content-Type': 'Application/json' });
        return res.end(JSON.stringify({messege:'server not Found'}));
      }

const ser=this.servers[serverIndex]

const [hostname, port] = ser.host.split(':');
const proxyRequast=request({
   hostname,
   method,
   path:url,
   port:Number(port),
   headers
})
proxyRequast.on('response',(response)=>{
  const headers={ ...response.headers };
   if (response.statusCode >= 300 && response.statusCode < 400 && headers['location']) {
   
    headers['location'] = `http://localhost:3000${headers['location']}`;
  }
res.writeHead(response.statusCode,headers)
response.pipe(res)
})
req.pipe(proxyRequast)
})
  }

  addServer(url,hostName,serverPath=''){
this.servers.push({url:url,host:hostName,path:serverPath.length!=0?join(process.cwd(),serverPath):serverPath})
this.serverChecker()
  }
  startProxy(post,cb){
    this.server.listen(post,cb)
  }

 serverChecker() {
    this.servers.forEach((server) => {
      if (!server.path) return; // no path = no server to start

      // Check if process is already running
      const existing = this.runningProcesses.get(server.path);
      if (existing && !existing.killed) return;

      // Start server
      const proc = spawn('node', [server.path], {
        stdio: 'inherit',
        cwd: process.cwd()
      });

      this.runningProcesses.set(server.path, proc);

      proc.on('exit', (code) => {
        console.log(`[${server.path}] exited with code ${code}. Restarting in 1s...`);
        this.runningProcesses.delete(server.path);
        setTimeout(() => this.serverChecker(), 1000); 
      });
    });
  }
}
