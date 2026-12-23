import {startRoom} from './room.mjs'
import {join} from 'node:path'
startRoom({page:join(__dirname,'index.html'),port:Number(process.env.PORT||5174),bind:process.env.HOST||'0.0.0.0',open:process.argv.includes('--open')}).catch(err=>{
  console.error(err.code==='EADDRINUSE'?'端口已被占用，请检查是否已经开服，或更换 PORT。':err.message)
  process.exitCode=1
})
