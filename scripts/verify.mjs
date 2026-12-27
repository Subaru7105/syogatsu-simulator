// 互いに独立した検証は同時に走らせ、時間に敏感なブラウザテストは最後に単独で走らせる。
import { spawn } from 'node:child_process'

const run = (script) =>
  new Promise((resolve) => {
    const started = Date.now()
    let output = ''
    const child = spawn(`npm run --silent ${script}`, { shell: true })
    child.stdout.on('data', (d) => (output += d))
    child.stderr.on('data', (d) => (output += d))
    child.on('close', (code) => {
      const seconds = ((Date.now() - started) / 1000).toFixed(1)
      console.log(`${code === 0 ? 'OK  ' : 'FAIL'} ${script} (${seconds}s)`)
      if (code !== 0 || script.startsWith('test')) console.log(output.trimEnd())
      resolve(code === 0)
    })
  })

const results = await Promise.all(['lint', 'typecheck', 'test', 'build'].map(run))
if (results.includes(false)) process.exit(1)
if (!(await run('test:e2e'))) process.exit(1)
