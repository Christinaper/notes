import { missing } from '../src/profile.ts'
const m = missing()
if (m.length) {
  console.error('公开版还有必填项没填（src/profile.ts）：\n  ' + m.join('\n  '))
  process.exit(1)
}
console.log('必填项已全部填写')
