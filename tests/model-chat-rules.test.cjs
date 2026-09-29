const { test } = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../model-chat-rules.js');
const config = (model, mode) => rules.getConfig({ type: 'video', model, mode });
const video = (durationSeconds, role = 'reference') => ({ kind: 'video', durationSeconds, role });
const image = role => ({ kind: 'image', role });
const errors = (model, mode, attachments, prompt = '镜头慢慢推近') => rules.validate({ config: config(model, mode), attachments, prompt });

test('首帧必填，尾帧选填，超额和用途遗漏一起反馈', () => {
  assert.equal(errors('sd2.0', '首尾帧', [image('first')]).length, 0);
  assert.match(errors('sd2.0', '首尾帧', [image('last')]).join(), /上传 1 张首帧图片/);
  const result = errors('sd2.0', '首尾帧', [image('first'), image('last'), image('reference')]);
  assert.equal(result.length, 2);
  assert.match(result.join(), /最多支持 2 张图片/);
});
test('单段合规但总时长超限仍拦截，包含源视频', () => {
  const result = errors('sd2.0', '编辑视频', [video(9, 'source'), video(9)]);
  assert.equal(result.length, 1);
  assert.match(result[0], /总时长不能超过 15 秒/);
});
test('2.5 编辑与参考模式采用不同最小时长', () => {
  assert.deepEqual(errors('sd 2.5', '全能参考', [video(2)]), []);
  assert.match(errors('sd 2.5', '编辑视频', [video(2, 'source')]).join(), /4–30 秒/);
  assert.deepEqual(errors('sd 2.5', '编辑视频', [video(30, 'source')]), []);
});
test('数量和时长边界、同类错误合并、全部问题一次反馈', () => {
  assert.deepEqual(errors('sd2.0', '全能参考', [video(5), video(5), video(5)]), []);
  const result = errors('sd2.0', '全能参考', [video(16), video(16), video(16), video(16)]);
  assert.equal(result.length, 3);
  assert.match(result.join(), /最多支持 3 段/);
  assert.match(result.join(), /每段视频时长需为 4–15/);
  assert.match(result.join(), /总时长/);
});
test('模型切换保留附件，仅校验返回要求，不修改输入', () => {
  const attachments = [video(10), image('first')];
  const original = JSON.stringify(attachments);
  assert.match(errors('sd 1.5', '参考图', attachments).join(), /仅支持图片/);
  assert.equal(JSON.stringify(attachments), original);
  assert.match(errors('可灵 o1', '编辑视频', attachments).join(), /请选择当前模型支持/);
});
test('空输入、文本模式附件、失败或读取中的素材无法提交', () => {
  assert.match(errors('sd2.0', '文生视频', [], '').join(), /请输入/);
  assert.match(errors('sd2.0', '文生视频', [image('reference')]).join(), /移除素材/);
  assert.match(errors('sd2.0', '全能参考', [{ ...video(5), status: 'loading' }]).join(), /读取完成/);
  assert.match(errors('sd2.0', '全能参考', [{ ...video(5), status: 'error' }]).join(), /读取失败/);
  assert.match(errors('sd2.0', '全能参考', [{ kind: 'video' }]).join(), /可读取时长/);
});
test('模型菜单与输入角色按能力变化，不补造缺失限额', () => {
  assert.equal(config('可灵 o1', '全能参考').modes.includes('编辑视频'), false);
  assert.deepEqual(config('sd 1.5', '参考图').types, ['image']);
  assert.equal(config('sd 海外版', '全能参考').videoMax, undefined);
  assert.equal(config('sd 2.5', '首尾帧').ratioRole, 'first');
});

test('文生视频暂存全部素材，仅提交文字；切回恢复且不修改原始角色', () => {
  const attachments = [{id:'i',label:'人物.png', ...image('first')}, {id:'v',label:'视频', ...video(8, 'source')}];
  const original = JSON.stringify(attachments);
  const textOnly = rules.prepareSubmission({config:config('sd2.0','文生视频'),attachments,prompt:'镜头慢慢推近'});
  assert.deepEqual(textOnly.active, []);
  assert.equal(textOnly.parked.length, 2);
  assert.deepEqual(textOnly.errors, []);
  assert.equal(rules.partition(config('sd2.0','全能参考'),attachments).active.length, 2);
  assert.equal(rules.partition(config('sd2.0','首尾帧'),attachments).active[0].role, 'first');
  assert.equal(JSON.stringify(attachments), original);
});
test('首尾帧不自动挑选图片，其他图片及视频暂存，需明确指定必填角色', () => {
  const attachments = [{id:'i', ...image('reference')}, {id:'v', ...video(8)}];
  const result = rules.prepareSubmission({config:config('sd2.0','首尾帧'),attachments,prompt:'画面过渡'});
  assert.equal(result.active.length, 0);
  assert.equal(result.parked.length, 2);
  assert.match(result.errors.join(), /请上传 1 张首帧图片/);
  const assigned = attachments.map(item => item.kind === 'image' ? {...item,role:'first'} : item);
  assert.deepEqual(rules.prepareSubmission({config:config('sd2.0','首尾帧'),attachments:assigned,prompt:'画面过渡'}).errors, []);
});
test('不支持的模式暂停全部素材，不静默切换模式；类型变化仅保留可用素材', () => {
  const attachments = [{id:'i',...image('first')},{id:'v',...video(8,'source')},{id:'a',kind:'audio'}];
  const invalid = rules.prepareSubmission({config:config('可灵 o1','编辑视频'),attachments,prompt:'修改场景'});
  assert.equal(invalid.parked.length, 3);
  assert.deepEqual(invalid.errors, ['请选择当前模型支持的生成模式']);
  const imageOnly = rules.partition(rules.getConfig({type:'image',model:'gpt-image-2'}),attachments);
  assert.deepEqual(imageOnly.active.map(item=>item.id), ['i']);
  assert.equal(imageOnly.active[0].role, 'reference');
  assert.equal(rules.partition(rules.getConfig({type:'image',model:'midjourney-t2i'}),attachments).active.length,0);
  assert.equal(rules.partition(rules.getConfig({type:'text',model:'gpt'}),attachments).active.length,3);
});
test('切换模型缩小数量、时长上限时不截断素材，发送统一反馈要求', () => {
  const attachments = Array.from({length:10},(_,i)=>({id:String(i),...image('reference')}));
  assert.deepEqual(rules.prepareSubmission({config:config('sd 2.5','全能参考'),attachments,prompt:'画面'}).errors,[]);
  const smaller=rules.prepareSubmission({config:config('sd2.0','全能参考'),attachments,prompt:'画面'});
  assert.equal(smaller.active.length,10);
  assert.equal(smaller.parked.length,0);
  assert.match(smaller.errors.join(),/最多支持 9 张图片/);
  assert.match(rules.prepareSubmission({config:config('sd2.0','编辑视频'),attachments:[{id:'v',...video(25,'source')}],prompt:'画面'}).errors.join(),/4–15 秒/);
});
test('引用暂存或已删除素材时阻止发送；恢复后可用，名称相似不误匹配', () => {
  const knownMaterials=[{id:'a',label:'图'},{id:'b',label:'图片.png'}];
  const attachments=[{...knownMaterials[1],...image('reference')}];
  const args={attachments,knownMaterials,prompt:'参考 @图片.png 的画面'};
  assert.deepEqual(rules.prepareSubmission({...args,config:config('sd2.0','全能参考')}).errors,[]);
  assert.match(rules.prepareSubmission({...args,config:config('sd2.0','文生视频')}).errors.join(),/改为文字描述/);
  assert.match(rules.prepareSubmission({...args,attachments:[],config:config('sd2.0','全能参考')}).errors.join(),/已移除/);
  assert.equal(rules.references('@图片.png',knownMaterials)[0].id,'b');
});

test('模式固定时不支持的模型禁选，图片和文本模型不受视频模式限制', () => {
  assert.equal(rules.supportsMode({type:'video',model:'可灵 o1',mode:'编辑视频模式'}),false);
  assert.equal(rules.supportsMode({type:'video',model:'sd2.0',mode:'编辑视频模式'}),true);
  assert.equal(rules.supportsMode({type:'video',model:'sd 1.5',mode:'全能参考'}),false);
  assert.equal(rules.supportsMode({type:'video',model:'sd 1.5',mode:'首尾帧'}),true);
  assert.equal(rules.supportsMode({type:'image',model:'gpt-image-2',mode:'编辑视频'}),true);
});
const mixedMaterials = () => [
  {id:'i1',label:'图1',uploadOrder:1,...image('reference')},
  {id:'v1',label:'视频1',uploadOrder:2,...video(5)},
  {id:'i2',label:'图2',uploadOrder:3,...image('reference')},
  {id:'v2',label:'视频2',uploadOrder:4,...video(5)},
  {id:'i3',label:'图3',uploadOrder:5,...image('reference')},
];
test('三图两视频切首尾帧：只取最早两图，切回不恢复移除素材',()=>{
  const materials=mixedMaterials(), original=JSON.stringify(materials);
  const frames=rules.transitionMaterials(config('sd2.0','首尾帧'),materials);
  assert.deepEqual(frames.map(({id,role})=>({id,role})),[{id:'i1',role:'first'},{id:'i2',role:'last'}]);
  assert.deepEqual(rules.transitionMaterials(config('sd2.0','全能参考'),frames).map(item=>item.id),['i1','i2']);
  assert.equal(JSON.stringify(materials),original);
});
test('三图两视频切编辑或延长：最早视频作目标，其余四份参考',()=>{
  for(const mode of ['编辑视频','延长视频']){
    const result=rules.transitionMaterials(config('sd2.0',mode),mixedMaterials().reverse());
    assert.deepEqual(result.map(item=>item.id),['i1','v1','i2','v2','i3']);
    assert.deepEqual(result.filter(item=>item.role==='source').map(item=>item.id),['v1']);
    assert.equal(result.filter(item=>item.role==='reference').length,4);
  }
});
test('切换纯文字清空素材；只有一张图只填首帧，无视频时源视频留空',()=>{
  assert.deepEqual(rules.transitionMaterials(config('sd2.0','文生视频'),mixedMaterials()),[]);
  assert.deepEqual(rules.transitionMaterials(config('sd2.0','首尾帧'),[mixedMaterials()[0]]).map(item=>item.role),['first']);
  assert.equal(rules.transitionMaterials(config('sd2.0','编辑视频'),[mixedMaterials()[0]]).some(item=>item.role==='source'),false);
});
test('顺序以选择上传的时间为准，不受读取完成顺序和旧用途影响',()=>{
  const materials=mixedMaterials().reverse().map(item=>({...item,role:'source'}));
  const result=rules.transitionMaterials(config('sd2.0','首尾帧'),materials);
  assert.deepEqual(result.map(item=>item.id),['i1','i2']);
  const filtered=rules.transitionMaterials(config('sd 1.5','参考图'),materials);
  assert.deepEqual(filtered.map(item=>item.id),['i1','i2','i3']);
  assert.ok(filtered.every(item=>item.role==='reference'));
});
