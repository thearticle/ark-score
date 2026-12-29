const $=id=>document.getElementById(id)
const photo=$('photo'),patch=$('patch'),value=$('value'),review=$('review')
let players=[[],[]],selected=0,job=0,worker,point
try{players=JSON.parse(localStorage.arkScores)||players}catch{}
const valid=n=>/^\d{1,3}$/.test(n)&&+n<=113
const fields=()=>[...document.querySelectorAll('#rows input[inputmode]')]
function select(i){
 selected=i
 fields().forEach((el,j)=>el.classList.toggle('chosen',i===j))
 if(!photo.hidden)$('status').textContent='Tap the '+(i%2?'target':'appeal')+' number in the photo for '+(players[i>>1][0]||'Player '+((i>>1)+1))+'. Check the crop before saving.'
}
const markers=new Map(Object.entries({blue:'#6abff3',red:'#ff8672',yellow:'#ffc653',green:'#80d7a4',black:'#111',white:'#fff',purple:'#cc9dff',orange:'#ffa15c'}))
function tally(){
 document.querySelectorAll('.pin').forEach((pin,i)=>{
  const color=markers.get(players[i][0]?.trim().toLowerCase())
  pin.style.backgroundColor=color||''
  pin.style.boxShadow=color?'0 0 0 1px #ffffff55':''
 })
 try{localStorage.arkScores=JSON.stringify(players)}catch{}
 const scores=players.map(([name,a,t],i)=>{
  const score=valid(a)&&valid(t)?a-t:null
  $('rows').children[i].lastChild.textContent=score??'–'
  return score
 })
 $('progress').max=players.length
 $('progress').value=scores.filter(n=>n!==null).length
 const high=Math.max(...scores)
 const leaders=players.map(([name],i)=>scores[i]===high?name||'Player '+(i+1):null).filter(Boolean)
 $('rank').textContent=players.some(p=>p.slice(1).some(n=>n&&!valid(n)))?'Enter numbers from 0 to 113.':
 scores.includes(null)?scores.filter(n=>n!==null).length+' of '+players.length+' scores complete':
 (leaders.length>1?'Tie · ':'')+leaders.join(' & ')+' · '+high+' VP'
}
function render(){
 $('rows').replaceChildren()
 players.forEach((p,i)=>{
  const row=document.createElement('div')
  row.className='row'
  ;['Player','Appeal','Target'].forEach((name,j)=>{
   const el=document.createElement('input')
   el.placeholder=j?'–':'Zoo '+(i+1)
   el.value=p[j]||''
   el.setAttribute('aria-label',name+' '+(i+1))
   if(j){
    el.inputMode='numeric'
    el.onfocus=el.onclick=()=>select(i*2+j-1)
   }
   el.oninput=()=>{p[j]=el.value;tally()}
   row.append(el)
  })
  const pin=document.createElement('span')
  pin.className='pin'
  row.append(pin,document.createElement('output'))
  $('rows').append(row)
 })
 $('remove').hidden=players.length===1
 $('add').hidden=players.length>=4
 select(Math.min(selected,players.length*2-1))
 tally()
}
$('add').onclick=()=>{players.push([]);render()}
$('remove').onclick=()=>{if(confirm('Remove the last player?')){players.pop();render()}}
$('reset').onclick=()=>{if(confirm('Clear scores and photo?')){
 job++;players=[[],[]];selected=0;photo.hidden=review.hidden=true;photo.width=0;$('intro').hidden=false
 $('status').textContent='Enter the two appeal numbers or use a photo.';render()
}}
document.querySelectorAll('[type=file]').forEach(el=>el.onchange=async()=>{
 const file=el.files[0]
 if(!file)return
 el.value=''
 photo.hidden=true; $('intro').hidden=false
 const id=++job
 review.hidden=true
 try{
  const img=await createImageBitmap(file)
  if(id!==job){img.close();return}
  const scale=Math.min(1,3200/Math.max(img.width,img.height))
  photo.width=img.width*scale;photo.height=img.height*scale
  photo.getContext('2d').drawImage(img,0,0,photo.width,photo.height)
  img.close();photo.hidden=false;$('intro').hidden=true;select(selected)
 }catch{$('status').textContent='Could not open image. Try JPEG or PNG.'}
})
photo.onclick=e=>{
 const r=photo.getBoundingClientRect()
 point=[(e.clientX-r.left)*photo.width/r.width,(e.clientY-r.top)*photo.height/r.height]
 scan()
 review.scrollIntoView({block:'center'})
}
$('size').onchange=scan
value.oninput=()=>job++
async function scan(){
 const id=++job
 review.hidden=false
 const w=photo.width*$('size').value/100,h=w*.65
 patch.width=300;patch.height=195
 const ctx=patch.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,300,195)
 ctx.filter='grayscale(1) contrast(180%)'
 ctx.drawImage(photo,point[0]-w/2,point[1]-h/2,w,h,0,0,300,195)
 value.value='';value.placeholder='…'
 try{
  const path=new URL('lib/',location.href).href
  worker??=Tesseract.createWorker('eng',1,{workerPath:path+'worker.min.js',langPath:path,corePath:path+'tesseract-core-lstm.wasm.js'}).then(async w=>{
   await w.setParameters({tessedit_char_whitelist:'0123456789',tessedit_pageseg_mode:'8'})
   return w
  })
  const engine=await worker
  if(id!==job)return
  const n=(await engine.recognize(patch)).data.text.trim()
  if(id!==job)return
  if(valid(n))value.value=n
  else value.placeholder='Type'
 }catch{worker=null;if(id===job)value.placeholder='Type'}
}
$('accept').onclick=()=>{
 if(!valid(value.value)){value.focus();return}
 job++
 const el=fields()[selected]
 el.value=value.value;el.oninput()
 review.hidden=true
 const next=fields().findIndex(f=>!valid(f.value))
 select(next<0?selected:next)
 if(next>=0)photo.scrollIntoView({block:'center'})
}
render()


document.querySelectorAll('#actions label').forEach(label=>label.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();label.click()}})
