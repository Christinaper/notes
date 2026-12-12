import { missing } from '../src/profile.ts'
import { clips } from '../src/enclub.ts'
const m = missing()
if (clips.length === 0) m.push('enclub.clips（src/enclub.ts 里至少放 1 条视频）')
if (m.length) {
  console.error('公开版还有必填项没填（src/profile.ts）：\n  ' + m.join('\n  '))
  process.exit(1)
}
console.log('必填项已全部填写')
