import 'dotenv/config'
import { defaultBuildLogger, Template } from "e2b"

const template = Template()
  .fromNodeImage('24')
  .aptInstall(['git', 'ripgrep', 'jq', 'python3', 'python3-pip', 'python3-venv', 'build-essential'])
  .npmInstall(['pnpm'], { g: true })
  .setWorkdir('/home/user')

Template.build(template, 'forge-agent', {
  cpuCount: 2,
  memoryMB: 4096,
  onBuildLogs: defaultBuildLogger(),
})