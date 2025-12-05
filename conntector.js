import Proxy from './mini-proxy.js'
import Gadood from './mini-express.js';

const app=new Gadood();
const proxy=new Proxy()
export { app as default,proxy}