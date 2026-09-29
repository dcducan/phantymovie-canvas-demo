const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../script.js'),'utf8');
function setup(){
  const state={workflowModelChatId:'a',workflowModelChatDraft:'',workflowModelChatAttachments:[],workflowModelChatKnownMaterials:[],workflowModelChatRoleRequests:{},workflowModelChatModelByType:{},workflowModelChatDraftVersion:0,workflowModelChatPendingUploads:0,workflowModelChatType:'video',workflowModelChatModel:'sd2.0',workflowModelChatVideoMode:'全能参考模式'};
  const ctx=vm.createContext({ModelChatRules:require('../model-chat-rules.js'),getModelChatInputConfig:()=>require('../model-chat-rules.js').getConfig({type:state.workflowModelChatType,model:state.workflowModelChatModel,mode:state.workflowModelChatVideoMode}),state,document:{getElementById:()=>null},clearModelChatErrors:()=>{}});
  vm.runInContext(source.slice(source.indexOf('const modelChatDraftKeys ='),source.indexOf('const formatModelChatDuration =')),ctx);
  return {state,run:code=>vm.runInContext(code,ctx)};
}
test('新对话不继承素材，切回恢复模型、模式、提示词及原有用途',()=>{
  const {state,run}=setup();
  run(`addModelChatAttachments([{id:'img',label:'人物.png',kind:'image'}],'first'); state.workflowModelChatDraft='人物走过街道'; saveModelChatDraft(); restoreModelChatDraft({id:'b',model:'sd 2.5',type:'video'});`);
  assert.equal(state.workflowModelChatAttachments.length,0);
  assert.equal(state.workflowModelChatDraft,'');
  run(`restoreModelChatDraft({id:'a',model:'other',type:'text'});`);
  assert.equal(state.workflowModelChatModel,'sd2.0');
  assert.equal(state.workflowModelChatDraft,'人物走过街道');
  assert.equal(state.workflowModelChatAttachments[0].role,'first');
});
test('后台完成的上传写回原草稿，不进入当前对话',()=>{
  const {state,run}=setup();
  run(`saveModelChatDraft(); restoreModelChatDraft({id:'b',model:'sd2.0',type:'video'}); addModelChatAttachments([{id:'v',label:'视频',kind:'video'}],'source',modelChatDrafts.get('a'));`);
  assert.equal(state.workflowModelChatAttachments.length,0);
  run(`restoreModelChatDraft({id:'a',model:'sd2.0',type:'video'});`);
  assert.equal(state.workflowModelChatAttachments[0].role,'source');
});
test('替换角色不丢弃旧素材，重名素材不能误绑定旧的引用',()=>{
  const {state,run}=setup();
  run(`addModelChatAttachments([{id:'a1',label:'人物.png',kind:'image'}],'first'); addModelChatAttachments([{id:'a2',label:'人物.png',kind:'image'}],'first');`);
  assert.equal(state.workflowModelChatAttachments.length,2);
  assert.equal(state.workflowModelChatAttachments[0].role,'reference');
  assert.equal(state.workflowModelChatAttachments[1].role,'first');
  assert.equal(state.workflowModelChatAttachments[1].label,'人物.png (2)');
  run(`state.workflowModelChatAttachments=[]; addModelChatAttachments([{id:'a3',label:'人物.png',kind:'image'}]);`);
  assert.equal(state.workflowModelChatAttachments[0].label,'人物.png (3)');
});
