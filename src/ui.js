import { places } from './places'
import reference from './campus-map.jpg'

const paths = {
  group:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM16 3a4 4 0 0 1 0 8m2 4a5 5 0 0 1 4 5v1',
  play:'M8 6h8c3 0 4 2 5 6l1 5a2.5 2.5 0 0 1-4.3 2L15 16H9l-2.7 3A2.5 2.5 0 0 1 2 17l1-5c1-4 2-6 5-6ZM6 11h4m-2-2v4m7-1h.1m2.4-2.5h.1',
  repair:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 8v8m-4-4h8',
  post:'M3 5h18v14H3ZM3 6l9 7 9-7M3 19l6-7m12 7-6-7',
  bank:'M3 5h18v14H3ZM3 9h18M6 15h4m5 0h3',
  food:'M4 3v6q0 4 4 4t4-4V3M8 3v18M20 3q-5 3-4 11h4V3v18',
  school:'M2 9 12 4l10 5-10 5L2 9Zm4 2v5q6 5 12 0v-5m4-2v7',
  gate:'M3 20V8h18v12M2 8l1-3h18l1 3M7 20V9m10 0v11M2 20h6m8 0h6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  ball:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM4.9 4.9l14.2 14.2M5 19 19 5M2 11a10 10 0 0 1 11 11M11 2a10 10 0 0 0 11 11',
  waves:'M2 7q2 2.6 5 0t5 0 5 0 5 0M2 12q2 2.6 5 0t5 0 5 0 5 0M2 17q2 2.6 5 0t5 0 5 0 5 0',
  home:'M3 21V4h13v17m0-13h5v13M2 21h20M7 8h1m3 0h1m-5 4h1m3 0h1m-5 4h1m3 0h1',
  lab:'M9 3h6m-5 0v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M8 14h8',
  map:'m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2V5Zm6-2v15m6-12v15',
  target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink:'M9 4v5H4m11-5v5h5m0 6h-5v5m-6 0v-5H4',
  moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.8 2.4Q12 12.5 12 14m0 3h.01',
  plus:'M5 12h14M12 5v14', minus:'M5 12h14',close:'M6 6l12 12M6 18 18 6',
  cube:'m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12m9-5-9 5-9-5m4.5-2.5 9 5',
  walk:'M15.5 4a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM5 13l2-4 5-1 4 5h3M12 8l-2 7 5 2 2 5m-7-7-1 4-5 2',
  arrow:'m9 6 6 6-6 6',jump:'M12 19V4m-7 7 7-7 7 7M5 21h14',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  hide:'M3 3l18 18M9.5 5.4C15 4 20 8 22 12a18 18 0 0 1-3.2 4M6 6.8A17 17 0 0 0 2 12q6 9 14 6M10 10a3 3 0 0 0 4 4',
  eye:'M2 12Q12-3 22 12 12 27 2 12ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0Z',
  rocket:'M10 15 6 11C10 4 15 2 22 2c0 7-2 12-9 16ZM8 9 4 9 1.8 14l5-1m8 3v4l-5 2 1-5M6 17l-3 3m11-11a1.6 1.6 0 1 0 3.2 0A1.6 1.6 0 1 0 14 9',
  fire:'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0ZM11 12h2',
  mouse:'M5.5 9a6.5 6.5 0 0 1 13 0v6a6.5 6.5 0 0 1-13 0Zm6.5-2v4'
}
export const icon = name=>`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const btn = (id,glyph,name,style='round glass') => `<button class="${style}" id="${id}" aria-label="${name}" title="${name}">${icon(glyph)}</button>`
export const $ = id=>document.getElementById(id)
export function buttonState(id,glyph,name) {
  $(id).innerHTML=icon(glyph)
  $(id).title=name
  $(id).setAttribute('aria-label',name)
}
const close = btn('close','close','关闭','close')
const badge = p=>`<i style="--accent:${p.color}">${icon(p.icon)}</i>`
export function drawUI() {
  $('ui').innerHTML=`
    <div id="markers">${places.map((p,i)=>`<button class="mark" id="p${i}" data-focus="${i}">${badge(p)}${p.name}</button>`).join('')}</div>
    <header>
      <div class="brand glass">
        <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
          <rect width="44" height="44" rx="14" fill="#087968"/>
          <path d="M7 17 22 9l15 8v2H7ZM10 32h24m-22-3V21m6 8V21m8 8V21m6 8V21" stroke="white" stroke-width="2.6" fill="white"/>
          <circle cx="22" cy="15.6" r="2.2" fill="#087968"/>
        </svg>
        <div><h1>湖北理工学院</h1><span>3D 校园漫游</span></div>
      </div>
      <button id="list" class="glass">${icon('map')}<span>校园地点</span></button>
      <button id="online" class="glass" title="多人联机" aria-haspopup="dialog">${icon('group')}<span>联机</span></button>
    </header>
    <dialog id="lobby" aria-labelledby="roomTitle">
      <div class="row"><i>${icon('group')}</i><h2 id="roomTitle">多人联机</h2>${btn('hideLobby','close','关闭联机面板','close')}</div>
      <form id="joinForm">
        <p id="roomIntro"></p>
        <label id="addressRow">好友邀请链接<input id="address" type="url" inputmode="url" placeholder="粘贴房主发来的完整链接" autocomplete="off"></label>
        <label id="nameRow">你的昵称<input id="nickname" maxlength="12" placeholder="输入昵称，最多 12 个字" autocomplete="off"></label>
        <label id="codeRow">房间码<input id="roomCode" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" placeholder="6 位数字" autocomplete="off"></label>
        <button type="submit" class="primary" id="connect">加入房间</button>
      </form>
      <section id="members" hidden>
        <div class="lobbyInfo"><span>房间码 <b id="codeLabel"></b></span><strong id="occupancy"></strong></div>
        <div id="share" hidden>
          <label>好友邀请链接<select id="links" aria-label="选择邀请地址"></select></label>
          <div class="row"><input id="shareUrl" aria-label="邀请链接" readonly><button id="copyUrl">复制链接</button></div>
          <small id="shareHelp">同一 Wi-Fi 选局域网地址，异地选双方已接入的虚拟局域网地址。</small>
        </div>
        <div id="huntControls">
          <div class="row"><strong id="huntTitle">躲猫猫</strong><button id="huntStart">开始躲猫猫</button><button id="huntEnd" hidden>结束</button></div>
          <small id="huntRules">J1–J4 · 中心广场</small>
        </div>
        <div id="pkControls">
          <div class="row"><strong id="pkTitle">奶蛙 PK</strong><button id="pkToggle" aria-pressed="false">开启 PK</button><button id="pkAgain" hidden>再来一局</button></div>
          <small id="pkRules">东门体育场集合 · 自由混战，先拿 5 分获胜。地形破坏由「娱乐玩法」单独控制。</small>
        </div>
        <ul id="roster"></ul>
        <small>房主控制 PK、昼夜、娱乐玩法和场景恢复。</small>
        <div class="row lobbyActions"><button id="leaveRoom">离开房间</button><button id="backGame" class="primary">回到校园</button></div>
      </section>
      <div id="roomStatus" role="status" hidden></div>
    </dialog>
    <div class="tools">
      ${btn('day','moon','切换夜景')}${btn('fullscreen','full','全屏浏览')}${btn('help','help','操作帮助')}
    </div>
    <div id="playset">
      <button id="play" class="glass" aria-pressed="false" title="开启娱乐玩法，破坏地形和建筑">${icon('play')}娱乐玩法<span></span></button>
      <button id="repair" class="glass" hidden title="清除弹坑、建筑破口和烟雾">${icon('repair')}恢复场景</button>
      <div id="pkHud" hidden>
        <b>PK</b><div class="health"><span id="pkLife"></span><div><div id="pkFill"></div></div></div>
        <span id="pkPoints"></span>
      </div>
      <div id="ammo">${icon('rocket')}<span>烟花火箭筒</span></div>
    </div>
    <div id="huntScreen" hidden>
      <div id="huntBar"><strong id="huntRole"></strong><b id="huntTime"></b><span id="huntLeft"></span></div>
      <div id="huntBanner" role="status" hidden><strong></strong><span></span></div>
      <div id="huntKeys"><div id="huntTip"></div><button id="huntAct"></button></div>
      <div id="huntChoices" hidden>
        <button id="huntPrev" aria-label="上一组伪装">‹</button><span id="huntGroup"></span>
        <div id="huntItems"></div><button id="huntNext" aria-label="下一组伪装">›</button>
      </div>
      <canvas id="huntMap" width="432" height="342" aria-label="J 楼与中心广场，箭头表示自己" hidden></canvas>
    </div>
    <div id="pkFlash" hidden></div>
    <div id="pkBanner" hidden role="status"><strong></strong><span></span></div>
    <div id="pkHit" hidden></div>
    <aside id="panel" class="glass" hidden></aside>
    <dialog id="reference"><div class="row"><h2>校园导览图</h2><button class="close" id="closeMap" aria-label="关闭导览图">${icon('close')}</button></div>
     <div class="mapScroll"><div class="paper"><img src="${reference}" alt="湖北理工学院导览图"><span id="you"></span></div></div>
     <small>点击图中位置，在三维校园中查看</small></dialog>
    <footer class="glass">
      <button id="orbit" aria-pressed="true">${icon('cube')}<span>全景浏览</span></button>
      <button id="walk" aria-pressed="false">${icon('walk')}<span>步行漫游</span></button>
    </footer>
    <div id="actions">
      ${btn('eyes','eye','切换第一人称')}
      ${btn('map','map','对照原图')}
      <button class="compass glass" id="north" title="朝向正北" aria-label="朝向正北"><span>N</span>
        <svg width="20" height="29" viewBox="0 0 20 32"><path d="M10 0 18 19 10 16 2 19Z" fill="#e75942"/><path d="M10 32 2 19l8-3 8 3Z" fill="#90a6a8"/></svg></button>
      ${btn('tags','hide','隐藏地标')}
      <div class="zoom glass">${btn('plus','plus','拉近','round')}${btn('minus','minus','拉远','round')}</div>
      ${btn('reset','target','回到初始视角')}
    </div>
    <div id="hint" class="glass">${icon('mouse')}<span></span></div>
    <div id="stick"><div></div></div>${btn('jump','jump','跳跃')}
    <div id="kit">
      <button id="equip" class="glass" aria-label="火箭筒" aria-pressed="false" aria-keyshortcuts="R" title="装备或收起火箭筒 (R)">${icon('rocket')}<span>火箭筒</span><kbd>R</kbd></button>
      <button id="fire" aria-keyshortcuts="F" title="发射 (F / 鼠标左键)">${icon('fire')}<span>发射</span><kbd>F</kbd></button>
    </div>
    <div id="reticle" aria-hidden="true"></div>
    <button id="near" class="glass" hidden></button>
    <div id="toast" role="status" hidden></div>`
}
export function panelContent(mode,index,walking) {
  if(mode==='list') return `
    <div class="row"><h2>校园地点</h2>${close}</div>
    <div class="places">${places.map((p,i)=>`
      <button data-focus="${i}">${badge(p)}<strong>${p.name}</strong>${icon('arrow')}</button>`).join('')}</div>
    <small>场景为近似布局，仅供虚拟游览</small>`
  if(mode==='detail') {
    const p=places[index]
    return `<div class="row">${badge(p)}<div><small>${p.type}</small><h2>${p.name}</h2></div>${close}</div>
      <p>${p.text}</p>
      <button id="visit">${icon('walk')}${walking?'回到此处入口':'从这里开始漫游'}</button>`
  }
  return `<div class="row"><h2>操作帮助</h2>${close}</div>
    <h3>${icon('cube')} 全景浏览</h3>
    <p>右侧地图按钮打开原图，蓝点表示视野中心或角色位置。点击原图中的位置可以切换到相应区域。</p>
    <p>拖动旋转视角，滚轮或双指缩放。右键拖动或双指平移。点击地标，查看介绍并到达该地点。</p>
    <h3>${icon('walk')} 步行漫游</h3>
    <p>使用 WASD、方向键或左下摇杆移动。快速按两次空格起飞，再按两次关闭飞行。飞行中按住空格上升、按住 C 下降。单击画面后移动鼠标即可转向，按 Esc 退出鼠标视角。也可以拖动或在手机上滑动屏幕转向。按 V 或点眼睛图标切换第一人称。</p>
    <p>点击指南针朝北，点击定位按钮回到初始视角。按 Esc 关闭面板或返回全景。</p>
    <h3>${icon('rocket')} 火箭筒</h3>
    <p>按 R 或点「火箭筒」装备、收起。转动视角，用准星瞄准，按 F、鼠标左键或点「发射」。默认发射烟花。</p>
    <h3>${icon('play')} 娱乐玩法</h3>
    <p>步行时点左上角「娱乐玩法」，自动换上普通火箭筒。击中地面会留下弹坑，墙面可被打出破口。再次点击切回烟花，已造成的破坏会保留。点「恢复场景」可一键复原。</p>
    <small>场景为近似布局，仅供虚拟游览</small>`
}
