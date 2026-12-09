const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../script.js'),'utf8');
function setup(){
  const state={workflowModelChatId:'a',workflowModelChatDraft:'',workflowModelChatAttachments:[],workflowModelChatKnownMaterials:[],workflowModelChatRoleRequests:{},workflowModelChatModelByType:{},workflowModelChatDraftVersion:0,workflowModelChatPendingUploads:0,workflowModelChatType:'video',workflowModelChatModel:'sd2.0',workflowModelChatVideoMode:'全能参考模式'};
  const ctx=vm.createContext({ModelChatRules:require('../model-chat-rules.js'),getModelChatInputConfig:()=>require('../model-chat-rules.js').getConfig({type:state.workflowModelChatType,model:state.workflowModelChatModel,mode:state.workflowModelChatVideoMode}),state,document:{getElementById:()=>null},clearModelChatErrors:()=>{}});
  vm.runInContext(source.slice(source.indexOf('const modelChatDraftKeys ='),source.indexOf('const formatModelChatDuration =')),ctx);
  return {state,ctx,run:code=>vm.runInContext(code,ctx)};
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
test('六段 Phai 样片预填正确时长、保留旧草稿素材且不发送',()=>{
  const {state,ctx,run}=setup();
  state.workflowModelChats=[{id:'a',model:'sd2.0',type:'video',messages:[]}];
  state.workflowModelChatDraft='原来的未发送草稿';
  state.workflowModelChatAttachments=[{id:'old-image',kind:'image',label:'参考图'}];
  let text=state.workflowModelChatDraft, renders=0;
  const editor={get innerText(){return text;},focus(){}};
  ctx.document={documentElement:{classList:{contains:()=>true}},getElementById:()=>editor};
  ctx.window={};
  ctx.saveWorkflowModelChats=()=>{};
  ctx.renderWorkflowModelChat=()=>{text=state.workflowModelChatDraft;renders++;};
  ctx.workflowModelChatContent={querySelector:()=>({click(){
    // Execute the production new-conversation action after saving the editor.
    run('saveModelChatDraft()');
    const start=source.indexOf('  if (action === "new") {');
    const end=source.indexOf('  if (action === "open") {',start);
    run(`(function(){const action="new";${source.slice(start,end)}})()`);
  }})};
  run(source.slice(source.indexOf('const movieAgentEmbed ='),source.indexOf('const modelChatOutputSource =')));
  const home=fs.readFileSync(require('node:path').join(__dirname,'../new-home.js'),'utf8');
  const start=home.indexOf('  const phaiSamplePresets =');
  run(home.slice(start,home.indexOf('  const phaiDialog =',start)));
  for(const [key,duration] of [['snow-girl',8],['cafe',10],['ring-city',10],['aurora',10],['theater',8],['barrel',8]]){
    const preset=run(`phaiSamplePresets['${key}']`);
    assert.equal(ctx.window.MovieAgent.showHome(preset),true);
    assert.equal(state.workflowModelChatDraft,preset.prompt);
    assert.equal(state.workflowModelChatModel,'Phai-M1');
    assert.equal(state.workflowModelChatType,'video');
    assert.equal(state.workflowModelChatVideoMode,'文生视频模式');
    assert.equal(state.workflowModelChatVideoRatio,'16:9');
    assert.equal(state.workflowModelChatVideoResolution,'1080P');
    assert.equal(state.workflowModelChatVideoDuration,duration);
    assert.equal(state.workflowModelChatAttachments.length,0);
    assert.equal(state.workflowModelChatPendingUploads,0);
    assert(state.workflowModelChats.every(chat=>chat.messages.length===0));
  }
  run("restoreModelChatDraft(state.workflowModelChats.find(chat=>chat.id==='a'))");
  assert.equal(state.workflowModelChatDraft,'原来的未发送草稿');
  assert.equal(state.workflowModelChatAttachments[0].id,'old-image');
  assert.equal(state.workflowModelChatModel,'sd2.0');
  const before=renders;
  assert.equal(ctx.window.MovieAgent.showHome({model:'other',prompt:'错误',duration:8}),false);
  assert.equal(renders,before);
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
